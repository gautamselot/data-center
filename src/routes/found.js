'use strict';
// Foundry Production: furnace entry (date + furnace, up to 6 casts) and log stock addition (date; ten 8" and ten 5" log rows). Access: found module, resource '*'.
const {q,q1,ex}=require('../db');const {now,today,audit,bad}=require('../util');const {has}=require('../access');const {route}=require('../router');const {notifyMgmt}=require('../push');
const dt=s=>{s=String(s||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s>today())bad('Invalid or future date');return s};
const ck=(u,...ps)=>{if(!ps.some(p=>has(u,'found','*',p)))bad('No access to Foundry Production',403)};
const cl=(v,n)=>String(v==null?'':v).trim().slice(0,n);
const num=(o,ks,m)=>ks.forEach(k=>{if(o[k]&&!(+o[k]>=0))bad(m)});
// Someone else's saved sheet can be changed only with the edit permission.
const mine=(u,o)=>{if(o&&o.entered_by!=u.id&&!has(u,'found','*','edit'))bad('This sheet was saved by someone else. Ask an admin.',403)};
// Rec %, net dross and dross rec % are worked out on screen, so only these are stored.
const FR=['cast','start','inp','out','gr','dr','cl','pcs','bil','fuel','alloy'],FN=['inp','out','gr','dr','cl','pcs','bil','fuel'],SR=['loc','alloy','cast','len','pcs','qty'];
route('GET','/api/found/day','any',(u,b,res)=>{ck(u,'view','create');const d=dt(res.query.get('date')),s=q1('SELECT rows,entered_by,entered_at FROM found_stock WHERE date=?',d);
 return{ents:q('SELECT furnace,cols,pa,pb,entered_by,entered_at FROM found_entries WHERE date=? ORDER BY furnace',d).map(r=>({...r,cols:JSON.parse(r.cols)})),stock:s&&{...s,rows:JSON.parse(s.rows)}}});
// Dashboard: every furnace sheet and log stock sheet in a date range.
route('GET','/api/found/range','any',(u,b,res)=>{ck(u,'view','report');const f=dt(res.query.get('from')),t=dt(res.query.get('to'));
 return{ents:q('SELECT date,furnace,cols FROM found_entries WHERE date BETWEEN ? AND ?',f,t).map(r=>({...r,cols:JSON.parse(r.cols)})),stock:q('SELECT date,rows FROM found_stock WHERE date BETWEEN ? AND ?',f,t).map(r=>({...r,rows:JSON.parse(r.rows)}))}});
route('POST','/api/found/entry','any',(u,b)=>{ck(u,'create');const d=dt(b.date),f=cl(b.furnace,20);if(!f)bad('Enter the furnace');
 const cs=(Array.isArray(b.cols)?b.cols:[]).slice(0,6).map(c=>{const o={};FR.forEach(k=>o[k]=cl(c&&c[k],40));num(o,FN,'Enter numbers only in the quantity rows');return o});
 if(!cs.some(c=>FR.some(k=>c[k])))bad('Fill at least one cast');
 const pn=v=>{const x=+(v||0);if(!Number.isInteger(x)||x<0)bad('Persons must be a whole number');return x},pa=pn(b.pa),pb=pn(b.pb);
 const o=q1('SELECT entered_by FROM found_entries WHERE date=? AND furnace=?',d,f);mine(u,o);
 ex('INSERT INTO found_entries(date,furnace,cols,pa,pb,entered_by,entered_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(date,furnace) DO UPDATE SET cols=excluded.cols,pa=excluded.pa,pb=excluded.pb,entered_at=excluded.entered_at',d,f,JSON.stringify(cs),pa,pb,u.id,now());
 audit(u.id,`Foundry entry ${o?'updated':'saved'} ${d} furnace ${f}`);notifyMgmt(u,'found',`Foundry entry ${o?'updated':'saved'}`,`${d} · furnace ${f}`,`f-${d}-${f}`);return{ok:1}});
route('POST','/api/found/stock','any',(u,b)=>{ck(u,'create');const d=dt(b.date),r=b.rows||{};
 const sec=a=>(Array.isArray(a)?a:[]).slice(0,10).map(x=>{const o={};SR.forEach(k=>o[k]=cl(x&&x[k],40));num(o,['len','pcs','qty'],'Len, Pcs and Qty must be numbers');return o}),rows={s8:sec(r.s8),s5:sec(r.s5)};
 if(![...rows.s8,...rows.s5].some(x=>SR.some(k=>x[k])))bad('Fill at least one row');
 const o=q1('SELECT entered_by FROM found_stock WHERE date=?',d);mine(u,o);
 ex('INSERT INTO found_stock(date,rows,entered_by,entered_at) VALUES(?,?,?,?) ON CONFLICT(date) DO UPDATE SET rows=excluded.rows,entered_at=excluded.entered_at',d,JSON.stringify(rows),u.id,now());
 audit(u.id,`Log stock addition ${o?'updated':'saved'} ${d}`);notifyMgmt(u,'found',`Log stock ${o?'updated':'added'}`,d,`fs-${d}`);return{ok:1}});
