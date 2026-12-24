// Talking to the server: api(path,body), run(fn) (shows errors as a toast), load() (refreshes all data; S.ev = version of the press history already here, so the server skips it when unchanged).
// Double-tap guard for the whole app: the same POST (url + body) while it is running, or within 1 s after it succeeded,
// gets the first one's result instead of being sent again. Failed requests can be retried at once.
const API_IN={};
function api(p,b){if(b===undefined)return apiSend(p);const k=p+'|'+JSON.stringify(b);if(k.length>2e5)return apiSend(p,b);if(API_IN[k])return API_IN[k];
 const pr=API_IN[k]=apiSend(p,b);pr.then(()=>setTimeout(()=>delete API_IN[k],1000),()=>delete API_IN[k]);return pr}
// Give up after 60 s on a dead connection (large uploads may take as long as they need).
const apiMax=b=>AbortSignal.timeout&&!(b&&JSON.stringify(b).length>2e5)?AbortSignal.timeout(6e4):undefined;
async function apiSend(p,b){const r=await fetch(p,{method:b===undefined?'GET':'POST',headers:{'Content-Type':'application/json'},body:b===undefined?undefined:JSON.stringify(b),signal:apiMax(b)}).catch(()=>{throw new Error('No connection. Check the network and try again.')});const j=await r.json().catch(()=>({}));if(!r.ok){if(r.status==401&&S.u){dftSave();S.dirty=0;S.last=S.u.id;S.u=null;draw()}throw new Error(j.error||(r.status>=500?'The server is not responding. Try again in a minute.':'Request failed'))}return j}
// run(): the tapped button is disabled and shows it is working until the action ends, so it cannot fire twice.
const run=async f=>{const t=window.event&&window.event.target,bt=t&&t.closest?t.closest('button'):null,own=bt&&!bt.disabled;if(own){bt.disabled=true;bt.setAttribute('aria-busy','true')}
 try{await f()}catch(e){toast(e.message)}finally{if(own){bt.disabled=false;bt.removeAttribute('aria-busy')}}};
async function load(p){if(S.dirty||S.dft)dftClear();const s=await(p||api('/api/state'+(S.ev?'?ev='+S.ev:'')));U=s.users;if(s.ents)S.ents=s.ents;S.ev=s.ev;S.tgo=s.tgo;S.dflt=s.dflt;S.audit=s.audit;S.rules=s.rules||{};Object.keys(S.ents).forEach(k=>S.ents[k].p=k.split('|')[1]);S.op=s.op||{depts:[],wps:[],asg:{},ents:[]};S.mb=s.mb||[];if(S.u)S.u=U.find(x=>x.id==S.u.id)||S.u}
