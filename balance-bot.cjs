'use strict';
const {Sim,WORLD_RADIUS,bossOf}=require('./sim.js');
const LIMIT=1200; // a simulated run that has not sunk the Kraken after 20 minutes counts as a loss
const DT=1/60, VIEW_W=1280, VIEW_H=720;
const DIRS=Array.from({length:8},(_,i)=>({x:Math.round(Math.cos(i*Math.PI/4)),y:Math.round(Math.sin(i*Math.PI/4))})).concat({x:0,y:0});
const PROFILES=[
 {name:'beginner',share:.15,interval:.55,awareness:170,look:.35,safety:1.25,mistake:.20,choiceError:.50,superUse:.35},
 {name:'casual',share:.30,interval:.35,awareness:220,look:.48,safety:1.7,mistake:.12,choiceError:.32,superUse:.65},
 {name:'intermediate',share:.35,interval:.22,awareness:270,look:.60,safety:2.3,mistake:.065,choiceError:.17,superUse:.83},
 {name:'advanced',share:.15,interval:.15,awareness:310,look:.75,safety:2.9,mistake:.025,choiceError:.075,superUse:.95},
 {name:'expert',share:.05,interval:.10,awareness:350,look:.85,safety:3.4,mistake:.01,choiceError:.025,superUse:.99}
];
const STRATEGIES=['adaptive','offensive','defensive','specialist','generalist','speed','random'];
const STRATEGY_WEIGHTS=[.38,.18,.12,.12,.10,.06,.04];
function mix(n){n=(n^n>>>16)>>>0;n=Math.imul(n,0x7feb352d);n=(n^n>>>15)>>>0;n=Math.imul(n,0x846ca68b);return (n^n>>>16)>>>0}
function rng(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
function pickWeighted(list,weights,u){for(let i=0;i<list.length-1;i++){u-=weights[i];if(u<0)return list[i]}return list.at(-1)}
function cases(n,seed=7812){
 const random=rng(mix(seed));
 function stratify(items,weights){const out=Array.from({length:n},(_,i)=>pickWeighted(items,weights,(i+.5)/n));for(let i=n-1;i>0;i--){let j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
 const profiles=stratify(PROFILES,PROFILES.map(p=>p.share)),strategies=stratify(STRATEGIES,STRATEGY_WEIGHTS),primaryOffset=Math.floor(random()*2);
 return profiles.map((profile,i)=>({id:i,seed:i===0?seed:mix(seed+i*101),botSeed:mix(seed^Math.imul(i+1,0x9e3779b9)),profile:profile.name,strategy:strategies[i],primary:(i+primaryOffset)%2?'harpoon':'flintlock'}));
}
function upgradeScore(s,o,strategy){
 const p=s.p,hp=p.hp/p.maxHp,weapon=o.kind==='weapon',newWeapon=weapon&&!o.rank,rank=o.rank;
 let v=weapon?(newWeapon?49:52+rank*3):({damage:46,rate:43,hull:35,magnet:34,speed:33,repair:25}[o.id]||20);
 if(o.id===p.primary)v+=rank===2||rank===4?15:4;
 if(o.id==='anchors'||o.id==='broadside')v+=5;
 if(o.id==='repair')v+=Math.max(0,.8-hp)*96;
 if(o.id==='hull')v+=Math.max(0,.85-hp)*35;
 if(o.id==='magnet'&&p.magnet<100)v+=8;
 if(o.id==='speed'&&p.speed<1.18)v+=5;
 if(strategy==='offensive')v+=weapon||['damage','rate'].includes(o.id)?15:-10;
 if(strategy==='defensive')v+=['hull','repair','anchors'].includes(o.id)?25:weapon?0:-4;
 if(strategy==='specialist')v+=weapon?(newWeapon?-18:18+rank*3):0;
 if(strategy==='generalist')v+=newWeapon?30:weapon?-6:0;
 if(strategy==='speed')v+=['speed','magnet'].includes(o.id)?32:0;
 return v;
}
class Bot{
 constructor(config){this.random=rng(config.botSeed);this.profile=PROFILES.find(p=>p.name===config.profile);if(!this.profile)throw Error('Unknown profile '+config.profile);this.strategy=config.strategy;this.input={x:0,y:0,super:false,viewW:VIEW_W,viewH:VIEW_H};this.nextTick=0;this.lastPos=null;this.stuck=0;this.mistakes=0;this.randomChoices=0;this.forgotSuper=0;this.nextSuperCheck=0;this.wander=this.random()*Math.PI*2;this.finds=config.finds??2;this.way=null}
 choose(s){const list=s.pending;if(this.strategy==='random'||this.random()<this.profile.choiceError){this.randomChoices++;return list[Math.floor(this.random()*list.length)].id}let best=-Infinity,id;for(const o of list){const v=upgradeScore(s,o,this.strategy)+(this.random()-.5)*8;if(v>best){best=v;id=o.id}}return id}
 // A spot of open water some way off.
 haven(s){const p=s.p;for(let k=0;k<60;k++){const a=this.random()*Math.PI*2,r=480+this.random()*300,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;if(Math.hypot(x,y)<WORLD_RADIUS-300&&(s.terrain?s.terrain.depth(x,y)>45:s.obstacles.every(o=>Math.hypot(o.x-x,o.y-y)>o.r+50)))return{x,y}}return{x:0,y:0}}
 toFind(s,f){const p=s.p,dx=f.x-p.x,dy=f.y-p.y,d=Math.hypot(dx,dy)||1;if(d<50)return[dx/d*.3,dy/d*.3];const T=s.terrain;if(!T||T.clear(p.x,p.y,f.x,f.y,20))return[dx/d*1.6,dy/d*1.6];
  if(this.way?.f!==f)this.way={f,map:T.reach(f.x,f.y)};const n=Math.sqrt(T.nav.length),a=Math.floor((p.x+n*32)/64),b=Math.floor((p.y+n*32)/64);let best=this.way.map[b*n+a],to=null;for(let v=-3;v<4;v++)for(let u=-3;u<4;u++){const q=this.way.map[(b+v)*n+a+u],x=(a+u+.5)*64-n*32,y=(b+v+.5)*64-n*32;if(q<best&&T.clear(p.x,p.y,x,y,30)){best=q;to=[x-p.x,y-p.y]}}
  if(!to)return[dx/d,dy/d];const m=Math.hypot(...to)||1;return[to[0]/m*1.6,to[1]/m*1.6]}
 tick(s){
  if(s.t+1e-9<this.nextTick)return this.input;
  const p=s.p,q=this.profile,r=this.random;this.nextTick=s.t+q.interval*(.8+.4*r());
  const movement=this.lastPos?Math.hypot(p.x-this.lastPos.x,p.y-this.lastPos.y):100;this.lastPos={x:p.x,y:p.y};
  this.stuck=movement<q.interval*22?this.stuck+1:0;
  // Only visible threats; a player cannot avoid enemies or collect loot outside the visible region.
  const threats=[];let close=0,ice=null;
  for(const e of s.enemies){const dx=e.x-p.x,dy=e.y-p.y,d2=dx*dx+dy*dy;if(d2>q.awareness*q.awareness||Math.abs(dx)>VIEW_W/2||Math.abs(dy)>VIEW_H/2)continue;const d=Math.sqrt(d2)||1;if(e.frozen>.4){if(!ice||d<ice.d)ice={dx,dy,d};continue}if(e.scared>.4)continue;threats.push({e,dx,dy,d});if(d<210)close++}
  let gx=0,gy=0,best=-Infinity;
  for(const c of s.loot){const dx=c.x-p.x,dy=c.y-p.y,d2=dx*dx+dy*dy;if(d2>Math.min(q.awareness+70,VIEW_H/2)**2)continue;const d=Math.sqrt(d2)||1;if(d<p.magnet*.65&&!c.heal)continue;const score=(c.heal? (1-p.hp/p.maxHp)*240:25+Math.min(c.value,10)*9)/(32+d);if(score>best){best=score;gx=dx/d;gy=dy/d}}
  if(best===-Infinity){let nearest=threats.reduce((a,b)=>!a||b.d<a.d?b:a,null);if(nearest&&nearest.d>150){gx=nearest.dx/nearest.d*.55;gy=nearest.dy/nearest.d*.55}else{this.wander+=(r()-.5)*.6;gx=Math.cos(this.wander)*.65;gy=Math.sin(this.wander)*.65}}
  const bossGoal=bossOf(s.enemies);
  if(bossGoal){const dx=bossGoal.x-p.x,dy=bossGoal.y-p.y,d=Math.hypot(dx,dy)||1;if(d>240){gx=dx/d;gy=dy/d}} // close in on mini-bosses and the Kraken
  if(ice){gx=ice.dx/ice.d;gy=ice.dy/ice.d} // ram frozen foes while Deep Freeze lasts
  const find=!bossGoal&&p.finds<this.finds&&s.finds?.[0];if(find){const v=this.toFind(s,find);gx=v[0];gy=v[1]} // sail to the captain's next find and hold its ring
  if(!p.strikes)this.flee=null;else if(!find){if(!this.flee||Math.hypot(p.x-this.flee.x,p.y-this.flee.y)<90)this.flee=this.haven(s);const v=this.toFind(s,this.flee);gx=v[0];gy=v[1]} // the deep is stirring: sail on
  const crew=s.crewGoal?.();if(crew){gx=crew.x;gy=crew.y} // co-op only: rescue a wreck or rejoin the crew
  if(s.terrain&&(gx||gy)){const t=bossGoal||!find&&s.loot.find(c=>!c.dead&&c.heal);if(t&&!s.terrain.clear(p.x,p.y,t.x,t.y,20)){const v=s.terrain.steer(s.terrain.field(t.x,t.y),p.x,p.y);if(v){gx=v[0];gy=v[1]}}}
  let preferred=DIRS[8],bestScore=-Infinity;const travel=176*p.speed*q.look;
  const localIslands=s.obstacles.filter(a=>Math.abs(a.x-p.x)<a.r+travel+50&&Math.abs(a.y-p.y)<a.r+travel+50);
  for(const dir of DIRS){const m=Math.hypot(dir.x,dir.y)||1,ux=dir.x/m,uy=dir.y/m,px=p.x+ux*travel,py=p.y+uy*travel;let risk=0;
   for(const {e,dx,dy,d} of threats){
    const ex=e.x-dx/d*e.speed*q.look*.65,ey=e.y-dy/d*e.speed*q.look*.65;
    const end=Math.hypot(ex-px,ey-py),mid=Math.hypot(e.x-dx/d*e.speed*q.look*.3-(p.x+ux*travel*.5),e.y-dy/d*e.speed*q.look*.3-(p.y+uy*travel*.5));
    const clearance=Math.min(end,mid)-e.r-s.radius;
    risk+=Math.max(0,1-clearance/85)**2*(e.type==='kraken'||e.type==='hermit'||e.type==='flagship'?2:1);
    if(e.warn&&e.type==='kraken'&&Math.hypot(px-e.tx,py-e.ty)<95)risk+=4;
    // Keep out of the lane of anything that is winding up or charging.
    if((e.state===1||e.state===2)&&(e.type==='pike'||e.type==='roller'||e.type==='marrow')){const ax=px-e.x,ay=py-e.y,along=ax*e.cx+ay*e.cy;if(along>0&&along<360&&Math.abs(ax*e.cy-ay*e.cx)<e.r+s.radius+22)risk+=3}
    if((e.warn||e.charge>0)&&e.type==='hermit'&&Math.hypot(px-(e.x+e.cx*95),py-(e.y+e.cy*95))<95)risk+=3.5;
   }
   if(p.strike&&Math.hypot(px-p.strike.x,py-p.strike.y)<110)risk+=3;
   if(s.terrain){for(const h of s.hazards)if(Math.hypot(px-h.x-(h.vx||0)*q.look,py-h.y-(h.vy||0)*q.look)<h.r+s.radius+14)risk+=1.6}
   let obstacleRisk=0;if(s.terrain)for(const k of [.35,1]){const depth=s.terrain.depth(p.x+ux*travel*k,p.y+uy*travel*k);if(depth<s.radius+8)obstacleRisk+=k<1?.9:.5}for(const a of localIslands){const ax=a.x-p.x,ay=a.y-p.y,along=Math.max(0,Math.min(travel,ax*ux+ay*uy)),d=Math.hypot(ax-ux*along,ay-uy*along);if(d<a.r+s.radius+10)obstacleRisk+=Math.max(0,1-(d-a.r-s.radius)/30)}
   if(Math.hypot(px,py)>WORLD_RADIUS-60)obstacleRisk+=2;
   let score=(ux*gx+uy*gy)*1.4-q.safety*risk-1.8*obstacleRisk+(dir.x===this.input.x&&dir.y===this.input.y?.10:0)+(r()-.5)*.10;
   if(!dir.x&&!dir.y)score-=this.stuck>1?.9:.25;if(score>bestScore){bestScore=score;preferred=dir}
  }
  if(r()<q.mistake){this.mistakes++;preferred=r()<.35?this.input:DIRS[Math.floor(r()*DIRS.length)]}
  let useSuper=false;if(p.superUnlocked&&p.super<=0&&s.t>=this.nextSuperCheck&&(close>=5||(p.hp<p.maxHp*.45&&close>=2))){this.nextSuperCheck=s.t+2;useSuper=r()<q.superUse;if(!useSuper)this.forgotSuper++}
  this.input={x:preferred.x,y:preferred.y,super:useSuper,viewW:VIEW_W,viewH:VIEW_H};return this.input;
 }
}
function simulate(config,balance={},options={}){
 const s=new Sim(config.seed,config.primary,{balance,headless:true,level:config.level});s.startDemo();const bot=new Bot(config),checkpoints=[],upgrades={},capture=options.trace?[]:null;
 let next=60,minHp=1,lowSeconds=0,superUses=0,hits=0,lastHp=s.p.hp,healthSum=0,steps=0,choices=0;
 while(s.status==='playing'&&s.t<LIMIT){
  if(s.pending){let id=bot.choose(s);upgrades[id]=(upgrades[id]||0)+1;choices++;s.choose(id);continue}
  const priorSuper=s.p.super;s.step(DT,bot.tick(s));if(s.p.super>priorSuper+.01)superUses++;
  if(s.p.hp<lastHp)hits++;lastHp=s.p.hp;
  const hp=s.p.hp/s.p.maxHp;minHp=Math.min(minHp,hp);if(hp<.25)lowSeconds+=DT;healthSum+=hp;steps++;
  if(s.t+1e-8>=next){checkpoints.push({minute:next/60,hp,level:s.p.level,kills:s.kills,enemies:s.enemies.length});next+=60}
  if(capture&&steps%60===0)capture.push({t:Math.round(s.t),x:Math.round(s.p.x),y:Math.round(s.p.y),hp:s.p.hp,level:s.p.level});
  s.events.length=0;
 }
 return {...config,won:s.status==='won',seconds:s.t,level:s.p.level,kills:s.kills,hp:s.p.hp/s.p.maxHp,minHp,meanHp:healthSum/steps,lowSeconds,hits,superUses,choices,randomChoices:bot.randomChoices,mistakes:bot.mistakes,forgotSuper:bot.forgotSuper,peak:s.stats.peak,bossKilled:s.bossKilled,death:s.status==='dead'?s.lastDamage:null,upgrades,checkpoints,damage:s.stats.byWeapon,...(capture?{trace:capture}:{})};
}
module.exports={LIMIT,PROFILES,STRATEGIES,STRATEGY_WEIGHTS,DT,VIEW_W,VIEW_H,cases,Bot,simulate,rng,mix,upgradeScore};
