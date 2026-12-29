// Co-op client: joins the sea hosted by server.cjs, predicts the local ship and plays everything else slightly in the past.
(function(g){'use strict';
const DT=1/60,TAU=Math.PI*2,$=id=>document.getElementById(id);
const COLORS=['#ffd166','#5ee6ff','#ff8ad8'];
const lerp=(a,b,u)=>a+(b-a)*u,arc=(a,b,u)=>a+((((b-a+Math.PI)%TAU)+TAU)%TAU-Math.PI)*u,behind=(a,b)=>((a-b)&65535)>32767||a===b;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
class Coop{
 constructor(ui){this.ui=ui;this.ws=null;this.view=null;this.crew=[];this.retry=0;this.quit=false}
 connect(name,primary){this.name=name;this.primary=primary;this.quit=false;let token=null;try{token=sessionStorage.getItem('sea-token')}catch{}
  const ws=this.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/sea');ws.binaryType='arraybuffer';
  ws.onopen=()=>{const v=this.ui.size();this.send({type:'join',name:this.name,primary:this.primary,token,...v})};
  ws.onmessage=e=>{if(ws!==this.ws)return;if(typeof e.data!=='string')this.snapshot(decodeWorld(e.data));else this.message(JSON.parse(e.data))};
  ws.onclose=()=>{if(ws!==this.ws)return;this.ws=null;if(this.quit)return;if(this.retry++<8){this.ui.waiting(this.view?'Connection lost. Reconnecting…':'Looking for the sea…');this.timer=setTimeout(()=>this.connect(this.name,this.primary),1200)}else{this.stop();this.ui.lost('Could not reach the host. Check that the game is still running on their computer.')}}}
 send(o){if(this.ws?.readyState===1)this.ws.send(JSON.stringify(o))}
 stop(){this.quit=true;clearTimeout(this.timer);const ws=this.ws;if(ws){this.send({type:'leave'});this.ws=null;ws.close()}this.view=null;this.clearHud();try{sessionStorage.removeItem('sea-token')}catch{}}
 message(m){switch(m.type){
  case'welcome':this.retry=0;try{sessionStorage.setItem('sea-token',m.token)}catch{}break;
  case'busy':this.ui.waiting(m.reason);{const ws=this.ws;this.ws=null;ws.close();clearTimeout(this.timer);this.timer=setTimeout(()=>{if(!this.quit)this.connect(this.name,this.primary)},3000)}break;
  case'seat':this.seat=m.seat;if(this.lobby)this.ui.lobby(this.lobby,m.seat);break;
  case'lobby':this.lobby=m.state==='playing'?null:m;if(m.state==='lobby'){this.view=null;this.clearHud()}break;
  case'start':this.begin(m);break;
  case'hud':this.hud(m);break;
  case'fx':this.queue.push(m);break;
  case'notice':this.ui.notify(m.text.toUpperCase());break;
  case'end':this.over=m;this.clearHud();this.ui.end(m);break}}
 begin(m){this.lobby=null;this.over=null;this.crew=m.crew;const v=this.view=new Sim(m.seed,m.crew[0].primary,{players:m.crew.map(c=>c.primary),headless:true});v.obstacles=m.obstacles;v.p=v.players[m.seat];
  this.me={...v.p};this.snaps=[];this.queue=[];this.sent=[];this.seq=0;this.acc=0;this.clock=null;this.ox=this.oy=0;this.cardKey='';this.buildHud();this.ui.started(v)}
 hud(m){const v=this.view;if(!v)return;const {type,kills,boss,pending,...mine}=m;Object.assign(v.p,mine);v.p.pending=pending;v.kills=kills;v.bossSpawn=boss;this.me.speed=m.speed;this.cards(pending)}
 snapshot(w){const v=this.view;if(!v||this.over)return;const now=performance.now()/1000,off=w.t-now;if(this.clock===null||Math.abs(off-this.clock)>.5)this.clock=off;else this.clock+=(off-this.clock)*(off>this.clock?.05:.02);
  for(const k of ['enemies','shots','loot','mines'])w[k+'By']=new Map(w[k].map(e=>[e.id,e]));this.snaps.push(w);while(this.snaps.length>40)this.snaps.shift();
  // Take the server's word for our ship, then replay the inputs it has not seen yet. Any difference is blended away.
  const me=this.me,q=w.players[w.me],x=me.x,y=me.y,wasDead=me.dead;Object.assign(me,w.own,{stage:q.stage,dead:q.dead});this.sent=this.sent.filter(i=>!behind(i.seq,w.ack));if(!me.dead)for(const i of this.sent)v.move(me,i,DT);
  this.ox+=x-me.x;this.oy+=y-me.y;if(Math.hypot(this.ox,this.oy)>150||wasDead!==me.dead)this.ox=this.oy=0}
 frame(dt){const v=this.view;if(!v)return null;const now=performance.now()/1000,me=this.me;
  if(!this.over){this.acc=Math.min(.1,this.acc+dt);while(this.acc>=DT){this.acc-=DT;const i=this.ui.input();this.seq=(this.seq+1)&65535;const s={seq:this.seq,x:i.x,y:i.y};if(this.ws?.readyState===1&&this.snaps.length){this.ws.send(encodeInput(s.seq,i.x,i.y,i.super));this.sent.push(s);if(this.sent.length>120)this.sent.shift();if(!me.dead)v.move(me,s,DT)}}}
  if(!this.snaps.length)return v;
  const t=Math.min(now+this.clock-NET.delay,this.snaps.at(-1).t);while(this.snaps.length>2&&this.snaps[1].t<=t)this.snaps.shift();
  const a=this.snaps[0],b=this.snaps[1]||a,u=b===a?0:Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))),latest=this.snaps.at(-1);v.t=Math.max(v.t,Math.min(t,b.t));
  const mix=k=>a[k].map(e=>{const n=b[k+'By'].get(e.id);return n?{...e,x:lerp(e.x,n.x,u),y:lerp(e.y,n.y,u),angle:e.angle===undefined?0:arc(e.angle,n.angle,u)}:e});
  v.enemies=mix('enemies');const tracked=v.enemies.find(e=>e.type==='kraken')||v.enemies.find(e=>e.type==='flagship'||e.type==='hermit');
  for(const e of v.enemies){e.r=TYPES[e.type][3];e.phase=e.id*2.399963%TAU;if(tracked&&e.type===tracked.type){e.hp=latest.boss;e.maxHp=1}}
  v.shots=mix('shots');for(const e of v.shots){e.vx=Math.cos(e.angle);e.vy=Math.sin(e.angle)}
  v.loot=mix('loot');for(const e of v.loot)e.phase=e.id*2.399963%TAU;v.mines=mix('mines');
  v.players.forEach((p,i)=>{const n=latest.players[i],s=p===v.p?n:a.players[i],e=b.players[i];Object.assign(p,{dead:s.dead,gone:n.gone,stage:s.stage,hit:s.hit?.1:0,safe:s.safe?1:0,rescue:n.rescue*RESCUE.time,savior:n.savior,hull:n.hull,choosing:n.choosing});
   if(p===v.p){p.hp=n.hull*p.maxHp;return}p.level=n.level;p.passives.anchors=s.anchors;const jump=Math.hypot(e.x-s.x,e.y-s.y)>200;p.x=jump?e.x:lerp(s.x,e.x,u);p.y=jump?e.y:lerp(s.y,e.y,u);p.angle=arc(s.angle,e.angle,u)});
  const fade=Math.exp(-dt*12);this.ox*=fade;this.oy*=fade;v.p.x=me.x+this.ox;v.p.y=me.y+this.oy;v.p.angle=me.angle;
  for(const e of v.effects)e.life-=dt;v.effects=v.effects.filter(e=>e.life>0);while(this.queue.length&&this.queue[0].t<=v.t+DT){const m=this.queue.shift();if(v.effects.length<350)v.effects.push(...m.f);for(const e of m.e)this.event(e)}
  this.drawHud();return v}
 event(e){const mine=e.player===this.view.p.i,name=this.crew[e.player]?.name;if(mine||['boss','bossKilled','miniBoss','miniBossKilled'].includes(e.type))this.ui.event(e);if(e.type==='down'&&!mine){this.ui.notify(name.toUpperCase()+' IS SUNK · FOLLOW THE RED ARROW');this.ui.sound('hurt')}if(e.type==='rescued'){this.ui.notify(mine?'BACK AFLOAT':name.toUpperCase()+' IS BACK AFLOAT');this.ui.sound('level')}}
 // Upgrade cards sit at the bottom of the screen; the sea does not stop for them.
 cards(list){const key=(list||[]).map(o=>o.id+o.rank).join()+(list?this.view.p.level:'');if(key===this.cardKey)return;this.cardKey=key;const box=$('cards');box.replaceChildren();if(!list)return;
  list.forEach((o,i)=>{const b=el('button','card');b.innerHTML=(g.seaIcons[o.icon]||'');const d=el('div');d.append(el('b','',o.name),el('span','',o.desc));b.append(el('kbd','',String(i+1)),d);b.onclick=()=>this.choose(i);box.append(b)})}
 choose(i){const o=this.view?.p.pending?.[i];if(!o)return;this.send({type:'choose',id:o.id});this.view.p.pending=null;$('cards').replaceChildren();this.cardKey='sent'}
 clearHud(){for(const id of ['crew','mates','cards'])$(id).replaceChildren();$('sunk').textContent='';this.marks=null}
 buildHud(){this.clearHud();this.marks=this.view.players.map((p,i)=>{const c=COLORS[i],row=el('div','mate'),name=el('b','',this.crew[i].name),bar=el('div','matebar'),fill=el('i'),note=el('small');row.style.setProperty('--c',c);bar.append(fill);row.append(name,bar,note);$('crew').append(row);if(p===this.view.p)return{fill,note,row};
   const tag=el('div','matetag'),arrow=el('div','matearrow'),point=el('div','point'),info=el('div','info');for(const e of [tag,arrow])e.style.setProperty('--c',c);arrow.append(point,info);$('mates').append(tag,arrow);return{fill,note,row,tag,arrow,point,info}})}
 // Off-screen crewmates get an arrow on the screen edge; a sunk one gets a large red one with the distance and rescue progress.
 drawHud(){const v=this.view,r=this.ui.render,sc=r.scale,me=v.p;if(!this.marks)return;const time=q=>{const n=v.players.filter(o=>!o.dead&&Math.hypot(o.x-q.x,o.y-q.y)<RESCUE.radius).length;return{n,left:((RESCUE.time-q.rescue)/Math.max(1,n)).toFixed(1)+'s'}};
  v.players.forEach((q,i)=>{const m=this.marks[i];m.fill.style.width=(q.dead?100*q.rescue/RESCUE.time:100*(q.hull??1))+'%';m.row.classList.toggle('down',!!q.dead);m.note.textContent=q.gone?'LEFT':q.dead?'SUNK':'LV '+q.level;if(q===me)return;
   if(q.gone){m.tag.style.display=m.arrow.style.display='none';return}
   const x=(q.x-me.x)*sc+r.w/2,y=(q.y-me.y)*sc+r.h/2,on=x>20&&x<r.w-20&&y>70&&y<r.h-60;m.tag.style.display=on?'':'none';m.arrow.style.display=on?'none':'';const k=time(q);
   if(on){m.tag.classList.toggle('down',q.dead);m.tag.textContent=!q.dead?this.crew[i].name:this.crew[i].name+(k.n?' · STAY CLOSE '+k.left:me.dead?' · SUNK':' · SAIL INTO THE RING');m.tag.style.transform='translate(-50%,-100%) translate('+x.toFixed(1)+'px,'+(y-(q.dead?RESCUE.radius*sc+8:34*sc+8)).toFixed(1)+'px)';return}
   const dx=x-r.w/2,dy=y-r.h/2,hx=r.w/2-(q.dead?130:80),top=r.h/2-120,bottom=r.h/2-120,f=Math.min(hx/Math.max(1,Math.abs(dx)),(dy<0?top:bottom)/Math.max(1,Math.abs(dy)));
   m.arrow.classList.toggle('down',q.dead);m.arrow.style.transform='translate('+(r.w/2+dx*f).toFixed(1)+'px,'+(r.h/2+dy*f).toFixed(1)+'px)';m.point.style.transform='rotate('+Math.atan2(dy,dx).toFixed(3)+'rad)';
   m.info.textContent=(q.dead?'RESCUE ':'')+this.crew[i].name+' · '+Math.round(Math.hypot(q.x-me.x,q.y-me.y)/10)+' m'+(q.dead&&k.n?' · '+k.left:'')});
  const k=me.dead&&time(me),s=!me.dead?'':k.n?this.crew[me.savior]?.name+' is rescuing you · '+k.left:'Your ship is sunk. Your crew can see your wreck: hold on.';if($('sunk').textContent!==s)$('sunk').textContent=s}
}
Object.assign(g,{Coop,CREW_COLORS:COLORS});
})(globalThis);
