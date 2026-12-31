'use strict';
// Serves the game and hosts one co-op sea for everyone on the same network. Usage: npm start  (PORT=9000 to change the port)
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {accept}=require('./websocket.cjs'),{Room}=require('./room.cjs'),{NET}=require('./net.js');
// Only the game itself is served, never the rest of the project folder.
const FILES={'/':'index.html','/index.html':'index.html','/supers':'supers.html','/level2':'level2.html','/tome':'tome.html','/tome/':'tome.html','/tome.html':'tome.html','/sim.js':'sim.js','/net.js':'net.js','/room.js':'room.js','/rtc.js':'rtc.js','/render.js':'render.js','/portraits.js':'portraits.js','/coop.js':'coop.js','/game.js':'game.js'};
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8'};
// Addresses friends can open, likeliest first. Tailscale, link-local and virtual-machine addresses are left out.
function addresses(port){const list=[];for(const [name,ips] of Object.entries(os.networkInterfaces()))for(const ip of ips)if(ip.family==='IPv4'&&!ip.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.address))list.push({url:'http://'+ip.address+':'+port,rank:/vethernet|virtual|vmware|docker|wsl/i.test(name)?2:/wi-?fi|wlan|en0/i.test(name)?0:1});const real=list.filter(a=>a.rank<2);return (real.length?real:list).sort((a,b)=>a.rank-b.rank).map(a=>a.url)}
function createServer(options={}){
 const room=new Room(options),sockets=new Set();
 const server=http.createServer((req,res)=>{const file=FILES[req.url.split('?')[0]];if(!file||!['GET','HEAD'].includes(req.method)){res.writeHead(404,{'Content-Type':'text/plain'});return res.end('Not found')}
  fs.readFile(path.join(__dirname,file),(e,data)=>{if(e){res.writeHead(500);return res.end()}res.writeHead(200,{'Content-Type':TYPES[path.extname(file)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:data)})});
 server.on('connection',s=>{sockets.add(s);s.on('close',()=>sockets.delete(s))});
 server.on('upgrade',(req,socket)=>{socket.on('error',()=>{});if(req.url!=='/sea')return socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');accept(req,socket,conn=>room.connect(conn))});
 server.on('listening',()=>{room.options.urls=addresses(server.address().port)});
 return{server,room,close(){room.stop();for(const s of sockets)s.destroy();return new Promise(r=>server.close(r))}};
}
module.exports={createServer,addresses};
if(require.main===module){
 const port=+process.env.PORT||NET.port,{server}=createServer({onEnd:s=>console.log((s.won?'Won':'Lost')+' at '+Math.floor(s.t/60)+':'+String(Math.floor(s.t%60)).padStart(2,'0')+' · '+s.kills+' sunk · '+s.crew.map(c=>c.name+' L'+c.level+' (sunk '+c.sunk+', rescues '+c.rescues+')').join(', '))});
 server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port '+port+' is already in use. Close the other copy of the game, or set PORT to another number.':e.message);process.exit(1)});
 server.listen(port,process.env.HOST||'0.0.0.0',()=>{console.log('Kraken Seas is running.\n  On this computer:      http://localhost:'+port);for(const u of addresses(port))console.log('  Friends on your Wi-Fi: '+u);console.log('Press Ctrl+C to stop.')});
}
