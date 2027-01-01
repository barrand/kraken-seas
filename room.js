// Authoritative co-op room shared by Node (server.cjs) and the browser Host Web Worker (rtc.js).
(function initRoom(g){'use strict';
if(typeof module!=='undefined'&&typeof require==='function'){Object.assign(g,require('./sim.js'),require('./net.js'))}
const webCrypto=g.crypto||(typeof require==='function'?require('node:crypto').webcrypto:null);
const perf=g.performance||(typeof require==='function'?require('node:perf_hooks').performance:Date);
const DT=1/g.NET.tickRate,GRACE=8000,SHARED=new Set(['boss','bossKilled','miniBoss','miniBossKilled','down','rescued']),IMPORTANT_FX=new Set(['warning','slam','wave','explosion','keg','dash','freeze','dread','fling','lure','geyser']);
const cleanName=v=>String(v??'').replace(/[\p{C}<>&"]/gu,'').trim().slice(0,14);
const size=(v,d)=>Number.isFinite(v)?Math.max(400,Math.min(2200,v)):d;
function randHex(n){const a=new Uint8Array(n);webCrypto.getRandomValues(a);let s='';for(let i=0;i<n;i++)s+=a[i].toString(16).padStart(2,'0');return s}
function randSeed(){const a=new Uint32Array(1);webCrypto.getRandomValues(a);return a[0]>>>0}
class Room{
 constructor(options={}){this.options=options;this.max=options.maxCrew||g.NET.maxCrew;this.hostOnly=!!options.hostOnly;this.grace=options.grace??GRACE;this.state='lobby';this.level=options.level===2?2:1;this.seats=[];this.sim=null;this.last=perf.now();this.timer=setInterval(()=>this.loop(),6)}
 stop(){clearInterval(this.timer);for(const s of this.seats)s.conn?.close(1001)}
 all(o){for(const s of this.seats)s.conn?.json(o)}
 lobby(){this.all({type:'lobby',state:this.state,level:this.level,max:this.max,hostOnly:this.hostOnly,code:this.options.code||'',urls:this.options.urls||[],crew:this.seats.map((s,i)=>({name:s.name,primary:s.primary,online:!!s.conn,host:i===0}))});this.seats.forEach((s,i)=>s.conn?.json({type:'seat',seat:i,host:i===0}))}
 connect(conn){let seat=null;
  conn.onmessage=(data,binary)=>{
   if(binary){const v=data instanceof DataView?data:data instanceof ArrayBuffer?new DataView(data):new DataView(data.buffer,data.byteOffset,data.byteLength);const inp=g.decodeInput(v);if(inp&&seat)this.input(seat,inp);return}
   let m;try{m=typeof data==='string'?JSON.parse(data):JSON.parse(String(data))}catch{return conn.close(1003)}if(!m||typeof m!=='object')return;
   if(m.type==='join'&&!seat){seat=this.join(conn,m);return}if(!seat)return;
   const isHost=!this.hostOnly||seat===this.seats[0];
   if(m.type==='name'&&this.state!=='playing'){seat.name=cleanName(m.name)||'Captain '+(this.seats.indexOf(seat)+1);this.lobby()}
   else if(m.type==='weapon'&&this.state!=='playing'&&g.captainOf(m.primary)){seat.primary=m.primary;this.lobby()}
   else if(m.type==='level'&&this.state!=='playing'&&isHost){this.level=m.level===2?2:1;this.lobby()}
   else if(m.type==='view'){seat.w=size(m.w,1280);seat.h=size(m.h,720)}
   else if(m.type==='start'&&this.state!=='playing'&&isHost)this.start();
   else if(m.type==='harbor'&&this.state==='ended'&&isHost){this.state='lobby';this.sim=null;this.lobby()}
   else if(m.type==='choose'&&this.state==='playing'&&this.sim.choose(m.id,seat.i))this.hud(seat,true);
   else if(m.type==='leave'){seat.quit=true;conn.close(1000)}};
  conn.onclose=()=>{if(seat&&seat.conn===conn)this.drop(seat)}}
 join(conn,m){
  const back=typeof m.token==='string'&&this.seats.find(s=>s.token===m.token);
  if(back){back.conn?.close(1000);back.conn=conn;back.w=size(m.w,1280);back.h=size(m.h,720);back.queue=[];back.seq=null;clearTimeout(back.timer);conn.json({type:'welcome',token:back.token});
   if(this.state==='playing'){if(this.sim.players[back.i])this.sim.players[back.i].offline=false;this.sim.rejoin(back.i);conn.json(this.briefing(back));this.hud(back,true);this.all({type:'notice',text:back.name+' rejoined the sea'})}this.lobby();return back}
  if(this.state==='playing'){conn.json({type:'busy',reason:'A voyage is under way. You can join when it ends.'});return null}
  if(this.seats.length>=this.max){conn.json({type:'busy',reason:'This crew already has '+this.max+' captains.'});return null}
  const seat={token:randHex(12),name:cleanName(m.name)||'Captain '+(this.seats.length+1),primary:g.captainOf(m.primary)?m.primary:'flintlock',conn,i:-1,w:size(m.w,1280),h:size(m.h,720),queue:[],now:{x:0,y:0},ack:0,seq:null,starved:0,hudText:''};
  this.seats.push(seat);conn.json({type:'welcome',token:seat.token});this.lobby();return seat}
 drop(seat){seat.conn=null;seat.queue=[];seat.now={x:0,y:0};
  if(this.state!=='playing'){this.seats=this.seats.filter(s=>s!==seat);if(!this.seats.length){this.state='lobby';this.sim=null}return this.lobby()}
  if(this.sim?.players[seat.i])this.sim.players[seat.i].offline=true;
  const gone=()=>{if(this.state!=='playing'||seat.conn)return;if(this.sim.players[seat.i])this.sim.players[seat.i].offline=false;this.sim.leave(seat.i);this.all({type:'notice',text:seat.name+' left the crew'});if(this.seats.every(s=>!s.conn)){this.state='lobby';this.sim=null;this.seats=[]}};
  if(seat.quit)gone();else{this.all({type:'notice',text:seat.name+' lost connection'});clearTimeout(seat.timer);seat.timer=setTimeout(gone,this.grace);seat.timer.unref?.()}}
 briefing(seat){return{type:'start',seed:this.seed,level:this.sim.level,seat:seat.i,hostOnly:this.hostOnly,code:this.options.code||'',obstacles:this.sim.obstacles,crew:this.seats.map((s,i)=>({name:s.name,primary:s.primary,host:i===0}))}}
 start(){this.seats=this.seats.filter(s=>s.conn);const n=this.seats.length;if(n<2){this.state='lobby';this.sim=null;return this.lobby()}
  this.seed=this.options.seed??randSeed();const bal=this.options.balance||g.crewBalance(n,this.level);
  this.sim=new g.Sim(this.seed,this.seats[0].primary,{players:this.seats.map(s=>s.primary),balance:bal,level:this.level,adapt:this.options.adapt!==false}).startDemo();this.mood=0;this.moodAt=0;this.state='playing';this.fx=[];this.news=[];this.last=perf.now();this.acc=0;
  this.seats.forEach((s,i)=>{Object.assign(s,{i,queue:[],now:{x:0,y:0},ack:0,seq:null,starved:0,hudText:''});s.conn.json(this.briefing(s));this.hud(s,true)})}
 input(seat,inp){if(this.state!=='playing')return;if(seat.seq!==null&&((inp.seq-seat.seq)&65535)>32767)return;seat.seq=inp.seq;seat.queue.push(inp);
  if(seat.queue.length>8){const cut=seat.queue.splice(0,seat.queue.length-3);seat.ack=cut.at(-1).seq;if(cut.some(c=>c.super))seat.queue[0].super=true}}
 loop(){const now=perf.now(),dt=(now-this.last)/1000;this.last=now;if(this.state!=='playing')return;this.acc=Math.min(.25,this.acc+dt);while(this.acc>=DT&&this.state==='playing'){this.acc-=DT;this.tick()}}
 tick(){const s=this.sim;
  const inputs=this.seats.map(q=>{const next=q.queue.shift();if(next){q.ack=next.seq;q.now=next;q.starved=0;return{...next,viewW:q.w,viewH:q.h}}if(++q.starved>18)q.now={x:0,y:0};return{x:q.now.x,y:q.now.y,super:false,viewW:q.w,viewH:q.h}});
  s.step(DT,inputs);s.grid.builtTick=s.tick;s.grid.builtId=s.id;
  // Tell the crew when the sea's temper clearly changes, at most every 20 seconds.
  if(s.adapt&&s.t>=this.moodAt&&s.status==='playing'){const m=this.mood,now=s.temper>(m===1?1.12:1.2)?1:s.temper<(m===-1?.88:.8)?-1:0;if(now!==m){this.mood=now;this.moodAt=s.t+20;this.all({type:'notice',text:now>m?(now===1?'The sea grows angry':'The sea stirs again'):now===-1?'The sea takes pity':'The sea settles'})}}
  if(s.effects.length){this.fx.push(...s.effects);s.effects.length=0}if(s.events.length){this.news.push(...s.events);s.events.length=0}
  const done=s.status!=='playing',sendEvery=this.seats.length>4?3:g.NET.sendEvery;if(s.tick%sendEvery&&!done)return;
  for(const q of this.seats){if(!q.conn)continue;const hw=q.w/2,hh=q.h/2,p=s.players[q.i];
   if((q.conn.backlog||0)<262144)q.conn.binary(g.encodeWorld(s,q.i,q.ack,hw+80,hh+80));
   const f=[];let minor=0;for(let i=0;i<this.fx.length;i++){const x=this.fx[i];if(Math.abs(x.x-p.x)>=hw+300||Math.abs(x.y-p.y)>=hh+300)continue;const imp=IMPORTANT_FX.has(x.kind);if(!imp&&minor>=45)continue;if(!imp)minor++;f.push({...x,x:Math.round(x.x),y:Math.round(x.y)})}
   const e=this.news.filter(v=>v.player===q.i||SHARED.has(v.type));
   if(f.length||e.length)q.conn.json({type:'fx',t:s.t,f,e});if(done||s.tick%12===0||e.some(v=>v.type==='level'))this.hud(q)}
  this.fx.length=0;this.news.length=0;if(done)this.finish()}
 hud(q,force){const s=this.sim,p=s.players[q.i],o={type:'hud',hp:Math.round(p.hp*10)/10,maxHp:p.maxHp,level:p.level,gold:Math.round(p.gold*10)/10,next:p.next,totalGold:Math.floor(p.totalGold),kills:s.kills,primaryRank:p.primaryRank,passives:p.passives,speed:p.speed*(1-.18*(p.drag||0)),magnet:p.magnet,super:Math.round(p.super*10)/10,superUnlocked:p.superUnlocked,boss:s.bossSpawn,spoils:Math.ceil(s.spoils||0),pending:p.pending},text=JSON.stringify(o);if(!force&&text===q.hudText)return;q.hudText=text;q.conn?.json(o)}
 finish(){const s=this.sim;this.state='ended';const summary={type:'end',won:s.status==='won',t:s.t,kills:s.kills,bossKilled:s.bossKilled,hostOnly:this.hostOnly,crew:this.seats.map(q=>{const p=s.players[q.i];return{name:q.name,level:p.level,gold:p.coins,sunk:p.sunk,rescues:p.rescues,afloat:!p.dead}})};
  this.all(summary);this.options.onEnd?.(summary);const before=this.seats.length;this.seats=this.seats.filter(q=>q.conn);if(this.seats.length!==before||!this.seats.length)this.lobby();if(!this.seats.length){this.state='lobby';this.sim=null}}
}
g.Room=Room;g.__initRoom=initRoom;if(typeof module!=='undefined')module.exports={Room};
})(globalThis);
