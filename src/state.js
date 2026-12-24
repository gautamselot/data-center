'use strict';
// What the browser receives from /api/state, shaped per role. pub() = the safe public view of a user.
const {q,ver}=require('./db');const {F}=require('./config');const {modsOf,can,has,permsOf,desig,modOfDept}=require('./access');const {PRESSES}=require('./config');const SECTIONS=require('./sections');const {brkList}=require('./mnt');
// pm (permission grid) only for yourself, or for everyone when the super admin asks.
const pub=(u,full)=>({dg:desig(u),asst:u.asst?1:0,loc:u.loc||'',boss:u.boss||'',...(full?{pm:permsOf(u.id)}:{}),sa:u.super?1:0,dept:u.dept||'',remark:u.remark||'',ph:u.phone||'',lang:u.lang||'en',sup:u.sup?1:0,id:u.id,name:u.name,ini:u.ini,role:u.role,on:u.active,mods:modsOf(u),pr:q('SELECT press FROM hod_press WHERE user_id=?',u.id).map(x=>x.press)});
// What someone who is not Management sees of OTHER people: no phone (except the MNT team's, for MNT users), access details, or remarks outside their department. mods only says "MNT only", which the screens need.
const slim=(x,u)=>{const mn=x.mods=='mnt',p=pub(x);return{...p,ph:mn&&can(u,'mnt')?p.ph:'',remark:x.dept&&x.dept==u.dept?p.remark:'',lang:'en',mods:mn?['mnt']:[],pr:[]}};
// Workplaces: View = all entries there; Create only = your own entries there.
function opState(u){const asg={},masg={};q('SELECT * FROM op_workplace').forEach(a=>(asg[a.user_id]=asg[a.user_id]||[]).push(a.workplace_id));q('SELECT * FROM op_machine').forEach(a=>(masg[a.user_id]=masg[a.user_id]||[]).push(a.machine_id));const mine=asg[u.id]||[],mm=masg[u.id]||[];
 const P=(w,p)=>has(u,modOfDept(w.dept),w.id,p);let wps=q('SELECT * FROM workplaces ORDER BY pos,id').filter(w=>P(w,'view')||P(w,'create'));const vw=new Set(wps.filter(w=>P(w,'view')).map(w=>w.id));
 // Operators/supervisors with assignments see only their workplaces (see access.js scoped/inScope).
 // A supervisor also sees the workplaces of the people who report to them.
 const sc=u.role=='operator'&&(mine.length||mm.length),tw=sc?q('SELECT id FROM users WHERE boss=?',u.id).flatMap(x=>asg[x.id]||[]):[];if(sc)wps=wps.filter(w=>mine.includes(w.id)||tw.includes(w.id));
 wps=wps.map(w=>({id:w.id,dept:w.dept,name:w.name,target:w.target,mine:mine.includes(w.id)?1:0,m:q('SELECT id,name FROM machines WHERE workplace_id=? ORDER BY id',w.id)}));
 const ids=wps.map(w=>w.id);let ents=[],fr=[],hr=[],ag=[];
 if(ids.length){const V=ids.filter(i=>vw.has(i)),O=ids.filter(i=>!vw.has(i)),L=ids.join(',');let oc=` AND (workplace_id IN(${V.join(',')||0}) OR (workplace_id IN(${O.join(',')||0}) AND operator=?))`,oa=[u.id],ac=oc,aa=oa,fc=oc;
  // Scoped: own entries, entries of the people who report to them, and (supervisors) entries on their machines / their machine-less workplaces / their ovens.
  if(sc){const tm=q('SELECT id FROM users WHERE boss=?',u.id).map(x=>x.id),tq=tm.map(()=>'?').join(',')||"''",ov=u.sup&&mm.length?q(`SELECT name FROM machines WHERE id IN(${mm.join(',')})`).map(x=>x.name):[];
   oc=` AND (operator=? OR operator IN(${tq})${u.sup?` OR machine_id IN(${mm.join(',')||0}) OR (machine_id=0 AND workplace_id IN(${mine.join(',')||0}))`:''})`;oa=[u.id,...tm];
   fc=` AND (operator=? OR operator IN(${tq})${u.sup?` OR workplace_id IN(${mine.join(',')||0})`:''})`;ac=` AND (operator=? OR operator IN(${tq}) OR oven IN(${ov.map(()=>'?').join(',')||"''"}))`;aa=[u.id,...tm,...ov]}
  ents=q(`SELECT id,date,shift,ot,workplace_id wp,machine_id mc,operator op,actual,target,status st,authorized_by ab,lvl,appr,rej FROM op_entries WHERE workplace_id IN(${L})${oc} ORDER BY date DESC,id DESC LIMIT 600`,...oa);
  fr=q(`SELECT id,date,shift,workplace_id wp,operator op,section sec,unit,cl,pcs,wt,opv,fin FROM flat_rows WHERE workplace_id IN(${L})${sc?fc:oc} ORDER BY date DESC,id LIMIT 1500`,...oa);
  hr=ents.length?q(`SELECT entry_id e,part p,sec,unit,cl,tl,pb,wt,ok,nok,rs,note FROM hc_rows WHERE entry_id IN(${ents.map(e=>e.id).join(',')}) ORDER BY id`):[];
  ag=q(`SELECT *,workplace_id wp,status st FROM hc_age WHERE workplace_id IN(${L})${ac} ORDER BY start_at DESC,id DESC LIMIT 300`,...aa)}
 if(u.role=='operator'&&!u.sup)[asg,masg].forEach(o=>Object.keys(o).forEach(k=>{if(k!=u.id)delete o[k]}));
 return{depts:q('SELECT name FROM departments ORDER BY name').map(x=>x.name),wps,asg,masg,mm,ents,fr,hr,ag,sec:SECTIONS,hlen:q('SELECT len FROM hc_len ORDER BY len').map(x=>x.len),aset:q('SELECT * FROM hc_aset ORDER BY id'),secwt:q('SELECT * FROM hc_secwt')}}
const rules=()=>Object.fromEntries(q('SELECT * FROM appr_rule').map(r=>[r.mod,{req:r.req,levels:String(r.levels).split(','),strict:r.strict}]));
// Press history (large) for the presses in ps: built once and kept until an entry changes. ev names that version; a browser that already has it is not sent it again.
const BOOT=Date.now().toString(36);let EC={v:-1};
function entsOf(ps){const k=ps.join('-');if(EC.v!=ver.press)EC={v:ver.press};if(EC[k])return EC[k];const pv=new Set(ps),ents={};
 q('SELECT * FROM entry_meta').forEach(m=>{if(pv.has(m.press))ents[m.date+'|'+m.press]={lvl:m.lvl,appr:m.appr||'',rej:m.rej||'',oa:m.off_a,ob:m.off_b,a:{},b:{},rs:{log:m.reason_log||'',brk:m.reason_brk||'',oth:m.reason_oth||'',offa:m.reason_offa||'',offb:m.reason_offb||''},by:m.entered_by,st:m.status}});
 q('SELECT * FROM entries').forEach(r=>{const e=ents[r.date+'|'+r.press];if(!e)return;const o={};F.forEach(k=>o[k]=r[k]);if(r.shift=='A'?e.oa:e.ob){F.forEach(k=>o[k]=0);o.off=1}e[r.shift.toLowerCase()]=o});
 return EC[k]=ents}
function state(u,have){const pb=x=>u.role=='admin'||x.id==u.id?pub(x,!!u.super||x.id==u.id):slim(x,u);if(u.role=='operator'){let us=u.sup?q("SELECT * FROM users WHERE dept=? AND role='operator' ORDER BY rowid",u.dept).map(pb):[];if(!us.some(x=>x.id==u.id))us.unshift(pb(u));return{users:us,dflt:{},tgo:{},ents:{},audit:[],rules:rules(),op:opState(u)}}
 // Press entries only for presses this user may see (View, Create or Reports).
 const ps=PRESSES.map(p=>p[0]).filter(p=>['view','create','report'].some(k=>has(u,'press',p,k))),ev=[BOOT,ver.press,...ps].join('-');
 const users=q('SELECT * FROM users ORDER BY rowid').map(pb),dflt={},tgo={},ents=have==ev?null:entsOf(ps);
 q('SELECT code,default_target t FROM presses').forEach(p=>dflt[p.code]=p.t);q('SELECT * FROM targets').forEach(t=>tgo[t.date+'|'+t.press]=t.tons);
 return{users,dflt,tgo,ents,ev,rules:rules(),audit:u.super?q('SELECT at,user_id u,action t FROM audit_log ORDER BY id DESC LIMIT 300'):[],op:opState(u),mb:brkList(u)}}
module.exports={pub,opState,state};