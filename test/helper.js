'use strict';
// Starts the real server on a random port with a brand-new database in the temp folder. Never touches data/. APP_ROOT = test another copy of the code.
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process'),{DatabaseSync}=require('node:sqlite');
const ROOT=process.env.APP_ROOT||path.join(__dirname,'..'),{pwFor}=require(path.join(ROOT,'src','config.js'));
const today=()=>new Date(Date.now()+5.5*36e5).toISOString().slice(0,10);
async function boot(){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dc-test-')),port=20000+Math.floor(Math.random()*30000);let p;
 const url=`http://127.0.0.1:${port}`,start=async()=>{p=cp.spawn(process.execPath,[path.join(ROOT,'server.js')],{env:{...process.env,DATA_DIR:dir,PORT:String(port)},stdio:'ignore'});for(let i=0;i<100;i++){try{await fetch(url+'/api/people');return}catch(e){await new Promise(r=>setTimeout(r,100))}}throw new Error('server did not start')};
 // Twice: a new database gets its Housing ovens and the Twist workplace on the second start.
 await start();{const e=new Promise(r=>p.once('exit',r));p.kill();await e}await start();
 const req=async(m,u,b,ck,h={})=>{const r=await fetch(url+u,{method:m,headers:{...(m=='POST'?{'Content-Type':'application/json'}:{}),...(ck?{Cookie:'dc_session='+ck}:{}),...h},body:m=='POST'?JSON.stringify(b||{}):undefined}),buf=Buffer.from(await r.arrayBuffer());let j={};try{j=JSON.parse(buf)}catch(e){}return{s:r.status,j,buf,h:r.headers,ck:(/dc_session=([a-f0-9]+)/.exec(r.headers.get('set-cookie')||'')||[])[1]}};
 const t={dir,port,url,start,get:(u,ck,h)=>req('GET',u,0,ck,h),post:(u,b,ck,h)=>req('POST',u,b,ck,h),
  login:(id,pw,h)=>req('POST','/api/login',{id,pw,rem:1},null,h),
  db:(s,...a)=>{const d=new DatabaseSync(path.join(dir,'datacenter.db'));d.exec('PRAGMA busy_timeout=5000');try{return d.prepare(s).all(...a)}finally{d.close()}},
  exited:()=>new Promise(r=>p.once('exit',r)),
  stop:async()=>{const e=new Promise(r=>p.once('exit',r));if(p.exitCode==null){p.kill();await e}fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100})}};
 t.G=(await t.login('gautam.selot',pwFor('admin'))).ck;
 t.mk=async(name,role,mods,x={})=>{const r=await t.post('/api/um/create',{name,role,mods,...x},t.G);if(r.s!=200)throw new Error(r.j.error);return{id:r.j.id,pw:r.j.password,ck:(await t.login(r.j.id,r.j.password)).ck}};
 return t}
module.exports={boot,today,pwFor,ROOT};
