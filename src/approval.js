'use strict';
// Approval rules per department (appr_rule) and the decision step shared by Press, Dispatch and Housing.
// Status: submitted (no approval needed, counts) | pending | authorized (locked) | rejected (reason kept) | locked (press, legacy lock).
const {q1}=require('./db');const {bad}=require('./util');const {RANK,desig,has}=require('./access');
const LV=['supervisor','hod','management'];
const rule=m=>{const r=q1('SELECT * FROM appr_rule WHERE mod=?',m)||{req:0,levels:'supervisor',strict:1};return{req:!!r.req,levels:String(r.levels||'supervisor').split(',').filter(x=>LV.includes(x)),strict:!!r.strict}};
const newSt=m=>rule(m).req?'pending':'submitted';
// x = {st,lvl,appr,owner,res}. Returns the new {st,lvl,appr,rej}; throws when u may not do it.
function decide(u,m,x,act,reason){const R=rule(m),ap=String(x.appr||'').split(',').filter(Boolean);
 if(act=='undo'){if(x.st!='authorized')bad('This entry is not authorized');if(!has(u,m,x.res,'edit'))bad('Only someone with Edit permission can undo an authorization',403);return{st:R.req?'pending':'submitted',lvl:0,appr:'',rej:null}}
 if(x.st!='pending')bad('Only pending entries can be authorized or rejected');
 if(x.owner==u.id)bad('You cannot authorize or reject your own entry',403);
 const need=R.levels[Math.min(x.lvl||0,Math.max(R.levels.length-1,0))]||'supervisor';if(RANK[desig(u)]<RANK[need])bad(`This step needs a ${need} or above`,403);
 if(act=='reject'){if(!has(u,m,x.res,'reject'))bad('You cannot reject this entry',403);const rs=String(reason||'').trim();if(!rs)bad('Give a reason for rejecting');return{st:'rejected',lvl:0,appr:'',rej:rs.slice(0,300)}}
 if(act!='auth')bad('Unknown action');if(!has(u,m,x.res,'auth'))bad('You cannot authorize this entry',403);if(ap.includes(u.id))bad('You already approved this entry at an earlier level',403);
 const l=(x.lvl||0)+1,a=[...ap,u.id].join(',');return l>=Math.max(R.levels.length,1)?{st:'authorized',lvl:l,appr:a,rej:null}:{st:'pending',lvl:l,appr:a,rej:null}}
module.exports={LV,rule,newSt,decide};
