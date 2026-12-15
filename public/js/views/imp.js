// Imports: Entry (form + that day's list) and Report (month: supplier-wise, material-wise, all rows). Server side: src/routes/imp.js
const iS=()=>S.im=S.im||{date:TD,mo:TD.slice(0,7),f:{},ld:'',d:null};
const iBlank=()=>({id:0,loc:(usr(S.u.id)||{}).loc||'Supa',supplier:'',material:'',qty:'',unit:'kg',inv:'',bl:'',remark:''});
function iLoad(){const s=iS(),r=S.tab=='irep'?[s.mo+'-01',s.mo+'-31']:[s.date,s.date],k=r.join();if(s.ld==k)return;s.ld=k;s.d=null;
 api(`/api/imp/list?from=${r[0]}&to=${r[1]}`).then(j=>{if(s.ld!=k)return;s.d=j;draw()}).catch(e=>{s.ld='';toast(e.message)})}
const iQ=a=>{const o={};a.forEach(r=>o[r.unit]=(o[r.unit]||0)+ +r.qty);return Object.entries(o).map(([u,v])=>R2(v)+' '+u).join(' + ')||'-'};
const iIn=(k,l,x='')=>`<div><label>${l}</label><input value="${lgEsc(String(iS().f[k]??''))}" oninput="iS().f.${k}=this.value" ${x}></div>`;
V.ientry=()=>{const s=iS();if(!s.f.loc)s.f=iBlank();const f=s.f;iLoad();const can=hasP('imp','*','create'),ed=hasP('imp','*','edit'),d=s.d;
 const form=!can?'':`<div class="card" style="margin-top:12px"><div class="row"><div><label style="margin-top:0">Location</label><select onchange="iS().f.loc=this.value">${['Bhalwani','Supa'].map(x=>`<option ${x==f.loc?'selected':''}>${x}</option>`).join('')}</select></div></div>
 <div class="row">${iIn('supplier','Supplier','list="isup" maxlength="80"')}${iIn('material','Material','list="imat" maxlength="80"')}</div>
 <datalist id="isup">${((d&&d.sup)||[]).map(x=>`<option value="${lgEsc(x)}">`).join('')}</datalist><datalist id="imat">${((d&&d.mat)||[]).map(x=>`<option value="${lgEsc(x)}">`).join('')}</datalist>
 <div class="row">${iIn('qty','Quantity','type="number" min="0" step="any" inputmode="decimal"')}<div><label>Unit</label><div class="oe-chs">${['kg','MT','pcs'].map(x=>`<button class="oe-ch ${x==f.unit?'on':''}" onclick="iS().f.unit='${x}';draw()">${x}</button>`).join('')}</div></div></div>
 <div class="row">${iIn('inv','Invoice no','maxlength="40"')}${iIn('bl','BL / BE no','maxlength="40"')}</div><div class="row">${iIn('remark','Remark','maxlength="200"')}</div>
 <button class="btn w" onclick="iSave()">${f.id?'Update import':'Save import'}</button>${f.id?'<button class="btn s w" style="margin-top:8px" onclick="iS().f=iBlank();draw()">Cancel edit</button>':''}</div>`;
 const rows=d?d.rows.map(r=>`<tr><td>${r.loc}</td><td>${lgEsc(r.supplier)}</td><td>${lgEsc(r.material)}</td><td><b>${r.qty} ${r.unit}</b></td><td>${lgEsc(r.inv||'-')}</td><td>${lgEsc(r.bl||'-')}</td><td>${lgEsc(r.remark||'')}</td><td><small>${lgEsc((usr(r.who)||{}).ini||r.who)}</small></td><td>${ed||r.who==S.u.id?`<button class="btn s" onclick="iEdit(${r.id})">Edit</button> <button class="btn s" onclick="iDel(${r.id})">Delete</button>`:''}</td></tr>`).join(''):'';
 return `<h1>Imports</h1><div class="card"><label style="margin-top:0;max-width:220px">Date<input type="date" max="${TD}" value="${s.date}" onchange="if(this.value){iS().date=this.value;draw()}"></label></div>${form}
 <h2>Imports on ${fd(s.date)}</h2>${d?`<div class="tw ot"><table class="ot"><tr><th>Location</th><th>Supplier</th><th>Material</th><th>Quantity</th><th>Invoice no</th><th>BL / BE no</th><th>Remark</th><th>By</th><th></th></tr>${rows||'<tr><td colspan="9">No imports yet</td></tr>'}</table></div>`:'<p class="sub">Loading…</p>'}`};
function iSave(){const s=iS(),f=s.f;if(!f.supplier.trim())return toast('Enter the supplier');if(!f.material.trim())return toast('Enter the material');if(!(+f.qty>0))return toast('Enter the quantity');
 if(S.isb)return;S.isb=1;run(async()=>{try{await api('/api/imp/save',{...f,date:s.date,qty:+f.qty});s.f=iBlank();s.ld='';toast('Import saved');draw()}finally{S.isb=0}})}
function iEdit(id){const s=iS(),r=s.d.rows.find(x=>x.id==id);if(!r)return;s.f={...iBlank(),...r,inv:r.inv||'',bl:r.bl||'',remark:r.remark||''};draw();$('#app').scrollTop=0}
function iDel(id){ask('Delete this import?',()=>run(async()=>{await api('/api/imp/delete',{id});iS().ld='';draw()}),'Delete')}
// ---- report: one month
function iMo(n){const s=iS(),[y,m]=s.mo.split('-').map(Number);s.mo=iso(new Date(y,m-1+n,1)).slice(0,7);draw()}
const iTb=(t,h,rows)=>`<div class="card rp-card"><div class="rp-hd"><b>${t}</b><p class="sub">${mlab(iS().mo)}</p></div><div class="rp-sc"><table class="rp-t"><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${h.length}">No data</td></tr>`}</tbody></table></div></div>`;
const iGrp=(a,k)=>{const o={};a.forEach(r=>(o[r[k]]=o[r[k]]||[]).push(r));return Object.entries(o).sort((x,y)=>y[1].length-x[1].length)};
V.irep=()=>{const s=iS();iLoad();const d=s.d,R=d?d.rows:[],ctl=`<h1>Imports report</h1><div class="card"><label style="margin-top:0">Month</label><div class="rp-mo"><button class="btn s" onclick="iMo(-1)" aria-label="Previous month">‹</button><input type="month" value="${s.mo}" onchange="if(this.value){iS().mo=this.value;draw()}"><button class="btn s" onclick="iMo(1)" aria-label="Next month">›</button></div></div>`;
 if(!d)return ctl+'<p class="sub">Loading…</p>';
 const g=(k,l)=>iTb(l+'-wise',[l,'Consignments','Quantity'],iGrp(R,k).map(([n,a])=>`<tr><td>${lgEsc(n)}</td><td>${a.length}</td><td>${iQ(a)}</td></tr>`).join(''));
 return ctl+`<div class="grid"><div class="card"><small>Consignments</small><div class="big">${R.length}</div></div><div class="card"><small>Total quantity</small><div class="big" style="font-size:22px">${iQ(R)}</div></div></div>`+
  g('supplier','Supplier')+g('material','Material')+g('loc','Location')+
  iTb('All imports',['Date','Location','Supplier','Material','Quantity','Invoice no','BL / BE no','Remark'],R.map(r=>`<tr><td>${fd(r.date)}</td><td>${r.loc}</td><td>${lgEsc(r.supplier)}</td><td>${lgEsc(r.material)}</td><td>${r.qty} ${r.unit}</td><td>${lgEsc(r.inv||'')}</td><td>${lgEsc(r.bl||'')}</td><td>${lgEsc(r.remark||'')}</td></tr>`).join(''))};
