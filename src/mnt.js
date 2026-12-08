'use strict';
// MNT (maintenance): press breakdowns = breakdown hours in a working shift, or a shift off for 'Machine Breakdown'. MNT users see and get alerts only for the presses ticked in their MNT permissions.
const {q,q1}=require('./db');const {PRESSES}=require('./config');const {has}=require('./access');const {notify}=require('./push');
const MB='Machine Breakdown',loc=p=>(PRESSES.find(x=>x[0]==p)||[])[1]||'';
const mntP=u=>PRESSES.map(p=>p[0]).filter(p=>has(u,'mnt',p,'view'));
const SQL=`SELECT m.date,m.press,m.reason_brk rs,m.off_a,m.off_b,m.reason_offa offa,m.reason_offb offb,m.entered_by by,m.updated_at at,d.by dby,d.at dat,d.note dn,
 SUM(CASE WHEN e.shift='A' AND m.off_a=0 THEN e.brk ELSE 0 END) a,SUM(CASE WHEN e.shift='B' AND m.off_b=0 THEN e.brk ELSE 0 END) b
 FROM entry_meta m LEFT JOIN entries e ON e.date=m.date AND e.press=m.press LEFT JOIN mnt_done d ON d.date=m.date AND d.press=m.press`;
const row=r=>({d:r.date,p:r.press,loc:loc(r.press),a:+r.a||0,b:+r.b||0,oa:r.off_a&&r.offa==MB?1:0,ob:r.off_b&&r.offb==MB?1:0,rs:r.rs||'',by:r.by||'',at:r.at||'',dn:r.dby?{by:r.dby,at:r.dat||'',note:r.dn||''}:null});
const isBrk=x=>x&&(x.a>0||x.b>0||x.oa||x.ob);
// Breakdowns of the last 90 days for u's MNT presses, newest first.
function brkList(u){const ps=mntP(u);if(!ps.length)return null;const from=new Date(Date.now()-90*864e5).toISOString().slice(0,10);
 return q(`${SQL} WHERE m.press IN(${ps.map(()=>'?').join()}) AND m.date>=? GROUP BY m.date,m.press ORDER BY m.date DESC,m.updated_at DESC LIMIT 600`,...ps,from).map(row).filter(isBrk)}
const brkOf=(d,p)=>{const r=q1(`${SQL} WHERE m.date=? AND m.press=? GROUP BY m.date,m.press`,d,p);return r?row(r):null};
const hm=h=>{const m=Math.round(h*60);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
// After a press entry is saved: alert the MNT users of that press when its breakdown is new or changed. skip = ids already alerted for the entry.
function brkAlert(d,p,before,skip,by){const x=brkOf(d,p);if(!isBrk(x))return;const k=v=>v&&[v.a,v.b,v.oa,v.ob,v.rs].join('|');if(isBrk(before)&&k(before)==k(x))return;
 const ids=q("SELECT * FROM users WHERE active=1").filter(u=>u.id!=by&&!skip.includes(u.id)&&has(u,'mnt',p,'view')).map(u=>u.id);
 const sh=[x.a?'A '+hm(x.a):'',x.b?'B '+hm(x.b):'',x.oa?'A off':'',x.ob?'B off':''].filter(Boolean).join(', ');
 notify(ids,{title:`Breakdown: ${p} ${x.loc}`.trim(),body:`${d} · ${sh}${x.rs?' · '+x.rs:''}`.slice(0,200),url:'/',tag:`b-${d}-${p}`})}
module.exports={mntP,brkList,brkOf,brkAlert,isBrk};
