// Foundry Production: Foundry entry (furnace sheet, 6 casts) and Log stock addition (8" and 5" logs), laid out like the paper sheets. Data: /api/found/day; saved by /api/found/entry and /api/found/stock (src/routes/found.js).
const FDR=[['cast','Cast no','t'],['start','Start time','time'],['inp','Input RM'],['out','Output'],['rec','Rec %','c'],['gr','Gr dross'],['dr','Dr metal'],['nd','Net dross','c'],['drr','Dross rec %','c'],['cl','Cast len'],['pcs','Pcs'],['bil','Billet output'],['fuel','Fuel used'],['alloy','Alloy & size','t']];
const FSR=[['loc','Location','t'],['alloy','Alloy','t'],['cast','Cast no','t'],['len','Len'],['pcs','Pcs'],['qty','QTY']];
const fdS=()=>S.fd=S.fd||{date:TD,fur:'',ld:'',day:null},fdN=v=>+v||0,fdP=(a,b)=>b?(a/b*100).toFixed(2):'',fdF=x=>x?String(+x.toFixed(2)):'';
// Worked out: Rec % = output / input RM, Net dross = gr dross - dr metal, Dross rec % = dr metal / gr dross.
const fdC=(c,k)=>k=='rec'?fdP(fdN(c.out),fdN(c.inp)):k=='nd'?(c.gr||c.dr?String(+(fdN(c.gr)-fdN(c.dr)).toFixed(2)):''):k=='drr'?fdP(fdN(c.dr),fdN(c.gr)):c[k]||'';
const fdSum=(L,k)=>L.reduce((s,c)=>s+fdN(fdC(c,k)),0);
const fdT=k=>{const L=fdS().cols;return['inp','out','gr','dr','nd','pcs','bil','fuel'].includes(k)?fdF(fdSum(L,k)):k=='rec'?fdP(fdSum(L,'out'),fdSum(L,'inp')):k=='drr'?fdP(fdSum(L,'dr'),fdSum(L,'gr')):''};
function fdLoad(){const f=fdS();if(f.ld==f.date)return;f.ld=f.date;f.day=null;api('/api/found/day?date='+f.date).then(j=>{if(f.ld!=f.date)return;f.day=j;fdPick();fdStk();draw()}).catch(e=>{f.ld='';toast(e.message)})}
function fdPick(){const f=fdS(),e=f.day.ents.find(x=>x.furnace==f.fur);f.cols=[0,1,2,3,4,5].map(i=>({...((e&&e.cols[i])||{})}));f.pa=e?e.pa:'';f.pb=e?e.pb:'';f.ex=e}
function fdStk(){const f=fdS(),s=f.day.stock,r=(s&&s.rows)||{};f.st={s8:[...Array(10)].map((_,i)=>({...((r.s8||[])[i]||{})})),s5:[...Array(10)].map((_,i)=>({...((r.s5||[])[i]||{})}))};f.sx=s}
// Typing updates the worked-out cells and totals in place (a full redraw would lose the cursor).
function fdRe(){const f=fdS();FDR.forEach(([k,,t])=>{if(t=='c')f.cols.forEach((c,i)=>{const e=$('#fc-'+k+'-'+i);if(e)e.textContent=fdC(c,k)});const e=$('#ft-'+k);if(e)e.textContent=fdT(k)});
 if(f.st)['s8','s5'].forEach(s=>['pcs','qty'].forEach(k=>{const e=$('#fs-'+s+k);if(e)e.textContent=fdF(fdSum(f.st[s],k))}))}
const fdBy=x=>{if(!x)return '<p class="sub" style="margin:8px 0 0">Not saved yet for this date.</p>';const b=usr(x.entered_by);return `<p class="sub" style="margin:8px 0 0">Saved by ${lgEsc(b?b.name:x.entered_by||'?')} · ${lgEsc(x.entered_at||'')}</p>`};
const fdIn=(v,js,t,ro)=>`<input ${t=='t'?'type="text"':t=='time'?'type="time"':'type="number" inputmode="decimal" step="any" min="0"'} value="${lgEsc(v==null?'':String(v))}" oninput="${js};fdRe()"${ro?' disabled':''}>`;
const fdDate=()=>`<label style="margin-top:0;max-width:220px">Date<input type="date" max="${TD}" value="${fdS().date}" onchange="if(this.value){fdS().date=this.value;draw()}"></label>`;
V.fentry=()=>{const f=fdS(),ro=!hasP('found','*','create');fdLoad();if(!f.day)return `<h1>Foundry entry</h1><div class="card">${fdDate()}<p class="sub">Loading…</p></div>`;
 const fs=f.day.ents.map(x=>x.furnace),ch=fs.map(x=>`<button type="button" class="oe-ch ${x==f.fur?'on':''}" onclick="fdS().fur=${lgEsc(JSON.stringify(x))};fdPick();draw()">${lgEsc(x)}</button>`).join('');
 const row=([k,l,t])=>`<tr><td><b>${l}</b></td>${f.cols.map((c,i)=>t=='c'?`<td id="fc-${k}-${i}">${fdC(c,k)}</td>`:`<td>${fdIn(c[k],`fdS().cols[${i}].${k}=this.value`,t,ro)}</td>`).join('')}<td id="ft-${k}"><b>${fdT(k)}</b></td></tr>`;
 const ps=(k,l)=>`<tr><td colspan="7" style="text-align:right"><b>${l}</b></td><td><input type="number" inputmode="numeric" min="0" step="1" value="${lgEsc(String(f[k]))}" oninput="fdS().${k}=this.value"${ro?' disabled':''}></td></tr>`;
 return `<h1>Foundry entry</h1><div class="card"><div class="row">${fdDate()}<label>Furnace<input type="text" maxlength="20" value="${lgEsc(f.fur)}" onchange="fdS().fur=this.value.trim();fdPick();draw()" placeholder="Furnace"></label></div>
 ${fs.length?`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><small class="sub" style="align-self:center">Saved furnaces:</small>${ch}</div>`:''}${f.fur?fdBy(f.ex):''}</div>
 <div class="card"><div class="tw"><table><tr><th>Details</th>${[1,2,3,4,5,6].map(n=>`<th>${n}</th>`).join('')}<th>Total</th></tr>${FDR.map(row).join('')}${ps('pa','Persons - A')}${ps('pb','Persons - B')}</table></div>
 ${ro?'':`<button class="btn" style="margin-top:12px" onclick="fdSave()">Save</button>`}</div>`};
function fdSave(){const f=fdS();if(!f.fur)return toast('Enter the furnace');run(async()=>{await api('/api/found/entry',{date:f.date,furnace:f.fur,cols:f.cols,pa:f.pa,pb:f.pb});dftClear();f.ld='';toast('Saved');draw()})}
V.flog=()=>{const f=fdS(),ro=!hasP('found','*','create');fdLoad();if(!f.day)return `<h1>Log stock add</h1><div class="card">${fdDate()}<p class="sub">Loading…</p></div>`;
 const z=f.sz,pk=[['s8','8"'],['s5','5"']].map(([k,l])=>`<button type="button" class="oe-ch ${z==k?'on':''}" onclick="fdS().sz='${k}';draw()">${l} logs</button>`).join('');
 if(!z)return `<h1>Log stock add</h1><div class="card"><p class="sub" style="margin-top:0">Choose the log size</p><div style="display:flex;gap:6px;flex-wrap:wrap">${pk}</div></div>`;
 const sec=(s,sz,ql)=>`<div class="card"><h2 style="margin-top:0">${sz} logs</h2><div class="tw"><table><tr><th>Sr No</th><th>Size</th>${FSR.map(([k,l])=>`<th>${k=='qty'?ql:l}</th>`).join('')}</tr>
 ${f.st[s].map((r,i)=>`<tr><td>${i+1}</td><td>${sz}</td>${FSR.map(([k,,t])=>`<td>${fdIn(r[k],`fdS().st.${s}[${i}].${k}=this.value`,t,ro)}</td>`).join('')}</tr>`).join('')}
 <tr><td colspan="6" style="text-align:right"><b>Total ${sz.replace('"',' Inch')}</b></td><td id="fs-${s}pcs"><b>${fdF(fdSum(f.st[s],'pcs'))}</b></td><td id="fs-${s}qty"><b>${fdF(fdSum(f.st[s],'qty'))}</b></td></tr></table></div></div>`;
 return `<h1>Log stock add</h1><div class="card"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${pk}</div>${fdDate()}${fdBy(f.sx)}</div>${z=='s8'?sec('s8','8"','QTY'):sec('s5','5"','Stock')}
 ${ro?'':`<button class="btn" onclick="fdSave2()">Save</button>`}`};
function fdSave2(){const f=fdS();run(async()=>{await api('/api/found/stock',{date:f.date,rows:f.st});dftClear();f.ld='';toast('Saved');draw()})}
// Dashboard: totals for the chosen period from /api/found/range, then day by day.
const fbS=()=>S.fb=S.fb||{n:7,ld:'',d:null};
function fbLoad(){const b=fbS(),fr=iso(Date.now()-(b.n-1)*864e5),k=fr+b.n;if(b.ld==k)return;b.ld=k;b.d=null;api(`/api/found/range?from=${fr}&to=${TD}`).then(j=>{if(b.ld==k){b.d=j;draw()}}).catch(e=>{b.ld='';toast(e.message)})}
V.fdash=()=>{const b=fbS();fbLoad();const ch=[[1,'Today'],[7,'7 days'],[30,'30 days'],[90,'90 days']].map(([n,l])=>`<button type="button" class="oe-ch ${b.n==n?'on':''}" onclick="fbS().n=${n};draw()">${l}</button>`).join('');
 const top=`<h1>Dashboard · Foundry Production</h1><div class="card"><div style="display:flex;gap:6px;flex-wrap:wrap">${ch}<button class="btn s" style="margin-left:auto" onclick="fbS().ld='';draw()">Refresh</button></div></div>`;if(!b.d)return top+'<div class="card"><p class="sub" style="margin:0">Loading…</p></div>';
 const C=b.d.ents.flatMap(e=>e.cols.filter(c=>FDR.some(([k,,t])=>t!='c'&&c[k])).map(c=>({...c,date:e.date,fur:e.furnace}))),sm=(L,k)=>fdSum(L,k),ST=(L,s,k)=>L.reduce((a,x)=>a+fdSum(x.rows[s]||[],k),0);
 const kp=(l,v,u)=>`<div class="card"><small class="sub">${l}</small><div style="font-weight:700;font-size:22px;font-family:inherit">${v||'0'}${v&&u?' '+u:''}</div></div>`;
 const days=[...new Set([...b.d.ents.map(e=>e.date),...b.d.stock.map(x=>x.date)])].sort().reverse();
 const tr=d=>{const L=C.filter(c=>c.date==d),sk=b.d.stock.filter(x=>x.date==d);return `<tr><td>${d.split('-').reverse().join('-')}</td><td>${[...new Set(b.d.ents.filter(e=>e.date==d).map(e=>lgEsc(e.furnace)))].join(', ')}</td><td>${L.length}</td><td>${fdF(sm(L,'inp'))}</td><td>${fdF(sm(L,'out'))}</td><td>${fdP(sm(L,'out'),sm(L,'inp'))}</td><td>${fdF(sm(L,'nd'))}</td><td>${fdF(sm(L,'bil'))}</td><td>${fdF(sm(L,'fuel'))}</td><td>${fdF(ST(sk,'s8','qty'))}</td><td>${fdF(ST(sk,'s5','qty'))}</td></tr>`};
 return top+`<div class="grid">${kp('Casts',C.length)}${kp('Input RM',fdF(sm(C,'inp')))}${kp('Output',fdF(sm(C,'out')))}${kp('Rec %',fdP(sm(C,'out'),sm(C,'inp')),'%')}${kp('Net dross',fdF(sm(C,'nd')))}${kp('Dross rec %',fdP(sm(C,'dr'),sm(C,'gr')),'%')}${kp('Billet output',fdF(sm(C,'bil')))}${kp('Fuel used',fdF(sm(C,'fuel')))}${kp('8" logs added (QTY)',fdF(ST(b.d.stock,'s8','qty')))}${kp('5" logs added (Stock)',fdF(ST(b.d.stock,'s5','qty')))}</div>
 <div class="card"><h2 style="margin-top:0">Day by day</h2>${days.length?`<div class="tw"><table><tr><th>Date</th><th>Furnaces</th><th>Casts</th><th>Input RM</th><th>Output</th><th>Rec %</th><th>Net dross</th><th>Billet output</th><th>Fuel used</th><th>8" QTY</th><th>5" Stock</th></tr>${days.map(tr).join('')}</table></div>`:'<p class="sub" style="margin:0">Nothing entered in this period.</p>'}</div>`};
// Reports: every cast (Foundry report) or every log row (Log stock report) between two dates, from /api/found/range.
const frS=()=>S.fr=S.fr||{fr:iso(Date.now()-6*864e5),to:TD,ld:'',d:null};
function frLoad(){const r=frS(),k=r.fr+r.to;if(r.ld==k)return;r.ld=k;r.d=null;api(`/api/found/range?from=${r.fr}&to=${r.to}`).then(j=>{if(r.ld==k){r.d=j;draw()}}).catch(e=>{r.ld='';toast(e.message)})}
const frTop=t=>{const r=frS(),dd=(k,l)=>`<div><label style="margin-top:0">${l}</label><input type="date" max="${TD}" value="${r[k]}" onchange="if(this.value){frS().${k}=this.value;draw()}"></div>`;return `<h1>${t}</h1><div class="card"><div class="row" style="max-width:460px">${dd('fr','From')}${dd('to','To')}</div></div>`};
const frD=d=>d.split('-').reverse().join('-');
// One model per report (head/rows/foot) shared by the screen, Excel (xl) and print (prt).
const fNc=v=>{const n=+v;return v!==''&&v!=null&&!isNaN(n)?C(lgEsc(String(v)),n):C(lgEsc(String(v??'')))};
function fModel(){const r=frS(),sub=frD(r.fr)+' to '+frD(r.to);
 if(S.tab=='frep'){const C2=r.d.ents.flatMap(e=>e.cols.filter(c=>FDR.some(([k,,t])=>t!='c'&&c[k])).map(c=>({...c,date:e.date,fur:e.furnace}))).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:String(a.fur).localeCompare(b.fur));
  const T=k=>['inp','out','gr','dr','nd','pcs','bil','fuel'].includes(k)?fdF(fdSum(C2,k)):k=='rec'?fdP(fdSum(C2,'out'),fdSum(C2,'inp')):k=='drr'?fdP(fdSum(C2,'dr'),fdSum(C2,'gr')):'';
  return{title:'Foundry report',sub,head:['Date','Furnace',...FDR.map(([,l])=>l)],rows:C2.map(c=>[C(frD(c.date)),C(lgEsc(c.fur)),...FDR.map(([k,,t])=>t=='t'||t=='time'?C(lgEsc(c[k]||'')):fNc(fdC(c,k)))]),foot:C2.length?[[{...C('Total'),s:2},...FDR.map(([k])=>fNc(T(k)))]]:[]}}
 const St=[...r.d.stock].sort((a,b)=>a.date<b.date?-1:1),rows=[],foot=[];
 [['s8','8"'],['s5','5"']].forEach(([s,sz])=>{const L=St.flatMap(x=>(x.rows[s]||[]).filter(o=>FSR.some(([k])=>o[k])).map(o=>({...o,date:x.date})));if(!L.length)return;
  L.forEach(o=>rows.push([C(frD(o.date)),C(sz),...FSR.map(([k,,t])=>t=='t'?C(lgEsc(o[k]||'')):fNc(o[k]||''))]));foot.push([{...C('Total '+sz.replace('"',' Inch')),s:6},fNc(fdF(fdSum(L,'pcs'))),fNc(fdF(fdSum(L,'qty')))])});
 return{title:'Log stock report',sub:sub+' · QTY for 8" logs, Stock for 5" logs',head:['Date','Size',...FSR.map(([,l])=>l=='QTY'?'QTY / Stock':l)],rows,foot}}
const frV=t=>{const r=frS();frLoad();const top=frTop(t);if(!r.d)return top+'<div class="card"><p class="sub" style="margin:0">Loading…</p></div>';const M=fModel();
 return top+`<div class="card">${M.rows.length?`<div class="rp-act" style="margin-bottom:12px"><button class="btn s" onclick="xl()">Excel</button><button class="btn s" onclick="prt()">Printable report (PDF)</button></div>${tbl(M)}`:'<p class="sub" style="margin:0">Nothing entered in this period.</p>'}</div>`};
V.frep=()=>frV('Foundry report');V.flrep=()=>frV('Log stock report');
