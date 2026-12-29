// Browser-hosted online co-op over WebRTC DataChannels + background Web Worker Room.
(function(g){'use strict';
const DEFAULT_ORIGIN='https://kraken.barrand.app';
const STUN_FALLBACK=[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}];
const CODE_CHARS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function cleanCode(v){return String(v??'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5)}
function inviteUrl(code){
 const base=location.protocol==='http:'||location.protocol==='https:'?location.origin+location.pathname:DEFAULT_ORIGIN+'/';
 return base.replace(/\/index\.html$/,'/')+'?sea='+encodeURIComponent(code);
}
async function resolveSignalBase(){
 if(g.KRAKEN_SIGNAL_ORIGIN)return g.KRAKEN_SIGNAL_ORIGIN.replace(/\/$/,'');
 if(location.protocol==='https:'||location.protocol==='http:'){
  try{const r=await fetch('/ice',{cache:'no-store'});if(r.ok){const j=await r.json();if(j&&Array.isArray(j.iceServers))return{http:location.origin,ws:(location.protocol==='https:'?'wss://':'ws://')+location.host,iceServers:j.iceServers}}}catch{}
 }
 const http=DEFAULT_ORIGIN,ws=http.replace(/^http/,'ws');
 try{const r=await fetch(http+'/ice',{cache:'no-store'});if(r.ok){const j=await r.json();if(j&&Array.isArray(j.iceServers))return{http,ws,iceServers:j.iceServers}}}catch{}
 return{http,ws,iceServers:STUN_FALLBACK};
}

// Runs inside a dedicated Web Worker on the Admiral's laptop so simulation + snapshot encoding never touch the 60+ FPS render thread.
function hostWorkerMain(self){
 let room=null;const peers=new Map();
 function makeConn(peerId){
  const conn={backlog:0,onmessage:()=>{},onclose:()=>{},
   json(o){self.postMessage({op:'json',peerId,text:JSON.stringify(o)})},
   binary(b){const buf=b.byteLength===b.buffer?.byteLength?b.buffer:b;self.postMessage({op:'bin',peerId,buf},[buf])},
   close(code=1000){self.postMessage({op:'close',peerId,code})}};
  return conn;
 }
 self.onmessage=e=>{
  const m=e.data;if(!m)return;
  if(m.op==='init'){room=new self.Room({maxCrew:m.maxCrew||20,hostOnly:true,grace:25000,code:m.code||'',urls:m.urls||[]});return}
  if(m.op==='meta'&&room){room.options.code=m.code||room.options.code;room.options.urls=m.urls||room.options.urls;if(room.state!=='playing')room.lobby();return}
  if(m.op==='open'&&room){let c=peers.get(m.peerId);if(c)c.onclose();c=makeConn(m.peerId);peers.set(m.peerId,c);room.connect(c);return}
  if(m.op==='text'){const c=peers.get(m.peerId);if(c)c.onmessage(m.text,false);return}
  if(m.op==='bin'){const c=peers.get(m.peerId);if(c)c.onmessage(m.buf,true);return}
  if(m.op==='backlog'){const c=peers.get(m.peerId);if(c)c.backlog=m.bytes;return}
  if(m.op==='drop'){const c=peers.get(m.peerId);if(c){peers.delete(m.peerId);c.onclose()}return}
  if(m.op==='stop'){if(room)room.stop();room=null;peers.clear();self.close()}
 };
 self.postMessage({op:'ready'});
}

function spawnHostWorker(){
 const src='('+g.__initSim+')(self);\n('+g.__initNet+')(self);\n('+g.__initRoom+')(self);\n('+hostWorkerMain+')(self);';
 const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
 const w=new Worker(url);setTimeout(()=>URL.revokeObjectURL(url),10000);return w;
}

function createDualChannels(pc){
 const fast=pc.createDataChannel('fast',{negotiated:true,id:0,ordered:false,maxRetransmits:0});
 const ctrl=pc.createDataChannel('ctrl',{negotiated:true,id:1,ordered:true});
 fast.binaryType='arraybuffer';ctrl.binaryType='arraybuffer';
 return{fast,ctrl};
}

// Host session: owns the Worker Room, keeps the signaling mailbox alive, and bridges Seats 1..19 over WebRTC while Seat 0 plays locally at 0 ms.
class HostOnlineTransport{
 constructor(options={}){this.options=options;this.readyState=0;this.onopen=null;this.onmessage=null;this.onclose=null;this.closed=false;this.peers=new Map();this.code=cleanCode(options.code);this.hostKey='';this.sig=null;this.sigTimer=null;this.sailing=false;this.sigExpired=false}
 start(){
  this.worker=spawnHostWorker();
  this.worker.onmessage=e=>this.fromWorker(e.data);
  this.worker.postMessage({op:'init',maxCrew:g.NET.maxCrew,code:this.code,urls:this.code?[inviteUrl(this.code)]:[]});
  this.connectSignal();
  return this;
 }
 async connectSignal(){
  if(this.closed)return;
  const cfg=this.cfg=await resolveSignalBase();if(this.closed)return;
  const q=new URLSearchParams({role:'host'});if(this.code)q.set('code',this.code);if(this.hostKey)q.set('key',this.hostKey);
  let ws;try{ws=new WebSocket(cfg.ws+'/signal?'+q.toString())}catch{return this.fail('Could not reach signaling server.')}
  this.sig=ws;
  ws.onmessage=e=>{if(ws!==this.sig)return;let m;try{m=JSON.parse(e.data)}catch{return}this.onSignal(m)};
  ws.onclose=e=>{if(ws!==this.sig||this.closed)return;this.sig=null;if(this.sigExpired||e?.reason==='Invite code expired'){this.sigExpired=true;if(!this.sailing)this.fail('Invite code '+this.code+' expired after 15 minutes. Host again for a new code.');return}if(!this.hostKey)return this.fail('Could not open an online sea. Check your internet connection.');clearTimeout(this.sigTimer);this.sigTimer=setTimeout(()=>this.connectSignal(),2000)};
  ws.onerror=()=>{};
 }
 fail(reason){if(this.closed)return;this.closed=true;this.cleanup();this.onclose?.({reason})}
 onSignal(m){
  if(m.type==='expired'){this.sigExpired=true;try{this.sig?.close(1000)}catch{}this.sig=null;if(!this.sailing)this.fail('Invite code '+this.code+' expired after 15 minutes. Host again for a new code.');return}
  if(m.type==='error')return this.fail(m.reason||'Room unavailable.');
  if(m.type==='hosted'){
   this.code=m.code;this.hostKey=m.key||this.hostKey;this.sigExpired=false;
   try{sessionStorage.setItem('sea-mode','host');sessionStorage.setItem('sea-code',this.code)}catch{}
   this.worker?.postMessage({op:'meta',code:this.code,urls:[inviteUrl(this.code)]});
   if(this.readyState===0){this.readyState=1;this.worker?.postMessage({op:'open',peerId:0});this.onopen?.()}
   return;
  }
  if(m.type==='peer-join'){this.acceptPeer(m.peerId);return}
  if(m.type==='signal'){const p=this.peers.get(m.from);if(p)this.handlePeerSignal(p,m)}
 }
 async acceptPeer(peerId){
  if(this.closed||!peerId)return;
  const old=this.peers.get(peerId);if(old)this.dropPeer(peerId,false);
  const pc=new RTCPeerConnection({iceServers:this.cfg?.iceServers||STUN_FALLBACK});
  const {fast,ctrl}=createDualChannels(pc);
  const peer={id:peerId,pc,fast,ctrl,opened:false,iceQueue:[],remoteSet:false,backlogTimer:null};
  this.peers.set(peerId,peer);
  pc.onicecandidate=e=>{if(e.candidate&&this.sig?.readyState===1)this.sig.send(JSON.stringify({type:'signal',to:peerId,ice:e.candidate}))};
  pc.onconnectionstatechange=()=>{if(['failed','closed','disconnected'].includes(pc.connectionState)){if(pc.connectionState==='disconnected'){peer.discTimer=setTimeout(()=>{if(pc.connectionState==='disconnected')this.dropPeer(peerId,true)},5000)}else this.dropPeer(peerId,true)}else if(pc.connectionState==='connected')clearTimeout(peer.discTimer)};
  ctrl.onopen=()=>{if(peer.opened||this.closed)return;peer.opened=true;this.worker?.postMessage({op:'open',peerId});peer.backlogTimer=setInterval(()=>{if(fast.readyState==='open')this.worker?.postMessage({op:'backlog',peerId,bytes:fast.bufferedAmount})},100)};
  ctrl.onmessage=e=>{if(typeof e.data==='string')this.worker?.postMessage({op:'text',peerId,text:e.data});else if(e.data instanceof ArrayBuffer)this.worker?.postMessage({op:'bin',peerId,buf:e.data},[e.data])};
  fast.onmessage=e=>{if(e.data instanceof ArrayBuffer)this.worker?.postMessage({op:'bin',peerId,buf:e.data},[e.data])};
  ctrl.onclose=()=>this.dropPeer(peerId,true);
  try{const offer=await pc.createOffer();await pc.setLocalDescription(offer);if(this.sig?.readyState===1)this.sig.send(JSON.stringify({type:'signal',to:peerId,sdp:pc.localDescription}))}catch{this.dropPeer(peerId,false)}
 }
 async handlePeerSignal(peer,m){
  try{
   if(m.sdp){await peer.pc.setRemoteDescription(m.sdp);peer.remoteSet=true;while(peer.iceQueue.length)await peer.pc.addIceCandidate(peer.iceQueue.shift())}
   else if(m.ice){if(peer.remoteSet)await peer.pc.addIceCandidate(m.ice);else peer.iceQueue.push(m.ice)}
  }catch{}
 }
 dropPeer(peerId,notifyWorker){
  const p=this.peers.get(peerId);if(!p)return;this.peers.delete(peerId);
  clearInterval(p.backlogTimer);clearTimeout(p.discTimer);
  try{p.fast.close()}catch{}try{p.ctrl.close()}catch{}try{p.pc.close()}catch{}
  if(notifyWorker&&p.opened)this.worker?.postMessage({op:'drop',peerId});
 }
 fromWorker(m){
  if(this.closed)return;
  if(m.peerId===0){
   if(m.op==='json'){
    try{const j=JSON.parse(m.text);if(j.type==='start')this.sailing=true;else if(j.type==='lobby'){this.sailing=false;if(this.sigExpired){this.sigExpired=false;this.code='';this.hostKey='';this.connectSignal()}}}catch{}
    this.onmessage?.({data:m.text});
   }
   else if(m.op==='bin')this.onmessage?.({data:m.buf});
   else if(m.op==='close')this.close();
   return;
  }
  const p=this.peers.get(m.peerId);if(!p)return;
  try{
   if(m.op==='json'&&p.ctrl.readyState==='open')p.ctrl.send(m.text);
   else if(m.op==='bin'){if(p.fast.readyState==='open')p.fast.send(m.buf);else if(p.ctrl.readyState==='open')p.ctrl.send(m.buf)}
   else if(m.op==='close')this.dropPeer(m.peerId,false);
  }catch{}
 }
 send(data){
  if(this.readyState!==1||!this.worker)return;
  if(typeof data==='string')this.worker.postMessage({op:'text',peerId:0,text:data});
  else this.worker.postMessage({op:'bin',peerId:0,buf:data},[data]);
 }
 cleanup(){
  clearTimeout(this.sigTimer);
  if(this.sig){const s=this.sig;this.sig=null;try{s.close(1000)}catch{}}
  for(const id of [...this.peers.keys()])this.dropPeer(id,false);
  if(this.worker){try{this.worker.postMessage({op:'stop'})}catch{}this.worker=null}
  this.readyState=3;
 }
 close(){if(this.closed)return;this.closed=true;this.cleanup();this.onclose?.({})}
}

// Client session: dials room CODE via signaling, upgrades to direct WebRTC DataChannels, and shuts down signaling immediately once P2P opens.
class JoinOnlineTransport{
 constructor(code){this.code=cleanCode(code);this.readyState=0;this.onopen=null;this.onmessage=null;this.onclose=null;this.closed=false;this.pc=null;this.fast=null;this.ctrl=null;this.sig=null;this.iceQueue=[];this.remoteSet=false}
 start(){this.dial();return this}
 async dial(){
  if(!this.code||this.code.length<4)return this.fail('Enter a valid 4 or 5-letter sea code.');
  const cfg=await resolveSignalBase();if(this.closed)return;
  this.pc=new RTCPeerConnection({iceServers:cfg.iceServers||STUN_FALLBACK});
  const {fast,ctrl}=createDualChannels(this.pc);this.fast=fast;this.ctrl=ctrl;
  let ws;try{ws=new WebSocket(cfg.ws+'/signal?role=peer&code='+encodeURIComponent(this.code))}catch{return this.fail('Could not reach signaling server.')}
  this.sig=ws;
  this.hangTimer=setTimeout(()=>{if(this.readyState!==1)this.fail('Timed out connecting to sea '+this.code+'.')},12000);
  this.pc.onicecandidate=e=>{if(e.candidate&&this.sig?.readyState===1)this.sig.send(JSON.stringify({type:'signal',ice:e.candidate}))};
  this.pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(this.pc.connectionState))this.fail('Lost connection to host.');else if(this.pc.connectionState==='disconnected'){this.discTimer=setTimeout(()=>{if(this.pc?.connectionState==='disconnected')this.fail('Lost connection to host.')},4500)}else if(this.pc.connectionState==='connected')clearTimeout(this.discTimer)};
  ctrl.onopen=()=>{
   if(this.closed||this.readyState===1)return;
   clearTimeout(this.hangTimer);this.readyState=1;
   try{sessionStorage.setItem('sea-mode','join');sessionStorage.setItem('sea-code',this.code)}catch{}
   if(this.sig){const s=this.sig;this.sig=null;setTimeout(()=>{try{s.close(1000)}catch{}},800)}
   this.onopen?.();
  };
  ctrl.onmessage=e=>this.onmessage?.({data:typeof e.data==='string'?e.data:e.data});
  fast.onmessage=e=>this.onmessage?.({data:e.data});
  ctrl.onclose=()=>this.fail('The host closed the sea.');
  ws.onmessage=async e=>{
   if(ws!==this.sig||this.closed)return;let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.type==='error')return this.fail(m.reason||'Could not find sea '+this.code+'.');
   if(m.type==='signal'){
    try{
     if(m.sdp&&m.sdp.type==='offer'){
      await this.pc.setRemoteDescription(m.sdp);this.remoteSet=true;
      while(this.iceQueue.length)await this.pc.addIceCandidate(this.iceQueue.shift());
      const ans=await this.pc.createAnswer();await this.pc.setLocalDescription(ans);
      if(this.sig?.readyState===1)this.sig.send(JSON.stringify({type:'signal',sdp:this.pc.localDescription}));
     }else if(m.ice){if(this.remoteSet)await this.pc.addIceCandidate(m.ice);else this.iceQueue.push(m.ice)}
    }catch{this.fail('WebRTC negotiation failed.')}
   }
  };
  ws.onclose=()=>{if(ws!==this.sig||this.closed||this.readyState===1)return;this.fail('Could not reach sea '+this.code+'.')};
  ws.onerror=()=>{};
 }
 send(data){
  if(this.readyState!==1)return;
  try{
   if(typeof data==='string')this.ctrl?.send(data);
   else if(this.fast?.readyState==='open')this.fast.send(data);
   else this.ctrl?.send(data);
  }catch{}
 }
 fail(reason){if(this.closed)return;this.closed=true;this.cleanup();this.onclose?.({reason})}
 cleanup(){
  clearTimeout(this.hangTimer);clearTimeout(this.discTimer);
  if(this.sig){const s=this.sig;this.sig=null;try{s.close(1000)}catch{}}
  try{this.fast?.close()}catch{}try{this.ctrl?.close()}catch{}try{this.pc?.close()}catch{}
  this.readyState=3;
 }
 close(){if(this.closed)return;this.closed=true;this.cleanup();this.onclose?.({})}
}

function detectInviteCode(){
 try{
  const p=new URLSearchParams(location.search);
  if(p.has('sea'))return cleanCode(p.get('sea'));
  const m=location.pathname.match(/^\/([A-Za-z0-9]{4,5})\/?$/);
  if(m&&!/^(index|tome)$/i.test(m[1]))return cleanCode(m[1]);
 }catch{}
 return '';
}

Object.assign(g,{HostOnlineTransport,JoinOnlineTransport,cleanCode,inviteUrl,detectInviteCode,CODE_CHARS});
})(globalThis);
