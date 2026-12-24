'use strict';
// Central settings. Change the port, the data folder or the list of presses here.
// Adding a press: add a row to PRESSES (code, location, size, default daily target in tons), restart the server.
const path=require('path');
// Environment overrides: PORT, HOST (0.0.0.0 to allow LAN), DATA_DIR (move the database to another drive), BACKUP_KEEP (how many automatic daily backups to keep).
const PORT=process.env.PORT||3000,HOST=process.env.HOST||'127.0.0.1',DIR=process.env.DATA_DIR||path.join(__dirname,'..','data');
// Passwords of the accounts seed.js creates on a brand-new database. Accounts created or reset in the app get a random one (users.js, um.js).
const DEFAULT_PW='Data@987',USER_PW='data123',pwFor=r=>r=='admin'?DEFAULT_PW:USER_PW;
const BACKUP_DIR=path.join(DIR,'backups'),BACKUP_KEEP=+process.env.BACKUP_KEEP||14;
const F=['inp','out','run','die','pow','man','log','brk','noo','oth','hc','dies','ord'],HF=['run','die','pow','man','log','brk','noo','oth'];
const PRESSES=[['P10','Bhalwani','',30],['P9','Bhalwani','5"',8],['P5','SUPA','',15],['P6','SUPA','5"',8],['P7','SUPA','5"',8]];
// Housing Correction screens by workplace name. R = regular-work fields, W = rework title + fields WF, rs = Not OK reasons [name, R rejection | W rework].
// sec section (length from src/sections.js), cl full length (HOD master), pb pcs per bar (auto), tc target cut length (auto), wt weight per pc, fl/tl recut from/to length. Every row also has OK and Not OK pcs.
const HC={Flatness:{R:['sec','cl','pb','wt'],W:'Rework - Flatness',WF:['sec']},Cutting:{R:['sec','cl','tc'],W:'Rework - Recutting',WF:['sec','fl','tl']},'Press Brake':{R:['sec']},'Hydraulic Press':{R:['sec']},
 'Hand Press':{R:['sec'],rs:[['Bend','R'],['Blister','R'],['Shearing','R'],['Flatness','W'],['Dent / damages','R'],['Cut length','W'],['Width gauge','R'],['Others','R']]},Twist:{R:['sec'],rs:[['Twist bend','R']]}};
const OVENS=['P10','P9','P6'],XR=['Tripping','Gas low','Power failure','Breakdown'];// ageing ovens, reasons for extra hours
module.exports={PORT,HOST,DIR,DEFAULT_PW,USER_PW,pwFor,BACKUP_DIR,BACKUP_KEEP,F,HF,PRESSES,HC,OVENS,XR};