'use strict';
// Central settings. Change the port, the data folder or the list of presses here.
// Adding a press: add a row to PRESSES (code, location, size, default daily target in tons), restart the server.
const path=require('path');
// Environment overrides: PORT, HOST (0.0.0.0 to allow LAN), DATA_DIR (move the database to another drive), BACKUP_KEEP (how many automatic daily backups to keep).
const PORT=process.env.PORT||3000,HOST=process.env.HOST||'127.0.0.1',DIR=process.env.DATA_DIR||path.join(__dirname,'..','data');
// Default passwords: Management/Admin accounts Data@987, everyone else data123 (changeable in My account).
const DEFAULT_PW='Data@987',USER_PW='data123',pwFor=r=>r=='admin'?DEFAULT_PW:USER_PW;
const BACKUP_DIR=path.join(DIR,'backups'),BACKUP_KEEP=+process.env.BACKUP_KEEP||14;
// Imports photos/videos live on disk in MEDIA_DIR (follows DATA_DIR), never in the database. Uploads arrive in CHUNK-size pieces.
const MEDIA_DIR=path.join(DIR,'media'),MEDIA_MAX={photo:25*2**20,doc:25*2**20,video:1.5*2**30},CHUNK=10485760;
const F=['inp','out','run','die','pow','man','log','brk','noo','oth','hc','dies','ord'],HF=['run','die','pow','man','log','brk','noo','oth'];
const PRESSES=[['P10','Bhalwani','',30],['P9','Bhalwani','5"',8],['P5','SUPA','',15],['P6','SUPA','5"',8],['P7','SUPA','5"',8]];
module.exports={PORT,HOST,DIR,DEFAULT_PW,USER_PW,pwFor,BACKUP_DIR,BACKUP_KEEP,MEDIA_DIR,MEDIA_MAX,CHUNK,F,HF,PRESSES};