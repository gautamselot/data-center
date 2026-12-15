// Imports: Entry (form + that day's list) and Report (month: supplier-wise, material-wise, all rows). Server side: src/routes/imp.js
const iS=()=>S.im=S.im||{date:TD,mo:TD.slice(0,7),f:{},ld:'',d:null};
const iBlank=()=>({id:0,loc:(usr(S.u.id)||{}).loc||'Supa',supplier:'',material:'',qty:'',unit:'kg',inv:'',bl:'',remark:''});
function iLoad(){const s=iS(),r=S.tab=='irep'?[s.mo+'-01',s.mo+'-31']:[s.date,s.date],k=r.join();if(s.ld==k)return;s.ld=k;s.d=null;
 api(`/api/imp/list?from=${r[0]}&to=${r[1]}${S.tab=='irep'?'':'&f=1'}`).then(j=>{if(s.ld!=k)return;s.d=j;draw()}).catch(e=>{s.ld='';toast(e.message)})}
const iQ=a=>{const o={};a.forEach(r=>o[r.unit]=(o[r.unit]||0)+ +r.qty);return Object.entries(o).map(([u,v])=>R2(v)+' '+u).join(' + ')||'-'};
const iIn=(k,l,x='')=>`<div><label>${l}</label><input value="${lgEsc(String(iS().f[k]??''))}" oninput="iS().f.${k}=this.value" ${x}></div>`;
V.ientry=()=>{const s=iS();if(!s.f.loc)s.f=iBlank();const f=s.f;iLoad();const can=hasP('imp','*','create'),ed=hasP('imp','*','edit'),d=s.d;
 const form=!can?'':`<div class="card" style="margin-top:12px"><div class="row"><div><label style="margin-top:0">Location</label><select onchange="iS().f.loc=this.value">${['Bhalwani','Supa'].map(x=>`<option ${x==f.loc?'selected':''}>${x}</option>`).join('')}</select></div></div>
 <div class="row">${iIn('supplier','Supplier','list="isup" maxlength="80"')}${iIn('material','Material','list="imat" maxlength="80"')}</div>
 <datalist id="isup">${((d&&d.sup)||[]).map(x=>`<option value="${lgEsc(x)}">`).join('')}</datalist><datalist id="imat">${((d&&d.mat)||[]).map(x=>`<option value="${lgEsc(x)}">`).join('')}</datalist>
 <div class="row">${iIn('qty','Quantity','type="number" min="0" step="any" inputmode="decimal"')}<div><label>Unit</label><div class="oe-chs">${['kg','MT','pcs'].map(x=>`<button class="oe-ch ${x==f.unit?'on':''}" onclick="iS().f.unit='${x}';draw()">${x}</button>`).join('')}</div></div></div>
 <div class="row">${iIn('inv','Invoice no','maxlength="40"')}${iIn('bl','BL / BE no','maxlength="40"')}</div><div class="row">${iIn('remark','Remark','maxlength="200"')}</div>
 <button class="btn w" onclick="iSave()">${f.id?'Update import':'Save import'}</button>${f.id?'<button class="btn s w" style="margin-top:8px" onclick="iS().f=iBlank();draw()">Cancel edit</button>':''}</div>`;
 const rows=d?d.rows.map(r=>`<tr><td>${r.loc}</td><td>${lgEsc(r.supplier)}</td><td>${lgEsc(r.material)}</td><td><b>${r.qty} ${r.unit}</b></td><td>${lgEsc(r.inv||'-')}</td><td>${lgEsc(r.bl||'-')}</td><td>${lgEsc(r.remark||'')}</td><td><small>${lgEsc((usr(r.who)||{}).ini||r.who)}</small></td><td>${ed||r.who==S.u.id?`<button class="btn s" onclick="iEdit(${r.id})">Edit</button> <button class="btn s" onclick="iDel(${r.id})">Delete</button>`:''}</td><td>${iAddBtn(r)}</td></tr>${iStrip(r.id)}`).join(''):'';
 return `<h1>Imports</h1><div class="card"><label style="margin-top:0;max-width:220px">Date<input type="date" max="${TD}" value="${s.date}" onchange="if(this.value){iS().date=this.value;draw()}"></label></div>${form}
 ${iUpCard()}<h2>Imports on ${fd(s.date)}</h2>${d?`<div class="tw ot"><table class="ot"><tr><th>Location</th><th>Supplier</th><th>Material</th><th>Quantity</th><th>Invoice no</th><th>BL / BE no</th><th>Remark</th><th>By</th><th></th><th>Photos / videos</th></tr>${rows||'<tr><td colspan="10">No imports yet</td></tr>'}</table></div>`:'<p class="sub">Loading…</p>'}`};
function iSave(){const s=iS(),f=s.f;if(!f.supplier.trim())return toast('Enter the supplier');if(!f.material.trim())return toast('Enter the material');if(!(+f.qty>0))return toast('Enter the quantity');
 if(S.isb)return;S.isb=1;run(async()=>{try{const j=await api('/api/imp/save',{...f,date:s.date,qty:+f.qty});s.f=iBlank();s.ld='';toast('Import saved. Add photos / videos to it in the list below');draw()}finally{S.isb=0}})}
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
  iTb('All imports',['Date','Location','Supplier','Material','Quantity','Invoice no','BL / BE no','Remark','Files'],R.map(r=>`<tr><td>${fd(r.date)}</td><td>${r.loc}</td><td>${lgEsc(r.supplier)}</td><td>${lgEsc(r.material)}</td><td>${r.qty} ${r.unit}</td><td>${lgEsc(r.inv||'')}</td><td>${lgEsc(r.bl||'')}</td><td>${lgEsc(r.remark||'')}</td><td>${r.nf||''}</td></tr>`).join(''))};
// ---- photos / videos on an entry. Photos are shrunk in the browser (1600 px, JPEG 0.82); everything is sent in pieces, one file at a time, resumable.
const IU=[],iCan=r=>hasP('imp','*','edit')||hasP('imp','*','create')&&r.who==S.u.id,iSl=ms=>new Promise(f=>setTimeout(f,ms));
const iAddBtn=r=>`${r.nf?`<b title="Photos / videos">📎 ${r.nf}</b> `:''}${iCan(r)?`<label class="btn s" style="display:inline-block;cursor:pointer">Add photos / videos<input type="file" multiple accept="image/*,video/*" style="display:none" onchange="iAdd(${r.id},this.files);this.value=''"></label>`:''}`;
const iFs=id=>((iS().d||{}).files||[]).filter(f=>f.imp_id==id);
const iStrip=id=>{const a=iFs(id);return a.length?`<tr><td colspan="10"><div style="display:flex;gap:6px;overflow-x:auto">${a.map(f=>`<button onclick="iView(${f.id})" title="${lgEsc(f.name)}" style="flex:none;width:72px;height:72px;padding:0;border:1px solid #ccc;border-radius:6px;background:#eee;position:relative;overflow:hidden">${f.t?`<img loading="lazy" src="/api/imp/file?id=${f.id}&t=1" alt="" style="width:100%;height:100%;object-fit:cover">`:`<span style="font-size:28px">${f.kind=='video'?'🎬':'🖼'}</span>`}${f.kind=='video'?'<span style="position:absolute;left:4px;bottom:2px;color:#fff;text-shadow:0 0 3px #000">▶</span>':''}</button>`).join('')}</div></td></tr>`:''};
const iUpCard=()=>IU.length?`<div class="card" style="margin-top:12px"><b>Uploading</b>${IU.map((j,k)=>`<div style="margin-top:8px"><small>${lgEsc(j.name)} · <span id="iup${j.k}">${j.st}</span></small><div style="display:flex;gap:8px;align-items:center"><div style="flex:1;height:8px;background:#ddd;border-radius:4px"><div id="iub${j.k}" style="height:8px;border-radius:4px;background:#2a7;width:${Math.round(j.p*100)}%"></div></div><button class="btn s" onclick="iCancel(${j.k})">${j.st=='Failed'?'Close':'Cancel'}</button></div></div>`).join('')}</div>`:'';
let iK=0,iRun=0;
function iAdd(id,fl){[...fl].forEach(f=>{const v=/^video\//.test(f.type);if(!v&&!/^image\//.test(f.type))return toast('Not a photo or video: '+f.name);IU.push({k:++iK,imp:id,file:f,v,name:f.name,p:0,st:'Waiting'})});draw();iPump()}
function iProg(j,st){if(st)j.st=st;const a=$('#iub'+j.k),b=$('#iup'+j.k);if(a)a.style.width=Math.round(j.p*100)+'%';if(b)b.textContent=j.st+(j.st=='Uploading'?' '+Math.round(j.p*100)+'%':'')}
async function iPump(){if(iRun)return;iRun=1;try{let j;while(j=IU.find(x=>x.st=='Waiting')){try{await iUp1(j);IU.splice(IU.indexOf(j),1);iS().ld=''}catch(e){if(j.x)continue;j.st='Failed';toast(j.name+': '+e.message)}draw()}}finally{iRun=0}}
// Photo -> {blob,thumb} via canvas. Throws a clear message when the browser cannot decode it (e.g. some HEIC).
async function iShrink(f){let im;try{im=await createImageBitmap(f)}catch(e){throw new Error('This phone/browser cannot read this photo (HEIC?). Set the camera to "Most compatible" (JPEG) and try again')}
 const c=(m,q)=>{const k=Math.min(1,m/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);return cv};
 const blob=await new Promise(ok=>c(1600).toBlob(ok,'image/jpeg',0.82));if(!blob)throw new Error('Could not prepare this photo');return{blob,mime:'image/jpeg',thumb:c(320).toDataURL('image/jpeg',0.7)}}
// Best effort poster frame for a video; null if the browser cannot play it.
function iPoster(f){return new Promise(ok=>{const v=document.createElement('video'),u=URL.createObjectURL(f),done=x=>{clearTimeout(t);URL.revokeObjectURL(u);ok(x)},t=setTimeout(()=>done(null),8000);v.muted=true;v.preload='metadata';
 v.onloadeddata=()=>{v.currentTime=Math.min(1,(v.duration||0)/10)};v.onseeked=()=>{try{const k=320/Math.max(v.videoWidth,v.videoHeight),cv=document.createElement('canvas');cv.width=Math.round(v.videoWidth*k);cv.height=Math.round(v.videoHeight*k);cv.getContext('2d').drawImage(v,0,0,cv.width,cv.height);done(cv.toDataURL('image/jpeg',0.7))}catch(e){done(null)}};v.onerror=()=>done(null);v.src=u})}
async function iUp1(j){iProg(j,'Preparing');const p=j.v?{blob:j.file,mime:j.file.type,thumb:await iPoster(j.file)}:await iShrink(j.file),b=p.blob,n=b.size;if(j.x)return;
 const st=await api('/api/imp/upload/start',{imp_id:j.imp,name:j.name,mime:p.mime,size:n});j.uid=st.uid;let off=0,tries=0;iProg(j,'Uploading');
 while(off<n){if(j.x)return;j.ab=new AbortController();let r,o;
  try{r=await fetch(`/api/imp/upload/part?uid=${j.uid}&off=${off}`,{method:'POST',headers:{'Content-Type':'application/octet-stream','X-DC-Upload':'1'},body:b.slice(off,off+st.chunk),signal:j.ab.signal});o=await r.json().catch(()=>({}))}catch(e){r=null}
  if(j.x)return;if(r&&r.ok){off=o.got;tries=0;j.p=off/n;iProg(j);continue}
  if(r&&r.status==409&&o.got!=null&&!o.busy){off=o.got;continue}
  if(r&&r.status>=400&&r.status<500&&r.status!=409&&r.status!=408)throw new Error(o.error||'Upload refused');
  // Network drop / server busy: wait, ask the server how much it has, and go on from there (up to 5 tries per piece).
  if(++tries>5)throw new Error('Upload failed. Check the connection and try again');iProg(j,'Retrying');await iSl(1000*2**tries);
  try{const s2=await api('/api/imp/upload/status?uid='+j.uid);if(!s2.busy)off=s2.got}catch(e){}iProg(j,'Uploading')}
 iProg(j,'Saving');await api('/api/imp/upload/finish',{uid:j.uid,thumb:p.thumb||undefined});j.p=1}
function iCancel(k){const j=IU.find(x=>x.k==k);if(!j)return;j.x=1;if(j.ab)j.ab.abort();if(j.uid)api('/api/imp/upload/cancel',{uid:j.uid}).catch(()=>{});IU.splice(IU.indexOf(j),1);draw()}
addEventListener('beforeunload',e=>{if(IU.some(j=>j.st!='Failed')){e.preventDefault();e.returnValue=''}});
// Full-screen viewer: photos swipe left/right, videos play from the server with seeking (Range requests).
function iView(fid){const all=(iS().d||{}).files||[],f0=all.find(f=>f.id==fid);if(!f0)return;const a=iFs(f0.imp_id),r=iS().d.rows.find(x=>x.id==f0.imp_id);let i=a.indexOf(f0);
 const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;background:#000e;z-index:35;display:flex;flex-direction:column;color:#fff';document.body.appendChild(ov);
 const close=()=>{ov.remove();removeEventListener('keydown',kd)},mv=d=>{if(a[i+d]){i+=d;show()}},kd=e=>{if(e.key=='Escape')close();if(e.key=='ArrowLeft')mv(-1);if(e.key=='ArrowRight')mv(1)};addEventListener('keydown',kd);
 function show(){const f=a[i],u='/api/imp/file?id='+f.id;ov.innerHTML=`<div style="display:flex;gap:8px;align-items:center;padding:8px"><small style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${i+1} / ${a.length} · ${lgEsc(f.name)}</small><a class="btn s" style="text-decoration:none" href="${u}&dl=1">Download</a>${r&&iCan(r)?'<button class="btn s" data-a="del">Delete</button>':''}<button class="btn s" data-a="x">Close</button></div>
  <div style="flex:1;display:flex;align-items:center;justify-content:center;min-height:0;position:relative">${f.kind=='video'?`<video controls preload="metadata" playsinline src="${u}" style="max-width:100%;max-height:100%"></video>`:`<img src="${u}" alt="" style="max-width:100%;max-height:100%;object-fit:contain">`}
  ${i>0?'<button class="btn s" data-a="p" style="position:absolute;left:8px">‹</button>':''}${i<a.length-1?'<button class="btn s" data-a="n" style="position:absolute;right:8px">›</button>':''}</div>`}
 ov.onclick=e=>{const x=(e.target.dataset||{}).a;if(x=='x')close();if(x=='p')mv(-1);if(x=='n')mv(1);if(x=='del')ask('Delete this file?',()=>run(async()=>{await api('/api/imp/file/delete',{id:a[i].id});close();iS().ld='';draw()}),'Delete')};
 let sx=null;ov.ontouchstart=e=>{sx=e.touches[0].clientX};ov.ontouchend=e=>{if(sx==null||a[i].kind=='video')return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>50)mv(dx<0?1:-1)};show()}
