'use strict';
// Operator module: workplaces, machines, targets, assignments, operator entries, authorization.
const {db,q,q1,ex}=require('../db');const {HC,XR}=require('../config');const SEC=require('../sections');
const {now,today,audit,bad}=require('../util');
const {isMgr,can,wpd,has,setPerm}=require('../access');const {newSt}=require('../approval');
const {route}=require('../router');const {notifyMgmt}=require('../push');
route('POST','/api/op/workplace','any',(u,b)=>{const dept=u.role=='hod'?u.dept:String(b.dept||(q1('SELECT name FROM departments ORDER BY name')||{}).name||'');if(!dept||!isMgr(u,dept))bad('Not allowed',403);const n=String(b.name||'').trim();if(!n)bad('Enter a workplace name');const t=b.target===''||b.target==null?null:Math.max(0,+b.target||0);
 try{ex('INSERT INTO workplaces(dept,name,target) VALUES(?,?,?)',dept,n,t)}catch(e){bad('That workplace already exists')}audit(u.id,`Added workplace ${n} (${dept})`);return{ok:1}});
route('POST','/api/op/machine','any',(u,b)=>{const w=wpd(b.wp);if(!isMgr(u,w.dept,w.id))bad('Not allowed',403);const n=String(b.name||'').trim();if(!n)bad('Enter a machine name');try{ex('INSERT INTO machines(workplace_id,name) VALUES(?,?)',w.id,n)}catch(e){bad('That machine already exists')}audit(u.id,`Added machine ${n} to ${w.name}`);return{ok:1}});
route('POST','/api/op/target','any',(u,b)=>{const w=wpd(b.wp);if(!isMgr(u,w.dept,w.id))bad('Not allowed',403);const t=b.target===''||b.target==null?null:Math.max(0,+b.target||0);ex('UPDATE workplaces SET target=? WHERE id=?',t,w.id);audit(u.id,`Target of ${w.name} = ${t==null?'none':t}`);return{ok:1}});
route('POST','/api/op/assign','any',(u,b)=>{const w=wpd(b.wp);if(!isMgr(u,w.dept,w.id))bad('Not allowed',403);const t=q1('SELECT * FROM users WHERE id=?',b.user);if(!t||t.role!='operator'||t.dept!=w.dept)bad('The operator and the workplace must be in the same department');
 const on=!q1('SELECT 1 x FROM op_workplace WHERE user_id=? AND workplace_id=?',t.id,w.id);if(on)ex('INSERT INTO op_workplace VALUES(?,?)',t.id,w.id);else ex('DELETE FROM op_workplace WHERE user_id=? AND workplace_id=?',t.id,w.id);setPerm(t.id,'house',w.id,'create',on);audit(u.id,`${on?'Assigned':'Unassigned'} ${t.id} ${on?'to':'from'} ${w.name}`);return{ok:1}});
const dte=s=>{s=String(s||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s>today())bad('Invalid or future date');return s},shf=b=>{if(!['A','B'].includes(b.shift))bad('Choose a shift');return b.ot?1:0};// shift A/B, plus ot 0 Regular / 1 OT
const opw=(u,w)=>{if(!w)bad('No such workplace',404);if(u.role=='admin'&&can(u,'house'))return;if(u.role=='hod'&&has(u,'house',w.id,'view'))return;if(u.role!='operator'||!can(u,'house'))bad('Only operators, supervisors, HODs and Management use this form',403);if(!has(u,'house',w.id,'create'))bad('This workplace is not assigned to you',403)};// Management may enter anywhere, an HOD where they can view
// Machines assigned to an operator/supervisor in a workplace (none = all machines there). One person works one shift a day (A or B), never both.
const myMc=(u,w)=>u.role=='operator'?q('SELECT m.id,m.name FROM op_machine o JOIN machines m ON m.id=o.machine_id WHERE o.user_id=? AND m.workplace_id=?',u.id,w.id):[];
const pickMc=(u,w,b,date)=>{const ms=q('SELECT id FROM machines WHERE workplace_id=?',w.id);let mc=0;if(ms.length){mc=+b.mc;if(!ms.some(x=>x.id==mc))bad('Choose a machine')}const my=myMc(u,w);if(my.length&&!my.some(m=>m.id==mc))bad('This machine is not assigned to you',403);
 if(u.role=='operator'&&q1('SELECT 1 x FROM op_entries WHERE date=? AND operator=? AND shift<>?',date,u.id,b.shift))bad('You already have an entry in the other shift on this date. One person cannot work both shifts.');return mc};
route('POST','/api/op/entry','any',(u,b)=>{const date=dte(b.date),ot=shf(b),w=q1('SELECT * FROM workplaces WHERE id=?',+b.wp);opw(u,w);
 const mc=pickMc(u,w,b,date);
 const a=Math.round(+b.actual);if(!isFinite(a)||a<0)bad('Enter the actual output');
 const o=q1('SELECT status FROM op_entries WHERE date=? AND shift=? AND ot=? AND workplace_id=? AND machine_id=? AND operator=?',date,b.shift,ot,w.id,mc,u.id);if(o&&o.status=='authorized')bad('This entry is authorized and locked. Ask your supervisor or HOD.',403);
 ex('INSERT INTO op_entries(date,shift,ot,workplace_id,machine_id,operator,actual,target,entered_at,status) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(date,shift,ot,workplace_id,machine_id,operator) DO UPDATE SET actual=excluded.actual,target=excluded.target,entered_at=excluded.entered_at,status=excluded.status,lvl=0,appr=NULL,rej=NULL',date,b.shift,ot,w.id,mc,u.id,a,w.target,now(),newSt('house'));
 audit(u.id,`Operator entry ${date} ${b.shift} ${w.name} = ${a}`);notifyMgmt(u,'house',`${w.name} entry ${o?'updated':'saved'}`,`${date} · Shift ${b.shift} · ${a}`,`o-${date}-${b.shift}-${w.id}-${u.id}`);return{ok:1}});
// Housing Correction rows (config HC in src/config.js). Output = OK pcs; Flatness regular OK pcs are full bars, so they count x pcs per bar.
route('POST','/api/hc/entry','any',(u,b)=>{const date=dte(b.date),ot=shf(b),w=q1('SELECT * FROM workplaces WHERE id=?',+b.wp);opw(u,w);const F=HC[w.name];if(!F)bad('This workplace has no correction form');
 const mc=pickMc(u,w,b,date);
 const K=[date,b.shift,ot,w.id,mc,u.id],o=q1('SELECT status FROM op_entries WHERE date=? AND shift=? AND ot=? AND workplace_id=? AND machine_id=? AND operator=?',...K);if(o&&o.status=='authorized')bad('This entry is authorized and locked. Ask your supervisor or HOD.',403);
 const L=q('SELECT len FROM hc_len').map(x=>x.len),int=v=>{const x=Math.round(+v||0);if(!(x>=0))bad('Pcs cannot be negative');return x};
 const rows=(Array.isArray(b.rows)?b.rows:[]).slice(0,60).map(r=>{const p=r.p=='W'&&F.W?'W':'R',f=p=='W'?F.WF:F.R,[c,n]=String(r.sec||'').split('|'),s=SEC.find(x=>x[0]==c&&x[1]==+n);if(!s)bad('Choose the section in every row');
  const x={p,sec:s[0],unit:s[1],cl:0,tl:0,pb:0,wt:0,ok:int(r.ok),nok:0,rs:null,note:null};
  if(f.includes('cl')){x.cl=+r.cl;if(!L.includes(x.cl))bad('Choose the full length from the list')}
  if(f.includes('pb'))x.pb=Math.floor(x.cl/x.unit);if(f.includes('tc'))x.tl=x.unit;if(f.includes('wt'))x.wt=Math.max(0,+r.wt||0);
  if(f.includes('fl')){x.cl=+r.fl;x.tl=+r.tl;if(!(x.cl>0&&x.tl>0))bad('Enter the from and to length');if(x.tl>=x.cl)bad('To length must be shorter than from length')}
  if(F.rs&&p=='R'){const m={};F.rs.forEach(([k])=>{const v=int((r.rs||{})[k]);if(v)m[k]=v});x.nok=Object.values(m).reduce((a,v)=>a+v,0);x.rs=x.nok?JSON.stringify(m):null;x.note=m.Others?String(r.note||'').trim().slice(0,200):null;if(m.Others&&!x.note)bad('Write the reason for Others')}
  else x.nok=int(r.nok);
  if(!(x.ok+x.nok>0))bad('Enter OK or Not OK pcs in every row');return x});
 if(!rows.length)bad('Add at least one row');const tot=rows.reduce((a,r)=>a+(r.pb?r.ok*r.pb:r.ok),0);
 db.exec('BEGIN');try{ex('INSERT INTO op_entries(date,shift,ot,workplace_id,machine_id,operator,actual,target,entered_at,status) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(date,shift,ot,workplace_id,machine_id,operator) DO UPDATE SET actual=excluded.actual,target=excluded.target,entered_at=excluded.entered_at,status=excluded.status,lvl=0,appr=NULL,rej=NULL',...K.slice(0,5),u.id,tot,w.target,now(),newSt('house'));
  const id=q1('SELECT id FROM op_entries WHERE date=? AND shift=? AND ot=? AND workplace_id=? AND machine_id=? AND operator=?',...K).id;ex('DELETE FROM hc_rows WHERE entry_id=?',id);
  rows.forEach(r=>ex('INSERT INTO hc_rows(entry_id,part,sec,unit,cl,tl,pb,wt,ok,nok,rs,note) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',id,r.p,r.sec,r.unit,r.cl,r.tl,r.pb,r.wt,r.ok,r.nok,r.rs,r.note));db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 const sl=`Shift ${b.shift}${ot?' OT':''}`;audit(u.id,`${w.name} entry ${date} ${sl} = ${tot} pcs`);notifyMgmt(u,'house',`${w.name} entry ${o?'updated':'saved'}`,`${date} · ${sl} · ${tot} pcs`,`hc-${date}-${b.shift}${ot}-${w.id}-${u.id}`);return{ok:1,total:tot}});
// Housing masters (HOD): full lengths (mm), ageing set temp/range/hours, section weight (kg per metre, for the ageing charge weight).
route('POST','/api/hc/master','any',(u,b)=>{if(!isMgr(u,'Housing'))bad('Only the HOD can change the housing masters',403);const k=b.kind,del=b.op=='del';
 if(k=='len'){const v=+b.len;if(!(v>0))bad('Enter a length');ex(del?'DELETE FROM hc_len WHERE len=?':'INSERT OR IGNORE INTO hc_len VALUES(?)',v)}
 else if(k=='aset'){if(del)ex('DELETE FROM hc_aset WHERE id=?',+b.id);else{const t=+b.temp,r=+b.rng||0,h=+b.hrs;if(!(t>0&&h>0&&r>=0))bad('Enter the temperature and hours');ex('INSERT INTO hc_aset(temp,rng,hrs) VALUES(?,?,?)',t,r,h)}}
 else if(k=='secwt'){const s=String(b.sec||'');if(!SEC.some(x=>x[0]==s))bad('Choose a section');if(del)ex('DELETE FROM hc_secwt WHERE sec=?',s);else{const v=+b.kgm;if(!(v>0))bad('Enter kg per metre');ex('INSERT INTO hc_secwt VALUES(?,?) ON CONFLICT(sec) DO UPDATE SET kgm=excluded.kgm',s,v)}}
 else bad('Invalid list');audit(u.id,`Housing master ${k} ${del?'removed':'saved'} ${[b.len,b.temp,b.rng,b.hrs,b.sec,b.kgm].filter(x=>x!=null&&x!=='').join(' ')}`);return{ok:1}});
// Ageing charge. Charge no QA/AG/<oven>/<financial year>/0001, numbered per oven per year. Any operator of Ageing can complete a charge (out time) until it is authorized.
const TM=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,tm=(v,m,req)=>{v=String(v||'');if(!v&&!req)return null;if(!TM.test(v))bad(m);return v},nv=v=>v===''||v==null?null:isFinite(+v)?+v:bad('Invalid number');
const agw=(u,id)=>{const w=q1('SELECT * FROM workplaces WHERE id=?',+id);if(!w||w.name!='Ageing')bad('Choose the Ageing workplace');if(!has(u,'house',w.id,'edit'))opw(u,w);return w};
route('POST','/api/hc/age','any',(u,b)=>{const w=agw(u,b.wp),o=b.id?q1('SELECT * FROM hc_age WHERE id=?',+b.id):null;if(b.id&&!o)bad('No such charge',404);const ed=has(u,'house',w.id,'edit');
 if(o&&o.status=='authorized'&&!ed)bad('This charge is authorized and locked',403);
 const date=dte(b.date),ot=shf(b),oven=String(b.oven||''),my=myMc(u,w);if(!q1('SELECT 1 x FROM machines WHERE workplace_id=? AND name=?',w.id,oven))bad('Choose the oven');if(my.length&&!my.some(m=>m.name==oven))bad('This oven is not assigned to you',403);if(o&&o.oven!=oven)bad('The oven of a charge cannot change. Delete it and enter it again.');
 const st=q1('SELECT * FROM hc_aset WHERE id=?',+b.aset);if(!st)bad('Choose the set temperature and time');const kg=Object.fromEntries(q('SELECT sec,kgm FROM hc_secwt').map(x=>[x.sec,x.kgm]));
 const mat=(Array.isArray(b.mat)?b.mat:[]).slice(0,30).map(r=>{const[c,n]=String(r.sec||'').split('|'),s=SEC.find(x=>x[0]==c&&x[1]==+n);if(!s)bad('Choose the section in every material row');const cl=+r.cl,pcs=Math.round(+r.pcs);if(!(cl>0&&pcs>0))bad('Enter the cut length and pcs in every material row');
  return{sec:s[0],unit:s[1],cl,pcs,racks:Math.max(0,Math.round(+r.racks||0)),wpc:kg[s[0]]?Math.round(kg[s[0]]*cl)/1000:0}});if(!mat.length)bad('Add the material details');
 const xh=Math.max(0,+b.xh||0),xr=xh?String(b.xr||''):null;if(xh&&!XR.includes(xr))bad('Choose the reason for the extra hours');
 const pcs=mat.reduce((a,r)=>a+r.pcs,0),wt=Math.round(mat.reduce((a,r)=>a+r.pcs*r.wpc,0)*100)/100,
  v=[date,b.shift,ot,String(b.mno||'').trim().slice(0,40)||null,st.temp,st.rng,st.hrs,JSON.stringify(mat),wt,pcs,tm(b.start_at,'Enter the ageing start time',1),nv(b.t_empty),nv(b.t_load),tm(b.reach_at,'Invalid time when temperature reached'),nv(b.soak1),nv(b.soak2),xh,xr,tm(b.out_at,'Invalid ageing out time'),now()];
 let cno;if(o){cno=o.cno;const s2=o.status=='authorized'?o.status:newSt('house');ex(`UPDATE hc_age SET date=?,shift=?,ot=?,mno=?,set_temp=?,set_rng=?,set_hrs=?,mat=?,wt=?,pcs=?,start_at=?,t_empty=?,t_load=?,reach_at=?,soak1=?,soak2=?,xh=?,xr=?,out_at=?,entered_at=?,edited_by=?,status=?,lvl=CASE WHEN ?='authorized' THEN lvl ELSE 0 END,appr=CASE WHEN ?='authorized' THEN appr END,rej=NULL WHERE id=?`,...v,u.id,s2,s2,s2,o.id)}
 // The same charge sent again (weak internet, retry) returns the first one. Every field except the save time must match.
 else{const V=['date','shift','ot','mno','set_temp','set_rng','set_hrs','mat','wt','pcs','start_at','t_empty','t_load','reach_at','soak1','soak2','xh','xr','out_at'],d=q1(`SELECT cno FROM hc_age WHERE oven=? AND operator=? AND status!='rejected' AND ${V.map(k=>k+' IS ?').join(' AND ')}`,oven,u.id,...v.slice(0,-1));if(d)return{ok:1,cno:d.cno};
  const y=+date.slice(0,4)-(+date.slice(5,7)<4?1:0),fy=String(y%100).padStart(2,'0')+'-'+String((y+1)%100).padStart(2,'0'),seq=(q1('SELECT MAX(seq) m FROM hc_age WHERE oven=? AND fy=?',oven,fy).m||0)+1;cno=`QA/AG/${oven}/${fy}/${String(seq).padStart(4,'0')}`;
  ex('INSERT INTO hc_age(date,shift,ot,mno,set_temp,set_rng,set_hrs,mat,wt,pcs,start_at,t_empty,t_load,reach_at,soak1,soak2,xh,xr,out_at,entered_at,workplace_id,operator,oven,fy,seq,cno,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',...v,w.id,u.id,oven,fy,seq,cno,newSt('house'))}
 audit(u.id,`Ageing charge ${o?'updated':'saved'} ${cno} ${pcs} pcs`);notifyMgmt(u,'house',`Ageing charge ${o?'updated':'saved'}`,`${cno} · ${pcs} pcs${b.out_at?' · out '+String(b.out_at).replace('T',' '):''}`,`ag-${cno}`);return{ok:1,cno}});
route('POST','/api/hc/age/del','any',(u,b)=>{const o=q1('SELECT * FROM hc_age WHERE id=?',+b.id);if(!o)bad('No such charge',404);const ed=has(u,'house',o.workplace_id,'edit');
 if(!ed&&(o.operator!=u.id||o.status=='authorized'))bad('You can delete only your own charge before it is authorized',403);ex('DELETE FROM hc_age WHERE id=?',o.id);audit(u.id,`Deleted ageing charge ${o.cno}`);return{ok:1}});
// Machines: rename or remove (only when nothing was entered on it). Renaming an oven renames it on its ageing charges too.
route('POST','/api/op/machine/set','any',(u,b)=>{const m=q1('SELECT * FROM machines WHERE id=?',+b.id);if(!m)bad('No such machine',404);const w=wpd(m.workplace_id);if(!isMgr(u,w.dept,w.id))bad('Not allowed',403);
 if(b.del){if(q1('SELECT 1 x FROM op_entries WHERE machine_id=?',m.id)||q1('SELECT 1 x FROM hc_age WHERE workplace_id=? AND oven=?',w.id,m.name))bad('This machine has entries, so it cannot be removed. Rename it instead.');
  ex('DELETE FROM op_machine WHERE machine_id=?',m.id);ex('DELETE FROM machines WHERE id=?',m.id);audit(u.id,`Removed machine ${m.name} from ${w.name}`);return{ok:1}}
 const n=String(b.name||'').trim().slice(0,60);if(!n)bad('Enter a machine name');if(q1('SELECT 1 x FROM machines WHERE workplace_id=? AND name=? AND id<>?',w.id,n,m.id))bad('That machine already exists');
 ex('UPDATE machines SET name=? WHERE id=?',n,m.id);ex('UPDATE hc_age SET oven=? WHERE workplace_id=? AND oven=?',n,w.id,m.name);audit(u.id,`Renamed machine ${m.name} to ${n} (${w.name})`);return{ok:1}});
// Assign or unassign a person (operator or supervisor) to a machine. Their workplace follows: assigned while any of its machines is.
route('POST','/api/op/massign','any',(u,b)=>{const m=q1('SELECT * FROM machines WHERE id=?',+b.mc);if(!m)bad('No such machine',404);const w=wpd(m.workplace_id);if(!isMgr(u,w.dept,w.id))bad('Not allowed',403);
 const t=q1('SELECT * FROM users WHERE id=?',b.user);if(!t||t.role!='operator'||t.dept!=w.dept)bad('The person and the machine must be in the same department');
 const on=!q1('SELECT 1 x FROM op_machine WHERE user_id=? AND machine_id=?',t.id,m.id);if(on)ex('INSERT INTO op_machine VALUES(?,?)',t.id,m.id);else ex('DELETE FROM op_machine WHERE user_id=? AND machine_id=?',t.id,m.id);
 const any=!!q1('SELECT 1 x FROM op_machine o JOIN machines m ON m.id=o.machine_id WHERE o.user_id=? AND m.workplace_id=?',t.id,w.id);
 if(any)ex('INSERT OR IGNORE INTO op_workplace VALUES(?,?)',t.id,w.id);else ex('DELETE FROM op_workplace WHERE user_id=? AND workplace_id=?',t.id,w.id);setPerm(t.id,'house',w.id,'create',any);
 audit(u.id,`${on?'Assigned':'Unassigned'} ${t.id} ${on?'to':'from'} ${w.name} · ${m.name}`);return{ok:1}});
// Reports to: operator -> supervisor, HOD or Management; supervisor -> HOD or Management.
route('POST','/api/op/boss','any',(u,b)=>{const t=q1('SELECT * FROM users WHERE id=?',b.user);if(!t||t.role!='operator'||!isMgr(u,t.dept||'Housing'))bad('Not allowed',403);const bo=String(b.boss||'');
 if(bo){const x=q1('SELECT * FROM users WHERE id=? AND active=1',bo);if(!x||x.id==t.id||(x.role=='operator'&&(!x.sup||t.sup)))bad('Choose a supervisor or HOD from the list')}
 ex('UPDATE users SET boss=? WHERE id=?',bo||null,t.id);audit(u.id,`${t.id} reports to ${bo||'nobody'}`);return{ok:1}});
