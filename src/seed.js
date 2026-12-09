'use strict';
// First-run data: presses, the 8 starting users (password 12345) and the Housing department.
const { db, q, q1, ex } = require('./db');
const { PRESSES } = require('./config');
const { now, audit, hash, uid, check } = require('./util');
const { pwFor } = require('./config');

function seed() {
  // Seed presses
  PRESSES.forEach(p => ex('INSERT OR IGNORE INTO presses VALUES(?,?,?,?)', ...p));

  // Seed initial users if none exist
  if (!q1('SELECT 1 x FROM users')) {
    [
      ['Ravindra Katariya', 'RK', 'admin'],
      ['Siddharth Katariya', 'SSK', 'admin'],
      ['Shrenik Katariya', 'SK', 'admin'],
      ['Shreyans Katariya', 'SRK', 'admin'],
      ['Gautam Selot', 'GS', 'admin'],
      ['Ukhaji Khaire', 'UK', 'hod'],
      ['Ajay Soni', 'AS', 'hod'],
      ['Chandrashekhar Thorat', 'CT', 'hod']
    ].forEach(([n, i, r]) => {
      const id = uid(n);
      ex('INSERT INTO users(id,name,ini,role,pw_hash,active,created_at) VALUES(?,?,?,?,?,1,?)', id, n, i, r, hash(pwFor(r)), now());
      if (r === 'hod') PRESSES.forEach(p => ex('INSERT INTO hod_press VALUES(?,?)', id, p[0]));
    });
    audit('system', 'Database created with 5 presses and 8 users');
  }

  // Ensure super user flag is set
  ex("UPDATE users SET super=1 WHERE id='gautam.selot'");
  ex("UPDATE users SET name=ini WHERE id IN('siddharth.katariya','shrenik.katariya','ravindra.katariya','shreyans.katariya')");

  // Seed Housing department, workplaces, and machines if not already present
  if (!q1("SELECT 1 x FROM departments WHERE name='Housing'")) {
    ex("INSERT INTO departments VALUES('Housing')");
    [
      ['Flatness', 1050, []],
      ['Ageing', null, []],
      ['Cutting', null, ['Cutting Machine 1', 'Cutting Machine 2', 'Cutting Machine 3']],
      ['Press Brake', null, []],
      ['Hydraulic Press', null, []],
      ['Hand Press', 540, []]
    ].forEach(([n, t, ms], i) => {
      const id = ex('INSERT INTO workplaces(dept,name,target,pos) VALUES(?,?,?,?)', 'Housing', n, t, i + 1).lastInsertRowid;
      ms.forEach(m => ex('INSERT INTO machines(workplace_id,name) VALUES(?,?)', id, m));
    });
    ex("UPDATE users SET dept='Housing' WHERE id='chandrashekhar.thorat'");
  }

  // One-time Housing operators initialization (Housing_Correction.xlsx)
  if (q1("SELECT 1 x FROM departments WHERE name='Housing'")) {
    try {
      const bulk = require('./routes/bulk');
      const hod = q1("SELECT id FROM users WHERE id='chandrashekhar.thorat'");
      if (bulk && typeof bulk.inits === 'function' && hod) {
        bulk.inits(hod.id);
      }
    } catch (err) {
      // Gracefully handle if bulk module or init function is unavailable during fresh boot
    }
  }

  // One-time RBAC migration: write everyone's current access as explicit permission ticks (nothing gained or lost). Backup first.
  if (!q1("SELECT 1 x FROM kv WHERE k='rbac'")) {
    const { legacyPerms } = require('./access');
    try { if (q1('SELECT 1 x FROM users')) require('./backup').snapshot('pre-rbac'); } catch (e) { console.error('pre-rbac backup failed', e.message); }
    db.exec('BEGIN');
    try {
      q('SELECT * FROM users').forEach(u => legacyPerms(u).forEach(([m, r, p]) => ex('INSERT OR IGNORE INTO user_perm VALUES(?,?,?,?)', u.id, m, r, p)));
      ex("INSERT INTO kv VALUES('rbac',?)", now());
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }

  // One-time: the MNT HODs (breakdown alerts only), by plant. Bhalwani = P10, P9; SUPA = P5, P6, P7 (location in PRESSES).
  if (!q1("SELECT 1 x FROM kv WHERE k='mnt_users'")) {
    const { inits } = require('./routes/bulk');
    const pl = l => PRESSES.filter(p => l.includes(String(p[1]).toUpperCase())).map(p => p[0]);
    db.exec('BEGIN');
    try {
      [['Datta Ayyer', '9552528372', ['SUPA']], ['Anil Singh', '9552521180', ['SUPA', 'BHALWANI']], ['Jaynarayan Yadav', '9552521509', ['BHALWANI']]].forEach(([n, ph, l]) => {
        if (q1('SELECT 1 x FROM users WHERE lower(name)=?', n.toLowerCase())) return;
        const id = uid(n);
        ex("INSERT INTO users(id,name,ini,role,pw_hash,active,created_at,mods,phone,must_change) VALUES(?,?,?,'hod',?,1,?,'mnt',?,0)", id, n, inits(n), hash(pwFor('hod')), now(), ph);
        pl(l).forEach(p => ex("INSERT OR IGNORE INTO user_perm VALUES(?,'mnt',?,'view')", id, p));
        audit('system', `Created MNT HOD ${id} (${l.join(', ')})`);
      });
      ex("INSERT INTO kv VALUES('mnt_users',?)", now());
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }

  // One-time: dispatch access. Daily = Industrial/Formwork/Commercial; BAL-only HODs see just BAL. Missing accounts are created (HOD, default password).
  if (!q1("SELECT 1 x FROM kv WHERE k='disp_users'")) {
    const { inits } = require('./routes/bulk');
    db.exec('BEGIN');
    try {
      [[['Rajesh Gawai', 'Sandeep Raut', 'Mangesh Gawai', 'Rohidas Rohakle', 'Shudhodhan Dhadse'], ['Industrial', 'Formwork', 'Commercial']],
       [['Naresh Somvanshi', 'Ajay Soni', 'Nitesh Kumar', 'Rahul Kumar'], ['BAL']]].forEach(([ns, rs]) => ns.forEach(n => {
        let u = q1('SELECT * FROM users WHERE lower(name)=?', n.toLowerCase());
        if (!u) { const id = uid(n); ex("INSERT INTO users(id,name,ini,role,pw_hash,active,created_at,mods,must_change) VALUES(?,?,?,'hod',?,1,?,'disp',0)", id, n, inits(n), hash(pwFor('hod')), now()); u = { id, mods: 'disp' }; }
        else if (u.mods != null && !String(u.mods).split(',').includes('disp')) ex('UPDATE users SET mods=? WHERE id=?', String(u.mods).split(',').filter(Boolean).concat('disp').join(','), u.id);
        ex("DELETE FROM user_perm WHERE user_id=? AND mod='disp'", u.id);
        rs.forEach(r => ex("INSERT INTO user_perm VALUES(?,'disp',?,'view,create,report')", u.id, r));
        audit('system', `Dispatch access for ${u.id}: ${rs.join(', ')}`);
      }));
      ex("INSERT INTO kv VALUES('disp_users',?)", now());
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }

  // One-time: Mangesh Gawai gets the same account setup and permissions as Sandeep Raut; HOD Zamre gets view-only Transfers.
  if (!q1("SELECT 1 x FROM kv WHERE k='trf_users'")) {
    const { inits } = require('./routes/bulk');
    db.exec('BEGIN');
    try {
      const s = q1("SELECT * FROM users WHERE lower(name)='sandeep raut'");
      if (s) {
        let m = q1("SELECT * FROM users WHERE lower(name)='mangesh gawai'");
        if (!m) { const id = uid('Mangesh Gawai'); ex("INSERT INTO users(id,name,ini,role,pw_hash,active,created_at,must_change) VALUES(?,?,?,?,?,1,?,0)", id, 'Mangesh Gawai', inits('Mangesh Gawai'), s.role, hash(pwFor(s.role)), now()); m = { id }; }
        ex('UPDATE users SET role=?,dept=?,sup=?,mods=?,boss=? WHERE id=?', s.role, s.dept, s.sup, s.mods, s.boss, m.id);
        ex('DELETE FROM user_perm WHERE user_id=?', m.id); ex('INSERT INTO user_perm SELECT ?,mod,res,perms FROM user_perm WHERE user_id=?', m.id, s.id);
        ex('DELETE FROM hod_press WHERE user_id=?', m.id); ex('INSERT INTO hod_press(user_id,press) SELECT ?,press FROM hod_press WHERE user_id=?', m.id, s.id);
        audit('system', `${m.id} set up like ${s.id}`);
      }
      const z = q("SELECT * FROM users WHERE lower(name) LIKE '%zamre%'");
      if (z.length == 1) { const u = z[0]; if (u.mods != null && !String(u.mods).split(',').includes('disp')) ex('UPDATE users SET mods=? WHERE id=?', String(u.mods).split(',').filter(Boolean).concat('disp').join(','), u.id);
        ex("INSERT INTO user_perm VALUES(?,'disp','Transfers','view') ON CONFLICT(user_id,mod,res) DO UPDATE SET perms='view'", u.id); audit('system', `Transfers view-only for ${u.id}`); }
      ex("INSERT INTO kv VALUES('trf_users',?)", now());
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }

  // One-time: Sandeep Raut and Mangesh Gawai are Asst HODs based at Supa.
  if (!q1("SELECT 1 x FROM kv WHERE k='asst_supa'")) {
    q("SELECT id FROM users WHERE lower(name) IN('sandeep raut','mangesh gawai')").forEach(u => { ex("UPDATE users SET asst=1,loc='Supa' WHERE id=?", u.id); audit('system', `${u.id}: Asst HOD, based at Supa`); });
    ex("INSERT INTO kv VALUES('asst_supa',?)", now());
  }

  // One-time: Asst HODs also enter BAL dispatches and Transfers.
  if (!q1("SELECT 1 x FROM kv WHERE k='asst_bal_trf'")) {
    q('SELECT id FROM users WHERE asst=1').forEach(u => { ['BAL', 'Transfers'].forEach(r => ex("INSERT INTO user_perm VALUES(?,'disp',?,'view,create,report') ON CONFLICT(user_id,mod,res) DO UPDATE SET perms='view,create,report'", u.id, r)); audit('system', `BAL and Transfers access for ${u.id}`); });
    ex("INSERT INTO kv VALUES('asst_bal_trf',?)", now());
  }

  // One-time: nobody is forced to change their password; non-Management accounts still on Data@987 move to data123.
  if (!q1("SELECT 1 x FROM kv WHERE k='pw_data123'")) {
    ex('UPDATE users SET must_change=0');
    q("SELECT id,pw_hash FROM users WHERE role!='admin'").forEach(u => { try { if (check('Data@987', u.pw_hash)) ex('UPDATE users SET pw_hash=? WHERE id=?', hash(pwFor('hod')), u.id); } catch (e) {} });
    ex("INSERT INTO kv VALUES('pw_data123',?)", now());
  }

  // One-time: Asst HODs get dispatch Entry only (no Reports tick = no dispatch dashboard or reports).
  if (!q1("SELECT 1 x FROM kv WHERE k='asst_entry_only'")) {
    q("SELECT p.user_id,p.res,p.perms FROM user_perm p JOIN users u ON u.id=p.user_id WHERE u.asst=1 AND p.mod='disp'").forEach(r => ex("UPDATE user_perm SET perms=? WHERE user_id=? AND mod='disp' AND res=?", r.perms.split(',').filter(x => x != 'report').join(',') || 'view', r.user_id, r.res));
    ex("INSERT INTO kv VALUES('asst_entry_only',?)", now());
  }
}

module.exports = seed;