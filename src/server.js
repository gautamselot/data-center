'use strict';
// Starts everything: database upgrade, first-run data, routes, HTTP server.
const http=require('http'),path=require('path');
const {PORT,DIR}=require('./config');
function start(){
 require('./migrate')();require('./seed')();require('./routes');require('./backup').schedule();require('./dispremind').schedule();
 const {handle}=require('./router');
 http.createServer(handle).listen(PORT,'127.0.0.1',()=>{
 console.log('\nData Center is running.\n  On this laptop:  http://localhost:'+PORT);console.log('  Database file:   '+path.join(DIR,'datacenter.db')+'\n  Stop with Ctrl+C.\n')});
}
module.exports={start};
