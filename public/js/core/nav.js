// NAVIGATION. MODS = the 5 modules (live=1 are built). GRP(u) = top-bar groups with sub-screens; tabsOf(u) = every screen u may open; vw(t) renders one.
const IC=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const BELL=IC('<path d="M6 17h12l-1.5-2V11a4.5 4.5 0 0 0-9 0v4zM10 20a2 2 0 0 0 4 0"/>');
const MODS=[['press','Press Production',1,'#2f6fb5',IC('<path d="M4 21h16M7 21V9h10v12M12 3v6M9 6l3 3 3-3"/>')],
 ['disp','Daily Dispatches',1,'#13897f',IC('<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>')],
 ['house','Housing Correction',1,'#c0601d',IC('<path d="M3 21V9l6 4V9l6 4V4h4v17z"/>')],
 ['mach','Machine Shop',0,'#6b5fc4',IC('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>')],
 ['found','Foundry Production',1,'#c4452a',IC('<path d="M5 8h14l-2 11H7zM9 8V5M15 8V5M8 13h8"/>')],
 ['imp','Imports',1,'#3a7ca5',IC('<path d="M12 3v12M7 10l5 5 5-5M4 15v5h16v-5"/>')],
 ['qc','Quality Clearance',0,'#2e9461',IC('<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="M9 12l2 2 4-4"/>')]];
const RL=u=>u.sa?'Admin':u.role=='admin'?'MGT':u.role=='operator'?(u.sup?'Supervisor':'Operator'):isMnt(u)?'MNT HOD':u.asst?'Asst HOD':'HOD';
// MNT-only accounts (module list = just mnt) see nothing but the MNT breakdown screen.
const isMnt=u=>(u.mods||[]).length==1&&u.mods[0]=='mnt';
// Screens follow the permission ticks (hasP); the server checks the same permissions again.
const GRP=u=>{const has=m=>(u.mods||[]).includes(m),mg=hasP('house','*','master'),W=(S.op&&S.op.wps)||[],DCX=['Industrial','Formwork','Commercial','BAL'];
 // Sub-navbar order in every module: Dashboard (if any), Entry, then reports.
 const press=[],pr=resP('press',PID,'report').length;if(pr)press.push(['dash','Dashboard']);if(u.role!='operator'&&resP('press',PID,'create').length)press.push(['entry','Entry']);if(pr)press.push(['repc','Press report'],['repp','Press wise report']);if(hasP('press','*','master'))press.push(['tgt','Targets']);
 const hs=[],hv=resP('house',['*',...W.map(w=>w.id)],'view','auth').length;if(hv&&u.role!='operator')hs.push(['hdash','Dashboard']);W.forEach(w=>hs.push(['hw'+w.id,w.name]));if(!W.length)hs.push(['hw0','Workplaces']);if(hv&&u.role=='operator')hs.push(['oauth','Authorize']);
 const dsp=[],dr=resP('disp',DCX,'report').length;if(dr)dsp.push(['ddash','Dashboard']);if(resP('disp',[...DCX,'Transfers'],'create').length||hasP('disp','Transfers','view'))dsp.push(['dentry','Entry']);if(dr==DCX.length)dsp.push(['drep','Cumulative report']);if(dr)dsp.push(['dcat','Category report']);if(hasP('disp','*','master'))dsp.push(['dmst','Master data']);
 const fr=resP('found',['*'],'view','report').length,fd=fr?[['fdash','Dashboard']]:[];if(resP('found',['*'],'view','create').length)fd.push(['fentry','Foundry entry'],['flog','Log stock add']);if(fr)fd.push(['frep','Foundry report'],['flrep','Log stock report']);
 const im=[];if(resP('imp',['A'],'create','edit').length)im.push(['ia','Part A: intimation']);if(resP('imp',['B'],'create','edit').length)im.push(['ib','Part B: receipt']);if(resP('imp',['A','B'],'view','report').length)im.push(['irep','Report']);
 const mo=isMnt(u),g=MODS.map(([k,l,live])=>{const on=!!live&&has(k)&&(k!='found'||fd.length>0)&&(k!='imp'||im.length>0);return{k,l,live,on,vis:(u.role!='operator'&&!mo)||on,subs:k=='press'?press:k=='house'?hs:k=='disp'?dsp:k=='found'?fd:k=='imp'?im:[]}});
 const x=(k,l,subs,show)=>{if(show)g.push({k,l,live:1,on:true,vis:true,subs})};
 
 x('users','User Management',u.sa?[['team','Accounts'],['rules','Approval rules'],['ops','Operators'],['roster','Operator details'],...(has('mnt')?[['mbd','MNT']]:[])]:[['ops','Operators'],['roster','Operator details']],u.sa||(u.role=='hod'&&mg&&has('house')));
 

  x('aud','Audit log',[['aud','Audit log']],!!u.sa);x('db','Database',[['db','Database']],!!u.sa);x('maint','Backup and purge',[['maint','Backup and purge']],u.role=='admin');x('ntf','Send notification',[['ntf','Send notification']],u.role=='admin');
  x('req','Requests',[['req','Requests']],u.role=='admin');x('mnt','MNT',[['mbd','Breakdowns']],mo);
 return g};
const tabsOf=u=>{const l=GRP(u).filter(g=>g.on).flatMap(g=>g.subs);return isMnt(u)?l:u.role!='operator'?[['home','Home'],...l]:l.length?l:[['home','Home']]};
const go=t=>{if(S.u&&(t=='acct'||tabsOf(S.u).some(x=>x[0]==t))){S.tab=t;draw();$('#app').scrollTop=0}};
const vw=t=>{if(t=='repp')return V.rep();if(t=='repc')return V.crep();return /^hw\d+$/.test(t)?V.hw(+t.slice(2)):V[t]()};
// Header pop-ups: bell (notifications list; opening it marks them read) and account menu.
function menu(k){const p=$('#pop');if(!p.hidden&&p.dataset.k==k){p.hidden=true;return}p.dataset.k=k;
 p.innerHTML=k=='n'?'<div style="display:flex;align-items:center"><b>Notifications</b>'+((S.nl||[]).length?'<button class="btn s" style="margin-left:auto" onclick="nDel(0)">Clear all</button>':'')+'</div>'+((S.nl||[]).length?'<div class="nl">'+S.nl.map(n=>`<div class="ni${n.rd?'':' nu'}"><button class="btn s" style="float:right;margin-left:6px" aria-label="Delete notification" onclick="nDel(${+n.id})">×</button><b>${lgEsc(n.title)}</b>${n.body?`<p style="margin:2px 0;white-space:pre-wrap;overflow-wrap:anywhere">${lgEsc(n.body)}</p>`:''}<small>${n.at}</small></div>`).join('')+'</div>':'<p class="sub" style="margin:8px 0 0">Nothing yet. Alerts will appear here.</p>'):`<div class="pu"><b>${S.u.name}</b><small>${RL(S.u)}</small></div><button onclick="menuGo('acct')">My account</button><button class="out" onclick="logout()">Sign out</button>`;p.hidden=false;if(k=='n'&&S.nu){S.nu=0;(S.nl||[]).forEach(n=>n.rd=1);$('.bell').dataset.n='';api('/api/notifs/read',{}).catch(()=>{})}}
function nDel(id){run(async()=>{await api('/api/notifs/delete',id?{id}:{all:1});S.nl=id?S.nl.filter(n=>n.id!=id):[];const p=$('#pop');p.hidden=true;menu('n')})}
function menuGo(t){$('#pop').hidden=true;go(t)}
document.addEventListener('click',e=>{const p=$('#pop');if(p&&!p.hidden&&!e.target.closest('#pop,.bell,.me'))p.hidden=true});