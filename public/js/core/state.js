// Global state: U = users, S = screen state, V = view registry (V.name = ()=>html).
// Also data accessors: usr, E (entry), tg (target), val (scaled value), C/N (report cells), toast.
let U=[];
const S_NEW=()=>({u:null,tab:'dash',dt:YD,ed:YD,ep:'P10',rt:'p',rp:'P10',mo:TD.slice(0,7),err:'',ents:{},tgo:{},dflt:{...DEFAULT_TARGETS},audit:[{t:'System started',u:'System',at:new Date().toLocaleString()}]});
let S=S_NEW();
// Sign-out, or another person signs in on this phone: forget everything of the previous person.
function sReset(){const{people,sel,rem}=S;S={...S_NEW(),people,sel,rem};U=[]}
// Permissions (server: src/access.js). hasP(module,resource,perm) for the signed-in user; '*' rows cover the whole department. resP = resources with any of the perms.
const hasP=(m,r,p)=>{const u=S.u;if(!u)return false;if(u.sa)return true;if(!(u.mods||[]).includes(m))return false;const o=(u.pm||{})[m]||{};return[o[String(r)],o['*']].some(x=>x&&x.split(',').includes(p))},resP=(m,all,...ps)=>all.filter(r=>ps.some(p=>hasP(m,r,p)));
// Approvals (server: src/approval.js). cnt = does an entry with this status count in official reports.
const RK={operator:0,supervisor:1,hod:2,management:3,admin:4},RULE=m=>(S.rules&&S.rules[m])||{req:0,levels:['supervisor'],strict:1},cnt=(m,st)=>st!='rejected'&&!(st=='pending'&&RULE(m).strict);
const usr=id=>U.find(u=>u.id==id),E=(d,p)=>S.ents[d+'|'+p],ER=(d,p)=>{const e=E(d,p);return e&&cnt('press',e.st)?e:undefined},RPS=()=>resP('press',PID,'report'),tgB=(d,p)=>S.tgo[d+'|'+p]??(dow(d)==6?0:S.dflt[p]),tg=(d,p)=>{const b=tgB(d,p),e=ER(d,p);if(!e)return b;const lost=(s,k)=>((s.off&&OFK((e.rs||{})['off'+k])!='log')||(+s.man||0)>6)?1:0,off=lost(e.a,'a')+lost(e.b,'b');return off?R2(b*(2-off)/2):b};
const SC=p=>p=='P10'?1:5,OFK=t=>/^Weekly/.test(t)?'wo':/^Manpower/.test(t)?'man':/^Log/.test(t)?'log':/^Machine/.test(t)?'brk':'oth',sh=(e,s,k)=>{const x=e[s];return x.off?(OFK((e.rs||{})['off'+s])==k?12:0):(+x[k]||0)},val=(e,k)=>HF.includes(k)||k=='wo'?Math.round((sh(e,'a',k)+sh(e,'b',k))*60)/60:R2(((+e.a[k]||0)+(+e.b[k]||0))*((k=='inp'||k=='out')?SC(e.p):1)),outT=(d,p)=>{const e=ER(d,p);return e?R2(val(e,'out')/1000):null},hsum=s=>s.off?12:HF.reduce((a,k)=>a+(+s[k]||0),0);
// WO = whole day weekly off (both shifts off, reason Weekly Off): shown grey, never green/red.
const WO=(d,p)=>{const e=ER(d,p);return !!e&&['a','b'].every(s=>e[s].off&&OFK((e.rs||{})['off'+s])=='wo')};
const col=(v,t)=>v==null?'':v>=t?'g':'r',C=(v,n,c)=>({v,n,c}),N=x=>x==null?C(''):C(R2(x).toFixed(2),R2(x)),Hc=x=>C(fh(x));
const toast=m=>{const t=$('#toast');t.textContent=T(m);t.style.display='block';clearTimeout(t.k);t.k=setTimeout(()=>t.style.display='none',2600)};
const V={};
// Approval badge and buttons, shared by Press, Dispatch and Housing. e = {st,lvl,appr,rej,owner}.
const apCan=(m,res,e)=>{if(!S.u||e.st!='pending'||e.owner==S.u.id)return 0;const L=RULE(m).levels,need=L[Math.min(e.lvl||0,L.length-1)]||'supervisor';if(RK[S.u.dg]<RK[need])return 0;
 return(hasP(m,res,'auth')&&!String(e.appr||'').split(',').includes(S.u.id)?1:0)|(hasP(m,res,'reject')?2:0)};
const apBadge=(m,e)=>{const L=RULE(m).levels.length,t=e.st=='pending'?(L>1?`pending ${(e.lvl||0)+1}/${L}`:'pending'):e.st=='submitted'?'saved':e.st;return `<span class="b ${e.st=='authorized'||e.st=='submitted'?'g':e.st=='rejected'?'r':''}">${T(t)}</span>${e.st=='rejected'&&e.rej?`<small style="display:block;color:var(--r)">${lgEsc(e.rej)}</small>`:''}`};
const apBtns=(m,res,ref,e)=>{const c=apCan(m,res,e),b=(a,l)=>` <button class="btn s" onclick="apGo('${m}','${ref}','${a}')">${T(l)}</button>`;return(c&1?b('auth','Authorize'):'')+(c&2?b('reject','Reject'):'')+(e.st=='authorized'&&hasP(m,res,'edit')?b('undo','Undo'):'')};
function apGo(m,ref,a){const go=r=>run(async()=>{await api('/api/appr',{mod:m,ref,act:a,reason:r});if(m=='disp')await dLoad();else{await load();draw()}toast(a=='auth'?'Authorized':a=='reject'?'Rejected':'Authorization undone')});
 if(a=='reject')return askT('Reason for rejecting',go,'Reject','Give a reason for rejecting');
 ask(a=='auth'?'Authorize this entry? It is then locked.':'Undo this authorization?',()=>go(''))}
