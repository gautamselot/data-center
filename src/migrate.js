'use strict';
// Database schema and upgrades. Runs on every start and is safe to repeat.
// To add a column or table later: add a line at the END of migrate() (check cols('table').includes('name') first).
const {db,q,q1,ex,cols}=require('./db');const {audit}=require('./util');
function migrate(){
db.exec(`PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,ini TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN('admin','hod','operator')),pw_hash TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1,created_at TEXT,super INTEGER NOT NULL DEFAULT 0,dept TEXT,sup INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS presses(code TEXT PRIMARY KEY,location TEXT NOT NULL,size TEXT,default_target REAL NOT NULL);
CREATE TABLE IF NOT EXISTS hod_press(user_id TEXT NOT NULL,press TEXT NOT NULL,PRIMARY KEY(user_id,press));
CREATE TABLE IF NOT EXISTS targets(date TEXT NOT NULL,press TEXT NOT NULL,tons REAL NOT NULL,PRIMARY KEY(date,press));
CREATE TABLE IF NOT EXISTS entries(date TEXT NOT NULL,press TEXT NOT NULL,shift TEXT NOT NULL CHECK(shift IN('A','B')),
 inp REAL NOT NULL CHECK(inp>=0),out REAL NOT NULL CHECK(out>=0),run REAL NOT NULL CHECK(run>=0),die REAL NOT NULL CHECK(die>=0),pow REAL NOT NULL CHECK(pow>=0),man REAL NOT NULL CHECK(man>=0),log REAL NOT NULL CHECK(log>=0),brk REAL NOT NULL CHECK(brk>=0),noo REAL NOT NULL CHECK(noo>=0),oth REAL NOT NULL CHECK(oth>=0),
 hc REAL NOT NULL DEFAULT 0,dies REAL NOT NULL DEFAULT 0,ord REAL NOT NULL DEFAULT 0,PRIMARY KEY(date,press,shift),
 CHECK(abs(run+die+pow+man+log+brk+noo+oth-12)<0.005),CHECK(out<=inp));
CREATE TABLE IF NOT EXISTS entry_meta(date TEXT NOT NULL,press TEXT NOT NULL,reason_log TEXT,reason_brk TEXT,reason_oth TEXT,entered_by TEXT,status TEXT NOT NULL DEFAULT 'submitted',updated_at TEXT,PRIMARY KEY(date,press));
CREATE TABLE IF NOT EXISTS audit_log(id INTEGER PRIMARY KEY AUTOINCREMENT,at TEXT,user_id TEXT,action TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id TEXT NOT NULL,expires INTEGER NOT NULL);`);
if(!cols('users').includes('super'))ex('ALTER TABLE users ADD COLUMN super INTEGER NOT NULL DEFAULT 0');
if(!cols('entry_meta').includes('reason_offa')){ex('ALTER TABLE entry_meta ADD COLUMN reason_offa TEXT');ex('ALTER TABLE entry_meta ADD COLUMN reason_offb TEXT')}
if(!q1("SELECT sql s FROM sqlite_master WHERE type='table' AND name='users'").s.includes("'operator'")){db.exec('BEGIN');try{
 db.exec(`CREATE TABLE users_new(id TEXT PRIMARY KEY,name TEXT NOT NULL,ini TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN('admin','hod','operator')),pw_hash TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1,created_at TEXT,super INTEGER NOT NULL DEFAULT 0,dept TEXT,sup INTEGER NOT NULL DEFAULT 0)`);
 db.exec(`INSERT INTO users_new(id,name,ini,role,pw_hash,active,created_at,super) SELECT id,name,ini,role,pw_hash,active,created_at,${cols('users').includes('super')?'super':'0'} FROM users ORDER BY rowid`);
 db.exec('DROP TABLE users;ALTER TABLE users_new RENAME TO users');db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
db.exec(`CREATE TABLE IF NOT EXISTS departments(name TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS workplaces(id INTEGER PRIMARY KEY AUTOINCREMENT,dept TEXT NOT NULL,name TEXT NOT NULL,target REAL,UNIQUE(dept,name));
CREATE TABLE IF NOT EXISTS machines(id INTEGER PRIMARY KEY AUTOINCREMENT,workplace_id INTEGER NOT NULL,name TEXT NOT NULL,UNIQUE(workplace_id,name));
CREATE TABLE IF NOT EXISTS op_workplace(user_id TEXT NOT NULL,workplace_id INTEGER NOT NULL,PRIMARY KEY(user_id,workplace_id));
CREATE TABLE IF NOT EXISTS op_entries(id INTEGER PRIMARY KEY AUTOINCREMENT,date TEXT NOT NULL,shift TEXT NOT NULL CHECK(shift IN('A','B')),workplace_id INTEGER NOT NULL,machine_id INTEGER NOT NULL DEFAULT 0,operator TEXT NOT NULL,actual REAL NOT NULL CHECK(actual>=0),target REAL,status TEXT NOT NULL DEFAULT 'pending',entered_at TEXT,authorized_by TEXT,authorized_at TEXT,UNIQUE(date,shift,workplace_id,machine_id,operator));`);
if(!cols('entry_meta').includes('off_a')){ex('ALTER TABLE entry_meta ADD COLUMN off_a INTEGER NOT NULL DEFAULT 0');ex('ALTER TABLE entry_meta ADD COLUMN off_b INTEGER NOT NULL DEFAULT 0')}
if(!cols('users').includes('remark'))ex('ALTER TABLE users ADD COLUMN remark TEXT');
if(!cols('users').includes('boss')){ex('ALTER TABLE users ADD COLUMN boss TEXT');
    q("SELECT id,dept FROM users WHERE role='operator' AND dept IS NOT NULL").forEach(o=>{const h=q("SELECT id FROM users WHERE role='hod' AND dept=?",o.dept);if(h.length==1)ex('UPDATE users SET boss=? WHERE id=?',h[0].id,o.id)})}
    if(!cols('users').includes('must_change'))ex('ALTER TABLE users ADD COLUMN must_change INTEGER NOT NULL DEFAULT 0');

if(!cols('workplaces').includes('pos'))ex('ALTER TABLE workplaces ADD COLUMN pos INTEGER NOT NULL DEFAULT 999');
ex("UPDATE workplaces SET name='Hydraulic Press' WHERE dept='Housing' AND name='Hydl Press' AND NOT EXISTS(SELECT 1 FROM workplaces WHERE dept='Housing' AND name='Hydraulic Press')");
ex("INSERT OR IGNORE INTO workplaces(dept,name) SELECT 'Housing','Ageing' WHERE EXISTS(SELECT 1 FROM departments WHERE name='Housing')");
['Flatness','Ageing','Cutting','Press Brake','Hydraulic Press','Hand Press'].forEach((n,i)=>ex("UPDATE workplaces SET pos=? WHERE dept='Housing' AND name=?",i+1,n));
q("SELECT m.id,m.name FROM machines m JOIN workplaces w ON w.id=m.workplace_id WHERE w.dept='Housing' AND w.name='Cutting' AND m.name LIKE 'M/c - %'").forEach(m=>ex('UPDATE machines SET name=? WHERE id=?','Cutting Machine '+m.name.slice(-1),m.id));

// (from before) Housing workplaces: order, Hydraulic Press, Ageing, Cutting Machine 1/2/3
if(!cols('workplaces').includes('pos'))ex('ALTER TABLE workplaces ADD COLUMN pos INTEGER NOT NULL DEFAULT 999');
ex("UPDATE workplaces SET name='Hydraulic Press' WHERE dept='Housing' AND name='Hydl Press' AND NOT EXISTS(SELECT 1 FROM workplaces WHERE dept='Housing' AND name='Hydraulic Press')");
ex("INSERT OR IGNORE INTO workplaces(dept,name) SELECT 'Housing','Ageing' WHERE EXISTS(SELECT 1 FROM departments WHERE name='Housing')");
['Flatness','Ageing','Cutting','Press Brake','Hydraulic Press','Hand Press'].forEach((n,i)=>ex("UPDATE workplaces SET pos=? WHERE dept='Housing' AND name=?",i+1,n));
q("SELECT m.id,m.name FROM machines m JOIN workplaces w ON w.id=m.workplace_id WHERE w.dept='Housing' AND w.name='Cutting' AND m.name LIKE 'M/c - %'").forEach(m=>ex('UPDATE machines SET name=? WHERE id=?','Cutting Machine '+m.name.slice(-1),m.id));
// per-person module access + Flatness rows
if(!cols('users').includes('mods'))ex('ALTER TABLE users ADD COLUMN mods TEXT');
db.exec(`CREATE TABLE IF NOT EXISTS flat_rows(id INTEGER PRIMARY KEY AUTOINCREMENT,date TEXT NOT NULL,shift TEXT NOT NULL CHECK(shift IN('A','B')),workplace_id INTEGER NOT NULL,operator TEXT NOT NULL,section TEXT NOT NULL,unit REAL NOT NULL,cl REAL NOT NULL,pcs REAL NOT NULL,wt REAL NOT NULL DEFAULT 0,opv REAL NOT NULL DEFAULT 0,fin INTEGER NOT NULL);CREATE INDEX IF NOT EXISTS flat_k ON flat_rows(date,shift,workplace_id,operator)`);
db.exec(`CREATE TABLE IF NOT EXISTS requests(id INTEGER PRIMARY KEY AUTOINCREMENT,text TEXT NOT NULL,photo TEXT,status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','ongoing','completed')),created_by TEXT NOT NULL,at TEXT NOT NULL,done_at TEXT)`);
const dFresh=!q1("SELECT 1 x FROM sqlite_master WHERE name='disp_entries'");
db.exec(`CREATE TABLE IF NOT EXISTS disp_customers(abbr TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS disp_items(name TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS disp_entries(id INTEGER PRIMARY KEY AUTOINCREMENT,date TEXT NOT NULL,cat TEXT NOT NULL CHECK(cat IN('Industrial','Formwork','Commercial')),unit TEXT NOT NULL DEFAULT 'kg' CHECK(unit IN('kg','pcs')),cust TEXT NOT NULL,bundles REAL NOT NULL DEFAULT 0 CHECK(bundles>=0),qty REAL NOT NULL CHECK(qty>=0),gross REAL NOT NULL DEFAULT 0,tare REAL NOT NULL DEFAULT 0,net REAL NOT NULL DEFAULT 0,entered_by TEXT NOT NULL,entered_at TEXT);
CREATE INDEX IF NOT EXISTS disp_e_d ON disp_entries(date);
CREATE TABLE IF NOT EXISTS disp_bal(id INTEGER PRIMARY KEY AUTOINCREMENT,date TEXT NOT NULL,item TEXT NOT NULL,pcs INTEGER NOT NULL CHECK(pcs>=0),doc TEXT,entered_by TEXT NOT NULL,entered_at TEXT);
CREATE INDEX IF NOT EXISTS disp_b_d ON disp_bal(date)`);
// one-time: admins/HODs who already have saved module ticks also get Dispatches
if(dFresh)q("SELECT id,mods FROM users WHERE mods IS NOT NULL AND role IN('admin','hod')").forEach(u=>{const c=String(u.mods).split(',').filter(Boolean);if(!c.includes('disp'))ex('UPDATE users SET mods=? WHERE id=?',[...c,'disp'].join(','),u.id)});
if(!cols('users').includes('lang'))ex("ALTER TABLE users ADD COLUMN lang TEXT NOT NULL DEFAULT 'en'");
if(!cols('users').includes('lang'))ex("ALTER TABLE users ADD COLUMN lang TEXT NOT NULL DEFAULT 'en'");
db.exec('CREATE TABLE IF NOT EXISTS disp_execs(name TEXT PRIMARY KEY,phone TEXT)');
if(!cols('disp_customers').includes('exec'))ex('ALTER TABLE disp_customers ADD COLUMN exec TEXT');
if(!cols('disp_entries').includes('exec'))ex('ALTER TABLE disp_entries ADD COLUMN exec TEXT');
if(!cols('disp_items').includes('wt'))ex('ALTER TABLE disp_items ADD COLUMN wt REAL NOT NULL DEFAULT 0');
if(!cols('disp_bal').includes('wt'))ex('ALTER TABLE disp_bal ADD COLUMN wt REAL NOT NULL DEFAULT 0');
db.exec('CREATE INDEX IF NOT EXISTS disp_b_doc ON disp_bal(date,doc)');
// RBAC + approvals (additive). user_perm: per user, department (mod) and resource ('*' = whole department). Filled from the old access once, in seed().
db.exec(`CREATE TABLE IF NOT EXISTS user_perm(user_id TEXT NOT NULL,mod TEXT NOT NULL,res TEXT NOT NULL,perms TEXT NOT NULL,PRIMARY KEY(user_id,mod,res));
CREATE TABLE IF NOT EXISTS appr_rule(mod TEXT PRIMARY KEY,req INTEGER NOT NULL DEFAULT 0,levels TEXT NOT NULL DEFAULT 'supervisor',strict INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS appr_log(id INTEGER PRIMARY KEY AUTOINCREMENT,mod TEXT NOT NULL,ref TEXT NOT NULL,act TEXT NOT NULL,lvl INTEGER NOT NULL DEFAULT 0,by TEXT NOT NULL,reason TEXT,at TEXT);
CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT)`);
// Defaults keep today's behaviour: Housing needs one approval (supervisor or above) and its reports still count pending entries; the rest need none.
[['press',0,1],['disp',0,1],['house',1,0],['mach',0,1],['found',0,1]].forEach(([m,r,st])=>ex("INSERT OR IGNORE INTO appr_rule(mod,req,levels,strict) VALUES(?,?,'supervisor',?)",m,r,st));
for(const t of ['entry_meta','op_entries','disp_entries','disp_bal']){const c=cols(t);if(!c.includes('lvl'))ex(`ALTER TABLE ${t} ADD COLUMN lvl INTEGER NOT NULL DEFAULT 0`);if(!c.includes('appr'))ex(`ALTER TABLE ${t} ADD COLUMN appr TEXT`);if(!c.includes('rej'))ex(`ALTER TABLE ${t} ADD COLUMN rej TEXT`)}
for(const t of ['disp_entries','disp_bal']){const c=cols(t);if(!c.includes('status'))ex(`ALTER TABLE ${t} ADD COLUMN status TEXT NOT NULL DEFAULT 'submitted'`);if(!c.includes('auth_by')){ex(`ALTER TABLE ${t} ADD COLUMN auth_by TEXT`);ex(`ALTER TABLE ${t} ADD COLUMN auth_at TEXT`)}}
// Push notifications: one row per subscribed device, and the bell list per user.
db.exec(`CREATE TABLE IF NOT EXISTS push_subs(endpoint TEXT PRIMARY KEY,user_id TEXT NOT NULL,p256dh TEXT NOT NULL,auth TEXT NOT NULL,ua TEXT,at TEXT);
CREATE TABLE IF NOT EXISTS notifs(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id TEXT NOT NULL,title TEXT NOT NULL,body TEXT,url TEXT,tag TEXT,at TEXT,ts INTEGER NOT NULL,rd INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS notifs_u ON notifs(user_id,ts)`);
// MNT: contact phone per user (shown to the MNT team).
if(!cols('users').includes('phone'))ex('ALTER TABLE users ADD COLUMN phone TEXT');
// MNT: a breakdown (press + date) marked completed by the MNT team.
ex('CREATE TABLE IF NOT EXISTS mnt_done(date TEXT NOT NULL,press TEXT NOT NULL,by TEXT,at TEXT,note TEXT,PRIMARY KEY(date,press))');
// Dispatch location (Bhalwani/Supa); older rows stay NULL.
['disp_entries','disp_bal'].forEach(t=>{if(!cols(t).includes('loc'))ex(`ALTER TABLE ${t} ADD COLUMN loc TEXT`)});
// Customer's usual dispatch category (NULL = any); the entry screen lists only that category's customers.
if(!cols('disp_customers').includes('cat'))ex('ALTER TABLE disp_customers ADD COLUMN cat TEXT');
// Transfers between plants (Supa <-> Bhalwani). kg: bundles + weight; pcs: section, packaging (Bundles/Crate), pcs + weight.
db.exec(`CREATE TABLE IF NOT EXISTS disp_transfers(id INTEGER PRIMARY KEY AUTOINCREMENT,date TEXT NOT NULL,from_loc TEXT NOT NULL,to_loc TEXT NOT NULL,unit TEXT NOT NULL DEFAULT 'kg' CHECK(unit IN('kg','pcs')),cust TEXT NOT NULL,bundles REAL NOT NULL DEFAULT 0,section TEXT,pack TEXT,pcs INTEGER NOT NULL DEFAULT 0,wt REAL NOT NULL DEFAULT 0,entered_by TEXT NOT NULL,entered_at TEXT,status TEXT,lvl INTEGER NOT NULL DEFAULT 0,appr TEXT,rej TEXT,auth_by TEXT,auth_at TEXT);
CREATE INDEX IF NOT EXISTS disp_t_d ON disp_transfers(date)`);
// asst = Assistant HOD (role stays 'hod', same permissions); loc = plant the person is based at (Supa/Bhalwani), used for defaults.
if(!cols('users').includes('asst'))ex('ALTER TABLE users ADD COLUMN asst INTEGER NOT NULL DEFAULT 0');
if(!cols('users').includes('loc'))ex('ALTER TABLE users ADD COLUMN loc TEXT');
// BAL dispatches record the customer too (Outward entry picks the customer first).
if(!cols('disp_bal').includes('cust'))ex('ALTER TABLE disp_bal ADD COLUMN cust TEXT');
// Foundry Production: furnace entry (one row per date + furnace, casts as JSON) and log stock addition (one row per date, 8" and 5" rows as JSON).
db.exec(`CREATE TABLE IF NOT EXISTS found_entries(date TEXT NOT NULL,furnace TEXT NOT NULL,cols TEXT NOT NULL,pa INTEGER NOT NULL DEFAULT 0,pb INTEGER NOT NULL DEFAULT 0,entered_by TEXT,entered_at TEXT,PRIMARY KEY(date,furnace));
CREATE TABLE IF NOT EXISTS found_stock(date TEXT PRIMARY KEY,rows TEXT NOT NULL,entered_by TEXT,entered_at TEXT)`);
// Requests: optional PDF attachment (data URL) and its file name.
if(!cols('requests').includes('pdf'))ex('ALTER TABLE requests ADD COLUMN pdf TEXT');if(!cols('requests').includes('pdf_name'))ex('ALTER TABLE requests ADD COLUMN pdf_name TEXT');
// Once: remove SK's mobile number (user account and marketing executive). Re-entering it later is kept.
if(!q1("SELECT 1 x FROM kv WHERE k='sk_phone_cleared'")){ex("UPDATE users SET phone=NULL WHERE id='shrenik.katariya' OR upper(name)='SK'");ex("UPDATE disp_execs SET phone='' WHERE upper(trim(name))='SK' OR lower(name) LIKE 'shrenik%'");ex("INSERT INTO kv VALUES('sk_phone_cleared','1')")}

// Imports module removed (moving to its own app): take it out of every login's modules and permissions. Its imp_* tables and data/media files are kept untouched.
if(!q1("SELECT 1 x FROM kv WHERE k='imp_removed'")){q("SELECT id,mods FROM users WHERE mods LIKE '%imp%'").forEach(u=>ex('UPDATE users SET mods=? WHERE id=?',String(u.mods).split(',').filter(m=>m!='imp').join(','),u.id));ex("DELETE FROM user_perm WHERE mod='imp'");ex("INSERT INTO kv VALUES('imp_removed','1')")}
// Once (2026-12-18): Daily Dispatch access list. Each person is found by name (every word must match, exactly one active non-operator); their Dispatch permissions are replaced. Anyone not matched is skipped and written to the Audit log.
if(!q1("SELECT 1 x FROM kv WHERE k='disp_acl_1'")){const P='view,create,edit,auth,reject,report',L=[['*',P,['Rajesh Gawai','Sandeep Raut','Mangesh Gawai','Rohidas Rohakle','Shudhodhan Dhadse']],['BAL',P,['Naresh Somvanshi','Ajay Soni','Nitesh Kumar','Rahul Kumar']],['Transfers','view',['Jambre']]],us=q("SELECT id,name,mods FROM users WHERE active=1 AND role!='operator'"),w=x=>String(x||'').toLowerCase().split(/[^a-z]+/).filter(Boolean);
 L.forEach(([res,ps,ns])=>ns.forEach(n=>{const m=us.filter(u=>w(n).every(t=>w(u.name).includes(t)));if(m.length!=1){audit('system','Dispatch access not set for '+n+': '+(m.length?m.length+' accounts match':'no account matches'));return}const u=m[0];
  if(u.mods!=null&&!String(u.mods).split(',').includes('disp'))ex('UPDATE users SET mods=? WHERE id=?',String(u.mods).split(',').filter(Boolean).concat('disp').join(','),u.id);ex("DELETE FROM user_perm WHERE user_id=? AND mod='disp'",u.id);ex("INSERT INTO user_perm VALUES(?,'disp',?,?)",u.id,res,ps);audit('system','Dispatch access set for '+u.name+' ('+u.id+'): '+res+' = '+ps)}));ex("INSERT INTO kv VALUES('disp_acl_1','1')")}
// Weighbridge on transfers (single-customer truck: required; shared truck: optional).
{const c=cols('disp_transfers');['gross','tare','net'].forEach(k=>{if(!c.includes(k))ex(`ALTER TABLE disp_transfers ADD COLUMN ${k} REAL NOT NULL DEFAULT 0`)})}
// Dispatch reminders: a staff member marks a day with no dispatches so it stops being reminded.
db.exec('CREATE TABLE IF NOT EXISTS disp_nil(user_id TEXT NOT NULL,date TEXT NOT NULL,at TEXT,PRIMARY KEY(user_id,date))');
// Housing Correction v2 (sheet "Housing Correction Latest"): Regular/OT on top of shift A/B. op_entries is rebuilt once with an ot column in its unique key; every row and id is copied.
if(!cols('op_entries').includes('ot')){const C=cols('op_entries').join(',');db.exec('BEGIN');try{const n=q1('SELECT COUNT(*) c FROM op_entries').c;
 db.exec(`CREATE TABLE op_entries_new(id INTEGER PRIMARY KEY AUTOINCREMENT,date TEXT NOT NULL,shift TEXT NOT NULL CHECK(shift IN('A','B')),ot INTEGER NOT NULL DEFAULT 0,workplace_id INTEGER NOT NULL,machine_id INTEGER NOT NULL DEFAULT 0,operator TEXT NOT NULL,actual REAL NOT NULL CHECK(actual>=0),target REAL,status TEXT NOT NULL DEFAULT 'pending',entered_at TEXT,authorized_by TEXT,authorized_at TEXT,lvl INTEGER NOT NULL DEFAULT 0,appr TEXT,rej TEXT,UNIQUE(date,shift,ot,workplace_id,machine_id,operator))`);
 db.exec(`INSERT INTO op_entries_new(${C}) SELECT ${C} FROM op_entries`);if(q1('SELECT COUNT(*) c FROM op_entries_new').c!=n)throw new Error('op_entries copy mismatch');
 db.exec('DROP TABLE op_entries;ALTER TABLE op_entries_new RENAME TO op_entries');db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
// Entry rows (part R regular / W rework; rs = JSON {reason:pcs}), masters (full lengths, ageing set temp/time, section kg per metre) and ageing charges.
db.exec(`CREATE TABLE IF NOT EXISTS hc_rows(id INTEGER PRIMARY KEY AUTOINCREMENT,entry_id INTEGER NOT NULL,part TEXT NOT NULL DEFAULT 'R',sec TEXT,unit REAL NOT NULL DEFAULT 0,cl REAL NOT NULL DEFAULT 0,tl REAL NOT NULL DEFAULT 0,pb INTEGER NOT NULL DEFAULT 0,wt REAL NOT NULL DEFAULT 0,ok INTEGER NOT NULL DEFAULT 0,nok INTEGER NOT NULL DEFAULT 0,rs TEXT,note TEXT);
CREATE INDEX IF NOT EXISTS hc_rows_e ON hc_rows(entry_id);
CREATE TABLE IF NOT EXISTS hc_len(len REAL PRIMARY KEY);
CREATE TABLE IF NOT EXISTS hc_aset(id INTEGER PRIMARY KEY AUTOINCREMENT,temp REAL NOT NULL,rng REAL NOT NULL DEFAULT 0,hrs REAL NOT NULL);
CREATE TABLE IF NOT EXISTS hc_secwt(sec TEXT PRIMARY KEY,kgm REAL NOT NULL);
CREATE TABLE IF NOT EXISTS hc_age(id INTEGER PRIMARY KEY AUTOINCREMENT,date TEXT NOT NULL,shift TEXT NOT NULL,ot INTEGER NOT NULL DEFAULT 0,workplace_id INTEGER NOT NULL,operator TEXT NOT NULL,oven TEXT NOT NULL,fy TEXT NOT NULL,seq INTEGER NOT NULL,cno TEXT NOT NULL,mno TEXT,set_temp REAL,set_rng REAL,set_hrs REAL,mat TEXT NOT NULL,wt REAL NOT NULL DEFAULT 0,pcs INTEGER NOT NULL DEFAULT 0,start_at TEXT NOT NULL,t_empty REAL,t_load REAL,reach_at TEXT,soak1 REAL,soak2 REAL,xh REAL NOT NULL DEFAULT 0,xr TEXT,out_at TEXT,edited_by TEXT,entered_at TEXT,status TEXT NOT NULL DEFAULT 'submitted',lvl INTEGER NOT NULL DEFAULT 0,appr TEXT,rej TEXT,auth_by TEXT,auth_at TEXT,UNIQUE(oven,fy,seq));
CREATE INDEX IF NOT EXISTS hc_age_d ON hc_age(date)`);
if(!q1('SELECT 1 x FROM hc_len'))ex('INSERT INTO hc_len VALUES(5500)');
ex("INSERT OR IGNORE INTO workplaces(dept,name) SELECT 'Housing','Twist' WHERE EXISTS(SELECT 1 FROM departments WHERE name='Housing')");ex("UPDATE workplaces SET pos=7 WHERE dept='Housing' AND name='Twist'");
// Machine assignments (many people per machine, many machines per person). Ageing ovens are the Ageing workplace's machines.
db.exec('CREATE TABLE IF NOT EXISTS op_machine(user_id TEXT NOT NULL,machine_id INTEGER NOT NULL,PRIMARY KEY(user_id,machine_id))');
{const a=q1("SELECT id FROM workplaces WHERE dept='Housing' AND name='Ageing'");if(a&&!q1('SELECT 1 x FROM machines WHERE workplace_id=?',a.id))['P10','P9','P6'].forEach(n=>ex('INSERT OR IGNORE INTO machines(workplace_id,name) VALUES(?,?)',a.id,n))}
}
module.exports=migrate;
