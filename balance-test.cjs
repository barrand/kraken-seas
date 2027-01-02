'use strict';
const assert=require('node:assert/strict');
const {Sim,DEFAULT_BALANCE,balanceConfig}=require('./sim.js');
const {Bot,cases,simulate,PROFILES,STRATEGIES,STRATEGY_WEIGHTS}=require('./balance-bot.cjs');
const {summarize,interval,Pool}=require('./balance-lab.cjs');
(async()=>{
 assert.throws(()=>balanceConfig({bad:1}));assert.throws(()=>balanceConfig({spawn:NaN}));assert.throws(()=>balanceConfig({spawn:0}));assert.throws(()=>balanceConfig(JSON.parse('{"__proto__":1}')));
 assert.deepEqual(balanceConfig(),DEFAULT_BALANCE);
 const normal=new Sim(42,'harpoon').startDemo(),headless=new Sim(42,'harpoon',{headless:true}).startDemo();
 assert.equal(normal.enemies.length,5);assert.equal(normal.seed,headless.seed);
 const cfg=cases(20,42)[0],bot=new Bot(cfg);
 for(let i=0;i<3600;i++){
  while(normal.pending){let id=bot.choose(normal);assert(normal.choose(id));assert(headless.choose(id))}
  let input=bot.tick(normal);normal.step(1/60,input);headless.step(1/60,input);
  assert.equal(normal.seed,headless.seed);assert.equal(normal.status,headless.status);
  if(normal.status!=='playing')break;
 }
 for(const key of ['p','enemies','shots','loot','stats','mines','kills','t','status','seed','pending','lastDamage'])assert.deepEqual(normal[key],headless[key],key+' differs in headless mode');
 const tuned=new Sim(42,'harpoon',{balance:{enemyHp:.8,enemyDamage:.9,xpThreshold:.75}}).startDemo();
 assert.equal(tuned.enemies[0].hp,16*.8);assert.equal(tuned.enemies[0].dmg,7*.9);assert.equal(tuned.p.next,12);
 const sample=cases(100,42);assert.deepEqual(sample,cases(100,42));assert.equal(new Set(sample.map(c=>c.seed)).size,100);assert.notDeepEqual(sample,cases(100,43));for(const p of PROFILES)assert.equal(sample.filter(c=>c.profile===p.name).length,Math.round(p.share*100));
 for(let i=0;i<STRATEGIES.length;i++)assert.equal(sample.filter(c=>c.strategy===STRATEGIES[i]).length,Math.round(STRATEGY_WEIGHTS[i]*100));
 const r=simulate(cfg,{spawn:.75});assert.deepEqual(r,simulate(cfg,{spawn:.75}));assert(r.seconds>0&&r.seconds<=1200.1);assert.equal(r.won,r.bossKilled);assert.equal(r.level,r.choices+1);
 const pool=new Pool(2);try{assert.deepEqual(await pool.run(cfg,{spawn:.75}),r)}finally{await pool.close()}
 const summary=summarize([{...r,seconds:300},{...r,won:false,seconds:90,minHp:0,death:{type:'fish',attack:'contact'},checkpoints:r.checkpoints.slice(0,1)}]);assert.equal(summary.n,2);assert.equal(summary.minutes[0].alive,2);assert.equal(summary.earlyDeaths,.5);assert(interval(70,100)[0]<.7&&interval(70,100)[1]>.7);
 console.log('Balance tests passed: headless equivalence, tuning controls, population mix, determinism, worker equivalence, aggregation.');
})().catch(e=>{console.error(e);process.exitCode=1});
