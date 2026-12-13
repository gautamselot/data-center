'use strict';
// Super-admin tools: read-only database viewer.
const {q,q1}=require('../db');
const {route}=require('../router');
route('GET','/api/db','super',()=>({tables:['users','presses','hod_press','targets','entries','entry_meta','audit_log','departments','workplaces','machines','op_workplace','op_entries'].map(t=>{const rows=q(`SELECT * FROM ${t} ORDER BY rowid DESC LIMIT 300`).map(r=>{if(r.pw_hash)r.pw_hash=r.pw_hash.slice(0,10)+'…(hashed)';return r});return{name:t,count:q1(`SELECT COUNT(*) c FROM ${t}`).c,cols:rows[0]?Object.keys(rows[0]):q(`PRAGMA table_info(${t})`).map(c=>c.name),rows}})}));
