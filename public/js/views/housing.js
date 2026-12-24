// Housing Correction: V.hw(id) = one screen per workplace. Fields per workplace come from HC (src/config.js, sent in /config.js); Ageing has its own charge form.
// Anyone not assigned to the workplace (HOD, admin, supervisor) gets a read-only review of the day with Authorize / Reject.
const hwHead=(w,note)=>`<h1>${w.name}</h1>${note||w.target!=null?`<p class="sub">${note||""}${w.target==null?"":" Daily target: "+w.target+" pcs."}</p>`:""}`;
const hwDS=()=>`<label style="margin-top:0">Date</label><input type="date" value="${S.od}" max="${TD}" onchange="S.od=this.value||TD;draw()"><div class="row"><div><label>Shift</label><select onchange="S.os=this.value;draw()"><option value="A" ${S.os=='A'?'selected':''}>Shift A (Day)</option><option value="B" ${S.os=='B'?'selected':''}>Shift B (Night)</option></select></div>
 <div><label>Work</label><div class="oe-chs">${[[0,'Regular'],[1,'OT']].map(([k,l])=>`<button type="button" class="oe-ch ${(S.ot||0)==k?'on':''}" onclick="S.ot=${k};draw()">${l}</button>`).join('')}</div></div></div>`;
// Machines an operator/supervisor may use here: the ones assigned to them (none assigned = all).
const hwMs=w=>{const my=w.m.filter(m=>(S.op.mm||[]).includes(m.id));return S.u.role=='operator'&&my.length?my:w.m};
const hwMc=(w,d)=>{const ms=hwMs(w);if(ms.length&&!ms.some(m=>m.id==S.om))S.om=ms[0].id;return ms.length?`<label>Machine</label><select onchange="S.om=+this.value;draw()" ${d||''}>${ms.map(m=>`<option value="${m.id}" ${m.id==S.om?'selected':''}>${m.name}</option>`).join('')}</select>`:''};
const hwCur=(w,mc)=>S.op.ents.find(e=>e.op==S.u.id&&e.date==S.od&&e.shift==S.os&&(e.ot||0)==(S.ot||0)&&e.wp==w.id&&e.mc==mc);
const hcSecO=v=>'<option value="">Select</option>'+(S.op.sec||[]).map(([c,n])=>`<option value="${c}|${n}" ${c+'|'+n==v?'selected':''}>${c} · ${n} mm</option>`).join('');
const hcU=r=>+String(r.sec||'').split('|')[1]||0,hcPb=r=>hcU(r)&&+r.cl?Math.floor(+r.cl/hcU(r)):0,
 hcNok=(F,r)=>F.rs&&r.p=='R'?F.rs.reduce((a,[k])=>a+(+(r.rs||{})[k]||0),0):+r.nok||0,hcOut=(F,r)=>r.p=='R'&&F.R.includes('pb')?(+r.ok||0)*hcPb(r):+r.ok||0;
// ---- correction form (Flatness, Cutting, Press Brake, Hydraulic Press, Hand Press, Twist)
function hcInit(w,mc){const k=[S.od,S.os,S.ot||0,w.id,mc].join('|');if(S.hc&&S.hc.k==k)return;const cur=hwCur(w,mc),F=HCF[w.name];
 const rs=cur?(S.op.hr||[]).filter(r=>r.e==cur.id).map(r=>({p:r.p,sec:r.sec+'|'+r.unit,cl:r.cl||'',wt:r.wt||'',fl:r.cl||'',tl:r.tl||'',ok:r.ok,nok:r.nok,rs:JSON.parse(r.rs||'{}'),note:r.note||''})):[];
 S.hc={k,rows:rs.length?rs:[hcBlank('R')]};if(F.W&&!S.hc.rows.some(r=>r.p=='W'))S.hc.rows.push(hcBlank('W'))}
const hcBlank=p=>({p,sec:'',cl:'',wt:'',fl:'',tl:'',ok:'',nok:'',rs:{},note:''});
const hcRow=(w,F,r,i,d)=>{const f=r.p=='W'?F.WF:F.R,n=(k,l,st)=>`<div><label>${l}</label><input type="number" min="0" step="${st||1}" inputmode="decimal" value="${r[k]}" oninput="hcSet(${i},'${k}',this.value)" ${d}></div>`,
 sh=(l,v,id)=>`<div><label>${l}</label><b ${id?`id="${id}"`:''} style="display:block;padding-top:9px">${v}</b></div>`;
 const c=f.map(k=>k=='sec'?`<div><label>Section no</label><select onchange="hcSet(${i},'sec',this.value,1)" ${d}>${hcSecO(r.sec)}</select></div>`
  :k=='cl'?`<div><label>Full length (mm)</label><select onchange="hcSet(${i},'cl',this.value,1)" ${d}><option value="">Select</option>${(S.op.hlen||[]).map(x=>`<option ${x==r.cl?'selected':''}>${x}</option>`).join('')}</select></div>`
  :k=='pb'?sh('Pcs per bar',hcPb(r)||'-'):k=='tc'?sh('Target cut length',hcU(r)?hcU(r)+' mm':'-'):k=='wt'?n('wt','Weight per pc (kg)','any'):k=='fl'?n('fl','From length (mm)','any'):k=='tl'?n('tl','To length (mm)','any'):'').join('');
 const rz=F.rs&&r.p=='R';
 return `<div class="card hc-r"><div class="hc-g">${c}${n('ok',r.p=='R'&&f.includes('pb')?'OK pcs (full bars)':'OK pcs')}${rz?'':n('nok','Not OK pcs')}${sh('Total pcs',(+r.ok||0)+hcNok(F,r),'hct'+i)}${r.p=='R'&&f.includes('pb')?sh('Final OK pcs',hcOut(F,r),'hcf'+i):''}</div>
 ${rz?`<label>Not OK pcs by reason</label><div class="hc-g">${F.rs.map(([k,t])=>`<div><label>${k} <small>(${t=='W'?'rework':'rejection'})</small></label><input type="number" min="0" step="1" inputmode="numeric" value="${r.rs[k]||''}" oninput="hcRs(${i},'${k}',this.value)" ${d}></div>`).join('')}</div>${F.rs.some(x=>x[0]=='Others')?`<label>Reason for Others</label><input maxlength="200" value="${lgEsc(r.note)}" oninput="S.hc.rows[${i}].note=this.value" ${d}>`:''}`:''}
 ${d?'':`<button class="btn s" style="margin-top:8px" onclick="hcDel(${i})">Remove row</button>`}</div>`};
const hcTot=F=>S.hc.rows.reduce((a,r)=>a+hcOut(F,r),0);
const hcForm=w=>{const F=HCF[w.name],mc=w.m.length?(hwMc(w),S.om):0;hcInit(w,mc);const cur=hwCur(w,mc),lk=cur&&cur.st=='authorized',d=lk?'disabled':'',my=S.op.ents.filter(e=>e.op==S.u.id&&e.wp==w.id).slice(0,14);
 const part=(p,t)=>`<h2>${t}</h2>${S.hc.rows.map((r,i)=>r.p==p?hcRow(w,F,r,i,d):'').join('')}${lk?'':`<button class="btn s" onclick="hcAdd('${p}')">Add row</button>`}`;
 return `${hwHead(w,F.R.includes('pb')?'Pcs per bar = full length divided by section length. Output counts OK full bars times pcs per bar.':'')}<div class="card">${hwDS()}${hwMc(w,d)}</div>
 ${part('R','Regular work')}${F.W?part('W',F.W):''}
 <div class="card" style="margin-top:12px"><b>Output (OK pcs): <span id="hco">${hcTot(F)}</span></b>${w.target==null?'':' <small>Target '+w.target+' pcs</small>'}${cur?' '+apBadge('house',cur):''}
 ${lk?'<p class="sub">This entry is authorized and locked.</p>':`<button class="btn w" style="margin-top:12px" onclick="hcSave(${w.id})">${cur?'Update entry':'Submit entry'}</button><p class="sub">Supervisor authorization is required after you submit.</p>`}</div>
 <h2>My recent entries</h2>${opTable(my,false)}`};
function hcSet(i,k,v,re){S.hc.rows[i][k]=v;if(re)return draw();hcUpd(i)}
function hcRs(i,k,v){S.hc.rows[i].rs[k]=v;hcUpd(i)}
function hcUpd(i){const w=wpOf(S.ow),F=HCF[w.name],r=S.hc.rows[i],t=$('#hct'+i),f=$('#hcf'+i),o=$('#hco');if(t)t.textContent=(+r.ok||0)+hcNok(F,r);if(f)f.textContent=hcOut(F,r);if(o)o.textContent=hcTot(F)}
function hcAdd(p){S.hc.rows.push(hcBlank(p));draw()}
function hcDel(i){const p=S.hc.rows[i].p;S.hc.rows.splice(i,1);if(!S.hc.rows.some(r=>r.p==p)&&p=='R')S.hc.rows.push(hcBlank('R'));draw()}
function hcSave(wp){const w=wpOf(wp),rs=S.hc.rows.filter(r=>r.sec||r.ok!==''||r.nok!==''||Object.values(r.rs).some(Boolean)||r.fl!==''||r.tl!=='');if(!rs.length)return toast('Add at least one row');
 if(rs.some(r=>!r.sec))return toast('Choose the section in every row');if(rs.some(r=>!((+r.ok||0)+hcNok(HCF[w.name],r)>0)))return toast('Enter OK or Not OK pcs in every row');
 run(async()=>{const j=await api('/api/hc/entry',{date:S.od,shift:S.os,ot:S.ot||0,wp,mc:w.m.length?S.om:0,rows:rs});S.hc=null;await load();toast('Entry saved: '+j.total+' pcs');draw()})}
// Old Flatness rows (before the new form) stay viewable.
const ffTable=fr=>`<div class="tw ot"><table class="ot"><tr><th>Shift</th><th>By</th><th>Section</th><th>C/L</th><th>PCS</th><th>WT/PC</th><th>O/P</th><th>Final pcs</th></tr>${fr.map(r=>`<tr><td>${r.shift}</td><td><small>${opIni(r.op)}</small></td><td>${r.sec} (${r.unit})</td><td>${r.cl}</td><td>${r.pcs}</td><td>${r.wt||'-'}</td><td>${r.opv||'-'}</td><td><b>${r.fin}</b></td></tr>`).join('')||'<tr><td colspan="8">No rows</td></tr>'}</table></div>`;
// Row details of entries, for review.
const hcTable=es=>{const E=Object.fromEntries(es.map(e=>[e.id,e])),R=(S.op.hr||[]).filter(r=>E[r.e]);if(!R.length)return '';
 return `<h2>Row details</h2>`+dtT('hct',[['sh','Shift'],['by','By'],['wp','Workplace'],['p','Work'],['sec','Section'],['len','Length'],['pb','Pcs/bar'],['wt','Wt/pc'],['ok','OK'],['nok','Not OK'],['rs','Reasons']],R.map(r=>{const e=E[r.e],w=wpOf(e.wp),F=HCF[w&&w.name]||{},rs=JSON.parse(r.rs||'{}'),
  len=r.p=='W'&&F.WF&&F.WF.includes('fl')?r.cl+' → '+r.tl:r.cl?r.cl+(r.tl?' → '+r.tl:''):'-',rt=Object.entries(rs).map(([k,v])=>k+' '+v).join(', ')+(r.note?' · '+r.note:'');
  return{w:['rs'],s:{sh:e.shift+(e.ot?' OT':''),by:opIni(e.op),wp:w?w.name:'-',p:r.p=='W'?F.W||'Rework':'Regular',sec:r.sec+' · '+r.unit,len,pb:r.pb||0,wt:r.wt||0,ok:r.ok,nok:r.nok||0,rs:rt},h:{by:`<small>${opIni(e.op)}</small>`,pb:r.pb||'-',wt:r.wt||'-',ok:`<b>${r.ok}</b>`,nok:r.nok||'-',rs:`<small>${lgEsc(rt)}</small>`}}}))};
// ---- Ageing charge
const agF=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+' '+s.slice(11,16):'-',agAdd=(s,h)=>{if(!s)return '';const d=new Date(s);d.setMinutes(d.getMinutes()+Math.round(h*60));return iso(d)+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')},
 agHm=m=>m>0?Math.floor(m/60)+'h '+String(Math.round(m%60)).padStart(2,'0')+'m':'-',agSet=a=>a?`${a.temp} °C ± ${a.rng}, ${a.hrs} h`:'-',
 agWpc=r=>{const c=String(r.sec||'').split('|')[0],k=((S.op.secwt||[]).find(x=>x.sec==c)||{}).kgm;return k&&+r.cl?Math.round(k*+r.cl)/1000:0};
const agBlank=()=>({id:0,oven:'',aset:'',mno:'',mat:[{sec:'',cl:'',pcs:'',racks:''}],start_at:'',t_empty:'',t_load:'',reach_at:'',soak1:'',soak2:'',xh:'',xr:'',out_at:''});
const agMine=(w,a)=>hasP('house',w.id,'edit')||((w.mine&&S.u.role=='operator'||S.u.role=='admin')&&a.st!='authorized');
const agTable=(L,w)=>{const nx=a=>L.concat(S.op.ag||[]).filter(b=>b.oven==a.oven&&b.start_at>a.start_at).sort((x,y)=>x.start_at.localeCompare(y.start_at))[0];
 return dtT('agt',[['cno','Charge no'],['ov','Oven'],['d','Date'],['m','Material'],['set','Set'],['sa','Start'],['ra','Temp reached'],['pl','Out (plan)'],['oa','Out (actual)'],['xh','Extra'],['cy','Cycle'],['by','By'],['st','Status'],['x','']],L.map(a=>{const n=nx(a),pl=a.reach_at?agAdd(a.reach_at,(+a.set_hrs||0)+(+a.xh||0)):'',ww=w||wpOf(a.wp),cy=n?(new Date(n.start_at)-new Date(a.start_at))/6e4:0;
  return{s:{cno:a.cno+(a.mno?' '+a.mno:''),ov:a.oven,d:a.date+' '+a.shift+(a.ot?' OT':''),m:a.pcs,set:agSet({temp:a.set_temp,rng:a.set_rng,hrs:a.set_hrs}),sa:a.start_at,ra:a.reach_at||'',pl,oa:a.out_at||'',xh:+a.xh||0,cy,by:opIni(a.operator),st:a.st,x:''},
   h:{cno:`<b>${a.cno}</b>${a.mno?` <small>${lgEsc(a.mno)}</small>`:''}`,d:`${fd(a.date)} · ${a.shift}${a.ot?' OT':''}`,m:`${a.pcs} pcs${a.wt?' · '+a.wt+' kg':''}`,sa:agF(a.start_at),ra:agF(a.reach_at),pl:agF(pl),oa:a.out_at?agF(a.out_at):'<small>open</small>',xh:a.xh?a.xh+' h · '+a.xr:'-',cy:agHm(cy),by:`<small>${opIni(a.operator)}</small>`,
    st:apBadge('house',a)+apBtns('house',a.wp,'ag:'+a.id,{...a,owner:a.operator}),x:ww&&agMine(ww,a)?`<button class="btn s" onclick="agEdit(${a.id})">Edit</button>`:''}}}))};
const agForm=w=>{S.ow=w.id;const g=S.ag=S.ag||agBlank(),o=g.id&&(S.op.ag||[]).find(a=>a.id==g.id),st=(S.op.aset||[]).find(a=>a.id==g.aset),pcs=g.mat.reduce((a,r)=>a+(+r.pcs||0),0),wt=R2(g.mat.reduce((a,r)=>a+(+r.pcs||0)*agWpc(r),0)),
 n=(k,l,st2)=>`<div><label>${l}</label><input type="number" step="${st2||'any'}" inputmode="decimal" value="${g[k]}" oninput="S.ag.${k}=this.value"></div>`,t=(k,l)=>`<div><label>${l}</label><input type="datetime-local" value="${g[k]}" onchange="S.ag.${k}=this.value;draw()"></div>`,
 pl=g.reach_at&&st?agAdd(g.reach_at,st.hrs+(+g.xh||0)):'',L=(S.op.ag||[]).filter(a=>a.wp==w.id).slice(0,30);
 return `${hwHead(w,'One charge per oven load. The charge no is generated on save. Fill the out time when the charge comes out (any Ageing operator can).')}<div class="card">${hwDS()}</div>
 <div class="card" style="margin-top:12px"><h2 style="margin-top:0">${g.id?'Edit charge '+(o?o.cno:''):'New ageing charge'}</h2>
 <label>Oven</label><div class="oe-chs">${hwMs(w).map(m=>m.name).map(x=>`<button type="button" class="oe-ch ${x==g.oven?'on':''}" ${g.id?'disabled':''} data-v="${lgEsc(x)}" onclick="S.ag.oven=this.dataset.v;draw()">${x}</button>`).join('')}</div>
 <div class="row"><div><label>Ageing charge no</label><b style="display:block;padding-top:9px">${o?o.cno:g.oven?'QA/AG/'+g.oven+'/… (on save)':'Choose the oven'}</b></div><div><label>Manual charge no (optional)</label><input maxlength="40" value="${lgEsc(g.mno)}" oninput="S.ag.mno=this.value"></div>
 <div><label>Set temperature and time</label><select onchange="S.ag.aset=+this.value;draw()"><option value="">Select</option>${(S.op.aset||[]).map(a=>`<option value="${a.id}" ${a.id==g.aset?'selected':''}>${agSet(a)}</option>`).join('')}</select>${(S.op.aset||[]).length?'':'<small>Ask the HOD to add it in Operators, Housing masters.</small>'}</div></div>
 <h2>Material details</h2>${g.mat.map((r,i)=>`<div class="card hc-r"><div class="hc-g"><div><label>Section no</label><select onchange="S.ag.mat[${i}].sec=this.value;draw()">${hcSecO(r.sec)}</select></div>
  <div><label>Cut length (mm)</label><input type="number" min="0" step="any" list="aglen" value="${r.cl}" onchange="S.ag.mat[${i}].cl=this.value;draw()"></div><div><label>No of pcs</label><input type="number" min="0" step="1" inputmode="numeric" value="${r.pcs}" onchange="S.ag.mat[${i}].pcs=this.value;draw()"></div>
  <div><label>No of racks</label><input type="number" min="0" step="1" inputmode="numeric" value="${r.racks}" oninput="S.ag.mat[${i}].racks=this.value"></div><div><label>Weight per pc (kg)</label><b style="display:block;padding-top:9px">${agWpc(r)||'-'}</b></div></div>
  ${g.mat.length>1?`<button class="btn s" style="margin-top:8px" onclick="S.ag.mat.splice(${i},1);draw()">Remove row</button>`:''}</div>`).join('')}<datalist id="aglen">${(S.op.hlen||[]).map(x=>`<option value="${x}">`).join('')}</datalist>
 <button class="btn s" onclick="S.ag.mat.push({sec:'',cl:'',pcs:'',racks:''});draw()">Add material row</button><p><b>Total ${pcs} pcs · approx ${wt||'-'} kg</b> <small>(weight from section kg per metre in Housing masters)</small></p>
 <h2>Ageing cycle</h2><div class="hc-g">${t('start_at','Ageing start time')}${n('t_empty','Temp when empty (°C)')}${n('t_load','Temp after loading (°C)')}${t('reach_at','Time temperature reached')}
 <div><label>Soaking time (set)</label><b style="display:block;padding-top:9px">${st?st.hrs+' h':'-'}</b></div>${n('soak1','Zone 1 soaking (h)')}${n('soak2','Zone 2 soaking (h)')}
 <div><label>Extra hours</label><input type="number" min="0" step="any" inputmode="decimal" value="${g.xh}" onchange="S.ag.xh=this.value;draw()"></div>
 ${+g.xh?`<div><label>Reason for extra hours</label><select onchange="S.ag.xr=this.value"><option value="">Select</option>${XR.map(x=>`<option ${x==g.xr?'selected':''}>${x}</option>`).join('')}</select></div>`:''}
 <div><label>Out time (as per charge)</label><b style="display:block;padding-top:9px">${agF(pl)}</b></div>${t('out_at','Actual out time')}</div>
 <button class="btn w" style="margin-top:14px" onclick="agSave()">${g.id?'Update charge':'Save charge'}</button>${g.id?`<button class="btn s w" style="margin-top:8px" onclick="S.ag=null;draw()">Cancel edit</button><button class="btn s w" style="margin-top:8px;color:var(--r)" onclick="agDel(${g.id})">Delete</button>`:''}<p class="sub">Supervisor authorization is required.</p></div>
 <h2>Ageing charges</h2>${agTable(L,w)}`};
function agEdit(id){const a=(S.op.ag||[]).find(x=>x.id==id);if(!a)return;S.od=a.date;S.os=a.shift;S.ot=a.ot;
 S.ag={id,oven:a.oven,aset:((S.op.aset||[]).find(x=>x.temp==a.set_temp&&x.rng==a.set_rng&&x.hrs==a.set_hrs)||{}).id||'',mno:a.mno||'',mat:JSON.parse(a.mat).map(r=>({sec:r.sec+'|'+r.unit,cl:r.cl,pcs:r.pcs,racks:r.racks||''})),
  ...Object.fromEntries(['start_at','t_empty','t_load','reach_at','soak1','soak2','xh','xr','out_at'].map(k=>[k,a[k]==null?'':a[k]]))};if(!S.ag.xh)S.ag.xh='';draw();$('#app').scrollTop=0}
function agSave(){const g=S.ag;if(!g.oven)return toast('Choose the oven');if(!g.aset)return toast('Choose the set temperature and time');if(g.mat.some(r=>!r.sec||!(+r.cl>0)||!(+r.pcs>0)))return toast('Enter section, cut length and pcs in every material row');
 if(!g.start_at)return toast('Enter the ageing start time');if(+g.xh&&!g.xr)return toast('Choose the reason for the extra hours');
 run(async()=>{const j=await api('/api/hc/age',{...g,wp:S.ow,date:S.od,shift:S.os,ot:S.ot||0});S.ag=null;await load();toast('Charge saved: '+j.cno);draw()})}
function agDel(id){ask('Delete this ageing charge?',()=>run(async()=>{await api('/api/hc/age/del',{id});S.ag=null;await load();draw()}),'Delete')}
// ---- non-standard workplaces: plain shift output
const genForm=w=>{S.ow=w.id;const mc=w.m.length?(hwMc(w),S.om):0,cur=hwCur(w,mc),lk=cur&&cur.st=='authorized',my=S.op.ents.filter(e=>e.op==S.u.id&&e.wp==w.id).slice(0,14);
 return `${hwHead(w)}<div class="card">${hwDS()}${hwMc(w)}
 <label>Actual output (pcs)</label><input id="oa" type="number" min="0" step="1" inputmode="numeric" placeholder="0" value="${cur?cur.actual:''}" ${lk?'disabled':''}>
 ${lk?'<p class="sub">This entry is authorized and locked.</p>':`<button class="btn w" style="margin-top:12px" onclick="saveO()">${cur?'Update entry':'Submit entry'}</button>`}</div><h2>My recent entries</h2>${opTable(my,false)}`};
const hwReview=w=>{const es=S.op.ents.filter(e=>e.wp==w.id&&e.date==S.od),fr=(S.op.fr||[]).filter(r=>r.wp==w.id&&r.date==S.od);
 if(w.name=='Ageing')return `${hwHead(w,'Ageing charges. Authorize or reject each charge.')}<h2>Ageing charges</h2>${agTable((S.op.ag||[]).filter(a=>a.wp==w.id).slice(0,60),w)}`;
 return `${hwHead(w,'Entries for the selected day.')}<div class="card"><label style="margin-top:0">Date</label><input type="date" value="${S.od}" max="${TD}" onchange="S.od=this.value||TD;draw()"></div><h2>Entries</h2>${opTable(es,true)}${hcTable(es)}${fr.length?`<h2>Flatness rows (old form)</h2>${ffTable(fr)}`:''}`};
V.hw=id=>{const w=wpOf(id);S.od=S.od||TD;S.os=S.os||'A';
 if(!w)return `<h1>Housing Correction</h1><p class="sub">${S.u.role=='operator'?'No workplace is assigned to you yet. Ask your HOD to assign one.':'No workplaces yet. Add them in User Management, Operators.'}</p>`;
 // Operators: entry on their machines. Supervisors (on their machines), HODs and Management: Entry / Review switch. Anyone else: review.
 const ad=S.u.role=='admin'||S.u.role=='hod',op=S.u.role=='operator'&&w.mine,sw=ad||(op&&S.u.sup),tg=sw?`<div class="oe-chs" style="margin-bottom:8px">${[['e','Entry'],['r','Review']].map(([k,l])=>`<button type="button" class="oe-ch ${(S.hv||'e')==k?'on':''}" onclick="S.hv='${k}';draw()">${l}</button>`).join('')}</div>`:'';
 if(!(op||ad)||(sw&&S.hv=='r'))return tg+hwReview(w);S.ow=w.id;return tg+(w.name=='Ageing'?agForm(w):HCF[w.name]?hcForm(w):genForm(w))};
// Dashboard: output against target per workplace for the chosen period, day by day, and entries still waiting for approval.
V.hdash=()=>{const n=S.hn=S.hn||7,fr=iso(Date.now()-(n-1)*864e5),E=S.op.ents.filter(e=>e.date>=fr&&e.date<=TD),C=E.filter(e=>cnt('house',e.st)),sm=L=>L.reduce((a,e)=>a+e.actual,0);
 const ch=[[1,'Today'],[7,'7 days'],[30,'30 days']].map(([k,l])=>`<button type="button" class="oe-ch ${n==k?'on':''}" onclick="S.hn=${k};draw()">${l}</button>`).join('');
 const kp=(l,v)=>`<div class="card"><small class="sub">${l}</small><div style="font-weight:700;font-size:22px">${v}</div></div>`,pc=(a,t)=>t?Math.round(a/t*100)+'%':'-';
 const wr=S.op.wps.map(w=>{const L=C.filter(e=>e.wp==w.id),d=new Set(L.map(e=>e.date)).size,t=w.target==null?0:w.target*d;return{w,a:sm(L),t,d}}),ta=sm(C),tt=wr.reduce((a,r)=>a+r.t,0),pd=E.filter(e=>e.st=='pending'),pa=(S.op.ag||[]).filter(a=>a.st=='pending');
 const days=[...new Set(C.map(e=>e.date))].sort().reverse();
 return `<h1>Dashboard · Housing Correction</h1><div class="card"><div style="display:flex;gap:6px;flex-wrap:wrap">${ch}</div></div>
 <div class="grid">${kp('Output (pcs)',ta)}${kp('Target (pcs)',tt||'-')}${kp('Achieved',pc(ta,tt))}${kp('Entries',C.length)}${kp('Waiting approval',pd.length+pa.length)}</div>
 <div class="card"><h2 style="margin-top:0">By workplace</h2><div class="tw"><table><tr><th>Workplace</th><th>Days worked</th><th>Output</th><th>Target</th><th>Achieved</th></tr>${wr.map(r=>`<tr><td>${r.w.name}</td><td>${r.d}</td><td>${r.a}</td><td>${r.t||'-'}</td><td>${pc(r.a,r.t)}</td></tr>`).join('')||'<tr><td colspan="5">No workplaces</td></tr>'}</table></div></div>
 <div class="card"><h2 style="margin-top:0">Day by day</h2>${days.length?`<div class="tw"><table><tr><th>Date</th><th>Output</th><th>Entries</th></tr>${days.map(d=>{const L=C.filter(e=>e.date==d);return `<tr><td>${fd(d)}</td><td>${sm(L)}</td><td>${L.length}</td></tr>`}).join('')}</table></div>`:'<p class="sub" style="margin:0">Nothing counted in this period.</p>'}</div>
 <h2>Waiting approval</h2>${opTable(pd,true)}${pa.length?`<h2>Ageing charges waiting approval</h2>${agTable(pa)}`:''}`};
