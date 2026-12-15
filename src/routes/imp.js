'use strict';
// Imports (scrap containers). Part A = intimation: plant, supplier, material (+ document/photo), container no/size, BL/challan gross/net kg, port, vehicle, driver, detention.
// Part B = plant receipt: our weighbridge gross/tare + slip photo, seal/door photos, unloading photos/videos. Access: imp module, resource 'A' or 'B' ('*' = both).
// Files are on disk at MEDIA_DIR/imp/<YYYY>/c<id>/<file_id>.<ext> (+ <file_id>-t.jpg thumbnail), details in imp_media. Upload = start -> part (raw pieces, resumable) -> finish.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{pipeline,Transform}=require('stream');
const {q,q1,ex}=require('../db');const {now,today,audit,bad}=require('../util');const {has}=require('../access');const {route,rawRoute,send,SEC}=require('../router');const {notifyMgmt}=require('../push');const {MEDIA_DIR,MEDIA_MAX,CHUNK}=require('../config');
const D=/^\d{4}-\d{2}-\d{2}$/,PL=['Bhalwani','Supa'];
const hp=(u,r,p)=>has(u,'imp',r,p),seeAny=u=>{if(!['A','B'].some(r=>['view','create','edit','report'].some(p=>hp(u,r,p))))bad('No access to Imports',403)};
const cl=(v,n)=>String(v==null?'':v).trim().replace(/\s+/g,' ').slice(0,n);
const kg=(v,l)=>{const n=Math.round(+v);if(!(n>0)||n>2e5)bad('Enter '+l+' in kg');return n};
const cont=id=>{const c=q1('SELECT * FROM imp_cont WHERE id=?',+id);if(!c)bad('No such container',404);return c};
// Part A: own entry with create, anyone's with edit. Part B weights: create (first save / own) or edit. Photos in B slots: create or edit on B.
const canA=(u,c)=>hp(u,'A','edit')||hp(u,'A','create')&&(!c||c.a_by==u.id),canB=u=>hp(u,'B','create')||hp(u,'B','edit');
// Slots: part, allowed kinds (p photo, v video, d document). Received = weighbridge weights + at least one file in every B slot.
const SL={mat:['A','pd'],wb:['B','p'],seal:['B','p'],sealc:['B','p'],door1:['B','p'],door2:['B','p'],full:['B','pv'],u25:['B','pv'],u50:['B','pv'],u75:['B','pv'],empty:['B','pv']},BS=Object.keys(SL).filter(k=>SL[k][0]=='B');
const fcOf=ids=>{const o={};if(ids.length)q(`SELECT cont_id c,slot,COUNT(*) n FROM imp_media WHERE cont_id IN(${ids.map(()=>'?').join()}) GROUP BY cont_id,slot`,...ids).forEach(r=>(o[r.c]=o[r.c]||{})[r.slot]=r.n);return o};
const withSt=rows=>{const fc=fcOf(rows.map(r=>r.id));return rows.map(r=>{const f=fc[r.id]||{};return{...r,fc:f,nf:Object.values(f).reduce((a,b)=>a+b,0),st:!r.b_at?'Awaiting plant':BS.every(k=>f[k])?'Received':'Pending photos'}})};
const iso180=()=>new Date(Date.now()-180*864e5).toISOString().slice(0,10),COLS='id,date,plant,supplier,material,cont_no,size,bl_gross,bl_net,pol,veh,drv,det,det_last,a_by,wb_gross,wb_tare,b_date,b_by,b_at';
// ?open=1: every container not yet fully received. ?from&to: intimation dates (report). Plus picks for the form: my last 5 suppliers, known materials and ports.
route('GET','/api/imp/list','any',(u,b,res)=>{seeAny(u);let rows;
 if(res.query.get('open')){const d1=new Date(Date.now()+5.5*36e5-864e5).toISOString().slice(0,10);rows=withSt(q(`SELECT ${COLS} FROM imp_cont WHERE b_at IS NULL OR date>=? ORDER BY id DESC LIMIT 1000`,iso180())).filter(r=>r.st!='Received'||r.b_date>=d1)}
 else{const f=res.query.get('from')||today(),t=res.query.get('to')||f;if(!D.test(f)||!D.test(t))bad('Invalid dates');rows=withSt(q(`SELECT ${COLS} FROM imp_cont WHERE date BETWEEN ? AND ? ORDER BY date DESC,id DESC LIMIT 3000`,f,t))}
 const pick=c=>q(`SELECT ${c} s FROM imp_cont GROUP BY ${c} ORDER BY COUNT(*) DESC LIMIT 200`).map(r=>r.s);
 return{rows,mine:q('SELECT supplier s FROM imp_cont WHERE a_by=? GROUP BY supplier ORDER BY MAX(id) DESC LIMIT 5',u.id).map(r=>r.s),sup:pick('supplier'),mat:pick('material'),pol:pick('pol')}});
route('GET','/api/imp/one','any',(u,b,res)=>{seeAny(u);const c=cont(res.query.get('id'));return{c:withSt([c])[0],files:q('SELECT id,slot,kind,name,size,by,thumb IS NOT NULL t FROM imp_media WHERE cont_id=? ORDER BY id',c.id)}});
route('POST','/api/imp/a','any',(u,b)=>{const old=b.id?cont(b.id):null;if(!canA(u,old))bad(old?'You can change only your own intimations':'No access to Part A',403);
 const plant=PL.includes(b.plant)?b.plant:bad('Choose the plant'),sup=cl(b.supplier,80)||bad('Enter the supplier'),mat=cl(b.material,80)||bad('Enter the material type'),cn=cl(b.cont_no,15).toUpperCase().replace(/\s/g,'')||bad('Enter the container number');
 const size=[20,40].includes(+b.size)?+b.size:bad('Choose the container size'),g=kg(b.bl_gross,'the gross weight'),n=kg(b.bl_net,'the net weight');if(n>g)bad('Net weight cannot be more than gross weight');
 const pol=cl(b.pol,60)||bad('Enter the port of loading'),veh=cl(b.veh,15).toUpperCase()||bad('Enter the vehicle number'),drv=String(b.drv||'').replace(/\D/g,'');if(!/^\d{10}$/.test(drv))bad('Enter the 10-digit driver mobile number');
 const det=b.det?1:0,dl=det?String(b.det_last||''):null;if(det&&!D.test(dl))bad('Enter the last date of detention');
 let id=old&&old.id;if(old)ex('UPDATE imp_cont SET plant=?,supplier=?,material=?,cont_no=?,size=?,bl_gross=?,bl_net=?,pol=?,veh=?,drv=?,det=?,det_last=? WHERE id=?',plant,sup,mat,cn,size,g,n,pol,veh,drv,det,dl,id);
 else id=+ex('INSERT INTO imp_cont(date,plant,supplier,material,cont_no,size,bl_gross,bl_net,pol,veh,drv,det,det_last,a_by,a_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',today(),plant,sup,mat,cn,size,g,n,pol,veh,drv,det,dl,u.id,now()).lastInsertRowid;
 audit(u.id,`Import container ${old?'updated':'intimated'} #${id} ${cn} ${size}ft ${plant} ${sup} ${mat} BL ${g}/${n} kg${det?' detention till '+dl:''}`);
 if(!old)notifyMgmt(u,'imp','Container intimation',`${plant} · ${cn} ${size}ft · ${sup} · ${mat}${det?' · detention till '+dl:''}`,'ia'+id);return{ok:1,id}});
route('POST','/api/imp/b','any',(u,b)=>{const c=cont(b.id);if(!(hp(u,'B','edit')||hp(u,'B','create')&&(!c.b_by||c.b_by==u.id)))bad('No access to Part B',403);
 const g=kg(b.wb_gross,'the weighbridge gross weight'),t=kg(b.wb_tare,'the tare weight');if(t>=g)bad('Tare must be less than gross');
 ex('UPDATE imp_cont SET wb_gross=?,wb_tare=?,b_date=COALESCE(b_date,?),b_by=COALESCE(b_by,?),b_at=? WHERE id=?',g,t,today(),u.id,now(),c.id);
 audit(u.id,`Import container received #${c.id} ${c.cont_no} WB ${g}/${t} kg (net ${g-t}, BL net ${c.bl_net})`);
 if(!c.b_at)notifyMgmt(u,'imp','Container received',`${c.plant} · ${c.cont_no} · ${c.supplier} · net ${g-t} kg (BL ${c.bl_net} kg)`,'ib'+c.id);return{ok:1}});
route('POST','/api/imp/delete','any',(u,b)=>{const c=cont(b.id);if(!canA(u,c)||c.b_at&&!hp(u,'A','edit'))bad('You cannot delete this container',403);
 rmFiles(q('SELECT * FROM imp_media WHERE cont_id=?',c.id));ex('DELETE FROM imp_media WHERE cont_id=?',c.id);ex('DELETE FROM imp_cont WHERE id=?',c.id);audit(u.id,`Deleted import container #${c.id} ${c.cont_no} ${c.supplier}`);return{ok:1}});
// ---- files
const TMP=path.join(MEDIA_DIR,'tmp');fs.mkdirSync(TMP,{recursive:true});
const MT={'image/jpeg':['jpg',b=>b[0]==0xFF&&b[1]==0xD8&&b[2]==0xFF],'image/png':['png',b=>b.readUInt32BE(0)==0x89504E47],'image/webp':['webp',b=>b.toString('latin1',0,4)=='RIFF'&&b.toString('latin1',8,12)=='WEBP'],
 'video/mp4':['mp4',b=>b.toString('latin1',4,8)=='ftyp'],'video/quicktime':['mov',b=>b.toString('latin1',4,8)=='ftyp'],'video/webm':['webm',b=>b.readUInt32BE(0)==0x1A45DFA3],'application/pdf':['pdf',b=>b.toString('latin1',0,5)=='%PDF-']};
const kindOf=m=>m=='application/pdf'?'doc':m.startsWith('video/')?'video':'photo',free=()=>{const s=fs.statfsSync(MEDIA_DIR);return s.bavail*s.bsize},abs=p=>path.join(MEDIA_DIR,p);
const partF=uid=>path.join(TMP,uid+'.part'),busy=new Set();
const rmFiles=a=>{const ds=new Set();a.forEach(f=>{fs.rmSync(abs(f.path),{force:true});if(f.thumb)fs.rmSync(abs(f.thumb),{force:true});ds.add(path.dirname(abs(f.path)))});ds.forEach(d=>{try{fs.rmdirSync(d)}catch(e){}})};
const canSlot=(u,c,slot)=>{const s=SL[slot];if(!s)bad('Unknown photo slot');if(s[0]=='A'?!canA(u,c):!canB(u))bad('No access to add files here',403);return s};
const upOf=(u,uid)=>{const x=q1('SELECT * FROM imp_uploads WHERE uid=?',String(uid||''));if(!x||x.by!=u.id||!fs.existsSync(partF(x.uid)))bad('Upload not found. Please start again',404);canSlot(u,cont(x.imp_id),x.slot);return x};
const sweep=()=>{try{const old=Date.now()-864e5;q('SELECT uid FROM imp_uploads WHERE at<?',old).forEach(x=>fs.rmSync(partF(x.uid),{force:true}));ex('DELETE FROM imp_uploads WHERE at<?',old);
 fs.readdirSync(TMP).forEach(n=>{const f=path.join(TMP,n);if(fs.statSync(f).mtimeMs<old)fs.rmSync(f,{force:true})})}catch(e){console.error('Media tmp cleanup failed:',e.message)}};
sweep();const sw=setInterval(sweep,6*36e5);if(sw.unref)sw.unref();
if(free()<10*2**30)console.warn(`WARNING: only ${(free()/2**30).toFixed(1)} GB free on the media disk (${MEDIA_DIR})`);
route('POST','/api/imp/upload/start','any',(u,b)=>{const c=cont(b.imp_id),slot=String(b.slot||''),s=canSlot(u,c,slot),mime=String(b.mime||''),size=Math.floor(+b.size),name=cl(b.name,120)||'file';
 if(!MT[mime]||!s[1].includes(kindOf(mime)[0]))bad(s[1]=='p'?'Only photos here':s[1]=='pv'?'Only photos or videos here':'Only photos or PDF here');
 if(!(size>0))bad('Empty file');if(size>MEDIA_MAX[kindOf(mime)])bad(`File too large (max ${MEDIA_MAX[kindOf(mime)]/2**20} MB)`,413);
 if(free()<size+5*2**30)bad('The server disk is nearly full. Tell the admin',507);
 const uid=crypto.randomBytes(16).toString('hex');fs.writeFileSync(partF(uid),'');ex('INSERT INTO imp_uploads(uid,by,imp_id,name,mime,size,at,slot) VALUES(?,?,?,?,?,?,?,?)',uid,u.id,c.id,name,mime,size,Date.now(),slot);return{uid,chunk:CHUNK}});
route('GET','/api/imp/upload/status','any',(u,b,res)=>{const x=upOf(u,res.query.get('uid'));return{got:fs.statSync(partF(x.uid)).size,busy:busy.has(x.uid)?1:0}});
route('POST','/api/imp/upload/cancel','any',(u,b)=>{const x=q1('SELECT * FROM imp_uploads WHERE uid=? AND by=?',String(b.uid||''),u.id);if(x){fs.rmSync(partF(x.uid),{force:true});ex('DELETE FROM imp_uploads WHERE uid=?',x.uid)}return{ok:1}});
// One piece: streamed straight to disk at offset off (never held in memory). A failed piece is cut off again, so the client simply re-sends it.
rawRoute('POST','/api/imp/upload/part',(u,req,res,qs)=>{if(req.headers['x-dc-upload']!='1')bad('Upload header missing',403);if(!/^application\/octet-stream/i.test(req.headers['content-type']||''))bad('Binary upload only',415);
 const x=upOf(u,qs.get('uid')),f=partF(x.uid),got=fs.statSync(f).size,off=+qs.get('off');
 if(busy.has(x.uid)||off!==got){req.resume();return send(res,409,{error:'Wrong offset',got,busy:busy.has(x.uid)?1:0})}
 const max=Math.min(12*2**20,x.size-got),cl0=+req.headers['content-length'];if(cl0>max)bad('Piece too large',413);
 let n=0;busy.add(x.uid);ex('UPDATE imp_uploads SET at=? WHERE uid=?',Date.now(),x.uid);
 pipeline(req,new Transform({transform(c,e,cb){n+=c.length;cb(n>max?Object.assign(new Error('Piece too large'),{c:413}):null,c)}}),fs.createWriteStream(f,{flags:'r+',start:off}),err=>{
  if(err)try{fs.truncateSync(f,off)}catch(e){}busy.delete(x.uid);if(res.headersSent||res.destroyed)return;
  err?send(res,err.c||400,{error:err.c?err.message:'Upload interrupted',got:off},{Connection:'close'}):send(res,200,{got:off+n})})});
route('POST','/api/imp/upload/finish','any',(u,b)=>{const x=upOf(u,b.uid),f=partF(x.uid);if(busy.has(x.uid))bad('Upload still running',409);const c=cont(x.imp_id);
 if(fs.statSync(f).size!==x.size)bad('Upload incomplete',409);const hd=Buffer.alloc(16),fd=fs.openSync(f,'r');try{fs.readSync(fd,hd,0,16,0)}finally{fs.closeSync(fd)}
 const [ext,ok]=MT[x.mime];if(!ok(hd)){fs.rmSync(f,{force:true});ex('DELETE FROM imp_uploads WHERE uid=?',x.uid);bad('The file content does not match its type')}
 let th=null;const m=/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.thumb||''));if(m){th=Buffer.from(m[1],'base64');if(th.length>2e5||th[0]!=0xFF||th[1]!=0xD8)th=null}
 const id=+ex('INSERT INTO imp_media(cont_id,slot,kind,name,mime,size,path,by,at) VALUES(?,?,?,?,?,?,?,?,?)',c.id,x.slot,kindOf(x.mime),x.name,x.mime,x.size,'',u.id,now()).lastInsertRowid,dir=`imp/${c.date.slice(0,4)}/c${c.id}`,p=`${dir}/${id}.${ext}`,tp=th&&`${dir}/${id}-t.jpg`;
 try{fs.mkdirSync(abs(dir),{recursive:true});fs.renameSync(f,abs(p));if(th)fs.writeFileSync(abs(tp),th)}catch(err){ex('DELETE FROM imp_media WHERE id=?',id);throw err}
 ex('UPDATE imp_media SET path=?,thumb=? WHERE id=?',p,tp,id);ex('DELETE FROM imp_uploads WHERE uid=?',x.uid);audit(u.id,`Import container #${c.id} ${c.cont_no} ${x.slot} ${kindOf(x.mime)} added: ${x.name} (${x.size} bytes)`);
 return q1('SELECT id,slot,kind,name,size,by,thumb IS NOT NULL t FROM imp_media WHERE id=?',id)});
// Streams a file (or its thumbnail with t=1), with Range support so videos can be skipped through. No page CSP here, so the browser's PDF viewer works.
const {'Content-Security-Policy':_csp,...FH}=SEC;
rawRoute('GET','/api/imp/file',(u,req,res,qs)=>{const r=q1('SELECT * FROM imp_media WHERE id=?',+qs.get('id'));if(!r)bad('No such file',404);seeAny(u);
 const t=qs.get('t')=='1',fp=t?r.thumb&&abs(r.thumb):abs(r.path);let st;try{st=fs.statSync(fp)}catch(e){bad('File missing',404)}
 const nm=t?'thumb.jpg':r.name,h={'Content-Type':t?'image/jpeg':r.mime,'Accept-Ranges':'bytes','Cache-Control':'private, max-age=86400',...FH,'X-Content-Type-Options':'nosniff',
  'Content-Disposition':`${qs.get('dl')?'attachment':'inline'}; filename="${nm.replace(/[^\w.-]/g,'_')}"; filename*=UTF-8''${encodeURIComponent(nm)}`};
 let a=0,z=st.size-1,c=200;const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
 if(m&&(m[1]||m[2])){if(m[1]){a=+m[1];if(m[2])z=Math.min(+m[2],z)}else a=Math.max(0,st.size-m[2]);if(a>z||a>=st.size){res.writeHead(416,{'Content-Range':`bytes */${st.size}`,...SEC});return res.end()}c=206;h['Content-Range']=`bytes ${a}-${z}/${st.size}`}
 h['Content-Length']=z-a+1;res.writeHead(c,h);pipeline(fs.createReadStream(fp,{start:a,end:z}),res,()=>{})});
route('POST','/api/imp/file/delete','any',(u,b)=>{const r=q1('SELECT * FROM imp_media WHERE id=?',+b.id);if(!r)bad('No such file',404);const c=cont(r.cont_id),part=(SL[r.slot]||['B'])[0];
 if(!(hp(u,part,'edit')||r.by==u.id&&(part=='A'?canA(u,c):canB(u))))bad('You can delete only your own files',403);
 rmFiles([r]);ex('DELETE FROM imp_media WHERE id=?',r.id);audit(u.id,`Import container #${c.id} ${c.cont_no} ${r.slot} ${r.kind} deleted: ${r.name}`);return{ok:1}});
