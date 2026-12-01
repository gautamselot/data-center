'use strict';
// Daily Dispatches. Masters (customer abbreviations, BAL items): Management/Admin. Entries: anyone with the module (not operators).
const {q,q1,ex}=require('../db');const {now,today,audit,bad}=require('../util');const {can}=require('../access');const {route}=require('../router');
const CATS=['Industrial','Formwork','Commercial'],D=/^\d{4}-\d{2}-\d{2}$/,MK={cust:['disp_customers','abbr',20],item:['disp_items','name',60]};
const gate=u=>{if(u.role=='operator'||!can(u,'disp'))bad('No access to Daily Dispatches',403)};
const dt=s=>{s=String(s||'');if(!D.test(s)||s>today())bad('Invalid or future date');return s};
const nn=(v,m)=>{const x=+v;if(!isFinite(x)||x<0)bad(m);return x};
const own=(u,t,id)=>{const r=q1(`SELECT * FROM ${t} WHERE id=?`,+id);if(!r)bad('No such entry',404);if(u.role!='admin'&&r.entered_by!=u.id)bad('You can change only your own entries',403);return r};
route('GET','/api/disp/data','any',(u,b,res)=>{gate(u);const f=res.query.get('from')||today(),t=res.query.get('to')||f;if(!D.test(f)||!D.test(t))bad('Invalid dates');
 return{cust:q('SELECT abbr FROM disp_customers ORDER BY abbr COLLATE NOCASE').map(x=>x.abbr),items:q('SELECT name FROM disp_items ORDER BY name COLLATE NOCASE').map(x=>x.name),
  ents:q('SELECT id,date,cat,unit,cust,bundles,qty,gross,tare,net,entered_by who FROM disp_entries WHERE date BETWEEN ? AND ? ORDER BY date DESC,id DESC LIMIT 3000',f,t),
  bal:q('SELECT id,date,item,pcs,doc,entered_by who FROM disp_bal WHERE date BETWEEN ? AND ? ORDER BY date DESC,id DESC LIMIT 3000',f,t)}});
route('POST','/api/disp/entry','any',(u,b)=>{gate(u);const date=dt(b.date);if(!CATS.includes(b.cat))bad('Choose a category');
 const unit=b.unit=='pcs'?'pcs':'kg',cust=String(b.cust||'');if(!q1('SELECT 1 x FROM disp_customers WHERE abbr=?',cust))bad('Choose a customer from the list');
 const qty=nn(b.qty,'Enter the total quantity'),bun=nn(b.bundles||0,'Invalid bundles'),g=nn(b.gross||0,'Invalid gross'),t=nn(b.tare||0,'Invalid tare');
 if(!(qty>0))bad('Enter the total quantity');if(t>g)bad('Tare cannot be more than gross');const net=Math.round((g-t)*100)/100;
 if(b.id){own(u,'disp_entries',b.id);ex('UPDATE disp_entries SET date=?,cat=?,unit=?,cust=?,bundles=?,qty=?,gross=?,tare=?,net=?,entered_at=? WHERE id=?',date,b.cat,unit,cust,bun,qty,g,t,net,now(),+b.id)}
 else ex('INSERT INTO disp_entries(date,cat,unit,cust,bundles,qty,gross,tare,net,entered_by,entered_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',date,b.cat,unit,cust,bun,qty,g,t,net,u.id,now());
 audit(u.id,`Dispatch ${b.id?'updated':'saved'} ${date} ${b.cat} ${cust} ${qty} ${unit}`);return{ok:1}});
route('POST','/api/disp/bal','any',(u,b)=>{gate(u);const date=dt(b.date),item=String(b.item||''),doc=String(b.doc||'').trim().slice(0,40);
 if(!q1('SELECT 1 x FROM disp_items WHERE name=?',item))bad('Choose an item from the list');const pcs=Math.round(nn(b.pcs,'Enter the number of pcs'));if(!(pcs>0))bad('Enter the number of pcs');
 if(b.id){own(u,'disp_bal',b.id);ex('UPDATE disp_bal SET date=?,item=?,pcs=?,doc=?,entered_at=? WHERE id=?',date,item,pcs,doc,now(),+b.id)}
 else ex('INSERT INTO disp_bal(date,item,pcs,doc,entered_by,entered_at) VALUES(?,?,?,?,?,?)',date,item,pcs,doc,u.id,now());
 audit(u.id,`BAL dispatch ${b.id?'updated':'saved'} ${date} ${item} ${pcs} pcs ${doc}`);return{ok:1}});
route('POST','/api/disp/delete','any',(u,b)=>{gate(u);const t=b.kind=='b'?'disp_bal':'disp_entries';own(u,t,b.id);ex(`DELETE FROM ${t} WHERE id=?`,+b.id);audit(u.id,`Deleted ${b.kind=='b'?'BAL ':''}dispatch #${+b.id}`);return{ok:1}});
route('POST','/api/disp/master/add','admin',(u,b)=>{gate(u);const k=MK[b.kind];if(!k)bad('Invalid list');const n=String(b.name||'').trim().replace(/\s+/g,' ').slice(0,k[2]);if(!n)bad('Enter a name');
 if(q1(`SELECT 1 x FROM ${k[0]} WHERE lower(${k[1]})=?`,n.toLowerCase()))bad('Already in the list');ex(`INSERT INTO ${k[0]} VALUES(?)`,n);audit(u.id,`Dispatch master: added ${n}`);return{ok:1}});
route('POST','/api/disp/master/del','admin',(u,b)=>{gate(u);const k=MK[b.kind];if(!k)bad('Invalid list');ex(`DELETE FROM ${k[0]} WHERE ${k[1]}=?`,String(b.name||''));audit(u.id,`Dispatch master: removed ${b.name}`);return{ok:1}});