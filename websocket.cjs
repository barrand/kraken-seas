'use strict';
// Small WebSocket server side (RFC 6455) so the game keeps needing nothing but Node. Unfragmented messages only, no compression.
const {createHash}=require('node:crypto');
const LIMIT=4096; // largest message a client may send
class Socket{
 constructor(socket){this.socket=socket;this.buffer=Buffer.alloc(0);this.open=true;this.alive=Date.now();this.onmessage=()=>{};this.onclose=()=>{};socket.setNoDelay(true);
  socket.on('data',d=>{try{this.read(d)}catch(e){this.close(1002)}});socket.on('error',()=>this.end());socket.on('close',()=>this.end());
  this.beat=setInterval(()=>{if(Date.now()-this.alive>9000)return socket.destroy();this.frame(9,Buffer.alloc(0))},2500)}
 end(){if(!this.open)return;this.open=false;clearInterval(this.beat);this.onclose()}
 read(d){if(!this.open)return;this.buffer=this.buffer.length?Buffer.concat([this.buffer,d]):d;
  while(this.open&&this.buffer.length>=2){const b=this.buffer,op=b[0]&15;let n=b[1]&127,o=2;if(!(b[0]&128)||b[0]&112||!(b[1]&128)||op===0)throw Error('Unsupported frame');
   if(n===126){if(b.length<4)return;n=b.readUInt16BE(2);o=4}else if(n===127)n=Infinity;if(n>LIMIT)return this.close(1009);if(b.length<o+4+n)return;
   const mask=b.subarray(o,o+4),data=Buffer.from(b.subarray(o+4,o+4+n));for(let i=0;i<n;i++)data[i]^=mask[i&3];this.buffer=b.subarray(o+4+n);this.alive=Date.now();
   if(op===8)return this.close(1000);if(op===9)this.frame(10,data);else if(op===1||op===2)this.onmessage(data,op===2)}}
 frame(op,data){if(!this.open||this.socket.destroyed)return;const n=data.length,h=n<126?Buffer.from([128|op,n]):n<65536?Buffer.from([128|op,126,n>>8,n&255]):Buffer.alloc(10);if(n>=65536){h[0]=128|op;h[1]=127;h.writeBigUInt64BE(BigInt(n),2)}this.socket.write(Buffer.concat([h,data]))}
 json(o){this.frame(1,Buffer.from(JSON.stringify(o)))}
 binary(b){this.frame(2,Buffer.from(b))}
 get backlog(){return this.socket.writableLength}
 close(code=1000){if(!this.open)return;const b=Buffer.alloc(2);b.writeUInt16BE(code);this.frame(8,b);this.socket.end();this.end()}
}
// Browsers always send Origin. Refusing other origins stops an unrelated web page from joining a game on your network.
function accept(req,socket,onopen){const key=req.headers['sec-websocket-key'],origin=req.headers.origin;let same=true;if(origin)try{same=new URL(origin).host===req.headers.host}catch{same=false}
 if(!key||!same||String(req.headers.upgrade).toLowerCase()!=='websocket'){socket.end('HTTP/1.1 '+(same?'400 Bad Request':'403 Forbidden')+'\r\nConnection: close\r\n\r\n');return}
 socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');onopen(new Socket(socket))}
module.exports={accept,LIMIT};
