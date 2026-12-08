// User Management > Accounts (super admin only). One form creates or edits; list below with search. Server side: src/routes/um.js
const UM_MODS=[['press','Press Production'],['disp','Daily Dispatches'],['house','Housing Correction'],['mach','Machine Shop'],['found','Foundry Production'],['mnt','MNT (breakdowns only)']];
const umBlank=()=>({id:'',name:'',ph:'',role:'operator',lang:'en',mods:[],pr:[],wp:[],pm:{},boss:'',sa:0});
// Permission grid: per department (module) and resource; '*' = the whole department, including resources added later.
const UM_P=[['view','View'],['create','Create'],['edit','Edit'],['auth','Authorize'],['reject','Reject'],['report','Reports'],['master','Masters']];
const umRes=m=>m=='press'||m=='mnt'?umPR().map(p=>[p,p]):m=='disp'?['Industrial','Formwork','Commercial','BAL'].map(c=>[c,c]):S.op.wps.filter(w=>w.dept==({house:'Housing',mach:'Machine Shop',found:'Foundry'})[m]).map(w=>[String(w.id),lgEsc(w.name)]);
const umDef=(r,m)=>r=='admin'?UM_P.map(x=>x[0]).join(','):m=='mnt'?'view':r=='hod'?(m=='house'?'view,edit,auth,reject,report,master':'view,create,report'):r=='supervisor'&&m=='house'?'view,auth,reject':'';
const umRk=r=>({admin:3,hod:2,supervisor:1,operator:0})[r];
const umS=()=>S.um=S.um||{q:'',f:umBlank()};
const umRoleOf=u=>u.role=='admin'?'admin':u.role=='hod'?'hod':u.sup?'supervisor':'operator';
const umHW=()=>S.op.wps.filter(w=>w.dept=='Housing');
const umPR=()=>[...PID].sort((a,b)=>a.slice(1)-b.slice(1));
const umChip=(on,l,js)=>`<button type="button" class="oe-ch ${on?'on':''}" onclick="${js}">${l}</button>`;
const umAcc=u=>{if(u.role=='admin'&&u.mods.length==UM_MODS.length)return 'All modules';const a=[];if(u.mods.includes('press'))a.push('Press'+(u.pr.length?` (${u.pr.length==PID.length?'all':umPR().filter(p=>u.pr.includes(p)).join(', ')})`:''));if(u.mods.includes('disp'))a.push('Dispatches');
 if(u.mods.includes('house')){const n=(S.op.asg[u.id]||[]).length,t=umHW().length;a.push('Housing'+(n&&u.role!='admin'?` (${n==t?'all':n+' of '+t})`:''))}if(u.mods.includes('mach'))a.push('Machine Shop');if(u.mods.includes('found'))a.push('Foundry');if(u.mods.includes('mnt'))a.push('MNT');return a.join(', ')||'None'};
function umList(){const q=umS().q.trim().toLowerCase(),L=U.filter(u=>!q||(u.name+' '+u.id+' '+RL(u)).toLowerCase().includes(q));
 return `<table class="ot"><tr><th>Name</th><th>Role</th><th>Access</th><th>Language</th><th>Active</th><th></th></tr>${L.map(u=>`<tr><td><b>${u.name}</b><br><small>${u.id}</small></td><td>${RL(u)}</td><td>${umAcc(u)}</td><td><select onchange="setLang('${u.id}',this.value)"><option value="en">English</option><option value="hi" ${u.lang=='hi'?'selected':''}>हिन्दी</option></select></td><td><input type="checkbox" ${u.on?'checked':''} ${u.id==S.u.id?'disabled':''} onchange="tog('${u.id}')" aria-label="Active"></td><td><button class="btn s" onclick="umEdit('${u.id}')">Edit</button> <button class="btn s" onclick="reset('${u.id}')">Reset password</button>${u.sa||u.id==S.u.id?'':` <button class="btn s" onclick="delU('${u.id}')">Delete</button>`}</td></tr>`).join('')||'<tr><td colspan="6">No users found</td></tr>'}</table>`}
V.team=()=>{const f=umS().f,ed=!!f.id,ho=f.role=='hod',ad=f.role=='admin',hw=umHW(),ps=umPR(),allP=ps.every(p=>f.pr.includes(p)),allW=hw.length>0&&hw.every(w=>f.wp.includes(w.id));
 const mods=UM_MODS.filter(([m])=>ho||ad||m=='house').map(([m,l])=>{const on=f.mods.includes(m);
  const g=f.pm[m]||{},sub=!on?'':`<div class="tw ot" style="margin:8px 0 4px"><table class="ot"><tr><th>Resource</th>${UM_P.map(x=>`<th>${x[1]}</th>`).join('')}</tr>${[['*','<b>All</b> <small>(whole department)</small>'],...umRes(m)].map(([r,l])=>`<tr><td>${l}</td>${UM_P.map(([p])=>`<td style="text-align:center"><input type="checkbox" aria-label="${p}" ${String(g[r]||'').split(',').includes(p)?'checked':''} onchange="umP('${m}','${r}','${p}')"></td>`).join('')}</tr>`).join('')}</table></div>`;
  return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><label style="display:flex;gap:10px;align-items:center;margin:0;color:var(--ink);font-weight:700"><input type="checkbox" ${on?'checked':''} onchange="umMod('${m}')">${l}</label>${sub}</div>`}).join('');
 return `<h1>User management</h1><p class="sub">Create and edit accounts, modules and sub-access. Management accounts have access to every press and workplace in the modules ticked.</p>
 <div class="card"><b>${ed?'Edit account':'New account'}</b>
 <div class="row"><div><label>Full name</label><input value="${lgEsc(f.name)}" oninput="umS().f.name=this.value"></div>
 <div><label>Role</label><select ${f.sa?'disabled':''} onchange="umRoleSet(this.value)"><option value="admin" ${ad?'selected':''}>Management</option><option value="hod" ${ho?'selected':''}>HOD</option><option value="supervisor" ${f.role=='supervisor'?'selected':''}>Supervisor</option><option value="operator" ${f.role=='operator'?'selected':''}>Operator</option></select></div>
 <div><label>Phone</label><input type="tel" value="${lgEsc(f.ph||'')}" oninput="umS().f.ph=this.value"></div>
 <div><label>Language</label><select onchange="umS().f.lang=this.value"><option value="en">English</option><option value="hi" ${f.lang=='hi'?'selected':''}>हिन्दी</option></select></div></div>
 <div class="row"><div><label>Reports to</label><select onchange="umS().f.boss=this.value"><option value="">Nobody</option>${U.filter(x=>x.on&&x.id!=f.id&&RK[x.dg]>umRk(f.role)).map(x=>`<option value="${x.id}" ${x.id==f.boss?'selected':''}>${lgEsc(x.name)} (${RL(x)})</option>`).join('')}</select></div></div>
 <label>Departments and permissions${ho||ad?'':' (supervisors and operators work only in Housing Correction)'}</label>${mods}
 <p class="sub" style="margin-top:8px">All = the whole department, also resources added later. View = see everyone's entries (without it, only their own). Create = make entries. Edit = change other people's entries and authorized or locked ones, and undo an authorization. Authorize / Reject = approve entries when the department's approval rule is on. Reports = reports, dashboards and exports. Masters = targets, workplaces and master data.</p>
 <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="umSave()">${ed?'Save changes':'Create account'}</button>${ed?'<button class="btn s" onclick="umCancel()">Cancel</button>':''}</div></div>
 <h2>Users</h2><div class="card"><input placeholder="Search by name, ID or role" value="${lgEsc(umS().q)}" oninput="umS().q=this.value;$('#uml').innerHTML=umList()"></div>
 <div class="tw ot" id="uml" style="margin-top:12px">${umList()}</div>
 <h2>Housing workplaces</h2><div class="card"><div class="row"><div><label style="margin-top:0">New workplace</label><input id="wn2"></div><div><label style="margin-top:0">Daily target (optional)</label><input id="wt2" type="number" min="0"></div><div style="align-self:end"><button class="btn s" onclick="umAddW()">Add workplace</button></div></div></div>`};
function umMod(m){const f=umS().f;if(f.mods.includes(m)){f.mods=f.mods.filter(x=>x!=m);delete f.pm[m]}else{f.mods=[...f.mods,m];const d=umDef(f.role,m);f.pm[m]=d?{'*':d}:{}}draw()}
function umP(m,r,p){const f=umS().f,g=f.pm[m]=f.pm[m]||{},s=new Set(String(g[r]||'').split(',').filter(Boolean));s.has(p)?s.delete(p):s.add(p);if(s.size)g[r]=UM_P.map(x=>x[0]).filter(x=>s.has(x)).join(',');else delete g[r];draw()}
function umSub(k,v){const f=umS().f,all=k=='pr'?umPR():umHW().map(w=>w.id);
 if(v=='all')f[k]=all.every(x=>f[k].includes(x))?[]:[...all];else f[k]=f[k].includes(v)?f[k].filter(x=>x!=v):[...f[k],v];draw()}
function umRoleSet(v){const f=umS().f;f.role=v;if(v=='operator'||v=='supervisor'){f.mods=f.mods.filter(m=>m=='house');Object.keys(f.pm).forEach(m=>{if(m!='house')delete f.pm[m]})}
 f.mods.forEach(m=>{const g=f.pm[m]=v=='admin'?{}:(f.pm[m]||{}),d=umDef(v,m);if(d)g['*']=d;else delete g['*']});draw()}
function umEdit(id){const u=usr(id);if(!u)return;umS().f={id,name:u.name,ph:u.ph||'',role:umRoleOf(u),lang:u.lang||'en',mods:[...u.mods],pr:[...u.pr],wp:[...(S.op.asg[id]||[])],pm:JSON.parse(JSON.stringify(u.pm||{})),boss:u.boss||'',sa:u.sa};draw();$('#app').scrollTop=0}
function umCancel(){umS().f=umBlank();draw()}
function umSave(){const f=umS().f;if(!f.name.trim())return toast('Enter a name');
 run(async()=>{const b={name:f.name,phone:f.ph||'',role:f.role,lang:f.lang,mods:f.mods,boss:f.boss,perm:f.mods.flatMap(m=>Object.entries(f.pm[m]||{}).map(([r,p])=>[m,r,p]))};
  if(f.id){await api('/api/um/save',{...b,id:f.id});S.um.f=umBlank();await load();draw();toast('Saved')}
  else{const j=await api('/api/um/create',b);S.um.f=umBlank();await load();draw();creds({id:j.id,ini:j.ini},j.password)}})}
function umAddW(){const n=$('#wn2').value.trim();if(!n)return toast('Enter a workplace name');run(async()=>{await api('/api/op/workplace',{dept:'Housing',name:n,target:$('#wt2').value});await load();draw()})}
function setLang(id,v){run(async()=>{await api('/api/users/lang',{id,lang:v});await load();draw()})}
function reset(id){const u=usr(id);ask('Reset the password of '+u.name+' to the default? They will be signed out on all devices.',()=>run(async()=>{const j=await api('/api/users/reset',{id});creds(usr(id),j.password)}),'Reset')}
function tog(id){run(async()=>{try{await api('/api/users/toggle',{id})}finally{await load();draw()}})}
function delU(id){const u=usr(id);if(!confirm('Delete '+u.name+' permanently? Their past entries stay. To only stop sign-in, untick Active instead.'))return;run(async()=>{await api('/api/users/delete',{id});await load();draw()})}// Approval rules per department (super admin). Server: src/routes/appr.js (/api/rules), src/approval.js.
const RL_LV=[['supervisor','Supervisor'],['hod','HOD'],['management','Management']];
V.rules=()=>{S.rl=S.rl||JSON.parse(JSON.stringify(S.rules||{}));const R=m=>S.rl[m]=S.rl[m]||{req:0,levels:['supervisor'],strict:1};
 return `<h1>Approval rules</h1><p class="sub">For each department: whether entries need approval, who approves at each level (in order), and whether official reports count only authorized entries. Nobody can authorize their own entry; a rejection needs a reason; authorized entries are locked.</p>${UM_MODS.map(([m,l])=>{const r=R(m);
  return `<div class="card" style="margin-top:12px"><b>${l}</b>
  <label style="display:flex;gap:10px;align-items:center;color:var(--ink)"><input type="checkbox" ${r.req?'checked':''} onchange="rlSet('${m}','req',this.checked?1:0)">Approval required</label>
  ${r.req?`<div class="row">${r.levels.map((v,i)=>`<div><label>Level ${i+1} approver</label><select onchange="rlLv('${m}',${i},this.value)">${RL_LV.map(([k,t])=>`<option value="${k}" ${k==v?'selected':''}>${t} or above</option>`).join('')}</select></div>`).join('')}</div>
  <div style="margin-top:8px;display:flex;gap:8px">${r.levels.length<3?`<button class="btn s" onclick="rlLv('${m}',${r.levels.length},'hod')">Add level</button>`:''}${r.levels.length>1?`<button class="btn s" onclick="rlLv('${m}',-1)">Remove last level</button>`:''}</div>`:''}
  <label style="display:flex;gap:10px;align-items:center;color:var(--ink)"><input type="checkbox" ${r.strict?'checked':''} onchange="rlSet('${m}','strict',this.checked?1:0)">Official reports count only authorized entries (otherwise pending ones count too; rejected never count)</label>
  <button class="btn s" style="margin-top:12px" onclick="rlSave('${m}')">Save</button></div>`}).join('')}`};
function rlSet(m,k,v){S.rl[m][k]=v;draw()}
function rlLv(m,i,v){const L=S.rl[m].levels;if(i<0)L.pop();else L[i]=v;draw()}
function rlSave(m){const r=S.rl[m];run(async()=>{await api('/api/rules',{mod:m,req:r.req,levels:r.levels,strict:r.strict});await load();S.rl=null;draw();toast('Saved')})}
