'use strict';
// MNT: mark a press breakdown completed (or undo it). Anyone with MNT access to the press may mark it; undo = the person who marked it, or the super admin.
const {q,ex}=require('../db');const {now,audit,bad}=require('../util');const {has,can}=require('../access');const {notify}=require('../push');const {brkOf,isBrk}=require('../mnt');const {route}=require('../router');
route('POST','/api/mnt/done','any',(u,b)=>{const d=String(b.date||''),p=String(b.press||'');if(!has(u,'mnt',p,'view'))bad('You do not have MNT access to this press',403);
 const x=brkOf(d,p);if(!isBrk(x))bad('No breakdown for this press and date',404);
 if(b.undo){if(!x.dn)return{ok:1};if(x.dn.by!=u.id&&!u.super)bad('Only the person who marked it can undo it',403);ex('DELETE FROM mnt_done WHERE date=? AND press=?',d,p);audit(u.id,`MNT reopened breakdown ${d} ${p}`);return{ok:1}}
 if(x.dn)bad('Already marked completed');const note=String(b.note||'').trim().slice(0,300);
 ex('INSERT INTO mnt_done VALUES(?,?,?,?,?)',d,p,u.id,now(),note);audit(u.id,`MNT completed breakdown ${d} ${p}${note?': '+note:''}`);
 // Tell the rest of the MNT team for this press and the management logins; same tag as the breakdown alert, so it replaces it on the phone.
 const ids=q('SELECT * FROM users WHERE active=1').filter(y=>y.id!=u.id&&(has(y,'mnt',p,'view')||(y.role=='admin'&&can(y,'press')))).map(y=>y.id);
 notify(ids,{title:`Completed: ${p} ${x.loc} breakdown`.replace(/\s+/g,' '),body:`${d} · by ${u.ini||u.name}${note?' · '+note:''}`.slice(0,200),url:'/',tag:`b-${d}-${p}`});return{ok:1}});
