// MNT > Breakdowns: press breakdowns (breakdown hours, or a shift off for Machine Breakdown) of the presses ticked in the user's MNT access. Data: S.mb from /api/state (src/mnt.js).
const mbS=()=>S.mbf=S.mbf||{pl:'',p:'',n:7,st:''};
const mbH=h=>{const m=Math.round(h*60);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
const mbLoc=p=>((PR.find(x=>x[0]==p)||[])[1]||'');
V.mbd=()=>{const f=mbS(),all=S.mb||[],pls=[...new Set(all.map(x=>x.loc).concat(PR.filter(p=>all.some(x=>x.p==p[0])).map(p=>p[1])))].filter(Boolean),from=iso(Date.now()-(f.n-1)*864e5);
 const ps=[...new Set(all.map(x=>x.p))].sort((a,b)=>a.slice(1)-b.slice(1)),L=all.filter(x=>x.d>=from&&(!f.pl||x.loc==f.pl)&&(!f.p||x.p==f.p)&&(!f.st||(f.st=='done')==!!x.dn));
 const hrs=L.reduce((s,x)=>s+x.a+x.b+(x.oa?12:0)+(x.ob?12:0),0),td=L.filter(x=>x.d==TD).length,op=L.filter(x=>!x.dn).length,ch=(on,l,js)=>`<button type="button" class="oe-ch ${on?'on':''}" onclick="${js}">${l}</button>`;
 const card=x=>{const dn=x.dn,du=dn&&usr(dn.by),m=x.rs.match(/^(Mechanical \+ Electrical|Mechanical|Electrical): ([\s\S]*)$/),ty=m?m[1]:'',tx=m?m[2]:x.rs,by=usr(x.by);
  const sh=[x.oa?'<span class="b r">Shift A off (breakdown)</span>':x.a?`<span class="b r">Shift A ${mbH(x.a)} h</span>`:'',x.ob?'<span class="b r">Shift B off (breakdown)</span>':x.b?`<span class="b r">Shift B ${mbH(x.b)} h</span>`:''].join('');
  return `<div class="card" style="border-left:4px solid ${dn?'#2e7d32':x.d==TD?'#c62828':'#c0601d'};margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b style="font-size:17px">${x.p}${x.loc?' · '+lgEsc(x.loc):''}</b><span>${dn?'<span class="b g">Completed</span>':x.d==TD?'<span class="b r">Today</span>':''}<b>${x.d.split('-').reverse().join('-')}</b></span></div>
  <div style="margin-top:6px">${sh}${ty?`<span class="b">${ty}</span>`:''}</div>${tx?`<p style="margin:8px 0 0"><b>Reason and action:</b> ${lgEsc(tx)}</p>`:''}<p class="sub" style="margin:6px 0 0">Reported by ${lgEsc(by?by.name:x.by||'?')}${x.at?' · saved '+lgEsc(x.at):''}</p>
  ${dn?`<p style="margin:8px 0 0;color:#2e7d32"><b>Completed</b> by ${lgEsc(du?du.name:dn.by)} · ${lgEsc(dn.at)}${dn.note?' · '+lgEsc(dn.note):''}</p>${dn.by==S.u.id||S.u.sa?`<button class="btn s" style="margin-top:8px" onclick="mbDone('${x.d}','${x.p}',1)">Undo</button>`:''}`:`<button class="btn" style="margin-top:10px" onclick="mbDone('${x.d}','${x.p}')">Mark completed</button>`}</div>`};
 const team=U.filter(u=>u.on&&isMnt(u));
 return `<h1>MNT · Breakdowns</h1>
 <div class="card"><div style="display:flex;gap:6px;flex-wrap:wrap">${[[1,'Today'],[7,'7 days'],[30,'30 days'],[90,'90 days']].map(([n,l])=>ch(f.n==n,l,`mbS().n=${n};draw()`)).join('')}</div>
 <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${[['','All'],['open','Open'],['done','Completed']].map(([k,l])=>ch(f.st==k,l,`mbS().st='${k}';draw()`)).join('')}</div>
 ${pls.length>1?`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${ch(!f.pl,'All plants',"mbS().pl='';mbS().p='';draw()")}${pls.map(l=>ch(f.pl==l,lgEsc(l),`mbS().pl='${lgEsc(l)}';mbS().p='';draw()`)).join('')}</div>`:''}
 ${ps.length>1?`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${ch(!f.p,'All presses',"mbS().p='';draw()")}${ps.filter(p=>!f.pl||mbLoc(p)==f.pl).map(p=>ch(f.p==p,p,`mbS().p='${p}';draw()`)).join('')}</div>`:''}
 <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:12px"><div><small class="sub">Breakdowns</small><div style="font-weight:700;font-size:22px;font-family:inherit">${L.length}</div></div><div><small class="sub">Open</small><div style="font-weight:700;font-size:22px;font-family:inherit;color:${op?'#c62828':'inherit'}">${op}</div></div><div><small class="sub">Hours lost</small><div style="font-weight:700;font-size:22px;font-family:inherit">${mbH(hrs)}</div></div><div><small class="sub">Today</small><div style="font-weight:700;font-size:22px;font-family:inherit;color:${td?'#c62828':'inherit'}">${td}</div></div>
 <div style="margin-left:auto;align-self:center"><button class="btn s" onclick="run(async()=>{await load();draw();toast('Updated')})">Refresh</button></div></div></div>
 ${L.map(card).join('')||`<div class="card"><p class="sub" style="margin:0">No breakdowns in this period.</p></div>`}
 ${team.length?`<h2>MNT team</h2><div class="card">${team.map(u=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)"><b>${lgEsc(u.name)}</b>${u.ph?`<a href="tel:${lgEsc(u.ph)}">${lgEsc(u.ph)}</a>`:''}</div>`).join('')}</div>`:''}`};
function mbDone(d,p,u){if(u)return ask('Reopen this breakdown?',()=>run(async()=>{await api('/api/mnt/done',{date:d,press:p,undo:1});await load();draw()}));
 const n=prompt('Mark '+p+' breakdown completed. Work done (optional):','');if(n==null)return;run(async()=>{await api('/api/mnt/done',{date:d,press:p,note:n});await load();draw();toast('Marked completed')})}
// Coming back to the app on this screen reloads the list, so a new breakdown shows at once.
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.u&&S.tab=='mbd')load().then(draw).catch(()=>{})});
