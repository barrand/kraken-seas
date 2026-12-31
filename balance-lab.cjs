'use strict';
const {Worker,isMainThread,parentPort}=require('node:worker_threads');
const {availableParallelism}=require('node:os');
const fs=require('node:fs'),path=require('node:path');
const {performance}=require('node:perf_hooks');
const {DEFAULT_BALANCE,CAPTAINS,balanceConfig}=require('./sim.js');
const {cases,simulate,PROFILES,STRATEGIES,STRATEGY_WEIGHTS}=require('./balance-bot.cjs');

if(!isMainThread){parentPort.on('message',({id,config,balance})=>{try{parentPort.postMessage({id,result:simulate(config,balance)})}catch(e){parentPort.postMessage({id,error:e.stack})}})}


class Pool{
 constructor(size){this.workers=[];this.id=0;this.queue=[];this.failed=null;for(let i=0;i<size;i++){const worker=new Worker(__filename),slot={worker,job:null};this.workers.push(slot);worker.on('message',m=>{const job=slot.job;if(!job||m.id!==job.id)return;slot.job=null;m.error?job.reject(Error(m.error)):job.resolve(m.result);this.dispatch()});worker.on('error',e=>this.fail(e));worker.on('exit',code=>{if(!this.closed)this.fail(Error('Worker exited: '+code))})}}
 fail(err){if(this.failed)return;this.failed=err;for(const j of this.queue.splice(0))j.reject(err);for(const s of this.workers){s.job?.reject(err);s.job=null}}
 dispatch(){if(this.failed)return;for(const s of this.workers){if(s.job||!this.queue.length)continue;s.job=this.queue.shift();s.worker.postMessage({id:s.job.id,config:s.job.config,balance:s.job.balance})}}
 run(config,balance){if(this.failed)return Promise.reject(this.failed);return new Promise((resolve,reject)=>{this.queue.push({id:++this.id,config,balance,resolve,reject});this.dispatch()})}
 async close(){this.closed=true;await Promise.all(this.workers.map(s=>s.worker.terminate()))}
}
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
function interval(w,n){if(!n)return [0,1];let p=w/n,z=1.96,z2=z*z,den=1+z2/n,mid=(p+z2/(2*n))/den,margin=z*Math.sqrt(p*(1-p)/n+z2/(4*n*n))/den;return [Math.max(0,mid-margin),Math.min(1,mid+margin)]}
function summarize(results){
 const n=results.length,wins=results.filter(r=>r.won),losses=results.filter(r=>!r.won),w=wins.length,group=(key,names)=>names.map(name=>{let a=results.filter(r=>r[key]===name),won=a.filter(r=>r.won).length;return {name,n:a.length,wins:won,rate:a.length?won/a.length:null,interval:interval(won,a.length),survival:avg(a.map(r=>r.seconds))}});
 let byDeath={},upgrades={},damage={};for(const r of results){if(!r.won){let k=r.death?r.death.type+' / '+r.death.attack:'unknown';byDeath[k]=(byDeath[k]||0)+1}for(const [k,v] of Object.entries(r.upgrades)){upgrades[k]??={picks:0,runs:0,wins:0};upgrades[k].picks+=v;upgrades[k].runs++;if(r.won)upgrades[k].wins++}for(const [k,v] of Object.entries(r.damage))damage[k]=(damage[k]||0)+v}
 const minutes=Array.from({length:10},(_,i)=>{let minute=i+1,alive=results.filter(r=>r.won||r.seconds>=minute*60-1e-8),cp=results.map(r=>r.checkpoints.find(x=>x.minute===minute)).filter(Boolean),deaths=losses.filter(r=>r.seconds>(minute-1)*60&&r.seconds<=minute*60).length;return {minute,alive:alive.length,rate:alive.length/n,deaths,meanHp:avg(cp.map(c=>c.hp)),meanLevel:avg(cp.map(c=>c.level)),meanEnemies:avg(cp.map(c=>c.enemies)),sample:cp.length}});
 return {n,wins:w,rate:w/n,interval:interval(w,n),survival:avg(results.map(r=>r.seconds)),earlyDeaths:losses.filter(r=>r.seconds<180).length/n,comfortableWins:wins.filter(r=>r.minHp>.65).length/n,closeWins:wins.filter(r=>r.minHp<.25).length/n,bossKills:results.filter(r=>r.bossKilled).length,meanLevel:avg(results.map(r=>r.level)),meanLowSeconds:avg(results.map(r=>r.lowSeconds)),meanHits:avg(results.map(r=>r.hits)),meanSuperUses:avg(results.map(r=>r.superUses)),byProfile:group('profile',PROFILES.map(p=>p.name)),byStrategy:group('strategy',STRATEGIES),byPrimary:group('primary',Object.values(CAPTAINS).map(c=>c.primary)),minutes,byDeath,upgrades,damage};
}
const pct=v=>v==null?'—':(100*v).toFixed(1)+'%';
const duration=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function score(s,target,config){let delta=Object.keys(DEFAULT_BALANCE).reduce((sum,k)=>sum+Math.abs(config[k]-1),0);return Math.abs(s.rate-target)+s.earlyDeaths*.35+Math.max(0,s.comfortableWins-.45)*.15+delta*.004}
async function batch(pool,configs,balance,label){const start=performance.now(),runs=await Promise.all(configs.map(c=>pool.run(c,balance)));const summary=summarize(runs),elapsed=(performance.now()-start)/1000;console.log(label+': '+summary.wins+'/'+summary.n+' ('+pct(summary.rate)+'), 95% CI '+summary.interval.map(pct).join('–')+', average '+duration(summary.survival)+', '+elapsed.toFixed(1)+'s');return {label,balance,summary,elapsed,runs}}
function candidate(base,changes){return balanceConfig({...base,...Object.fromEntries(Object.entries(changes).map(([k,v])=>[k,Math.round(Math.max(.25,Math.min(2,v))*100)/100]))})}
async function tune(pool,train,holdout,target){
 const trials=[],seen=new Set();async function evaluate(config){let key=JSON.stringify(config);if(seen.has(key))return;seen.add(key);let t=await batch(pool,train,config,'Training candidate '+(trials.length+1)+' '+JSON.stringify(config));t.score=score(t.summary,target,config);trials.push(t)}
 const base=balanceConfig();await evaluate(base);
 const direction=trials[0].summary.rate<target?-1:1;
 // A coordinated pressure axis changes spawn density, XP requirements, damage and
 // health together. The results are not assumed monotone (fewer kills means less XP).
 const axis=d=>candidate(base,{spawn:1+d*.55,lateSpawn:1+d*.65,enemyHp:1+d*.60,enemyDamage:1+d*.70,xpThreshold:1+d*.65});
 const samples=[{d:0,rate:trials[0].summary.rate}];
 async function probe(d){const before=trials.length;await evaluate(axis(d));if(trials.length>before)samples.push({d,rate:trials.at(-1).summary.rate})}
 for(const d of [.35,.65,1])await probe(d*direction);
 let ranked=()=>trials.slice().sort((a,b)=>a.score-b.score);
 // Refine the closest observed bracket, if one exists; else try a wide local search.
 for(let i=0;i<3;i++){
   if(Math.abs(ranked()[0].summary.rate-target)<=.025+1e-9)break;
   const ordered=samples.slice().sort((a,b)=>a.d-b.d);
   const brackets=ordered.slice(1).map((right,j)=>({left:ordered[j],right})).filter(x=>(x.left.rate-target)*(x.right.rate-target)<0).sort((a,b)=>Math.abs(a.left.d-a.right.d)-Math.abs(b.left.d-b.right.d));
   if(!brackets.length)break;await probe((brackets[0].left.d+brackets[0].right.d)/2);
 }
 const b=ranked()[0].balance;
 for(const changes of [{lateSpawn:b.lateSpawn-.12},{lateSpawn:b.lateSpawn+.12},{xpThreshold:b.xpThreshold-.08},{xpThreshold:b.xpThreshold+.08}]){
   if(Math.abs(ranked()[0].summary.rate-target)<=.025+1e-9&&ranked()[0].summary.earlyDeaths<=.05)break;
   await evaluate(candidate(b,changes));
 }
 const winner=ranked()[0];console.log('Selected on training only:',JSON.stringify(winner.balance));
 // Fix the recommendation before observing the holdout. Never tune against the holdout.
 const baselineHoldout=await batch(pool,holdout,base,'Fresh-seed baseline');
 const recommended=JSON.stringify(base)===JSON.stringify(winner.balance)?baselineHoldout:await batch(pool,holdout,winner.balance,'Fresh-seed recommendation');
 const bounds=recommended.summary.interval,inside=Math.abs(recommended.summary.rate-target)<=.05+1e-9;
 return {kind:'tune',target,trials,trainingWinner:winner.balance,baselineHoldout,recommended,validation:inside?'within-target-band':bounds[0]<=target&&bounds[1]>=target?'inconclusive':'outside-target-band'};
}
function args(argv){const out={};for(let i=0;i<argv.length;i++){let k=argv[i];if(!k.startsWith('--'))throw Error('Unknown argument '+k);out[k.slice(2)]=argv[++i];if(out[k.slice(2)]===undefined)throw Error('Missing value for '+k)}return out}
function int(v,d,min,max){if(v===undefined)return d;let n=Number(v);if(!Number.isInteger(n)||n<min||n>max)throw Error('Expected integer between '+min+' and '+max+': '+v);return n}
function loadBalance(value){if(!value)return balanceConfig();let raw=JSON.parse(fs.existsSync(value)?fs.readFileSync(value,'utf8'):value);return balanceConfig(raw.balance||raw.trainingWinner||raw)}
async function main(){
 const mode=process.argv[2]||'run',opts=args(process.argv.slice(3));if(!['run','tune','replay'].includes(mode))throw Error('Use run, tune, or replay');
 const allowed=mode==='replay'?['report','id','section','trace']:['runs','seed','workers','target','out',...(mode==='tune'?['holdout']:['balance','profile','strategy','primary'])];for(const k of Object.keys(opts))if(!allowed.includes(k))throw Error('Unknown option --'+k);
 if(mode==='replay'){if(!opts.report)throw Error('--report required');const report=JSON.parse(fs.readFileSync(opts.report,'utf8')),section=opts.section||'recommended',r=report.kind==='run'?report.batch:report[section];if(!r?.runs)throw Error('Unknown report section '+section);const id=int(opts.id,0,0,r.runs.length-1),original=r.runs.find(x=>x.id===id),{id:ignore,...c}=original;const replay=simulate({id,...Object.fromEntries(['seed','botSeed','profile','strategy','primary'].map(k=>[k,c[k]]))},r.balance,{trace:!!opts.trace});console.log(JSON.stringify(replay,null,2));if(opts.trace)fs.writeFileSync(opts.trace,JSON.stringify(replay,null,2));return}
 const n=int(opts.runs,mode==='tune'?24:100,1,10000),workers=int(opts.workers,Math.max(1,Math.min(6,availableParallelism()-1)),1,32),seed=int(opts.seed,7812,0,4294967295),target=opts.target===undefined?.7:Number(opts.target);if(!Number.isFinite(target)||target<=0||target>=1)throw Error('Target must be between 0 and 1');
 const controlled={};for(const [key,values] of [['profile',PROFILES.map(p=>p.name)],['strategy',STRATEGIES],['primary',Object.values(CAPTAINS).map(c=>c.primary)]]){if(opts[key]!==undefined){if(!values.includes(opts[key]))throw Error('Invalid '+key+': '+opts[key]);controlled[key]=opts[key]}}
 const start=performance.now(),pool=new Pool(workers),out=opts.out||'balance-reports/latest-'+mode;let report;
 try{console.log('Kraken Balance Lab | '+mode+' | '+workers+' workers | '+n+' cases per batch | target '+pct(target));if(mode==='tune'){const holdoutN=int(opts.holdout,48,1,10000);report=await tune(pool,cases(n,seed),cases(holdoutN,(seed^0xa5a5a5a5)>>>0),target)}else{report={kind:'run',target,batch:await batch(pool,cases(n,seed).map(c=>({...c,...controlled})),loadBalance(opts.balance),'Current balance')}}}
 finally{await pool.close()}
 report={...report,controlled,output:out,generated:new Date().toISOString(),seed,workers,elapsed:(performance.now()-start)/1000,assumptions:{physicsHz:60,viewport:[1280,720],profiles:PROFILES,strategies:STRATEGIES.map((name,i)=>({name,share:STRATEGY_WEIGHTS[i]})),population:'Assumed, not human-calibrated',success:'Sink the Kraken, which rises at 540 seconds'}};
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out+'.json',JSON.stringify(report,null,2));fs.writeFileSync(out+'.html',require('./balance-report.cjs').html(report));if(mode==='tune')fs.writeFileSync(out+'.config.json',JSON.stringify(report.trainingWinner,null,2)+'\n');
 console.log('Report: '+out+'.html | '+out+'.json');if(mode==='tune')console.log('Validation: '+report.validation+' | Proposed config: '+out+'.config.json (not applied to game)');console.log('Total '+report.elapsed.toFixed(1)+'s');
}
module.exports={summarize,interval,score,Pool};

if(isMainThread&&require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
