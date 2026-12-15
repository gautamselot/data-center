'use strict';
// Imports: register of imported goods received (date, location, supplier, material, qty, invoice no, BL/BE no). Access: imp module, resource '*'. View/report = everyone's rows; create only = own rows.
const {q,q1,ex}=require('../db');const {now,today,audit,bad}=require('../util');const {has}=require('../access');const {route}=require('../router');const {notifyMgmt}=require('../push');
const D=/^\d{4}-\d{2}-\d{2}$/,LOC=['Bhalwani','Supa'],UN=['kg','MT','pcs'];
const hp=(u,p)=>has(u,'imp','*',p),ck=(u,...ps)=>{if(!ps.some(p=>hp(u,p)))bad('No access to Imports',403)};
const dt=s=>{s=String(s||'');if(!D.test(s)||s>today())bad('Invalid or future date');return s};
const cl=(v,n)=>String(v==null?'':v).trim().replace(/\s+/g,' ').slice(0,n);
// Someone else's entry can be changed only with the edit permission.
const own=(u,id)=>{const r=q1('SELECT * FROM imp_entries WHERE id=?',+id);if(!r)bad('No such entry',404);if(r.entered_by!=u.id&&!hp(u,'edit'))bad('You can change only your own entries',403);return r};
route('GET','/api/imp/list','any',(u,b,res)=>{ck(u,'view','report','create');const f=res.query.get('from')||today(),t=res.query.get('to')||f;if(!D.test(f)||!D.test(t))bad('Invalid dates');const all=hp(u,'view')||hp(u,'report');
 return{rows:q('SELECT id,date,loc,supplier,material,qty,unit,inv,bl,remark,entered_by who FROM imp_entries WHERE date BETWEEN ? AND ? ORDER BY date DESC,id DESC LIMIT 3000',f,t).filter(r=>all||r.who==u.id),
  sup:q('SELECT supplier s FROM imp_entries GROUP BY supplier ORDER BY COUNT(*) DESC LIMIT 200').map(r=>r.s),mat:q('SELECT material s FROM imp_entries GROUP BY material ORDER BY COUNT(*) DESC LIMIT 200').map(r=>r.s)}});
route('POST','/api/imp/save','any',(u,b)=>{ck(u,'create');const date=dt(b.date),loc=b.loc;if(!LOC.includes(loc))bad('Choose the location');
 const sup=cl(b.supplier,80),mat=cl(b.material,80),qty=+b.qty,unit=UN.includes(b.unit)?b.unit:'kg';if(!sup)bad('Enter the supplier');if(!mat)bad('Enter the material');if(!isFinite(qty)||qty<=0)bad('Enter the quantity');
 const inv=cl(b.inv,40)||null,bl=cl(b.bl,40)||null,rm=cl(b.remark,200)||null;
 if(b.id){own(u,b.id);ex('UPDATE imp_entries SET date=?,loc=?,supplier=?,material=?,qty=?,unit=?,inv=?,bl=?,remark=?,entered_at=? WHERE id=?',date,loc,sup,mat,qty,unit,inv,bl,rm,now(),+b.id)}
 else ex('INSERT INTO imp_entries(date,loc,supplier,material,qty,unit,inv,bl,remark,entered_by,entered_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',date,loc,sup,mat,qty,unit,inv,bl,rm,u.id,now());
 audit(u.id,`Import ${b.id?'updated':'saved'} ${date} ${loc} ${sup} ${mat} ${qty} ${unit}`);notifyMgmt(u,'imp',`Import ${b.id?'updated':'entered'}`,`${date} · ${loc} · ${sup} · ${mat} ${qty} ${unit}`,'i'+Date.now());return{ok:1}});
route('POST','/api/imp/delete','any',(u,b)=>{ck(u,'create','edit');const r=own(u,b.id);ex('DELETE FROM imp_entries WHERE id=?',r.id);audit(u.id,`Deleted import #${r.id} ${r.date} ${r.supplier} ${r.material}`);return{ok:1}});
