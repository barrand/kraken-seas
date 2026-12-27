const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');const chrome='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',port=9226;let profile=fs.mkdtempSync(path.join(os.tmpdir(),'kraken-chrome-'));let proc=spawn(chrome,['--headless=new','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--remote-debugging-port='+port,'--user-data-dir='+profile,'--window-size=1366,768','about:blank'],{stdio:'ignore',windowsHide:true});async function wait(ms){return new Promise(r=>setTimeout(r,ms))}async function main(){let targets;for(let i=0;i<50;i++){try{targets=await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json());break}catch{await wait(200)}}if(!targets)throw Error('Chrome debugging unavailable');let ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let seq=0,requests=new Map(),errors=[];ws.onmessage=ev=>{let m=JSON.parse(ev.data);if(m.id){let p=requests.get(m.id);if(p){requests.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception.description)};function call(method,params={}){let id=++seq;return new Promise((resolve,reject)=>{requests.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))})}await call('Runtime.enable');await call('Page.enable');await call('Page.navigate',{url:'file:///'+path.join(__dirname,process.env.KRAKEN_BUNDLE?'Kraken Seas.html':'index.html').replace(/\\/g,'/')+'?play'});await wait(1500);let r=await call('Runtime.evaluate',{expression:'({t:gameSim.t,level:gameSim.p.level,webgl:!!document.querySelector("canvas").getContext("webgl")})',returnByValue:true});console.log('Browser boot:',r.result.value);
let result=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression: '('+scenario.toString()+')()'})
console.log(result.result.value||result.exceptionDetails)
let shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(__dirname,'stress-preview.png'),Buffer.from(shot.data,'base64'));console.log('Runtime errors:',errors);if(errors.length)throw Error(errors.join('; '));ws.close()}main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>proc.kill());


function scenario(){
 const s=gameSim,p=s.p
 s.enemies=[];s.t=218;p.stage=3;p.level=16;p.passives={anchors:4,broadside:4,lightning:3};p.superUnlocked=true
 s.obstacles=[{x:390,y:-155,r:83,style:0},{x:-430,y:170,r:95,style:1},{x:210,y:310,r:71,style:2}]
 for(let i=0;i<350;i++){let a=i*2.399,r=115+(i%37)*11;s.addEnemy(['fish','shark','skiff','crab','ghost'][i%5],Math.cos(a)*r*1.36,Math.sin(a)*r);s.enemies[i].angle=a+Math.PI}
 for(let i=0;i<60;i++)s.loot.push({x:Math.cos(i)*180,y:Math.sin(i)*105,value:1,phase:i})
 for(let i=0;i<9;i++)s.shot(Math.cos(i*0.7)*92,Math.sin(i*0.7)*92,i*.7,10,100,1,'broadside')
 s.effect('bolt',0,0,1,{x2:161,y2:-108});s.effect('explosion',-145,-100,1,{r:70});s.effects.at(-1).life=.63
 s.step=dt=>s.t+=dt
 return new Promise(done=>{let start,n=0;function f(t){if(n===15)start=t;if(n++===105)done(90000/(t-start));else requestAnimationFrame(f)}requestAnimationFrame(f)})
}

