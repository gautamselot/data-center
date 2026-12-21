'use strict';
// Permission helpers: module access (modsOf/can), per-resource permissions (has), designation (desig), manager check (isMgr), workplace lookup (wpd).
const {q,q1,ex}=require('./db');const {bad}=require('./util');
// mnt = MNT (maintenance): sees only breakdowns of the presses ticked for it (resource = press code) and gets their alerts.
const ALLM=['press','disp','house','mach','found','mnt'];
// users.mods = comma list set in User Management (the departments a user belongs to); NULL = default for the role.
const modsOf=u=>u.mods!=null?String(u.mods).split(',').filter(Boolean):u.role=='admin'?ALLM:u.role=='operator'?['house']:['press','disp'].concat(u.dept?['house']:[]);
const can=(u,m)=>modsOf(u).includes(m);
// RBAC. user_perm(user_id,mod,res,perms): res = press code, workplace id, dispatch category, or '*' = the whole department (also future resources).
const PERMS=['view','create','edit','auth','reject','report','master'],PA=PERMS.join(',');
const RANK={operator:0,supervisor:1,hod:2,management:3,admin:4};
const desig=u=>u.super?'admin':u.role=='admin'?'management':u.role=='hod'?'hod':u.sup?'supervisor':'operator';
const DM={Housing:'house','Machine Shop':'mach',Foundry:'found'},modOfDept=d=>DM[d]||'house';
const permsOf=id=>{const o={};q('SELECT mod,res,perms FROM user_perm WHERE user_id=?',id).forEach(r=>{(o[r.mod]=o[r.mod]||{})[r.res]=r.perms});return o};
const has=(u,m,res,p)=>{if(u.super)return true;if(!can(u,m))return false;return q('SELECT perms FROM user_perm WHERE user_id=? AND mod=? AND res IN(?,?)',u.id,m,String(res==null?'*':res),'*').some(r=>r.perms.split(',').includes(p))};
const setPerm=(uid,m,res,p,on)=>{res=String(res);const r=q1('SELECT perms FROM user_perm WHERE user_id=? AND mod=? AND res=?',uid,m,res),s=new Set(r?r.perms.split(',').filter(Boolean):[]);on?s.add(p):s.delete(p);
 if(!s.size)ex('DELETE FROM user_perm WHERE user_id=? AND mod=? AND res=?',uid,m,res);else ex('INSERT INTO user_perm VALUES(?,?,?,?) ON CONFLICT(user_id,mod,res) DO UPDATE SET perms=excluded.perms',uid,m,res,PERMS.filter(x=>s.has(x)).join(','))};
// What each user could do before RBAC, written out as explicit permissions (used once by the migration, and for accounts made without a permission grid).
function legacyPerms(u){const m=modsOf(u),o=[],H=u.dept=='Housing',wps=()=>q('SELECT workplace_id w FROM op_workplace WHERE user_id=?',u.id).map(x=>String(x.w));
 if(u.role=='admin'){m.forEach(x=>o.push([x,'*',PA]));return o}
 if(u.role=='hod'){if(m.includes('press'))q('SELECT press FROM hod_press WHERE user_id=?',u.id).forEach(p=>o.push(['press',p.press,'view,create,report']));
  if(m.includes('disp'))o.push(['disp','*','view,create,report']);if(m.includes('house')&&H)o.push(['house','*','view,edit,auth,reject,report,master']);
  ['mach','found'].forEach(x=>{if(m.includes(x))o.push([x,'*','view,create,report'])});return o}
 if(m.includes('house')){if(u.sup&&H)o.push(['house','*','view,auth,reject']);wps().forEach(w=>o.push(['house',w,'create']))}
 return o}
const isMgr=(u,dept,wp)=>has(u,modOfDept(dept),wp==null?'*':wp,'master'),wpd=id=>{const w=q1('SELECT * FROM workplaces WHERE id=?',+id);if(!w)bad('No such workplace',404);return w};
// Operators and supervisors with machine or workplace assignments act only on their machines (a workplace without machines: the workplace) and on the people who report to them.
const scoped=u=>u.role=='operator'&&!!q1('SELECT 1 x FROM op_workplace WHERE user_id=? UNION SELECT 1 FROM op_machine WHERE user_id=?',u.id,u.id);
const inScope=(u,wp,mc,owner,oven)=>{if(!scoped(u)||owner==u.id||q1('SELECT 1 x FROM users WHERE id=? AND boss=?',owner,u.id))return true;
 if(oven!=null)return!!q1('SELECT 1 x FROM op_machine o JOIN machines m ON m.id=o.machine_id WHERE o.user_id=? AND m.workplace_id=? AND m.name=?',u.id,wp,oven);
 return!!(mc?q1('SELECT 1 x FROM op_machine WHERE user_id=? AND machine_id=?',u.id,mc):q1('SELECT 1 x FROM op_workplace WHERE user_id=? AND workplace_id=?',u.id,wp))};
module.exports={scoped,inScope,ALLM,modsOf,can,isMgr,wpd,PERMS,RANK,desig,DM,modOfDept,permsOf,has,setPerm,legacyPerms};
