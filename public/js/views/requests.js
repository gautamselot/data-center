// Requests: Management raise (text + optional photo and PDF), super admin sets status. Server side: src/routes/requests.js
(()=>{if(document.getElementById('rq-css'))return;const s=document.createElement('style');s.id='rq-css';s.textContent=`
:root{--y:#a87400;--yt:rgba(224,176,40,.2)}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]){--y:#e0b04a}}
:root[data-theme="dark"]{--y:#e0b04a}
.rq-t{width:100%;border-collapse:collapse;font-size:14px}
.rq-t th,.rq-t td{padding:11px 12px;text-align:left;vertical-align:top;white-space:normal;border-bottom:1px solid var(--line)}
.rq-t tr:last-child td{border-bottom:0}.rq-t th{color:var(--mut);font-size:12.5px;font-weight:600}
.rq-n{font-weight:800;white-space:nowrap}.rq-tx{white-space:pre-wrap;overflow-wrap:anywhere;min-width:220px}
.rq-s{display:inline-block;padding:3px 12px;border-radius:99px;font-weight:700;font-size:12px;font-family:inherit;white-space:nowrap}
.rq-s.p{background:var(--rt);color:var(--r)}.rq-s.o{background:var(--yt);color:var(--y)}.rq-s.c{background:var(--gt);color:var(--g)}
.rq-sel{width:auto;min-width:130px;font-weight:700;border-width:2px}
.rq-sel.p{border-color:var(--r);color:var(--r)}.rq-sel.o{border-color:var(--y);color:var(--y)}.rq-sel.c{border-color:var(--g);color:var(--g)}
.rq-ph{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.rq-pv{display:flex;gap:10px;align-items:center;margin-top:10px}.rq-pv img{width:84px;height:84px;object-fit:cover;border-radius:8px;border:1px solid var(--line)}
@media(max-width:640px){
.rq-t,.rq-t tbody{display:block;width:100%}.rq-t tr.hd{display:none}
.rq-t tr{display:grid;grid-template-columns:1fr auto;gap:8px 12px;padding:14px 12px;border-bottom:1px solid var(--line)}
.rq-t tr:last-child{border-bottom:0}.rq-t td{display:block;padding:0;border:0;min-width:0}
.rq-t td:nth-child(1){order:1}.rq-t td:nth-child(3){order:2;text-align:right}
.rq-t td:nth-child(2){order:3;grid-column:1/-1;min-width:0}.rq-t td:nth-child(4){order:4;grid-column:1/-1}.rq-t td:nth-child(5){order:5;grid-column:1/-1}
.rq-sel{width:100%}.rq-ph .btn{flex:1}
}`;document.head.appendChild(s)})();
const RQS=[['pending','Pending','p'],['ongoing','Ongoing','o'],['completed','Completed','c']];
const rqD=d=>d?fd(d)+' '+d.slice(0,4):'';
const rqRow=r=>{const s=RQS.find(x=>x[0]==r.status);
 return `<tr><td class="rq-n">#${r.id}</td><td class="rq-tx">${r.text}<br><small>${(usr(r.u)||{name:r.u}).name}</small></td><td>${rqD(r.at)}${r.done_at?`<br><small>Done ${rqD(r.done_at)}</small>`:''}</td><td>${r.ph||r.pf?`${r.ph?`<button class="btn s" style="margin:0 6px 6px 0" onclick="rqPhoto(${r.id})">View photo</button>`:''}${r.pf?`<button class="btn s" style="margin:0 6px 6px 0" onclick="rqPdf(${r.id})" title="${lgEsc(r.pn||'')}">Open PDF</button>`:''}`:'<small>None</small>'}</td><td>${S.u.sa?`<select class="rq-sel ${s[2]}" onchange="rqSet(${r.id},this.value)">${RQS.map(([k,l])=>`<option value="${k}" ${k==r.status?'selected':''}>${l}</option>`).join('')}</select>`:`<span class="rq-s ${s[2]}">${s[1]}</span>`}<button class="btn s" style="margin-left:6px" onclick="rqDel(${r.id})">Delete</button></td></tr>`};
async function loadRq(){try{const j=await api('/api/requests'),el=$('#rqx');if(!el)return;const n=k=>j.list.filter(r=>r.status==k).length,f=S.rqf,L=f?j.list.filter(r=>r.status==f):j.list;
 el.innerHTML=`<div style="margin:0 0 10px">${RQS.map(([k,l,c])=>`<button class="rq-s ${c}" style="margin:0 6px 6px 0;min-height:36px;padding:6px 14px;border:0;cursor:pointer;${f&&f!=k?'opacity:.45':''}${f==k?';outline:2px solid currentColor':''}" onclick="S.rqf=S.rqf=='${k}'?'':'${k}';loadRq()">${l} ${n(k)}</button>`).join('')}</div><div class="card" style="padding:0"><table class="rq-t"><tr class="hd"><th>Ticket</th><th>Request</th><th>Date</th><th>Attachments</th><th>Status</th></tr>${L.map(rqRow).join('')||'<tr><td colspan="5">No requests</td></tr>'}</table></div>`;rqPrev()}catch(e){toast(e.message)}}
V.req=()=>{const sa=!!S.u.sa;S.rqp=S.rqp||'';
 return `<h1>Requests</h1>
 ${sa?'':`<div class="card"><label style="margin-top:0">What should change or be added?</label><textarea id="rqt" rows="3" placeholder="Describe the change"></textarea>
 <div class="rq-ph"><button class="btn s" onclick="$('#rqc').click()">Take photo</button><button class="btn s" onclick="$('#rqg').click()">From gallery</button><button class="btn s" onclick="$('#rqf').click()">Attach PDF</button></div>
 <input id="rqc" type="file" accept="image/*" capture="environment" hidden onchange="rqPick(this)"><input id="rqg" type="file" accept="image/*" hidden onchange="rqPick(this)"><input id="rqf" type="file" accept="application/pdf,.pdf" hidden onchange="rqPdfPick(this)">
 <div id="rqpv"></div><button class="btn w" onclick="rqAdd()">Add request</button></div>`}
 <div id="rqx" style="margin-top:12px">Loading...</div>`};
function rqPrev(){const el=$('#rqpv');if(el)el.innerHTML=(S.rqp?`<div class="rq-pv"><img src="${S.rqp}" alt=""><button class="btn s" onclick="S.rqp='';rqPrev()">Remove photo</button></div>`:'')+(S.rqd?`<div class="rq-pv"><b style="overflow-wrap:anywhere">PDF: ${lgEsc(S.rqd.name)}</b><button class="btn s" onclick="S.rqd=null;rqPrev()">Remove PDF</button></div>`:'')}
// PDF: read as a data URL, up to 2 MB (the server checks again).
function rqPdfPick(i){const f=i.files[0];i.value='';if(!f)return;if(!/\.pdf$/i.test(f.name)&&f.type!='application/pdf')return toast('Choose a PDF file');if(f.size>2*1024*1024)return toast('PDF must be 2 MB or smaller');
 const r=new FileReader();r.onload=()=>{S.rqd={name:f.name,data:String(r.result).replace(/^data:[^;]*;/,'data:application/pdf;')};rqPrev()};r.onerror=()=>toast('Could not read that PDF');r.readAsDataURL(f)}
function rqPdf(id){run(async()=>{const j=await api('/api/requests/pdf?id='+id),b=atob(j.pdf.split(',')[1]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);dl(j.name,new Blob([a],{type:'application/pdf'}))})}
function rqShrink(f){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();
 im.onload=()=>{const k=Math.min(1,1280/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.7))};
 im.onerror=()=>{URL.revokeObjectURL(u);no()};im.src=u})}
function rqPick(i){const f=i.files[0];i.value='';if(!f)return;rqShrink(f).then(d=>{S.rqp=d;rqPrev()}).catch(()=>toast('Could not read that photo'))}
function rqAdd(){const t=$('#rqt').value.trim();if(!t)return toast('Write the request');if(S.rqb)return;S.rqb=1;
 run(async()=>{try{await api('/api/requests',{text:t,photo:S.rqp||'',pdf:S.rqd?S.rqd.data:'',pdfName:S.rqd?S.rqd.name:''});$('#rqt').value='';S.rqp='';S.rqd=null;toast('Request added');loadRq()}finally{S.rqb=0}})}
function rqDel(id){ask('Delete request #'+id+'?',()=>run(async()=>{try{await api('/api/requests/delete',{id});toast('Request deleted')}finally{loadRq()}}),'Delete')}
function rqSet(id,v){run(async()=>{try{await api('/api/requests/status',{id,status:v})}finally{loadRq()}})}
// Custom notification (Admin/Management): pick people, write title + message. Server: /api/notify in src/routes/push.js
V.ntf=()=>{S.nt=S.nt||{to:[],q:'',r:'',t:'',b:''};const n=S.nt;
 return `<h1>Send notification</h1><div class="card"><label style="margin-top:0">Title (shown on the phone)</label><input id="nt_t" maxlength="80" value="${lgEsc(n.t)}" oninput="S.nt.t=this.value"><label>Message (shown in the bell)</label><textarea id="nt_b" rows="4" maxlength="300" oninput="S.nt.b=this.value">${lgEsc(n.b)}</textarea>
 <label>Send to (<span id="nt_c">${n.to.length}</span> selected)</label><div class="oe-chs" style="margin-bottom:8px">${NTR.map(r=>`<button class="oe-ch ${r==n.r?'on':''}" onclick="S.nt.r='${r}';ntList()">${r||'Everyone'}</button>`).join('')}</div>
 <input placeholder="Search name or initials" value="${lgEsc(n.q)}" oninput="S.nt.q=this.value;ntList()"><div style="display:flex;gap:8px;margin:8px 0"><button class="btn s" onclick="ntAll(1)">Select all shown</button><button class="btn s" onclick="ntAll(0)">Clear all</button></div>
 <div id="nt_l" style="max-height:320px;overflow-y:auto;border:1px solid var(--line);border-radius:8px;padding:4px 8px">${ntRows()}</div>
 <button class="btn w" style="margin-top:12px" onclick="ntSend()">Send</button></div>`};
const NTR=['','MGT','HOD','Supervisor','Operator'];
// People shown: active, not me, matching the role chip (HOD includes MNT HOD) and the search.
const ntShown=()=>{const n=S.nt,q=n.q.trim().toLowerCase();return U.filter(x=>x.on&&x.id!=S.u.id&&(!n.r||RL(x).endsWith(n.r))&&(!q||(x.name+' '+x.ini).toLowerCase().includes(q)))};
const ntRows=()=>{const sel=new Set(S.nt.to);return ntShown().map(x=>`<label style="display:flex;gap:10px;align-items:center;margin:0;padding:8px 2px;color:var(--ink);border-bottom:1px solid var(--line)"><input type="checkbox" ${sel.has(x.id)?'checked':''} onchange="ntTick('${x.id}',this.checked)"><span>${lgEsc(x.name)}</span><small style="margin-left:auto">${RL(x)}${x.dept?' · '+lgEsc(x.dept):''}</small></label>`).join('')||'<p class="sub">Nobody matches.</p>'};
function ntList(){const l=$('#nt_l');if(l)l.innerHTML=ntRows();document.querySelectorAll('.oe-chs .oe-ch').forEach((b,i)=>b.classList.toggle('on',NTR[i]==S.nt.r))}
function ntAll(on){const s=new Set(S.nt.to);ntShown().forEach(x=>on?s.add(x.id):0);S.nt.to=on?[...s]:[];$('#nt_c').textContent=S.nt.to.length;ntList()}
function ntTick(id,on){const s=new Set(S.nt.to);on?s.add(id):s.delete(id);S.nt.to=[...s];$('#nt_c').textContent=s.size}
function ntSend(){const n=S.nt,t=n.t.trim();if(!t)return toast('Write a title');if(!n.to.length)return toast('Choose at least one person');if(S.ntb)return;S.ntb=1;
 run(async()=>{try{const j=await api('/api/notify',{title:t,body:n.b,to:n.to});Object.assign(n,{to:[],t:'',b:''});draw();toast('Sent to '+j.n+' people')}finally{S.ntb=0}})}
function rqPhoto(id){run(async()=>{const j=await api('/api/requests/photo?id='+id);show(`<img src="${j.img}" alt="Request photo" style="max-width:100%;height:auto;border-radius:8px"><button class="btn w" onclick="$('#modal').style.display='none'">Close</button>`)})}