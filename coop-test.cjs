'use strict';
// End-to-end checks of the co-op server with real sockets: joining, sailing, rescue, reconnecting, and what it refuses.
const assert=require('node:assert/strict'),http=require('node:http'),net=require('node:net');
const {RESCUE}=require('./sim.js'),{decodeWorld,encodeWorld,encodeInput}=require('./net.js'),{createServer}=require('./server.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));async function until(f,what,ms=6000){const end=Date.now()+ms;while(Date.now()<end){const v=f();if(v)return v;await wait(10)}throw Error('Timed out: '+what)}
(async()=>{
 const game=createServer({seed:42});await new Promise(r=>game.server.listen(0,'127.0.0.1',r));const port=game.server.address().port,room=game.room,get=(p,o={})=>new Promise((r,j)=>http.get({port,path:p,...o},x=>{x.resume();r(x)}).on('error',j));
 class Client{constructor(name,token){this.got=[];this.seq=0;this.bytes=0;this.ws=new WebSocket('ws://127.0.0.1:'+port+'/sea');this.ws.binaryType='arraybuffer';this.ws.onopen=()=>this.send({type:'join',name,token,primary:'harpoon',w:1280,h:720});this.ws.onmessage=e=>{if(typeof e.data==='string')this.got.push(JSON.parse(e.data));else{this.world=decodeWorld(e.data);this.bytes+=e.data.byteLength}}}
  send(o){this.ws.send(JSON.stringify(o))}last(t){return this.got.filter(m=>m.type===t).at(-1)}sail(x,y,s=false){this.ws.send(encodeInput(++this.seq,x,y,s))}}
 try{
  for(const p of ['/','/sim.js','/coop.js','/net.js'])assert.equal((await get(p)).statusCode,200,p);
  for(const p of ['/package.json','/.git/config','/server.cjs','/..%2fpackage.json','/balance-reports/'])assert.equal((await get(p)).statusCode,404,p+' must not be served');
  const foreign=await new Promise(r=>{const s=net.connect(port,'127.0.0.1',()=>s.write('GET /sea HTTP/1.1\r\nHost: 127.0.0.1:'+port+'\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: AAAAAAAAAAAAAAAAAAAAAA==\r\nOrigin: http://elsewhere.example\r\n\r\n'));s.on('data',d=>r(String(d)))});assert.match(foreign,/^HTTP\/1.1 403/,'other web pages cannot join');
  const a=new Client('Ann<b>');await until(()=>a.last('seat'),'first join');assert.equal(room.seats[0].name,'Annb');a.send({type:'start'});await wait(60);assert.equal(room.state,'lobby','one captain cannot sail alone');
  const b=new Client('Bo');await until(()=>a.last('lobby').crew.length===2,'second join');const c=new Client(''),d=new Client('Dee');await until(()=>c.last('busy')||d.last('busy'),'the fourth captain is turned away');const third=c.last('busy')?d:c;third.send({type:'leave'});await until(()=>room.seats.length===2,'leaving frees the seat');
  b.send({type:'weapon',primary:'flintlock'});b.send({type:'weapon',primary:'__proto__'});await until(()=>room.seats[1].primary==='flintlock','weapon choice');a.send({type:'start'});await until(()=>a.world&&b.world,'both receive the sea');
  const s=room.sim;assert.equal(s.players.length,2);assert.equal(a.last('start').seat,0);assert.equal(b.last('start').seat,1);assert.deepEqual(a.last('start').obstacles,s.obstacles);
  s.obstacles.length=0;const calm=setInterval(()=>{s.enemies=s.enemies.filter(e=>e.keep);for(const p of s.players){p.spawn=-1e9;p.shot=9}},5);
  const x0=s.p.x,y1=s.players[1].y;for(let i=0;i<60;i++){a.sail(1,0);await wait(16)}await until(()=>a.world.ack===a.seq,'inputs acknowledged');assert(s.p.x>x0+100,'input moves the right ship');assert(Math.abs(s.players[1].y-y1)<1,'and only that ship');await wait(500);const still=s.p.x;await wait(200);assert(Math.abs(s.p.x-still)<1,'a silent client stops instead of sailing on');
  assert(Math.abs(a.world.own.x-s.p.x)<1);assert(Math.abs(b.world.players[0].x-s.p.x)<1,'crewmates see each other');
  s.players[1].gold=4;s.checkLevel(s.players[1]);const card=(await until(()=>b.last('hud')?.pending&&b.last('hud'),'upgrade cards')).pending[0];assert(!a.last('hud').pending);const t=s.t;await until(()=>s.t>t+.2,'the sea keeps moving during an upgrade choice');assert(s.players[1].pending);b.send({type:'choose',id:'nonsense'});b.send({type:'choose',id:card.id});await until(()=>!s.players[1].pending,'choice applied');
  s.players[1].hp=0;await until(()=>a.world.players[1].dead&&a.got.some(m=>m.type==='fx'&&m.e.some(e=>e.type==='down')),'crew is told a ship sank');s.p.x=s.players[1].x+40;s.p.y=s.players[1].y;await until(()=>a.world.players[1].rescue>.2&&a.world.players[1].savior===0,'rescue progress reaches the screen');await until(()=>!a.world.players[1].dead,'rescued',RESCUE.time*1000+2000);assert(b.world.players[1].safe&&b.world.players[1].hull>.45);
  const token=b.last('welcome').token;b.ws.close();await until(()=>!room.seats[1].conn,'drop noticed');const b2=new Client('Bo',token);await until(()=>b2.last('start')&&b2.world,'reconnect returns to the same ship');assert.equal(b2.last('start').seat,1);assert(!s.players[1].gone);
  const late=new Client('Late');await until(()=>late.last('busy'),'no joining mid-voyage');late.ws.close();
  s.enemies.push({id:9,x:0,y:0,type:'kraken',angle:0,hit:0,keep:true,dead:true});clearInterval(calm);for(const p of s.players)p.hp=0;const end=await until(()=>a.last('end')&&b2.last('end'),'run ends when all are down');assert.equal(end.won,false);assert.equal(end.crew[0].rescues,1);assert.equal(end.crew[1].sunk,2);
  b2.got.length=0;b2.send({type:'harbor'});await until(()=>a.last('lobby').state==='lobby','back to harbor');b2.send({type:'start'});await until(()=>room.sim&&room.sim!==s,'sail again');
  {const w=room.sim;w.t=539.9;const boss=await until(()=>w.enemies.find(e=>e.type==='kraken'),'the Kraken rises');boss.x=-2000;boss.y=-2000;await until(()=>a.world.enemies.some(e=>e.type==='kraken'&&e.x<-1900)&&a.world.boss>.9,'its position is sent at any distance');w.damage(boss,1e9,'test');const won=await until(()=>b2.last('end'),'sinking it ends the voyage');assert(won.won&&won.bossKilled);b2.send({type:'start'});await until(()=>room.sim!==w&&room.state==='playing','third voyage')}
  const p=room.sim.p;for(let i=0;i<650;i++)room.sim.addEnemy('fish',p.x+(i%26-13)*40,p.y+(Math.floor(i/26)-12)*25);const size=encodeWorld(room.sim,0,0,720,440).byteLength;assert(size<9000);
  a.ws.send(new Uint8Array(5000));await until(()=>!room.seats[0].conn,'an oversized message is cut off');
  console.log('Co-op server: serving, joining, input, upgrades, rescue, reconnect, end of run, refusals: passed ('+size+' bytes for a 650-enemy screen)');
 }finally{await game.close()}
 process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
