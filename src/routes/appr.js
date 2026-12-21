'use strict';
// Approvals: authorize / reject (reason required) / undo for Press (ref "date|press"), Housing (ref = op_entries id) and Dispatch (ref "e:id" or "b:id,id" for a BAL doc).
// Approval rules per department: super admin only.
const {db,q1,ex}=require('../db');const {now,audit,bad}=require('../util');const {ALLM,inScope}=require('../access');const {LV,decide}=require('../approval');const {route}=require('../router');
const log=(u,m,ref,act,o,reason)=>{ex('INSERT INTO appr_log(mod,ref,act,lvl,by,reason,at) VALUES(?,?,?,?,?,?,?)',m,ref,act,o.lvl,u.id,reason||null,now());audit(u.id,`${act=='auth'?(o.st=='authorized'?'Authorized':'Approved level '+o.lvl+' of'):act=='reject'?'Rejected':'Undid authorization of'} ${m} entry ${ref}${act=='reject'?' ('+reason+')':''}`)};
function act(u,b){const m=String(b.mod||''),ref=String(b.ref||''),a=String(b.act||''),reason=String(b.reason||'').trim();
 if(m=='press'){const[d,p]=ref.split('|'),e=q1('SELECT * FROM entry_meta WHERE date=? AND press=?',d,p);if(!e)bad('No such entry',404);
  const o=decide(u,m,{st:e.status,lvl:e.lvl,appr:e.appr,owner:e.entered_by,res:p},a,reason);ex('UPDATE entry_meta SET status=?,lvl=?,appr=?,rej=? WHERE date=? AND press=?',o.st,o.lvl,o.appr,o.rej,d,p);log(u,m,ref,a,o,reason);return o}
 if(m=='house'&&ref.startsWith('ag:')){const e=q1('SELECT * FROM hc_age WHERE id=?',+ref.slice(3));if(!e)bad('No such charge',404);if(!inScope(u,e.workplace_id,0,e.operator,e.oven))bad('This charge is not on your ovens or team',403);// ageing charge
  const o=decide(u,m,{st:e.status,lvl:e.lvl,appr:e.appr,owner:e.operator,res:e.workplace_id},a,reason),au=o.st=='authorized';
  ex('UPDATE hc_age SET status=?,lvl=?,appr=?,rej=?,auth_by=?,auth_at=? WHERE id=?',o.st,o.lvl,o.appr,o.rej,au?u.id:null,au?now():null,e.id);log(u,m,`Ageing charge ${e.cno} #${e.id}`,a,o,reason);return o}
 if(m=='house'){const e=q1('SELECT * FROM op_entries WHERE id=?',+ref);if(!e)bad('No such entry',404);if(!inScope(u,e.workplace_id,e.machine_id,e.operator))bad('This entry is not on your machines or team',403);
  const o=decide(u,m,{st:e.status,lvl:e.lvl,appr:e.appr,owner:e.operator,res:e.workplace_id},a,reason),au=o.st=='authorized';
  ex('UPDATE op_entries SET status=?,lvl=?,appr=?,rej=?,authorized_by=?,authorized_at=? WHERE id=?',o.st,o.lvl,o.appr,o.rej,au?u.id:null,au?now():null,e.id);
  const w=q1('SELECT name FROM workplaces WHERE id=?',e.workplace_id);log(u,m,`${e.date} ${e.shift} ${w?w.name:e.workplace_id} #${e.id}`,a,o,reason);return o}
 if(m=='disp'){const[k,l]=ref.split(':'),t=k=='b'?'disp_bal':k=='t'?'disp_transfers':'disp_entries',ids=String(l||'').split(',').map(Number).filter(Boolean).slice(0,200);if(!ids.length)bad('No such entry',404);
  const rs=ids.map(id=>{const r=q1(`SELECT * FROM ${t} WHERE id=?`,id);if(!r)bad('No such entry',404);return r}),r=rs[0];
  if(rs.some(x=>x.status!=r.status||x.date!=r.date||(x.doc||'')!=(r.doc||'')))bad('These rows are not one dispatch');
  const o=decide(u,m,{st:r.status,lvl:r.lvl,appr:r.appr,owner:r.entered_by,res:k=='b'?'BAL':k=='t'?'Transfers':r.cat},a,reason),au=o.st=='authorized';
  db.exec('BEGIN');try{ids.forEach(id=>ex(`UPDATE ${t} SET status=?,lvl=?,appr=?,rej=?,auth_by=?,auth_at=? WHERE id=?`,o.st,o.lvl,o.appr,o.rej,au?u.id:null,au?now():null,id));db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
  log(u,m,`${r.date} ${k=='b'?'BAL doc '+(r.doc||'-'):k=='t'?'Transfer '+r.from_loc+' to '+r.to_loc+' '+r.cust:r.cat+' '+r.cust} #${ids.join(',')}`,a,o,reason);return o}
 bad('Unknown department')}
route('POST','/api/appr','any',(u,b)=>{const o=act(u,b);return{ok:1,st:o.st}});
route('POST','/api/rules','super',(u,b)=>{const m=String(b.mod||'');if(!ALLM.includes(m))bad('Unknown department');
 const lv=(Array.isArray(b.levels)?b.levels:[]).map(String).filter(x=>LV.includes(x)).slice(0,3);if(b.req&&!lv.length)bad('Choose at least one approver');
 ex('INSERT INTO appr_rule(mod,req,levels,strict) VALUES(?,?,?,?) ON CONFLICT(mod) DO UPDATE SET req=excluded.req,levels=excluded.levels,strict=excluded.strict',m,b.req?1:0,(lv.length?lv:['supervisor']).join(','),b.strict?1:0);
 audit(u.id,`Approval rule ${m}: ${b.req?'required, approvers '+lv.join(' > '):'not required'}; reports count ${b.strict?'only authorized':'pending too'}`);return{ok:1}});
module.exports={act};
