'use strict';
// Multi-ship load bench. Puts N bot ships in one headless world for a whole run and times only sim.step().
//   node mp-bench.cjs                         1, 8, 20 and 50 ships, spread out and sailing together, 600 s each
//   node mp-bench.cjs --players 8,20 --modes together --seconds 120 --seed 42 --verbose
// Bots are kept alive by default so every run reaches the late-game load; pass --mortal to let them sink.
// "spread" sends each ship to its own patch of sea; "together" keeps the whole fleet on one screen.
const {Sim}=require('./sim.js');const {performance}=require('node:perf_hooks');
const args=process.argv.slice(2),opt=(k,d)=>{let i=args.indexOf('--'+k);return i<0?d:args[i+1]};
const counts=String(opt('players','1,8,20,50')).split(',').map(Number),modes=String(opt('modes','spread,together')).split(','),seconds=+opt('seconds',600),seed=+opt('seed',7812),mortal=args.includes('--mortal'),verbose=args.includes('--verbose');
const VIEW_X=700,VIEW_Y=420; // half of a 1280x720 view plus the margin a server would send

function upgrade(p,o){if(o.id==='repair'&&p.hp<p.maxHp*.6)return 100;if(o.kind==='weapon')return 40+o.rank*2+(o.id==='broadside'?8:o.id==='anchors'?7:0);return o.id==='damage'?32:o.id==='rate'?30:o.id==='hull'?24:o.id==='magnet'?20:10}
// Cheap bot: flee close enemies, stay near its home patch, otherwise collect the nearest coin. Decides ten times a second.
class Fleet{
 constructor(sim,mode){this.sim=sim;this.coins=new Map();let n=sim.players.length;this.leash=mode==='together'?200:450;this.bots=sim.players.map((p,i)=>{let a=i*2.399963,r=mode==='together'||n===1?0:1900*Math.sqrt((i+.5)/n);return{hx:Math.cos(a)*r,hy:Math.sin(a)*r,input:{x:0,y:0,super:false}}})}
 index(){this.coins.clear();for(let c of this.sim.loot){let k=Math.floor(c.x/256)*8192+Math.floor(c.y/256),l=this.coins.get(k);if(!l)this.coins.set(k,l=[]);l.push(c)}}
 think(p,b){let s=this.sim,x=0,y=0,close=0;s.grid.near(p.x,p.y,220,e=>{let dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;if(d<220)close++;if(d<125){x+=dx/d*(1-d/125)*2;y+=dy/d*(1-d/125)*2}});
  let hx=b.hx-p.x,hy=b.hy-p.y,hd=Math.hypot(hx,hy);if(hd>this.leash){x+=hx/hd*.8;y+=hy/hd*.8}else{let best=null,bd=Infinity,cx=Math.floor(p.x/256),cy=Math.floor(p.y/256);for(let a=cx-1;a<=cx+1;a++)for(let c=cy-1;c<=cy+1;c++){let l=this.coins.get(a*8192+c);if(l)for(let q of l){if(q.dead)continue;let d=(q.x-p.x)**2+(q.y-p.y)**2;if(d<bd){bd=d;best=q}}}if(best){let d=Math.sqrt(bd)||1;x+=(best.x-p.x)/d*.8;y+=(best.y-p.y)/d*.8}}
  b.input={x,y,super:close>7||p.hp<p.maxHp*.4}}
 inputs(){let s=this.sim;if(s.tick%30===0)this.index();return s.players.map((p,i)=>{let b=this.bots[i];if(!p.dead&&(s.tick+i)%6===0)this.think(p,b);return b.input})}
}
const pct=(sorted,q)=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*q))],mean=a=>{let t=0;for(let v of a)t+=v;return a.length?t/a.length:0};

function run(n,mode){
 const s=new Sim(seed,'flintlock',{players:Array.from({length:n},(_,i)=>i%2?'harpoon':'flintlock'),headless:true}).startDemo(),fleet=new Fleet(s,mode);
 let all=[],minute=[],worst=0,next=60,peak={enemies:0,screen:0,shots:0,loot:0,ships:0,coins:0};
 if(verbose)console.log('\n'+n+' ships, '+mode+'\n min enemies shots  loot | busiest screen: enemies ships coins | step ms: mean   p99    max');
 let screen=0,ships=0,coins=0;
 while(s.status==='playing'&&s.t<seconds){
  for(let p of s.players){if(p.dead)continue;if(!mortal)p.hp=p.maxHp;if(p.pending){let o=p.pending.slice().sort((a,b)=>upgrade(p,b)-upgrade(p,a))[0];s.choose(o.id,p.i)}}
  const input=fleet.inputs(),t0=performance.now();s.step(1/60,input);const ms=performance.now()-t0;all.push(ms);minute.push(ms);s.events.length=0;
  if(s.tick%30===0)for(let p of s.players){if(p.dead)continue;let e=0,o=0;s.grid.near(p.x,p.y,VIEW_X,q=>{if(Math.abs(q.x-p.x)<VIEW_X&&Math.abs(q.y-p.y)<VIEW_Y)e++});for(let q of s.players)if(!q.dead&&Math.abs(q.x-p.x)<VIEW_X&&Math.abs(q.y-p.y)<VIEW_Y)o++;if(e>screen){screen=e;ships=o}let c=0;for(let q of s.loot)if(Math.abs(q.x-p.x)<VIEW_X&&Math.abs(q.y-p.y)<VIEW_Y)c++;if(c>coins)coins=c}
  peak.enemies=Math.max(peak.enemies,s.enemies.length);peak.shots=Math.max(peak.shots,s.shots.length);peak.loot=Math.max(peak.loot,s.loot.length);
  if(s.t+1e-8>=next||((s.status!=='playing'||s.t>=seconds)&&minute.length>=600)){let sorted=minute.slice().sort((a,b)=>a-b),m=mean(minute);worst=Math.max(worst,m);
   if(verbose)console.log(String(next/60).padStart(4),String(s.enemies.length).padStart(7),String(s.shots.length).padStart(5),String(s.loot.length).padStart(5),'|',String(screen).padStart(23),String(ships).padStart(5),String(coins).padStart(5),'|',m.toFixed(3).padStart(14),pct(sorted,.99).toFixed(2).padStart(6),sorted.at(-1).toFixed(2).padStart(6));
   if(screen>peak.screen){peak.screen=screen;peak.ships=ships}peak.coins=Math.max(peak.coins,coins);screen=0;ships=0;coins=0;minute=[];next+=60}
 }
 const sorted=all.slice().sort((a,b)=>a-b),afloat=s.players.filter(p=>!p.dead);
 return{n,mode,mean:mean(all),p99:pct(sorted,.99),max:sorted.at(-1),worst,...peak,kills:s.kills,level:mean(s.players.map(p=>p.level)),afloat:afloat.length,t:s.t,over:all.filter(v=>v>1000/60).length};
}

const rows=[];for(const n of counts)for(const mode of n===1?['solo']:modes){const r=run(n,mode);rows.push(r);if(!verbose)console.error('done: '+n+' ships '+mode+' ('+Math.round(r.t)+' s simulated)')}
console.log('\nMulti-ship bench: '+seconds+' s runs, seed '+seed+', bots '+(mortal?'mortal':'kept alive')+'. Step times are sim.step() only, in ms; one 60 Hz tick is 16.67 ms.');
console.log('ships mode      mean   p99    max  worst-minute  %of 60Hz tick  ticks>16.7ms | peak enemies  busiest screen (ships on it)  coins on a screen  peak shots  peak loot | kills  avg level');
for(const r of rows)console.log(String(r.n).padStart(5),r.mode.padEnd(8),r.mean.toFixed(2).padStart(5),r.p99.toFixed(2).padStart(6),r.max.toFixed(1).padStart(6),r.worst.toFixed(2).padStart(13),(r.worst/(1000/60)*100).toFixed(1).padStart(13)+'%',String(r.over).padStart(13),'|',String(r.enemies).padStart(12),String(r.screen).padStart(15),('('+r.ships+')').padStart(14),String(r.coins).padStart(18),String(r.shots).padStart(11),String(r.loot).padStart(10),'|',String(r.kills).padStart(5),r.level.toFixed(1).padStart(10));
console.log('\nnode '+process.version+', '+require('os').cpus()[0].model.trim());
