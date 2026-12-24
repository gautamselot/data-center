// App shell: draw() renders header, nav and the current view. Login (tile ID picker + manual ID), logout, password, popups, startup.
const lgEsc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LGR={sa:'Admin',admin:'MGT',hod:'HOD',operator:'Operator'};
const lid=p=>p.role=='admin'&&!p.sa?p.ini:p.id;
function lgTiles(f){const P=(S.people||[]).filter(p=>!f||(p.ini+' '+p.id).toLowerCase().includes(f.toLowerCase())),sel=(S.sel||'').toLowerCase();
 const grp=(l,fn)=>{const L=P.filter(fn);return L.length?`<h4>${l}</h4><div class="lg-tiles">${L.map(p=>`<button type="button" class="lg-tile ${lid(p).toLowerCase()==sel?'on':''}" data-i="${lgEsc(lid(p))}" onclick="lgPick(this.dataset.i)"><i>${lgEsc(p.ini)}</i><small>${LGR[p.sa?'sa':p.role]}</small></button>`).join('')}</div>`:''};
 return grp('Admin',p=>p.sa)+grp('MGT',p=>p.role=='admin'&&!p.sa)+grp('HODs',p=>p.role=='hod')+grp('Operators',p=>p.role=='operator')||'<p class="sub" style="margin:4px 2px">No match. You can still sign in with the ID you typed.</p>'}
function lgShow(f){const p=$('#lgp');if(!p)return;p.innerHTML=lgTiles(f||'');p.hidden=false}
function lgToggle(){const p=$('#lgp');if(p.hidden){$('#lu').blur();lgShow()}else p.hidden=true}
function lgType(v){S.sel=v;lgShow(v.trim())}
function lgPick(i){S.sel=i;$('#lu').value=i;$('#lgp').hidden=true;$('#lp').focus()}
document.addEventListener('click',e=>{const p=$('#lgp');if(p&&!p.hidden&&!e.target.closest('.lg-field,#lgp'))p.hidden=true});
function draw(){
 document.body.classList.toggle('lg-on',!S.u);
 $('#br').innerHTML=`<img class="wm" src="${WORD}" alt="Data Center">`;
 if(!S.u){$('#who').innerHTML='';$('#nav').innerHTML='';$('#sub').innerHTML='';
  if(!S.people){S.people=[];api('/api/people').then(j=>{S.people=j.people;draw()}).catch(()=>draw())}
  if(S.sel==null)S.sel=localStorage.getItem('dc_last')||'';
  $('#app').innerHTML=`<div class="lg">
  <section class="lg-brand"><div class="lg-logo"><img src="${ICON}" alt=""></div><h1>Data Center</h1><p>Virtual Boss</p> </section>
  <section class="lg-form"><form onsubmit="login();return false"><h2>Sign in</h2><p class="lg-sub">Tap the ID field to pick your tile, or type your ID.</p>
   <label for="lu">Your ID or initials</label><div class="lg-field"><input id="lu" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Choose or type your ID" value="${lgEsc(S.sel)}" onfocus="lgShow()" onclick="if($('#lgp').hidden)lgShow()" oninput="lgType(this.value)" onkeydown="if(event.key=='Enter'){event.preventDefault();$('#lp').focus()}"><button type="button" class="lg-eye" onclick="lgToggle()">Choose</button></div>
   <div class="lg-pick" id="lgp" hidden></div>
   <label for="lp">Password</label><div class="lg-field"><input id="lp" type="password" autocomplete="current-password" placeholder="Enter your password"><button type="button" class="lg-eye" onclick="lgEye(this)">Show</button></div>
   <label style="display:flex;gap:10px;align-items:center;cursor:pointer"><input id="lr" type="checkbox" ${S.rem===false?'':'checked'} onchange="S.rem=this.checked">Remember me on this device</label>
   <div class="lg-err" role="alert">${S.err}</div><button class="lg-btn" type="submit">Sign in</button>
   </form></section></div>`;return}
 if(S.tab!='acct'&&!tabsOf(S.u).some(x=>x[0]==S.tab))S.tab=tabsOf(S.u)[0][0];
 const mg=GRP(S.u).filter(g=>g.vis&&g.on);// module picker only when 3+ modules are open to this user
 $('#br').innerHTML=`<div class="brw"><button class="brh" onclick="go('home')" aria-label="Home"><img class="wm" src="${WORD}" alt="Data Center"></button>${mg.length>2?`<button class="mdd" onclick="const p=$('#mpop');p.hidden=!p.hidden" aria-label="Choose module" aria-haspopup="true">${IC('<path d="M6 9l6 6 6-6"/>')}</button><div class="pop mpop" id="mpop" hidden>${mg.map(g=>`<button onclick="$('#mpop').hidden=true;go('${g.subs[0][0]}')">${g.l}</button>`).join('')}</div>`:''}</div>`;
 $('#who').innerHTML=`<div class="tb"><button class="bell" data-n="${S.nu>9?'9+':S.nu||''}" onclick="menu('n')" aria-label="Notifications">${BELL}</button><button class="me ${S.tab=='acct'?'on':''}" onclick="menu('u')" aria-label="Account menu"><i>${S.u.ini}</i><span><b>${S.u.name.split(' ')[0]}</b><small>${RL(S.u)}</small></span></button><div class="pop" id="pop" hidden></div></div>`;
 const all=GRP(S.u),gs=all.filter(g=>g.vis),ag=all.find(g=>g.on&&g.subs.some(s=>s[0]==S.tab));
 $('#nav').innerHTML=gs.length<2?'':gs.filter(g=>g.on||S.u.role=='admin').map(g=>g.on?`<button class="${ag&&ag.k==g.k?'on':''}" onclick="go('${g.subs[0][0]}')">${g.l}</button>`:`<button disabled title="${g.live?'No access':'Coming soon'}">${g.l}</button>`).join('');
 $('#sub').innerHTML=ag&&ag.subs.length>1?ag.subs.map(([k,l])=>`<button class="${S.tab==k?'on':''}" onclick="go('${k}')">${l}</button>`).join(''):'';
 document.documentElement.style.setProperty('--mc',(MODS.find(m=>ag&&m[0]==ag.k)||[])[3]||'var(--acc)');// department colour for the active nav and sub-nav tabs
 document.querySelectorAll('#nav .on,#sub .on').forEach(b=>b.scrollIntoView({inline:'center',block:'nearest'}));
 $('#app').innerHTML=vw(S.tab);if(S.tab=='entry'){entPut();['A','B'].forEach(s=>{const c=$('#off'+s);if(c&&c.checked)offchg(s)});calc()}if(S.tab=='db')loadDb();if(S.tab=='maint')loadBk();if(S.tab=='req')loadRq();if(/^d(dash|entry|rep|cat|mst)$/.test(S.tab))dLoad();hiFont();hiApply();
}
function lgEye(b){const i=$('#lp'),s=i.type=='password';i.type=s?'text':'password';b.textContent=s?'Hide':'Show'}
function show(h){$('#mbody').innerHTML=h;$('#modal').style.display='flex'}
function ask(m,fn,l='Confirm'){window._ask=fn;show(`<b>${lgEsc(m)}</b><div style="margin-top:14px;display:flex;gap:8px;justify-content:center"><button class="btn s" onclick="$('#modal').style.display='none'">Cancel</button><button class="btn" onclick="$('#modal').style.display='none';_ask()">${lgEsc(l)}</button></div>`)}
// askT: like ask() but with a text box; req = message shown when it is left empty (omit = optional). Esc closes any dialog.
function askT(m,fn,l='OK',req){window._askT=()=>{const v=$('#askv').value.trim();if(req&&!v)return toast(req);$('#modal').style.display='none';fn(v)};show(`<b>${lgEsc(T(m))}</b><textarea id="askv" rows="3" maxlength="300" style="margin-top:10px"></textarea><div style="margin-top:14px;display:flex;gap:8px;justify-content:center"><button class="btn s" onclick="$('#modal').style.display='none'">Cancel</button><button class="btn" onclick="_askT()">${lgEsc(T(l))}</button></div>`);setTimeout(()=>$('#askv').focus(),50)}
addEventListener('keydown',e=>{if(e.key=='Escape'&&$('#modal').style.display=='flex')$('#modal').style.display='none'});
function creds(u,p){show(`<b>Login details</b><p class="sub" style="margin-top:6px">Share these now. The password is not shown again. The person must set a new password at first sign-in.</p><div class="card" style="text-align:left">ID: <b>${u.id}</b>${u.ini?' (or '+u.ini+')':''}<br>Password: <b>${p}</b></div>`)}
function pwForm(){show(`<b>Change password</b>${S.pend?'<p class="sub" style="margin-top:6px">Set a new password to continue.</p>':''}<label style="text-align:left">New password (8 or more characters)</label><input id="np" type="password" autocomplete="new-password"><button class="btn w" onclick="chPw()">Save password</button>`)}
async function refreshApp(){try{for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister();for(const k of await caches.keys())await caches.delete(k)}catch(_){}location.replace(location.pathname+'?r='+Date.now())}
async function init(){try{const st=api('/api/state');st.catch(()=>{});const m=await api('/api/me');if(m.user.mc)throw 0;S.u=m.user;await load(st);dftLoad();S.tab=tabsOf(S.u)[0][0];pushSync();nLoad().then(()=>{if(/[?&]bell=1/.test(location.search)){history.replaceState(null,'','/');menu('n')}})}catch(e){S.u=null}draw();dPend()}
function login(){const id=$('#lu').value.trim();if(!id){S.err='Choose or type your ID.';draw();return}
 run(async()=>{try{const j=await api('/api/login',{id,pw:$('#lp').value,rem:$('#lr').checked});try{localStorage.setItem('dc_last',id)}catch(_){}S.err='';if(S.last&&S.last!=j.user.id)sReset();if(j.user.mc){S.pend=j.user;draw();pwForm();return}S.u=j.user;await load();pushSync();nLoad();S.tab=tabsOf(S.u)[0][0];S.ep=S.u.role=='admin'?'P10':S.u.pr[0]||'P10';S.rp=S.ep;dftLoad();draw();dPend()}catch(e){S.err=e.message;draw()}})}
function logout(){run(async()=>{if(pushOk()&&Notification.permission=='granted')await pushOff(1);await api('/api/logout',{});dftClear();sReset();draw()})}
function chPw(){const v=$('#np').value;if(v.length<8)return toast('Use at least 8 characters');run(async()=>{await api('/api/password',{pw:v});$('#modal').style.display='none';if(S.pend){S.u=S.pend;S.u.mc=0;S.pend=null;await load();pushSync();nLoad();S.tab=tabsOf(S.u)[0][0];S.ep=S.u.role=='admin'?'P10':S.u.pr[0]||'P10';S.rp=S.ep;draw();dPend()}toast('Password changed')})}
// DRAFTS: typing that is not saved yet survives a lost session, a closed app or a dead battery. Kept on this phone only, for the same person and the same day; removed on save, on leaving the screen and on sign-out.
document.addEventListener('input',e=>{if(S.u&&e.target.closest('#app')&&!/^(date|month|search)$/.test(e.target.type))S.dirty=1});
const entIn=()=>[...document.querySelectorAll('#app .et input,#app .et select,#app #bt,#app [id^=rs_],#app [id^=rx_]')].filter(e=>e.id);
function dftSave(){if(!S.u||!S.dirty)return;const t=S.tab,k=(...a)=>Object.fromEntries(a.map(x=>[x,S[x]])),d=t=='entry'?{ed:S.ed,ep:S.ep,ek:{k:S.ed+'|'+S.ep,v:Object.fromEntries(entIn().map(e=>[e.id,e.type=='checkbox'?e.checked:e.value]))}}:/^hw/.test(t)?k('hc','ag','od','os','ot','om'):t=='dentry'?{dp:{...S.dp,m:{cust:[],items:[],execs:[],ents:[],bal:[]}}}:/^(fentry|flog)$/.test(t)?k('fd'):0;
 if(d)try{localStorage.setItem('dc_draft',JSON.stringify({u:S.u.id,day:TD,d}))}catch(_){}}
function dftClear(){S.dirty=S.dft=0;S.ek=null;try{localStorage.removeItem('dc_draft')}catch(_){}}
function dftLoad(){try{const x=JSON.parse(localStorage.getItem('dc_draft'));if(!x)return;if(x.u!=S.u.id||x.day!=TD)return dftClear();Object.assign(S,x.d);S.dft=1}catch(_){}}
// Press entry form: its values live only in the page, so they are put back when that date and press is drawn.
function entPut(){const d=S.ek;if(!d||d.k!=S.ed+'|'+S.ep)return;S.ek=null;S.dirty=1;entIn().forEach(e=>{if(e.disabled||!(e.id in d.v))return;if(e.type=='checkbox')e.checked=d.v[e.id];else e.value=d.v[e.id]});['A','B'].forEach(s=>{if($('#rs_off'+s.toLowerCase()))offrChg(s)})}
addEventListener('pagehide',dftSave);document.addEventListener('visibilitychange',()=>{if(document.hidden)dftSave()});
// App left open past midnight: screens still on the old default date move to the new one. Not while something typed is unsaved.
function dayRoll(){const n=Date.now(),t=TD,y=YD;if(iso(n)==t||S.dirty)return false;TD=iso(n);YD=iso(n-864e5);const r=(x,k,a,b)=>{if(x&&x[k]==a)x[k]=b},m=x=>x.slice(0,7);
 [[S,'od'],[S.dp,'date'],[S.fd,'date'],[S.fr,'to']].forEach(([x,k])=>r(x,k,t,TD));[[S,'dt'],[S,'ed'],[S.dp,'dd']].forEach(([x,k])=>r(x,k,y,YD));[S,S.dp].forEach(x=>r(x,'mo',m(t),m(TD)));return true}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dayRoll()&&S.u)load().then(draw).catch(()=>draw())});
init();
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});