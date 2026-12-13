'use strict';
// Initials for a new account (first free of several patterns); used by um.js and seed.js.
const {q1}=require('../db');
const L=s=>s.replace(/[^A-Za-z]/g,'').toUpperCase();
const taken=x=>!!q1('SELECT 1 x FROM users WHERE lower(ini)=? OR lower(id)=?',x.toLowerCase(),x.toLowerCase());
function inits(name){const w=name.split(' '),f=L(w[0]),l=L(w[w.length-1]),c=w.length>1?[w.map(x=>L(x)[0]||'').join(''),f.slice(0,2)+l[0],f.slice(0,3)+l[0],f[0]+l.slice(0,2)]:[f.slice(0,3),f.slice(0,2),f.slice(0,4)];
 for(const x of c)if(x&&!taken(x))return x;const b=c[c.length-1]||'U';let i=2;while(taken(b+i))i++;return b+i}
 module.exports={inits};