// Reports: Press report (cumulative, tab 'crep') and Press wise report (one press, tab 'rep'). Data comes from reports/models.js.
// Styles are injected once (rp-* classes) so this file works without touching reports.css.
(()=>{if(document.getElementById('rp-css'))return;const s=document.createElement('style');s.id='rp-css';s.textContent=`
.rp-ctl{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}
.rp-ctl input,.rp-ctl select{width:100%;min-width:0}
.rp-act{display:flex;gap:8px;margin-top:12px}
.rp-card{padding:0;margin-top:12px;overflow:hidden;border-radius:14px}
.rp-hd{padding:14px 16px 4px}.rp-hd b{font-size:16px}.rp-hd .sub{margin:3px 0 12px;font-size:13px}
.rp-sc{overflow:auto;max-height:calc(100dvh - 240px);-webkit-overflow-scrolling:touch;border-top:1px solid var(--line)}
.rp-t{width:100%;border-collapse:separate;border-spacing:0;font-size:13px;font-variant-numeric:tabular-nums}
.rp-t th,.rp-t td{padding:6px 10px;text-align:right;white-space:nowrap;border-right:1px solid var(--line);border-bottom:1px solid var(--line)}
.rp-t tr:last-child td{border-bottom:0}
.rp-t th{position:sticky;top:0;z-index:2;background:var(--bg);color:var(--mut);font-size:12.5px;font-weight:700;border-bottom:2px solid var(--line)}
.rp-t th:nth-child(-n+2),.rp-t tr:not(.ft) td:nth-child(-n+2),.rp-t tr.ft td:first-child{text-align:left}
.rp-t td:first-child{font-weight:700}
.rp-t tbody tr:nth-child(even) td{background-image:linear-gradient(rgba(127,127,127,.06),rgba(127,127,127,.06))}
@media(hover:hover){.rp-t tbody tr:hover td{background-image:linear-gradient(rgba(127,127,127,.13),rgba(127,127,127,.13))}}
.rp-t tr:not(.ft) td:empty::after{content:"–";color:var(--mut);font-weight:400}
.rp-t td.g{background-color:var(--gt)}.rp-t td.r{background-color:var(--rt)}
.rp-t tr.ft td{background-color:var(--bg);border-top:2px solid var(--mut);font-weight:800;font-size:14.5px}
.rp-today td:first-child{box-shadow:inset 4px 0 0 var(--acc)}.rp-today td{font-weight:700}
.rp-fut td{opacity:.4}.rp-off td{color:var(--mut)}
.rp-p th:first-child,.rp-p td:first-child{position:sticky;left:0;z-index:1;background-color:var(--card)}
.rp-p th:first-child{z-index:3;background-color:var(--bg)}
.rp-p tr.ft td:first-child{background-color:var(--bg)}
.rp-c td:last-child{font-weight:800}
.rp-c th:not(:first-child),.rp-c td:not(:first-child){min-width:72px}
.rp-mo{display:flex;gap:8px}.rp-mo input{flex:1;text-align:center;font-weight:700}.rp-mo .btn{min-width:48px;padding:0;font-size:20px}
.rp-sc.rp-fit{max-height:calc(100dvh - 300px);min-height:320px}
@media(max-width:640px){
.rp-sc:not(.rp-fit) .rp-t{font-size:11.5px}
.rp-sc:not(.rp-fit) .rp-t th,.rp-sc:not(.rp-fit) .rp-t td{padding:7px 5px}
.rp-sc:not(.rp-fit) .rp-t th{white-space:normal;line-height:1.15;font-size:10.5px;vertical-align:bottom;min-width:54px}
.rp-sc:not(.rp-fit) .rp-t th:first-child,.rp-sc:not(.rp-fit) .rp-t td:first-child{width:58px;min-width:58px;max-width:58px;padding-left:6px;padding-right:4px;font-size:11px;white-space:normal;line-height:1.2}
.rp-sc:not(.rp-fit) .rp-t th:nth-child(2),.rp-sc:not(.rp-fit) .rp-t td:nth-child(2){min-width:36px;padding-left:4px;padding-right:4px;color:var(--mut)}
.rp-sc:not(.rp-fit) .rp-t tr.ft td{font-size:11px;padding:8px 5px}
.rp-sc:not(.rp-fit) .rp-t tr.ft td:first-child{font-size:10px;font-weight:800}
.rp-ctl{grid-template-columns:1fr 1fr;gap:10px}.rp-ctl>div:first-child,.rp-ctl>div:last-child:nth-child(2){grid-column:1/-1}
.rp-act .btn{flex:1}
.rp-hd{padding:12px 12px 0}.rp-hd .sub{font-size:12px}
.rp-t{font-size:12px}.rp-t th,.rp-t td{padding:6px 7px}

.rp-sc.rp-fit{max-height:calc(100dvh - 340px);min-height:300px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}
.rp-fit .rp-t{table-layout:fixed;font-size:12px}.rp-fit .rp-t th,.rp-fit .rp-t td{padding:9px 3px;text-align:center}
.rp-fit .rp-t th{font-size:11px;top:0;white-space:normal;line-height:1.15;vertical-align:bottom}.rp-fit .rp-t th:nth-child(1){width:15%}.rp-fit .rp-t th:nth-child(2){width:11%}.rp-fit .rp-t th:last-child{width:17%}
.rp-fit .rp-t td:first-child,.rp-fit .rp-t th:first-child{position:sticky;left:0;z-index:1;text-align:left;padding-left:8px}
.rp-fit .rp-t tr.ft td{font-size:10.5px;font-weight:700;padding:9px 1px;letter-spacing:-.2px;border-top:1px solid var(--line)}
.rp-fit .rp-t tr.ft td:first-child{font-size:11px;font-weight:800;padding-left:8px}
.rp-c th:not(:first-child),.rp-c td:not(:first-child){min-width:0}

}`;document.head.appendChild(s)})();
const rpCell=(c,t='td')=>`<${t}${c.c?` class="${c.c}"`:''}${c.s?` colspan="${c.s}"`:''}>${c.v}</${t}>`;
const rpTbl=(M,rc=[])=>`<table class="rp-t rp-p${M.cls?' rp-c':''}"><thead><tr>${M.head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${M.rows.map((r,i)=>`<tr${rc[i]?` class="${rc[i]}"`:''}>${r.map(c=>rpCell(c)).join('')}</tr>`).join('')}${M.foot.map(r=>`<tr class="ft">${r.map(c=>rpCell(c)).join('')}</tr>`).join('')}</tbody></table>`;
const repV=m=>{S.rt=m;const c=m=='c',ps=RPS();if(!c&&!ps.includes(S.rp))S.rp=ps[0]||S.rp;
 const none=!ps.length,M=none?null:curModel(),sel=c?ps:[S.rp],nc=(()=>{const x=mdays(S.mo).flatMap(d=>sel.map(p=>E(d,p))).filter(e=>e&&!cnt('press',e.st)),pe=x.filter(e=>e.st=='pending').length,rj=x.length-pe;return x.length?`<p class="sub" style="margin:4px 0 8px;color:var(--r)">${T('Not counted')}: ${pe} ${T('pending')}, ${rj} ${T('rejected')}</p>`:''})(),rc=mdays(S.mo).map(d=>d==TD?'rp-today':d>TD?'rp-fut':sel.every(p=>tg(d,p)==0)?'rp-off':'');
 const act=none?'':'<div class="rp-act"><button class="btn s" onclick="xl()">Excel</button><button class="btn s" onclick="prt()">Printable report (PDF)</button></div>',
 mi=c?`<div class="rp-mo"><button class="btn s" onclick="rpMo(-1)" aria-label="Previous month">‹</button><input type="month" value="${S.mo}" onchange="S.mo=this.value||S.mo;draw()"><button class="btn s" onclick="rpMo(1)" aria-label="Next month">›</button></div>`:`<input type="month" value="${S.mo}" onchange="S.mo=this.value||S.mo;draw()">`;
 setTimeout(rpTop,0);return `<h1>${c?'Press report':'Press wise report'}</h1><p class="sub">Output is green when the target is met and red when it is not.</p>
 <div class="card"><div class="rp-ctl">${c?'':`<div><label style="margin-top:0">Press</label><select onchange="S.rp=this.value;draw()">${ps.map(x=>`<option value="${x}" ${x==S.rp?'selected':''}>${pl(x)}</option>`).join('')}</select></div>`}
 <div><label style="margin-top:0">Month</label>${mi}</div></div>${c?'':act}</div>
 ${none?'<p class="sub" style="margin-top:12px">No presses are assigned to you. Ask an admin.</p>':`<div class="card rp-card"><div class="rp-hd"${c?' style="padding-bottom:10px"':''}><b>${M.title}</b>${c?'':`<p class="sub">${M.sub}</p>`}${nc}</div><div class="rp-sc${c?' rp-fit':''}">${rpTbl(M)}</div></div>`}${c?act:''}`};
function rpMo(n){const[y,m]=S.mo.split('-').map(Number);S.mo=iso(new Date(y,m-1+n,1)).slice(0,7);draw()}
V.rep=()=>repV('p');V.crep=()=>repV('c');
// Scrollbar above the table, kept in sync with the one inside the box. Hidden when the table fits.
function rpTop(){const sc=document.querySelector('.rp-sc');if(!sc)return;
 const o=document.getElementById('rp-top');if(o)o.remove();
 const t=document.createElement('div'),i=document.createElement('div');t.id='rp-top';t.style.cssText='overflow-x:auto;overflow-y:hidden;height:14px;border-top:1px solid var(--line)';i.style.height='1px';t.appendChild(i);sc.parentNode.insertBefore(t,sc);
 const w=()=>{i.style.width=sc.scrollWidth+'px';t.style.width=sc.clientWidth+'px';t.style.display=sc.scrollWidth>sc.clientWidth+1?'':'none'};w();
 t.onscroll=()=>{if(sc.scrollLeft!=t.scrollLeft)sc.scrollLeft=t.scrollLeft};sc.onscroll=()=>{if(t.scrollLeft!=sc.scrollLeft)t.scrollLeft=sc.scrollLeft};
 new ResizeObserver(w).observe(sc)}