// Wire format shared by the server and the browser. World snapshots are binary; lobby, HUD and events are JSON text.
(function initNet(g){'use strict';
const KINDS=['fish','shark','skiff','crab','ghost','kraken','puffer','hermit','manta','eel','flagship','glass','pike','roller','lurker','jelly','jellyling','lobber','shield','lamprey','marrow','pearl','undertow','coil'],HAZARDS=['ink','pearl','sting','rib'],DEEP_FROM=11,SHOTS=['flintlock','harpoon','broadside'],TAU=Math.PI*2,POS=4;
const NET={tickRate:60,sendEvery:2,delay:.09,maxCrew:20,port:8080};
const pos=v=>Math.max(-32768,Math.min(32767,Math.round(v*POS))),turn=a=>Math.round((((a%TAU)+TAU)%TAU)/TAU*256)&255,unit=v=>Math.max(0,Math.min(255,Math.round(v*255)));
let scratch=new ArrayBuffer(65536),scratchView=new DataView(scratch);
// Everything within the given half-size of ship `me`, plus every ship in the crew and the Kraken (their arrows need them at any distance).
function encodeWorld(s,me,ack,halfW,halfH){
 const p=s.players[me],near=(o,m)=>Math.abs(o.x-p.x)<halfW+m&&Math.abs(o.y-p.y)<halfH+m;
 if(s.grid&&s.grid.builtTick!==s.tick||s.grid&&s.grid.builtId!==s.id){s.grid.build(s.enemies);s.grid.builtTick=s.tick;s.grid.builtId=s.id}
 const boss=g.bossOf(s.enemies)||null;
 const enemies=[];if(boss)enemies.push(boss);
 if(s.grid){const ex=halfW+60,ey=halfH+60;for(let a=Math.floor((p.x-ex)/80);a<=Math.floor((p.x+ex)/80);a++)for(let b=Math.floor((p.y-ey)/80);b<=Math.floor((p.y+ey)/80);b++){const l=s.grid.cells.get(s.grid.key(a,b));if(l)for(let i=0;i<l.length;i++){const e=l[i];if(!e.dead&&e!==boss&&near(e,60))enemies.push(e)}}}
 else for(let i=0;i<s.enemies.length;i++){const e=s.enemies[i];if(!e.dead&&!e.under&&e!==boss&&near(e,60))enemies.push(e)}
 const shots=[],loot=[],mines=[];
 for(let i=0;i<s.shots.length;i++){const o=s.shots[i];if(o.life>0&&near(o,60))shots.push(o)}
 for(let i=0;i<s.loot.length;i++){const o=s.loot[i];if(!o.dead&&near(o,30))loot.push(o)}
 for(let i=0;i<s.mines.length;i++){const o=s.mines[i];if(o.life>0&&near(o,30))mines.push(o)}
 const hazards=(s.hazards||[]).filter(h=>near(h,90));
 const need=42+s.players.length*16+hazards.length*9+enemies.length*9+shots.length*8+loot.length*7+mines.length*6;
 if(need>scratch.byteLength){scratch=new ArrayBuffer(need*2);scratchView=new DataView(scratch)}
 const b=scratchView;let o=0;
 const u8=v=>{b.setUint8(o,v);o++},u16=v=>{b.setUint16(o,v&65535);o+=2},i16=v=>{b.setInt16(o,v);o+=2},f32=v=>{b.setFloat32(o,v);o+=4};
 u8(1);b.setUint32(o,s.tick);o+=4;f32(s.t);u16(ack);u8(me);u8(s.players.length);
 f32(p.x);f32(p.y);f32(p.vx);f32(p.vy);u8(boss?Math.max(1,unit(boss.hp/boss.maxHp)):0); // the receiver's own ship, exact, so prediction never drifts from rounding
 for(const q of s.players){i16(pos(q.x));i16(pos(q.y));u8(turn(q.angle));u8(unit(q.hp/q.maxHp));u8(q.stage);u8((q.dead?1:0)|(q.gone?2:0)|(q.hit>0?4:0)|(q.safe>0?8:0)|(q.pending?16:0)|(q.offline?32:0));u8(unit(q.rescue/g.RESCUE.need(q)));u8(Math.min(255,q.sunk));u8(q.savior+1);u8(q.passives.anchors||0);u8(Math.min(255,q.level));i16(pos(q.vx));i16(pos(q.vy))}
 u16(enemies.length);for(const e of enemies){u16(e.id);i16(pos(e.x));i16(pos(e.y));u8(turn(e.angle));const k=KINDS.indexOf(e.type);u8((k&15)|(k&16?128:0)|(e.hit>0?16:0)|(g.iced(e)?32:0)|(e.scared>0?64:0));if(k>=DEEP_FROM)u8(e.under?4:e.state)}
 u16(shots.length);for(const e of shots){u16(e.id);i16(pos(e.x));i16(pos(e.y));u8(turn(Math.atan2(e.vy,e.vx)));u8(Math.max(0,SHOTS.indexOf(e.kind)))}
 u16(loot.length);for(const e of loot){u16(e.id);i16(pos(e.x));i16(pos(e.y));u8(e.heal?0:Math.min(255,e.value))}
 u16(mines.length);for(const e of mines){u16(e.id);i16(pos(e.x));i16(pos(e.y))}
 u16(hazards.length);for(const h of hazards){u16(h.id);i16(pos(h.x));i16(pos(h.y));u8(HAZARDS.indexOf(h.kind));u8(Math.min(255,h.r));u8(unit(h.t/h.max))}
 return scratch.slice(0,o);
}
function decodeWorld(buffer){
 const b=new DataView(buffer);let o=0;const u8=()=>b.getUint8(o++),u16=()=>{o+=2;return b.getUint16(o-2)},i16=()=>{o+=2;return b.getInt16(o-2)},f32=()=>{o+=4;return b.getFloat32(o-4)},list=f=>Array.from({length:u16()},f),rad=()=>u8()/256*TAU;
 if(u8()!==1)throw Error('Unknown snapshot');const w={tick:b.getUint32(o)};o+=4;w.t=f32();w.ack=u16();w.me=u8();const n=u8();w.own={x:f32(),y:f32(),vx:f32(),vy:f32()};w.boss=u8()/255;
 w.players=Array.from({length:n},()=>{const q={x:i16()/POS,y:i16()/POS,angle:rad(),hull:u8()/255,stage:u8()},f=u8();q.dead=!!(f&1);q.gone=!!(f&2);q.hit=!!(f&4);q.safe=!!(f&8);q.choosing=!!(f&16);q.offline=!!(f&32);q.rescue=u8()/255;q.sunk=u8();q.savior=u8()-1;q.anchors=u8();q.level=u8();q.vx=i16()/POS;q.vy=i16()/POS;return q});
 w.enemies=list(()=>{const e={id:u16(),x:i16()/POS,y:i16()/POS,angle:rad()},k=u8();const n=(k&15)|(k&128?16:0);e.type=KINDS[n];e.hit=k&16?.1:0;e.frozen=k&32?2:0;e.scared=k&64?1:0;e.state=n>=DEEP_FROM?u8():0;return e});
 w.shots=list(()=>({id:u16(),x:i16()/POS,y:i16()/POS,angle:rad(),kind:SHOTS[u8()]}));
 w.loot=list(()=>{const c={id:u16(),x:i16()/POS,y:i16()/POS,value:u8()};c.heal=!c.value;return c});
 w.mines=list(()=>({id:u16(),x:i16()/POS,y:i16()/POS}));
 w.hazards=list(()=>({id:u16(),x:i16()/POS,y:i16()/POS,kind:HAZARDS[u8()],r:u8(),t:u8()/255,max:1}));return w;
}
// One input per 60 Hz tick: 2 = type, sequence number, x, y, super flag.
function encodeInput(seq,x,y,surge){const b=new DataView(new ArrayBuffer(6));b.setUint8(0,2);b.setUint16(1,seq&65535);b.setInt8(3,Math.round(x*127));b.setInt8(4,Math.round(y*127));b.setUint8(5,surge?1:0);return b.buffer}
function decodeInput(b){if(b.byteLength!==6||b.getUint8(0)!==2)return null;return{seq:b.getUint16(1),x:Math.max(-1,b.getInt8(3)/127),y:Math.max(-1,b.getInt8(4)/127),super:b.getUint8(5)===1}}
Object.assign(g,{__initNet:initNet,NET,encodeWorld,decodeWorld,encodeInput,decodeInput});if(typeof module!=='undefined')module.exports={NET,encodeWorld,decodeWorld,encodeInput,decodeInput};
})(globalThis);
