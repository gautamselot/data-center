'use strict';
// Daily Dispatch reminders (IST). At DISP_REMIND_AT (default 18:00) staff who can enter dispatches but saved none dated today get a bell + phone alert.
// At DISP_REPORT_AT (default 20:00) Management (and the super admin) who see Dispatch get a summary naming who still has no entry. kv('disp_rem') stops repeats after a restart.
const {q,q1,ex}=require('./db');const {today}=require('./util');const {can,has}=require('./access');const {notify}=require('./push');
const AT=+(process.env.DISP_REMIND_AT||18),REP=+(process.env.DISP_REPORT_AT||20),R=['Industrial','Formwork','Commercial','BAL','Transfers'];
const staff=()=>q("SELECT * FROM users WHERE active=1 AND role NOT IN('admin','operator') AND COALESCE(super,0)=0").filter(u=>can(u,'disp')&&R.some(c=>has(u,'disp',c,'create')));
const done=d=>new Set(q('SELECT entered_by w FROM disp_entries WHERE date=? UNION SELECT entered_by FROM disp_bal WHERE date=? UNION SELECT entered_by FROM disp_transfers WHERE date=?',d,d,d).map(r=>r.w));
function tick(){try{const d=today(),h=new Date(Date.now()+5.5*36e5).getUTCHours(),k=(q1("SELECT v FROM kv WHERE k='disp_rem'")||{}).v||'',set=v=>ex("INSERT INTO kv(k,v) VALUES('disp_rem',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",v);
 if(h>=AT&&k<d+'a'){const s=done(d),m=staff().filter(u=>!s.has(u.id));notify(m.map(u=>u.id),{title:'Dispatch entry pending',body:`You have not entered today's dispatches (${d}). Please enter them now, or tell your HOD if there were none.`,url:'/',tag:'dr-'+d});set(d+'a')}
 if(h>=REP&&k<d+'b'){const s=done(d),m=staff().filter(u=>!s.has(u.id)),n=q1('SELECT (SELECT COUNT(*) FROM disp_entries WHERE date=?)+(SELECT COUNT(*) FROM disp_bal WHERE date=?)+(SELECT COUNT(*) FROM disp_transfers WHERE date=?) n',d,d,d).n;
  notify(q("SELECT * FROM users WHERE active=1 AND (role='admin' OR super=1)").filter(u=>can(u,'disp')||u.super).map(u=>u.id),{title:m.length?`Dispatch: ${m.length} not entered today`:'Dispatch: all entered today',body:`${d} · ${n} entr${n==1?'y':'ies'}${m.length?' · Missing: '+m.map(u=>u.ini||u.name).join(', '):''}`.slice(0,200),url:'/',tag:'ds-'+d});set(d+'b')}}
 catch(e){console.error(new Date().toISOString(),'dispatch reminder',e.message)}}
function schedule(){const t=setInterval(tick,5*6e4);if(t.unref)t.unref();setTimeout(tick,3e4).unref?.()}
module.exports={schedule,tick};
