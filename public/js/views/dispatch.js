// Daily Dispatches: Entry (Industrial/Formwork/Commercial + BAL), Report, Master data. Server side: src/routes/dispatch.js
const DC=['Industrial','Formwork','Commercial'];
const dS=()=>S.dp=S.dp||{date:TD,cat:'Industrial',unit:'kg',id:0,cust:'',bundles:'',qty:'',gross:'',tare:'',item:'',pcs:'',doc:'',mo:TD.slice(0,7),m:{cust:[],items:[],ents:[],bal:[]}};
const dShell=(t,s)=>()=>`<h1>${t}</h1><p class="sub">${s}</p><div id="dex">Loading...</div>`;
V.dentry=dShell('Daily dispatches','Pick the category, then enter the dispatch.');
V.drep=dShell('Dispatch report','Month-wise dispatches by category, customer and BAL item.');
V.dmst=dShell('Master data','Customer abbreviations and BAL items used in the entry screen.');
async function dLoad(){const p=dS(),r=S.tab=='drep'?[p.mo+'-01',p.mo+'-31']:[p.date,p.date];
 try{p.m=await api(`/api/disp/data?from=${r[0]}&to=${r[1]}`);dPaint()}catch(e){toast(e.message)}}
function dPaint(){const el=$('#dex');if(el)el.innerHTML=S.tab=='dmst'?dMst():S.tab=='drep'?dRep():dEnt()+dList()}
function dSet(k,v){dS()[k]=v;if(k=='gross'||k=='tare')dNet()}
function dNet(){const p=dS(),e=$('#dnet');if(e)e.textContent=p.gross===''&&p.tare===''?'-':R2((+p.gross||0)-(+p.tare||0))}
function dCat(c){const p=dS();p.cat=c;p.unit='kg';p.id=0;dPaint()}
function dUnit(u){dS().unit=u;dPaint()}
function dDate(v){dS().date=v||TD;dLoad()}
function dMo(v){const p=dS();p.mo=v||p.mo;dLoad()}
function dClear(){Object.assign(dS(),{id:0,cust:'',bundles:'',qty:'',gross:'',tare:'',item:'',pcs:'',doc:''})}
const dEnt=()=>{const p=dS(),m=p.m,bal=p.cat=='BAL',nt=p.gross===''&&p.tare===''?'-':R2((+p.gross||0)-(+p.tare||0)),
 sel=(v,L,k,ph)=>`<select onchange="dSet('${k}',this.value)"><option value="">${ph}</option>${L.map(x=>`<option value="${lgEsc(x)}" ${x==v?'selected':''}>${lgEsc(x)}</option>`).join('')}</select>`,
 num=(k,l,st)=>`<div><label>${l}</label><input type="number" min="0" step="${st||'any'}" inputmode="decimal" value="${p[k]}" oninput="dSet('${k}',this.value)"></div>`,
 chips=[...DC,'BAL','Transfers'].map(c=>c=='Transfers'?`<button class="oe-ch" disabled style="opacity:.45;cursor:not-allowed" title="Coming soon">${c}</button>`:`<button class="oe-ch ${c==p.cat?'on':''}" onclick="dCat('${c}')">${c}</button>`).join(''),
 units=['kg','pcs'].map(x=>`<button class="oe-ch ${x==p.unit?'on':''}" onclick="dUnit('${x}')">${x}</button>`).join(''),
 btn=`<button class="btn w" onclick="dSave()">${p.id?'Update dispatch':'Save dispatch'}</button>${p.id?'<button class="btn s w" style="margin-top:8px" onclick="dClear();dPaint()">Cancel edit</button>':''}`;
 const head=`<div class="card"><div class="row"><div><label style="margin-top:0">Date</label><input type="date" value="${p.date}" max="${TD}" onchange="dDate(this.value)"></div></div><label>Category</label><div class="oe-chs">${chips}</div></div>`;
 const f1=`<div class="card" style="margin-top:12px"><div class="row"><div><label style="margin-top:0">Unit</label><div class="oe-chs">${units}</div></div><div><label style="margin-top:0">Customer</label>${sel(p.cust,m.cust,'cust','Select customer')}</div></div>
 <div class="row">${num('bundles','No of bundles','1')}${num('qty',p.unit=='kg'?'Total weight (kg)':'Total (pcs)')}</div>
 <h2 style="margin-top:18px">Weighbridge weight</h2><div class="row">${num('gross','Gross (kg)')}${num('tare','Tare (kg)')}<div><label>Net (kg)</label><b id="dnet" style="display:block;padding-top:9px">${nt}</b></div></div>${btn}</div>`;
 const f2=`<div class="card" style="margin-top:12px"><div class="row"><div><label style="margin-top:0">Item</label>${sel(p.item,m.items,'item','Select item')}</div>${num('pcs','No of pcs','1')}<div><label style="margin-top:0">Doc no</label><input value="${lgEsc(p.doc)}" maxlength="40" oninput="dSet('doc',this.value)"></div></div>${btn}</div>`;
 return head+(bal?f2:f1)};
const dList=()=>{const p=dS(),m=p.m,mine=r=>S.u.role=='admin'||r.who==S.u.id,ini=id=>{const x=usr(id);return x?x.ini:id},
 rows=[...m.ents.map(r=>({k:'e',r,cat:r.cat,nm:r.cust,b:r.bundles,q:r.qty+' '+r.unit,n:r.gross||r.tare?r.net+' kg':'-',doc:''})),...m.bal.map(r=>({k:'b',r,cat:'BAL',nm:r.item,b:'-',q:r.pcs+' pcs',n:'-',doc:r.doc||''}))];
 return `<h2>Dispatches on ${fd(p.date)}</h2><div class="tw ot"><table class="ot"><tr><th>Category</th><th>Customer / Item</th><th>Bundles</th><th>Quantity</th><th>Net (WB)</th><th>Doc no</th><th>By</th><th></th></tr>${rows.map(x=>`<tr><td>${x.cat}</td><td>${lgEsc(x.nm)}</td><td>${x.b}</td><td><b>${x.q}</b></td><td>${x.n}</td><td>${lgEsc(x.doc)}</td><td><small>${ini(x.r.who)}</small></td><td>${mine(x.r)?`<button class="btn s" onclick="dEdit('${x.k}',${x.r.id})">Edit</button> <button class="btn s" onclick="dDel('${x.k}',${x.r.id})">Delete</button>`:''}</td></tr>`).join('')||'<tr><td colspan="8">No dispatches yet</td></tr>'}</table></div>`};
function dEdit(k,id){const p=dS(),r=(k=='b'?p.m.bal:p.m.ents).find(x=>x.id==id);if(!r)return;p.id=id;
 if(k=='b'){p.cat='BAL';p.item=r.item;p.pcs=r.pcs;p.doc=r.doc||''}else{p.cat=r.cat;p.unit=r.unit;p.cust=r.cust;p.bundles=r.bundles;p.qty=r.qty;p.gross=r.gross||'';p.tare=r.tare||''}
 dPaint();$('#app').scrollTop=0}
function dDel(k,id){ask('Delete this dispatch?',()=>run(async()=>{await api('/api/disp/delete',{kind:k,id});await dLoad()}),'Delete')}
function dSave(){const p=dS();
 if(p.cat=='BAL'){if(!p.item)return toast('Select the item');if(!(+p.pcs>0))return toast('Enter the number of pcs');
  return run(async()=>{await api('/api/disp/bal',{id:p.id,date:p.date,item:p.item,pcs:+p.pcs,doc:p.doc});dClear();await dLoad();toast('Dispatch saved')})}
 if(!p.cust)return toast('Select the customer');if(!(+p.qty>0))return toast('Enter the total '+(p.unit=='kg'?'weight':'pcs'));if((+p.gross||0)<(+p.tare||0))return toast('Tare cannot be more than gross');
 run(async()=>{await api('/api/disp/entry',{id:p.id,date:p.date,cat:p.cat,unit:p.unit,cust:p.cust,bundles:+p.bundles||0,qty:+p.qty,gross:+p.gross||0,tare:+p.tare||0});dClear();await dLoad();toast('Dispatch saved')})}
const dRep=()=>{const p=dS(),m=p.m,qs=(rs,u)=>R2(rs.filter(r=>r.unit==u).reduce((a,r)=>a+r.qty,0)),
 qc=rs=>{const k=qs(rs,'kg'),c=qs(rs,'pcs');return(k||'')+(c?`<br><small>${c} pcs</small>`:'')},bp=bs=>bs.reduce((a,r)=>a+r.pcs,0)||'',
 cells=(es,bs)=>DC.map(c=>`<td>${qc(es.filter(r=>r.cat==c))}</td>`).join('')+`<td>${qc(es)}</td><td>${bp(bs)}</td>`,
 card=(t,s,h,b)=>`<div class="card rp-card"><div class="rp-hd"><b>${t}</b><p class="sub">${s}</p></div><div class="rp-sc"><table class="rp-t"><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${b}</tbody></table></div></div>`;
 const days=mdays(p.mo).map(d=>`<tr${d==TD?' class="rp-today"':d>TD?' class="rp-fut"':''}><td>${fd(d)}</td><td>${DN[dow(d)]}</td>${cells(m.ents.filter(r=>r.date==d),m.bal.filter(r=>r.date==d))}</tr>`).join('')+`<tr class="ft"><td colspan="2">Total</td>${cells(m.ents,m.bal)}</tr>`;
 const cs=[...new Set(m.ents.map(r=>r.cust))].map(c=>({c,es:m.ents.filter(r=>r.cust==c)})).sort((a,b)=>qs(b.es,'kg')-qs(a.es,'kg')),
 its=[...new Set(m.bal.map(r=>r.item))].map(i=>({i,t:m.bal.filter(r=>r.item==i).reduce((a,r)=>a+r.pcs,0)})).sort((a,b)=>b.t-a.t),
 cb=cs.map(x=>`<tr><td>${lgEsc(x.c)}</td><td>${R2(x.es.reduce((a,r)=>a+r.bundles,0))}</td><td>${qc(x.es)}</td></tr>`).join('')||'<tr><td colspan="3">No dispatches</td></tr>',
 ib=its.map(x=>`<tr><td>${lgEsc(x.i)}</td><td>${x.t}</td></tr>`).join('')||'<tr><td colspan="2">No BAL dispatches</td></tr>';
 return `<div class="card"><div class="rp-ctl"><div><label style="margin-top:0">Month</label><input type="month" value="${p.mo}" onchange="dMo(this.value)"></div></div></div>`
 +card('Dispatch report',mlab(p.mo)+' · kg (pcs shown below when entered in pcs)',['Date','Day',...DC,'Total','BAL (pcs)'],days)
 +card('Customer-wise',mlab(p.mo),['Customer','Bundles','Total'],cb)+card('BAL item-wise',mlab(p.mo),['Item','Pcs'],ib)};
const dMst=()=>{const m=dS().m,box=(t,k,L,ph)=>`<div class="card" style="margin-top:12px"><b>${t}</b><div class="row" style="margin-top:8px"><div><input id="mn_${k}" placeholder="${ph}" onkeydown="if(event.key=='Enter')dAddM('${k}')"></div><div><button class="btn s" onclick="dAddM('${k}')">Add</button></div></div><div style="margin-top:10px">${L.map(x=>`<span class="b" style="font-size:13px;padding:4px 6px 4px 12px">${lgEsc(x)} <button class="btn s" style="min-height:0;padding:0 8px;margin-left:4px" data-n="${lgEsc(x)}" onclick="dDelM('${k}',this.dataset.n)" aria-label="Remove">×</button></span>`).join('')||'<small>None yet</small>'}</div></div>`;
 return box('Customer abbreviations','cust',m.cust,'For example ABC')+box('BAL items','item',m.items,'Item name')};
function dAddM(k){const i=$('#mn_'+k);run(async()=>{await api('/api/disp/master/add',{kind:k,name:i.value});await dLoad();toast('Added')})}
function dDelM(k,n){ask('Remove '+n+'? Past entries keep the name.',()=>run(async()=>{await api('/api/disp/master/del',{kind:k,name:n});await dLoad()}),'Remove')}