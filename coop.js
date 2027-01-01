// Co-op client: joins a LAN sea (server.cjs) or an online WebRTC sea (rtc.js), predicts the local ship and interpolates the world.
(function(g){'use strict';
const DT=1/60,TAU=Math.PI*2,$=id=>document.getElementById(id);
const COLORS=[
 '#ffd166','#ff5a4d','#ff7fb5','#ff9a3c','#fff0c2',
 '#c9783a','#ffb3a0','#e8436f','#f4f186','#b5532e',
 '#ffc2d4','#d9a21b','#ff7a68','#a86f45','#ffe98a',
 '#f25f8a','#ffb86b','#d98c6a','#ffdccb','#e0762a'
];
const lerp=(a,b,u)=>a+(b-a)*u,arc=(a,b,u)=>a+((((b-a+Math.PI)%TAU)+TAU)%TAU-Math.PI)*u,behind=(a,b)=>((a-b)&65535)>32767||a===b;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const AUTO_PICK_SEC=10;
function bestCard(list,p){
 let best=0,top=-1;
 for(let i=0;i<list.length;i++){
  const o=list[i];
  const s=o.id==='repair'&&p.hp<p.maxHp*.6?100:o.kind==='weapon'?40+o.rank*2+(o.id==='broadside'?8:o.id==='anchors'?7:0):o.id==='damage'?32:o.id==='rate'?30:o.id==='hull'?24:o.id==='magnet'?20:10;
  if(s>top){top=s;best=i}
 }
 return best;
}
class Coop{
 constructor(ui){this.ui=ui;this.ws=null;this.view=null;this.crew=[];this.retry=0;this.quit=false;this.mode='lan';this.code='';this.seat=0;this.welcomed=false;this.rosterOpen=false;this.cardTimer=null;this.cardDeadline=0;this.bestIdx=0;this.autoEl=null;this.pools={enemies:[],shots:[],loot:[],mines:[],hazards:[]}}
 toggleRoster(){this.rosterOpen=!this.rosterOpen;if(this.view)this.drawHud()}
 connect(name,primary,opts={}){
  this.name=name;this.primary=primary;this.mode=opts.mode||this.mode||'lan';this.code=g.cleanCode?g.cleanCode(opts.code||this.code):'';this.quit=false;
  let token=null;try{if(this.mode!=='host')token=sessionStorage.getItem('sea-token')}catch{}
  let ws;
  if(this.mode==='host'&&g.HostOnlineTransport)ws=new g.HostOnlineTransport({code:this.code}).start();
  else if(this.mode==='join'&&g.JoinOnlineTransport)ws=new g.JoinOnlineTransport(this.code).start();
  else{this.mode='lan';ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/sea');ws.binaryType='arraybuffer';try{sessionStorage.setItem('sea-mode','lan')}catch{}}
  this.ws=ws;
  ws.onopen=()=>{const v=this.ui.size();this.send({type:'join',name:this.name,primary:this.primary,token,...v})};
  ws.onmessage=e=>{if(ws!==this.ws)return;if(typeof e.data!=='string')this.snapshot(decodeWorld(e.data));else this.message(JSON.parse(e.data))};
  ws.onclose=info=>{
   if(ws!==this.ws)return;this.ws=null;if(this.quit)return;
   if(this.mode==='host'){this.stop();this.ui.lost(info?.reason||'Online sea closed.');return}
   if(this.mode==='join'&&!this.welcomed){this.stop();this.ui.lost(info?.reason||('Could not reach sea '+this.code+'.'));return}
   if(this.retry++<8){
    this.ui.waiting(this.view?'Connection lost. Reconnecting…':'Looking for the sea…');
    this.timer=setTimeout(()=>this.connect(this.name,this.primary,{mode:this.mode,code:this.code}),1400);
   }else{
    const msg=this.mode==='join'?'Lost connection to sea '+this.code+'. The host may have ended the voyage.':'Could not reach the host. Check that the game is still running on their computer.';
    this.stop();this.ui.lost(msg);
   }
  };
 }
 send(o){if(this.ws?.readyState===1)this.ws.send(JSON.stringify(o))}
 stop(){this.quit=true;this.welcomed=false;clearTimeout(this.timer);const ws=this.ws;if(ws){this.send({type:'leave'});this.ws=null;ws.close()}this.view=null;this.clearHud();try{sessionStorage.removeItem('sea-token');sessionStorage.removeItem('sea-mode');sessionStorage.removeItem('sea-code')}catch{}}
 message(m){switch(m.type){
  case'welcome':this.retry=0;this.welcomed=true;try{sessionStorage.setItem('sea-token',m.token)}catch{}break;
  case'busy':this.ui.waiting(m.reason);{const ws=this.ws;this.ws=null;ws.close();clearTimeout(this.timer);if(this.mode==='lan')this.timer=setTimeout(()=>{if(!this.quit)this.connect(this.name,this.primary,{mode:this.mode,code:this.code})},3000)}break;
  case'seat':this.seat=m.seat;if(this.lobby)this.ui.lobby(this.lobby,m.seat);break;
  case'lobby':if(m.code)this.code=m.code;this.lobby=m.state==='playing'?null:m;if(m.state==='lobby'){this.view=null;this.clearHud();if(this.seat!==undefined)this.ui.lobby(m,this.seat)}break;
  case'start':if(m.code)this.code=m.code;this.begin(m);break;
  case'hud':this.hud(m);break;
  case'fx':this.queue.push(m);break;
  case'notice':this.ui.notify(m.text.toUpperCase());break;
  case'end':this.over=m;this.clearHud();this.ui.end(m);break}}
 begin(m){this.lobby=null;this.over=null;this.crew=m.crew;this.seat=m.seat;const v=this.view=new Sim(m.seed,m.crew[0].primary,{players:m.crew.map(c=>c.primary),headless:true,level:m.level});v.obstacles=m.obstacles;v.indexObstacles?.();v.p=v.players[m.seat];
  this.me={...v.p};this.snaps=[];this.queue=[];this.sent=[];this.seq=0;this.acc=0;this.clock=null;this.ox=this.oy=0;this.cardKey='';this.rosterOpen=m.crew.length<=4;this.buildHud();this.ui.started(v)}
 hud(m){const v=this.view;if(!v)return;const {type,kills,boss,spoils,pending,...mine}=m;v.spoils=spoils;Object.assign(v.p,mine);v.p.pending=pending;v.kills=kills;v.bossSpawn=boss;this.me.speed=m.speed;this.cards(pending)}
 snapshot(w){const v=this.view;if(!v||this.over)return;const now=performance.now()/1000,off=w.t-now;if(this.clock===null||Math.abs(off-this.clock)>.5)this.clock=off;else this.clock+=(off-this.clock)*(off>this.clock?.05:.02);
  for(const k of ['enemies','shots','loot','mines','hazards']){const map=new Map(),arr=w[k];for(let i=0;i<arr.length;i++)map.set(arr[i].id,arr[i]);w[k+'By']=map}
  this.snaps.push(w);while(this.snaps.length>40)this.snaps.shift();
  const me=this.me,q=w.players[w.me],x=me.x,y=me.y,wasDead=me.dead;Object.assign(me,w.own,{stage:q.stage,dead:q.dead});this.sent=this.sent.filter(i=>!behind(i.seq,w.ack));if(!me.dead)for(const i of this.sent)v.move(me,i,DT);
  this.ox+=x-me.x;this.oy+=y-me.y;if(Math.hypot(this.ox,this.oy)>150||wasDead!==me.dead)this.ox=this.oy=0}
 mixPool(k,a,b,u){
  const src=a[k],by=b[k+'By'],out=this.pools[k];out.length=src.length;
  for(let i=0;i<src.length;i++){
   const e=src[i],n=by.get(e.id);let o=out[i];if(!o)o=out[i]={};
   o.id=e.id;o.type=e.type;o.hit=e.hit;o.frozen=e.frozen;o.scared=e.scared;o.kind=e.kind;o.value=e.value;o.heal=e.heal;o.state=e.state;o.deep=DEEP.has(e.type);o.under=e.state===4;o.r=e.r;o.t=e.t;o.max=e.max;
   if(n){o.x=lerp(e.x,n.x,u);o.y=lerp(e.y,n.y,u);o.angle=e.angle===undefined?0:arc(e.angle,n.angle,u)}
   else{o.x=e.x;o.y=e.y;o.angle=e.angle||0}
  }
  return out;
 }
 frame(dt){const v=this.view;if(!v)return null;const now=performance.now()/1000,me=this.me;
  if(!this.over){this.acc=Math.min(.1,this.acc+dt);while(this.acc>=DT){this.acc-=DT;const i=this.ui.input();this.seq=(this.seq+1)&65535;const s={seq:this.seq,x:i.x,y:i.y};if(this.ws?.readyState===1&&this.snaps.length){this.ws.send(encodeInput(s.seq,i.x,i.y,i.super));this.sent.push(s);if(this.sent.length>120)this.sent.shift();if(!me.dead)v.move(me,s,DT)}}}
  if(!this.snaps.length)return v;
  const t=Math.min(now+this.clock-NET.delay,this.snaps.at(-1).t);while(this.snaps.length>2&&this.snaps[1].t<=t)this.snaps.shift();
  const a=this.snaps[0],b=this.snaps[1]||a,u=b===a?0:Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))),latest=this.snaps.at(-1);v.t=Math.max(v.t,Math.min(t,b.t));
  v.enemies=this.mixPool('enemies',a,b,u);
  const tracked=bossOf(v.enemies);
  for(let i=0;i<v.enemies.length;i++){const e=v.enemies[i];e.r=TYPES[e.type][3];e.phase=e.id*2.399963%TAU;if(tracked&&e.type===tracked.type){e.hp=latest.boss;e.maxHp=1}}
  v.shots=this.mixPool('shots',a,b,u);for(let i=0;i<v.shots.length;i++){const e=v.shots[i];e.vx=Math.cos(e.angle);e.vy=Math.sin(e.angle)}
  v.loot=this.mixPool('loot',a,b,u);for(let i=0;i<v.loot.length;i++){const e=v.loot[i];e.phase=e.id*2.399963%TAU}
  v.mines=this.mixPool('mines',a,b,u);v.hazards=this.mixPool('hazards',a,b,u);
  v.players.forEach((p,i)=>{const n=latest.players[i],s=p===v.p?n:a.players[i],e=b.players[i];if(!n||!s||!e)return;Object.assign(p,{dead:s.dead,gone:n.gone,offline:n.offline,stage:s.stage,hit:s.hit?.1:0,safe:s.safe?1:0,sunk:n.sunk,rescue:n.rescue*RESCUE.need(n),savior:n.savior,hull:n.hull,choosing:n.choosing});
   if(p===v.p){p.hp=n.hull*p.maxHp;return}p.level=n.level;p.passives.anchors=s.anchors;const jump=Math.hypot(e.x-s.x,e.y-s.y)>200;p.x=jump?e.x:lerp(s.x,e.x,u);p.y=jump?e.y:lerp(s.y,e.y,u);p.angle=arc(s.angle,e.angle,u)});
  const fade=Math.exp(-dt*12);this.ox*=fade;this.oy*=fade;v.p.x=me.x+this.ox;v.p.y=me.y+this.oy;v.p.angle=me.angle;
  for(const e of v.effects)e.life-=dt;v.effects=v.effects.filter(e=>e.life>0);while(this.queue.length&&this.queue[0].t<=v.t+DT){const m=this.queue.shift();if(v.effects.length<350)v.effects.push(...m.f);for(const e of m.e)this.event(e)}
  if(this.cardDeadline>0&&v.p.pending){const rem=this.cardDeadline-performance.now();if(rem<=0)this.choose(this.bestIdx);else if(this.autoEl){const lbl='AUTO '+Math.ceil(rem/1000)+'s';if(this.autoEl.textContent!==lbl)this.autoEl.textContent=lbl}}
  this.drawHud();return v}
 event(e){if(e.type==='bossKilled'){this.view.bossKilled=true;this.view.krakenPos=[e.x,e.y]}const mine=e.player===this.view.p.i,name=this.crew[e.player]?.name||'CAPTAIN';if(mine||['boss','bossKilled','miniBoss','miniBossKilled'].includes(e.type))this.ui.event(e);if(e.type==='down'&&!mine){this.ui.notify(name.toUpperCase()+' IS SUNK · FOLLOW THE RED ARROW');this.ui.sound('hurt')}if(e.type==='rescued'){this.ui.notify(mine?'BACK AFLOAT':name.toUpperCase()+' IS BACK AFLOAT');this.ui.sound('level')}}
 cards(list){const key=(list||[]).map(o=>o.id+o.rank).join()+(list?this.view.p.level:'');if(key===this.cardKey)return;this.cardKey=key;clearTimeout(this.cardTimer);this.cardDeadline=0;this.autoEl=null;const box=$('cards');box.replaceChildren();if(!list||!list.length)return;
  this.bestIdx=bestCard(list,this.view.p);this.cardDeadline=performance.now()+AUTO_PICK_SEC*1000;
  list.forEach((o,i)=>{const b=el('button','card'+(i===this.bestIdx?' rec':''));b.innerHTML=(g.seaIcons[o.icon]||'');const d=el('div');d.append(el('b','',o.name),el('span','',o.desc));b.append(el('kbd','',String(i+1)),d);if(i===this.bestIdx){const a=this.autoEl=el('em','autotag','AUTO '+AUTO_PICK_SEC+'s');b.append(a)}b.onclick=()=>this.choose(i);box.append(b)});
  this.cardTimer=setTimeout(()=>{if(this.view?.p.pending)this.choose(this.bestIdx)},AUTO_PICK_SEC*1000)}
 choose(i){clearTimeout(this.cardTimer);this.cardDeadline=0;this.autoEl=null;const o=this.view?.p.pending?.[i];if(!o)return;this.send({type:'choose',id:o.id});this.view.p.pending=null;$('cards').replaceChildren();this.cardKey='sent'}
 clearHud(){clearTimeout(this.cardTimer);this.cardDeadline=0;this.autoEl=null;for(const id of ['crew','mates','cards'])$(id)?.replaceChildren();if($('sunk'))$('sunk').textContent='';const rad=$('radar');if(rad)rad.style.display='none';this.marks=null;this.headEl=null}
 buildHud(){
  this.clearHud();const many=this.view.players.length>4;
  if(many){
   const h=this.headEl=el('button','crewhead');h.onclick=()=>this.toggleRoster();$('crew').append(h);
  }
  this.marks=this.view.players.map((p,i)=>{const c=COLORS[i%COLORS.length],row=el('div','mate'),name=el('b','',this.crew[i].name),bar=el('div','matebar'),fill=el('i'),note=el('small');row.style.setProperty('--c',c);bar.append(fill);row.append(name,bar,note);$('crew').append(row);if(p===this.view.p)return{fill,note,row};
   const tag=el('div','matetag'),arrow=el('div','matearrow'),point=el('div','point'),info=el('div','info');for(const e of [tag,arrow])e.style.setProperty('--c',c);arrow.append(point,info);$('mates').append(tag,arrow);return{fill,note,row,tag,arrow,point,info}});
  const rad=$('radar');if(rad)rad.style.display=this.view.players.length>1?'block':'none';
 }
 drawHud(){
  const v=this.view,r=this.ui.render,sc=r.scale,me=v.p;if(!this.marks)return;
  const many=v.players.length>4;
  // The seconds one rescuer still needs; with more of them in the ring it runs down that much faster.
  const time=q=>{let n=0;for(let j=0;j<v.players.length;j++){const o=v.players[j];if(!o.dead&&Math.hypot(o.x-q.x,o.y-q.y)<RESCUE.radius)n++}return{n,left:Math.max(0,RESCUE.need(q)-q.rescue).toFixed(1)+'s'+(n>1?' ×'+n:'')}};
  let afloat=0,active=0,sunkN=0,reconnN=0;
  for(let i=0;i<v.players.length;i++){const q=v.players[i];if(q.gone)continue;active++;if(q.dead)sunkN++;else afloat++;if(q.offline)reconnN++}
  if(this.headEl){
   const txt='⚓ '+afloat+'/'+active+' Afloat'+(sunkN?' · '+sunkN+' SUNK':'')+(reconnN?' · '+reconnN+' ↻':'')+(document.body.classList.contains('touch')?' ▾':' [TAB]');
   if(this.headEl.textContent!==txt)this.headEl.textContent=txt;
   this.headEl.classList.toggle('alert',sunkN>0);
  }
  v.players.forEach((q,i)=>{
   const m=this.marks[i];
   const showRow=!many||this.rosterOpen||q===me||(!q.gone&&(q.dead||q.offline));
   m.row.style.display=showRow?'':'none';
   if(showRow){
    m.fill.style.width=(q.dead?100*q.rescue/RESCUE.need(q):100*(q.hull??1))+'%';
    m.row.classList.toggle('down',!!q.dead);
    m.note.textContent=q.gone?'LEFT':q.offline?'RETRY':q.dead?'SUNK':'LV '+q.level;
   }
   if(q===me)return;
   if(q.gone){m.tag.style.display=m.arrow.style.display='none';return}
   const x=(q.x-me.x)*sc+r.w/2,y=(q.y-me.y)*sc+r.h/2,on=x>20&&x<r.w-20&&y>70&&y<r.h-60;
   m.tag.style.display=on?'':'none';
   // With >4 captains, off-screen arrows appear strictly for SUNK captains needing rescue; living ships appear on the Armada Radar.
   const showArrow=!on&&(!many||q.dead);
   m.arrow.style.display=showArrow?'':'none';
   if(!on&&!showArrow)return;
   const k=q.dead?time(q):null;
   if(on){
    m.tag.classList.toggle('down',q.dead);
    const label=q.offline?this.crew[i].name+' · RECONNECTING':!q.dead?this.crew[i].name:this.crew[i].name+(k.n?' · STAY CLOSE '+k.left:me.dead?' · SUNK':' · SAIL INTO THE RING');
    if(m.tag.textContent!==label)m.tag.textContent=label;
    m.tag.style.transform='translate(-50%,-100%) translate('+x.toFixed(1)+'px,'+(y-(q.dead?RESCUE.radius*sc+8:34*sc+8)).toFixed(1)+'px)';
    return;
   }
   const dx=x-r.w/2,dy=y-r.h/2,hx=r.w/2-(q.dead?130:80),top=r.h/2-120,bottom=r.h/2-120,f=Math.min(hx/Math.max(1,Math.abs(dx)),(dy<0?top:bottom)/Math.max(1,Math.abs(dy)));
   m.arrow.classList.toggle('down',q.dead);
   m.arrow.style.transform='translate('+(r.w/2+dx*f).toFixed(1)+'px,'+(r.h/2+dy*f).toFixed(1)+'px)';
   m.point.style.transform='rotate('+Math.atan2(dy,dx).toFixed(3)+'rad)';
   m.info.textContent=(q.dead?'RESCUE ':'')+this.crew[i].name+' · '+Math.round(Math.hypot(q.x-me.x,q.y-me.y)/10)+' m'+(q.dead&&k.n?' · '+k.left:'');
  });
  this.drawRadar();
  const k=me.dead&&time(me),s=!me.dead?'':k.n?this.crew[me.savior]?.name+' is rescuing you · '+k.left:'Your ship is sunk. Your crew can see your wreck: hold on.';if($('sunk').textContent!==s)$('sunk').textContent=s;
 }
 drawRadar(){
  const rad=$('radar');if(!rad||rad.style.display==='none')return;
  const ctx=rad.getContext('2d'),v=this.view,me=v.p,S=84,C=S/2,R=36,RANGE=3400;
  ctx.clearRect(0,0,S,S);
  ctx.fillStyle='rgba(6,24,36,0.82)';ctx.beginPath();ctx.arc(C,C,R+4,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(94,145,165,0.65)';ctx.lineWidth=1.5;ctx.stroke();
  if(v.terrain)g.drawChart(ctx,v.terrain,me.x,me.y,C,C,R+2,RANGE);
  ctx.strokeStyle='rgba(94,145,165,0.22)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(C,C,R*0.5,0,TAU);ctx.stroke();
  for(let i=0;i<v.players.length;i++){
   const q=v.players[i];if(q.gone)continue;
   const dx=q.x-me.x,dy=q.y-me.y,d=Math.hypot(dx,dy),u=d>RANGE?RANGE/d:1,px=C+(dx*u)/RANGE*R,py=C+(dy*u)/RANGE*R;
   if(q.dead){
    const pulse=3.2+Math.sin(performance.now()*0.01)*1.1;
    ctx.fillStyle='#ff5a47';ctx.beginPath();ctx.arc(px,py,pulse,0,TAU);ctx.fill();
   }else{
    ctx.fillStyle=COLORS[i%COLORS.length];ctx.beginPath();ctx.arc(px,py,q===me?3:2.2,0,TAU);ctx.fill();
   }
  }
  const boss=bossOf(v.enemies);
  if(boss){
   const dx=boss.x-me.x,dy=boss.y-me.y,d=Math.hypot(dx,dy),u=d>RANGE?RANGE/d:1,px=C+(dx*u)/RANGE*R,py=C+(dy*u)/RANGE*R;
   ctx.fillStyle=BOSS_INFO[boss.type][1];
   ctx.beginPath();ctx.arc(px,py,3.8,0,TAU);ctx.fill();
  }
 }
}
Object.assign(g,{Coop,CREW_COLORS:COLORS});
})(globalThis);
