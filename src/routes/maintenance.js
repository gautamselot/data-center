'use strict';
// Super-admin maintenance. BACKUPS: create, list, download, delete. PURGE: delete a date range, or everything.
// Every purge makes a 'prepurge' backup first, so it can be undone by restoring that file (see DEPLOY.md).
const path=require('path'),fs=require('fs');const {DatabaseSync}=require('node:sqlite');
const {q1,ex,tx}=require('../db');const {audit,bad}=require('../util');
const {BACKUP_DIR,BACKUP_KEEP,DIR}=require('../config');const {snapshot,strip,list,fileOf,remove}=require('../backup');
const {route}=require('../router');
const b0=path.basename;
route('GET','/api/backups','admin',()=>({dir:BACKUP_DIR,keep:BACKUP_KEEP,list:list()}));
route('POST','/api/backup','admin',u=>{const name=snapshot('manual');audit(u.id,'Backup created '+name);return{name}});
route('GET','/api/backup/download','admin',(u,b,res)=>{const f=fileOf(res.query.get('name'));if(!f)bad('No such backup',404);// Download a cleaned copy: backups made before Dec 2026 still hold sessions.
 const t=path.join(DIR,'download-'+Date.now()+'.db');try{fs.copyFileSync(f,t);strip(t)}catch(e){fs.rmSync(t,{force:true});throw e}audit(u.id,'Backup downloaded '+b0(f));res.file=t;res.temp=1;res.fileName=b0(f);return{}});
route('POST','/api/backup/delete','admin',(u,b)=>{if(!remove(b.name))bad('No such backup',404);audit(u.id,'Backup deleted '+b.name);return{ok:1}});
// ---- restore (GS + MGT): an uploaded backup file or a listed backup. Checked, current data backed up ('prerestore'),
// then the server exits; db.js swaps the file in at the next start (the service manager restarts it).
route('POST','/api/restore','admin',(u,b)=>{if(b.confirm!=='RESTORE')bad('Type RESTORE to confirm');
 const tmp=path.join(DIR,'restore-check.db'),src=b.name?String(b.name):'uploaded file';let buf;
 if(b.name){const f=fileOf(b.name);if(!f)bad('No such backup',404);buf=fs.readFileSync(f)}else buf=Buffer.from(String(b.file||''),'base64');
 if(buf.length<512||buf.subarray(0,16).toString('latin1')!=='SQLite format 3\0')bad('This is not a Data Center backup file');
 fs.writeFileSync(tmp,buf);
 try{const t=new DatabaseSync(tmp);try{const ok=Object.values(t.prepare('PRAGMA integrity_check').get())[0],tb=new Set(t.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name));
  if(ok!=='ok'||!['users','entry_meta','audit_log'].every(x=>tb.has(x))||!t.prepare("SELECT 1 x FROM users WHERE role='admin' AND active=1").get())bad('This is not a valid Data Center backup')}finally{t.close()}}
 catch(e){['','-wal','-shm'].forEach(x=>fs.rmSync(tmp+x,{force:true}));if(e.c)throw e;bad('This file could not be read as a database')}
 const bk=snapshot('prerestore');fs.renameSync(tmp,path.join(DIR,'restore-pending.db'));fs.writeFileSync(path.join(DIR,'restore-pending.json'),JSON.stringify({by:u.id,from:src,bk}));
 audit(u.id,`Restore requested from ${src}. Backup ${bk}`);setTimeout(()=>process.exit(0),800);return{ok:1,backup:bk}});
// ---- purge
const D=/^\d{4}-\d{2}-\d{2}$/;
function scopeOf(b){const sc=b.scope;if(!['press','operator'].includes(sc))bad('Choose what to purge');const from=String(b.from||''),to=String(b.to||'');if(!D.test(from)||!D.test(to)||from>to)bad('Choose a valid date range');
 const t=String(b.target||'');
 if(sc=='press'){if(t&&!q1('SELECT 1 x FROM presses WHERE code=?',t))bad('Unknown press');return{sc,from,to,where:`date BETWEEN ? AND ?${t?' AND press=?':''}`,args:t?[from,to,t]:[from,to]}}
 if(t&&!q1('SELECT 1 x FROM workplaces WHERE id=?',+t))bad('Unknown workplace');return{sc,from,to,where:`date BETWEEN ? AND ?${t?' AND workplace_id=?':''}`,args:t?[from,to,+t]:[from,to]}}
const count=s=>({entries:q1(`SELECT COUNT(*) c FROM ${s.sc=='press'?'entry_meta':'op_entries'} WHERE ${s.where}`,...s.args).c});
route('POST','/api/purge/preview','admin',(u,b)=>count(scopeOf(b)));
route('POST','/api/purge','admin',(u,b)=>{if(b.confirm!=='PURGE')bad('Type PURGE to confirm');const s=scopeOf(b),n=count(s).entries,bk=snapshot('prepurge');
 // Row details go with their entries. Ageing charges are separate records and are kept.
 tx(()=>{if(s.sc=='press'){ex(`DELETE FROM entries WHERE ${s.where}`,...s.args);ex(`DELETE FROM entry_meta WHERE ${s.where}`,...s.args)}else{ex(`DELETE FROM hc_rows WHERE entry_id IN(SELECT id FROM op_entries WHERE ${s.where})`,...s.args);ex(`DELETE FROM flat_rows WHERE ${s.where}`,...s.args);ex(`DELETE FROM op_entries WHERE ${s.where}`,...s.args)}});
 audit(u.id,`Purged ${n} ${s.sc} entries ${s.from} to ${s.to}. Backup ${bk}`);return{deleted:n,backup:bk}});
route('POST','/api/purge/all','admin',(u,b)=>{if(b.confirm!=='PURGE ALL')bad('Type PURGE ALL to confirm');
 const n={press:q1('SELECT COUNT(*) c FROM entry_meta').c,operator:q1('SELECT COUNT(*) c FROM op_entries').c},bk=snapshot('prepurge');
 tx(()=>{ex('DELETE FROM hc_rows');ex('DELETE FROM flat_rows');ex('DELETE FROM entries');ex('DELETE FROM entry_meta');ex('DELETE FROM op_entries')});
 audit(u.id,`Purged ALL entries (${n.press} press days, ${n.operator} operator entries). Backup ${bk}`);return{deleted:n,backup:bk}});
