'use strict';
// Headless co-op balance lab: skill-mixed bot crews that sail together and rescue each other.
//   node coop-lab.cjs                          200 games each for 1, 2 and 3 ships with the shipped CREW_BALANCE
//   node coop-lab.cjs --ships 2 --games 400 --seed 99
//   node coop-lab.cjs --ships 3 --pressure 1.2,1.4,1.6      enemy hull and damage times each value, on the same crews
//   node coop-lab.cjs --ships 2 --no-share                  each ship keeps the gold it collects, instead of splitting it
//   node coop-lab.cjs --ships 2 --balance '{"spawn":0.7}'   any balance settings on top of the shipped ones
const {Worker,isMainThread,parentPort}=require('node:worker_threads'),{availableParallelism}=require('node:os');
const {Sim,CREW_BALANCE,RESCUE}=require('./sim.js'),{LIMIT,Bot,cases,mix,simulate}=require('./balance-bot.cjs');
const READ=2.5; // seconds a player takes to pick an upgrade while the shared world keeps running

function crewGame(crew,seed,balance,share){
 const n=crew.length;if(n===1){const r=simulate({...crew[0],seed},balance);return{won:r.won,t:r.seconds,level:r.level,spread:0,sunk:r.won?0:1,rescues:0,whole:r.won,gap:0,close:r.minHp<.25,boss:r.bossKilled}}
 const s=new Sim(seed,crew[0].primary,{balance,headless:true,shareGold:share,players:crew.map(c=>c.primary)}).startDemo(),bots=crew.map(c=>new Bot(c)),since=crew.map(()=>null),leash=bots.map(b=>220+b.random()*260);let gap=0,samples=0;
 const view=s.players.map((p,i)=>({p,obstacles:s.obstacles,get t(){return s.t},get pending(){return p.pending},get enemies(){return s.enemies},get loot(){return s.loot},get radius(){return s.radiusOf(p)},
  // Rescue comes first, then staying near the crew; otherwise the bot plays its normal game.
  crewGoal(){let wreck=null,wd=Infinity,mate=null,md=Infinity;for(const q of s.players){if(q===p||q.gone)continue;const d=Math.hypot(q.x-p.x,q.y-p.y);if(q.dead){if(d<wd){wd=d;wreck=q}}else if(d<md){md=d;mate=q}}
   if(wreck){const pull=Math.min(p.hp<p.maxHp*.2?.7:1.6,Math.max(0,wd-RESCUE.radius*.4)/50);return{x:(wreck.x-p.x)/(wd||1)*pull,y:(wreck.y-p.y)/(wd||1)*pull}}
   if(mate&&md>leash[i])return{x:(mate.x-p.x)/md,y:(mate.y-p.y)/md};return null}}));
 while(s.status==='playing'&&s.t<LIMIT){
  s.step(1/60,s.players.map((p,i)=>{if(p.pending){if(since[i]===null)since[i]=s.t;if(s.t-since[i]>=READ){s.choose(bots[i].choose(view[i]),i);since[i]=null}else if(!p.dead&&s.t<bots[i].nextTick+.3)return bots[i].input}return p.dead?{}:bots[i].tick(view[i])}));
  s.events.length=0;if(s.tick%60===0){const a=s.players.filter(p=>!p.dead);for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){gap+=Math.hypot(a[i].x-a[j].x,a[i].y-a[j].y);samples++}}
 }
 const sum=k=>s.players.reduce((a,p)=>a+p[k],0);return{won:s.status==='won',t:s.t,level:sum('level')/n,spread:Math.max(...s.players.map(p=>p.level))-Math.min(...s.players.map(p=>p.level)),sunk:sum('sunk'),rescues:sum('rescues'),whole:s.status==='won'&&s.players.every(p=>!p.dead),gap:samples?gap/samples:0,close:false,boss:s.bossKilled};
}
if(!isMainThread)parentPort.on('message',j=>parentPort.postMessage({k:j.k,r:crewGame(j.crew,j.seed,j.balance,j.share)}));
else{
 const args=process.argv.slice(2),opt=(k,d)=>{const i=args.indexOf('--'+k);return i<0?d:args[i+1]};
 const ships=String(opt('ships','1,2,3')).split(',').map(Number),games=+opt('games',200),seed=+opt('seed',7812),pressures=String(opt('pressure','1')).split(',').map(Number),extra=JSON.parse(opt('balance','{}'));
 const clamp=v=>Math.round(Math.max(.25,Math.min(2,v))*1000)/1000,cells=[],jobs=[];
 for(const n of ships){const all=cases(games*n,mix(seed+n));for(const k of pressures){const base={...CREW_BALANCE[n],...extra},balance={...base,enemyHp:clamp(base.enemyHp*k),enemyDamage:clamp(base.enemyDamage*k)},cell={n,k,balance,out:[]};cells.push(cell);for(let g=0;g<games;g++)jobs.push({k:cells.length-1,crew:all.slice(g*n,g*n+n),seed:mix(seed*31+g),balance,share:!args.includes('--no-share')})}}
 let live=0;const size=Math.max(1,Math.min(+opt('workers',7),availableParallelism()-1));
 for(let i=0;i<size;i++){const w=new Worker(__filename);live++;const next=()=>{const j=jobs.shift();if(j)w.postMessage(j);else{w.terminate();if(!--live)report()}};w.on('message',m=>{cells[m.k].out.push(m.r);next()});w.on('error',e=>{console.error(e);process.exit(1)});next()}
 function report(){const pct=v=>(100*v).toFixed(0)+'%';console.log('ships pressure | games  wins  (95% range)  | all afloat at end  sinkings  rescues  avg run  avg level  level spread  avg gap  reached Kraken  fight in wins | balance');
  for(const c of cells){const a=c.out,n=a.length,w=a.filter(r=>r.won),avg=k=>a.reduce((x,r)=>x+ +r[k],0)/n,p=avg('won'),z=1.96,den=1+z*z/n,mid=(p+z*z/2/n)/den,m=z*Math.sqrt(p*(1-p)/n+z*z/4/n/n)/den,t=Math.round(avg('t'));
   console.log(String(c.n).padStart(5),String(c.k).padStart(8),'|',String(n).padStart(5),pct(p).padStart(5),('('+pct(mid-m)+'-'+pct(mid+m)+')').padStart(13),'|',pct(avg('whole')).padStart(17),avg('sunk').toFixed(1).padStart(9),avg('rescues').toFixed(1).padStart(8),(Math.floor(t/60)+':'+String(t%60).padStart(2,'0')).padStart(8),avg('level').toFixed(1).padStart(10),avg('spread').toFixed(1).padStart(13),avg('gap').toFixed(0).padStart(8),pct(a.filter(r=>r.t>=540).length/n).padStart(15),(w.length?Math.round(w.reduce((x,r)=>x+r.t-540,0)/w.length)+' s':'-').padStart(14),'|',JSON.stringify(c.balance))}}
}
