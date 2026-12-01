'use strict';
// User Management (super admin): create or save an account with role, modules, press access and Housing workplaces in one call.
const {db,q1,ex}=require('../db');
const {PRESSES,DEFAULT_PW}=require('../config');
const {now,audit,hash,uid,bad}=require('../util');
const {ALLM}=require('../access');
const {inits}=require('./bulk');
const {route}=require('../router');
const HOUSE='Housing',roleOf=x=>x=='admin'?['admin',0]:x=='hod'?['hod',0]:x=='supervisor'?['operator',1]:['operator',0];
const tx=fn=>{db.exec('BEGIN');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}};
const arr=v=>Array.isArray(v)?v:[];
function apply(id,b,r,sup){
 const mods=[...new Set(arr(b.mods).map(String).filter(m=>ALLM.includes(m)&&(r!='operator'||m=='house')))];
 const pr=r=='hod'&&mods.includes('press')?[...new Set(arr(b.pr).map(String).filter(p=>PRESSES.some(x=>x[0]==p)))]:[];
 const hw=r!='admin'&&mods.includes('house');
 const wp=hw?[...new Set(arr(b.wp).map(Number).filter(i=>q1('SELECT 1 x FROM workplaces WHERE id=? AND dept=?',i,HOUSE)))]:[];
 ex('UPDATE users SET role=?,sup=?,mods=?,dept=?,lang=? WHERE id=?',r,sup,mods.join(','),hw?HOUSE:null,b.lang=='hi'?'hi':'en',id);
 ex('DELETE FROM hod_press WHERE user_id=?',id);pr.forEach(p=>ex('INSERT INTO hod_press VALUES(?,?)',id,p));
 ex('DELETE FROM op_workplace WHERE user_id=?',id);wp.forEach(i=>ex('INSERT INTO op_workplace VALUES(?,?)',id,i));
 return{mods,pr,wp}}
const nm=b=>String(b.name||'').trim().replace(/\s+/g,' ');
route('POST','/api/um/create','super',(u,b)=>{const n=nm(b);if(!n)bad('Enter a name');if(q1('SELECT 1 x FROM users WHERE lower(name)=?',n.toLowerCase()))bad('A user with this name already exists');
 const[r,sup]=roleOf(b.role),id=uid(n),ini=inits(n);
 tx(()=>{ex('INSERT INTO users(id,name,ini,role,pw_hash,active,created_at) VALUES(?,?,?,?,?,1,?)',id,n,ini,r,hash(DEFAULT_PW),now());apply(id,b,r,sup)});
 audit(u.id,`Created account ${id} (${b.role})`);return{id,ini,password:DEFAULT_PW}});
route('POST','/api/um/save','super',(u,b)=>{const t=q1('SELECT * FROM users WHERE id=?',b.id);if(!t)bad('No such user',404);
 const n=nm(b);if(!n)bad('Enter a name');if(q1('SELECT 1 x FROM users WHERE lower(name)=? AND id<>?',n.toLowerCase(),t.id))bad('A user with this name already exists');
 if(t.super&&b.role!='admin')bad('The super admin must stay Management',403);
 const[r,sup]=roleOf(b.role);const o=tx(()=>{ex('UPDATE users SET name=? WHERE id=?',n,t.id);return apply(t.id,b,r,sup)});
 audit(u.id,`Saved ${t.id}: ${b.role}; modules ${o.mods.join(',')||'none'}; presses ${o.pr.join(',')||'none'}; workplaces ${o.wp.length}`);return{ok:1}});