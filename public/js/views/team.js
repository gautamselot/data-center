// User Management > Accounts (super admin only). One form creates or edits; list below with search. Server side: src/routes/um.js
const UM_MODS=[['press','Press Production'],['disp','Daily Dispatches'],['house','Housing Correction'],['mach','Machine Shop'],['found','Foundry Production']];
const umBlank=()=>({id:'',name:'',role:'operator',lang:'en',mods:[],pr:[],wp:[],sa:0});
const umS=()=>S.um=S.um||{q:'',f:umBlank()};
const umRoleOf=u=>u.role=='admin'?'admin':u.role=='hod'?'hod':u.sup?'supervisor':'operator';
const umHW=()=>S.op.wps.filter(w=>w.dept=='Housing');
const umPR=()=>[...PID].sort((a,b)=>a.slice(1)-b.slice(1));
const umChip=(on,l,js)=>`<button type="button" class="oe-ch ${on?'on':''}" onclick="${js}">${l}</button>`;
const umAcc=u=>{if(u.role=='admin'&&u.mods.length==UM_MODS.length)return 'All modules';const a=[];if(u.mods.includes('press'))a.push('Press'+(u.pr.length?` (${u.pr.length==PID.length?'all':umPR().filter(p=>u.pr.includes(p)).join(', ')})`:''));if(u.mods.includes('disp'))a.push('Dispatches');
 if(u.mods.includes('house')){const n=(S.op.asg[u.id]||[]).length,t=umHW().length;a.push('Housing'+(n&&u.role!='admin'?` (${n==t?'all':n+' of '+t})`:''))}if(u.mods.includes('mach'))a.push('Machine Shop');if(u.mods.includes('found'))a.push('Foundry');return a.join(', ')||'None'};
function umList(){const q=umS().q.trim().toLowerCase(),L=U.filter(u=>!q||(u.name+' '+u.id+' '+RL(u)).toLowerCase().includes(q));
 return `<table class="ot"><tr><th>Name</th><th>Role</th><th>Access</th><th>Language</th><th>Active</th><th></th></tr>${L.map(u=>`<tr><td><b>${u.name}</b><br><small>${u.id}</small></td><td>${RL(u)}</td><td>${umAcc(u)}</td><td><select onchange="setLang('${u.id}',this.value)"><option value="en">English</option><option value="hi" ${u.lang=='hi'?'selected':''}>हिन्दी</option></select></td><td><input type="checkbox" ${u.on?'checked':''} ${u.id==S.u.id?'disabled':''} onchange="tog('${u.id}')" aria-label="Active"></td><td><button class="btn s" onclick="umEdit('${u.id}')">Edit</button> <button class="btn s" onclick="reset('${u.id}')">Reset password</button>${u.sa||u.id==S.u.id?'':` <button class="btn s" onclick="delU('${u.id}')">Delete</button>`}</td></tr>`).join('')||'<tr><td colspan="6">No users found</td></tr>'}</table>`}
V.team=()=>{const f=umS().f,ed=!!f.id,ho=f.role=='hod',ad=f.role=='admin',hw=umHW(),ps=umPR(),allP=ps.every(p=>f.pr.includes(p)),allW=hw.length>0&&hw.every(w=>f.wp.includes(w.id));
 const mods=UM_MODS.filter(([m])=>ho||ad||m=='house').map(([m,l])=>{const on=f.mods.includes(m);
  const sub=!on?'':m=='press'&&ho?`<div class="oe-chs" style="margin:8px 0 4px 30px">${umChip(allP,'All',"umSub('pr','all')")}${ps.map(p=>umChip(f.pr.includes(p),p,`umSub('pr','${p}')`)).join('')}</div>`
   :m=='house'&&!ad?`<div class="oe-chs" style="margin:8px 0 4px 30px">${hw.length?umChip(allW,'All',"umSub('wp','all')")+hw.map(w=>umChip(f.wp.includes(w.id),lgEsc(w.name),`umSub('wp',${w.id})`)).join(''):'<small>No Housing workplaces yet. Add them below.</small>'}</div>`:'';
  return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><label style="display:flex;gap:10px;align-items:center;margin:0;color:var(--ink);font-weight:700"><input type="checkbox" ${on?'checked':''} onchange="umMod('${m}')">${l}</label>${sub}</div>`}).join('');
 return `<h1>User management</h1><p class="sub">Create and edit accounts, modules and sub-access. Management accounts have access to every press and workplace in the modules ticked.</p>
 <div class="card"><b>${ed?'Edit account':'New account'}</b>
 <div class="row"><div><label>Full name</label><input value="${lgEsc(f.name)}" oninput="umS().f.name=this.value"></div>
 <div><label>Role</label><select ${f.sa?'disabled':''} onchange="umRoleSet(this.value)"><option value="admin" ${ad?'selected':''}>Management</option><option value="hod" ${ho?'selected':''}>HOD</option><option value="supervisor" ${f.role=='supervisor'?'selected':''}>Supervisor</option><option value="operator" ${f.role=='operator'?'selected':''}>Operator</option></select></div>
 <div><label>Language</label><select onchange="umS().f.lang=this.value"><option value="en">English</option><option value="hi" ${f.lang=='hi'?'selected':''}>हिन्दी</option></select></div></div>
 <label>Departments${ho||ad?'':' (supervisors and operators work only in Housing Correction)'}</label>${mods}
 <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="umSave()">${ed?'Save changes':'Create account'}</button>${ed?'<button class="btn s" onclick="umCancel()">Cancel</button>':''}</div></div>
 <h2>Users</h2><div class="card"><input placeholder="Search by name, ID or role" value="${lgEsc(umS().q)}" oninput="umS().q=this.value;$('#uml').innerHTML=umList()"></div>
 <div class="tw ot" id="uml" style="margin-top:12px">${umList()}</div>
 <h2>Housing workplaces</h2><div class="card"><div class="row"><div><label style="margin-top:0">New workplace</label><input id="wn2"></div><div><label style="margin-top:0">Daily target (optional)</label><input id="wt2" type="number" min="0"></div><div style="align-self:end"><button class="btn s" onclick="umAddW()">Add workplace</button></div></div></div>`};
function umMod(m){const f=umS().f;f.mods=f.mods.includes(m)?f.mods.filter(x=>x!=m):[...f.mods,m];if(!f.mods.includes('press'))f.pr=[];if(!f.mods.includes('house'))f.wp=[];draw()}
function umSub(k,v){const f=umS().f,all=k=='pr'?umPR():umHW().map(w=>w.id);
 if(v=='all')f[k]=all.every(x=>f[k].includes(x))?[]:[...all];else f[k]=f[k].includes(v)?f[k].filter(x=>x!=v):[...f[k],v];draw()}
function umRoleSet(v){const f=umS().f;f.role=v;if(v=='operator'||v=='supervisor'){f.mods=f.mods.filter(m=>m=='house');f.pr=[]}if(v!='hod')f.pr=[];if(v=='admin')f.wp=[];draw()}
function umEdit(id){const u=usr(id);if(!u)return;umS().f={id,name:u.name,role:umRoleOf(u),lang:u.lang||'en',mods:[...u.mods],pr:[...u.pr],wp:[...(S.op.asg[id]||[])],sa:u.sa};draw();$('#app').scrollTop=0}
function umCancel(){umS().f=umBlank();draw()}
function umSave(){const f=umS().f;if(!f.name.trim())return toast('Enter a name');
 run(async()=>{const b={name:f.name,role:f.role,lang:f.lang,mods:f.mods,pr:f.pr,wp:f.wp};
  if(f.id){await api('/api/um/save',{...b,id:f.id});S.um.f=umBlank();await load();draw();toast('Saved')}
  else{const j=await api('/api/um/create',b);S.um.f=umBlank();await load();draw();creds({id:j.id,ini:j.ini},j.password)}})}
function umAddW(){const n=$('#wn2').value.trim();if(!n)return toast('Enter a workplace name');run(async()=>{await api('/api/op/workplace',{dept:'Housing',name:n,target:$('#wt2').value});await load();draw()})}
function setLang(id,v){run(async()=>{await api('/api/users/lang',{id,lang:v});await load();draw()})}
function reset(id){const u=usr(id);ask('Reset the password of '+u.name+' to the default? They will be signed out on all devices.',()=>run(async()=>{const j=await api('/api/users/reset',{id});creds(usr(id),j.password)}),'Reset')}
function tog(id){run(async()=>{try{await api('/api/users/toggle',{id})}finally{await load();draw()}})}
function delU(id){const u=usr(id);if(!confirm('Delete '+u.name+' permanently? Their past entries stay. To only stop sign-in, untick Active instead.'))return;run(async()=>{await api('/api/users/delete',{id});await load();draw()})}