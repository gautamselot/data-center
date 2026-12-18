// Dashboard.
const F2=x=>(+x).toFixed(2);
// Month-to-date hours of press p for hour keys ks (up to the selected date); dFh shows '-' for zero.
const dHr=(p,ks)=>mdays(S.dt.slice(0,7)).filter(x=>x<=S.dt).reduce((a,x)=>{const y=ER(x,p);return a+(y?ks.reduce((b,k)=>b+val(y,k),0):0)},0),dFh=h=>h>0.001?fh(h):'-',
 dRow=(l,h,ex='')=>`<div ${ex} style="display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:38px;border-top:1px solid var(--line);${ex?'cursor:pointer;':''}"><small style="white-space:nowrap">${l}</small><b>${dFh(h)}</b></div>`;
function othBk(p){const L=[['Running hrs',['run']],['Power failure hrs',['pow']],['Die change hrs',['die']],['W/off (weekly off)',['wo']],['Other hrs',['oth','noo']]];
 show(`<b>${pl(p)} · Others till ${fd(S.dt)}</b><div style="text-align:left;margin-top:10px">${L.map(([l,k])=>`<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line)"><span>${l}</span><b>${dFh(dHr(p,[k]))}</b></div>`).join('')}</div><button class="btn w" onclick="$('#modal').style.display='none'">Close</button>`)}
V.dash=()=>{const d=S.dt,days=mdays(d.slice(0,7)).filter(x=>x<=d),mo=mdays(d.slice(0,7));let to=0,tt=0,n=0,m=0,mt=0;
 const ps=RPS(),cards=ps.map(p=>{const e=ER(d,p),t=tg(d,p),o=outT(d,p);
tt+=t;if(e){n++;to+=o}
  const pm=R2(days.reduce((a,x)=>a+(outT(x,p)||0),0)),pt=R2(days.reduce((a,x)=>a+tg(x,p),0)),mT=R2(mo.reduce((a,x)=>a+tg(x,p),0));
  const rh=dHr(p,['run']),kgh=rh>0.001?Math.round(days.reduce((a,x)=>{const y=ER(x,p);return a+(y?val(y,'out'):0)},0)/rh):0;
  return `<div class="card"><small>${pl(p)}</small><div class="big ${e&&!WO(d,p)?col(o,t):''}"${WO(d,p)?' style="color:var(--mut)"':''}>${WO(d,p)?'Weekly off':e?F2(o)+' t':t>0?'No entry':'Off day'}</div><small>Target ${F2(t)} t</small>
  <div style="margin-top:10px"><small>Achieved till date</small><div class="big ${col(pm,pt)}" style="font-size:22px">${F2(pm)} t</div><small>Target till date ${F2(pt)} t</small><div style="margin-top:6px"><small>kg per hr</small> <b>${kgh?kgh+' kg/hr':'-'}</b></div></div>
  <div style="margin-top:12px">${dRow('Manpower short hrs',dHr(p,['man']))}${dRow('Log shortage hrs',dHr(p,['log']))}${dRow('Breakdown hrs',dHr(p,['brk']))}${dRow('Others hrs ▸',dHr(p,['run','die','pow','noo','oth','wo']),`onclick="othBk('${p}')"`)}</div></div>`}).join('');
 days.forEach(x=>ps.forEach(p=>{mt+=tg(x,p);m+=outT(x,p)||0}));to=R2(to);m=R2(m);
 return `<h1>Dashboard - Press Production</h1><div class="row" style="max-width:220px"><div><label style="margin-top:0">Date</label><input type="date" value="${d}" max="${YD}" onchange="S.dt=this.value||YD;draw()"></div></div>
 <div class="grid"><div class="card"><small>Total output</small><div class="big ${n?col(to,tt):''}">${F2(to)} t</div><small>Target ${F2(tt)} t</small></div><div class="card"><small>Month to date</small><div class="big ${col(m,mt)}">${F2(m)} t</div><small>Target to date ${F2(mt)} t</small></div><div class="card"><small>Entries made</small><div class="big ${n==ps.length?'g':'r'}">${n} of ${ps.length}</div><small>presses</small></div></div>
 <h2>Presses</h2><div class="grid">${cards}</div>`};