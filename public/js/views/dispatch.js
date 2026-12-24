// Daily Dispatches: Entry (Industrial/Formwork/Commercial + BAL), Cumulative report, Category report, Master data. Server side: src/routes/dispatch.js
const DC=['Industrial','Formwork','Commercial'],DL=['Bhalwani','Supa'];
const dS=()=>S.dp=S.dp||{date:TD,lf:'',lt:'',loc:'',tf:'',tt:'',section:'',pack:'Bundles',pcs:'',cat:'Industrial',unit:'kg',id:0,cust:'',exec:'',bundles:'',qty:'',gross:'',tare:'',doc:'',lines:[],eids:[],pick:false,ld:'single',rc:'Industrial',mo:TD.slice(0,7),m:{cust:[],items:[],execs:[],ents:[],bal:[]}};
const dShell=(t,s)=>()=>`<h1>${t}</h1>${s?`<p class="sub">${s}</p>`:""}<div id="dex">Loading...</div>`;
V.ddash=dShell('Dashboard - Daily Dispatches','');
V.dentry=dShell('Daily dispatches','');
V.drep=dShell('Cumulative report','');
V.dcat=dShell('Category report','');
V.dmst=dShell('Master data','');
async function dLoad(){const p=dS();p.dd=p.dd||TD;const r=S.tab=='ddash'?[p.dd.slice(0,8)+'01',p.dd]:/^d(rep|cat)$/.test(S.tab)?[p.mo+'-01',p.mo+'-31']:[p.lf||p.date,p.lt||p.date];
 try{p.m=await api(`/api/disp/data?from=${r[0]}&to=${r[1]}`);dPaint()}catch(e){toast(e.message)}}
function dPaint(){const el=$('#dex');if(el)el.innerHTML=S.tab=='ddash'?dDash():S.tab=='dmst'?dMst():S.tab=='drep'?dRep():S.tab=='dcat'?dCatV():dEnt()+dList()}
function dSet(k,v){dS()[k]=v;if(k=='gross'||k=='tare')dNet()}
function dNet(){const p=dS(),e=$('#dnet');if(e)e.textContent=p.gross===''&&p.tare===''?'-':R2((+p.gross||0)-(+p.tare||0))}
function dCat(c){const p=dS();p.cat=c;p.unit='kg';p.id=0;p.eids=[];dPaint()}
function dFrom(v){const p=dS();p.tf=v;if(p.tt==v)p.tt=DL.find(x=>x!=v);dPaint()}
function dUnit(u){dS().unit=u;dPaint()}
// Customer picker: type to search, matching customers drop down under the box; tap one (or Enter = first match) to pick it.
let dCL=[],dCM=[];
const dCsel=L=>{dCL=L;const v=dS().cust;return `<div style="position:relative"><input id="dcq" placeholder="Search customer" autocomplete="off" value="${lgEsc(v)}" onfocus="this.select();dCq('')" oninput="dCq(this.value)" onkeydown="if(event.key=='Enter'&&dCM[0]){event.preventDefault();dCust(dCM[0].abbr)}" onblur="setTimeout(()=>{const b=$('#dcl');if(b)b.hidden=true},200)">`+
 `<div id="dcl" hidden style="position:absolute;left:0;right:0;top:100%;z-index:30;max-height:260px;overflow-y:auto;background:var(--card);border:1px solid var(--line);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.15);margin-top:4px"></div></div>`};
function dCq(v){v=v.trim().toLowerCase();const b=$('#dcl');if(!b)return;dCM=dCL.filter(x=>x.abbr.toLowerCase().includes(v)).sort((a,c)=>a.abbr.toLowerCase().startsWith(v)?(c.abbr.toLowerCase().startsWith(v)?0:-1):1);
 b.innerHTML=dCM.map(x=>`<button type="button" data-v="${lgEsc(x.abbr)}" onmousedown="event.preventDefault()" onclick="dCust(this.dataset.v)" style="display:flex;width:100%;justify-content:space-between;gap:8px;padding:12px;border:0;border-bottom:1px solid var(--line);background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer"><b>${lgEsc(x.abbr)}</b><small style="color:var(--mut)">${x.cat||''}</small></button>`).join('')||'<div style="padding:12px;color:var(--mut)">No customer found</div>';b.hidden=false}
function dCust(v){const p=dS(),c=p.m.cust.find(x=>x.abbr==v);p.cust=v;p.exec=(c&&c.exec)||'';if(p.cat!='Transfers'&&c&&c.cat&&hasP('disp',c.cat,'create')){if(p.cat!=c.cat){p.unit='kg';p.lines=[]}p.cat=c.cat}dPaint()}
// Outward / Transfer switch at the top of the entry screen.
function dMode(t){const p=dS(),oc=[...DC,'BAL'].filter(c=>hasP('disp',c,'create')),c=p.m.cust.find(x=>x.abbr==p.cust);Object.assign(p,{id:0,eids:[],unit:'kg'});p.cat=t=='trf'?'Transfers':c&&c.cat&&oc.includes(c.cat)?c.cat:oc[0];if(t=='trf'){p.cust=''}dPaint()}
function dDate(v){Object.assign(dS(),{date:v||TD,lf:'',lt:''});dLoad()}
// List date range under the entry form (empty = follow the entry date).
function dLr(k,v){const p=dS();if(!v)return;p[k]=v;p.lf=p.lf||p.date;p.lt=p.lt||p.date;if(p.lf>p.lt)k=='lf'?p.lt=v:p.lf=v;dLoad()}
function dMo(v){const p=dS();p.mo=v||p.mo;dLoad()}
function dMoStep(n){const p=dS(),[y,m]=p.mo.split('-').map(Number);p.mo=iso(new Date(y,m-1+n,1)).slice(0,7);dLoad()}
function dRc(v){dS().rc=v;dPaint()}
function dClear(){dftClear();Object.assign(dS(),{section:'',pack:'Bundles',pcs:'',id:0,exec:'',cust:'',bundles:'',qty:'',gross:'',tare:'',doc:'',lines:[],eids:[],pick:false})}
// BAL weight of a row: the weight entered, else pcs × the item's weight per pc from Master data.
const dBw=r=>+r.wt||R2((+r.pcs||0)*(+((dS().m.items.find(i=>i.name==r.item)||{}).wt)||0));
const dSum=(a,f)=>a.reduce((x,r)=>x+(+f(r)||0),0),dKg=a=>R2(dSum(a.filter(r=>r.unit=='kg'),r=>r.qty)),dPc=a=>R2(dSum(a.filter(r=>r.unit=='pcs'),r=>r.qty)),
 dDoc=b=>new Set(b.map(r=>r.doc?'d'+r.doc:'i'+r.id)).size,dK=x=>x?N3(x):C(''),dI=x=>x?C(String(R2(x)),R2(x)):C(''),
 dGrp=(a,f)=>{const o={};a.forEach(r=>(o[f(r)]=o[f(r)]||[]).push(r));return Object.entries(o)};
// ---- entry
const dLines=()=>{const p=dS();if(!p.lines.length)return '<p class="sub" style="margin-top:12px">Tick the items in the list above.</p>';
 return `<div class="tw ot" style="margin-top:12px"><table class="ot"><tr><th>Item</th><th>Pcs</th><th>Weight (kg)</th><th></th></tr>${p.lines.map((l,i)=>`<tr><td>${lgEsc(l.item)}</td><td><input type="number" min="0" step="1" inputmode="numeric" value="${l.pcs}" oninput="dLine(${i},'pcs',this.value)"></td><td><input id="dlw${i}" type="number" min="0" step="any" inputmode="decimal" value="${l.wt}" oninput="dLine(${i},'wt',this.value)"></td><td><button class="btn s" onclick="dLineDel(${i})">Remove</button></td></tr>`).join('')}<tr class="ft"><td>Total</td><td id="dtp">${dSum(p.lines,l=>l.pcs)}</td><td id="dtw">${R2(dSum(p.lines,l=>l.wt))}</td><td></td></tr></table></div>`};
const dEnt=()=>{const p=dS(),m=p.m,ok=[...DC,'BAL','Transfers'].filter(c=>hasP('disp',c,'create'));if(ok.length&&!ok.includes(p.cat))p.cat=ok[0];
 if(!ok.length)return `<div class="card"><label style="margin-top:0">Date</label><input type="date" value="${p.date}" max="${TD}" onchange="dDate(this.value)"></div>`;
 if(!p.loc)p.loc=(usr(S.u.id)||{}).loc||'Supa';// default location: where the person is based, else Supa
 const trf=p.cat=='Transfers';if(trf&&!p.tf){p.tf=(usr(S.u.id)||{}).loc||m.tloc||'Supa';p.tt=DL.find(x=>x!=p.tf)}const bal=p.cat=='BAL',nt=p.gross===''&&p.tare===''?'-':R2((+p.gross||0)-(+p.tare||0)),edit=p.id||p.eids.length,
 num=(k,l,st)=>`<div><label>${l}</label><input type="number" min="0" step="${st||'any'}" inputmode="decimal" value="${p[k]}" oninput="dSet('${k}',this.value)"></div>`,
 chips=ok.filter(c=>c!='Transfers').map(c=>`<button class="oe-ch ${c==p.cat?'on':''}" onclick="dCat('${c}')">${c}</button>`).join(''),
 units=['kg','pcs'].map(x=>`<button class="oe-ch ${x==p.unit?'on':''}" onclick="dUnit('${x}')">${x}</button>`).join(''),
 btn=`<button class="btn w" onclick="dSave()">${edit?'Update '+(trf?'transfer':'dispatch'):'Save '+(trf?'transfer':'dispatch')}</button>${edit?`<button class="btn s w" style="margin-top:8px" onclick="dClear();dPaint()">Cancel edit</button><button class="btn s w" style="margin-top:8px;color:var(--r)" onclick="dDel('${trf?'t':bal?'b':'e'}',${p.id||p.eids[0]})">Delete</button>`:''}`,
 ec=m.execs.find(x=>x.name==p.exec),
 wbx=`<h2 style="margin-top:18px">Weighbridge weight ${p.ld=='multi'?'<small style="color:var(--mut)">(optional: shared truck)</small>':'<small style="color:var(--r)">*</small>'}</h2><div class="row">${num('gross','Gross (kg)')}${num('tare','Tare (kg)')}<div><label>Net (kg)</label><b id="dnet" style="display:block;padding-top:9px">${nt}</b></div></div>`;
 const oc=ok.filter(c=>c!='Transfers'),cu=m.cust.find(x=>x.abbr==p.cust),show=p.cust||edit,
 modes=[oc.length?['out','Outward']:null,ok.includes('Transfers')?['trf','Transfer']:null].filter(Boolean).map(([k,l])=>`<button class="oe-ch ${(k=='trf')==trf?'on':''}" onclick="dMode('${k}')">${l}</button>`).join('');
 const head=`<div class="card"><div class="row"><div><label style="margin-top:0">Date</label><input type="date" value="${p.date}" max="${TD}" onchange="dDate(this.value)"></div>${trf?`<div><label style="margin-top:0">From</label><select onchange="dFrom(this.value)">${DL.map(x=>`<option ${x==p.tf?'selected':''}>${x}</option>`).join('')}</select></div><div><label style="margin-top:0">To</label><select onchange="dSet('tt',this.value)">${DL.map(x=>`<option ${x==p.tt?'selected':''}>${x}</option>`).join('')}</select></div>`:`<div><label style="margin-top:0">Location</label><select onchange="dSet('loc',this.value)"><option value="">Select location</option>${DL.map(x=>`<option ${x==p.loc?'selected':''}>${x}</option>`).join('')}</select></div>`}</div><div class="oe-chs" style="margin-top:12px">${modes}</div>${bal?'':`<div class="oe-chs" style="margin-top:8px">${[['single','Single customer'],['multi','Multiple customers (one truck)']].map(([k,l])=>`<button class="oe-ch ${k==p.ld?'on':''}" onclick="dSet('ld','${k}');dPaint()">${l}</button>`).join('')}</div>`}</div>`;
 const fb=`<div class="row"><div><label>Doc no</label><input value="${lgEsc(p.doc)}" maxlength="40" oninput="dSet('doc',this.value)"></div>
 <div><label>Items under this doc</label><button type="button" class="btn s" style="width:100%;text-align:left" onclick="dPick()">Select items (<span id="dcnt">${p.lines.length}</span>) ▾</button></div></div>
 <div id="dpk" class="card" style="margin-top:8px;padding:8px" ${p.pick?'':'hidden'}><input placeholder="Search items" oninput="dFilt(this.value)"><div style="max-height:240px;overflow-y:auto;margin-top:8px">${m.items.map(x=>`<label class="dk" style="display:flex;gap:10px;align-items:center;margin:0;padding:9px 4px;color:var(--ink);border-bottom:1px solid var(--line)"><input type="checkbox" data-n="${lgEsc(x.name)}" ${p.lines.some(l=>l.item==x.name)?'checked':''} onchange="dTick(this.dataset.n)"><span>${lgEsc(x.name)}</span>${x.wt?`<small style="margin-left:auto">${x.wt} kg/pc</small>`:''}</label>`).join('')||'<small>No items yet. Add them in Master data.</small>'}</div></div>
 <div id="dlines">${dLines()}</div>`;
 const f1=`<div class="card" style="margin-top:12px"><div class="row"><div><label style="margin-top:0">Customer</label>${dCsel(m.cust.filter(x=>!x.cat||oc.includes(x.cat)||x.abbr==p.cust))}</div>
 ${show?`<div><label style="margin-top:0">Category</label>${cu&&cu.cat&&oc.includes(cu.cat)?`<div style="padding-top:9px"><b>${cu.cat}</b></div>`:`<div class="oe-chs">${chips}</div>`}</div>
 <div><label style="margin-top:0">Marketing executive</label><select onchange="dSet('exec',this.value);dPaint()"><option value="">None</option>${m.execs.map(x=>`<option value="${lgEsc(x.name)}" ${x.name==p.exec?'selected':''}>${lgEsc(x.name)}</option>`).join('')}</select>${ec&&ec.phone?`<small>${lgEsc(ec.phone)}</small>`:''}</div>`:''}</div>
 ${!show?'':bal?fb:`<div class="row"><div><label>Unit</label><div class="oe-chs">${units}</div></div></div>
 <div class="row">${num('bundles','No of bundles','1')}${num('qty',p.unit=='kg'?'Total weight (kg)':'Total (pcs)')}</div>
 ${wbx}`}${show?btn:''}</div>`;
 const f3=`<div class="card" style="margin-top:12px"><div class="row"><div><label style="margin-top:0">Unit</label><div class="oe-chs">${units}</div></div>
 <div><label style="margin-top:0">Customer</label>${dCsel(m.cust)}</div></div>
 ${p.unit=='kg'?`<div class="row">${num('bundles','No of bundles','1')}${num('qty','Total weight (kg)')}</div>`:`<div class="row"><div><label>Section no</label><input list="dsecs" value="${lgEsc(p.section)}" maxlength="40" autocomplete="off" oninput="dSet('section',this.value)"><datalist id="dsecs">${(m.secs||[]).map(s=>`<option value="${lgEsc(s)}">`).join('')}</datalist></div>
 <div><label>Mode of packaging</label><div class="oe-chs">${['Bundles','Crate'].map(x=>`<button class="oe-ch ${x==p.pack?'on':''}" onclick="dSet('pack','${x}');dPaint()">${x}</button>`).join('')}</div></div></div>
 <div class="row">${num('pcs','No of pcs','1')}${num('qty','Weight (kg)')}</div>`}${wbx}${btn}</div>`;
 return head+(trf?f3:f1)};
function dPick(){const p=dS();p.pick=!p.pick;$('#dpk').hidden=!p.pick}
function dFilt(v){v=v.trim().toLowerCase();document.querySelectorAll('#dpk .dk').forEach(l=>l.style.display=l.textContent.toLowerCase().includes(v)?'flex':'none')}
function dTick(n){const p=dS(),i=p.lines.findIndex(l=>l.item==n);if(i>=0)p.lines.splice(i,1);else{const it=p.m.items.find(x=>x.name==n)||{};p.lines.push({item:n,pcs:'',wt:'',uw:+it.wt||0,auto:true})}
 const e=$('#dlines');if(e)e.innerHTML=dLines();const c=$('#dcnt');if(c)c.textContent=p.lines.length}
function dLineDel(i){dS().lines.splice(i,1);dPaint()}
function dTot(){const p=dS(),a=$('#dtp'),b=$('#dtw');if(a)a.textContent=dSum(p.lines,l=>l.pcs);if(b)b.textContent=R2(dSum(p.lines,l=>l.wt))}
function dLine(i,k,v){const l=dS().lines[i];l[k]=v;if(k=='wt')l.auto=false;if(k=='pcs'&&l.auto&&l.uw){l.wt=R2((+v||0)*l.uw)||'';const e=$('#dlw'+i);if(e)e.value=l.wt}dTot()}
// Edit/Delete: own entries until authorized; Edit permission = anyone's, also after authorization.
// List rows: s = plain values used to sort, filter and search; q = quantity text.
const dRows=()=>{const p=dS(),m=p.m,mine=r=>{const e=hasP('disp',r.cat||'BAL','edit');return e||(r.who==S.u.id&&r.st!='authorized')},ini=id=>{const x=usr(id);return x?x.ini:id},cm=Object.fromEntries(m.cust.map(x=>[x.abbr,x.exec||''])),
 S0=(r,o)=>({d:r.date,by:ini(r.who),st:r.st||'',it:'',ex:'',doc:'',b:0,n:0,...o}),
 R=[...m.ents.map(r=>({k:'e',r,ok:mine(r),res:r.cat,q:r.qty+' '+r.unit,s:S0(r,{lc:r.loc||'-',cat:r.cat,cu:r.cust,ex:r.exec||cm[r.cust]||'',b:+r.bundles||0,qv:+r.qty,n:r.gross||r.tare?+r.net:0})})),
 ...(m.trf||[]).map(r=>({k:'t',r,ok:mine(r),res:'Transfers',q:r.unit=='pcs'?r.pcs+' pcs'+(r.wt?' · '+r.wt+' kg':''):r.wt+' kg',s:S0(r,{lc:r.from_loc+' → '+r.to_loc,cat:'Transfers',cu:r.cust,it:r.unit=='pcs'?'Section '+(r.section||'-')+' · '+(r.pack||''):'',b:r.unit=='kg'?+r.bundles||0:0,qv:+r.wt||+r.pcs,n:r.gross||r.tare?+r.net:0})})),
 ...dGrp(m.bal,r=>r.doc?r.date+'|d|'+r.doc:'i|'+r.id).map(([,g])=>{const tp=dSum(g,x=>x.pcs),tw=R2(dSum(g,x=>x.wt)),r=g[0];return{k:'b',r,ok:g.every(mine),res:'BAL',ref:'b:'+g.map(x=>x.id).join(','),q:tp+' pcs'+(tw?' · '+tw+' kg':''),s:S0(r,{lc:r.loc||'-',cat:'BAL',cu:r.cust||'',it:g.map(x=>x.item+' × '+x.pcs+(x.wt?' ('+R2(x.wt)+' kg)':'')).join(', '),qv:tw||tp,doc:r.doc||''})}})];
 R.forEach(x=>x.tx=[x.s.cu,x.s.it,x.s.ex,x.s.doc,x.s.by,x.s.lc].join(' ').toLowerCase());return R};
const dStL=s=>s=='submitted'?'saved':s;
// Day list: compact table. Click a heading to sort (up, down, off); filters and search redraw only #dlst so the search box keeps focus.
const dList=()=>{const p=dS(),f=p.f=p.f||{q:'',cat:'',loc:'',st:''},lf=p.lf||p.date,lt=p.lt||p.date,mu=lf!=lt,di='style="width:auto;margin:0;min-height:0;padding:6px 8px"',R=dRows(),u=k=>[...new Set(R.map(x=>x.s[k]))].filter(Boolean).sort(),
 sel=(k,l,o)=>`<select ${di} aria-label="${l}" onchange="dLf('${k}',this.value)"><option value="">${l}</option>${o.map(x=>`<option value="${lgEsc(x)}" ${x==f[k]?'selected':''}>${lgEsc(k=='st'?T(dStL(x)):x)}</option>`).join('')}</select>`;
 return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:16px"><h2 style="margin:0">${mu?'Dispatches '+fd(lf)+' to '+fd(lt):'Dispatches on '+fd(lf)}</h2><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><input type="date" ${di} value="${lf}" max="${TD}" aria-label="From date" onchange="dLr('lf',this.value)"><span>to</span><input type="date" ${di} value="${lt}" max="${TD}" aria-label="To date" onchange="dLr('lt',this.value)">${R.length?'<button class="btn s" onclick="dDayXl()">Excel (print ready)</button>':''}</div></div>
 <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0"><input type="search" ${di.replace('width:auto','flex:1;min-width:180px')} placeholder="Search customer, item, doc, executive" aria-label="Search" value="${lgEsc(f.q)}" oninput="dLf('q',this.value)">${sel('cat','All categories',u('cat'))}${sel('loc','All locations',u('lc'))}${sel('st','All status',u('st'))}</div><div id="dlst">${dTbl(R)}</div>`};
const dTbl=R=>{const p=dS(),f=p.f,o=p.so,mu=(p.lf||p.date)!=(p.lt||p.date),q=f.q.trim().toLowerCase(),n=R.length;
 R=R.filter(x=>(!f.cat||x.s.cat==f.cat)&&(!f.loc||x.s.lc==f.loc)&&(!f.st||x.s.st==f.st)&&(!q||x.tx.includes(q)));
 if(o)R.sort((a,b)=>{const x=o.k=='q'?a.s.qv:a.s[o.k],y=o.k=='q'?b.s.qv:b.s[o.k];return(typeof x=='number'?x-y:String(x).localeCompare(String(y)))*o.d});else if(mu)R.sort((a,b)=>b.r.date.localeCompare(a.r.date));
 const H=[mu&&['d','Date'],['lc','Location'],['cat','Category'],['cu','Customer'],['it','Items / details'],['ex','Executive'],['b','Bundles'],['q','Quantity'],['n','Net WB'],['doc','Doc no'],['by','By'],['st','Status']].filter(Boolean),
 td=(x,k)=>{const s=x.s;return k=='d'?fd(s.d):k=='cu'?`<b>${lgEsc(s.cu)||'-'}</b>`:k=='it'?`<small>${lgEsc(s.it)||'-'}</small>`:k=='q'?`<b>${x.q}</b>`:k=='b'?s.b||'-':k=='n'?(s.n?s.n+' kg':'-'):k=='st'?apBadge('disp',x.r)+apBtns('disp',x.res,x.ref||x.k+':'+x.r.id,{...x.r,owner:x.r.who}):lgEsc(s[k])||'-'};
 return `<small style="color:var(--mut)">${R.length==n?n+' entries':R.length+' of '+n+' entries'}</small><div class="tw dt"><table><thead><tr>${H.map(([k,l])=>`<th class="srt" onclick="dSo('${k}')">${l}${o&&o.k==k?(o.d>0?' ▲':' ▼'):''}</th>`).join('')}<th></th></tr></thead><tbody>${R.map(x=>`<tr>${H.map(([k])=>`<td${k=='it'?' class="wr"':''}>${td(x,k)}</td>`).join('')}<td>${x.ok?`<button class="btn s" onclick="dEdit('${x.k}',${x.r.id})">Edit</button>`:''}</td></tr>`).join('')||`<tr><td colspan="${H.length+1}">${n?'No entries match the filters':'No dispatches yet'}</td></tr>`}</tbody></table></div>`};
function dLf(k,v){dS().f[k]=v;const e=$('#dlst');if(e)e.innerHTML=dTbl(dRows())}
function dSo(k){const p=dS(),o=p.so;p.so=o&&o.k==k?(o.d>0?{k,d:-1}:null):{k,d:1};dLf('q',p.f.q)}
// Day's dispatches to Excel, set up to print: A4 landscape, fit to one page wide, header row repeated, borders. Totals leave out transfers.
async function dDayXl(){const p=dS(),m=p.m,X=await xlLib();if(!X)return toast('Excel library did not load. Try again.');const ini=id=>(usr(id)||{}).ini||id,cm=Object.fromEntries(m.cust.map(x=>[x.abbr,x.exec||'']));
 const lf=p.lf||p.date,lt=p.lt||p.date,R=[...m.ents.map(r=>[r.date,r.loc||'',r.cat,r.cust,'',r.exec||cm[r.cust]||'',r.bundles||null,r.unit=='kg'?r.qty:null,r.unit=='pcs'?r.qty:null,r.gross||r.tare?r.net:null,'',ini(r.who),r.st||'']),
  ...dGrp(m.bal,r=>r.doc?r.date+'|d|'+r.doc:'i|'+r.id).map(([,g])=>[g[0].date,g[0].loc||'','BAL',g[0].cust||'',g.map(x=>x.item+' × '+x.pcs).join(', '),'',null,R2(dSum(g,dBw))||null,dSum(g,x=>x.pcs),null,g[0].doc||'',ini(g[0].who),g[0].st||'']),
  ...(m.trf||[]).map(r=>[r.date,r.from_loc+' → '+r.to_loc,'Transfer',r.cust,r.unit=='pcs'?'Section '+(r.section||'-')+' · '+(r.pack||''):'','',r.unit=='kg'?r.bundles||null:null,r.wt||null,r.unit=='pcs'?r.pcs:null,r.gross||r.tare?r.net:null,'',ini(r.who),r.st||''])].sort((a,b)=>a[0].localeCompare(b[0])).map(r=>[fd(r[0]),...r.slice(1)]);
 const H=['Sr','Date','Location','Category','Customer','Items / details','Executive','Bundles','Qty (kg)','Qty (pcs)','Net WB (kg)','Doc no','By','Status'],O=R.filter(r=>r[2]!='Transfer'),tot=i=>R2(dSum(O,r=>r[i]))||null;
 const wb=new X.Workbook(),ws=wb.addWorksheet('Dispatches',{pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:'4:4',margins:{left:.3,right:.3,top:.4,bottom:.4,header:.2,footer:.2}},headerFooter:{oddFooter:'Page &P of &N'}});
 ws.addRow(['Dispatches · '+(lf==lt?fd(lf)+' '+lf.slice(0,4)+' ('+DN[dow(lf)]+')':fd(lf)+' '+lf.slice(0,4)+' to '+fd(lt)+' '+lt.slice(0,4))]).font={bold:true,size:14,name:'Arial'};ws.addRow(['Total excludes transfers · printed '+new Date().toLocaleString('en-IN')]).font={name:'Arial',size:9,italic:true};ws.addRow([]);
 const bd={top:{style:'thin'},left:{style:'thin'},bottom:{style:'thin'},right:{style:'thin'}},row=(v,b)=>{const w=ws.addRow(v);w.eachCell({includeEmpty:true},c=>{c.border=bd;c.font={name:'Arial',size:10,bold:b};c.alignment={vertical:'top',wrapText:true}});return w};
 row(H,true).eachCell(c=>c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFEDE7D8'}});R.forEach((r,i)=>row([i+1,...r]));row(['','','Total','','','','',tot(6),tot(7),tot(8),tot(9),'','',''],true);
 [5,9,12,10,12,30,14,9,11,9,11,10,6,10].forEach((w,i)=>ws.getColumn(i+1).width=w)
 dl('Data-Center-dispatches-'+lf+(lf==lt?'':'-to-'+lt)+'.xlsx',await wb.xlsx.writeBuffer())}
function dEdit(k,id){const p=dS(),r=(k=='b'?p.m.bal:k=='t'?p.m.trf:p.m.ents).find(x=>x.id==id);if(!r)return;p.date=r.date;
 if(k=='t')Object.assign(p,{id,eids:[],cat:'Transfers',tf:r.from_loc,tt:r.to_loc,unit:r.unit,cust:r.cust,bundles:r.bundles||'',section:r.section||'',pack:r.pack||'Bundles',pcs:r.pcs||'',qty:r.wt||'',gross:r.gross||'',tare:r.tare||'',ld:r.gross||r.tare?'single':'multi'});
 else if(k=='b'){const g=r.doc?p.m.bal.filter(x=>x.date==r.date&&x.doc==r.doc):[r];p.id=0;p.loc=r.loc||'';p.cat='BAL';p.cust=r.cust||'';p.doc=r.doc||'';p.eids=g.map(x=>x.id);p.pick=false;
  p.lines=g.map(x=>{const it=p.m.items.find(i=>i.name==x.item)||{};return{item:x.item,pcs:x.pcs,wt:x.wt||'',uw:+it.wt||0,auto:false}})}
 else{const c=p.m.cust.find(x=>x.abbr==r.cust);p.id=id;p.eids=[];p.loc=r.loc||'';p.cat=r.cat;p.unit=r.unit;p.cust=r.cust;p.exec=r.exec||(c&&c.exec)||'';p.bundles=r.bundles;p.qty=r.qty;p.gross=r.gross||'';p.tare=r.tare||'';p.ld=r.gross||r.tare?'single':'multi'}
 dPaint();$('#app').scrollTop=0}
function dDel(k,id){const p=dS(),r=(k=='b'?p.m.bal:k=='t'?p.m.trf:p.m.ents).find(x=>x.id==id),ids=k=='b'&&r&&r.doc?p.m.bal.filter(x=>x.date==r.date&&x.doc==r.doc).map(x=>x.id):[id];
 ask(ids.length>1?'Delete this doc and its '+ids.length+' items?':'Delete this dispatch?',()=>run(async()=>{await api('/api/disp/delete',{kind:k,id,ids});dClear();await dLoad()}),'Delete')}
// Double-save guard: one save at a time; a server 'Already saved' asks before saving the same dispatch again.
function dPost(u,b){if(S.dsb)return;S.dsb=1;run(async()=>{try{await api(u,b);dClear();await dLoad();toast('Dispatch saved')}catch(e){if(!/^Already saved/.test(e.message))throw e;ask(e.message+' Save it again anyway?',()=>dPost(u,{...b,force:1}),'Save again')}finally{S.dsb=0}})}
function dSave(){const p=dS(),w=p.ld=='multi'||(+p.gross>0&&+p.tare>0)?(+p.gross||0)<(+p.tare||0)?'Tare cannot be more than gross':'':'Enter the weighbridge gross and tare (or choose Multiple customers)';
 if(p.cat=='Transfers'){if(!p.tf||!p.tt||p.tf==p.tt)return toast('Choose different From and To locations');if(!p.cust)return toast('Select the customer');
  if(p.unit=='pcs'){if(!String(p.section).trim())return toast('Enter the section no');if(!(+p.pcs>0))return toast('Enter the number of pcs')}else if(!(+p.qty>0))return toast('Enter the total weight');if(w)return toast(w);
  return dPost('/api/disp/transfer',{id:p.id,date:p.date,from:p.tf,to:p.tt,unit:p.unit,cust:p.cust,bundles:+p.bundles||0,section:p.section,pack:p.pack,pcs:+p.pcs||0,qty:+p.qty||0,gross:+p.gross||0,tare:+p.tare||0,multi:p.ld=='multi'})}
 if(!p.loc)return toast('Select the location');
 if(!p.cust)return toast('Select the customer');
 if(p.cat=='BAL'){if(!p.lines.length)return toast('Select at least one item');if(p.lines.length>1&&!p.doc.trim())return toast('Enter the doc no when a doc has several items');if(p.lines.some(l=>!(+l.pcs>0)))return toast('Enter the number of pcs for every item');
  return dPost('/api/disp/bal',{ids:p.eids,date:p.date,loc:p.loc,cust:p.cust,doc:p.doc,lines:p.lines.map(l=>({item:l.item,pcs:+l.pcs,wt:+l.wt||0}))})}
 if(!p.cust)return toast('Select the customer');if(!(+p.qty>0))return toast('Enter the total '+(p.unit=='kg'?'weight':'pcs'));if(w)return toast(w);
 dPost('/api/disp/entry',{id:p.id,date:p.date,loc:p.loc,cat:p.cat,unit:p.unit,cust:p.cust,exec:p.exec,bundles:+p.bundles||0,qty:+p.qty,gross:+p.gross||0,tare:+p.tare||0,multi:p.ld=='multi'})}
// ---- reports. dModel() feeds the screen, Excel and print (curModel in reports/models.js). Zero cells stay blank.
// Reports count only entries that count under the Dispatch approval rule (never rejected ones).
const dCm=()=>{const m=dS().m;return{...m,ents:m.ents.filter(r=>cnt('disp',r.st)),bal:m.bal.filter(r=>cnt('disp',r.st)),trf:(m.trf||[]).filter(r=>cnt('disp',r.st))}};
function dModel(){const p=dS(),m=dCm(),cat=S.tab=='dcat',bal=cat&&p.rc=='BAL',pe=cat?m.ents.filter(r=>r.cat==p.rc):m.ents;let head,fm,calc,title,sub;
 if(!cat){head=['Date','Day','Industrial (t)','Formwork (t)','Commercial (t)','BAL (t)','Total (t)','Transfers (t)'];fm=[dKt,dKt,dKt,dKt,dKt,dKt];
  calc=(e,b,t)=>{const [i,f,c]=DC.map(x=>dKg(e.filter(r=>r.cat==x))),w=R2(dSum(b,dBw));return[i,f,c,w,R2(i+f+c+w),R2(dSum(t,r=>r.wt))]};// transfers shown after Total, not added to it
  title='Dispatch report: cumulative';sub=mlab(p.mo)+' · weights in t · BAL weight = pcs × item weight'}
 else if(bal){head=['Date','Day','Docs','Item lines','Pcs','Weight (t)'];fm=[dI,dI,dI,dKt];calc=(e,b)=>[dDoc(b),b.length,dSum(b,r=>r.pcs),R2(dSum(b,dBw))];title='Dispatch report: BAL';sub=mlab(p.mo)+' · pcs and weight by day'}
 else{head=['Date','Day','Dispatches','Customers','Bundles','Qty (t)','Qty (pcs)','Gross (t)','Tare (t)','Net WB (t)'];fm=[dI,dI,dI,dKt,dK,dKt,dKt,dKt];
  calc=e=>[e.length,new Set(e.map(r=>r.cust)).size,R2(dSum(e,r=>r.bundles)),dKg(e),dPc(e),R2(dSum(e,r=>r.gross)),R2(dSum(e,r=>r.tare)),R2(dSum(e,r=>r.net))];title='Dispatch report: '+p.rc;sub=mlab(p.mo)+' · weights in t'}
 const cells=(e,b,t)=>calc(e,b,t).map((x,i)=>fm[i](x));
 return{title,sub,head,rows:mdays(p.mo).map(d=>[C(fd(d)),C(DN[dow(d)]),...cells(pe.filter(r=>r.date==d),m.bal.filter(r=>r.date==d),m.trf.filter(r=>r.date==d))]),foot:[[{...C('Total'),s:2},...cells(pe,m.bal,m.trf)]]}}
const dTb=(t,s,h,rows)=>`<div class="card rp-card"><div class="rp-hd"><b>${t}</b><p class="sub">${s}</p></div><div class="rp-sc"><table class="rp-t"><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${h.length}">No data</td></tr>`}</tbody></table></div></div>`;
const dTr=(...c)=>`<tr>${c.map(x=>`<td>${x}</td>`).join('')}</tr>`,dV=x=>x?R2(x):'',dVt=x=>x?(x/1000).toFixed(2):'',dKt=x=>x?C((x/1000).toFixed(2),+(x/1000).toFixed(2)):C('');
const dCtl=cat=>{const p=dS();return `<div class="card"><div class="rp-ctl"><div><label style="margin-top:0">Month</label><div class="rp-mo"><button class="btn s" onclick="dMoStep(-1)" aria-label="Previous month">‹</button><input type="month" value="${p.mo}" onchange="dMo(this.value)"><button class="btn s" onclick="dMoStep(1)" aria-label="Next month">›</button></div></div>${cat?`<div><label style="margin-top:0">Category</label><select onchange="dRc(this.value)">${[...DC,'BAL'].filter(c=>hasP('disp',c,'report')).map(c=>`<option ${c==p.rc?'selected':''}>${c}</option>`).join('')}</select></div>`:''}</div><div class="rp-act"><button class="btn s" onclick="xl()">Excel</button><button class="btn s" onclick="prt()">Printable report (PDF)</button></div></div>`};
const dNc=()=>{const m=dS().m,x=[...m.ents,...m.bal].filter(r=>!cnt('disp',r.st)),pe=x.filter(r=>r.st=='pending').length;return x.length?`<p class="sub" style="margin:4px 0 8px;color:var(--r)">${T('Not counted')}: ${pe} ${T('pending')}, ${x.length-pe} ${T('rejected')}</p>`:''};
const dMain=()=>{let M=dModel();if(S.tab!='dcat'&&matchMedia('(max-width:640px)').matches)M={...M,head:['Date','Day','Ind.','Form.','Comm.','BAL','Total','Trf.'],rows:M.rows.map(r=>r.map((c,i)=>i>1&&c.n!=null?C(String(R2(c.n)),c.n):c)),foot:M.foot.map(r=>r.map((c,i)=>i&&c.n!=null?C(String(R2(c.n)),c.n):c))};return `<div class="card rp-card"><div class="rp-hd"><b>${M.title}</b><p class="sub">${M.sub}</p>${dNc()}</div><div class="rp-sc${S.tab=='dcat'?'':' rp-fit'}">${rpTbl(M)}</div></div>`};
const dXo=()=>{const m=dS().m,cm=Object.fromEntries(m.cust.map(x=>[x.abbr,x.exec||'']));return{xo:r=>r.exec||cm[r.cust]||'Unassigned',xc:n=>lgEsc((m.execs.find(x=>x.name==n)||{}).phone||'')}};
const dItemTb=(b,t,pc)=>dTb(t,mlab(dS().mo),pc?['Item','Pcs']:['Item','Docs','Pcs','Weight (t)'],dGrp(b,r=>r.item).sort((a,c)=>dSum(c[1],r=>r.pcs)-dSum(a[1],r=>r.pcs)).map(([i,g])=>pc?dTr(lgEsc(i),dSum(g,r=>r.pcs)):dTr(lgEsc(i),dDoc(g),dSum(g,r=>r.pcs),dVt(dSum(g,dBw)))).join(''));
const dRep=()=>{const m=dCm(),{xo,xc}=dXo();
 const ex=dGrp(m.ents,xo).sort((a,b)=>dKg(b[1])-dKg(a[1])).map(([x,es])=>dTr(lgEsc(x),xc(x),...DC.map(c=>dVt(dKg(es.filter(r=>r.cat==c)))),dVt(dKg(es)),dV(dPc(es)),es.length)).join(''),
 cu=dGrp(m.ents,r=>r.cust).sort((a,b)=>dKg(b[1])-dKg(a[1])).map(([c,es])=>dTr(lgEsc(c),lgEsc(xo(es[0])),dV(dSum(es,r=>r.bundles)),dVt(dKg(es)),dV(dPc(es)))).join('');
 const lo=dGrp([...m.ents.map(r=>({...r,k:'e'})),...m.bal.map(r=>({...r,k:'b'}))],r=>r.loc||'Not set').sort((a,b)=>DL.indexOf(a[0])-DL.indexOf(b[0])).map(([l,g])=>{const es=g.filter(r=>r.k=='e'),w=dSum(g.filter(r=>r.k=='b'),dBw);return dTr(l,...DC.map(c=>dVt(dKg(es.filter(r=>r.cat==c)))),dVt(w),dVt(dKg(es)+w))}).join('');
 return dCtl(0)+dMain()+dTb('Location-wise',mlab(dS().mo),['Location',...DC.map(c=>c+' (t)'),'BAL (t)','Total (t)'],lo)+dTb('Executive-wise',mlab(dS().mo),['Executive','Contact',...DC.map(c=>c+' (t)'),'Total (t)','Pcs-based','Dispatches'],ex)+dTb('Customer-wise',mlab(dS().mo),['Customer','Executive','Bundles','Qty (t)','Qty (pcs)'],cu)+dItemTb(m.bal,'BAL item-wise')};
const dCatV=()=>{const p=dS(),okc=[...DC,'BAL'].filter(c=>hasP('disp',c,'report'));if(okc.length&&!okc.includes(p.rc))p.rc=okc[0];const m=dCm(),{xo,xc}=dXo();
 if(p.rc=='BAL'){const dg=dGrp(m.bal,r=>r.doc?r.date+'|d|'+r.doc:r.date+'|i|'+r.id).map(([,g])=>g).sort((a,b)=>b[0].date.localeCompare(a[0].date));
  return dCtl(1)+dMain()+dItemTb(m.bal,'Item-wise')+dTb('Doc-wise',mlab(p.mo),['Date','Doc no','Items','Pcs','Weight (t)'],dg.map(g=>dTr(fd(g[0].date),lgEsc(g[0].doc||'-'),g.map(x=>lgEsc(x.item)+' × '+x.pcs).join('<br>'),dSum(g,r=>r.pcs),dVt(dSum(g,dBw)))).join(''))}
 const es=m.ents.filter(r=>r.cat==p.rc),
 cu=dGrp(es,r=>r.cust).sort((a,b)=>dKg(b[1])-dKg(a[1])).map(([c,g])=>dTr(lgEsc(c),lgEsc(xo(g[0])),g.length,dV(dSum(g,r=>r.bundles)),dVt(dKg(g)),dV(dPc(g)),dVt(dSum(g,r=>r.net)))).join(''),
 ex=dGrp(es,xo).sort((a,b)=>dKg(b[1])-dKg(a[1])).map(([x,g])=>dTr(lgEsc(x),xc(x),new Set(g.map(r=>r.cust)).size,g.length,dV(dSum(g,r=>r.bundles)),dVt(dKg(g)),dV(dPc(g)))).join('');
 return dCtl(1)+dMain()+dTb('Customer-wise',p.rc+' · '+mlab(p.mo),['Customer','Executive','Dispatches','Bundles','Qty (t)','Qty (pcs)','Net WB (t)'],cu)+dTb('Executive-wise',p.rc+' · '+mlab(p.mo),['Executive','Contact','Customers','Dispatches','Bundles','Qty (t)','Qty (pcs)'],ex)};
// ---- dashboard: chosen date + month to date, counted entries only, categories the user may report on.
const dFk=x=>(x/1000).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})+' t',dLn=(l,v)=>`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:36px;border-top:1px solid var(--line)"><small>${l}</small><b>${v}</b></div>`;
function dDd(v){dS().dd=v||TD;dLoad()}
const dDash=()=>{const p=dS(),d=p.dd,m=dCm(),cs=[...DC,'BAL'].filter(c=>hasP('disp',c,'report')),E=m.ents.filter(r=>cs.includes(r.cat)),B=cs.includes('BAL')?m.bal:[],on=a=>a.filter(r=>r.date==d),
 wt=(e,b)=>dKg(e)+dSum(b,dBw),de=on(E),db=on(B);
 const card=c=>{const bal=c=='BAL',e=bal?[]:E.filter(r=>r.cat==c),b=bal?B:[],x=on(e),y=on(b),pc=dPc(x),
  top=dGrp(bal?b:e,r=>bal?r.item:r.cust).map(([k,g])=>[k,bal?dSum(g,dBw):dKg(g)]).filter(t=>t[1]>0).sort((a,z)=>z[1]-a[1]).slice(0,3);
  return `<div class="card"><small>${c}</small><div class="big">${dFk(wt(x,y))}</div><small>${bal?dDoc(y)+' docs · '+dSum(y,r=>r.pcs)+' pcs':x.length+' dispatches'+(pc?' · '+pc+' pcs':'')}</small>
  <div style="margin-top:10px"><small>Month to date</small><div class="big" style="font-size:22px">${dFk(wt(e,b))}</div></div>
  <div style="margin-top:10px"><small>${bal?'Top items':'Top customers'} this month</small>${top.map(([k,v])=>dLn(lgEsc(k),dFk(v))).join('')||dLn('-','-')}</div></div>`};
 const ls=[...DL,...(E.concat(B).some(r=>!r.loc)?['Not set']:[])],lc=l=>{const f=a=>a.filter(r=>(r.loc||'Not set')==l);return `<div class="card"><small>${l}</small><div class="big">${dFk(wt(on(f(E)),on(f(B))))}</div><small>Month to date ${dFk(wt(f(E),f(B)))}</small></div>`};
 return `<div class="row" style="max-width:220px"><div><label style="margin-top:0">Date</label><input type="date" value="${d}" max="${TD}" onchange="dDd(this.value)"></div></div>${dNc()}
 <div class="grid"><div class="card"><small>Total dispatched</small><div class="big">${dFk(wt(de,db))}</div><small>${fd(d)}</small></div><div class="card"><small>Month to date</small><div class="big">${dFk(wt(E,B))}</div><small>${mlab(d.slice(0,7))}</small></div><div class="card"><small>Dispatches</small><div class="big">${de.length+dDoc(db)}</div><small>on this date</small></div></div>
 <h2>Categories</h2><div class="grid">${cs.map(card).join('')}</div><h2>Locations</h2><div class="grid">${ls.map(lc).join('')}</div>`};
// ---- master data
const dMst=()=>{const m=dS().m,co=v=>'<option value="">Any category</option>'+[...DC,'BAL'].map(c=>`<option ${c==v?'selected':''}>${c}</option>`).join(''),eo=v=>'<option value="">None</option>'+m.execs.map(x=>`<option value="${lgEsc(x.name)}" ${x.name==v?'selected':''}>${lgEsc(x.name)}</option>`).join(''),
 del=(k,n)=>`<button class="btn s" data-n="${lgEsc(n)}" onclick="dDelM('${k}',this.dataset.n)">Remove</button>`;
 return `<div class="card" style="margin-top:12px"><b>Marketing executives</b><div class="row" style="margin-top:8px"><div><label style="margin-top:0">Name</label><input id="mx_n" maxlength="60" onkeydown="if(event.key=='Enter')dAddX()"></div><div><label style="margin-top:0">Contact no</label><input id="mx_p" inputmode="tel" maxlength="30" onkeydown="if(event.key=='Enter')dAddX()"></div><div style="align-self:end"><button class="btn s" onclick="dAddX()">Add / update</button></div></div>
 <div class="tw ot" style="margin-top:10px"><table class="ot"><tr><th>Name</th><th>Contact</th><th></th></tr>${m.execs.map(x=>`<tr><td>${lgEsc(x.name)}</td><td>${lgEsc(x.phone||'-')}</td><td><button class="btn s" data-n="${lgEsc(x.name)}" data-p="${lgEsc(x.phone||'')}" onclick="dEditX(this)">Edit</button> ${del('exec',x.name)}</td></tr>`).join('')||'<tr><td colspan="3">None yet</td></tr>'}</table></div></div>
 <div class="card" style="margin-top:12px"><b>Customer abbreviations</b><div class="row" style="margin-top:8px"><div><label style="margin-top:0">Abbreviation</label><input id="mn_cust" placeholder="For example ABC" onkeydown="if(event.key=='Enter')dAddM('cust')"></div><div><label style="margin-top:0">Category</label><select id="mc_c">${co('')}</select></div><div><label style="margin-top:0">Marketing executive</label><select id="mc_e">${eo('')}</select></div><div style="align-self:end"><button class="btn s" onclick="dAddM('cust')">Add</button></div></div>
 <div class="tw ot cmp" style="margin-top:10px"><table class="ot"><tr><th>Customer</th><th>Category</th><th>Marketing executive</th><th></th></tr>${m.cust.map(x=>dS().ce==x.abbr?`<tr><td>${lgEsc(x.abbr)}</td><td><select id="ce_c">${co(x.cat)}</select></td><td><select id="ce_e">${eo(x.exec)}</select></td><td><button class="btn s" data-n="${lgEsc(x.abbr)}" onclick="dSaveC(this.dataset.n)">Save</button> <button class="btn s" onclick="dS().ce='';dPaint()">Cancel</button> ${del('cust',x.abbr)}</td></tr>`
  :`<tr><td>${lgEsc(x.abbr)}</td><td>${x.cat||'Any category'}</td><td>${lgEsc(x.exec||'-')}</td><td><button class="btn s" data-n="${lgEsc(x.abbr)}" onclick="dS().ce=this.dataset.n;dPaint()">Edit</button></td></tr>`).join('')||'<tr><td colspan="4">None yet</td></tr>'}</table></div></div>
 <div class="card" style="margin-top:12px"><b>BAL items</b><div class="row" style="margin-top:8px"><div><label style="margin-top:0">Item name</label><input id="mn_item" placeholder="Item name" onkeydown="if(event.key=='Enter')dAddM('item')"></div><div><label style="margin-top:0">Weight per pc (kg, optional)</label><input id="mi_w" type="number" min="0" step="any" inputmode="decimal"></div><div style="align-self:end"><button class="btn s" onclick="dAddM('item')">Add</button></div></div>
 <div class="tw ot" style="margin-top:10px"><table class="ot"><tr><th>Item</th><th>Weight per pc (kg)</th><th></th></tr>${m.items.map(x=>`<tr><td>${lgEsc(x.name)}</td><td><input type="number" min="0" step="any" inputmode="decimal" value="${x.wt||''}" data-n="${lgEsc(x.name)}" onchange="dSetI(this.dataset.n,this.value)"></td><td>${del('item',x.name)}</td></tr>`).join('')||'<tr><td colspan="3">None yet</td></tr>'}</table></div></div>`};
function dAddX(){run(async()=>{await api('/api/disp/master/add',{kind:'exec',name:$('#mx_n').value,phone:$('#mx_p').value});await dLoad();toast('Saved')})}
function dEditX(b){$('#mx_n').value=b.dataset.n;$('#mx_p').value=b.dataset.p;$('#mx_p').focus()}
function dAddM(k){const b={kind:k,name:$('#mn_'+k).value};if(k=='cust'){b.exec=$('#mc_e').value;b.cat=$('#mc_c').value}if(k=='item')b.wt=$('#mi_w').value;run(async()=>{await api('/api/disp/master/add',b);await dLoad();toast('Added')})}
// Customer row edit: Save writes category and executive together, then leaves edit mode.
function dSaveC(n){const c=$('#ce_c').value,e=$('#ce_e').value;run(async()=>{await api('/api/disp/master/set',{kind:'cust',name:n,cat:c});await api('/api/disp/master/set',{kind:'cust',name:n,exec:e});dS().ce='';await dLoad();toast('Saved')})}
function dSetI(n,v){run(async()=>{await api('/api/disp/master/set',{kind:'item',name:n,wt:v});await dLoad()})}
function dDelM(k,n){ask('Remove '+n+'? Past entries keep the name.',()=>run(async()=>{await api('/api/disp/master/del',{kind:k,name:n});await dLoad()}),'Remove')}// Reminder pop-up: days this user has not entered dispatches. Shown on opening the app and on returning to it, until each day is entered or marked "No dispatch".
async function dPend(){if(!S.u||S.u.role=='operator'||$('#modal').style.display=='flex')return;let j;try{j=await api('/api/disp/pending')}catch(_){return}if(!j.dates.length)return;
 const f=d=>new Date(d+'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});
 show(`<b>${T('Dispatch entry pending')}</b><p class="sub" style="margin-top:6px">${T('Enter the dispatches for these days. If there was no dispatch on a day, mark it.')}</p>${j.dates.map(d=>`<div class="card" style="display:flex;align-items:center;gap:8px;justify-content:space-between;text-align:left"><b style="white-space:nowrap">${f(d)}</b><span style="display:flex;gap:6px;white-space:nowrap"><button class="btn s" onclick="dNil('${d}')">${T('No dispatch')}</button><button class="btn" onclick="dGoPend('${d}')">${T('Enter now')}</button></span></div>`).join('')}`)}
function dGoPend(d){$('#modal').style.display='none';const p=dS();Object.assign(p,{date:d,lf:'',lt:''});go('dentry')}
function dNil(d){run(async()=>{await api('/api/disp/nil',{date:d});$('#modal').style.display='none';toast('Marked: no dispatch');dPend()})}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)dPend()});
