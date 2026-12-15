'use strict';
// Web Push with no dependencies: VAPID (ES256 JWT) + RFC 8291 aes128gcm payload encryption. Keys live in kv('vapid') so backups keep them; never regenerate them or every device stops getting alerts.
const crypto=require('crypto');const {q,q1,ex}=require('./db');const {now}=require('./util');
const b64u=b=>Buffer.from(b).toString('base64url'),ub=s=>Buffer.from(s,'base64url');
let K;
function keys(){if(K)return K;let r=q1("SELECT v FROM kv WHERE k='vapid'");
 if(!r){const {privateKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});ex("INSERT INTO kv(k,v) VALUES('vapid',?)",JSON.stringify(privateKey.export({format:'jwk'})));r=q1("SELECT v FROM kv WHERE k='vapid'")}
 const j=JSON.parse(r.v);K={priv:crypto.createPrivateKey({key:j,format:'jwk'}),pub:b64u(Buffer.concat([Buffer.from([4]),ub(j.x),ub(j.y)]))};return K}
const jwt=aud=>{const d=b64u(JSON.stringify({typ:'JWT',alg:'ES256'}))+'.'+b64u(JSON.stringify({aud,exp:Math.floor(Date.now()/1e3)+12*3600,sub:'https://datac.duckdns.org'}));
 return d+'.'+b64u(crypto.sign('sha256',Buffer.from(d),{key:keys().priv,dsaEncoding:'ieee-p1363'}))};
function enc(s,txt){const e=crypto.createECDH('prime256v1');e.generateKeys();const ua=ub(s.p256dh),as=e.getPublicKey(),salt=crypto.randomBytes(16),H=(k,sl,i,n)=>Buffer.from(crypto.hkdfSync('sha256',k,sl,i,n));
 const ikm=H(e.computeSecret(ua),ub(s.auth),Buffer.concat([Buffer.from('WebPush: info\0'),ua,as]),32),c=crypto.createCipheriv('aes-128-gcm',H(ikm,salt,Buffer.from('Content-Encoding: aes128gcm\0'),16),H(ikm,salt,Buffer.from('Content-Encoding: nonce\0'),12));
 const rs=Buffer.alloc(4);rs.writeUInt32BE(4096);return Buffer.concat([salt,rs,Buffer.from([65]),as,c.update(Buffer.concat([Buffer.from(txt),Buffer.from([2])])),c.final(),c.getAuthTag()])}
async function send(s,txt){try{const r=await fetch(s.endpoint,{method:'POST',headers:{Authorization:`vapid t=${jwt(new URL(s.endpoint).origin)}, k=${keys().pub}`,'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'86400',Urgency:'high'},body:enc(s,txt)});
 if(r.status==404||r.status==410)ex('DELETE FROM push_subs WHERE endpoint=?',s.endpoint);else if(!r.ok)console.error(new Date().toISOString(),'push',r.status,await r.text().catch(()=>''))}catch(e){console.error(new Date().toISOString(),'push',e.message)}}
// Saves the alert for the bell list of each user, then pushes it to every device they enabled. tag: a newer alert with the same tag replaces the older one on the phone.
function notify(ids,n){if(!ids.length)return;const ts=Date.now();ex('DELETE FROM notifs WHERE ts<?',ts-90*864e5);
 ids.forEach(id=>ex('INSERT INTO notifs(user_id,title,body,url,tag,at,ts) VALUES(?,?,?,?,?,?,?)',id,n.title,n.body||'',n.url||'/',n.tag||null,now(),ts));
 const txt=JSON.stringify({...n,body:n.pb!=null?n.pb:n.body});q(`SELECT * FROM push_subs WHERE user_id IN(${ids.map(()=>'?').join()})`,...ids).forEach(s=>send(s,txt))}
// Entry saved: alert the management logins and super admin who see this module (same as press entries).
const notifyMgmt=(u,mod,title,body,tag)=>{const {can}=require('./access');notify(q("SELECT * FROM users WHERE active=1 AND role='admin'").filter(x=>x.id!=u.id&&can(x,mod)).map(x=>x.id),{title,body:`${body?body+' · ':''}by ${u.ini||u.name}`.slice(0,200),url:'/',tag})};
module.exports={keys,notify,notifyMgmt};
