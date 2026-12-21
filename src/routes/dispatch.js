'use strict';
// Daily Dispatches. Masters (marketing executives, customer abbreviations, BAL items): Management/Admin. Entries: anyone with the module (not operators).
const {db,q,q1,ex}=require('../db');const {now,today,audit,bad}=require('../util');const {can,has}=require('../access');const {newSt}=require('../approval');const {notify}=require('../push');const {route}=require('../router');
const CATS=['Industrial','Formwork','Commercial'],D=/^\d{4}-\d{2}-\d{2}$/,MK={cust:['disp_customers','abbr',20],item:['disp_items','name',60],exec:['disp_execs','name',60]};
const gate=u=>{if(u.role=='operator'||!can(u,'disp'))bad('No access to Daily Dispatches',403)};
const dt=s=>{s=String(s||'');if(!D.test(s)||s>today())bad('Invalid or future date');return s};
const nn=(v,m)=>{const x=+v;if(!isFinite(x)||x<0)bad(m);return x};
const own=(u,t,id)=>{const r=q1(`SELECT * FROM ${t} WHERE id=?`,+id);if(!r)bad('No such entry',404);const ed=has(u,'disp',t=='disp_bal'?'BAL':t=='disp_transfers'?'Transfers':r.cat,'edit');if(!ed&&r.entered_by!=u.id)bad('You can change only your own entries',403);if(!ed&&r.status=='authorized')bad('This dispatch is authorized and locked',403);return r};
// Categories (Industrial, Formwork, Commercial, BAL) are the dispatch resources. View = everyone's entries; Create only = own entries.
const cv=(u,c)=>has(u,'disp',c,'view'),cc=(u,c)=>has(u,'disp',c,'create'),M=u=>{if(!has(u,'disp','*','master'))bad('Only Management can change the master data',403)};
const xv=v=>{v=String(v||'').trim();if(v&&!q1('SELECT 1 x FROM disp_execs WHERE name=?',v))bad('Unknown marketing executive');return v||null};
const LOC=['Bhalwani','Supa'],lc=v=>{if(!LOC.includes(v))bad('Choose the location');return v};
const ct=v=>{v=String(v||'');if(v&&![...CATS,'BAL'].includes(v))bad('Invalid category');return v||null};
// Alert the management logins (MGT) and the super admin who see Dispatch, like press entries.
const nt=(u,title,body)=>notify(q("SELECT * FROM users WHERE active=1 AND role='admin'").filter(x=>x.id!=u.id&&can(x,'disp')).map(x=>x.id),{title,body:`${body} · by ${u.ini||u.name}`.slice(0,200),url:'/',tag:'d'+Date.now()});
// Weighbridge gross/tare: required for a single-customer truck, optional when several customers share the truck (b.multi).
const wb=b=>{const g=nn(b.gross||0,'Invalid gross'),t=nn(b.tare||0,'Invalid tare');if(!b.multi&&!(g>0&&t>0))bad('Enter the weighbridge gross and tare');if(t>g)bad('Tare cannot be more than gross');return[g,t,Math.round((g-t)*100)/100]};
const rw=v=>Math.round(nn(v||0,'Invalid weight')*1000)/1000;
route('GET','/api/disp/data','any',(u,b,res)=>{gate(u);const f=res.query.get('from')||today(),t=res.query.get('to')||f;if(!D.test(f)||!D.test(t))bad('Invalid dates');
 // Customers: only those of the categories the user has; all of them with every category or Transfers (transfers use any customer).
 const A=[...CATS,'BAL','Transfers'].filter(c=>cv(u,c)||cc(u,c)),all=A.includes('Transfers')||[...CATS,'BAL'].every(c=>A.includes(c));
 return{cust:q('SELECT abbr,exec,cat FROM disp_customers ORDER BY abbr COLLATE NOCASE').filter(x=>all||A.includes(x.cat)),items:q('SELECT name,wt FROM disp_items ORDER BY name COLLATE NOCASE'),execs:q('SELECT name,phone FROM disp_execs ORDER BY name COLLATE NOCASE'),
  ents:q('SELECT id,date,loc,cat,unit,cust,exec,bundles,qty,gross,tare,net,entered_by who,status st,lvl,appr,rej FROM disp_entries WHERE date BETWEEN ? AND ? ORDER BY date DESC,id DESC LIMIT 3000',f,t).filter(r=>cv(u,r.cat)||(cc(u,r.cat)&&r.who==u.id)),
  bal:q('SELECT id,date,loc,cust,item,pcs,wt,doc,entered_by who,status st,lvl,appr,rej FROM disp_bal WHERE date BETWEEN ? AND ? ORDER BY date DESC,id DESC LIMIT 3000',f,t).filter(r=>cv(u,'BAL')||(cc(u,'BAL')&&r.who==u.id)),
  trf:q("SELECT id,date,from_loc,to_loc,unit,cust,bundles,section,pack,pcs,wt,gross,tare,net,'Transfers' cat,entered_by who,status st,lvl,appr,rej FROM disp_transfers WHERE date BETWEEN ? AND ? ORDER BY date DESC,id DESC LIMIT 3000",f,t).filter(r=>cv(u,'Transfers')||(cc(u,'Transfers')&&r.who==u.id)),
  secs:q("SELECT section FROM disp_transfers WHERE COALESCE(section,'')!='' GROUP BY section ORDER BY MAX(id) DESC LIMIT 3").map(r=>r.section),
  tloc:(q1('SELECT from_loc l FROM disp_transfers WHERE entered_by=? ORDER BY id DESC',u.id)||q1('SELECT loc l FROM disp_entries WHERE entered_by=? AND loc IS NOT NULL ORDER BY id DESC',u.id)||{}).l||null}});
// Transfers between plants. kg: customer, bundles, total weight. pcs: customer, section no, packaging (Bundles/Crate), pcs, weight.
route('POST','/api/disp/transfer','any',(u,b)=>{gate(u);if(!cc(u,'Transfers'))bad('You cannot enter transfers',403);const date=dt(b.date),fr=lc(b.from),to=lc(b.to);if(fr==to)bad('From and To must be different');
 const unit=b.unit=='pcs'?'pcs':'kg',cust=String(b.cust||'');if(!q1('SELECT 1 x FROM disp_customers WHERE abbr=?',cust))bad('Choose a customer from the list');
 const wt=Math.round(nn(b.qty||0,'Invalid weight')*100)/100,[g,t,net]=wb(b);let bun=0,sec=null,pack=null,pcs=0;
 if(unit=='kg'){bun=nn(b.bundles||0,'Invalid bundles');if(!(wt>0))bad('Enter the total weight')}
 else{sec=String(b.section||'').trim().slice(0,40);if(!sec)bad('Enter the section no');pack=b.pack=='Crate'?'Crate':'Bundles';pcs=Math.round(nn(b.pcs,'Enter the number of pcs'));if(!(pcs>0))bad('Enter the number of pcs')}
 if(!b.id&&!b.force){const d=q1("SELECT id FROM disp_transfers WHERE date=? AND from_loc=? AND to_loc=? AND cust=? AND unit=? AND bundles=? AND pcs=? AND wt=? AND COALESCE(section,'')=? AND status!='rejected'",date,fr,to,cust,unit,bun,pcs,wt,sec||'');if(d)bad('Already saved: the same transfer is entry #'+d.id+' on this date.',409)}
 if(b.id){const o=own(u,'disp_transfers',b.id),st=o.status=='authorized'?o.status:newSt('disp');ex("UPDATE disp_transfers SET date=?,from_loc=?,to_loc=?,unit=?,cust=?,bundles=?,section=?,pack=?,pcs=?,wt=?,gross=?,tare=?,net=?,entered_at=?,status=?,lvl=CASE WHEN ?='authorized' THEN lvl ELSE 0 END,appr=CASE WHEN ?='authorized' THEN appr END,rej=NULL WHERE id=?",date,fr,to,unit,cust,bun,sec,pack,pcs,wt,g,t,net,now(),st,st,st,+b.id)}
 else ex('INSERT INTO disp_transfers(date,from_loc,to_loc,unit,cust,bundles,section,pack,pcs,wt,gross,tare,net,entered_by,entered_at,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',date,fr,to,unit,cust,bun,sec,pack,pcs,wt,g,t,net,u.id,now(),newSt('disp'));
 audit(u.id,`Transfer ${b.id?'updated':'saved'} ${date} ${fr} to ${to} ${cust} ${unit=='kg'?wt+' kg':pcs+' pcs'}`);nt(u,`Transfer ${b.id?'updated':'entered'}: ${fr} to ${to}`,`${date} · ${cust} · ${unit=='kg'?wt+' kg':pcs+' pcs'}`);return{ok:1}});
route('POST','/api/disp/entry','any',(u,b)=>{gate(u);const date=dt(b.date);if(!CATS.includes(b.cat))bad('Choose a category');if(!cc(u,b.cat))bad('You cannot enter '+b.cat+' dispatches',403);
 const unit=b.unit=='pcs'?'pcs':'kg',cust=String(b.cust||''),cu=q1('SELECT exec FROM disp_customers WHERE abbr=?',cust);if(!cu)bad('Choose a customer from the list');
 const mx=xv(b.exec)||cu.exec||null,loc=lc(b.loc);
 const qty=nn(b.qty,'Enter the total quantity'),bun=nn(b.bundles||0,'Invalid bundles'),[g,t,net]=wb(b);
 if(!(qty>0))bad('Enter the total quantity');
 // Double-save guard: same dispatch already on record that day -> ask the user first (force=1 saves anyway).
 if(!b.id&&!b.force){const d=q1("SELECT id FROM disp_entries WHERE date=? AND cat=? AND cust=? AND unit=? AND qty=? AND gross=? AND tare=? AND status!='rejected'",date,b.cat,cust,unit,qty,g,t);if(d)bad('Already saved: the same dispatch is entry #'+d.id+' on this date.',409)}
 if(b.id){const o=own(u,'disp_entries',b.id),st=o.status=='authorized'?o.status:newSt('disp');ex("UPDATE disp_entries SET date=?,loc=?,cat=?,unit=?,cust=?,exec=?,bundles=?,qty=?,gross=?,tare=?,net=?,entered_at=?,status=?,lvl=CASE WHEN ?='authorized' THEN lvl ELSE 0 END,appr=CASE WHEN ?='authorized' THEN appr END,rej=NULL WHERE id=?",date,loc,b.cat,unit,cust,mx,bun,qty,g,t,net,now(),st,st,st,+b.id)}
 else ex('INSERT INTO disp_entries(date,loc,cat,unit,cust,exec,bundles,qty,gross,tare,net,entered_by,entered_at,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',date,loc,b.cat,unit,cust,mx,bun,qty,g,t,net,u.id,now(),newSt('disp'));
 audit(u.id,`Dispatch ${b.id?'updated':'saved'} ${date} ${b.cat} ${cust} ${qty} ${unit}`);nt(u,`${b.cat} dispatch ${b.id?'updated':'entered'}`,`${date} · ${loc} · ${cust} · ${qty} ${unit}`);return{ok:1}});
// BAL: one doc no can hold several items. lines=[{item,pcs,wt}]; ids = existing rows of that doc being replaced (edit).
route('POST','/api/disp/bal','any',(u,b)=>{gate(u);if(!cc(u,'BAL'))bad('You cannot enter BAL dispatches',403);const cu=String(b.cust||'');if(cu&&!q1('SELECT 1 x FROM disp_customers WHERE abbr=?',cu))bad('Choose a customer from the list');
 const date=dt(b.date),loc=lc(b.loc),doc=String(b.doc||'').trim().slice(0,40),ls=Array.isArray(b.lines)?b.lines.slice(0,60):[];
 if(!ls.length)bad('Select at least one item');if(ls.length>1&&!doc)bad('Enter the doc no when a doc has several items');
 const L=ls.map(l=>{const item=String(l.item||'');if(!q1('SELECT 1 x FROM disp_items WHERE name=?',item))bad('Choose items from the list');const pcs=Math.round(nn(l.pcs,'Enter the number of pcs'));if(!(pcs>0))bad('Enter the number of pcs');return{item,pcs,wt:Math.round(nn(l.wt||0,'Invalid weight')*100)/100}});
 if(new Set(L.map(x=>x.item)).size!=L.length)bad('An item is listed twice in this doc');
 const ids=(Array.isArray(b.ids)?b.ids:[]).map(Number).filter(Boolean).slice(0,200);
 if(!b.force){const d=doc?q("SELECT id FROM disp_bal WHERE doc=? AND status!='rejected'",doc):q("SELECT id FROM disp_bal WHERE date=? AND COALESCE(doc,'')='' AND item=? AND pcs=? AND status!='rejected'",date,L[0].item,L[0].pcs);if(d.some(r=>!ids.includes(r.id)))bad(doc?'Already saved: doc no '+doc+' is already entered.':'Already saved: the same BAL item and pcs is already entered on this date.',409)}let by=u.id,st=newSt('disp');
 db.exec('BEGIN');try{const old=ids.map((id,i)=>{const r=own(u,'disp_bal',id);if(!i)by=r.entered_by;ex('DELETE FROM disp_bal WHERE id=?',id);return r});if(old.length&&old.every(r=>r.status=='authorized'))st='authorized';
  L.forEach(l=>ex('INSERT INTO disp_bal(date,loc,cust,item,pcs,wt,doc,entered_by,entered_at,status) VALUES(?,?,?,?,?,?,?,?,?,?)',date,loc,cu||null,l.item,l.pcs,l.wt,doc,by,now(),st));db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 audit(u.id,`BAL dispatch ${ids.length?'updated':'saved'} ${date} doc ${doc||'-'} ${L.length} item(s) ${L.reduce((a,l)=>a+l.pcs,0)} pcs`);nt(u,`BAL dispatch ${ids.length?'updated':'entered'}`,`${date} · ${loc}${cu?' · '+cu:''} · doc ${doc||'-'} · ${L.reduce((a,l)=>a+l.pcs,0)} pcs`);return{ok:1}});
// Reminders: days this user has not entered yet; mark one as "No dispatch".
route('GET','/api/disp/pending','any',u=>({dates:require('../dispremind').pend(u)}));
route('POST','/api/disp/nil','any',(u,b)=>{gate(u);const d=dt(b.date);if(!require('../dispremind').pend(u).includes(d))bad('This day is not pending');ex('INSERT OR IGNORE INTO disp_nil(user_id,date,at) VALUES(?,?,?)',u.id,d,now());audit(u.id,`Dispatch: marked no dispatch on ${d}`);nt(u,'No dispatch marked',d);return{ok:1}});
route('POST','/api/disp/delete','any',(u,b)=>{gate(u);const t=b.kind=='b'?'disp_bal':b.kind=='t'?'disp_transfers':'disp_entries',ids=(t=='disp_bal'&&Array.isArray(b.ids)&&b.ids.length?b.ids:[b.id]).map(Number).filter(Boolean).slice(0,200);if(!ids.length)bad('No such entry',404);
 db.exec('BEGIN');try{ids.forEach(id=>{own(u,t,id);ex(`DELETE FROM ${t} WHERE id=?`,id)});db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 audit(u.id,`Deleted ${t=='disp_bal'?'BAL ':t=='disp_transfers'?'transfer ':''}dispatch #${ids.join(',')}`);return{ok:1}});
route('POST','/api/disp/master/add','any',(u,b)=>{gate(u);M(u);const k=MK[b.kind];if(!k)bad('Invalid list');const n=String(b.name||'').trim().replace(/\s+/g,' ').slice(0,k[2]);if(!n)bad('Enter a name');
 const dup=q1(`SELECT ${k[1]} x FROM ${k[0]} WHERE lower(${k[1]})=?`,n.toLowerCase());
 if(b.kind=='exec'){const ph=String(b.phone||'').trim().slice(0,30);if(dup)ex('UPDATE disp_execs SET phone=? WHERE name=?',ph,dup.x);else ex('INSERT INTO disp_execs(name,phone) VALUES(?,?)',n,ph);audit(u.id,`Dispatch master: executive ${n} ${ph}`);return{ok:1}}
 if(dup)bad('Already in the list');
 if(b.kind=='cust')ex('INSERT INTO disp_customers(abbr,exec,cat) VALUES(?,?,?)',n,xv(b.exec),ct(b.cat));else ex('INSERT INTO disp_items(name,wt) VALUES(?,?)',n,rw(b.wt));
 audit(u.id,`Dispatch master: added ${n}`);return{ok:1}});
route('POST','/api/disp/master/set','any',(u,b)=>{gate(u);M(u);const n=String(b.name||'');
 if(b.kind=='cust'){if(!(b.cat!==undefined?ex('UPDATE disp_customers SET cat=? WHERE abbr=?',ct(b.cat),n):ex('UPDATE disp_customers SET exec=? WHERE abbr=?',xv(b.exec),n)).changes)bad('No such customer',404)}
 else if(b.kind=='item'){if(!ex('UPDATE disp_items SET wt=? WHERE name=?',rw(b.wt),n).changes)bad('No such item',404)}else bad('Invalid list');
 audit(u.id,`Dispatch master: updated ${n}`);return{ok:1}});
route('POST','/api/disp/master/del','any',(u,b)=>{gate(u);M(u);const k=MK[b.kind];if(!k)bad('Invalid list');const n=String(b.name||'');ex(`DELETE FROM ${k[0]} WHERE ${k[1]}=?`,n);if(b.kind=='exec')ex('UPDATE disp_customers SET exec=NULL WHERE exec=?',n);audit(u.id,`Dispatch master: removed ${n}`);return{ok:1}});