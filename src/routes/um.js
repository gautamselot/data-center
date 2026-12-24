'use strict';
// User Management (super admin): create or save an account with role, modules, press access and Housing workplaces in one call.
const {db,q,q1,ex}=require('../db');
const {PRESSES}=require('../config');
const {now,audit,hash,uid,rpw,bad}=require('../util');
const {ALLM,PERMS,DM,legacyPerms}=require('../access');
const RES={press:()=>PRESSES.map(p=>p[0]),mnt:()=>PRESSES.map(p=>p[0]),disp:()=>['Industrial','Formwork','Commercial','BAL','Transfers']},wpsOf=m=>{const d=Object.keys(DM).find(k=>DM[k]==m);return q('SELECT id FROM workplaces WHERE dept=?',d).map(x=>String(x.id))},resOf=m=>RES[m]?RES[m]():wpsOf(m);
const {inits}=require('./bulk');
const {route}=require('../router');
const HOUSE='Housing',roleOf=x=>x=='admin'?['admin',0]:x=='hod'||x=='asst'?['hod',0]:x=='supervisor'?['operator',1]:['operator',0];
const tx=fn=>{db.exec('BEGIN');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}};
const arr=v=>Array.isArray(v)?v:[];
function apply(id,b,r,sup){
 const mods=[...new Set(arr(b.mods).map(String).filter(m=>ALLM.includes(m)&&(r!='operator'||m=='house')))];
 const pr=r=='hod'&&mods.includes('press')?[...new Set(arr(b.pr).map(String).filter(p=>PRESSES.some(x=>x[0]==p)))]:[];
 const hw=r!='admin'&&mods.includes('house');
 const wp=hw?[...new Set(arr(b.wp).map(Number).filter(i=>q1('SELECT 1 x FROM workplaces WHERE id=? AND dept=?',i,HOUSE)))]:[];
 ex('UPDATE users SET role=?,sup=?,mods=?,dept=?,lang=?,asst=?,loc=? WHERE id=?',r,sup,mods.join(','),hw?HOUSE:null,b.lang=='hi'?'hi':'en',b.role=='asst'?1:0,['Supa','Bhalwani'].includes(b.loc)?b.loc:null,id);if(b.phone!==undefined)ex('UPDATE users SET phone=? WHERE id=?',String(b.phone||'').replace(/[^\d+ ]/g,'').trim().slice(0,20)||null,id);
 // Permission grid [[module,resource,'view,create,...'],...]; resource '*' = whole department. Without a grid the old role defaults apply.
 let rows=null;if(Array.isArray(b.perm)){const seen=new Set();rows=[];b.perm.slice(0,500).forEach(x=>{if(!Array.isArray(x))return;const m=String(x[0]),rs=String(x[1]),ps=PERMS.filter(p=>String(x[2]||'').split(',').includes(p));
  if(!mods.includes(m)||!ps.length||seen.has(m+'|'+rs)||(rs!='*'&&!resOf(m).includes(rs)))return;seen.add(m+'|'+rs);rows.push([m,rs,ps.join(',')])})}
 const cr=m=>rows.filter(x=>x[0]==m&&x[2].split(',').includes('create')).flatMap(x=>x[1]=='*'?resOf(m):[x[1]]);
 const pr2=rows&&r!='admin'?[...new Set(cr('press'))]:pr,wp2=rows?(hw?[...new Set(cr('house'))].map(Number):[]):wp;
 ex('DELETE FROM hod_press WHERE user_id=?',id);pr2.forEach(p=>ex('INSERT INTO hod_press VALUES(?,?)',id,p));
 ex('DELETE FROM op_workplace WHERE user_id=?',id);wp2.forEach(i=>ex('INSERT INTO op_workplace VALUES(?,?)',id,i));
 if(!rows)rows=legacyPerms(q1('SELECT * FROM users WHERE id=?',id));
 ex('DELETE FROM user_perm WHERE user_id=?',id);rows.forEach(([m,rs,ps])=>ex('INSERT INTO user_perm VALUES(?,?,?,?)',id,m,rs,ps));
 if(b.boss!==undefined){const bo=String(b.boss||'');if(bo&&(bo==id||!q1('SELECT 1 x FROM users WHERE id=?',bo)))bad('Choose who this person reports to from the list');ex('UPDATE users SET boss=? WHERE id=?',bo||null,id)}
 return{mods,pr:pr2,wp:wp2,n:rows.length}}
// Permissions as text for the audit log: "press P9: view,create; ..."
const pt=id=>q('SELECT mod,res,perms FROM user_perm WHERE user_id=? ORDER BY mod,res',id).map(r=>`${r.mod} ${r.res}: ${r.perms}`).join('; ')||'none';
const nm=b=>String(b.name||'').trim().replace(/\s+/g,' ');
route('POST','/api/um/create','super',(u,b)=>{const n=nm(b);if(!n)bad('Enter a name');if(q1('SELECT 1 x FROM users WHERE lower(name)=?',n.toLowerCase()))bad('A user with this name already exists');
 const[r,sup]=roleOf(b.role),id=uid(n),ini=inits(n),pw=rpw();
 tx(()=>{ex('INSERT INTO users(id,name,ini,role,pw_hash,active,created_at) VALUES(?,?,?,?,?,1,?)',id,n,ini,r,hash(pw),now());apply(id,b,r,sup)});
 audit(u.id,`Created account ${id} (${b.role}). Permissions: ${pt(id)}`);return{id,ini,password:pw}});
route('POST','/api/um/save','super',(u,b)=>{const t=q1('SELECT * FROM users WHERE id=?',b.id);if(!t)bad('No such user',404);
 const n=nm(b);if(!n)bad('Enter a name');if(q1('SELECT 1 x FROM users WHERE lower(name)=? AND id<>?',n.toLowerCase(),t.id))bad('A user with this name already exists');
 if(t.super&&b.role!='admin')bad('The super admin must stay Management',403);
 const[r,sup]=roleOf(b.role),p0=pt(t.id);const o=tx(()=>{ex('UPDATE users SET name=? WHERE id=?',n,t.id);return apply(t.id,b,r,sup)});
 audit(u.id,`Saved ${t.id}: ${b.role}; modules ${o.mods.join(',')||'none'}; presses ${o.pr.join(',')||'none'}; workplaces ${o.wp.length}; ${o.n} permission rows${b.boss!==undefined?'; reports to '+(b.boss||'nobody'):''}`);const p1=pt(t.id);if(p0!=p1)audit(u.id,`Permissions of ${t.id} changed from [${p0}] to [${p1}]`);return{ok:1}});