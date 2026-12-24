'use strict';
// Opens the SQLite database (data/datacenter.db) and exposes tiny query helpers.
//   q(sql,...args)  -> all rows      q1(sql,...args) -> first row      ex(sql,...args) -> run (insert/update/delete)
const fs=require('fs'),path=require('path');const {DatabaseSync}=require('node:sqlite');
const {DIR}=require('./config');fs.mkdirSync(DIR,{recursive:true});
const F=path.join(DIR,'datacenter.db'),P=path.join(DIR,'restore-pending'),A=P+'.json';
// A restore asked for in Backup and purge (routes/maintenance.js) is swapped in here, before the database opens.
if(fs.existsSync(P+'.db')){['-wal','-shm'].forEach(x=>fs.rmSync(F+x,{force:true}));fs.renameSync(P+'.db',F)}
const db=new DatabaseSync(F);
db.exec('PRAGMA busy_timeout=10000');
// ver.press goes up on every write to the press history, so state.js knows when it changed.
const ver={press:0};
const q=(s,...a)=>db.prepare(s).all(...a),q1=(s,...a)=>db.prepare(s).get(...a),ex=(s,...a)=>{if(/\b(entries|entry_meta)\b/.test(s))ver.press++;return db.prepare(s).run(...a)};
if(fs.existsSync(A)){try{const r=JSON.parse(fs.readFileSync(A,'utf8'));ex('DELETE FROM sessions');/* everyone signs in again */ex('INSERT INTO audit_log(at,user_id,action) VALUES(?,?,?)',new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}),r.by,`Restored database from ${r.from}. Data before the restore: ${r.bk}`)}catch(e){console.error('Restore log failed',e.message)}fs.rmSync(A,{force:true})}
// All or nothing: every write in fn is undone if one fails.
const tx=fn=>{db.exec('BEGIN');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}};
const cols=t=>q(`PRAGMA table_info(${t})`).map(c=>c.name);
module.exports={db,q,q1,ex,tx,cols,ver};
