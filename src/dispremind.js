'use strict';
// Daily Dispatch nagging (IST). Staff = HOD-level users with Dispatch create access. A day is "pending" for them until they save a dispatch,
// BAL or transfer dated that day, or mark it "No dispatch" (disp_nil). Looks back DAYS days, never before the day before this feature first ran.
// Every hour 10:00-21:00 staff with pending days get a bell + phone alert (today counts from DISP_REMIND_AT, default 18:00); the app also pops up the list.
// At DISP_REPORT_AT (default 20:00) Management and the super admin get a summary of who has not entered today.
const {q,q1,ex}=require('./db');const {today}=require('./util');const {can,has}=require('./access');const {notify}=require('./push');
const AT=+(process.env.DISP_REMIND_AT||18),REP=+(process.env.DISP_REPORT_AT||20),DAYS=7,R=['Industrial','Formwork','Commercial','BAL','Transfers'];
const hr=()=>new Date(Date.now()+5.5*36e5).getUTCHours(),dd=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
const kv=k=>(q1('SELECT v FROM kv WHERE k=?',k)||{}).v||'',kset=(k,v)=>ex('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v',k,v);
const isStaff=u=>u.active&&!['admin','operator'].includes(u.role)&&!u.super&&can(u,'disp')&&R.some(c=>has(u,'disp',c,'create'));
const staff=()=>q('SELECT * FROM users WHERE active=1').filter(isStaff);
const from=()=>{let f=kv('disp_rem_from');if(!f)kset('disp_rem_from',f=dd(today(),-1));return f};
// Pending dates for one user, newest first.
function pend(u){if(!isStaff(u))return[];const t=today(),f=[dd(t,-DAYS+1),from()].sort()[1],ds=[];for(let d=hr()>=AT?t:dd(t,-1);d>=f;d=dd(d,-1))ds.push(d);if(!ds.length)return[];
 const P=ds.map(()=>'?').join(),A=[u.id,...ds],got=new Set(q(`SELECT date d FROM disp_entries WHERE entered_by=? AND date IN(${P}) UNION SELECT date FROM disp_bal WHERE entered_by=? AND date IN(${P}) UNION SELECT date FROM disp_transfers WHERE entered_by=? AND date IN(${P}) UNION SELECT date FROM disp_nil WHERE user_id=? AND date IN(${P})`,...A,...A,...A,...A).map(r=>r.d));
 return ds.filter(d=>!got.has(d))}
const fd=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'});
function tick(){try{const d=today(),h=hr();
 if(h>=10&&h<=21&&kv('disp_rem_h')<d+String(h).padStart(2,'0')){staff().forEach(u=>{const p=pend(u);if(!p.length)return;ex("DELETE FROM notifs WHERE user_id=? AND tag='dr'",u.id);
   notify([u.id],{title:`Dispatch entry pending: ${p.length} day${p.length>1?'s':''}`,body:`Not entered: ${p.map(fd).join(', ')}. Enter the dispatches now, or mark "No dispatch" for a day with none.`.slice(0,200),url:'/',tag:'dr'})});kset('disp_rem_h',d+String(h).padStart(2,'0'))}
 if(h>=REP&&kv('disp_rem')<d+'b'){const st=staff(),nil=new Set(q('SELECT user_id u FROM disp_nil WHERE date=?',d).map(r=>r.u)),m=st.filter(u=>pend(u).includes(d)),z=st.filter(u=>nil.has(u.id)),
   n=q1('SELECT (SELECT COUNT(*) FROM disp_entries WHERE date=?)+(SELECT COUNT(*) FROM disp_bal WHERE date=?)+(SELECT COUNT(*) FROM disp_transfers WHERE date=?) n',d,d,d).n;
  notify(q("SELECT * FROM users WHERE active=1 AND (role='admin' OR super=1)").filter(u=>can(u,'disp')||u.super).map(u=>u.id),{title:m.length?`Dispatch: ${m.length} not entered today`:'Dispatch: all entered today',body:`${d} · ${n} entr${n==1?'y':'ies'}${m.length?' · Missing: '+m.map(u=>u.ini||u.name).join(', '):''}${z.length?' · No dispatch: '+z.map(u=>u.ini||u.name).join(', '):''}`.slice(0,200),url:'/',tag:'ds-'+d});kset('disp_rem',d+'b')}}
 catch(e){console.error(new Date().toISOString(),'dispatch reminder',e.message)}}
function schedule(){from();const t=setInterval(tick,5*6e4);if(t.unref)t.unref();setTimeout(tick,3e4).unref?.()}
module.exports={schedule,tick,pend};
