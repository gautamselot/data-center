'use strict';
// Imports: register of imported goods received (date, location, supplier, material, qty, invoice no, BL/BE no). Access: imp module, resource '*'. View/report = everyone's rows; create only = own rows.
const {q,q1,ex}=require('../db');const {now,today,audit,bad}=require('../util');const {has}=require('../access');const {route,rawRoute,send,SEC}=require('../router');const fs=require('fs'),path=require('path'),crypto=require('crypto'),{pipeline,Transform}=require('stream');const {MEDIA_DIR,MEDIA_MAX,CHUNK}=require('../config');const {notifyMgmt}=require('../push');
const D=/^\d{4}-\d{2}-\d{2}$/,LOC=['Bhalwani','Supa'],UN=['kg','MT','pcs'];
const hp=(u,p)=>has(u,'imp','*',p),ck=(u,...ps)=>{if(!ps.some(p=>hp(u,p)))bad('No access to Imports',403)};
const dt=s=>{s=String(s||'');if(!D.test(s)||s>today())bad('Invalid or future date');return s};
const cl=(v,n)=>String(v==null?'':v).trim().replace(/\s+/g,' ').slice(0,n);
// Someone else's entry can be changed only with the edit permission.
const own=(u,id)=>{const r=q1('SELECT * FROM imp_entries WHERE id=?',+id);if(!r)bad('No such entry',404);if(r.entered_by!=u.id&&!hp(u,'edit'))bad('You can change only your own entries',403);return r};
route('GET','/api/imp/list','any',(u,b,res)=>{ck(u,'view','report','create');const f=res.query.get('from')||today(),t=res.query.get('to')||f;if(!D.test(f)||!D.test(t))bad('Invalid dates');const all=hp(u,'view')||hp(u,'report');
 const rows=q('SELECT id,date,loc,supplier,material,qty,unit,inv,bl,remark,entered_by who,(SELECT COUNT(*) FROM imp_files WHERE imp_id=e.id) nf FROM imp_entries e WHERE date BETWEEN ? AND ? ORDER BY date DESC,id DESC LIMIT 3000',f,t).filter(r=>all||r.who==u.id),ids=new Set(rows.map(r=>r.id));
 return{rows,files:res.query.get('f')?q('SELECT f.id,f.imp_id,f.kind,f.name,f.size,f.thumb IS NOT NULL t FROM imp_files f JOIN imp_entries e ON e.id=f.imp_id WHERE e.date BETWEEN ? AND ? ORDER BY f.id',f,t).filter(x=>ids.has(x.imp_id)):undefined,
  sup:q('SELECT supplier s FROM imp_entries GROUP BY supplier ORDER BY COUNT(*) DESC LIMIT 200').map(r=>r.s),mat:q('SELECT material s FROM imp_entries GROUP BY material ORDER BY COUNT(*) DESC LIMIT 200').map(r=>r.s)}});
route('POST','/api/imp/save','any',(u,b)=>{ck(u,'create');const date=dt(b.date),loc=b.loc;if(!LOC.includes(loc))bad('Choose the location');
 const sup=cl(b.supplier,80),mat=cl(b.material,80),qty=+b.qty,unit=UN.includes(b.unit)?b.unit:'kg';if(!sup)bad('Enter the supplier');if(!mat)bad('Enter the material');if(!isFinite(qty)||qty<=0)bad('Enter the quantity');
 const inv=cl(b.inv,40)||null,bl=cl(b.bl,40)||null,rm=cl(b.remark,200)||null;
 if(b.id){own(u,b.id);ex('UPDATE imp_entries SET date=?,loc=?,supplier=?,material=?,qty=?,unit=?,inv=?,bl=?,remark=?,entered_at=? WHERE id=?',date,loc,sup,mat,qty,unit,inv,bl,rm,now(),+b.id)}
 else b.id=ex('INSERT INTO imp_entries(date,loc,supplier,material,qty,unit,inv,bl,remark,entered_by,entered_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',date,loc,sup,mat,qty,unit,inv,bl,rm,u.id,now()).lastInsertRowid;
 audit(u.id,`Import ${b.id?'updated':'saved'} ${date} ${loc} ${sup} ${mat} ${qty} ${unit}`);notifyMgmt(u,'imp',`Import ${b.id?'updated':'entered'}`,`${date} · ${loc} · ${sup} · ${mat} ${qty} ${unit}`,'i'+Date.now());return{ok:1,id:+b.id}});
route('POST','/api/imp/delete','any',(u,b)=>{ck(u,'create','edit');const r=own(u,b.id);ex('DELETE FROM imp_entries WHERE id=?',r.id);rmFiles(q('SELECT * FROM imp_files WHERE imp_id=?',r.id));ex('DELETE FROM imp_files WHERE imp_id=?',r.id);audit(u.id,`Deleted import #${r.id} ${r.date} ${r.supplier} ${r.material}`);return{ok:1}});
// ---- attachments: photos/videos on disk at MEDIA_DIR/imp/<YYYY>/<imp_id>/<file_id>.<ext> (+ <file_id>-t.jpg thumbnail); details in imp_files.
// Upload = start (JSON) -> part (raw pieces, resumable) -> finish (JSON). Server picks every file name; the user's name is only stored.
const TMP=path.join(MEDIA_DIR,'tmp');fs.mkdirSync(TMP,{recursive:true});
const MT={'image/jpeg':['jpg',b=>b[0]==0xFF&&b[1]==0xD8&&b[2]==0xFF],'image/png':['png',b=>b.readUInt32BE(0)==0x89504E47],'image/webp':['webp',b=>b.toString('latin1',0,4)=='RIFF'&&b.toString('latin1',8,12)=='WEBP'],
 'video/mp4':['mp4',b=>b.toString('latin1',4,8)=='ftyp'],'video/quicktime':['mov',b=>b.toString('latin1',4,8)=='ftyp'],'video/webm':['webm',b=>b.readUInt32BE(0)==0x1A45DFA3]};
const kindOf=m=>m.startsWith('video/')?'video':'photo',free=()=>{const s=fs.statfsSync(MEDIA_DIR);return s.bavail*s.bsize},abs=p=>path.join(MEDIA_DIR,p);
const partF=uid=>path.join(TMP,uid+'.part'),busy=new Set(),NT={};
const rmFiles=a=>{const ds=new Set();a.forEach(f=>{fs.rmSync(abs(f.path),{force:true});if(f.thumb)fs.rmSync(abs(f.thumb),{force:true});ds.add(path.dirname(abs(f.path)))});ds.forEach(d=>{try{fs.rmdirSync(d)}catch(e){}})};
const canAdd=(u,id)=>{ck(u,'create','edit');return own(u,id)};
const canSee=(u,impId)=>{ck(u,'view','report','create');const e=q1('SELECT entered_by FROM imp_entries WHERE id=?',impId);if(!e)bad('No such entry',404);if(!hp(u,'view')&&!hp(u,'report')&&e.entered_by!=u.id)bad('No access to this file',403)};
const upOf=(u,uid)=>{ck(u,'create','edit');const x=q1('SELECT * FROM imp_uploads WHERE uid=?',String(uid||''));if(!x||x.by!=u.id||!fs.existsSync(partF(x.uid)))bad('Upload not found. Please start again',404);return x};
const sweep=()=>{try{const old=Date.now()-864e5;q('SELECT uid FROM imp_uploads WHERE at<?',old).forEach(x=>fs.rmSync(partF(x.uid),{force:true}));ex('DELETE FROM imp_uploads WHERE at<?',old);
 fs.readdirSync(TMP).forEach(n=>{const f=path.join(TMP,n);if(fs.statSync(f).mtimeMs<old)fs.rmSync(f,{force:true})})}catch(e){console.error('Media tmp cleanup failed:',e.message)}};
sweep();const sw=setInterval(sweep,6*36e5);if(sw.unref)sw.unref();
if(free()<10*2**30)console.warn(`WARNING: only ${(free()/2**30).toFixed(1)} GB free on the media disk (${MEDIA_DIR})`);
route('POST','/api/imp/upload/start','any',(u,b)=>{const e=canAdd(u,b.imp_id),mime=String(b.mime||''),size=Math.floor(+b.size),name=cl(b.name,120)||'file';
 if(!MT[mime])bad('Only JPEG, PNG or WebP photos and MP4, MOV or WebM videos');if(!(size>0))bad('Empty file');if(size>MEDIA_MAX[kindOf(mime)])bad(`File too large (max ${MEDIA_MAX[kindOf(mime)]/2**20} MB)`,413);
 if(free()<size+5*2**30)bad('The server disk is nearly full. Tell the admin',507);
 const uid=crypto.randomBytes(16).toString('hex');fs.writeFileSync(partF(uid),'');ex('INSERT INTO imp_uploads VALUES(?,?,?,?,?,?,?)',uid,u.id,e.id,name,mime,size,Date.now());return{uid,chunk:CHUNK}});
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
route('POST','/api/imp/upload/finish','any',(u,b)=>{const x=upOf(u,b.uid),f=partF(x.uid);if(busy.has(x.uid))bad('Upload still running',409);const e=canAdd(u,x.imp_id);
 if(fs.statSync(f).size!==x.size)bad('Upload incomplete',409);const hd=Buffer.alloc(16),fd=fs.openSync(f,'r');try{fs.readSync(fd,hd,0,16,0)}finally{fs.closeSync(fd)}
 const [ext,ok]=MT[x.mime];if(!ok(hd)){fs.rmSync(f,{force:true});ex('DELETE FROM imp_uploads WHERE uid=?',x.uid);bad('The file content does not match its type')}
 let th=null;const m=/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.thumb||''));if(m){th=Buffer.from(m[1],'base64');if(th.length>2e5||th[0]!=0xFF||th[1]!=0xD8)th=null}
 const id=ex('INSERT INTO imp_files(imp_id,kind,name,mime,size,path,by,at) VALUES(?,?,?,?,?,?,?,?)',e.id,kindOf(x.mime),x.name,x.mime,x.size,'',u.id,now()).lastInsertRowid,dir=`imp/${e.date.slice(0,4)}/${e.id}`,p=`${dir}/${id}.${ext}`,tp=th&&`${dir}/${id}-t.jpg`;
 try{fs.mkdirSync(abs(dir),{recursive:true});fs.renameSync(f,abs(p));if(th)fs.writeFileSync(abs(tp),th)}catch(err){ex('DELETE FROM imp_files WHERE id=?',id);throw err}
 ex('UPDATE imp_files SET path=?,thumb=? WHERE id=?',p,tp,id);ex('DELETE FROM imp_uploads WHERE uid=?',x.uid);audit(u.id,`Import #${e.id} ${kindOf(x.mime)} added: ${x.name} (${x.size} bytes)`);
 if(!(NT[e.id]>Date.now()-36e5)){NT[e.id]=Date.now();notifyMgmt(u,'imp','Import photos/videos added',`${e.date} · ${e.supplier} · ${e.material}`,'if'+e.id)}
 return q1('SELECT id,imp_id,kind,name,size,thumb IS NOT NULL t FROM imp_files WHERE id=?',id)});
// Streams a file (or its thumbnail with t=1), with Range support so videos can be skipped through.
rawRoute('GET','/api/imp/file',(u,req,res,qs)=>{const r=q1('SELECT * FROM imp_files WHERE id=?',+qs.get('id'));if(!r)bad('No such file',404);canSee(u,r.imp_id);
 const t=qs.get('t')=='1',fp=t?r.thumb&&abs(r.thumb):abs(r.path);let st;try{st=fs.statSync(fp)}catch(e){bad('File missing',404)}
 const nm=t?'thumb.jpg':r.name,h={'Content-Type':t?'image/jpeg':r.mime,'Accept-Ranges':'bytes','Cache-Control':'private, max-age=86400',...SEC,'X-Content-Type-Options':'nosniff',
  'Content-Disposition':`${qs.get('dl')?'attachment':'inline'}; filename="${nm.replace(/[^\w.-]/g,'_')}"; filename*=UTF-8''${encodeURIComponent(nm)}`};
 let a=0,z=st.size-1,c=200;const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
 if(m&&(m[1]||m[2])){if(m[1]){a=+m[1];if(m[2])z=Math.min(+m[2],z)}else a=Math.max(0,st.size-m[2]);if(a>z||a>=st.size){res.writeHead(416,{'Content-Range':`bytes */${st.size}`,...SEC});return res.end()}c=206;h['Content-Range']=`bytes ${a}-${z}/${st.size}`}
 h['Content-Length']=z-a+1;res.writeHead(c,h);if(req.method=='HEAD')return res.end();pipeline(fs.createReadStream(fp,{start:a,end:z}),res,()=>{})});
route('POST','/api/imp/file/delete','any',(u,b)=>{const r=q1('SELECT * FROM imp_files WHERE id=?',+b.id);if(!r)bad('No such file',404);ck(u,'create','edit');own(u,r.imp_id);
 rmFiles([r]);ex('DELETE FROM imp_files WHERE id=?',r.id);audit(u.id,`Import #${r.imp_id} ${r.kind} deleted: ${r.name}`);return{ok:1}});
