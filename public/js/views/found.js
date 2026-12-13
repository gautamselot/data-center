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
const fdDate=()=>`<label>Date<input type="date" max="${TD}" value="${fdS().date}" onchange="if(this.value){fdS().date=this.value;draw()}"></label>`;
V.fentry=()=>{const f=fdS(),ro=!hasP('found','*','create');fdLoad();if(!f.day)return `<h1>Foundry entry</h1><div class="card">${fdDate()}<p class="sub">Loading…</p></div>`;
 const fs=f.day.ents.map(x=>x.furnace),ch=fs.map(x=>`<button type="button" class="oe-ch ${x==f.fur?'on':''}" onclick="fdS().fur=${lgEsc(JSON.stringify(x))};fdPick();draw()">${lgEsc(x)}</button>`).join('');
 const row=([k,l,t])=>`<tr><td><b>${l}</b></td>${f.cols.map((c,i)=>t=='c'?`<td id="fc-${k}-${i}">${fdC(c,k)}</td>`:`<td>${fdIn(c[k],`fdS().cols[${i}].${k}=this.value`,t,ro)}</td>`).join('')}<td id="ft-${k}"><b>${fdT(k)}</b></td></tr>`;
 const ps=(k,l)=>`<tr><td colspan="7" style="text-align:right"><b>${l}</b></td><td><input type="number" inputmode="numeric" min="0" step="1" value="${lgEsc(String(f[k]))}" oninput="fdS().${k}=this.value"${ro?' disabled':''}></td></tr>`;
 return `<h1>Foundry entry</h1><div class="card"><div class="row">${fdDate()}<label>Furnace<input type="text" maxlength="20" value="${lgEsc(f.fur)}" onchange="fdS().fur=this.value.trim();fdPick();draw()" placeholder="Furnace"></label></div>
 ${fs.length?`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><small class="sub" style="align-self:center">Saved furnaces:</small>${ch}</div>`:''}${f.fur?fdBy(f.ex):''}</div>
 <div class="card"><div class="tw"><table><tr><th>Details</th>${[1,2,3,4,5,6].map(n=>`<th>${n}</th>`).join('')}<th>Total</th></tr>${FDR.map(row).join('')}${ps('pa','Persons - A')}${ps('pb','Persons - B')}</table></div>
 ${ro?'':`<button class="btn" style="margin-top:12px" onclick="fdSave()">Save</button>`}</div>`};
function fdSave(){const f=fdS();if(!f.fur)return toast('Enter the furnace');run(async()=>{await api('/api/found/entry',{date:f.date,furnace:f.fur,cols:f.cols,pa:f.pa,pb:f.pb});f.ld='';toast('Saved');draw()})}
V.flog=()=>{const f=fdS(),ro=!hasP('found','*','create');fdLoad();if(!f.day)return `<h1>Log stock addition</h1><div class="card">${fdDate()}<p class="sub">Loading…</p></div>`;
 const sec=(s,sz,ql)=>`<div class="card"><h2 style="margin-top:0">${sz} logs</h2><div class="tw"><table><tr><th>Sr No</th><th>Size</th>${FSR.map(([k,l])=>`<th>${k=='qty'?ql:l}</th>`).join('')}</tr>
 ${f.st[s].map((r,i)=>`<tr><td>${i+1}</td><td>${sz}</td>${FSR.map(([k,,t])=>`<td>${fdIn(r[k],`fdS().st.${s}[${i}].${k}=this.value`,t,ro)}</td>`).join('')}</tr>`).join('')}
 <tr><td colspan="6" style="text-align:right"><b>Total ${sz.replace('"',' Inch')}</b></td><td id="fs-${s}pcs"><b>${fdF(fdSum(f.st[s],'pcs'))}</b></td><td id="fs-${s}qty"><b>${fdF(fdSum(f.st[s],'qty'))}</b></td></tr></table></div></div>`;
 return `<h1>Log stock addition</h1><div class="card">${fdDate()}${fdBy(f.sx)}</div>${sec('s8','8"','QTY')}${sec('s5','5"','Stock')}
 ${ro?'':`<button class="btn" onclick="fdSave2()">Save</button>`}`};
function fdSave2(){const f=fdS();run(async()=>{await api('/api/found/stock',{date:f.date,rows:f.st});f.ld='';toast('Saved');draw()})}
