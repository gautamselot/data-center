// My account: profile, change password (8+ characters, same rule as the server), sign out.
V.acct=()=>{const u=S.u,row=(l,v)=>v?`<div class="ac-r"><span>${l}</span><b>${v}</b></div>`:'';
 const pf=(id,l,extra='')=>`<label for="${id}">${l}</label><div class="lg-field"><input id="${id}" type="password" autocomplete="new-password" ${extra}><button type="button" class="lg-eye" onclick="acEye(this)">Show</button></div>`;
 return `<div class="ac"><h1>My account</h1><p class="sub">Your details and password.</p>
 <div class="card"><div class="ac-p"><div class="av">${u.ini}</div><div class="ac-n"><b>${u.name}</b><span class="b g">${RL(u)}</span></div></div>
 <div class="ac-d">${row('Sign-in ID',u.role=='admin'&&!u.sa?u.ini:u.id)}${row('Initials',u.ini)}${row('Department',u.dept)}</div></div>
 <div class="card"><b>Change password</b>
 ${pf('pw1','New password (8 or more characters)')}${pf('pw2','Repeat new password',`onkeydown="if(event.key=='Enter')savePw()"`)}
 <button class="lg-btn" onclick="savePw()">Save password</button></div>
 <div class="card"><b>Notifications</b><p class="sub" style="margin:6px 0 0">${S.pon?'On for this device.':'Get alerts on this phone or computer, even when the app is closed.'}</p>
 ${S.pon?'<button class="ac-out" onclick="pushOff()">Turn off on this device</button>':'<button class="lg-btn" onclick="pushOn()">Turn on notifications</button>'}</div>
 <button class="ac-out" onclick="ask('Sign out of this device?',logout,'Sign out')">Sign out</button></div>`};
function acEye(b){const i=b.previousElementSibling,s=i.type=='password';i.type=s?'text':'password';b.textContent=s?'Hide':'Show'}
function savePw(){const a=$('#pw1').value,b=$('#pw2').value;if(a.length<8)return toast('Use at least 8 characters');if(a!=b)return toast('The two passwords do not match');run(async()=>{await api('/api/password',{pw:a});$('#pw1').value='';$('#pw2').value='';toast('Password changed')})}// Push notifications on this device (needs HTTPS; on iPhone only from the Home Screen app). Bell list: S.nl, unread count: S.nu.
const pushOk=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window,b64k=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function pushSub(){const r=await navigator.serviceWorker.ready,{key}=await api('/api/push/key'),o={userVisibleOnly:true,applicationServerKey:b64k(key)};let s;
 try{s=await r.pushManager.subscribe(o)}catch(e){const x=await r.pushManager.getSubscription();if(!x)throw e;await x.unsubscribe();s=await r.pushManager.subscribe(o)}await api('/api/push/sub',{sub:s.toJSON(),ua:navigator.userAgent});S.pon=1}
function pushSync(){if(!pushOk())return;if(Notification.permission=='granted')return pushSub().catch(()=>{});
 // Users who get alerts (admin role, MNT) are asked on app open until they answer; "Not now" waits 3 days. The browser prompt needs a tap, so it runs from the Allow button.
 if(Notification.permission=='default'&&(S.u.role=='admin'||S.u.mods.includes('mnt'))&&!(+localStorage.getItem('dc_pask')>Date.now()))show(`<b>Turn on notifications?</b><p class="sub" style="margin-top:6px">Get an alert on this device when ${isMnt(S.u)?'a breakdown is reported':'a press entry is saved'}, even when the app is closed.</p><button class="btn w" onclick="$('#modal').style.display='none';pushOn()">Allow</button><button class="ac-out" onclick="localStorage.setItem('dc_pask',Date.now()+3*864e5);$('#modal').style.display='none'">Not now</button>`)}
function pushOn(){if(!pushOk())return toast(/iPhone|iPad/.test(navigator.userAgent)?'On iPhone: Share, then Add to Home Screen, and open the app from that icon':'This browser cannot show notifications');
 run(async()=>{if(await Notification.requestPermission()!='granted')return toast('Notifications are blocked. Allow them for this site in the browser settings.');await pushSub();toast('Notifications are on for this device');draw()})}
// keep=1 (sign out): only detach this device from the user; the next person who signs in here takes it over.
async function pushOff(keep){try{const s=await(await navigator.serviceWorker.ready).pushManager.getSubscription();if(s){await api('/api/push/unsub',{endpoint:s.endpoint});if(!keep)await s.unsubscribe()}}catch(_){}S.pon=0;if(!keep){toast('Notifications are off for this device');draw()}}
async function nLoad(){try{const j=await api('/api/notifs');S.nl=j.list;S.nu=j.unread;const b=$('.bell');if(b)b.dataset.n=S.nu>9?'9+':S.nu||''}catch(_){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.u)nLoad()});if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(S.u)nLoad().then(()=>{if(e.data=='bell'){$('#pop').hidden=true;menu('n')}})});
