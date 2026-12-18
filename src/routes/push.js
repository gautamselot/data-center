'use strict';
// Push notifications: public key, subscribe / unsubscribe this device, bell list, mark read.
const {q,q1,ex}=require('../db');const {now,bad,audit}=require('../util');const {keys,notify}=require('../push');const {route}=require('../router');
route('GET','/api/push/key','any',()=>({key:keys().pub}));
route('POST','/api/push/sub','any',(u,b)=>{const s=b.sub||{},k=s.keys||{};if(!/^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)\//i.test(s.endpoint||'')||s.endpoint.length>1000||Buffer.from(String(k.p256dh||''),'base64url').length!=65||Buffer.from(String(k.auth||''),'base64url').length!=16)bad('Invalid subscription');
 ex('INSERT INTO push_subs(endpoint,user_id,p256dh,auth,ua,at) VALUES(?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth,ua=excluded.ua,at=excluded.at',s.endpoint,u.id,k.p256dh,k.auth,String(b.ua||'').slice(0,200),now());return{ok:1}});
route('POST','/api/push/unsub','any',(u,b)=>{ex('DELETE FROM push_subs WHERE endpoint=? AND user_id=?',String(b.endpoint||''),u.id);return{ok:1}});
route('GET','/api/notifs','any',u=>({list:q('SELECT id,title,body,url,at,rd FROM notifs WHERE user_id=? ORDER BY id DESC LIMIT 30',u.id),unread:q1('SELECT COUNT(*) n FROM notifs WHERE user_id=? AND rd=0',u.id).n}));
// Custom notification from Admin/Management to chosen active users (bell + phone push).
route('POST','/api/notify','admin',(u,b)=>{const t=String(b.title||'').trim().slice(0,80),m=String(b.body||'').trim().slice(0,300);if(!t)bad('Write a title');
 const ids=[...new Set(Array.isArray(b.to)?b.to.map(String):[])].filter(id=>q1('SELECT 1 x FROM users WHERE id=? AND active=1',id));if(!ids.length)bad('Choose at least one person');
 notify(ids,{title:t,body:m,pb:m?'Tap to read the message':'',url:'/?bell=1',tag:'c'+Date.now()});audit(u.id,`Sent notification "${t}" to ${ids.length} user(s)`);return{ok:1,n:ids.length}});
// Delete one notification (id) or all of this user's (all).
route('POST','/api/notifs/delete','any',(u,b)=>{if(b.all)ex('DELETE FROM notifs WHERE user_id=?',u.id);else ex('DELETE FROM notifs WHERE id=? AND user_id=?',+b.id,u.id);return{ok:1}});
route('POST','/api/notifs/read','any',u=>{ex('UPDATE notifs SET rd=1 WHERE user_id=? AND rd=0',u.id);return{ok:1}});
