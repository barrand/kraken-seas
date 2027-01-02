'use strict';
// End-to-end checks of the co-op server with real sockets: joining, sailing, rescue, reconnecting, and what it refuses.
const assert=require('node:assert/strict'),http=require('node:http'),net=require('node:net');
const {RESCUE}=require('./sim.js'),{NET,decodeWorld,encodeWorld,encodeInput}=require('./net.js'),{createServer}=require('./server.cjs');
// Bigger crews face stronger foes, softer on Level 2, and the room picks the setting for its own level.
{const {Room}=require('./room.js'),{crewBalance,balanceConfig}=require('./sim.js');for(const level of [1,2]){for(const n of [4,8,20]){const b=balanceConfig(crewBalance(n,level));assert.equal(b.enemyHp,level===2?(n===4?1.3:1.5):2);assert.equal(b.enemyDamage,level===2?(n===4?1.2:1.45):1.95)}const room=new Room({level,seed:5});for(let i=0;i<4;i++)room.join({json(){},binary(){},close(){}},{name:'C'+i,primary:'flintlock'});room.start();assert.deepEqual(room.sim.balance,balanceConfig(crewBalance(4,level)));room.stop()}}
// The co-op sea follows the crew: it climbs while hulls are healthy, drops at each sinking, stays in its limits and never leaves the Kraken angrier than normal. Solo and plain sims keep a fixed sea.
{const {Sim,TEMPER,crewBalance}=require('./sim.js'),make=(n,adapt=true)=>new Sim(5,'flintlock',{players:Array(n).fill('flintlock'),balance:crewBalance(n),adapt}),run=(s,sec,each)=>{for(let i=0;i<sec*60;i++){s.enemies.length=0;s.players.forEach(p=>{p.spawn=-1e9;p.pending=null;p.stir=0});each?.(s);s.step(1/60,[])}};
 const s=make(4);run(s,60);const calm=s.temper;assert(calm>TEMPER.start+.1&&s.balance.enemyHp>crewBalance(4).enemyHp*TEMPER.start);s.players[0].hp=0;run(s,.1);assert(s.temper<calm-.2,'one sinking in four eases the sea at once');const one=s.temper;s.players[1].hp=0;run(s,3);assert(s.temper<one-.2);
 run(s,20,s=>s.players.forEach((p,i)=>{if(i<2){p.dead=true;p.rescue=0}}));assert.equal(s.temper,TEMPER.min);
 const big=make(20);run(big,10);const was=big.temper;big.players[0].hp=0;run(big,.1);assert(was-big.temper<.06,'one sinking in twenty barely moves it');
 const top=make(2);top.t=200;run(top,320);assert(top.temper<=TEMPER.max&&top.temper>1.2);const boss=make(2);boss.temper=1.4;boss.t=537;run(boss,4);assert(boss.bossSpawn&&boss.temper<=1);
 const deep=new Sim(5,'flintlock',{players:Array(4).fill('flintlock'),balance:crewBalance(4,2),adapt:true,level:2});for(const i of [0,1])deep.players[i].hp=0;deep.rescue=false;run(deep,20);assert.equal(deep.temper,TEMPER.deep,'Level 2 eases less');const flat=make(4,false);run(flat,30);assert.equal(flat.temper,1);assert.equal(flat.balance.enemyHp,crewBalance(4).enemyHp);assert.equal(new Sim(5).adapt,false)}
// Everything the crew's screen blends between snapshots needs a pool, or co-op stops drawing.
{const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'coop.js'),'utf8'),pools=src.match(/this\.pools=\{([^}]*)\}/)[1],used=[...src.matchAll(/mixPool\('(\w+)'/g)].map(m=>m[1]);assert(used.length>=5);for(const k of used)assert(pools.includes(k+':[]'),'coop.js has no pool for '+k)}
const wait=ms=>new Promise(r=>setTimeout(r,ms));async function until(f,what,ms=6000){const end=Date.now()+ms;while(Date.now()<end){const v=f();if(v)return v;await wait(10)}throw Error('Timed out: '+what)}
(async()=>{
 assert.equal(NET.maxCrew,20,'default max crew is 20');
 const game=createServer({seed:42,maxCrew:3});await new Promise(r=>game.server.listen(0,'127.0.0.1',r));const port=game.server.address().port,room=game.room,get=(p,o={})=>new Promise((r,j)=>http.get({port,path:p,...o},x=>{x.resume();r(x)}).on('error',j));
 class Client{constructor(name,token){this.got=[];this.seq=0;this.bytes=0;this.ws=new WebSocket('ws://127.0.0.1:'+port+'/sea');this.ws.binaryType='arraybuffer';this.ws.onopen=()=>this.send({type:'join',name,token,primary:'harpoon',w:1280,h:720});this.ws.onmessage=e=>{if(typeof e.data==='string')this.got.push(JSON.parse(e.data));else{this.world=decodeWorld(e.data);this.bytes+=e.data.byteLength}}}
  send(o){this.ws.send(JSON.stringify(o))}last(t){return this.got.filter(m=>m.type===t).at(-1)}sail(x,y,s=false){this.ws.send(encodeInput(++this.seq,x,y,s))}}
 try{
  for(const p of ['/','/tome','/sim.js','/coop.js','/net.js','/room.js','/rtc.js','/portraits.js'])assert.equal((await get(p)).statusCode,200,p);
  for(const p of ['/package.json','/.git/config','/server.cjs','/wrangler.toml','/cloudflare/worker.js','/..%2fpackage.json','/balance-reports/','/supers','/level2'])assert.equal((await get(p)).statusCode,404,p+' must not be served');
  const foreign=await new Promise(r=>{const s=net.connect(port,'127.0.0.1',()=>s.write('GET /sea HTTP/1.1\r\nHost: 127.0.0.1:'+port+'\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: AAAAAAAAAAAAAAAAAAAAAA==\r\nOrigin: http://elsewhere.example\r\n\r\n'));s.on('data',d=>r(String(d)))});assert.match(foreign,/^HTTP\/1.1 403/,'other web pages cannot join');
  const a=new Client('Ann<b>');await until(()=>a.last('seat'),'first join');assert.equal(room.seats[0].name,'Annb');a.send({type:'start'});await wait(60);assert.equal(room.state,'lobby','one captain cannot sail alone');
  const b=new Client('Bo');await until(()=>a.last('lobby').crew.length===2,'second join');const c=new Client(''),d=new Client('Dee');await until(()=>c.last('busy')||d.last('busy'),'the fourth captain is turned away');const third=c.last('busy')?d:c;third.send({type:'leave'});await until(()=>room.seats.length===2,'leaving frees the seat');
  b.send({type:'name',name:'Blackbeard<b>'});await until(()=>room.seats[1].name==='Blackbeardb'&&a.last('lobby')?.crew[1]?.name==='Blackbeardb','live captain rename in lobby');
  b.send({type:'weapon',primary:'flintlock'});b.send({type:'weapon',primary:'__proto__'});await until(()=>room.seats[1].primary==='flintlock','weapon choice');a.send({type:'start'});await until(()=>a.world&&b.world,'both receive the sea');
  b.send({type:'name',name:'Mutiny'});await wait(40);assert.equal(room.seats[1].name,'Blackbeardb','cannot rename mid-voyage');
  const s=room.sim;assert.equal(s.players.length,2);assert.equal(a.last('start').seat,0);assert.equal(b.last('start').seat,1);assert.deepEqual(a.last('start').obstacles,s.obstacles);
  s.obstacles.length=0;const calm=setInterval(()=>{s.enemies=s.enemies.filter(e=>e.keep);for(const p of s.players){p.spawn=-1e9;p.shot=9}},5);
  const x0=s.p.x,y1=s.players[1].y;for(let i=0;i<60;i++){a.sail(1,0);await wait(16)}await until(()=>a.world.ack===a.seq,'inputs acknowledged');assert(s.p.x>x0+100,'input moves the right ship');assert(Math.abs(s.players[1].y-y1)<1,'and only that ship');await wait(500);const still=s.p.x;await wait(200);assert(Math.abs(s.p.x-still)<1,'a silent client stops instead of sailing on');
  assert(Math.abs(a.world.own.x-s.p.x)<1);assert(Math.abs(b.world.players[0].x-s.p.x)<1,'crewmates see each other');
  s.players[1].gold=s.players[1].next;s.checkLevel(s.players[1]);const card=(await until(()=>b.last('hud')?.pending&&b.last('hud'),'upgrade cards')).pending[0];assert(!a.last('hud').pending);const t=s.t;await until(()=>s.t>t+.2,'the sea keeps moving during an upgrade choice');assert(s.players[1].pending);b.send({type:'choose',id:'nonsense'});b.send({type:'choose',id:card.id});await until(()=>!s.players[1].pending,'choice applied');
  s.players[1].hp=0;await until(()=>a.world.players[1].dead&&a.got.some(m=>m.type==='fx'&&m.e.some(e=>e.type==='down')),'crew is told a ship sank');s.p.x=s.players[1].x+40;s.p.y=s.players[1].y;await until(()=>a.world.players[1].rescue>.2&&a.world.players[1].savior===0,'rescue progress reaches the screen');await until(()=>!a.world.players[1].dead,'rescued',RESCUE.time*1000+2000);assert(b.world.players[1].safe&&b.world.players[1].hull>.45);
  const token=b.last('welcome').token;b.ws.close();await until(()=>!room.seats[1].conn,'drop noticed');const b2=new Client('Bo',token);await until(()=>b2.last('start')&&b2.world,'reconnect returns to the same ship');assert.equal(b2.last('start').seat,1);assert(!s.players[1].gone);
  const late=new Client('Late');await until(()=>late.last('busy'),'no joining mid-voyage');late.ws.close();
  s.enemies.push({id:9,x:0,y:0,type:'kraken',angle:0,hit:0,keep:true,dead:true});clearInterval(calm);for(const p of s.players)p.hp=0;const end=await until(()=>a.last('end')&&b2.last('end'),'run ends when all are down');assert.equal(end.won,false);assert.equal(end.crew[0].rescues,1);assert.equal(end.crew[1].sunk,2);
  b2.got.length=0;b2.send({type:'harbor'});await until(()=>a.last('lobby').state==='lobby','back to harbor');b2.send({type:'start'});await until(()=>room.sim&&room.sim!==s,'sail again');
  {const w=room.sim;w.t=539.9;const boss=await until(()=>w.enemies.find(e=>e.type==='kraken'),'the Kraken rises');boss.x=-2000;boss.y=-2000;await until(()=>a.world.enemies.some(e=>e.type==='kraken'&&e.x<-1900)&&a.world.boss>.9,'its position is sent at any distance');w.damage(boss,1e9,'test');await until(()=>b2.got.some(m=>m.type==='hud'&&m.spoils>0),'the crew is told how long the bounty lasts');w.spoils=.1;const won=await until(()=>b2.last('end'),'sinking it ends the voyage');assert(won.won&&won.bossKilled);b2.send({type:'start'});await until(()=>room.sim!==w&&room.state==='playing','third voyage')}
  const p=room.sim.p;for(let i=0;i<650;i++)room.sim.addEnemy('fish',p.x+(i%26-13)*40,p.y+(Math.floor(i/26)-12)*25);const size=encodeWorld(room.sim,0,0,720,440).byteLength;assert(size<9000);
  a.ws.send(new Uint8Array(5000));await until(()=>!room.seats[0].conn,'an oversized message is cut off');
  console.log('Co-op server: serving, joining, input, upgrades, rescue, reconnect, end of run, refusals: passed ('+size+' bytes for a 650-enemy screen)');
 }finally{await game.close()}
 // 20-captain armada test: default maxCrew=20, hostOnly start/harbor authority, 21st captain rejection, offline flag & reconnect.
 const armada=createServer({seed:99,hostOnly:true,grace:15000});await new Promise(r=>armada.server.listen(0,'127.0.0.1',r));
 const aport=armada.server.address().port;
 class FleetClient{constructor(name,token){this.got=[];this.seq=0;this.ws=new WebSocket('ws://127.0.0.1:'+aport+'/sea');this.ws.binaryType='arraybuffer';this.ws.onopen=()=>this.send({type:'join',name,token,primary:'flintlock',w:1280,h:720});this.ws.onmessage=e=>{if(typeof e.data==='string')this.got.push(JSON.parse(e.data));else this.world=decodeWorld(e.data)}}send(o){this.ws.send(JSON.stringify(o))}last(t){return this.got.filter(m=>m.type===t).at(-1)}close(){this.ws.close()}}
 try{
  const ships=[];
  for(let i=0;i<20;i++){const c=new FleetClient('Cap'+(i+1));ships.push(c);await until(()=>c.last('welcome'),'join '+(i+1))}
  await until(()=>ships[0].last('lobby')?.crew.length===20,'all 20 in lobby');
  const extra=new FleetClient('Cap21');await until(()=>extra.last('busy'),'21st captain turned away');extra.close();
  ships[5].send({type:'start'});await wait(60);assert.equal(armada.room.state,'lobby','non-host cannot start hostOnly room');
  ships[0].send({type:'start'});await until(()=>ships.every(c=>c.world),'all 20 receive world snapshots');
  assert.equal(armada.room.sim.players.length,20);
  const tok7=ships[7].last('welcome').token;ships[7].close();
  await until(()=>ships[0].world?.players[7]?.offline,'dropped captain marked offline while in grace window');
  const back7=new FleetClient('Cap8',tok7);ships[7]=back7;
  await until(()=>back7.world&&!ships[0].world?.players[7]?.offline,'reconnected captain clears offline flag');
  for(let i=0;i<500;i++)armada.room.sim.addEnemy('shark',armada.room.sim.p.x+(i%25-12)*40,armada.room.sim.p.y+(Math.floor(i/25)-10)*28);
  const snap20=encodeWorld(armada.room.sim,0,0,720,440).byteLength;
  assert(snap20<9500,'20-ship crowded snapshot stays compact: '+snap20);
  for(const c of ships)c.close();
  console.log('20-captain armada: 20 joins, 21st refused, hostOnly authority, offline badge & reconnect, '+snap20+'B snapshot: passed');
 }finally{await armada.close()}
 process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
