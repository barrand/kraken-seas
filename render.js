/* Single-texture WebGL sprite batch. All original art is drawn into a sprite atlas at startup. */
(function(g){'use strict';
const atlas=document.createElement('canvas');atlas.width=atlas.height=2048;const ctx=atlas.getContext('2d');ctx.imageSmoothingEnabled=false;const cells={};let idx=0;
const P=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}, E=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}, L=(pts,c,w=1)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.stroke()}, G=(pts,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.closePath();ctx.fill()};
let randSeed=77;function R(){randSeed=(Math.imul(randSeed,1664525)+1013904223)>>>0;return randSeed/4294967296}
function cell(name,fn){let x=(idx%16)*128,y=Math.floor(idx/16)*128;idx++;cells[name]=[x/2048,y/2048,(x+128)/2048,(y+128)/2048];ctx.save();ctx.translate(x,y);fn();ctx.restore()}
cell('white',()=>P(0,0,128,128,'#fff'));
cell('coin',()=>{E(64,64,41,45,'#93511c');E(64,62,37,40,'#e8a831');E(64,60,27,30,'#ffd66b');E(64,60,20,23,'#c88323');P(58,44,12,31,'#ffe78c');P(50,53,28,8,'#ffe78c');P(40,35,9,9,'#fff4b0')});
cell('crate',()=>{P(25,25,78,78,'#493e2d');P(30,30,68,68,'#ae8853');P(34,34,60,60,'#d2a86a');P(58,38,12,52,'#e7f3d5');P(38,58,52,12,'#e7f3d5');P(33,32,60,5,'#604a32')});cell('shot',()=>{E(64,64,53,33,'#f79e3140');E(64,64,40,22,'#ff9d38');E(64,64,27,13,'#fff5b8')});
cell('harpoon',()=>{G([[9,58],[83,58],[83,38],[123,64],[83,90],[83,70],[9,70]],'#fff1c4');P(7,61,75,6,'#94743f')});
cell('barrel',()=>{E(64,64,32,41,'#35291f');P(36,32,56,65,'#b37842');for(let i=0;i<5;i++)P(38+i*10,35,3,58,'#754735');P(32,40,64,9,'#6b4420');P(32,80,64,9,'#6b4420');E(64,30,27,10,'#d09957')});
cell('anchor',()=>{E(64,20,13,13,'#e0ab4a');E(64,20,6,6,'#3a2410');P(58,30,12,69,'#e0ab4a');P(41,44,46,8,'#b9812f');L([[20,71],[28,97],[47,110],[64,112],[81,110],[100,97],[108,71]],'#e0ab4a',10);G([[10,69],[34,62],[29,88]],'#f0c66a');G([[118,69],[94,62],[99,88]],'#f0c66a')});

// A seamless sea of hand-coloured depth bands and small wind ripples.
const sin=Math.sin,cos=Math.cos,ink='#071932',foam='#cefffb',gold='#ffd06a';
const field=Float32Array.from({length:65536},R)
function noise(x,y,n){
 let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 const at=(a,b)=>field[(a%n)+256*(b%n)]
 return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v
}
let sea=ctx.createImageData(512,512)
for(let j=0;j<512;j++)for(let i=0;i<512;i++){
 let x=i/512,y=j/512,z=noise(x*5,y*5,5)*.55+noise(x*13,y*13,13)*.29+noise(x*34,y*34,34)*.16
 let f=noise(x*64,y*128,128),v=noise(x*128,y*128,128)
 let shine=Math.max(0,(f+v)*.5-.64)*85
 let d=Math.floor(z*15)/15,k=(i+j*512)*4
 sea.data.set([4+d*7+shine,65+d*99+shine,111+d*74+shine,255],k)
}
ctx.putImageData(sea,0,1536)
cells.sea=[0,.75,.25,1]
let cosmos=ctx.createImageData(512,512)
for(let j=0;j<512;j++)for(let i=0;i<512;i++){
 let x=i/512,y=j/512,z=noise(x*4,y*4,4)*.65+noise(x*11,y*11,11)*.35
 let nb=Math.max(0,Math.floor((z-.46)*7)/7),k=(i+j*512)*4
 cosmos.data.set([4+nb*9,10+nb*22,22+nb*44,255],k)
}
for(let s=0;s<220;s++){
 let sx=Math.floor(R()*508)+2,sy=Math.floor(R()*508)+2,c=s%5===0?[142,246,255]:s%4===0?[255,231,163]:[218,236,255]
 const put=(px,py,rgb)=>{let k=((px&511)+(py&511)*512)*4;cosmos.data.set([...rgb,255],k)}
 put(sx,sy,c)
 if(s%7===0){put(sx,sy,[255,255,255]);put(sx-1,sy,c);put(sx+1,sy,c);put(sx,sy-1,c);put(sx,sy+1,c)}
 else if(s%3===0){put(sx+1,sy,c);put(sx,sy+1,c);put(sx+1,sy+1,c)}
}
ctx.putImageData(cosmos,512,1536)
cells.cosmos=[.25,.75,.5,1]
function halo(x,y,r,c){let a=ctx.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');P(x-r,y-r,2*r,2*r,a)}
function shape(pts,c,w=3,b=ink){G(pts,c);L([...pts,pts[0]],b,w)}
function ring(r,c,w){ctx.beginPath();ctx.arc(64,64,r,0,TAU);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
cell('froth',()=>{
 E(64,65,54,22,'#8cdeef70');E(47,58,28,14,'#d4ffffc0')
 E(93,72,15,10,'#bcf9ff92');E(77,36,8,8,'#ccffff9c')
})
cell('fin',()=>{
 G([[53,80],[56,34],[78,65],[74,88]],ink)
 G([[57,70],[60,42],[73,65]],'#e38bff')
 L([[32,78],[45,72],[56,73],[71,80],[90,76]],'#a9f8fa',5)
})
cell('shine',()=>{halo(64,64,64,'#99ffff60');G([[64,4],[72,55],[122,64],[72,72],[64,124],[56,72],[6,64],[56,55]],'#ffffff')})
cell('trail',()=>{for(let i=0;i<100;i++)E(119-i,64,7,17-i*.155,'#ffa13522');E(108,64,16,18,'#fffbd3')})
cell('surge',()=>{for(let n=0;n<9;n++)ring(48+n,'#b8b8c034',3);ring(57,'#ffffff',2);ring(43,'#d6d6dc99',1);for(let i=0;i<210;i++){let a=R()*TAU,r=52+R()*8;E(64+cos(a)*r,64+sin(a)*r,R()*2,R()*2,'#ffffff')}})
cell('warning',()=>{E(64,64,60,60,'#5a2fd04f');ring(59,'#8f5cff',5);ring(54,'#d9f7ff',1);P(60,29,8,45,'#eafaff');P(60,82,8,9,'#eafaff')})
cell('fuse',()=>{halo(64,64,64,'#ff6524ff');for(let i=0;i<34;i++){let a=i*2.4,r=R()*42;E(64+cos(a)*r,64+sin(a)*r,9,10,r>30?'#ff5728':r>18?'#ffac21':'#fff4a7')}})
for(let k=0;k<8;k++){
 let t=k*TAU/8,b=sin(t),f=k/8
 cell('ripple'+k,()=>{for(let j=0;j<3;j++){let a=[];for(let i=0;i<27;i++)a.push([10+i*4,45+j*19+sin(i*.35+t+j)*7+cos(i*.76+t)*3]);L(a.slice(j*3,26-j*4),'#84edf3',3);L(a.slice(6,14),'#edfffd',4)}})
 cell('spray'+k,()=>{for(let i=0;i<22;i++){let a=i*2.4,r=(26+29*(.5+sin(i*9)*.5))*Math.sqrt(f+.1);E(64+cos(a)*r,64+sin(a)*r,5-4*f,7-6*f,i%2?'#ffffff':'#d0d0d8')}})
 cell('foam'+k,()=>{for(let j of [-1,1])for(let i=0;i<65;i++){let y=(i*47+f*100)%100,x=64+j*(9+y*.45+sin(i*12)*6);E(x,14+y,3,5,'#cfffff'+(y<55?'aa':'55'))}})
 cell('arc'+k,()=>{let pts=[[2,64]];for(let i=1;i<13;i++)pts.push([i*10,64+R()*60-30]);pts.push([126,64]);L(pts,'#ff7a1f99',24);L(pts,'#ffb83d',12);L(pts,'#ffffff',5)})
 for(let type of ['fish','shark'])cell(type+k,()=>{
 let shark=type==='shark',c=shark?'#c3d2e2':'#e38bff',light=shark?'#ffffff':'#ffe0ff',x=64+b*19
 shape([[57,81],[x-23,119],[x,110],[x+24,119],[71,81]],c,5)
 for(let j of [-1,1])shape([[64,45],[64+j*50,83+b*6*j],[64+j*18,78]],c,4)
 shape([[64,6],[84,21],[91,46],[84,73],[x,101],[44,76],[36,48],[43,20]],c,5)
 G([[64,11],[78,25],[83,43],[64,32],[45,43],[50,23]],light)
 G([[64,39],[74,78],[62,67],[54,73]],ink)
 for(let j of [-1,1]){E(64+j*15,33,8,10,ink);E(64+j*15,31,4,5,shark?'#4a5f7d':'#fff');L([[64+j*20,49],[64+j*14,57]],light,4)}
 })
 cell('crab'+k,()=>{for(let j of [-1,1]){for(let i=0;i<4;i++){let y=51+i*11;let pts=[[64+j*19,y],[64+j*(48+4*sin(t+i)),y+4],[64+j*54,y+16+6*sin(t+i)]];L(pts,ink,10);L(pts,'#5a2cc4',5)}
 let x=64+j*39,y=28+b*j*9;E(x,y,22,21,ink);E(x,y,18,17,'#7a3df0');E(x-3,y-5,12,8,'#c7a6ff');G([[x-7,y-20],[x+10,y-20],[x,y]],ink)}
 E(64,67,40,35,ink);E(64,65,35,30,'#4a1fa0');E(64,57,30,20,'#7a3df0');for(let j of [-1,1]){E(64+j*12,44,8,10,ink);E(64+j*12,42,4,6,'#eafaff');L([[64+j*24,71],[64+j*8,80]],'#c7a6ff',3)}})
 cell('kraken'+k,()=>{for(let j=0;j<8;j++){let pts=[];for(let i=0;i<10;i++){let a=j*TAU/8+i*.1+.29*sin(t+i*.5+j);pts.push([64+cos(a)*(16+i*4.6),64+sin(a)*(16+i*4.6)])}L(pts,ink,13);L(pts,'#a02fd0',9);for(let q of pts.slice(4))E(...q,1.6,1.6,'#b8fff2')}
 E(64,60,32,37,ink);E(64,59,29,33,'#6a1a9e');E(64,49,24,22,'#c257f0');E(60,39,13,7,'#f3b8ff');for(let j of [-1,1]){E(64+j*13,65,10,10,ink);E(64+j*13,65,7,6+b*2,'#9dffee');E(64+j*13,65,2,6,ink)}})
 cell('puffer'+k,()=>{
  const pr=30+b*3.5
  for(let i=0;i<10;i++){let a=i*TAU/10+.15*b,r1=pr-3,r2=pr+15+b*3;shape([[64+cos(a-.18)*r1,64+sin(a-.18)*r1],[64+cos(a)*r2,64+sin(a)*r2],[64+cos(a+.18)*r1,64+sin(a+.18)*r1]],'#eafff2',4)}
  for(let j of [-1,1])shape([[64+j*(pr-4),62],[64+j*(pr+14),72+b*5*j],[64+j*(pr-2),77]],'#1fae78',4)
  E(64,64,pr+4,pr+5,ink);E(64,64,pr,pr+1,'#2fd98f');E(64,54,pr*.74,pr*.56,'#a8ffc9')
  for(let [sx,sy,sr] of [[46,68,6],[82,68,6],[64,82,7],[52,86,4],[76,86,4]])E(sx,sy,sr,sr,'#0a7a5c')
  for(let j of [-1,1]){E(64+j*13,43,9,10,ink);E(64+j*13,43,6,7,'#fff');E(64+j*13,41,3,3.5,ink)}
 })
 cell('manta'+k,()=>{
  const wy=58+b*10,tx=64+b*9
  L([[64,86],[64-b*4,104],[tx,123]],ink,8);L([[64,86],[64-b*4,104],[tx,123]],'#1fdcea',4)
  shape([[64,18],[49,10],[45,24],[7,wy],[42,76+b*4],[64,92],[86,76+b*4],[121,wy],[83,24],[79,10]],'#0b7f96',5)
  G([[64,24],[20,wy],[46,70+b*3],[64,58],[82,70+b*3],[108,wy]],'#1fdcea')
  L([[32,wy-2],[64,36],[96,wy-2]],'#f0ffff',4);L([[44,66],[64,50],[84,66]],'#f0ffff',3)
  for(let j of [-1,1]){E(64+j*14,26,5,6,ink);E(64+j*14,25,2.5,3,'#071932')}
 })
 cell('eel'+k,()=>{
  let pts=[];for(let i=0;i<9;i++){let u=i/8,y=16+u*102,x=64+sin(t+u*5.2)*(8+u*12);pts.push([x,y])}
  for(let j of [-1,1]){let hx=pts[0][0],hy=pts[0][1];shape([[hx+j*8,hy+8],[hx+j*25,hy+18+b*4],[hx+j*10,hy+24]],'#d9ffe6',3)}
  L(pts,ink,24);L(pts,'#0f7a4a',16);L(pts,'#5dff8f',7);for(let i=1;i<8;i+=2)E(pts[i][0],pts[i][1],5,4,'#d9ffe6')
  let [hx,hy]=pts[0];E(hx,hy,14,15,ink);E(hx,hy,10,11,'#18a864');G([[hx-7,hy-12],[hx-3,hy-3],[hx+3,hy-3],[hx+7,hy-12]],'#d9ffe6')
  for(let j of [-1,1]){E(hx+j*6,hy-2,4.5,5,ink);E(hx+j*6,hy-3,2.5,3,'#ffffff')}
 })
 cell('hermit'+k,()=>{
  for(let j of [-1,1]){
   for(let i=0;i<3;i++){let y=40+i*12,pts=[[64+j*22,y],[64+j*(50+3*sin(t+i)),y-3],[64+j*57,y+9+5*sin(t+i)]];L(pts,ink,11);L(pts,'#35c9bd',6)}
   let cx=64+j*36,cy=22+b*j*6;E(cx,cy,21,19,ink);E(cx,cy,17,15,'#35c9bd');E(cx-3,cy-4,10,7,'#b5fff0');L([[cx-8,cy-10],[cx+8,cy-10]],'#a9d4ff',3);G([[cx-6,cy-19],[cx+8,cy-19],[cx,cy-2]],ink)
  }
  E(64,46,32,22,ink);E(64,46,27,18,'#1f8f8a')
  for(let j of [-1,1]){E(64+j*12,33,7,9,ink);E(64+j*12,31,4,5,'#ffffff')}
  // Upside-down iron-bound sunken galleon worn as a giant crab shell.
  shape([[20,58],[34,44],[94,44],[108,58],[98,104],[64,121],[30,104]],'#2a2f86',6)
  L([[28,60],[98,60]],'#a9d4ff',5);L([[35,82],[93,82]],'#5a74d8',4);L([[64,46],[64,117]],'#a9d4ff',6)
  P(88,66,28,8,ink);P(90,68,24,4,'#5a74d8');G([[108,70],[124,60+b*5],[118,82]],'#d9ffff')
  P(44,65,20,14,ink);P(46,67,16,10,'#a9d4ff')
 })
}

for(let k=0;k<4;k++)for(let n of [0,1,2,3,4,5,6])cell((n===4?'skiff':n===5?'ghost':n===6?'flagship':'ship'+n)+'_'+k,()=>{
 const b=sin(k*1.57),flag=n===6,ghost=n>=5,enemy=n>=4,d=flag?'#1c0b33':ghost?'#3f7f8c':enemy?'#0f1a3a':'#61302a',light=flag?'#ff9dff':ghost?'#ffffff':enemy?'#bff2ff':'#ffc366'
 if(!n){
 for(let i=0;i<5;i++){let x=19+i*18,y=19+(i%3)*3;P(x,y,20,87,ink);P(x+3,y+3,14,80,'#a75a2b');P(x+4,y+3,9,78,'#f5ae52');P(x+6,y+6,3,65,'#ffda76')}
 for(let y of [33,87]){P(15,y,98,11,ink);P(16,y+2,96,6,'#ffe49a')}
 E(64,69,27,22,ink);E(64,67,21,19,'#e07a2c');E(64,48,23,23,ink);E(64,44,19,16,'#ffbc78');P(44,30,40,12,'#ed3925');P(50,27,28,5,'#ff6543');G([[76,32],[105,23+b*7],[95,40]],'#ff3525');P(51,42,6,6,ink);P(70,42,6,6,ink);return}
 let w=flag?45:enemy?37:28+n*4
 shape([[64,5],[64+w,37],[64+w-3,93],[88,117],[40,117],[67-w,93],[64-w,37]],d,5)
 L([[64-w+6,41],[64-w+8,90],[43,111],[85,111],[64+w-8,90],[64+w-6,41]],light,5)
 for(let j of [-1,1])for(let i=0;i<(flag?3:enemy?2:n);i++){let x=64+j*w-8,y=44+i*16;P(x,y,17,13,ink);P(x+2,y+2,13,4,flag?'#e9fbff':enemy?'#92a1ae':'#c99a45')}
 P(60,7,8,102,ink);G([[64,6],[94,9+b*4],[87,15],[96,22],[64,18]],flag?'#e9fbff':enemy?'#5cf6ff':'#ffba39')
 for(let i=0;i<(n===1?1:2);i++){let y=29+i*38,sw=w-1,clr=flag?'#8a1fb8':ghost?'#c4fff4':enemy?'#3d6bff':'#fff1cb'
 shape([[64-sw,y],[64+sw,y],[64+sw+3*b,y+29],[64,y+37],[64-sw+3*b,y+29]],clr,4)
 G([[64-sw+3,y+3],[64-sw+13,y+4],[64-sw+12+b*3,y+28],[64-sw+3+b*3,y+26]],flag?'#5a1282':ghost?'#7fd9d0':enemy?'#2745c4':'#ffa649')
 L([[64-sw-4,y],[64+sw+4,y]],light,3)
 if(enemy){E(64,y+16,11,9,ink);P(58,y+21,13,7,ink);P(57,y+14,5,5,clr);P(67,y+14,5,5,clr)}
 else {G([[64,y+4],[74,y+16],[64,y+30],[54,y+16]],'#ce3827');E(64,y+16,4,4,gold)}
 }
})
ctx.save();ctx.translate(1024,1536);halo(64,64,64,'#27ffdaff');for(let i=0;i<180;i++){let a=R()*TAU,r=26+R()*24;E(64+r*cos(a),64+r*sin(a),R()*2,R()*2,i%2?'#05345049':'#84ffdf70')}ctx.restore();cells.lagoon=[.5,.75,1152/2048,1664/2048]
for(let j=0;j<3;j++){
 const poly=off=>{let pts=[];for(let i=0;i<96;i++){let a=i/96*TAU,r=53+sin(a*3+j)*4+cos(a*7+j)*3+sin(13*a)*1.4-off;pts.push([64+cos(a)*r,64+sin(a)*r])}return pts}
 cell('shore'+j,()=>{for(let l=0;l<3;l++)G(poly([0,3,5][l]),['#83ebe6','#f2fff5','#4ac9bf'][l])})
 cell('beach'+j,()=>{
  for(let l=0;l<3;l++)G(poly([7,9,15][l]),['#cc8b57','#ffe694','#fbc064'][l])
  for(let i=0;i<55;i++){let a=i*2.4,r=R()*38,x=64+cos(a)*r,y=64+sin(a)*r;E(x,y,2,1,i%2?'#fffaab':'#923b283f')}
 })
 cell('canopy'+j,()=>{
  G(poly(19),'#57913d')
  for(let i=0;i<13;i++){let a=i*2.4,r=R()*35,x=64+cos(a)*r,y=64+sin(a)*r
   E(x+4,y+7,12,7,'#13344277')
   if(j===2||i%5===0){shape([[x-10,y+5],[x-8,y-6],[x+4,y-11],[x+11,y-2],[x+7,y+8]],'#415470',1);G([[x-8,y-5],[x+4,y-10],[x+8,y-3],[x-5,y+1]],'#94a4b0');continue}
   L([[x+4,y+7],[x,y-6]],'#773821',4)
   for(let v=0;v<7;v++){ctx.save();ctx.translate(x,y-5);ctx.rotate(v*.9+a);G([[0,0],[5,-6],[13,-5],[20,2],[11,0],[9,2],[6,0],[4,3]],'#095845');G([[0,0],[7,-6],[14,-5],[18,0],[10,-3]],v%2?'#60c346':'#aad63d');ctx.restore()}
   E(x,y-5,2,2,'#ffe36c')}
 })
}

cell('gun',()=>{
 ctx.translate(64,64);ctx.rotate(-.6);ctx.translate(-64,-64)
 shape([[10,43],[108,43],[108,68],[50,68],[35,100],[11,96],[24,69]],'#b96832',5)
 P(26,39,89,21,'#c98f3a');P(27,41,86,5,'#ffe9b0');P(102,36,10,28,gold);P(26,36,9,26,gold);P(19,90,20,8,gold);E(43,58,9,9,gold)
})
cell('gunboat',()=>{E(50,87,32,32,ink);E(50,87,23,23,'#cb7c37');E(50,87,11,11,gold);shape([[12,58],[91,13],[113,48],[35,89]],'#8a5a24',5);L([[24,57],[98,21]],'#f0c66a',7);L([[88,16],[109,51]],gold,10)})
cell('electric',()=>shape([[63,9],[104,9],[76,48],[105,48],[32,120],[51,72],[24,72]],'#ffe383',5,'#ed8820'))
cell('defense',()=>{shape([[64,9],[109,23],[101,81],[64,115],[27,81],[19,23]],'#e8603c',9,gold);G([[64,18],[100,30],[94,78],[64,102]],'#a8352a')})
cell('wreck',()=>{
 E(64,74,50,30,'#0b2c4a88');shape([[14,70],[40,56],[58,62],[52,92],[26,94]],'#61302a',5);shape([[74,58],[104,64],[116,84],[92,98],[70,88]],'#61302a',5);L([[22,74],[50,68]],'#ffc366',5);L([[80,68],[104,76]],'#ffc366',5)
 L([[60,86],[82,20]],ink,11);L([[60,86],[82,20]],'#a75a2b',6);shape([[82,22],[112,34],[98,44],[106,56],[74,50]],'#fff1cb',4);P(30,100,26,7,'#a75a2b');P(82,104,22,6,'#a75a2b')
})
cell('mark',()=>{ring(56,'#ffffff',4);ring(50,'#ffffff44',8)})
cell('dash',()=>{shape([[10,46],[118,46],[118,82],[10,82]],'#ffffff',6,'#06182ecc')})
cell('whirlpool',()=>{
 halo(64,64,62,'#031024ee');E(64,64,22,22,'#020814')
 for(let arm=0;arm<4;arm++){let p1=[],p2=[];for(let i=0;i<26;i++){let u=i/25,r=11+u*49,a=arm*TAU/4+u*3.7;p1.push([64+cos(a)*r,64+sin(a)*r]);if(i>4)p2.push([64+cos(a+.14)*(r-2),64+sin(a+.14)*(r-2)])}L(p1,'#74747e',7);L(p1,'#c4c4cc88',3);L(p2,'#cefffbcc',2)}
 E(64,64,14,14,'#01050d')
})
cell('plank',()=>{
 shape([[14,50],[108,47],[116,54],[104,61],[114,70],[102,78],[20,77],[10,69],[21,61]],'#a75a2b',5)
 P(24,54,78,8,'#f5ae52');P(28,65,70,5,'#753b1c');E(30,63,3,3,gold);E(94,63,3,3,gold)
})
cell('bubble',()=>{E(64,64,46,46,'#d6d6dc38');ring(45,'#d6d6dc',6);ring(41,'#ffffff',3);E(45,44,13,9,'#ffffff');E(79,80,6,5,'#ffffffaa')})
cell('smoke',()=>{halo(64,64,60,'#131c2bcc');for(let [x,y,r,c] of [[52,66,28,'#1b2638dd'],[76,68,25,'#253347cc'],[62,48,26,'#38485ebb'],[66,64,22,'#53647aa0']])E(x,y,r,r,c)})
for(let k=0;k<2;k++)cell('kraken_ko'+k,()=>{
 const s=k?1:-1
 for(let j=0;j<8;j++){let pts=[];for(let i=0;i<10;i++){let a=j*TAU/8+sin(i*.9+j+k*2.2)*.34*s;pts.push([64+cos(a)*(16+i*4.6),64+sin(a)*(16+i*4.6)])}L(pts,ink,13);L(pts,'#a02fd0',9);for(let q of pts.slice(3))E(...q,2,2,'#b8fff2')}
 E(64,58,34,38,ink);E(64,57,30,34,'#7a22b0');E(64,47,25,22,'#cc6bf5');E(59,36,13,7,'#f3b8ff')
 shape([[56,83],[72,83],[75+s*4,104],[64+s*5,112],[53+s*2,103]],'#5cf6ff',4);L([[64,84],[64+s*3,103]],'#1fa0c0',3)
 for(let j of [-1,1]){let ex=64+j*14,ey=63;E(ex,ey,12,12,ink);E(ex,ey,9,9,'#9dffee');L([[ex-5,ey-5],[ex+5,ey+5]],ink,4);L([[ex+5,ey-5],[ex-5,ey+5]],ink,4)}
 E(26,34,4,7,'#7be9ff');E(102,38,4,7,'#7be9ff')
})
cell('tentacle',()=>{
 let pts=[];for(let i=0;i<11;i++){let u=i/10,x=22+u*84,y=68+sin(u*4.6)*24*(1-u*.35);pts.push([x,y])}
 L(pts,ink,20-4);L(pts,'#a02fd0',11);L(pts.slice(0,7),'#cc6bf5',5)
 for(let i=1;i<10;i+=2)E(pts[i][0],pts[i][1]+7,4.2,3.5,'#b8fff2')
})
cell('inkblot',()=>{
 halo(64,64,62,'#3a0b4ecc');E(64,64,34,32,'#1e062ce6')
 for(let i=0;i<11;i++){let a=i*TAU/11+.3,r=28+(i%3)*13;E(64+cos(a)*r,64+sin(a)*r,14-(i%3)*3,12-(i%2)*3,i%2?'#4a1163d8':'#240736e0')}
 for(let i=0;i<9;i++){let a=i*TAU/9+.1,r=49+(i%2)*9;E(64+cos(a)*r,64+sin(a)*r,5,5,'#7c1fa3cc')}
})
cell('confetti',()=>{shape([[26,42],[102,36],[98,86],[22,92]],'#ffffff',4,'#00000044');P(34,48,54,12,'#ffffffcc')})
cell('crown',()=>{
 shape([[20,88],[14,40],[40,62],[64,26],[88,62],[114,40],[108,88]],gold,6)
 G([[24,82],[104,82],[106,96],[22,96]],'#e89923');L([[20,88],[108,88]],ink,5)
 E(64,70,7,9,'#ff3b4e');E(37,73,5,6,'#ffb13d');E(91,73,5,6,'#ffb13d');E(64,24,6,6,'#fff6b8')
})
cell('chest',()=>{
 shape([[22,58],[30,24],[98,24],[106,58]],'#592b13',6)
 P(36,26,8,30,gold);P(84,26,8,30,gold)
 for(let [cx,cy,r,c] of [[42,56,11,'#ffd66b'],[56,52,13,'#ffe999'],[72,53,12,'#ffd66b'],[86,57,10,'#f5b841'],[50,57,7,'#ff3b5c'],[77,57,7,'#ffb13d'],[64,56,10,'#fff3b0']])E(cx,cy,r,r*.8,c)
 shape([[18,60],[110,60],[103,106],[25,106]],'#8a4621',6)
 P(24,63,80,8,'#b86835');P(34,60,9,44,gold);P(85,60,9,44,gold);L([[20,60],[108,60]],gold,4)
 shape([[55,62],[73,62],[73,82],[64,87],[55,82]],gold,4);E(64,73,3.5,4.5,ink)
})
cell('gem',()=>{
 shape([[40,20],[88,20],[112,50],[64,108],[16,50]],'#ffffff',6)
 G([[40,23],[88,23],[96,48],[32,48]],'#ffffff');G([[19,50],[44,50],[64,104]],'#b5d0e6');G([[84,50],[109,50],[64,104]],'#8fb2cf');G([[44,50],[84,50],[64,104]],'#dceeff')
 G([[45,28],[70,28],[60,44],[36,44]],'#ffffff')
})
const wfTmp=document.createElement('canvas');wfTmp.width=wfTmp.height=128;const wfCtx=wfTmp.getContext('2d')
for(let f=0;f<4;f++)cell('fall'+f,()=>{
 let img=wfCtx.createImageData(128,128),sh=f/4
 for(let i=0;i<128;i++){
  let x=i/128,col=noise(x*6,.35,6)*.6+noise(x*18,.7,18)*.4
  let lip=2+Math.floor(noise(x*24,sh*4,24)*3)
  let endJ=72+Math.floor(col*30+sin(x*TAU*3+sh*TAU)*4)
  for(let j=0;j<128;j++){
   let k=(i+j*128)*4
   if(j<lip){img.data.set([234,255,255,255],k);continue}
   if(j<lip+4){img.data.set(j<lip+2?[178,250,255,255]:[74,218,236,255],k);continue}
   if(j<=endJ){
    let y=j/128,st=noise(x*16,(y*4-sh+4),16)*.6+noise(x*32,(y*8-sh*2+8),32)*.4
    let prog=(j-lip)/(endJ-lip)
    if(prog>.82&&noise(x*20,y*20+sh*4,20)>.52){img.data.set(prog>.91?[220,253,255,255]:[126,232,246,255],k);continue}
    let rgb=st>.70?[226,255,255]:st>.56?[122,238,252]:st>.40?[32,184,210]:st>.26?[11,134,168]:[6,74,116]
    img.data.set([...rgb,255],k)
   }else if(j<endJ+20){
    // Crisp falling pixel droplets and mist puffs breaking over starry space.
    let drop=noise(x*28,(j/128*8-sh*2+8),28)
    if(drop>.74-(endJ+20-j)*.008)img.data.set(drop>.81?[214,252,255,255]:[66,198,222,255],k)
   }
  }
 }
 wfCtx.putImageData(img,0,0);ctx.drawImage(wfTmp,0,0)
})
// The crew is warm, foes are cool. Effects both sides share are drawn in greys and tinted by who made them; SEA is plain water.
const WARM=[1,.76,.36],COOL=[.5,.64,1],SEA=[.8,.97,1]
// Effects that belong to foes: slams, warnings, hurt splashes, a puffer's pop, and the waves of the hermit, the flagship and the Undertow.
const foeFx=e=>e.kind==='slam'||e.kind==='warning'||e.kind==='hurt'||e.kind==='explosion'&&e.r===78||e.kind==='wave'&&(e.r===70||e.r===110||e.r===120)
const crewTint=(g.CREW_COLORS||['#ffd166','#ff5a4d','#ff7fb5']).map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255))

// ---- Pixel mode: small sprites redrawn at their final size, one texel per art pixel (2 world units).
// Each facing is drawn separately into flat palette colours with a one-pixel ink outline, so turning never breaks an outline. Art points up (-y); units are art pixels.
function bakeMini(upload){
 const mini={},big=document.createElement('canvas');big.width=big.height=448
 const c=big.getContext('2d',{willReadFrequently:true}),rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),inkRgb=rgb(ink)
 let pal,X=0,Y=2048,row=0
 const use=h=>{if(!pal.has(h))pal.set(h,rgb(h));return h}
 const el=(x,y,rx,ry,h)=>{c.fillStyle=use(h);c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()}
 const poly=(pts,h)=>{c.fillStyle=use(h);c.beginPath();pts.forEach(p=>c.lineTo(...p));c.fill()}
 const line=(pts,h,w)=>{c.strokeStyle=use(h);c.lineWidth=w;c.lineJoin=c.lineCap='round';c.beginPath();pts.forEach(p=>c.lineTo(...p));c.stroke()}
 const box=(x,y,w,h,col)=>{c.fillStyle=use(col);c.fillRect(x,y,w,h)}
 // Tiles live below the classic atlas, in rows; their v coordinate runs from 1 to 2. The last ones use the free strip at 1408-1536.
 let end=4096
 const place=n=>{if(X+n>2048){X=0;Y+=row;row=0}if(Y+n>end){if(end<4096)throw Error('Sprite sheet is full');X=row=0;Y=1408;end=1536}row=Math.max(row,n);X+=n;return[X-n,Y]}
 const uv=(x,y,n)=>[x/2048,y/2048,(x+n)/2048,(y+n)/2048]
 const queue=[]
 mini.bake=t=>{if(!t.done){t.done=true;upload(t.raw?t.raw():bake(t.n,t.ang,t.art,t.flat),t.x,t.y)}}
 // Draws waiting facings for a few milliseconds per frame; quad() draws one at once if it is needed sooner.
 mini.work=ms=>{const end=performance.now()+ms;while(queue.length&&performance.now()<end)mini.bake(queue.shift())}
 const bake=(n,ang,art,flat)=>{
  const SS=n>24?4:6
  pal=new Map();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,big.width,big.height);c.setTransform(SS,0,0,SS,n*SS/2,n*SS/2);c.rotate(ang)
  const dots=art()||[],src=new Uint32Array(c.getImageData(0,0,n*SS,n*SS).data.buffer),colors=[...pal.values()],img=ctx.createImageData(n,n),d=img.data,solid=new Uint8Array(n*n),known=new Map(),votes=new Uint8Array(colors.length)
  const put=(i,col)=>{d[i*4]=col[0];d[i*4+1]=col[1];d[i*4+2]=col[2];d[i*4+3]=255}
  // Blended edge samples count as the nearest colour the art really uses.
  const match=p=>{let z=known.get(p);if(z===undefined){let bd=1e9;colors.forEach((q,i)=>{const e=((p&255)-q[0])**2+((p>>8&255)-q[1])**2+((p>>16&255)-q[2])**2;if(e<bd){bd=e;z=i}});known.set(p,z)}return z}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   votes.fill(0);let hits=0
   for(let v=0;v<SS;v++)for(let u=0,k=(j*SS+v)*n*SS+i*SS;u<SS;u++,k++)if(src[k]>>>24>127){votes[match(src[k])]++;hits++}
   if(hits>=SS*SS*.45){solid[j*n+i]=1;put(j*n+i,colors[votes.indexOf(Math.max(...votes))])}
  }
  if(!flat)for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(!solid[j*n+i]&&((i&&solid[j*n+i-1])||(i<n-1&&solid[j*n+i+1])||(j&&solid[j*n+i-n])||(j<n-1&&solid[j*n+i+n])))put(j*n+i,inkRgb)
  // Eyes and spots are stamped last as single whole pixels.
  for(const [x,y,h] of dots){const i=Math.floor(x*cos(ang)-y*sin(ang)+n/2+1e-6),j=Math.floor(x*sin(ang)+y*cos(ang)+n/2+1e-6);if(i>=0&&j>=0&&i<n&&j<n)put(j*n+i,rgb(h))}
  return img
 }
 // size: classic draw size in world units, so shrinking and swelling effects still scale. n: tile size. turns: number of facings. of: how many classic frames these replace.
 const add=(name,frames,size,n,turns,art,of=8)=>{
  let first
  for(let f=0;f<frames;f++){
   // Art that only sways with b looks the same in frames 0 and 2, so they share tiles.
   const same=frames===4&&f===2&&art.length<2,tiles=same?first:[]
   if(!f)first=tiles
   if(!same)for(let a=0;a<turns;a++){const t={n,ang:a/turns*TAU,art:()=>art(sin(f*TAU/frames),f*TAU/frames,f)};tiles.push(t);queue.push(t)}
   const m={size,n,turns,tiles}
   if(frames===1)mini[name]=m;else for(let k=0;k<of/frames;k++)mini[name+(f*of/frames+k)]=m
  }
 }
 // Effects and islands come in fixed sizes. quad() picks the nearest one instead of stretching a single picture.
 // sizes: [size to match in art pixels, tile size]. sym: how many times the picture repeats in one full turn.
 const family=(name,sizes,turns,make,sym=1)=>{
  mini[name]={sym,fam:sizes.map(z=>{
   const [z0,n]=z.length?z:[z,z],tiles=[]
   for(let a=0;a<turns;a++){const t={n,ang:a/turns*TAU/sym,...make(n,a/turns*TAU/sym,z0)};tiles.push(t);queue.push(t)}
   return{s:z0,n,turns,tiles}})}
 }
 // raw() sets single pixels or blocks, with optional transparency. plot() asks for a colour at every pixel centre.
 const raw=(n,fn)=>({raw:()=>{
  const img=ctx.createImageData(n,n)
  fn((x,y,h,a=1,w=1,v=w)=>{const q=rgb(h);x=Math.floor(x);y=Math.floor(y);for(let j=Math.max(0,y);j<Math.min(n,y+v);j++)for(let i=Math.max(0,x);i<Math.min(n,x+w);i++)img.data.set([...q,Math.round(a*255)],(j*n+i)*4)})
  return img}})
 const plot=(n,fn)=>raw(n,put=>{for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i-n/2+.5,y=j-n/2+.5,q=fn(x,y,Math.hypot(x,y),Math.atan2(y,x),i,j);if(q)put(i,j,q[0],q[1])}})
 const rnd=(i,j=0)=>field[(i*2654+j*7919+97)&65535],dither=(i,j)=>[0,.5,.125,.625,.75,.25,.875,.375,.1875,.6875,.0625,.5625,.9375,.4375,.8125,.3125][(j&3)*4+(i&3)]
 const both=fn=>{fn(-1);fn(1)}
 add('manta',4,42.3,24,32,b=>{
  const w=-1+b*1.6;line([[0,4],[b*.8,6.6],[b*1.8,9.4]],'#1fdcea',1.2)
  poly([[0,-7.2],[-2.5,-8.8],[-3.4,-6],[-10,w],[-3.6,2.6],[0,4.8],[3.6,2.6],[10,w],[3.4,-6],[2.5,-8.8]],'#0b7f96')
  poly([[0,-5.6],[-7.4,w],[-3,1.4],[0,-.8],[3,1.4],[7.4,w]],'#1fdcea');line([[-5.4,w-.2],[0,-3.6],[5.4,w-.2]],'#f0ffff',1.1)
  return[[-2.5,-6,'#f4ffff'],[2.5,-6,'#f4ffff']]})
 add('eel',4,47,24,32,(b,t)=>{
  const pts=[];for(let i=0;i<9;i++){const u=i/8;pts.push([sin(t+u*5.2)*(1.4+u*2),-7.4+u*15.8])}
  const [x,y]=pts[0];both(j=>poly([[x+j*1.2,y+1],[x+j*4.6,y+3.4],[x+j*1.4,y+4.4]],'#d9ffe6'))
  line(pts,'#0f7a4a',3.2);line(pts.slice(1),'#5dff8f',1.4);el(x,y,2.5,2.9,'#18a864')
  return[[x-1.4,y-.8,'#071932'],[x+1.4,y-.8,'#071932'],[...pts[3],'#d9ffe6'],[...pts[5],'#d9ffe6']]})
 add('shark',4,39.95,20,32,b=>{
  const x=b*2;poly([[-1.2,4],[-3.6+x,9],[x,6.2],[3.6+x,9],[1.2,4]],'#c3d2e2')
  both(j=>poly([[j*2,-1.6],[j*7.2,3.4],[j*2,3]],'#8199b5'))
  el(0,-1.4,3.3,7,'#c3d2e2');el(0,-5.6,2.4,2.8,'#ffffff');poly([[0,-2.4],[1.3,3.4],[-1.3,3.4]],'#4a5f7d')
  return[[-1.5,-2.4,'#071932'],[1.5,-2.4,'#071932']]})
 add('puffer',4,42.3,20,16,b=>{
  const r=5.2+b*.5;for(let i=0;i<10;i++){const a=(i+.5)*TAU/10,o=r+2.6+b*.5;poly([[cos(a-.24)*r,sin(a-.24)*r],[cos(a)*o,sin(a)*o],[cos(a+.24)*r,sin(a+.24)*r]],'#eafff2')}
  el(0,0,r,r,'#2fd98f');el(0,-1.8,r*.72,r*.54,'#a8ffc9');both(j=>el(j*2.2,-2.6,1.4,1.4,'#ffffff'))
  return[[-2.2,-3.2,ink],[2.2,-3.2,ink],[-2.8,1.6,'#0a7a5c'],[2.8,1.6,'#0a7a5c'],[0,3,'#0a7a5c']]})
 add('anchor',1,35,20,32,()=>{
  c.strokeStyle=use('#f0c66a');c.lineWidth=1.4;c.beginPath();c.arc(0,-6.2,1.8,0,TAU);c.stroke()
  line([[0,-4.2],[0,6]],'#f0c66a',1.8);line([[-3,-1.8],[3,-1.8]],'#b9812f',1.6)
  line([[-6,1.6],[-4.8,4.6],[-2.4,6.4],[0,7],[2.4,6.4],[4.8,4.6],[6,1.6]],'#e0ab4a',1.8);both(j=>poly([[j*7.6,2.6],[j*6,-.8],[j*3.6,2.2]],'#f0c66a'))})
 add('fish',4,23.5,16,32,b=>{
  const x=b*1.5;poly([[-.8,2],[-2.8+x,5.8],[x,3.8],[2.8+x,5.8],[.8,2]],'#e38bff')
  both(j=>poly([[j*1.4,-.8],[j*4.4,2],[j*1.4,2]],'#a13fe0'))
  el(0,-1,2.5,4.3,'#e38bff');el(0,-3.6,1.8,1.7,'#ffe0ff')
  return[[-1.5,-1.4,'#ffffff'],[1.5,-1.4,'#ffffff']]})
 add('fin',1,27,16,32,()=>{poly([[-1.6,2.4],[-1,-3],[1.6,.4],[1.4,2.4]],'#e38bff');return[[-4,2,'#a9f8fa'],[-3,3,'#a9f8fa'],[3,3,'#a9f8fa'],[4,2,'#a9f8fa']]})
 add('harpoon',1,31,20,32,()=>{line([[-8,0],[4.5,0]],'#a8733a',2);line([[-8,-.5],[4.5,-.5]],'#e0b06a',.9);line([[1,0],[2.6,0]],'#ee4335',2.8);poly([[8.8,0],[1.8,-4.3],[4,0],[1.8,4.3]],'#fff1c4');poly([[8.8,0],[4,0],[1.8,4.3]],'#d9a860');line([[-8,-1.4],[-8,1.4]],'#fff1c4',1.4)})
 add('barrel',1,31,16,1,()=>{
  poly([[-4.2,-6],[4.2,-6],[5.4,0],[4.2,6],[-4.2,6],[-5.4,0]],'#b37842');for(const x of [-2,2])line([[x*.8,-5],[x*1.2,0],[x*.8,5]],'#8a5231',1)
  c.fillStyle=use('#6b4420');c.fillRect(-5,-3,10,1);c.fillRect(-5,3,10,1);el(0,-5.4,4,1.4,'#e0ad68');return[[0,-7,'#ffe28a']]})
 // Ships: a pointed hull with a lit deck, sails that sway with b, and guns showing at the sides.
 const ship=(b,o)=>{
  const {L,W,sails,guns,hull,deck,trim,sail,shade,mark,flag,skull,gun}=o
  for(let i=0;i<guns;i++)both(j=>box(j>0?W-1:-W-2,-L*.28+i*L*.36,3,2,gun))
  const shell=(k,g)=>[[0,-L+g],[W*.62-g*.6,-L*.64+g*.5],[W-g,-L*.18],[W*.96-g,L*.55],[W*.68-g*.5,L-g],[-W*.68+g*.5,L-g],[-W*.96+g,L*.55],[-W+g,-L*.18],[-W*.62+g*.6,-L*.64+g*.5]]
  poly(shell(1,0),hull);poly(shell(1,1.2),trim);poly(shell(1,2.3),deck);box(-W*.45,L-3.4,W*.9,1.2,hull)
  const H=L*1.34/sails,dots=[]
  for(let i=0;i<sails;i++){
   const y=-L*.5+i*H,h=H*.8,w=(W+.6)*(sails>1&&!i?.88:1),q=b*.9
   const cloth=g=>[[-w-g,y-g],[w+g,y-g],[w+q+g,y+h*.72+g*.6],[q*.5,y+h+g],[-w+q-g,y+h*.72+g*.6]]
   poly(cloth(1),ink);poly(cloth(0),sail);poly([[-w,y],[-w+w*.34,y],[-w*.66+q,y+h*.84],[-w+q,y+h*.72]],shade);line([[-w-.4,y],[w+.4,y]],trim,1.2)
   const cy=y+h*.52
   if(skull){const e=Math.max(2.9,Math.min(4.2,w*.3));el(0,cy-.6,e,e*.86,mark);box(-1.5,cy,3,e*.95,mark);dots.push([-1.5,cy-.6,ink],[1.5,cy-.6,ink]);if(e>4)dots.push([-1.5,cy-1.6,ink],[1.5,cy-1.6,ink])}
   else{const e=Math.min(4,w*.36);poly([[0,cy-e],[e*.8,cy],[0,cy+e],[-e*.8,cy]],mark);dots.push([.2,cy,'#ffd06a'])}
  }
  poly([[0,-L-.4],[W*.62,-L*.92+b],[0,-L*.76]],flag);return dots}
 const crewShip={hull:'#61302a',deck:'#a5662f',trim:'#ffc366',sail:'#fff1cb',shade:'#f2bd7c',mark:'#ce3827',flag:'#ffba39',gun:'#c99a45'}
 const raider={...crewShip,hull:'#0f1a3a',deck:'#24406e',trim:'#bff2ff',sail:'#3d6bff',shade:'#2745c4',mark:'#ffffff',flag:'#5cf6ff',gun:'#92a1ae',skull:true}
 // Starting rafts, one for each captain, named by the captain's own weapon. They hold still so the sheet has room; the captain on top moves.
 const plank=(x,y,w,h,col,dark)=>{box(x,y,w,h,col);box(x+w-.95,y,.95,h,dark)}
 const rafts={
  flintlock:()=>{ // driftwood logs lashed with rope
   box(-8,-8.4,16,17,'#61302a');for(let i=0;i<5;i++)plank(-8.4+i*3.4,-9.6+(i*3%5)*.5,2.9,18.4-(i*2%3)*.6,i%2?'#f5ae52':'#e0913f','#a75a2b')
   for(const y of [-6.6,5.4])box(-9.4,y,18.8,1.6,'#ffe49a')},
  harpoon:()=>{ // salvaged deck boards held up by brass barrels
   both(j=>{for(const y of [-5,5]){el(j*8,y,2.8,3.8,'#ffc93d');box(j*8-2.6,y-2.2,5.2,1,'#8a4f1c');box(j*8-2.6,y+1.4,5.2,1,'#8a4f1c')}})
   box(-6.6,-9.8,13.2,19.6,ink);for(let i=0;i<5;i++){box(-5.8,-9.8+i*4,11.6,3.8,i%2?'#8f4a2c':'#a85f38');box(-5.8,-7+i*4,11.6,.95,'#61302a')}},
  broadside:()=>{ // a coffin lid trimmed with bone
   const lid=g=>[[-4+g*.6,-12+g],[4-g*.6,-12+g],[8.6-g,-5],[5.4-g*.8,11.6-g],[-5.4+g*.8,11.6-g],[-8.6+g,-5]]
   poly(lid(0),'#f7e8c4');poly(lid(1.3),'#7a2430');poly(lid(2.7),'#a03a3c');box(-.6,2,1.2,8,'#ffc366')
   el(0,-9,2.4,2,'#fff6e0');box(-1.2,-8,2.4,1.8,'#fff6e0');return[[-1,-9,ink],[1,-9,ink]]},
  anchors:()=>{ // a giant scallop shell
   box(-4.4,7.4,8.8,3.4,'#d9694a')
   for(let i=-3;i<=3;i++){const a=i*.36;el(sin(a)*8.6,5-cos(a)*13.4,2.5,2.5,i%2?'#ffb08a':'#ffe3c2')}
   for(let i=-3;i<=3;i++){const a=i*.36,b=a-.18,d=a+.18;poly([[0,9],[sin(b)*9.6,5-cos(b)*14],[sin(d)*9.6,5-cos(d)*14]],i%2?'#ffb08a':'#ffe3c2')}
   for(let i=-3;i<3;i++){const a=(i+.5)*.36;line([[0,8],[sin(a)*8.4,5-cos(a)*12]],'#d9694a',.9)}},
  lightning:()=>{ // dark timber bound in copper, with a lightning rod at the bow
   for(let i=0;i<4;i++)plank(-8+i*4,-8.6+Math.abs(i-1.5)*1.2,3.8,18-Math.abs(i-1.5)*2,i%2?'#7a4a30':'#64392a','#40221a')
   for(const y of [-5.4,6])box(-9,y,18,1.8,'#e8843a');both(j=>{el(j*8,-4.6,1.8,1.8,'#ffc24d');el(j*8,6.8,1.8,1.8,'#ffc24d')})
   line([[0,-6],[0,-10.4]],'#e8843a',1.4);el(0,-11,1.8,1.8,'#ffd84d');return[[0,-11.4,'#fffbe0']]}
 }
 for(const id in rafts)add('raft_'+id,1,46,28,32,rafts[id])
 // The captains at the helm: hand-placed pixels, always upright, facing right (R) or left (L), with two frames of breathing.
 const caps={
  key:{r:'#d8322a',R:'#8f1f27',o:'#ff7a4d',s:'#ffbc78',S:'#d98650',i:ink,h:'#6b3a20',w:'#fff1cb',b:'#a5662f',n:'#6d3a26',Y:'#ffc93d',y:'#c98a2c',k:'#40221a',W:'#ffffff',t:'#d9b47c',O:'#ff8420',g:'#d9e4e2',m:'#f2e2bd',C:'#ff6a3a',c:'#ffb08a',H:'#7d7524',P:'#96395f',p:'#d0718f',N:'#5e2036',L:'#ffd84d'},
  flintlock:['...rrrrr....','..rorrrrr...','.Rrrrrrrrr..','R.RRRRRRRR..','.Rhhsisis...','R.hhsisis...','..hhSsssS...','...hhhhhh...','..wwwswww...','.swwwswwws..','...bYbbb....','...nn.nn....'],
  harpoon:['....yYYy....','..yYWYYYYy..','.yYWYkkkkYy.','.yYYksssskY.','.kYYksisikY.','.kYYkmmmmkY.','.yYYkmkkmkY.','..yYYkkkkYy.','.ttyyyyyytt.','.tttYYYYttt.','..ttnnnntt..','..nnn..nnn..'],
  broadside:['..YiiiiY....','.YiiiiiiiY..','...gWgggg...','..gWggggggg.','.gOgOOOOggg.','.gOOOOOiOgg.','.gOgOOOOggg.','..ggggggggg.','.YYRmmmmRYY.','.RRRimimRRR.','..RRmmmmRR..','...mm..mm...'],
  anchors:['C.C...rrrr...C.C','CcC..rorrrr..CcC','CCC.RrrrrrrR.CCC','.CC.HRRRRRRH.CC.','.CC.HsisisHH.CC.','..CCHsisisHHCC..','...CHSsssSHHC...','..HHHwwwwwHH....','...H.RRRRR.H....','.....wwwww......','....nnnnnnn.....','....nn...nn.....'],
  lightning:['..P...ppp....','P.PPPP...p...','PPPpPPPP..LLL','.PPPPPPPP.LWL','PPPPggggg.LLL','.PPggigig....','PPPggigig....','.PPgggggg....','P..NYggYNN...','..NNNYYNNNN..','..gNNNNNNg...','...NN..NN....']
 }
 const figure=(rows,flip)=>{
  const n=18,img=ctx.createImageData(n,n),w=rows[0].length,x0=Math.floor((n-w)/2),y0=n-2-rows.length,at=(x,y)=>caps.key[rows[y-y0]?.[x-x0]],put=(x,y,h)=>img.data.set([...rgb(h),255],(y*n+(flip?n-1-x:x))*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const h=at(x,y);if(h)put(x,y,h);else if(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1))put(x,y,ink)}
  return img}
 for(const id in rafts)for(const side of ['R','L'])for(const f of [0,1]){
  // Breathing in: one row of the body goes and everything above it drops a pixel.
  const rows=f?['.'.repeat(caps[id][0].length),...caps[id].filter((_,i)=>i!==9)]:caps[id],t={n:18,raw:()=>figure(rows,side==='L')}
  queue.push(t);mini['cap_'+id+side+f]={size:36,n:18,turns:1,tiles:[t]}}
 // Where the captain stands, in world units from the boat's middle: mid-raft, or at the stern behind the sails. Whole art pixels, so the two never drift apart.
 mini.helm=(stage,heading)=>{const a=Math.round(heading/TAU*32)/32*TAU,d=[0,9,12,15][stage];return[Math.round(-cos(a)*d)*2,Math.round(-sin(a)*d)*2-4]}
 add('ship1_',4,61,32,32,b=>ship(b,{...crewShip,L:13,W:6.8,sails:1,guns:1}),4)
 add('ship2_',4,76,40,32,b=>ship(b,{...crewShip,L:16.6,W:8.6,sails:2,guns:2}),4)
 add('ship3_',4,91,48,32,b=>ship(b,{...crewShip,L:20.4,W:10.8,sails:3,guns:3}),4)
 add('skiff_',4,54.6,32,32,b=>ship(b,{...raider,L:12.4,W:7,sails:1,guns:2}),4)
 add('ghost_',4,59.8,34,32,b=>ship(b,{...raider,L:13.8,W:7.8,sails:2,guns:2,hull:'#3f7f8c',deck:'#6fb9bd',trim:'#ffffff',sail:'#c4fff4',shade:'#7fd9d0',mark:'#14606b',flag:'#ffffff'}),4)
 add('flagship_',4,124.8,64,32,b=>ship(b,{...raider,L:28,W:16,sails:3,guns:3,hull:'#1c0b33',deck:'#4b1a75',trim:'#ff9dff',sail:'#8a1fb8',shade:'#5a1282',mark:'#e9fbff',flag:'#e9fbff'}),4)
 add('crab',4,56.4,36,32,(b,t)=>{
  both(j=>{for(let i=0;i<3;i++){const y=-.5+i*3.3;line([[j*6,y],[j*(10.6+.6*sin(t+i)),y+.6],[j*12,y+3.2+sin(t+i)]],'#5a2cc4',1.5)}line([[j*5,-3],[j*8.6,-6]],'#4a1fa0',2.4)})
  el(0,1.4,8.8,7.4,ink);el(0,1.4,8,6.6,'#4a1fa0');el(0,-.4,6.8,4.6,'#7a3df0');el(-2.2,-1.4,2.6,1.2,'#c7a6ff')
  both(j=>{const x=j*8.6,y=-8+b*j*1.4;el(x,y,5,4.8,ink);el(x,y,4.1,3.9,'#7a3df0');el(x-j*.6,y+1,2.4,1.6,'#c7a6ff');poly([[x-1.7,y-5],[x+1.7,y-5],[x,y-.4]],ink);el(j*2.6,-4.4,1.7,2,'#eafaff');line([[j*4.2,4.2],[j*1.6,5.6]],'#c7a6ff',1)})
  return[[-2.5,-4.6,ink],[2.5,-4.6,ink]]})
 add('hermit',4,98.7,60,32,(b,t)=>{
  both(j=>{for(let i=0;i<3;i++){const y=-9+i*4.6;line([[j*8,y],[j*(18+1.2*sin(t+i)),y-1],[j*21.5,y+3.6+1.8*sin(t+i)]],'#35c9bd',2.3)}line([[j*7,-10],[j*12,-13]],'#1f8f8a',4)})
  el(0,-7,11.4,8,ink);el(0,-7,10.4,7,'#1f8f8a');el(0,-9,8,3.8,'#35c9bd')
  both(j=>{const x=j*13.6,y=-16.4+b*j*2;el(x,y,8,7.4,ink);el(x,y,6.9,6.3,'#35c9bd');el(x-j,y+1.8,4,2.4,'#b5fff0');poly([[x-2.6,y-8],[x+2.6,y-8],[x,y-.6]],ink);line([[x-4.6,y-2.6],[x-2.8,y-4.4]],'#a9d4ff',1.2);line([[x+4.6,y-2.6],[x+2.8,y-4.4]],'#a9d4ff',1.2)
   el(j*4.4,-12.6,2.9,3.3,ink);el(j*4.4,-12.8,2,2.4,'#ffffff');box(j*4.4-.6,-14,1.2,2.4,ink)})
  const sh=g=>[[-17-g,-2.4],[-11.6-g*.6,-8-g],[11.6+g*.6,-8-g],[17+g,-2.4],[13+g,15],[0,22+g],[-13-g,15]]
  poly(sh(1),ink);poly(sh(0),'#2a2f86');for(const x of [-10.5,-5.5,5.5,10.5])line([[x,-6.6],[x*.86,15.4-Math.abs(x)*.12]],'#1a1d5c',1)
  poly([[-17,-2.4],[17,-2.4],[16.2,.6],[-16.2,.6]],'#a9d4ff');line([[-14,8.4],[14,8.4]],'#5a74d8',2);line([[0,-7],[0,20.4]],'#a9d4ff',2.2)
  el(0,-.8,4.4,4,ink);el(0,-.8,3.3,2.9,'#ffffff');box(-.6,-1.8,1.2,2.4,ink)
  box(10,3,10.4,4,ink);box(10,4,9.4,2,'#5a74d8');poly([[15,1.4],[21.4,-2+b*1.4],[19.4,3]],'#d9ffff')})
 const arm=(pts,w0,w1)=>{for(const [g,col] of [[2,ink],[0,'#a02fd0']])for(let i=1;i<pts.length;i++)line([pts[i-1],pts[i]],col,w0+(w1-w0)*i/(pts.length-1)+g)}
 const krakenArt=(b,t)=>{
  const dots=[];for(let j=0;j<8;j++){const pts=[];for(let i=0;i<10;i++){const a=j*TAU/8+i*.1+.29*sin(t+i*.5+j),d=9.2+i*2.75;pts.push([cos(a)*d,sin(a)*d])}arm(pts,7,3.4);for(const p of pts.slice(4))dots.push([...p,'#b8fff2'])}
  el(0,-2.4,18.6,21.4,ink);el(0,-2.4,17.4,20.2,'#6a1a9e');el(0,-8.4,14.6,13.4,'#c257f0');el(-3.6,-15.4,6,3,'#f3b8ff');el(7,-13.4,1.6,1.2,'#f3b8ff')
  both(j=>{el(j*7.6,1.4,6,6,ink);el(j*7.6,1.4,4.6,4+b*.7,'#9dffee');box(j*7.6-1,-1.4,2,5.6,ink);line([[j*13,-6.4],[j*3.4,-2.6]],ink,2.2)})
  line([[-3,11.4],[0,10],[3,11.4]],ink,1.4);return dots.filter(p=>Math.hypot(p[0],p[1]+2.4)>22)}
 add('kraken',8,148,80,1,krakenArt)
 add('kraken_ko',2,148,80,16,(b,t,f)=>{
  const s=f?1:-1,dots=[];for(let j=0;j<8;j++){const pts=[];for(let i=0;i<10;i++){const a=j*TAU/8+sin(i*.9+j+f*2.2)*.34*s,d=9.2+i*2.75;pts.push([cos(a)*d,sin(a)*d])}arm(pts,7,3.4);for(const p of pts.slice(4))dots.push([...p,'#b8fff2'])}
  el(0,-3.4,19.6,22,ink);el(0,-3.4,18.4,20.8,'#7a22b0');el(0,-9.4,15.4,13.6,'#cc6bf5');el(-3.6,-16.4,6,3,'#f3b8ff')
  poly([[-5.4,10],[5.4,10],[7+s*2,23],[s*3,27],[-7+s,22.6]],ink);poly([[-4.2,11],[4.2,11],[5.8+s*2,22.4],[s*3,25.6],[-5.8+s,22]],'#5cf6ff');line([[0,12],[s*2,22]],'#1fa0c0',1.4)
  both(j=>{const x=j*8;el(x,0,6.8,6.8,ink);el(x,0,5.6,5.6,'#9dffee');line([[x-2.8,-2.8],[x+2.8,2.8]],ink,1.8);line([[x+2.8,-2.8],[x-2.8,2.8]],ink,1.8)})
  return dots.filter(p=>Math.hypot(p[0],p[1]+2.4)>23&&!(p[1]>8&&Math.abs(p[0])<10))},2)
 add('wreck',1,80,44,1,()=>{
  for(const [q,m] of [[[[-16,3],[-8,-2],[-1,0],[-4,8],[-12,9]],[[-13,4],[-5,2]]],[[[4,-1],[13,1],[17,8],[9,11],[2,7]],[[6,3],[13,6]]]]){poly(q,'#7a4030');line(m,'#ffc366',1.4)}
  line([[-1,8],[6,-14]],ink,3.6);line([[-1,8],[6,-14]],'#a75a2b',1.8);poly([[6,-14],[15.6,-10],[11.4,-6.6],[14,-3],[4,-5]],'#fff1cb');poly([[5,-9],[12,-7],[11.4,-6.6],[14,-3],[4,-5]],'#f2bd7c');box(-10,12,8,2,'#a75a2b');box(6,14,7,1.8,'#a75a2b')})
 add('crate',1,30,18,1,()=>{box(-7,-7,14,14,'#8a6238');box(-6,-6,12,12,'#d2a86a');box(-6,-6,12,1,'#ecca8c');box(-1.5,-5,3,10,'#ffffff');box(-5,-1.5,10,3,'#ffffff');box(-1,-4,2,8,'#ee4335');box(-4,-1,8,2,'#ee4335')})
 // Finn & Bones' find: a spiral conch with a brass mouthpiece.
 const conch=(z=1)=>{const P=(pts,c)=>poly(pts.map(([x,y])=>[x*z,y*z]),c),S=(pts,c,w=1.3)=>line(pts.map(([x,y])=>[x*z,y*z]),c,w*z)
  P([[-9,-3],[-6,-5],[4,-5],[8,-3],[8,1],[5,7],[1,13],[-2,13],[-4,8],[-8,2]],'#f0b56a');P([[-9,-3],[-6,-5],[-2,-5],[-4,1],[-2,9],[-4,8],[-8,2]],'#fff1cb')
  P([[-7,-5],[-5,-8],[4,-8],[6,-5]],'#e09a4e');P([[-7,-5],[-5,-8],[-1,-8],[-2,-5]],'#ffe3a8');P([[-4.5,-8],[-3,-11],[2,-11],[3.5,-8]],'#f0b56a');P([[-4.5,-8],[-3,-11],[-1,-11],[-1,-8]],'#fff1cb');P([[-2.4,-11],[-.5,-15],[1.4,-11]],'#ffe3a8')
  S([[-7,-5],[6,-5]],'#9a5a2c');S([[-5,-8],[4,-8]],'#9a5a2c');S([[-3,-11],[2,-11]],'#9a5a2c');for(const x of [-8,8])P([[x-1.6,-3],[x,-6.4],[x+1.6,-3]],'#fff1cb')
  P([[2,-3],[8,-4],[12,-1],[11,4],[6,9],[1,13],[0,8],[1,2]],'#ff9db4');P([[4,-1],[8,-1.6],[9,1],[6,5],[2,10],[2,4]],'#a82f54');P([[4,-1],[6,-1.4],[4,3],[2,8],[2,4]],'#6b1c3c')}
 // His second: a drowned ship's brass foghorn on its wooden stand.
 const foghorn=(z=1)=>{const P=(pts,c)=>poly(pts.map(([x,y])=>[x*z,y*z]),c),B=(x,y,w,h,c)=>box(x*z,y*z,w*z,h*z,c)
  B(-9,5,13,5,'#8a4f28');B(-9,5,13,1.6,'#c9783a');B(-4,1,3,5,'#8a6425')
  P([[-11,-4],[0,-4],[9,-11],[12,-11],[12,8],[9,8],[0,2],[-11,2]],'#d99a2b');P([[-11,-4],[0,-4],[9,-11],[10,-8],[1,-2],[-11,-2]],'#ffe28a');P([[9,-11],[12,-11],[12,8],[9,8]],'#fff1cb');P([[10,-8],[12,-8],[12,5],[10,5]],'#7a2f1f')
  B(-6,-5,2.6,8,'#d8382f');B(-13,-3,3,4,'#fff1cb')}
 add('foghorn',1,46,28,1,()=>{foghorn();return[[-1,-9,'#ffe28a'],[5,-11,'#ffe28a']]})
 add('conch',1,54,32,1,()=>{conch();return[[11,-4,'#fff6d8'],[-6,-2,'#ffffff']]})
 // Islands: foam and shallows, then sand, then trees, each its own layer so neighbouring islands merge.
 const isle=[72,78,86,92,100,108]
 for(let v=0;v<3;v++){
  const edge=(a,n)=>(53+sin(a*3+v)*4+cos(a*7+v)*3+sin(13*a)*1.4)*n/128
  family('shore'+v,[...isle,116],1,n=>plot(n,(x,y,d,a)=>{const e=edge(a,n)-d;return e<0?null:[e<1.4?'#83ebe6':e<2.8?'#f2fff5':'#4ac9bf']}))
  family('beach'+v,isle,1,n=>plot(n,(x,y,d,a,i,j)=>{const e=edge(a,n)-d,q=rnd(i,j);return e<4.2?null:[e<5.3?'#cc8b57':e<8.4?'#ffe694':q>.97?'#fff3b8':q<.03?'#d99a50':'#fbc064']}))
  family('canopy'+v,isle,1,n=>({art:()=>{
   const pts=o=>Array.from({length:64},(_,i)=>{const a=i/64*TAU,q=edge(a,n)-n*.15-o+sin(a*11+v)*.9;return[cos(a)*q,sin(a)*q]})
   poly(pts(0),'#3b7436');c.save();c.translate(-.6,-1.4);poly(pts(1.6),'#57913d');c.restore()
   const spots=[];for(let i=0;i<9;i++){const a=i*2.4+v,q=Math.sqrt((i+.4)/9)*(n*.31-6);spots.push([cos(a)*q,sin(a)*q,i])}
   for(const [x,y,i] of spots.sort((p,q)=>p[1]-q[1])){
    if(v===2||i%5===1){
     const z=4.4+rnd(i,v)*2;el(x+1,y+z*.6,z*1.25,z*.6,'#2c5a30');poly([[x-z-1,y+z*.6],[x-z*.8,y-z*.6],[x+z*.3,y-z-1],[x+z+1,y-z*.2],[x+z*.8,y+z*.8]],ink)
     poly([[x-z,y+z*.4],[x-z*.7,y-z*.5],[x+z*.3,y-z],[x+z,y-z*.2],[x+z*.7,y+z*.6]],'#5a6e88');poly([[x-z*.7,y-z*.5],[x+z*.3,y-z],[x+z*.6,y-z*.2],[x-z*.4,y+z*.1]],'#a3b3bd');continue}
    el(x+2,y+4.4,6,3,'#2c5a30');line([[x+1.6,y+4.4],[x,y-2]],'#773821',1.8)
    for(const [q,h,w] of [[8.4,'#095845',3.4],[7.4,'#4fb045',1.7]])for(let k=0;k<7;k++){const a=k*TAU/7+i;line([[x,y-3],[x+cos(a)*q*.6,y-4+sin(a)*q*.5],[x+cos(a)*q,y-2.4+sin(a)*q*.8]],h,w)}
    for(let k=0;k<3;k++){const a=k*TAU/7+i+3.6;line([[x,y-3.4],[x+cos(a)*4.4,y-4.4+sin(a)*3.4]],'#b4dc48',1.1)}
    el(x,y-3,1.1,1.1,'#ffe36c')}}}))
 }
 family('lagoon',[128,160,192],1,n=>plot(n,(x,y,d,a,i,j)=>{const q=Math.floor((1-d/(n/2-1)+sin(a*5)*.015)*8+dither(i,j))/8;return q>0?['#27ffda',Math.min(1,q)]:null}))
 // Water
 for(let k=0;k<8;k++)family('ripple'+k,[16,24,32,40,48],1,n=>raw(n,put=>{const t=k*TAU/8,gap=Math.max(2,Math.round(n*.09));for(let j=0;j<3;j++)for(let i=Math.floor(n*(.08+j*.1));i<n*(.9-j*.12);i++){const u=i/n*9,q=sin(u+t+j*2)+.5*cos(u*2.1+t);if(q>-.45)put(i,n/2+(j-1)*gap+Math.round(q*.8),q>.75?'#edfffd':'#84edf3')}}))
 family('froth',[6,8],1,n=>raw(n,put=>{put(1,n/2-1,'#9ee6f2',.75,n-2,2);put(2,n/2-2,'#e2ffff',.9,n/2-1,1);put(n-3,n/2+1,'#bcf9ff',.7,2,1)}))
 for(let k=0;k<4;k++){
  family('spray'+k,[18,28,44,66,96,140],1,n=>raw(n,put=>{const f=k/4+.08,z=Math.max(1,Math.round(n/17*(1-f*.75)));for(let i=0;i<34;i++){const a=i*2.4,q=(.2+.74*rnd(i,n))*Math.sqrt(f+.1)*n*.5,e=Math.max(1,z-(i%3===0?1:0));put(n/2+cos(a)*q-e/2,n/2+sin(a)*q-e/2,i%3?'#ffffff':'#d0d0d8',1,e)}}))
  family('foam'+k,[20,30,56],16,(n,ang)=>raw(n,put=>{const z=n>40?2:1;for(const j of [-1,1])for(let i=0;i<34;i++){const y=(i*47+(k&1)*50)%100,x=j*(9+y*.45+sin(i*12)*5)*n/128,v=(y-50)*n/128;put(x*cos(ang)-v*sin(ang)+n/2,x*sin(ang)+v*cos(ang)+n/2,'#cfffff',y<55?.75:.4,z)}}))
 }
 for(const q of ['spray','foam']){const f=[0,1,2,3].map(k=>mini[q+k]);for(let k=0;k<8;k++)mini[q+k]=f[q==='foam'?(k>>1)&1:k>>1]}
 const surge=(n,ang)=>plot(n,(x,y,d,a,i,j)=>{const q=n/2-1.5-d,w=sin((a+ang)*16);if(q<0)return w>.9&&q>-1?['#ffffff',.7]:null;return q<(n>90?2:1.2)+w*.5?['#ffffff']:q<3.4?['#d6d6dc',.65]:q>4.4&&q<5.6&&w>.1?['#f8f8fa',.8]:q<n*.085+3&&dither(i,j)>q/(n*.085+3)?['#b8b8c0',.4]:null})
 family('surge',[24,36,48,60,70],4,surge,16);mini.surge={sym:16,fam:[...mini.surge.fam,...(family('ring',[86,106,130,160,200,245],1,surge),mini.ring.fam)]};delete mini.ring
 family('whirlpool',[36,56,84,120],4,(n,ang)=>plot(n,(x,y,d,a,i,j)=>{
  const R=n/2-1,u=(d/R-.16)/.8;if(d<R*.22)return['#020814'];if(d>R)return null
  let p=((a-u*3.7-ang)*4/TAU)%1;p=(p+1)%1;const q=(p<.5?p:p-1)*TAU/4*d*.75
  return u<1&&Math.abs(q)<.7?['#f5f5f8']:u<1&&q>0&&q<2?['#c4c4cc',.8]:u<1&&q<0&&q>-2.4?['#74747e',.85]:dither(i,j)<(1-d/R)*1.5?['#031024',.75]:null}),4)
 family('bubble',[6,8,12,16,20],1,n=>plot(n,(x,y,d)=>{const q=n/2-d;return q<0?null:q<1.1?['#d6d6dc']:x<0&&y<0&&d>n*.16&&d<n*.36?['#ffffff']:['#d6d6dc',.25]}))
 family('inkblot',[44,88,128,166],1,n=>plot(n,(x,y,d,a)=>{const e=n/2*(.66+.2*Math.abs(sin(a*4.5+1))+.12*Math.abs(sin(a*7)))-d;return e<0?(rnd(Math.floor((x+n)/3),Math.floor((y+n)/3))>.95&&d<n/2?['#4a1163',.8]:null):[e<n*.05?'#4a1163':e<n*.14?'#32094a':'#1e062c',.9]}))
 // Fire, sparks and smoke
 family('fuse',[12,18,26,36,48,62,78,96,118],1,n=>plot(n,(x,y,d,a,i,j)=>{const R=(n/2-.5)*(.8+.13*Math.abs(sin(a*3.5+n))+.07*Math.abs(sin(a*6.5+n))),q=Math.hypot(x+n*.03,y+n*.05)/R+(dither(i,j)-.5)*.07;return d>R?(d<n/2&&rnd(i,j)>.93?['#ff8a2a']:null):[q<.36?'#fffbd8':q<.6?'#ffd95a':q<.82?'#ff9f24':d>R-1.3?'#c4302a':'#ff5c28']}))
 family('fusecold',[26,48,78,96],1,n=>plot(n,(x,y,d,a,i,j)=>{const R=(n/2-.5)*(.8+.13*Math.abs(sin(a*3.5+n))+.07*Math.abs(sin(a*6.5+n))),q=Math.hypot(x+n*.03,y+n*.05)/R+(dither(i,j)-.5)*.07;return d>R?(d<n/2&&rnd(i,j)>.93?['#8f5cff']:null):[q<.36?'#f0faff':q<.6?'#b8d4ff':q<.82?'#7f8cff':d>R-1.3?'#3a1a9e':'#6a3df0']}))
 family('shine',[6,8,10,14,18,24,32,44,60,84,112,146],1,n=>plot(n,(x,y,d)=>{const R=n/2,m=Math.max(Math.abs(x),Math.abs(y)),l=Math.min(Math.abs(x),Math.abs(y));return m<R&&l<=Math.max(.5,(1-m/R)**2*R*.42)?['#ffffff',n<8&&m>1?.45:1]:d<R*.42?['#c8ffff',.4]:d<R*.62?['#99ffff',.2]:null}))
 family('smoke',[10,16,24,32,44],1,n=>plot(n,(x,y,d,a)=>{const R=n/2*(.76+.24*Math.abs(sin(a*3+n)));return d>R?null:[Math.hypot(x+n*.1,y+n*.13)<R*.4?'#6a7b90':Math.hypot(x+n*.05,y+n*.07)<R*.72?'#43546b':'#253347',.88]}))
 family('warning',[88],1,n=>plot(n,(x,y,d)=>{const q=n/2-1-d;if(q<0)return null;const X=Math.abs(x),bar=(g)=>(X<3+g&&y>-24-g&&y<7+g)||(X<3+g&&y>12-g&&y<18+g);return bar(0)?['#eafaff']:bar(1)?[ink]:q<2?['#8f5cff']:q>3&&q<4?['#d9f7ff']:['#5a2fd0',.32]}))
 family('trail',[20],32,()=>({flat:true,art:()=>{line([[-9,0],[2,0]],'#f0661c',1.2);poly([[-6,0],[3,-1.9],[3,1.9]],'#ffb136');el(5,0,4,2.2,'#ffdf72');el(6,0,2.6,1.5,'#fffbe0')}}))
 // Markers and loose pieces
 family('mark',[36,42,50,58],1,n=>plot(n,(x,y,d)=>{const q=n/2-1-d;return q<0?null:q<1.1?['#ffffff']:q>2&&q<3.4?['#ffffff',.35]:null}))
 family('dash',[[7.5,10],[10,14]],16,(n,a,z)=>({art:()=>{z>8?box(-4,-1.5,8,3,'#ffffff'):box(-3,-1,6,2,'#ffffff')}}),2)
 family('plank',[[12,16]],16,()=>({art:()=>{poly([[-5.6,-1.6],[4.6,-1.8],[5.8,-.4],[4.8,1.8],[-5,1.8],[-5.8,.2]],'#a75a2b');box(-4.6,-1.6,9,1.2,'#f5ae52')}}))
 family('confetti',[[2,8],[5,8],[7.5,10]],8,(n,a,z)=>({flat:true,art:()=>box(-z/2,-1.8,z,3.6,'#ffffff')}))
 family('tentacle',[[33,36]],16,()=>({art:()=>{const pts=[];for(let i=0;i<11;i++){const u=i/10;pts.push([-12+u*24,1+sin(u*4.6)*7*(1-u*.35)])}for(let i=1;i<11;i++)line([pts[i-1],pts[i]],'#a02fd0',5.4-i*.28);line(pts.slice(0,7).map(p=>[p[0],p[1]-1]),'#cc6bf5',1.4);return pts.filter((p,i)=>i%2).map(p=>[p[0],p[1]+1,'#b8fff2'])}}))
 family('gem',[[10,14]],16,()=>({art:()=>{poly([[-3.4,-4.6],[3.4,-4.6],[5.2,-1.6],[0,5],[-5.2,-1.6]],'#dceeff');poly([[-3,-4.6],[.6,-4.6],[-1.6,-1.6],[-5.2,-1.6]],'#ffffff');poly([[1.8,-1.6],[5.2,-1.6],[0,5]],'#8fb2cf')}}))
 family('chest',[[19,22]],32,()=>({art:()=>{
  poly([[-6.8,-2],[-5.6,-6.6],[5.6,-6.6],[6.8,-2]],'#6e3517');box(-5,-6.2,1.4,4,'#ffc83d');box(3.6,-6.2,1.4,4,'#ffc83d')
  el(0,-1.6,6,1.9,'#ffd66b');el(-1.2,-2.4,2.2,1.2,'#fff3b0');box(-7.4,-.6,14.8,1,ink);poly([[-7.4,0],[7.4,0],[6.4,7],[-6.4,7]],'#8a4621');box(-7,.2,14,1.4,'#b86835');box(-4.9,.2,1.5,6.8,'#ffc83d');box(3.4,.2,1.5,6.8,'#ffc83d');box(-1.5,.4,3,3.4,'#ffc83d')
  return[[-3.4,-1.6,'#ff3b5c'],[3.4,-1.6,'#ffb13d'],[.2,2.2,ink]]}}))
 family('crown',[[20,24]],16,()=>({art:()=>{poly([[-7.4,4.4],[-8.6,-4],[-4,-.2],[0,-6.6],[4,-.2],[8.6,-4],[7.4,4.4]],'#ffc83d');poly([[-7.2,2.8],[7.2,2.8],[7,5.6],[-7,5.6]],'#e89923');line([[-7,-1.6],[-6.4,2]],'#fff6b8',1);el(0,.8,1.2,1.5,'#ff3b4e');return[[-4,1.4,'#ffb13d'],[4,1.4,'#ffb13d'],[.2,-5,'#fff6b8']]}}))
 // Menu and weapon icons: one 20 by 20 grid for all of them, and a 40 by 40 Kraken for the title.
 const gold='#ffc83d',icon=(name,art)=>family(name,[[32,20]],1,()=>({art}))
 icon('iconConch',()=>conch(.64));icon('iconFoghorn',()=>foghorn(.74))
 icon('gun',()=>{
  poly([[-7,-4.4],[2.6,-2],[2.6,.6],[-1.6,1],[-3.6,8],[-8,7.2],[-6,1]],'#b96832');line([[-5.6,-1],[-6.8,6]],'#e0924f',1.2);line([[-7.6,7.4],[-3.8,8]],gold,1.6)
  box(-5,-5.4,13.4,3.6,'#c98f3a');box(-5,-5.4,13.4,1.3,'#ffe9b0');box(6.6,-6,1.8,4.8,gold);box(-5.6,-5.8,1.8,4.4,gold);line([[.4,1],[1,3.2],[-1.6,3.4]],gold,1)})
 icon('iconHarpoon',()=>{line([[-7.6,7.6],[3.4,-3.4]],'#a8733a',2.4);line([[-7.8,7],[2.8,-3.6]],'#e0b06a',1);line([[.4,-.4],[2.4,-2.4]],'#ee4335',3.4);poly([[8.6,-8.6],[6.8,.4],[3.6,-3.6],[-.4,-6.8]],'#fff1c4');poly([[8.6,-8.6],[6.8,.4],[3.6,-3.6]],'#d9a860')})
 icon('gunboat',()=>{
  poly([[-8.2,-3.6],[7.4,-6.6],[8.4,-1],[-7.4,3]],'#8a5a24');line([[-7,-2.8],[6.4,-5.4]],'#f0c66a',1.4);line([[7,-6.6],[8,-1]],gold,2);line([[-1.8,-4.6],[-.8,1]],gold,1.2);el(-8,-.2,1.3,1.3,gold)
  el(-1.6,4.2,5,4.8,ink);el(-1.6,4.2,4,3.8,'#cb7c37');el(-1.6,4.2,2.2,2,'#8a4621');el(-1.6,4.2,1.1,1.1,gold)})
 icon('iconBarrel',()=>{
  poly([[-5,-7],[5,-7],[7,.6],[5,8.4],[-5,8.4],[-7,.6]],'#a75a2b');poly([[-3.6,-7],[-.6,-7],[-.6,8.4],[-3.6,8.4],[-5,.6]],'#d98a3c');box(-6.2,-4.8,12.4,1.7,'#5e3118');box(-6.2,4.6,12.4,1.7,'#5e3118')
  el(0,.4,2.8,2.4,'#fff1dc');box(-1,1.6,2,1.8,'#fff1dc');line([[0,-7],[1,-8.6]],'#ffe49a',1.2);return[[-1.1,.4,ink],[1.1,.4,ink],[2.2,-8.6,'#ff7a2e']]})
 icon('iconAnchor',()=>{
  const m='#f0c66a',d='#b9812f';el(0,-6.8,2.5,2.3,m);line([[0,-4.6],[0,7]],m,2.6);line([[-4.6,-2.6],[4.6,-2.6]],m,2);line([[-7,2],[-5.4,5.6],[0,7.8],[5.4,5.6],[7,2]],d,2.4);both(j=>poly([[j*9,2.8],[j*7.2,-1.4],[j*4.4,2.8]],m));box(.4,-4,1,11,d)
  return[[-.5,-6.6,ink],[.5,-6.6,ink]]})
 icon('electric',()=>{poly([[1,-8.8],[7,-8.8],[2.8,-2.2],[7.2,-2.2],[-4.8,8.8],[-1.6,1],[-6.6,1]],'#ffd84f');poly([[1,-8.8],[3.4,-8.8],[-2.6,1],[-6.6,1]],'#fff8c8');poly([[7.2,-2.2],[-4.8,8.8],[-2.6,3.6],[3,-1]],'#f39a27')})
 icon('defense',()=>{const sh=k=>[[0,-8.8*k],[7.8*k,-6.2*k],[6.6*k,3*k],[0,8.8*k],[-6.6*k,3*k],[-7.8*k,-6.2*k]];poly(sh(1),gold);poly(sh(.76),'#e8603c');poly(sh(.76).slice(0,4),'#a8352a');el(0,-.6,2.2,2.2,gold);el(-.3,-.9,1.1,1.1,'#fff8c8')})
 icon('iconSail',()=>{poly([[-8.4,4],[8.6,4],[5.8,8.4],[-6,8.4]],'#a75a2b');box(-8,4,16.2,1.3,'#ffc366');box(-.8,-8,1.6,12,'#61302a');poly([[-1.6,-6.8],[-1.6,2.6],[-7.8,2.6]],'#fff1cb');poly([[1.6,-6.8],[8,2.6],[1.6,2.6]],'#fff1cb');poly([[1.6,-1],[5.5,-1],[8,2.6],[1.6,2.6]],'#f2a65c');poly([[.8,-8.8],[4.6,-7.8],[.8,-6.8]],'#ee4335')})
 icon('iconCoin',()=>{el(0,0,8.6,8.6,'#d98a1f');el(-.4,-.4,7.6,7.6,'#ffd66b');el(0,0,5.4,5.4,'#e8a831');el(-.3,-.3,4.4,4.4,'#ffe68f');box(-1,-2.8,2,5.6,'#a8611f');return[[-5,-4,'#ffffff'],[-4,-5,'#ffffff']]})
 family('iconKraken',[[20,40]],1,()=>({art:()=>{c.scale(.5,.5);krakenArt(0,TAU/4)}}))
 // Things left high and dry on the Drained Deep. [tile size, art]; up to 112, the size of the drawing canvas.
 const bone='#efe3c4',boneD='#b9a684',stone='#9aa89a',stoneD='#617064',wood='#7a4030',woodD='#4c2620'
 mini.props=[
  // A galleon broken in two, ribs showing.
  [112,()=>{poly([[-20,-50],[4,-44],[16,-20],[14,-2],[-4,-8],[-12,2],[-26,-4],[-28,-28]],wood);poly([[-19,-43],[1,-38],[10,-19],[9,-9],[-4,-14],[-12,-5],[-21,-9],[-22,-28]],woodD);for(let y=-36;y<-8;y+=7)line([[-20,y],[8,y+4]],'#a75a2b',1.6)
   poly([[-6,12],[8,6],[18,12],[30,8],[30,34],[18,48],[4,50],[-10,34]],wood);poly([[-1,17],[9,12],[18,17],[25,14],[24,33],[15,43],[6,44],[-4,32]],woodD);for(let y=18;y<44;y+=7)line([[-2,y],[24,y-3]],'#a75a2b',1.6)
   for(let i=0;i<4;i++)line([[-30+i*3,6+i*7],[-18+i*3,2+i*7]],boneD,2)
   line([[-8,-24],[40,-40]],'#a75a2b',3.4);line([[20,-48],[30,-26]],'#a75a2b',2);poly([[21,-46],[30,-27],[40,-33],[34,-36],[38,-46],[29,-44]],'#d8cfae');line([[8,24],[-36,36]],'#a75a2b',3);box(-42,40,9,7,'#c8922f');box(-42,42,9,1.4,woodD)
   return[[-38,43,'#fff3b0'],[-30,46,'#ffd66b'],[-33,49,'#ffd66b']]}],
  // The bones of something far bigger than the ships.
  [112,()=>{const spine=Array.from({length:15},(_,i)=>[sin(i*.32)*9-4,-22+i*5]);line(spine,boneD,4);for(let i=1;i<11;i++){const [x,y]=spine[i],w=24-Math.abs(i-4)*2.4;both(j=>line([[x,y],[x+j*w*.7,y-3],[x+j*w,y+4],[x+j*w*.82,y+10]],bone,2.4))}
   for(const [x,y] of spine)el(x,y,2.8,2.2,bone)
   poly([[-13,-24],[-11,-42],[-4,-53],[3,-42],[5,-24],[-4,-18]],bone);poly([[-4,-50],[-1,-40],[-4,-30],[-7,-40]],boneD);both(j=>el(-4+j*6,-29,2.8,3.4,ink))
   return[[-10,-29,'#7affd0']]}],
  // A drowned temple in ruins: a stepped floor, what is left of its colonnade, and a column come down across the front.
  [96,()=>{const pale='#c6d0bd',weed='#4f7a52';c.scale(.86,.86)
   poly([[-40,-4],[38,-4],[40,22],[28,22],[24,30],[-40,30]],'#76867a');poly([[-40,30],[24,30],[24,37],[-40,37]],stoneD);poly([[-44,37],[18,37],[18,42],[-44,42]],'#4c5a50');box(-40,30,64,1.6,pale)
   line([[-18,-2],[-14,10],[-20,18],[-17,29]],stoneD,1.4);line([[14,0],[9,9],[16,16]],stoneD,1.4);el(-3,14,7,4,'#d9b45a');el(-3,14,3.4,2,'#4a7d74')
   const column=(x,base,h,broken)=>{box(x-4,base-h,8,h,stone);box(x+1,base-h,3,h,stoneD);box(x-2,base-h,1.2,h,pale);box(x-6,base-2,12,4,stoneD)
    if(broken)poly([[x-4,base-h],[x-2,base-h-6],[x,base-h-2],[x+2,base-h-4],[x+4,base-h]],stone);else box(x-6,base-h-3,12,4,pale)}
   column(-31,4,34);column(-14,4,34);column(4,2,15,true);column(20,2,27,true);column(34,4,8,true)
   box(-38,-40,31,6,pale);box(-38,-36,31,2,stone);poly([[-38,-40],[-23,-48],[-15,-43],[-17,-40]],stone);line([[-23,-47],[-37,-40]],pale,2)
   for(const [x,y,n,m] of [[-2,19,12,23],[11,23,24,27],[26,28,39,32]]){line([[x,y],[n,m]],stone,9);line([[x,y+3],[n,m+3]],stoneD,3);el(x,y,2.4,4.4,pale)}
   for(const [x,y,n,m] of [[-35,16,9,7],[-27,22,5,4],[31,8,8,6],[38,36,6,5]]){box(x,y,n,m,stoneD);box(x,y,n,m*.45,pale)}
   for(const [x,y] of [[-40,3],[-37,6],[27,-2],[-9,36],[14,3]])el(x,y,3,1.8,weed)
   return[[-3,13,'#fff3b0']]}],
  // The fallen head of a sea king.
  [72,()=>{el(0,2,22,26,stone);el(5,4,15,22,stoneD);el(-2,0,17,22,stone);for(let i=0;i<5;i++){const x=-18+i*9;poly([[x-4,-18],[x,-32+Math.abs(i-2)*3],[x+4,-18]],'#c99a3f')}box(-21,-21,42,5,'#c99a3f');box(-21,-17,42,1.4,'#8a6425')
   both(j=>{el(j*8,-4,5,3.4,ink);line([[j*3,-10],[j*14,-11]],stoneD,2.4)});line([[0,-4],[-2,8],[2,9]],stoneD,2);line([[-8,15],[0,13],[8,15]],ink,2);for(let i=-2;i<3;i++)line([[i*5,18],[i*7,30]],'#76867a',2.6);line([[9,-16],[5,-6],[11,2]],ink,1.2)
   return[[-8,-4,'#7affd0'],[8,-4,'#7affd0']]}],
  // A lost anchor and its chain.
  [72,()=>{for(let i=0;i<9;i++){c.strokeStyle=use('#8b8f97');c.lineWidth=1.8;c.beginPath();c.ellipse(-27+i*3.4,-27+i*2.6+sin(i)*3,i&1?3.4:1.4,i&1?1.6:3,.6,0,TAU);c.stroke()}
   c.strokeStyle=use('#7d5a48');c.lineWidth=3;c.beginPath();c.arc(2,-6,5,0,TAU);c.stroke();line([[5,-1],[16,22]],'#7d5a48',5);line([[0,6],[18,-2]],'#a8714d',4);line([[-4,14],[2,26],[16,27],[28,18],[30,8]],'#7d5a48',5);poly([[34,12],[28,0],[22,13]],'#a8714d');poly([[-10,16],[-5,6],[1,19]],'#a8714d')
   return[]}],
  // Bleached coral.
  [40,()=>{const br=(x,y,a,len,w)=>{const u=x+cos(a)*len,v=y+sin(a)*len;line([[x,y],[u,v]],w>2?'#d9716a':'#f0a392',w);if(len>4){br(u,v,a-.6,len*.72,w*.72);br(u,v,a+.6,len*.72,w*.72)}else el(u,v,1.2,1.2,'#ffd3c4')};br(-3,15,-1.75,10,4);br(5,15,-1.1,8,3.4);return[]}],
  // Boulders.
  [40,()=>{for(const [x,y,r] of [[-6,3,10],[8,6,7],[3,-7,7.4]]){poly([[x-r,y+r*.4],[x-r*.7,y-r*.6],[x+r*.2,y-r],[x+r,y-r*.3],[x+r*.8,y+r*.7],[x-r*.3,y+r*.8]],'#5b5570');poly([[x-r*.7,y-r*.6],[x+r*.2,y-r],[x+r*.7,y-r*.3],[x-r*.2,y]],'#8d86a3')}return[]}],
  // A giant clam, still holding its pearl.
  [40,()=>{const half=(y0,dir,col)=>{poly([[-15,y0],[-12,y0+dir*9],[-6,y0+dir*6],[0,y0+dir*12],[6,y0+dir*6],[12,y0+dir*9],[15,y0]],col)};half(2,-1,'#c58bb0');half(3,1,'#8d5f86');el(0,2,12,3,ink);el(0,1,4,3.6,'#fdf6ff');return[[-1,0,'#ffffff'],[-9,-3,'#f0c4dd'],[9,-3,'#f0c4dd']]}],
  // Stranded starfish.
  [20,()=>{for(let i=0;i<5;i++){const a=i*TAU/5-1.57;line([[0,0],[cos(a)*7,sin(a)*7]],'#f08a3c',2.6)}el(0,0,2.4,2.4,'#f08a3c');return[[0,0,'#ffd15c'],[0,-3,'#ffd15c'],[3,1,'#ffd15c'],[-3,1,'#ffd15c']]}]
 ]
 mini.prop=(n,art)=>bake(n,0,art)
 // Level 2's creatures and hazards are too many for the main sheet, so they are baked on first sight into a sheet of their own.
 // [tile size, facings, frames, art(phase, state)]. Art faces +x and loops once over phase 0..TAU.
 // States: 0 swimming, 1 winding up, 2 attacking, 3 stunned, 5 an antic (something it does for fun now and then).
 const eye=(x,y,state,p=0)=>[x,y,state===1?'#ffffff':state===3?'#6b6b7a':'#eafaff']
 const S=Math.sin,C=Math.cos,up=p=>Math.max(0,S(p))
 const deepArt={
  glass:[18,16,8,(p,st)=>{const w=S(p)*(st===5?3:1.8),gut=1.5+.7*up(p*2);poly([[-3,w*.3],[-7.4,w-2.8],[-6,w],[-7.4,w+2.8]],'#9fe9ff');el(0,0,4.8,2.8,'#e6fbff');el(-.4,0,gut,gut*.8,'#3d7bff');for(const j of [-1,1])line([[0,j*2],[-2.4,j*(3.6+up(p+j))]],'#9fe9ff',1);line([[-1,-1.6],[2,-1.8]],'#ffffff',.8);return[[3,-1,ink],[3,1,ink]]}],
  pike:[30,16,8,(p,st)=>{const a=st===2?.6:st===1?.25:1,y=x=>S(p+x*.42)*2.2*a*(8-x)/16,jaw=st===5?up(p*2)*3.6:st===1?3:st===3?2.6:up(p)*1.2,pts=[-9,-6,-3,0,3,6];
   poly([[-7,y(-7)],[-13.4,y(-12)-4.6],[-10.6,y(-10)],[-13.4,y(-12)+4.6]],'#3f8f86');for(let i=0;i<pts.length;i++)el(pts[i],y(pts[i]),2.8,[1.6,2.4,3,3.4,3.4,3][i],'#8fe3cf')
   for(const x of [-5,-2,1])line([[x,y(x)-2.4],[x-1,y(x)+2.4]],'#1f5f63',.9);poly([[-2,y(-2)-3],[1,y(1)-6.6-up(p)],[3,y(3)-3]],'#3f8f86')
   poly([[5,y(5)-2.6],[13.6,y(6)-.6-jaw*.5],[6,y(5)]],'#e0fff6');poly([[4,y(4)+.6],[13.4,y(6)+1.4+jaw],[5,y(5)+3.4]],'#3f8f86');for(const x of [7,9,11])box(x,y(6)+.4-jaw*.2,1,1.4,'#ffffff');return[eye(5,y(5)-2,st),eye(5,y(5)+2,st)]}],
  // A sea urchin: it creeps on its tube feet, then bristles and spins to ricochet about.
  roller:[30,16,8,(p,st)=>{const roll=st===2,n=14,turn=roll?p/TAU*(2*TAU/n):0
   for(let i=0;i<n;i++){const a=i*TAU/n+turn,long=i&1?0:1,len=(long?13:10)+(st===5?up(p)*1.5-S(p)*(S(p)<0?-2:0):roll?.8:S(p+i*1.9)*.8),w=.24
    poly([[C(a-w)*6,S(a-w)*6],[C(a)*len,S(a)*len],[C(a+w)*6,S(a+w)*6]],long?'#b566ff':'#6a3fc8')}
   el(0,0,7.6,7.6,'#35207a');el(-1,-1,5.4,5.2,'#4a2f9e')
   for(let i=0;i<5;i++){const a=i*TAU/5+turn*2.5;el(C(a)*4,S(a)*4,1,1,'#6ffcff')}
   if(roll){el(0,0,1.8,1.8,'#9a92ff');return[]}
   for(let i=-1;i<=1;i++){const k=S(p*2+i*2);for(const j of [-1,1])line([[i*3,j*6],[i*3+k*1.6,j*(9+up(p*2+i)*1.6)]],'#6ffcff',.8)}
   return[eye(5,-2.4,st),eye(5,2.4,st)]}],
  // The same black disc and glowing eyes in the wall and out of it; attacking, it opens its mouth and trails a tail.
  lurker:[48,16,8,(p,st)=>{const out=st&&st!==5
   if(out)for(let i=4;i>=1;i--){const x=-5-i*4,y=S(p*2-i*1.2)*i*.8,r=9.4-i*1.6;el(x,y,r,r*.92,'#6a3fc8');el(x,y,r*.6,r*.55,'#160c1d')}
   if(out){el(0,0,12,11,'#6a3fc8');el(0,0,9.6,8.6,'#160c1d')}
   else{for(const [y,x,w,h,c] of [[0,-3,7,13,'#6a3fc8'],[-11,-6,4,5,'#6a3fc8'],[11,-6,4,5,'#6a3fc8'],[0,-3,4.8,11,'#160c1d'],[-10,-6,2.2,3.4,'#160c1d'],[10,-6,2.2,3.4,'#160c1d']])el(x,y,w,h,c)}
   if(out){const gape=st===2?S(p*2)*1.4+4.6:st===1?up(p*3)*2.4+1.4:1.2
    poly([[12.6,-gape],[6,0],[12.6,gape]],'#2b1c33');for(const k of [-1,1])for(const x of [8,10.6])poly([[x-1.2,k*gape*(x-6)/6.6],[x+1.2,k*gape*(x-4.8)/6.6],[x,k*gape*(x-6)/6.6-k*2.2]],'#e6fbff')}
   const look=out?0:S(p)*2.4,shut=!out&&S(p*2)>.93,glow=st===3?'#6b6b7a':st===1?'#ffffff':'#6ffcff'
   if(st===5){line([[2,0],[8+up(p)*5,S(p*3)*3]],'#b86bff',2);el(9+up(p)*5,S(p*3)*3,1.6,1.6,'#b86bff')}
   return shut?[]:[-3,3].flatMap(y=>[[out?3:-3,Math.round(y*(out?1:1.6)+look),glow],[out?4:-2,Math.round(y*(out?1:1.6)+look),st===3?glow:'#ffffff']])}],
  jelly:[34,8,8,(p,st)=>{const beat=S(p),long=8-beat*1.8+(st===5?2.5:0),wide=9+beat*1.8+(st===5?up(p)*2:0)
   for(let i=-2;i<=2;i++){const pts=[];for(let k=0;k<5;k++)pts.push([-k*3.2+(k?-beat:0),i*3+S(p-k*1.1+i)*k*.8]);line(pts,i&1?'#ffd1ff':'#e07bf5',1.2)}
   el(2,0,long,wide,'#d85cf0');el(3,0,long-2,wide*.7,'#ffb0ff');for(let i=0;i<3;i++)el(1+C(p+i*2.1)*3,S(p+i*2.1)*4,1.3,1.3,'#ffffff');el(4.6,-2,1.4,2,'#ffffff');return S(p+2)>.3?[[2,3,'#ffffff'],[1,-4,'#ffffff']]:[]}],
  jellyling:[20,8,8,(p,st)=>{const beat=S(p);for(let i=-1;i<=1;i++){const pts=[];for(let k=0;k<4;k++)pts.push([-k*2.4,i*2.4+S(p-k*1.3+i)*k*.7]);line(pts,'#ffb0ff',.9)}el(1,0,4.4-beat,5+beat,'#d85cf0');el(2,0,2.6-beat*.5,3,'#ffd1ff');return[[2,-1,'#ffffff'],...(st===5?[[2,1,'#ffffff']]:[])]}],
  lobber:[34,16,8,(p,st)=>{const wind=st===1?up(p*2)*2:0,dy=S(p)*.8
   for(let i=0;i<5;i++){const y=(i-2)*2.6,reach=st===5?S(p+i*1.3)*4:S(p+i)*1.8;line([[3,y*.6],[8+reach*.4,y+reach],[11+reach*.7,y*1.3-reach*.8]],'#5cf0c0',1.6)}
   el(-3-wind,dy,9.4,8.8,'#1f6fd6');el(-4-wind,dy,6.4,6,'#0f3f94');const turn=st===5?p:st===2?p*2:0;el(-4.6-wind+C(turn),dy+S(turn),3.6,3.4,'#1f6fd6');el(-5-wind,dy,1.4,1.4,'#0a2a66');el(5,dy*.5,3.6,4.6+up(p)*.6,'#a6ffe0')
   return S(p*1+4)>.95?[]:[eye(6,-3,st),eye(6,3,st)]}],
  shield:[42,32,8,(p,st)=>{const step=S(p*2),raise=st===5?up(p)*5:0,push=S(p)*1.2
   for(const j of [-1,1]){for(let i=0;i<3;i++){const k=(i&1?step:-step)*j*2;line([[-7+i*3.6,j*6],[-9+i*4+k,j*(12.6+up(p*2+i)*1.2)]],'#3d5a80',1.9)}
    const cx=8-raise*1.6,cy=j*(11+raise),snap=st===5?up(p*3)*2.6:up(p+j)*1.2;line([[2,j*7],[cx,cy]],'#2f4668',2.6);el(cx+1,cy,3,2.6,'#6f93bd');line([[cx+2,cy-1],[cx+5.6,cy-1.4-snap]],'#6f93bd',1.6);line([[cx+2,cy+1],[cx+5.6,cy+1.4+snap]],'#6f93bd',1.6)}
   el(-2,0,8.6,9+step*.4,'#58789f');el(-3,0,5,6,'#3d5a80');const o=push;poly([[8+o,-13],[13+o,-11],[15+o,0],[13+o,11],[8+o,13],[10+o,0]],'#f2fbff');line([[11+o,-9],[12.6+o,0],[11+o,9]],'#a9c6dc',1.4);box(10+o,-2,3,4,S(p)>.6?'#7af0ff':'#35c4e8')
   for(const j of [-1,1])line([[3,j*2.6],[5.6,j*(4+S(p*2+j))]],'#58789f',1.4);return[[6,Math.round(-4-S(p*2-1)*.6),ink],[6,Math.round(4+S(p*2+1)*.6),ink]]}],
  lamprey:[30,16,8,(p,st)=>{const amp=st===5?4:st===3?1:2.8,y=x=>S(p+x*.45)*amp*(9-x)/20,pts=[];for(let x=-13;x<=5;x+=2)pts.push([x,y(x)])
   line(pts,'#1f9e4f',3.8);line(pts.slice(2,-2).map(q=>[q[0],q[1]-.8]),'#6dffa6',1.2);const suck=1+up(p*2)*.7;el(6,y(6),3.6,3.8,'#35c46a');el(7.6,y(6),2*suck,2.2*suck,'#eafff0');el(7.8,y(6),.8*suck,.9*suck,'#06301c');return[[5,y(5)-2,'#ffffff'],[5,y(5)+2,'#ffffff']]}],
  marrow:[96,16,6,(p,st)=>{const bone='#dff1ff',dim='#7fa3c7',a=st===2?3:st===3?1.5:6,y=x=>S(p+x*.07)*a*(20-x)/50,jaw=st===5?up(p)*9:st===1?7:st===3?4:up(p)*3,spine=[];for(let x=-38;x<=16;x+=6)spine.push([x,y(x)])
   line(spine,dim,5);const tail=y(-42)*1.5;poly([[-34,y(-34)],[-46,tail-12],[-39,tail],[-46,tail+12]],bone)
   for(let i=0;i<6;i++){const x=-24+i*7.4,w=13+S(i*.6+.4)*9+S(p*2-i*.7)*1.6;for(const j of [-1,1])line([[x,y(x)],[x+3,y(x)+j*w*.7],[x-2-up(p-i)*2,y(x)+j*w]],bone,2.6);el(x,y(x),2.8,2.6,bone)}
   for(const j of [-1,1])line([[0,y(0)+j*8],[-4+S(p+j)*5,y(0)+j*24],[-14+S(p+j)*7,y(0)+j*30]],dim,2.6)
   const h=y(20);poly([[14,h-15],[32,h-10],[44,h-2-jaw*.6],[30,h-1],[19,h]],bone);poly([[14,h+15],[32,h+10],[44,h+2+jaw*.6],[30,h+1],[19,h]],bone);poly([[20,h],[34,h-jaw*.5],[34,h+jaw*.5]],ink);for(const x of [30,35,40])for(const j of [-1,1])poly([[x,h+j*(1+jaw*.5)],[x+2,h+j*(1+jaw*.5)],[x+1,h+j*Math.max(0,jaw*.5-2)]],'#ffffff')
   const glow=1.8+up(p*2)*.6;for(const j of [-1,1]){el(22,h+j*8,4,4.4,ink);el(23,h+j*8,glow,glow*1.1,st===3?'#6b6b7a':st?'#c25cff':'#5cf6ff')}return[]}],
  pearl:[84,1,8,(p,st)=>{const lip=(y,d,a,b,wave)=>{poly([[-34,y],[-30,y+d*(18+wave)],[-18,y+d*14],[-7,y+d*(25+wave)],[5,y+d*15],[17,y+d*(24+wave)],[27,y+d*13],[34,y],[20,y+d*3],[-20,y+d*3]],a);for(let i=-2;i<=2;i++)line([[i*5,y+d*3],[i*12,y+d*16]],b,1.6)}
   if(st===2){const b=S(p);lip(-10-b,-1,'#a77be0','#6a3fa8',b);el(0,0,28,15+b,'#1f1452');for(let i=-3;i<=3;i++)line([[i*7,8],[i*8+S(p+i)*3,15+S(p*2+i)*2]],'#6f7dff',2.4);el(0,3,22,11,'#9db0ff');el(0,2+b*1.4,11+up(p*2),10,'#fdf6ff');el(-3+C(p)*3,-1+b*2,4,3.6,'#ffffff');el(3,5,3,2.4,'#cdbbe8');lip(12+b,1,'#8d5ccc','#6a3fa8',b)
    return[...[-15,15].flatMap(x=>[[x,-2+Math.round(b),ink],[x,-3+Math.round(b),'#6ffcff'],[x+1,-3+Math.round(b),'#6ffcff']])]}
   const gap=st===1?2+up(p*3)*4:st===5?up(p)*7:up(p)*1.6,dx=st===1?S(p*4)*1.4:0;el(dx,0,26,gap,'#1f1452');if(gap>2.5){el(dx+S(p)*6,0,Math.min(7,gap),Math.min(4,gap*.7),'#fdf6ff')}lip(-gap*.7-1,-1,'#a77be0','#6a3fa8',0);lip(gap*.7+1,1,'#7a4cb8','#55308c',0);if(gap<1)line([[-33,0],[33,0]],ink,1.4)
   const glint=Math.floor(p/TAU*8);return glint<3?[[-20+glint*14,-9,'#ffffff'],[-19+glint*14,-9,'#ffffff'],[-20+glint*14,-10,'#ffffff']]:[]}],
  undertow:[72,32,6,(p,st)=>{const hide='#14386e',pale='#6ffcff',jaw=st===5?up(p)*10:st===2?5+S(p*2)*3:up(p)*3,flap=S(p)*4
   for(const j of [-1,1]){poly([[-10,j*13],[-30,j*(23+flap)],[-16,j*8]],'#8a35d6');poly([[-2,j*15],[-15,j*(28+S(p+1.4)*5)],[4,j*13]],'#b566ff')}
   el(-8,0,18,15,hide);el(6,0,17,12,hide);for(const j of [-1,1]){poly([[10,j*11],[30,j*(4+jaw*.6)],[30,j*(1+jaw*.5)],[14,j*1]],hide);for(const x of [19,23,27])poly([[x,j*(1.4+jaw*.45)],[x+2,j*(1.4+jaw*.45)],[x+1,j*Math.max(.2,jaw*.45-2.6)]],'#f2fff5')}
   poly([[14,-1],[30,-jaw*.5],[30,jaw*.5],[14,1]],'#081c3d');if(jaw>2.5){const flick=S(p*3)*2.4;line([[16,0],[28,flick],[33,flick-1.6]],'#d98bff',1.4);line([[28,flick],[33,flick+1.6]],'#d98bff',1.2)}
   for(const j of [-1,1]){line([[18,j*8],[29,j*(13+S(p+j)*3)],[31+S(p)*3,j*(20+S(p*2)*2)]],pale,1.6);el(8,j*7.4,4.6,3.6,ink);el(9,j*7.4,2.8,st!==5&&S(p+3)>.92?.6:2.2,st===3?'#6b6b7a':'#ffffff');box(9,j*7.4-1.6,1,3.2,ink)}
   line([[-22,0],[2,0]],pale,3);for(const [i,x] of [-18,-10,-2].entries()){line([[x,-7],[x+3,0],[x,7]],'#0b2450',1.4);if(S(p-i*1.6)>.5)el(x+1,0,1.6,1.6,'#e8ffff')}return[]}],
  coil:[40,16,8,(p,st)=>{const fin=S(p)*4;for(const j of [-1,1])poly([[-4,j*11],[-10-fin,j*(17+up(p+j)*2)],[5,j*10]],'#8a35d6');el(0,0,14,13+S(p)*.7,'#14386e');el(0,0,9,8.4,'#1f56a0');line([[-12,0],[12,0]],'#6ffcff',3);line([[-6,-9],[-2,0],[-6,9]],'#0b2450',1.4);if(S(p)>.55)el(2,0,2.4,2.4,'#e8ffff');return[]}],
  orb:[12,1,1,()=>{el(0,0,4.4,4.4,'#f3e9ff');el(-1,-1,1.6,1.6,'#ffffff');el(1.4,1.6,2,1.6,'#c9a8e8');return[]}],
  bubble:[10,1,1,()=>{el(0,0,3.4,3.4,'#8fd8cf');el(0,0,2,2,'#1d5a4a');el(-1,-1,.9,.9,'#ffffff');return[]}],
  rib:[22,8,1,()=>{line([[-8,5],[-4,-5],[4,-6],[8,3]],'#dff1ff',3);el(-8,5,2,2,'#dff1ff');el(8,3,2,2,'#dff1ff');return[]}],
  sting:[18,1,8,p=>{for(const [i,[x,y,r]] of [[-3,1,4],[3,-2,3.6],[2,4,2.6],[-1,-4,2]].entries())el(x+C(p+i*2),y+S(p+i*1.4),r*(1+S(p+i)*.18),r*.8,'#9a3df0');el(-2,S(p),1.6,1.4,'#d08bff');el(3,-2,1,1,'#f3e0ff');return[]}]
 }
 mini.deep=send=>{const made=new Map();let x=0,y=0,row=0
  // phase: how far round the loop, 0..1.
  return(name,phase=0,state=0,angle=0)=>{const d=deepArt[name];if(!d)return null;const [n,turns,frames,art]=d,i=((Math.round(angle/TAU*turns)%turns)+turns)%turns,frame=((Math.floor(phase*frames)%frames)+frames)%frames,key=name+frame+state+'_'+i;let t=made.get(key)
   if(!t){if(x+n>2048){x=0;y+=row;row=0}if(y+n>4096){made.clear();x=y=row=0}t={n,uv:[x/2048,y/4096,(x+n)/2048,(y+n)/4096]};send(bake(n,i/turns*TAU,()=>art(frame/frames*TAU,state),name==='sting'),x,y);x+=n;row=Math.max(row,n);made.set(key,t)}
   return t}}
 // Lagoons go in the first corner, where the shader clips them at the edge of the world. Then biggest first, so the rows pack tightly.
 const pools=mini.lagoon.fam.flatMap(f=>f.tiles)
 for(const t of [...pools,...queue.filter(t=>!pools.includes(t)).sort((a,b)=>b.n-a.n)]){[t.x,t.y]=place(t.n);t.uv=uv(t.x,t.y,t.n)}
 // Coins are hand-placed pixels: full, turning and edge-on, in two sizes.
 const K={i:ink,W:'#fff6c4',Y:'#ffd66b',G:'#e8a831',D:'#a8611f'},coin=rows=>{
  const n=rows.length+(rows.length&1),[x,y]=place(n),img=ctx.createImageData(n,n)
  rows.forEach((r,j)=>[...r].forEach((ch,i)=>{if(K[ch])img.data.set([...rgb(K[ch]),255],(j*n+i)*4)}));upload(img,x,y);return{n,x,y,uv:uv(x,y,n)}}
 mini.coin={coins:[
  [['..iii..','.iYYYi.','iYWYGGi','iYWYGDi','iYYGGDi','.iGGDi.','..iii..'],['..iii..','.iYYGi.','.iWYDi.','.iWYDi.','.iYYDi.','.iGGDi.','..iii..'],['...i...','..iWi..','..iYi..','..iYi..','..iYi..','..iGi..','...i...']].map(coin),
  [['...iiii...','..iYYYYi..','.iYWWYYGi.','iYWYDDYGGi','iYWDYYDGGi','iYYDYYDGDi','iYYYDDYGDi','.iYGGGGDi.','..iGDDDi..','...iiii...'],['....ii....','...iYYi...','..iWYGDi..','..iWDGDi..','..iWDGDi..','..iYDGDi..','..iYDGDi..','..iYGGDi..','...iGDi...','....ii....'],['....ii....','...iWGi...','...iWGi...','...iWGi...','...iYGi...','...iYGi...','...iYGi...','...iYDi...','...iYDi...','....ii....']].map(coin)]}
 // The ready-to-draw tile for a sprite of w by h world units, with mini.k as its leftover scale (usually 1).
 // undefined: not redrawn. null: too small to show. The tome uses this too.
 mini.pick=(name,w,h,angle)=>{
  const m=mini[name];mini.k=1;if(!m)return
  if(m.coins)return m.coins[h>16.5?1:0][w>h*.85?0:w>h*.65?1:2]
  let set=m,sym=1
  if(m.fam){
   const z=w/2;set=m.fam.reduce((a,b)=>Math.abs(b.s-z)<Math.abs(a.s-z)?b:a);sym=m.sym
   if(z<set.s*.4)return null
   if(z>set.s*1.15)mini.k=z/set.s
  }else{const k=(w+h)/2/m.size;if(Math.abs(k-1)>=.03)mini.k=k}
  const i=Math.round(angle/TAU*sym*set.turns)%set.turns,t=set.tiles[(i+set.turns)%set.turns]
  mini.bake(t);return t
 }
 return mini
}

const iconMap={flintlock:'gun',harpoon:'iconHarpoon',broadside:'gunboat',cannon:'gunboat',barrels:'iconBarrel',barrel:'iconBarrel',anchors:'iconAnchor',anchor:'iconAnchor',lightning:'electric',bolt:'electric',shield:'defense',sail:'iconSail',coin:'iconCoin',conch:'iconConch',foghorn:'iconFoghorn',kraken:'iconKraken'}
g.seaIcons={}
{
 const c=document.createElement('canvas'),x=c.getContext('2d'),set=bakeMini(img=>{c.width=img.width;c.height=img.height;x.putImageData(img,0,0)})
 for(const key in iconMap){
  const t=set[iconMap[key]].fam[0].tiles[0];t.done=false;set.bake(t)
  g.seaIcons[key]='<img alt="" class="sprite'+(key==='kraken'?' logo':'')+'" src="'+c.toDataURL()+'">'
 }
}
// ---- The Drained Deep's seabed: painted straight from the terrain, one texel per art pixel, in square chunks of 512 world units.
const CHUNK=256,WSPAN=CHUNK*2
const bits=(x,y)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
const soft=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return(bits(i,j)*(1-u)+bits(i+1,j)*u)*(1-v)+(bits(i,j+1)*(1-u)+bits(i+1,j+1)*u)*v}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
const INK=hex('#071932'),LIP=hex('#e2b98a'),FOAM=hex('#e6ffc4'),SHALLOW=hex('#4f9a5c'),DEEPER=hex('#24603f'),WET=['#2a1d3a','#3a2a4a','#4d3a58','#66495f'].map(hex),SLABS=['#8a6a68','#96766c','#7f6270','#a2836e','#8f7062'].map(hex),SAND=['#c29a6c','#b48a62'].map(hex),MOSS=['#4f7a52','#6b9455'].map(hex),GAP=hex('#4a3348'),WATER=['#06201b','#092a22','#0d3529','#124130'].map(hex),LACE=['#1f5c3f','#3d8a55'].map(hex)
function paintWater(){
 const N=256,img=new ImageData(N*2,N),d=img.data
 const wrap=(x,y,n)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const at=(a,b)=>bits(((a%n)+n)%n+n*7,((b%n)+n)%n);return(at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const x=i/N,y=j/N,dth=((i&1)*2+(j&1)*3)%4/4,wx=x+(wrap(x*4,y*4,4)-.5)*.22,wy=y+(wrap(x*4+.5,y*4+.5,4)-.5)*.22
  const deep=wrap(wx*5,wy*5,5)*.65+wrap(wx*13,wy*13,13)*.35
  d.set([...WATER[Math.max(0,Math.min(3,Math.floor((deep-.25)*7+dth*.8)))],255],(j*N*2+i)*4)
  const ridge=1-Math.abs(wrap(wx*9,wy*9,9)-.5)*2
  if(ridge>.9&&wrap(x*6,y*6,6)>.42)d.set([...LACE[ridge>.965?1:0],ridge>.965?150:110],(j*N*2+N+i)*4)
 }
 return img
}
// Where the props stand: scattered over ground far enough from any water to hold them, the big ones first.
function strew(T){const placed=[],R=WORLD_RADIUS
 for(const [kind,half,step,odds] of [[0,104,430,.75],[1,104,520,.7],[2,92,470,.6],[3,66,390,.45],[4,66,370,.4],[7,34,300,.3],[5,34,170,.45],[6,34,190,.45],[8,14,130,.3]])
  for(let y=-R;y<R;y+=step)for(let x=-R;x<R;x+=step){const u=bits(x+kind*7,y-kind*13),px=Math.round((x+bits(x,y+kind)*step*.8)/2)*2,py=Math.round((y+bits(y,x+kind)*step*.8)/2)*2
   if(u>odds||Math.hypot(px,py)>R-260||T.depth(px,py)>-half*.85||placed.some(q=>Math.hypot(q.x-px,q.y-py)<(q.kind===kind&&half>60?1100:q.half+half)))continue;placed.push({kind,half,x:px,y:py})}
 return placed}
function paintChunk(T,cx,cy,props,images){
 const img=new ImageData(CHUNK,CHUNK),d=img.data,x0=cx*WSPAN,y0=cy*WSPAN,R=WORLD_RADIUS
 const put=(i,c,a=255)=>{d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=a}
 for(let j=0;j<CHUNK;j++)for(let i=0;i<CHUNK;i++){
  const x=x0+i*2+1,y=y0+j*2+1,k=(j*CHUNK+i)*4,ax=x>>1,ay=y>>1,dth=((ax&1)*2+(ay&1)*3)%4/4,r=Math.hypot(x,y)
  let s=T.depth(x,y)
  if(s>52){continue}
  s+=(soft(x/22,y/22)-.5)*9
  if(s>=0){
   // Water next to the rock: broken foam at the foot, then a paler shelf that fades out.
   if(s<7&&soft(x/9,y/9)>.42)put(k,FOAM,235);else if(s<20)put(k,SHALLOW,190);else if(s<34)put(k,DEEPER,dth<.5?190:110);else if(s<48&&dth>(s-30)/22)put(k,DEEPER,120)
   continue}
  if(s>-3){put(k,INK);continue}
  // Cliffs face the bottom of the screen: rock with water just below it shows its wall.
  if(s>-44&&T.depth(x,y+34)>0){const t=T.depth(x,y+12)>0?0:T.depth(x,y+22)>0?1:2,grain=soft(x/7,y/40)
   if(T.depth(x,y+38)<=4||T.depth(x,y+36)<=0)put(k,LIP);else put(k,WET[Math.max(0,Math.min(3,t+(grain>.62?1:grain<.3?-1:0)))]);continue}
  if(s>-9){put(k,T.depth(x,y-12)>0?LIP:WET[2]);continue}
  // The plateau: cracked slabs of old seabed, with sand drifts, weed and grit.
  const wx=x+(soft(x/40,y/40)-.5)*30,wy=y+(soft(x/40+9,y/40)-.5)*30,gi=Math.floor(wx/74),gj=Math.floor(wy/62);let a=1e9,b=1e9,id=0,oy=0
  for(let u=gi-1;u<=gi+1;u++)for(let v=gj-1;v<=gj+1;v++){const px=(u+.15+.7*bits(u,v))*74,py=(v+.15+.7*bits(v,u))*62,q=Math.hypot(wx-px,(wy-py)*1.15);if(q<a){b=a;a=q;id=bits(u+91,v-37);oy=wy-py}else if(q<b)b=q}
  const sand=soft(x/260+3,y/260),weed=soft(x/150,y/150+7),grit=bits(ax,ay)
  let col
  if(sand>.62){const rip=Math.sin((y+soft(x/70,y/70)*60)/11);col=rip>.55?SAND[1]:SAND[0];if(sand<.645&&dth<.5)col=SLABS[0]}
  else if(b-a<4)col=GAP
  else{col=SLABS[Math.floor(id*SLABS.length)];if(b-a<8&&oy>0)col=WET[3];else if(b-a<9&&oy<0)col=LIP
   if(weed>.66&&soft(x/16,y/16)>.45)col=MOSS[soft(x/6,y/6)>.55?1:0]}
  if(grit>.985)col=LIP;else if(grit<.014)col=WET[1]
  // The deep interior is a shade darker, so the big plates read as raised ground.
  if(s<-170&&dth<.5&&sand<=.62)col=[col[0]*.86,col[1]*.86,col[2]*.9]
  put(k,col)
 }
 for(const q of props){const im=images[q.kind],n=im.width,left=Math.round((q.x-x0)/2-n/2),top=Math.round((q.y-y0)/2-n/2)
  if(left>CHUNK||top>CHUNK||left+n<-4||top+n<-4)continue
  for(const [ox,oy,shadow] of [[3,4,true],[0,0,false]])for(let j=0;j<n;j++)for(let i=0;i<n;i++){const from=(j*n+i)*4,X=left+i+ox,Y=top+j+oy;if(!im.data[from+3]||X<0||Y<0||X>=CHUNK||Y>=CHUNK)continue;const to=(Y*CHUNK+X)*4;if(!d[to+3])continue
   if(shadow){d[to]*=.6;d[to+1]*=.55;d[to+2]*=.65}else put(to,[im.data[from],im.data[from+1],im.data[from+2]])}}
 return img
}
// Level 1's rim: one long coast. Beach faces the sea, jungle stands behind it, and past a grassy lip bare cliffs hang over space.
// The sea ends just under the coast; at the three waterfall gaps it runs out to the lip and pours over.
const gapAt=a=>Math.max(.23-Math.abs(a-.75),.24-Math.abs(a-1.57),.23-Math.abs(a-2.39))
const seaEnd=a=>WORLD_RADIUS+(1-Math.max(0,Math.min(1,(gapAt(a)+.038)*24)))*60+Math.floor((sin(a*37)*5+sin(a*83)*3)*.5)*2
const JUNGLE=hex('#2c5a30'),TURF=['#3b7436','#4a8239','#57913d','#6fa845'].map(hex),BEACH=['#cc8b57','#fbc064','#ffe694'].map(hex),SOIL=['#5a3428','#7d4a30'].map(hex),ROCK=['#1b1838','#2b2748','#433a5c','#64526b','#8a6f76','#b08f80'].map(hex),SKY=['#17346b','#2a62a4','#57a5cf'].map(hex),MIST=['#eafdff','#a9e8f4','#5fbcd9','#2c78a8','#17346b'].map(hex)
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16)
// More trees to close up the jungle between the rim's islands. They are only scenery: ships never get this far.
const thickets=new WeakMap()
function thicket(list){let out=thickets.get(list);if(out)return out;thickets.set(list,out=[]);const R=WORLD_RADIUS,ring=list.filter(o=>Math.hypot(o.x,o.y)>R-60)
 for(let i=0;i<760;i++){const a=i/760*TAU,q=R+48+bits(i,71)*50;if(gapAt(a)>-.03)continue;const x=cos(a)*q,y=sin(a)*q;if(!ring.some(o=>Math.hypot(o.x-x,o.y-y)<62)&&!out.some(o=>Math.hypot(o.x-x,o.y-y)<50))out.push({x,y,r:60+bits(i,72)*8,style:Math.floor(bits(i,73)*2.3)%3})}
 return out.sort((a,b)=>a.y-b.y)}
// Painted in strips (one per yield), so a tile being readied ahead of the ship never holds up a frame.
function*paintRim(cx,cy,ring){
 const img=new ImageData(CHUNK,CHUNK),d=img.data,x0=cx*WSPAN,y0=cy*WSPAN,R=WORLD_RADIUS,mid=Math.hypot(x0+CHUNK,y0+CHUNK)
 if(mid<R-520||mid>R+960)return img
 const put=(i,c,a=255)=>{d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=a},UP=130,near=ring.filter(o=>Math.abs(o.x-x0-CHUNK)<CHUNK+140&&o.y>y0-2*UP-140&&o.y<y0+WSPAN+140)
 const smax=(a,b,k)=>{const h=Math.max(0,k-Math.abs(a-b))/k;return Math.max(a,b)+h*h*k/4}
 // How far a point lies inside the land (coast), and inside the outer lip (out).
 const shoulder=(x,y)=>(-gapAt(Math.atan2(y,x))-.012)*R
 const coast=(x,y,r)=>{let e=Math.min(r-R-2,shoulder(x,y)+(soft(x/38,y/38)-.5)*46);for(const o of near){const q=o.r-8-Math.hypot(x-o.x,y-o.y);if(q>-90)e=smax(e,q,44)}return e+(soft(x/26,y/26)-.5)*9}
 const lip=(x,y,r)=>R+148-Math.max(0,1-Math.max(0,shoulder(x,y))/300)**2*85+soft(x/70,y/70)*22+soft(x/17,y/17)*7-r
 for(let i=0;i<CHUNK;i++){if(i&&i%16===0)yield
  const x=x0+i*2+1,drop=112+soft(x/58,3)*88+soft(x/15,9)*34+soft(x/5,5)*10;let last=1e9
  for(let j=-UP;j<CHUNK;j++){
   last+=2;const y=y0+j*2+1,r=Math.hypot(x,y);if(r<R-150||r>R+560)continue
   const e=r<R+200?coast(x,y,r):-999,out=lip(x,y,r),top=e>0&&out>0
   if(top){last=0;if(j<0)continue}else if(j<0)continue
   const k=(j*CHUNK+i)*4,ax=x>>1,ay=y>>1,dth=BAYER[(ax&3)+(ay&3)*4],a=Math.atan2(y,x)
   if(top){
    const sand=17*Math.max(0,Math.min(1,(R+48-r)/36))
    if(e<sand){put(k,e<3?BEACH[0]:e<7.5?BEACH[2]:BEACH[1]);if(e>=7.5&&bits(ax,ay)>.97)put(k,BEACH[bits(ay,ax)>.5?0:2]);continue}
    if(sand&&e<sand+2.5){put(k,JUNGLE);continue}
    if(out<3){put(k,TURF[3]);continue}
    const g=soft(x/34,y/34)*.7+soft(x/9,y/9)*.3+(dth-.5)*.1,blade=bits(ax,ay>>1)
    put(k,TURF[g<.36?0:g<.52?1:2]);if(blade>.955)put(k,TURF[3]);else if(blade<.03)put(k,TURF[0]);else if(blade>.95&&soft(x/40,y/40+5)>.55)put(k,BEACH[2]);continue}
   if(r<seaEnd(a)-2)continue
   // Cliff under the land above this point, darker and rougher as it goes down, ending in ragged teeth.
   if(last<drop){
    const fringe=7+soft(x/6,1)*12+(bits(ax>>1,7)>.86?16:0)
    if(last<fringe){put(k,last>fringe-2.5?INK:TURF[bits(ax,ay)>.6?1:0]);continue}
    if(last>drop-3){put(k,INK);continue}
    const deep=last/drop
    if(last<fringe+14){put(k,SOIL[bits(ax,ay)>.72||last<fringe+4?0:1]);continue}
    const flute=soft(x/13,y/90)*.75+soft(x/5,y/38)*.25,layer=soft(x/120,(y+soft(x/40,2)*22)/11)
    let t=4.5-deep*4.1+(flute-.5)*2.6+(dth-.5)*.7;if(layer>.68)t-=.9;else if(layer<.2)t+=.8
    put(k,ROCK[Math.max(0,Math.min(5,Math.round(t)))]);continue}
   // A thin rock edge where the lip is seen from above or side on.
   const off=Math.max(-out,e>-900?-e:0);if(out<0&&out>-9&&e>-6||out>=0&&e<=0&&e>-9){put(k,off>6.5?INK:ROCK[off<3?4:2]);continue}
   const fall=y>0&&Math.abs(x)<R?y-Math.sqrt(Math.max(0,seaEnd(a)**2-x*x)):-1,g=gapAt(a)
   // Mist gathers where the falls break up; elsewhere a thin blue glow of air clings to the edge of the world.
   if(g>-.03){let v=-1;for(let n=Math.floor(x/34)-2;n<=Math.floor(x/34)+3;n++)for(let q=0;q<2;q++){const bx=(n+bits(n,q+40))*34,by=164+q*38+bits(n,q+50)*26,rad=20+bits(n,q+60)*22;v=Math.max(v,1-Math.hypot((x-bx)*.8,fall-by)/rad)}if(v>0){const low=(fall-157)/42+(1-v)*1.5+(dth-.5)*.5;if(low<4.6)put(k,MIST[Math.max(0,Math.min(4,Math.round(low)))])}else if(fall>200&&fall<330&&(330-fall)/200>dth)put(k,MIST[4],200);continue}
   const air=1-(-out)/120;if(out<0&&air>0){const v=air*air*1.25+(soft(x/60,y/60)-.5)*.35;if(v>dth)put(k,SKY[v>.95?2:v>.5?1:0],v>.6?170:120)}
  }
 }
 return img
}
// ---- Hidden sights. Level 1 has a man in stripes, a church, a pacing T-rex and two divers; Level 2 has a girl's room. Scenery only; the sim knows nothing of them.
const EGG_INK={'#':'#071932',B:'#b8793a',D:'#8a4f28',L:'#ecc98c',W:'#ffffff',K:'#071932',R:'#d8382f',r:'#a32a2c',S:'#f3b987',s:'#c98455',H:'#6b3a22',Y:'#ffc64a',P:'#3a5fa8',p:'#294680',C:'#fff1d6',c:'#dcc3a0',G:'#ffd873',O:'#c9572f',o:'#96391f',T:'#a5662f',t:'#6e3f22',N:'#ff7fb0',n:'#d9508a',w:'#f6c3c9',V:'#8a4fc4',v:'#c9a2ee'}
const REX=['....................BBBBBBBB......','...................BBBBBBBBBBB....','...................BBWKBBBBBBBB...','...................BBWWBBBBBBBBB..','...................BBBBBBBBBBBBB..','...................BBBBBBWBWBWBW..','..................BBBBBRRRRRRRR...','..................BBBBLWRWRWRW....','.................BBBBBLLLLLLL.....','................BDBBBBB...........','D..............BBDBBBLL...........','BB............BBBBDBBLL...........','BBB..........BDBBBBBBLLBBB........','.BBB.......BBBDBBBBBBLL..B........','.BBBBB...BBBBBBDBBBBBLL...........','..BBBBBBBBDBBBBBBBBBLLL...........','...BBBBBBBBDBBBBBBBBLL............','.....BBBBBBBBBBBBBBLLL............','........BBBBBBBBBBBLL.............','..........BBBBBBBBBB..............']
const MAN=['...R.....','..RRR....','..WWW....','..RRRR...','..HSSS...','..KWKW...','..SSSS...','...SS....','..RRRR...','.WWWWWW..','.RRRRRR..','.SWWWWS..','.SRRRRS..','..PPPP...','..P..P...','..P..P...','..p..p...','..tt.tt..']
const DIVE={stand:['..HHH..','..HSS..','..SSS..','...S...','.SSSSS.','.S.S.S.','.S.S.S.','..TTT..','..T.T..','..S.S..','..S.S..'],up:['.S...S.','.SHHHS.','.SHSSS.','..SSS..','...S...','..SSS..','..SSS..','..TTT..','..T.T..','..S.S..','..S.S..'],swim:['..HHH..','S.HSS.S','.SSSSS.'],tuck:['.HHH...','HHSSS..','.SSSsSS','SSsSSsS','STTsSSS','TTTSSS.','.TTSSS.'],
 front:['..HHH..','..SSS..','...S...','.SSSSS.','.SsSsS.','..SSS..','..TTT..','..TTT..','..S.S..','..S.S..','..S.S..'],side:['..HHS..','..HSS..','...S...','..sSS..','..sSS..','...SS..','..TTT..','..TTT..','...S...','...S...','...S...'],back:['..HHH..','..HHH..','...s...','.sssss.','.sssss.','..sss..','..TTT..','..TTT..','..s.s..','..s.s..','..s.s..']}
DIVE.turned=DIVE.side.map(row=>[...row].reverse().join(''))
// Where each cell sits on the 256x128 sheet: x, y, width, height.
const EGG={church:[0,0,40,60],rex0:[40,0,40,34],rex1:[80,0,40,34],rex2:[120,0,40,34],rex3:[160,0,40,34],man0:[200,24,14,22],man1:[216,24,14,22]}
for(let g=0;g<2;g++)Object.keys(DIVE).forEach((k,i)=>EGG[k+g]=[(g*8+i)*16,72,16,16])
// The diving board at every bend, from whipped up (-2) to pressed right down (4).
for(let b=-2;b<5;b++)EGG['board'+b]=[(b+2)*36,90,36,24]
// Level 2's sight: a girl of twelve dancing to K-pop in her room, out on the dry seabed. She shares the divers' 7x11 grid.
const GIRL={
 hip:['..HHH..','.HHSS..','.HSSSH.','.H.S.H.','..NNNS.','.SNNN.S','..SNNS.','..PPP..','..P.P..','..S..S.','..S..S.'],
 point:['..HHH.S','.HHSS.S','.HSSSHS','.H.S.N.','..NNN..','.NNNN..','S.NNN..','..PPP..','..P.P..','..S..S.','.S...S.'],
 wave:['..HHH..','.HHSS..','.HSSSH.','.H.S.H.','SSNNN..','..NNNSS','..NNN..','..PPP..','.PP.P..','.S..S..','..S..S.'],
 cheek:['..HHH..','.HHSS..','SHSSSHS','SH.S.HS','.SNNNS.','..NNN..','..NNN..','..PPP..','..PP...','..S.S..','..S..S.'],
 turn:['..HHH..','.HHHHH.','.HHHHH.','.HHHHH.','.SHHHS.','.SNNNS.','.S.N.S.','..PPP..','..P.P..','..S.S..','..S.S..']}
for(const k of ['hip','point','wave'])GIRL[k+'2']=GIRL[k].map(row=>[...row].reverse().join(''))
Object.keys(GIRL).forEach((k,i)=>EGG['girl'+k]=[94+i*10,36,9,13])
Object.assign(EGG,{room:[40,36,52,36],shadeR:[184,36,3,14],lampG:[176,36,1,1],lampW:[178,36,1,1],lampc:[180,36,1,1],noteR:[176,40,2,3],noteD:[180,40,2,3]})
// Her dance, one move a beat: [pose, step to the side, hop]. Sways, points either way, an arm wave, hands to her cheeks and a turn.
const DANCE=[['hip',-2,0],['hip2',2,0],['hip',-2,0],['hip2',2,0],['point',-1,0],['point',-1,1],['point2',1,0],['point2',1,1],['wave',-2,0],['wave2',0,0],['wave',2,0],['wave2',0,0],['cheek',0,0],['cheek',0,1],['turn',0,0],['cheek',0,0]]
// How far along its bend the board is, i pixels from its back end: 0 over the posts, 1 under a diver at the tip.
const sag=i=>i<9?0:((i-9)/19)**2
function paintEggs(){
 const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d'),box=(l,t,w,h,k)=>{x.fillStyle=EGG_INK[k];x.fillRect(l,t,w,h)}
 const art=(name,rows,dx=1,dy=1,swap={})=>{const [l,t]=EGG[name];rows.forEach((row,j)=>[...row].forEach((k,i)=>{if(k!=='.')box(l+dx+i,t+dy+j,1,1,swap[k]||k)}))}
 for(let f=0;f<4;f++){const [l]=EGG['rex'+f],leg=(X,shade,step,lift)=>{const q=l+X;box(q-1,18-lift,6,5,shade);box(q+step,23-lift,3,5,shade);box(q+step,28-lift,6,2,shade)}
  const w=[[3,0],[0,0],[-3,0],[0,3]];leg(15,'D',...w[(f+2)%4]);art('rex'+f,REX,2,2);leg(12,'B',...w[f])}
 art('man0',MAN,2,2);art('man1',MAN,2,2);{const [l,t]=EGG.man1;x.clearRect(l+9,t+13,1,2);box(l+9,t+6,1,5,'S')}
 for(let g=0;g<2;g++)for(const k in DIVE)art(k+g,DIVE[k],4,k==='swim'?6:k==='tuck'?4:2,{T:g?'P':'R',H:g?'t':'H'})
 for(let b=-2;b<5;b++){const [l,t]=EGG['board'+b];box(l+3,t+8,2,15,'T');box(l+9,t+8,2,15,'T');for(let j=11;j<22;j+=3)box(l+5,t+j,4,1,'G');for(let i=0;i<31;i++)box(l+2+i,t+6+Math.round(b*sag(i)),1,2,i<26?'C':'R');box(l+2,t+8,12,1,'t')}
 {// The church: steeple in front, nave behind it, warm stone and a terracotta roof.
  const [l,t]=EGG.church,at=(X,Y,w,h,k)=>box(l+X,t+Y,w,h,k)
  at(11,1,2,8,'G');at(9,3,6,2,'G')
  for(let j=0;j<12;j++){const w=2+Math.floor(j*.95);at(12-Math.ceil(w/2),9+j,w,1,'O');at(12+Math.floor(w/2)-Math.max(1,w>>2),9+j,Math.max(1,w>>2),1,'o')}
  for(let j=0;j<11;j++)at(17,27+j,10+Math.floor(j*1.05),1,j%3===2?'o':'O')
  at(17,38,20,19,'C');at(17,38,20,2,'c');at(33,40,4,17,'c')
  at(6,21,12,36,'C');at(15,21,3,36,'c');at(6,21,12,1,'t');at(6,33,12,1,'c')
  at(10,24,4,6,'K');at(11,23,2,1,'K');at(11,26,2,3,'G')
  at(9,47,6,10,'t');at(10,46,4,1,'t');at(10,48,4,9,'T');at(13,52,1,1,'G')
  at(11,37,2,1,'P');at(10,38,4,4,'P');at(11,39,1,2,'G')
  for(const X of [21,28]){at(X+1,43,2,1,'P');at(X,44,4,7,'P');at(X+1,45,1,5,'G')}
  at(5,57,33,1,'c')}
 {// Her room, seen from the same angle as the seabed: the back wall standing on its far edge and everything else seen from above.
  const [l,t]=EGG.room,at=(X,Y,w,h,k)=>box(l+X,t+Y,w,h,k),poster=(X,bg,hair,top)=>{at(X,4,9,10,'K');at(X+1,5,7,8,bg);at(X+3,6,3,1,hair);at(X+3,7,1,2,hair);at(X+4,7,2,2,'S');at(X+3,9,3,3,top)}
  at(8,2,36,1,'C');at(8,3,36,11,'w');at(8,14,36,1,'n');poster(11,'R','H','C');poster(22,'G','n','R');poster(33,'N','Y','C')
  // The side walls are cut low, so we look down into the room.
  for(const X of [6,44]){at(X,2,2,13,'n');at(X,15,2,3,'T')}
  // Bed in the left corner: headboard, pillow, blanket, then the side we can see.
  at(5,12,10,3,'D');at(5,15,10,3,'C');at(6,15,8,2,'W');at(5,18,10,6,'N');at(5,18,10,1,'W');at(5,24,10,2,'n');at(5,26,2,1,'D');at(13,26,2,1,'D')
  // Record player on its table, with the record lying flat on top.
  at(35,15,12,8,'T');at(36,15,10,6,'N');at(38,16,6,4,'K');at(37,17,8,2,'K');at(40,17,2,2,'R');at(45,16,1,3,'G');at(35,23,12,2,'D');at(36,25,2,2,'D');at(44,25,2,2,'D')}
 for(const k in GIRL)art('girl'+k,GIRL[k],1,1)
 // One dark outline around every shape.
 const img=x.getImageData(0,0,256,128),d=img.data,solid=(i,j)=>i>=0&&j>=0&&i<256&&j<128&&d[(j*256+i)*4+3]>0,edge=[]
 for(let j=0;j<128;j++)for(let i=0;i<256;i++)if(!solid(i,j)&&(solid(i-1,j)||solid(i+1,j)||solid(i,j-1)||solid(i,j+1)))edge.push((j*256+i)*4)
 for(const k of edge)d.set([7,25,50,255],k)
 // Her fairy lights and music notes are too small to outline, so they go on last.
 x.putImageData(img,0,0)
 for(const k of 'GWc'){const [l,t]=EGG['lamp'+k];box(l,t,1,1,k)}
 for(const k of 'RD'){const [l,t]=EGG['note'+k];box(l+1,t,1,3,k);box(l,t+2,1,1,k)}
 // The shadow her walls throw on the seabed, like the one under every other thing left out there.
 x.fillStyle='rgba(7,25,50,.4)';x.fillRect(...EGG.shadeR)
 // The rug and floor go in underneath, with no outline, so the boards lie flat on the seabed and break off raggedly.
 x.globalCompositeOperation='destination-over'
 {const [l,t]=EGG.room,at=(X,Y,w,h,k)=>box(l+X,t+Y,w,h,k)
  for(let j=-3;j<=3;j++){const w=j*j>4?7:j*j>0?10:11;if(Math.abs(j)<2)at(26-w+3,30+j,w*2-6,1,'v');at(26-w,30+j,w*2,1,'V')}
  ;[[1,20,28],[4,15,32],[8,15,34],[12,15,33],[16,15,35],[20,15,34],[24,15,35],[28,15,34],[32,15,35],[36,15,33],[40,15,34],[44,15,31],[48,19,27]].forEach(([X,top,end],i)=>{
   const w=X===1||X===48?3:4;at(X,top,w,end-top,'B');at(X,top,1,end-top,'T');at(X,20+(i*7)%11,w,1,'T');at(X,end,w,1,'D')})}
 x.globalCompositeOperation='source-over'
 return x.getImageData(0,0,256,128)}
// Hiding places come from the map itself, so everyone aboard one voyage finds them in the same spots.
const hidden=new WeakMap()
function hideouts(list){let H=hidden.get(list);if(H)return H
 const R=WORLD_RADIUS,sea=list.filter(o=>Math.hypot(o.x,o.y)<R-300),open=o=>sea.every(q=>q===o||Math.hypot(q.x-o.x,q.y-o.y)>q.r+o.r+130)
 const find=(from,skip)=>sea.filter(o=>o!==skip&&o.r>68&&Math.hypot(o.x,o.y)>from&&open(o)).sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y))[0]
 H={rex:{x:0,y:-R-68}};hidden.set(list,H);H.pool=find(1000);H.church=find(2000,H.pool)
 // The man in stripes stands on the western grass, tucked against the trees.
 const trees=[...list.filter(o=>Math.hypot(o.x,o.y)>R-60),...thicket(list)];let best=1e9
 for(let a=2.85;a<3.6;a+=.004)for(let q=R+96;q<R+124;q+=6){const x=cos(a)*q,y=sin(a)*q,gap=Math.min(...trees.map(o=>Math.hypot(o.x-x,o.y-6-y)-o.r*.72)),miss=Math.abs(gap-12);if(miss<best){best=miss;H.man={x,y}}}
 return H}
// Her room stands far out in the Drained Deep, along the straightest stretch of cliff it can find: one running across the screen
// just below it, so its floor and walls line up with the coast. A ship must be able to sail there from the start.
const roomSpots=new WeakMap()
function roomSpot(T){let H=roomSpots.get(T);if(H)return H
 const R=WORLD_RADIUS,props=strew(T)
 // Every patch of water that joins the one the crew starts in, on a grid of 40.
 const C=40,half=Math.ceil(R/C),wide=half*2+1,wet=new Uint8Array(wide*wide),todo=[0,0]
 const joined=(x,y)=>wet[(Math.round(y/C)+half)*wide+Math.round(x/C)+half]
 while(todo.length){const j=todo.pop(),i=todo.pop(),at=(j+half)*wide+i+half;if(wet[at]||Math.hypot(i*C,j*C)>R-60||T.depth(i*C,j*C)<24)continue;wet[at]=1;todo.push(i+1,j,i-1,j,i,j+1,i,j-1)}
 // How far below (x,y) the water starts, or 0 if it is too near or too far for the room to sit on the cliff top.
 const shore=(x,y)=>{if(T.depth(x,y+72)>0)return 0;for(let d=76;d<=116;d+=4)if(T.depth(x,y+d)>0)return d;return 0}
 // How uneven the coast is under the room: the spread of those distances across a little more than its width.
 const bend=(x,y,worst)=>{let lo=1e9,hi=0;for(const i of [0,-80,80,-48,48,-96,96,-16,16,-64,64,-32,32]){const d=shore(x+i,y);if(!d)return 1e9;lo=Math.min(lo,d);hi=Math.max(hi,d);if(hi-lo>=worst)return 1e9}return hi-lo}
 let best=1e9
 search:for(let r=R*.4;r<R-400;r+=24)for(let i=0;i<720;i++){const a=2.4+i*TAU/720,x=Math.round(cos(a)*r/4)*4,y=Math.round(sin(a)*r/4)*4,d=shore(x,y)
  if(!d||!joined(x,y+d+48))continue
  const off=bend(x,y,best);if(off>=best)continue
  let clear=!props.some(q=>Math.hypot(q.x-x,q.y-y)<q.half+56)
  for(let u=-64;clear&&u<=64;u+=16)for(let v=-48;v<=32;v+=16)if(T.depth(x+u,y+v)>-24){clear=false;break}
  if(!clear)continue
  best=off;H={room:{x,y}};if(off<=8)break search}
 // Slide it down until its floor nearly meets the edge of the cliff.
 if(H){const {x,y}=H.room;let lo=1e9;for(let i=-96;i<=96;i+=16)lo=Math.min(lo,shore(x+i,y)||1e9);if(lo<1e9)H.room.y+=Math.max(0,Math.floor((lo-80)/4)*4)}
 roomSpots.set(T,H=H||{});return H}
// Trees stay off the T-rex's clearing.
const cleared=(o,H)=>o.y<-WORLD_RADIUS-20&&Math.abs(o.x-H.rex.x)<215
// The sea chart in the corner of the screen: land and water around the ship, then finds in gold and bosses in violet. Marks past the edge wait on the rim.
g.seaChart=(ctx,s,x,y,size,range)=>{const C=size/2,R=C-4,TAU=Math.PI*2;ctx.clearRect(0,0,size,size);ctx.fillStyle='rgba(6,24,36,0.82)';ctx.beginPath();ctx.arc(C,C,R+3,0,TAU);ctx.fill()
 if(s.terrain)g.drawChart(ctx,s.terrain,x,y,C,C,R,range);else{ctx.save();ctx.beginPath();ctx.arc(C,C,R,0,TAU);ctx.clip();ctx.fillStyle='#14506a';ctx.fillRect(0,0,size,size);const k=R/range;ctx.fillStyle='#d2b06a';for(const o of s.obstacles){const dx=(o.x-x)*k,dy=(o.y-y)*k,d=Math.max(2,Math.round(o.r*k*2));if(Math.hypot(dx,dy)<R+4)ctx.fillRect(Math.round(C+dx-d/2),Math.round(C+dy-d/2),d,d)}ctx.restore()}
 ctx.strokeStyle='#d3a757';ctx.lineWidth=2;ctx.beginPath();ctx.arc(C,C,R+1,0,TAU);ctx.stroke()
 const at=o=>{const dx=o.x-x,dy=o.y-y,u=Math.min(1,range/(Math.hypot(dx,dy)||1));return[Math.round(C+dx*u/range*(R-3)),Math.round(C+dy*u/range*(R-3))]},mark=(o,c,z)=>{const [a,b]=at(o);ctx.fillStyle='#071932';ctx.fillRect(a-z-1,b-z-1,2*z+2,2*z+2);ctx.fillStyle=c;ctx.fillRect(a-z,b-z,2*z,2*z)}
 const boss=bossOf(s.enemies);if(boss&&!s.bossKilled)mark(boss,'#c58cff',3)
 for(const f of s.finds||[]){const [a,b]=at(f),u=performance.now()/1100%1;ctx.strokeStyle='rgba(255,216,79,'+(1-u)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(a,b,4+u*16,0,TAU);ctx.stroke();mark(f,Math.sin(performance.now()/170)>0?'#ffd84f':'#fff6c8',4)}}
// A small chart of the channels around (x,y), for the corner of the screen.
g.drawChart=(ctx,T,x,y,cx,cy,rad,range)=>{for(let j=-rad;j<rad;j+=2)for(let i=-rad;i<rad;i+=2){if(Math.hypot(i+1,j+1)>rad)continue;const wx=x+(i+1)/rad*range,wy=y+(j+1)/rad*range;ctx.fillStyle=Math.hypot(wx,wy)>WORLD_RADIUS?'#3b1d63':T.depth(wx,wy)>0?'#2b6e48':'#b08a66';ctx.fillRect(cx+i,cy+j,2,2)}}
const STORM_GLSL="uniform float stormTime;\nfloat hsh(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\nfloat nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1.,0.)),f.x),mix(hsh(i+vec2(0.,1.)),hsh(i+vec2(1.,1.)),f.x),f.y);}\nvec2 spin(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}\nvoid storm(){\n vec2 g=floor(wp.xy*.5),q=g*2.+1.;\n float r=length(q*.01)*100.,R=wp.z,T=stormTime;\n if(r<R-190.)discard;\n float a=atan(q.y,q.x),dth=mod(mod(g.x,2.)*2.+mod(g.y,2.)*3.,4.)/4.;\n float swell=sin(a*90.+T*1.9)*22.+sin(a*151.-T*2.7)*13.+sin(a*47.+T*1.1)*28.;\n float n1=nz(spin(q,T*.021)/130.),n2=nz(spin(q,-T*.034)/57.+19.);\n float e=r-R+swell+(n1-.5)*90.+(n2-.5)*45.;\n if(e<-62.)discard;\n if(e<-34.){if(dth>(e+62.)/28.||n2<.45)discard;gl_FragColor=vec4(.55,.42,.85,.85);return;}\n vec3 col;\n if(e<30.){\n  float churn=nz(spin(q,T*.09)/17.)+(dth-.5)*.25;\n  col=e<-12.?(churn>.5?vec3(.98,.93,1.):vec3(.80,.66,.98)):(churn>.62?vec3(.94,.86,1.):churn>.38?vec3(.66,.47,.91):vec3(.47,.27,.73));\n }else{\n  float far=e-30.;\n  vec2 warp=vec2(nz(spin(q,T*.05)/240.+7.),nz(spin(q,-T*.04)/240.+31.))-.5;\n  float roll=nz((spin(q,T*.028)+warp*260.)/150.),curl=nz((spin(q,-T*.046)-warp*190.)/66.+3.);\n  float wave=sin(far/34.-T*2.2+roll*9.+sin(a*63.+T*.8)*1.6);\n  float v=roll*.55+curl*.45+wave*.17-far/900.+(dth-.5)*.09;\n  col=v>.72?vec3(.71,.42,.93):v>.60?vec3(.52,.27,.77):v>.49?vec3(.37,.17,.60):v>.38?vec3(.25,.11,.45):v>.27?vec3(.16,.07,.31):vec3(.08,.04,.18);\n  if(wave>.93&&curl>.55&&far<420.)col=vec3(.86,.62,1.);\n }\n gl_FragColor=vec4(col,1.);\n}\n"
// Phones are zoomed in more than small desktop windows, so sprites stay readable.
const minScale=()=>document.body.classList.contains('touch')?.7:.55;
class Renderer{constructor(canvas){this.canvas=canvas;const gl=this.gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL is required');let vs='attribute vec2 a;attribute vec2 uv;attribute vec4 color;uniform vec2 resolution;uniform vec4 rim;varying vec2 v;varying vec4 c;varying vec3 wp;void main(){gl_Position=vec4(a/resolution*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);v=uv;c=color;wp=vec3((a-rim.xy)/rim.z,rim.w);}';let fs='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v;varying vec4 c;varying vec3 wp;uniform sampler2D tex;uniform float vs;uniform float plain;\n'+STORM_GLSL+'void main(){if(plain>1.5){storm();return;}if(plain>.5){gl_FragColor=texture2D(tex,v)*c;return;}vec4 px=texture2D(tex,vec2(v.x,v.y*vs))*c;if((v.y>=.75&&v.y<1.&&(v.x<.25||v.x>=.5)||v.y>=1.&&v.y<1.09375&&v.x<.234375)){vec2 q=floor(wp.xy*.5)*2.+1.;float r=length(q*.01)*100.,a=atan(q.y,q.x);float gap=max(max(.23-abs(a-.75),.24-abs(a-1.57)),.23-abs(a-2.39));float wf=clamp((gap+.038)*24.,0.,1.);float wob=floor((sin(a*37.)*5.+sin(a*83.)*3.)*.5)*2.;float lim=wp.z+(1.-wf)*60.+wob;if(r>lim)discard;if(v.x<.25&&wf>.5&&r>lim-68.){float b=(r-(lim-68.))/68.+(mod(floor(q.x*.5)+floor(q.y*.5),2.)-.5)*.13;if(b>.86)px.rgb=vec3(.92,1.,1.);else if(b>.60)px.rgb=mix(px.rgb,vec3(.40,.92,.97),.68);else if(b>.28)px.rgb=mix(px.rgb,vec3(.15,.76,.88),.40);}}gl_FragColor=px;}';function shader(type,s){let x=gl.createShader(type);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x}let prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);this.res=gl.getUniformLocation(prog,'resolution');this.rimLoc=gl.getUniformLocation(prog,'rim');this.vs=gl.getUniformLocation(prog,'vs');this.plain=gl.getUniformLocation(prog,'plain');this.prog=prog;this.stormTime=gl.getUniformLocation(prog,'stormTime');gl.uniform1f(this.vs,1);let tex=this.atlasTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);this.data=new Float32Array(6*8*20000);gl.bufferData(gl.ARRAY_BUFFER,this.data.byteLength,gl.DYNAMIC_DRAW);for(let [name,n,off] of [['a',2,0],['uv',2,8],['color',4,16]]){let l=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,32,off)}gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);this.resize()}
// Pixel mode: 0 = classic, 1 = about 640x360 with one art pixel per 2 world units.
setPixel(mode){this.pixel=mode;if(mode&&!this.mini)this.loadMini();this.resize()}
// Doubles the texture height: the classic atlas stays on top and pixel-mode sprites fill the lower half.
loadMini(){
 const gl=this.gl;this.mini={};if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096)return
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2048,4096,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.uniform1f(this.vs,.5)
 this.mini=bakeMini((img,x,y)=>gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,img))
}
resize(){this.canvas.style.cssText='';this.px=0;if(this.pixel)return this.resizePixel();let d=Math.min(devicePixelRatio||1,1.5,Math.max(.75,1200/innerWidth));this.w=this.cw=innerWidth;this.h=this.ch=innerHeight;this.canvas.width=Math.round(this.w*d);this.canvas.height=Math.round(this.h*d);this.gl.viewport(0,0,this.canvas.width,this.canvas.height);this.gl.uniform2f(this.res,this.w,this.h);this.scale=Math.min(this.h/720,this.w/850);this.scale=Math.max(minScale(),this.scale)}
// Draws into a tiny canvas that CSS enlarges by a whole number of device pixels. It is centred, and at least one art pixel larger than the window on every side.
resizePixel(){
 const dpr=devicePixelRatio||1,st=this.canvas.style;this.w=innerWidth;this.h=innerHeight
 const dw=Math.round(this.w*dpr),dh=Math.round(this.h*dpr),z=Math.max(1,Math.round(Math.max(minScale(),Math.min(this.h/720,this.w/850))*dpr*2))
 const vw=Math.ceil(dw/z/2)*2+2,vh=Math.ceil(dh/z/2)*2+2
 this.px=z/dpr;this.scale=this.px/2;this.cw=vw*this.px;this.ch=vh*this.px
 this.canvas.width=vw;this.canvas.height=vh;this.gl.viewport(0,0,vw,vh);this.gl.uniform2f(this.res,this.cw,this.ch)
 st.position='absolute';st.width=this.cw+'px';st.height=this.ch+'px';st.left=Math.round((dw-vw*z)/2)/dpr+'px';st.top=Math.round((dh-vh*z)/2)/dpr+'px'
}
snap(v){return Math.round(v/this.px)*this.px}
// 32 facings keep a sprite's pixels still between turns. Lightning keeps its exact angle so it still meets its targets.
facing(name,a){return name.startsWith('arc')?a:Math.round(a/TAU*32)/32*TAU}
// Lightning in pixel mode: a jagged line of small square blocks, so it is never stretched. The crew's is gold, the storm wall's violet.
bolt(x0,y0,x1,y1,k,a,storm){
 const u=this.px,len=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/len,ny=(x1-x0)/len,segs=Math.max(2,Math.round(len/(12*u))),pts=[]
 for(let i=0;i<=segs;i++){const j=i&&i<segs?(field[(k*131+i*17+Math.floor(len))&65535]-.5)*14*u:0;pts.push([x0+(x1-x0)*i/segs+nx*j,y0+(y1-y0)*i/segs+ny*j])}
 for(const [size,step,r,g,b,al] of storm?[[6,5,.45,.3,1,.5],[2,1.5,.92,.98,1,1]]:[[6,5,1,.5,.12,.5],[2,1.5,1,.95,.7,1]])for(let i=1;i<pts.length;i++){
  const [ax,ay]=pts[i-1],[bx,by]=pts[i],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/(step*u)))
  for(let j=0;j<n;j++)this.quad('white',ax+(bx-ax)*j/n,ay+(by-ay)*j/n,size*u,size*u,0,r,g,b,al*a)
 }
}
begin(){this.n=0;if(this.px)this.mini.work?.(3);this.gl.clearColor(.016,.039,.086,1);this.gl.clear(this.gl.COLOR_BUFFER_BIT)}
slice(name,u0,u1,x,y,w,h,r=1,g=1,b=1,a=1){
 if(this.n>=this.data.length-48)return
 const uv=cells[name],ua=uv[0]+(uv[2]-uv[0])*u0,ub=uv[0]+(uv[2]-uv[0])*u1,hw=w*.5,hh=h*.5,d=this.data
 let n=this.n
 for(let i=0;i<6;i++){
  let right=i===1||i===2||i===4,down=i===2||i>=4
  d[n++]=x+(right?hw:-hw);d[n++]=y+(down?hh:-hh);d[n++]=right?ub:ua;d[n++]=uv[down?3:1]
  d[n++]=r;d[n++]=g;d[n++]=b;d[n++]=a
 }
 this.n=n
}
part(name,v0,v1,x,y,w,h,angle=0,r=1,g=1,b=1,a=1){
 if(this.n>=this.data.length-48)return
 let uv=cells[name]
 if(this.px){
  x=this.snap(x);y=this.snap(y);angle=this.facing(name,angle)
  const m=this.mini[name];if(m){const q=m.tiles[0],f=m.n*2/m.size;this.mini.bake(q);uv=q.uv;w*=f;h*=f}
 }
 const va=uv[1]+(uv[3]-uv[1])*v0,vb=uv[1]+(uv[3]-uv[1])*v1,cs=cos(angle)*.5,sn=sin(angle)*.5,d=this.data
 let n=this.n
 for(let i=0;i<6;i++){
  let right=i===1||i===2||i===4,down=i===2||i>=4,u=right?w:-w,v=down?h:-h
  d[n++]=x+u*cs-v*sn;d[n++]=y+u*sn+v*cs;d[n++]=uv[right?2:0];d[n++]=down?vb:va
  d[n++]=r;d[n++]=g;d[n++]=b;d[n++]=a
 }
 this.n=n
}
quad(name,x,y,w,h,angle=0,r=1,g=1,b=1,a=1){
 if(this.n>=this.data.length-48)return
 let uv=cells[name]
 if(this.px){
  x=this.snap(x);y=this.snap(y)
  const q=this.mini.pick?.(name,w/this.scale,h/this.scale,angle)
  if(q===null)return
  if(q){uv=q.uv;w=h=q.n*this.px*this.mini.k;angle=0
  }else angle=this.facing(name,angle)
 }
 const cs=cos(angle)*.5,sn=sin(angle)*.5,d=this.data
 let n=this.n
 for(let i=0;i<6;i++){
  let right=i===1||i===2||i===4,down=i===2||i>=4,u=right?w:-w,v=down?h:-h
  d[n++]=x+u*cs-v*sn;d[n++]=y+u*sn+v*cs;d[n++]=uv[right?2:0];d[n++]=uv[down?3:1]
  d[n++]=r;d[n++]=g;d[n++]=b;d[n++]=a
 }
 this.n=n
}
end(){let gl=this.gl;gl.bufferSubData(gl.ARRAY_BUFFER,0,this.data.subarray(0,this.n));gl.drawArrays(gl.TRIANGLES,0,this.n/8)}
// Level 2's water: still depths, two layers of drifting scum, streaks sucked down the spiral toward the drain, and rain rings.
drowned(T,ox,oy,sc,w,h,t){
 const gl=this.gl
 if(!this.water){const tex=this.water=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paintWater());for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
 this.flush();gl.bindTexture(gl.TEXTURE_2D,this.water)
 const size=512*sc,d=this.data
 const layer=(u,dx,dy,a)=>{dx=Math.round(dx/2)*2*sc;dy=Math.round(dy/2)*2*sc;for(let X=((ox+dx)%size+size)%size-size;X<w;X+=size)for(let Y=((oy+dy)%size+size)%size-size;Y<h;Y+=size){if(this.n>=d.length-48)return;for(let i=0;i<6;i++){const right=i===1||i===2||i===4,down=i===2||i>=4;let n=this.n;d[n++]=X+(right?size:0);d[n++]=Y+(down?size:0);d[n++]=u+(right?.5:0);d[n++]=down?1:0;d[n++]=1;d[n++]=1;d[n++]=1;d[n++]=a;this.n=n}}}
 layer(0,0,0,1);layer(.5,t*14,t*5+Math.sin(t*.7)*12,.6);layer(.5,-t*9+256,t*11+Math.sin(t*.9+2)*12+128,.35)
 gl.uniform1f(this.plain,1);this.flush();gl.uniform1f(this.plain,0);gl.bindTexture(gl.TEXTURE_2D,this.atlasTex)
 const dot=(x,y,c,a)=>this.quad('white',Math.round(x/2)*2*sc+ox,Math.round(y/2)*2*sc+oy,4*sc,4*sc,0,c[0],c[1],c[2],a)
 const GW=132,GH=108
 for(let i=Math.floor(-ox/sc/GW)-1;i<(w-ox)/sc/GW+1;i++)for(let j=Math.floor(-oy/sc/GH)-1;j<(h-oy)/sc/GH+1;j++){
  const q=bits(i,j),q2=bits(j+31,i-17),life=(t*(.32+q*.2)+q2*7)%1
  let x=(i+bits(i+5,j))*GW,y=(j+bits(i,j+9))*GH
  if(Math.hypot(x,y)>WORLD_RADIUS-90||T.depth(x,y)<40)continue
  if(q<.6){
   // A current streak: slides along the spiral arm, curving as it goes, and fades in and out.
   const fade=Math.sin(life*Math.PI),len=9+Math.floor(q2*9)
   const r=Math.hypot(x,y)||1,a0=Math.atan2(y,x),flow=(life-.5)*90
   for(let k=0;k<len;k++){const back=flow-k*4,rr=Math.max(20,r-back*.5),a=a0-back*.85/r+Math.sin(k*.55+t*3+q*20)*3/r;dot(Math.cos(a)*rr,Math.sin(a)*rr,k<3?[.76,1,.66]:[.34,.72,.46],fade*(k<3?.85:.6)*(1-k/len*.6))}
  }else if(life<.55){
   // A raindrop: a flat ring that opens and thins out.
   const u=life/.55,rad=3+u*(14+q2*12),n=Math.max(8,Math.round(rad))
   for(let k=0;k<n;k++){if(u>.6&&(k&1))continue;const a=k/n*TAU;dot(x+Math.cos(a)*rad,y+Math.sin(a)*rad*.55,[.72,.96,.74],(1-u)*.8)}
   if(u<.2)dot(x,y-4,[1,1,.9],.9)
  }
 }
}
// Level 2's hazards and creatures, from their own sheet. Body coils go down first, then small foes, then the Undertow's head.
deepLayer(s,ox,oy,sc,w,h,t){
 const gl=this.gl,pixel=this.px,d=this.data
 if(!this.deepTex){const tex=this.deepTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2048,4096,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
  this.deepPick=this.mini.deep((img,x,y)=>{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,img)})}
 this.flush();gl.bindTexture(gl.TEXTURE_2D,this.deepTex);gl.uniform1f(this.plain,1)
 const put=(name,x,y,frame=0,state=0,angle=0,c=[1,1,1],a=1,lift=0)=>{
  let X=x*sc+ox,Y=(y-lift)*sc+oy;if(X<-200*sc||X>w+200*sc||Y<-200*sc||Y>h+200*sc||this.n>=d.length-48)return
  const q=this.deepPick(name,frame,state,angle);if(!q)return
  const z=q.n*2*sc;X=Math.round(X/(2*sc))*2*sc;Y=Math.round(Y/(2*sc))*2*sc
  for(let i=0;i<6;i++){const right=i===1||i===2||i===4,down=i===2||i>=4;let n=this.n;d[n++]=X+(right?z/2:-z/2);d[n++]=Y+(down?z/2:-z/2);d[n++]=q.uv[right?2:0];d[n++]=q.uv[down?3:1];d[n++]=c[0];d[n++]=c[1];d[n++]=c[2];d[n++]=a;this.n=n}}
 for(const o of s.hazards||[]){const f=t*1.3+o.id*.37,blink=Math.floor(t*6+o.id)&1
  if(o.kind==='sting')put('sting',o.x,o.y,f,0,0,[1,1,1],Math.min(1,o.t/o.max*3)*.8)
  else if(o.kind==='pearl')put('orb',o.x,o.y)
  else if(o.kind==='rib')put('rib',o.x,o.y,0,0,o.id*2.4,[1,1,1],o.t/o.max<.2&&blink?.4:1)}
 const order=e=>e.type==='coil'?0:e.type==='undertow'?2:1
 // Loops per second while swimming, and how often an antic comes round (seconds).
 const PACE={glass:2.6,pike:1.5,roller:1.6,lurker:.5,jelly:.8,jellyling:1.2,lobber:.8,shield:1.1,lamprey:2,marrow:.9,pearl:.45,undertow:.8,coil:1.1}
 const EVERY={glass:5,pike:4.5,roller:5.5,lurker:4,jelly:5,jellyling:4,lobber:5,shield:6,lamprey:4.5,marrow:7,pearl:6,undertow:8}
 const bubble=(x,y,k,size=1)=>{if(size)put('bubble',x+Math.sin(k*9)*3,y-k*24,0,0,0,[1,1,1],(1-k)*.9)}
 for(const e of s.enemies.filter(e=>e.deep&&!e.dead&&e.state!==4&&!e.under).sort((a,b)=>order(a)-order(b)||b.id-a.id)){
  let state=e.state||0,phase=t*(PACE[e.type]||1)*(state===2?2.2:state===3?.4:1)+e.id*.173,x=e.x,y=e.y,angle=e.angle,lift=0
  const every=EVERY[e.type],clock=every?(t+e.id*1.71)%every:9,antic=state===0&&clock<1.2&&!iced(e),u=clock/1.2
  if(antic){state=5;phase=u*.999}
  if(iced(e))phase=e.id*.173
  if(e.type==='coil')phase=t*1.1-e.id*.09
  // How each one carries itself.
  // A waiting lurker lies flat on the nearest rock, facing out from it.
  if(e.type==='lurker'&&(!e.state||antic)&&s.terrain){const T=s.terrain,gx=T.depth(e.x+16,e.y)-T.depth(e.x-16,e.y),gy=T.depth(e.x,e.y+16)-T.depth(e.x,e.y-16),m=Math.hypot(gx,gy),d=T.depth(e.x,e.y);if(m&&d<48){angle=Math.atan2(gy,gx);x+=gx/m*(14-d);y+=gy/m*(14-d)}}
  if(e.type==='glass'){if(antic)angle+=u*TAU;lift=Math.sin(t*5+e.id)*2}
  else if(e.type==='pike'){if(!state)angle+=Math.sin(t*3+e.id)*.12}
  else if(e.type==='roller'){if(e.state===2)lift=Math.abs(Math.sin(t*11+e.id))*5;else if(antic)angle+=Math.sin(u*TAU*3)*.45}
  else if(e.type==='jelly'||e.type==='jellyling'){lift=Math.sin(t*(e.type==='jelly'?5:7.5)+e.id)*3+(antic?Math.sin(u*Math.PI)*9:0)}
  else if(e.type==='lobber')lift=Math.sin(t*2+e.id)*3
  else if(e.type==='shield'){if(antic)lift=Math.abs(Math.sin(u*TAU*2))*5}
  else if(e.type==='lamprey'){if(antic&&e.latch===undefined)angle+=u*TAU;else if(!state)angle+=Math.sin(t*8+e.id)*.25}
  else if(e.type==='pearl')lift=Math.sin(t*1.4)*2
  if(e.state===1){x+=Math.sin(t*40+e.id)*2}
  if(e.state===3&&e.type!=='lurker')angle+=Math.sin(t*9+e.id)*.3
  const c=e.hit>0?[1.7,1.7,1.9]:iced(e)?[.55,.85,1]:e.state===3?[.7,.7,.85]:[1,1,1]
  // A charge leaves ghosts of itself and a froth of bubbles behind.
  if(e.state===2&&(e.type==='pike'||e.type==='marrow'||e.type==='roller'))for(let i=3;i;i--){const back=i*(e.r*.7+6),bx=x-Math.cos(angle)*back,by=y-Math.sin(angle)*back;put(e.type,bx,by,phase-i*.12,state,angle,[.6,1,.9],.34-i*.08,lift);bubble(bx,by,(t*3+i*.33+e.id)%1)}
   put(e.type,x,y,phase,state,angle,c,e.type==='glass'?.88:1,lift)
  if(e.type==='jelly'&&antic||e.type==='pearl'&&e.state!==1&&clock<3)for(let i=0;i<4;i++)bubble(x+(i-1.5)*9,y-e.r*.5,(t*1.4+i*.27)%1)
  if(e.type==='marrow'&&antic)for(let i=0;i<5;i++)bubble(x+Math.cos(angle)*58+(i-2)*7,y+Math.sin(angle)*58,(t*2+i*.21)%1)
  if(e.type==='undertow'&&antic)for(let i=0;i<14;i++){const a=angle+(i/14-.5)*2.2,d=60+u*70;put('bubble',x+Math.cos(a)*d,y+Math.sin(a)*d,0,0,0,[1,1,1],1-u)}
  if((e.type==='glass'||e.type==='pike'||e.type==='lamprey')&&(e.id+Math.floor(t*2))%11===0)bubble(x+Math.cos(angle)*e.r,y+Math.sin(angle)*e.r,(t*2)%1)
  if(e.state===3&&e.type!=='lurker')for(let i=0;i<3;i++){const a=t*5+i*TAU/3;put('orb',x+Math.cos(a)*(e.r*.8+4),y-e.r+Math.sin(a)*5,0,0,0,[.7,.95,1])}}
 this.flush();gl.uniform1f(this.plain,0);gl.bindTexture(gl.TEXTURE_2D,this.atlasTex)
}
// Draws the seabed chunks in view, painting any that are new. Sixty-four of them fit one 2048 texture; the least recently seen is replaced.
seabed(T,ox,oy,sc,w,h){this.chunks(T,()=>{const set=bakeMini(()=>{}),props=strew(T),images=set.props.map(([n,art])=>set.prop(n,art));return(cx,cy)=>paintChunk(T,cx,cy,props,images)},ox,oy,sc,w,h)}
// key says which world the painted chunks belong to; make() returns the painter for it.
chunks(key,make,ox,oy,sc,w,h,c=[1,1,1]){
 const gl=this.gl;this.flush()
 if(!this.ground){const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2048,2048,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);this.ground={tex}}
 const G=this.ground
 if(G.key!==key)Object.assign(G,{key,slots:new Map(),stamp:0,job:null,paint:make()})
 G.stamp++;this.flush();gl.bindTexture(gl.TEXTURE_2D,G.tex)
 // A painter returns a finished image, or steps through one a strip at a time. With one=true only the next strip is painted.
 const load=(cx,cy,one)=>{const key=cx+','+cy;let q=G.slots.get(key)
  if(!q){let img=G.job?.key===key?G.job.img:G.paint(cx,cy);if(img.next){const job=img;let v;do v=job.next();while(!v.done&&!one);if(!v.done){G.job={key,img:job};return}G.job=null;img=v.value}
   let i=G.slots.size;if(i>=64){let old,at=1e18;for(const [k,v] of G.slots)if(v.seen<at){at=v.seen;old=k}i=G.slots.get(old).i;G.slots.delete(old)}
   G.slots.set(key,q={i,seen:0});gl.texSubImage2D(gl.TEXTURE_2D,0,(i%8)*CHUNK,(i>>3)*CHUNK,gl.RGBA,gl.UNSIGNED_BYTE,img)}
  q.seen=G.stamp;return q}
 const ax=Math.floor(-ox/sc/WSPAN),bx=Math.floor((w-ox)/sc/WSPAN),ay=Math.floor(-oy/sc/WSPAN),by=Math.floor((h-oy)/sc/WSPAN),size=WSPAN*sc,d=this.data
 for(let cx=ax;cx<=bx;cx++)for(let cy=ay;cy<=by;cy++){const q=load(cx,cy),u=(q.i%8)/8,v=(q.i>>3)/8,X=cx*size+ox,Y=cy*size+oy
  if(this.n>=d.length-48)break
  for(let i=0;i<6;i++){const right=i===1||i===2||i===4,down=i===2||i>=4;let n=this.n;d[n++]=X+(right?size:0);d[n++]=Y+(down?size:0);d[n++]=u+(right?.125:0);d[n++]=v+(down?.125:0);d[n++]=c[0];d[n++]=c[1];d[n++]=c[2];d[n++]=1;this.n=n}}
 gl.uniform1f(this.plain,1);this.flush();gl.uniform1f(this.plain,0)
 // One chunk a frame is painted ahead of the view, so sailing on does not stutter.
 ahead:for(let cx=ax-1;cx<=bx+1;cx++)for(let cy=ay-1;cy<=by+1;cy++)if(!G.slots.has(cx+','+cy)){load(cx,cy,true);break ahead}
 gl.bindTexture(gl.TEXTURE_2D,this.atlasTex)
}
flush(){if(this.n)this.end();this.n=0}
// Draws whichever hidden sights are in view. Quarter turns and mirrors only, so their pixels stay whole.
sights(H,ox,oy,sc,w,h,t,Q,c){
 const seen=p=>p&&Math.abs(p.x*sc+ox-w/2)<w/2+260*sc&&Math.abs(p.y*sc+oy-h/2)<h/2+260*sc
 if(![H.rex,H.man,H.pool,H.church,H.room].some(seen))return
 const gl=this.gl,d=this.data,splash=[];this.flush()
 if(!this.eggTex){this.eggTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.eggTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paintEggs());for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
 gl.bindTexture(gl.TEXTURE_2D,this.eggTex)
 // x is the middle of the picture and y its foot. turn counts quarter turns.
 const put=(name,x,y,flip=false,turn=0)=>{if(this.n>=d.length-48)return
  const [l,v,n,k]=EGG[name],X=Math.round(x/2-n/2)*2*sc+ox,Y=Math.round(y/2-k)*2*sc+oy
  for(let i=0;i<6;i++){const right=i===1||i===2||i===4,down=i===2||i>=4;let a=right?1:0,b=down?1:0;for(let q=((turn%4)+4)%4;q;q--)[a,b]=[b,1-a];if(flip)a=1-a
   let z=this.n;d[z++]=X+(right?n*2*sc:0);d[z++]=Y+(down?k*2*sc:0);d[z++]=(l+a*n)/256;d[z++]=(v+b*k)/128;d[z++]=c[0];d[z++]=c[1];d[z++]=c[2];d[z++]=1;this.n=z}}
 if(seen(H.room)){
  // at() places a piece by its top left corner, counted in art pixels from the room's.
  const at=(name,i,j)=>{const [,,n,k]=EGG[name];put(name,H.room.x+(i+n/2-26)*2,H.room.y+(j+k-18)*2)}
  at('shadeR',46,4);at('room',0,0)
  for(let i=0;i<9;i++)at((i+Math.floor(t*3))%3?'lampG':'lampW',9+i*4,3)
  const [X,Y]=[[38,17],[40,16],[43,17],[41,19]][Math.floor(t*8)%4];at('lampc',X,Y)
  for(let i=0;i<2;i++){const u=(t*.5+i/2)%1;at(i?'noteR':'noteD',44+i*3,Math.round(17-u*12))}
  const [pose,step,hop]=DANCE[Math.floor(t/.32)%DANCE.length];at('girl'+pose,21+step,21-hop)}
 if(seen(H.church))put('church',H.church.x,H.church.y+52)
 if(seen(H.man))put(t%7<1.4&&Math.floor(t*5)&1?'man1':'man0',H.man.x,H.man.y)
 if(seen(H.rex)){
  // Stomp across, stop for a look, turn round and stomp back.
  const walk=6,rest=1.3,lap=(t%(2*(walk+rest))),back=lap>=walk+rest,u=back?lap-walk-rest:lap,going=u<walk,x=-130+260*Math.min(1,u/walk),f=going?Math.floor(t*6)%4:1
  put('rex'+f,H.rex.x+(back?-x:x),H.rex.y-(going?(f&1)*2:Math.sin((u-walk)/rest*Math.PI)>.5?2:0),back)}
 if(seen(H.pool))for(let g=0;g<2;g++){
  const o=H.pool,side=g?-1:1,flip=side<0,foot=o.y+12,deck=foot-28,X=v=>o.x+side*v,start=o.r-6,tip=start+42,land=tip+38,water=foot+12,u=(t+g*4.3)%8.6
  const man=(k,v,y,turn=0)=>put(k+g,X(v),y,flip,side*turn),ring=(age,size)=>-size*Math.cos(age*24)*Math.exp(-age*4)
  // Walk out, two bounces, a last hard press, then the dive. [begins, press, jump time, jump height, bend]
  let bend=0,rise=0,pose='stand',walk=Math.min(1,u)
  if(u<1)bend=walk*walk
  else if(u<3)for(const [from,press,air,high,deep] of [[1,.3,.4,12,2.4],[1.7,.34,.5,22,3.4],[2.54,.46,9,0,4.4]]){const v=u-from;if(v<0)break
   if(v<press){bend=Math.sin(v/press*Math.PI)*deep;rise=0;pose='stand'}else{bend=ring(v-press,2);rise=Math.sin(Math.min(1,(v-press)/air)*Math.PI)*high;pose='up'}}
  else bend=ring(u-3,2.4)
  bend=Math.max(-2,Math.min(4,Math.round(bend)))
  put('board'+bend,X(start+18),foot,flip)
  if(u<3){const v=start+(tip-start)*walk;man(pose,v,deck-rise+(rise?0:2*Math.round(bend*sag((v-start+14)/2))))}
  else if(u<4.6){const q=(u-3)/1.6,y=deck+(water-4-deck)*q-4*66*q*(1-q)+q*6,v=tip+(land-tip)*q,spin=Math.max(0,Math.min(1,(q-.06)/.82))
   // Both go in hands first. Red: reverse three and a half, tucked, spinning back towards the board.
   if(!g){const n=Math.floor(spin*14);man(n<1||n>12?'up':'tuck',v,y,-n)}
   // Blue: front two and a half with two twists, body straight, then arms out for the water.
   else man(spin>=.8||!spin?'up':['front','side','back','turned'][Math.floor(spin/.8*8)%4],v,y,Math.floor(spin*10))}
  else if(u<7.1){if(u<5.15)splash.push([X(land),water-4,(u-4.6)/.55]);if(u>5){const q=(u-5)/2.1;man('swim',land+(start+14-land)*q,water+6+Math.round(Math.sin(u*7))*2)}}
  else if(u<7.9)man('up',start+4,foot+(deck-foot)*(u-7.1)/.8)
  else man(Math.floor(u*8)&1?'up':'stand',start,deck)}
 gl.uniform1f(this.plain,1);this.flush();gl.uniform1f(this.plain,0);gl.bindTexture(gl.TEXTURE_2D,this.atlasTex)
 for(const [x,y,q] of splash)Q('spray'+Math.min(7,Math.floor(q*8)),x,y,64,64,0,...SEA,1-q*.4)
}
stormWall(w,h,t){const gl=this.gl,d=this.data;this.flush();for(let i=0;i<6;i++){const right=i===1||i===2||i===4,down=i===2||i>=4;let n=this.n;d[n++]=right?w:0;d[n++]=down?h:0;d[n++]=0;d[n++]=0;d[n++]=1;d[n++]=1;d[n++]=1;d[n++]=1;this.n=n}gl.uniform1f(this.plain,2);gl.uniform1f(this.stormTime,t%600);this.flush();gl.uniform1f(this.plain,0)}
draw(s,time){
 this.begin()
 if(!this.ships)this.ships=new WeakMap()
 if(!this.wins)this.wins=new WeakMap()
 let p=s.p,sc=this.scale,w=this.cw,h=this.ch,T=s.terrain,m=T?Math.max(.3,s.weather):s.weather,t=s.t||time,k=Math.floor(t*10)%8
 let win=this.wins.get(s);if(!win)this.wins.set(s,win={kx:p.x,ky:p.y-120,at:0})
 for(let e of s.enemies)if(e.type==='kraken'){win.kx=e.x;win.ky=e.y}
 if(s.krakenPos){win.kx=s.krakenPos[0];win.ky=s.krakenPos[1]}
 if(s.bossKilled&&!win.at)win.at=time
 // The boss dies at once (winEl); the fireworks wait until the bounty is in (partyEl).
 const winEl=s.bossKilled?Math.max(0,time-win.at):-1
 if(winEl>1.3&&!(s.spoils>0)&&!win.done)win.done=time
 const partyEl=win.done?time-win.done:-1
 if(winEl>1.1)m*=Math.max(0,1-(winEl-1.1)/1.2)
 let camX=p.x,camY=p.y,pst=this.ships.get(p)
 if(p.dead&&pst&&!pst.dead){pst.dead=true;pst.sunkAt=time}
 const mySink=p.dead&&pst?time-pst.sunkAt:-1
 if(mySink>=0&&mySink<1.1){
  let sh=Math.max(0,1-mySink/.38)*11+(mySink>.46?Math.max(0,1-(mySink-.46)/.44)*13:0)
  camX+=sin(time*57)*sh;camY+=cos(time*63)*sh
 }
 if(winEl>=0){
  if(Math.hypot(win.kx-p.x,win.ky-p.y)<950){
   const sm=u=>u*u*(3-2*u),pIn=sm(Math.min(1,winEl/.35)),pOut=winEl<1.6?1:sm(Math.max(0,1-(winEl-1.6)/.7)),pan=.55*pIn*pOut
   camX+=(win.kx-p.x)*pan;camY+=(win.ky-p.y)*pan
  }
  if(winEl>1.25&&winEl<1.8){let sh=(1-(winEl-1.25)/.55)**2*15;camX+=sin(time*61)*sh;camY+=cos(time*53)*sh}
 }
 let ox=w/2-camX*sc,oy=h/2-camY*sc
 if(this.px){ox=this.snap(ox);oy=this.snap(oy)}
 this.gl.uniform4f(this.rimLoc,ox,oy,sc,WORLD_RADIUS)
 const Q=(name,x,y,u,v,ang=0,r=1,g=1,b=1,a=1)=>{
 let X=x*sc+ox,Y=y*sc+oy,rad=Math.max(u,v)*sc
 if(X<-rad||X>w+rad||Y<-rad||Y>h+rad)return
 this.quad(name,X,Y,u*sc,v*sc,ang,r,g,b,a)}
 const P=(name,v0,v1,x,y,u,v,ang=0,r=1,g=1,b=1,a=1)=>{
 let X=x*sc+ox,Y=y*sc+oy,rad=Math.max(u,v)*sc
 if(X<-rad||X>w+rad||Y<-rad||Y>h+rad)return
 this.part(name,v0,v1,X,Y,u*sc,v*sc,ang,r,g,b,a)}
 // A big ring made of small sprites, so it can grow without stretching one picture.
 const halo=(name,x,y,rad,size,r,g,b,a,turn=0)=>{if(rad<=0)return;const n=Math.max(8,Math.round(rad*TAU/26));for(let i=0;i<n;i++){const z=turn+i*TAU/n;Q(name,x+cos(z)*rad,y+sin(z)*rad,size,size,z+Math.PI/2,r,g,b,a)}}
 // Crisp 1:1 parallax starry cosmos beneath the world edge whenever the rim is near the screen.
 if(!T&&Math.hypot(camX,camY)>WORLD_RADIUS-Math.hypot(w,h)/sc-280){
  const px=ox*.35+w*.325,py=oy*.35+h*.325,ts=1024*sc
  for(let sx=Math.floor(-px/ts)*ts;sx<w-px+ts;sx+=ts)
  for(let sy=Math.floor(-py/ts)*ts;sy<h-py+ts;sy+=ts)this.quad('cosmos',sx+px+ts*.5,sy+py+ts*.5,ts+.5,ts+.5,0)
 }
 if(T)this.drowned(T,ox,oy,sc,w,h,t)
 else for(let x=Math.floor(-ox/sc/1024)*1024;x<(w-ox)/sc;x+=1024)
 for(let y=Math.floor(-oy/sc/1024)*1024;y<(h-oy)/sc;y+=1024)if(Math.hypot(x+512,y+512)<WORLD_RADIUS+1024)Q('sea',x+512,y+512,1024.5,1024.5,0,1-m*.33,1-m*.43,1-m*.24)
 if(!T)for(let x=Math.floor(-ox/sc/106)-1;x<(w-ox)/sc/106+1;x++)
 for(let y=Math.floor(-oy/sc/76)-1;y<(h-oy)/sc/76+1;y++){
 let z=field[((x&255)<<8)+(y&255)],px=x*106+z*100+sin(t+z*58)*6,py=y*76+cos(z*76)*33+sin(t*1.3+z*34)*5,alpha=.5+.5*sin(t*1.8+z*67)
 if(Math.hypot(px,py)>WORLD_RADIUS-40)continue
 Q('ripple'+((k+Math.floor(z*8))%8),px,py,32+z*62,14+z*17,.08*sin(z*63),.78,1,1,(.08+alpha*.32)*(1-m*.44))
 if(z>.74&&alpha>.6)Q('shine',px,py,12,12,0,1,1,1,(alpha-.6)*1.9)}
 // Vertical pixel-locked waterfalls (+Y gravity, 4-unit/2-texel single-pixel steps, zero rotation or stretching) along the three southern flat-earth gaps.
 if(!T&&(h-oy)/sc>2400){
  const x0=Math.floor((-ox/sc-16)/4)*4,x1=Math.ceil(((w-ox)/sc+16)/4)*4,wfFrame='fall'+(Math.floor(t*9)%4)
  for(let wx=x0;wx<=x1;wx+=4){
   let cx=wx+2;if(Math.abs(cx)>=WORLD_RADIUS-20)continue
   let baseWy=Math.sqrt(WORLD_RADIUS*WORLD_RADIUS-cx*cx),a=Math.atan2(baseWy,cx)
   let gap=Math.max(.23-Math.abs(a-.75),.24-Math.abs(a-1.57),.23-Math.abs(a-2.39))
   if(gap<=-.022)continue
   let wf=Math.max(0,Math.min(1,(gap+.038)*24)),wob=Math.floor((sin(a*37)*5+sin(a*83)*3)*.5)*2,lim=WORLD_RADIUS+(1-wf)*60+wob
   if(Math.abs(cx)>=lim-4)continue
   let wy=Math.floor((Math.sqrt(lim*lim-cx*cx)-4)*.5)*2
   let X=cx*sc+ox,Y=(wy+128)*sc+oy
   if(Y<-150*sc||Y>h+150*sc)continue
   let slot=((wx>>2)&63)+64&63
   this.slice(wfFrame,slot/64,(slot+1)/64,X,Y,4.15*sc,256*sc,1-m*.28,1-m*.26,1-m*.12)
  }
 }
 if(T){
  this.seabed(T,ox,oy,sc,w,h)
  // The storm wall, surf breaking against it, and lightning inside it.
  if(Math.hypot(camX,camY)>WORLD_RADIUS-Math.hypot(w,h)/sc-200){const at=Math.atan2(camY,camX)
   this.stormWall(w,h,t)
   for(let i=-30;i<=30;i++){const n=Math.round(at*WORLD_RADIUS/90)+i,a=n*90/WORLD_RADIUS,beat=(t*1.3+field[n&65535]*5)%1,rr=WORLD_RADIUS-20-beat*34;Q('spray'+Math.min(7,Math.floor(beat*8)),cos(a)*rr,sin(a)*rr,90,90,a,...SEA,1-beat)}
   const cycle=Math.floor(t*1.7),flash=(t*1.7)%1
   if(flash<.3){const a=at+(field[cycle&65535]-.5)*.3,far=WORLD_RADIUS+60,end=far+160+field[(cycle*7)&65535]*140;if(this.px)this.bolt(cos(a)*far*sc+ox,sin(a)*far*sc+oy,cos(a+.02)*end*sc+ox,sin(a+.02)*end*sc+oy,cycle,1-flash*3,true);Q('shine',cos(a)*far,sin(a)*far,140,140,0,.7,.7,1,.8-flash*2)}}
 }
 for(let o of s.obstacles){let r=o.r;Q('lagoon',o.x,o.y,r*4.4,r*4.4,0,1,1,1,1-m*.58)}
 const outer=o=>Math.hypot(o.x,o.y)>WORLD_RADIUS+30
 for(let o of s.obstacles){if(outer(o))continue;let r=o.r,d=r*2.42,surf=r*(2.49+.105*sin(t*2+o.x));if(this.px)Q('shore'+o.style,o.x,o.y,d+14,d+14,0,.77,1,1,.28+.22*sin(t*2+o.x));else Q('shore'+o.style,o.x,o.y,surf,surf,0,.77,1,1,.44);Q('shore'+o.style,o.x,o.y,d,d,0,1-m*.3,1-m*.28,1-m*.1)}
 for(let o of s.obstacles){if(outer(o))continue;let d=o.r*2.42;Q('beach'+o.style,o.x,o.y,d,d,0,1-m*.3,1-m*.28,1-m*.1)}
 if(!T&&Math.hypot(camX,camY)>WORLD_RADIUS-Math.hypot(w,h)/sc-280)this.chunks(s.obstacles,()=>{const ring=s.obstacles.filter(o=>Math.hypot(o.x,o.y)>WORLD_RADIUS-60);return(cx,cy)=>paintRim(cx,cy,ring)},ox,oy,sc,w,h,[1-m*.3,1-m*.28,1-m*.1])
 // Spray leaps where the falls meet the mist.
 if(!T&&(h-oy)/sc>2400)for(let i=Math.floor(-ox/sc/46)-1;i<(w-ox)/sc/46+1;i++){const x=i*46+field[i&65535]*30,y=Math.sqrt(Math.max(0,WORLD_RADIUS**2-x*x)),beat=(t*.9+field[(i*7)&65535])%1;if(y&&gapAt(Math.atan2(y,x))>.03)Q('spray'+Math.min(7,Math.floor(beat*8)),x,y+172+field[(i*3)&65535]*22-beat*14,64,64,0,...SEA,1-beat*.7)}
 const nooks=T?roomSpot(T):hideouts(s.obstacles)
 if(!T)for(const o of thicket(s.obstacles))if(!cleared(o,nooks))Q('canopy'+o.style,o.x,o.y,o.r*2.42,o.r*2.42,0,1-m*.3,1-m*.28,1-m*.1)
 for(let o of s.obstacles){if(nooks&&cleared(o,nooks))continue;let d=o.r*2.42;Q('canopy'+o.style,o.x,o.y,d,d,0,1-m*.3,1-m*.28,1-m*.1)}
 this.sights(nooks,ox,oy,sc,w,h,t,Q,[1-m*.3,1-m*.28,1-m*.1])
 for(let l of s.loot){let f=sin(time*5+l.phase),sz=l.heal?30:l.value>4?19:14;Q(l.heal?'crate':'coin',l.x,l.y+f*1.5,sz*(l.heal?1:.77+.23*f),sz);if(f>.95)Q('shine',l.x+3,l.y-2,9,9)}
 // A captain's find bobs inside its ring. Gold segments fill clockwise from the top while the ship stays inside.
 for(const o of s.finds||[]){const done=o.held/FINDS.hold,N=44,bob=2*Math.round(sin(t*2.2)*1.5);for(let i=0;i<N;i++){const a=(i+.5)/N*TAU-Math.PI/2,full=i/N<done;Q('dash',o.x+cos(a)*FINDS.ring,o.y+sin(a)*FINDS.ring,full?20:15,full?24:12,a+Math.PI/2,1,full?.8:.76,full?.25:.4,full?1:.6+.25*sin(t*4))}
  Q('surge',o.x,o.y,96,96,t*.6,...WARM,.45);Q('shine',o.x,o.y+bob,78+8*sin(t*3),78+8*sin(t*3),0,1,.8,.35,.55);Q(o.id,o.x,o.y+bob,o.id==='conch'?54:46,o.id==='conch'?54:46)}
 for(let b of s.mines){Q('barrel',b.x,b.y,31,31,.1*sin(t*4));Q('shine',b.x,b.y-9,12,12,0,1,.55,.1,.75)}
 if(T)this.deepLayer(s,ox,oy,sc,w,h,t)
 for(let e of s.enemies){if(e.deep)continue;
 let ex=e.x,ey=e.y, ship=e.type==='skiff'||e.type==='ghost'||e.type==='flagship',boss=e.type==='kraken',size=e.r*(ship?2.6:2.35),a=boss?0:e.angle+Math.PI/2,f=Math.floor(t*(ship?6:12)+e.phase*3),ea=1
 if(iced(e)){Q(e.type+(ship?'_0':'0'),ex,ey,size,size,a,.8,1.2,1.5);const d=Math.min(44,size+8);Q('bubble',ex,ey,d,d,0,.5,.92,1,.9);if((e.id+Math.floor(t*6))%9===0)Q('shine',ex-size*.2,ey-size*.2,14,14);continue}
 if(winEl>1.25){let bu=Math.min(1,(winEl-1.25)/1.05);if(bu>=1)continue;let dx=ex-win.kx,dy=ey-win.ky,d=Math.hypot(dx,dy)||1;ex+=dx/d*bu*420;ey+=dy/d*bu*420;a+=bu*11;size*=1-bu*.45;ea=1-bu}
 if(e.type==='flagship')Q('surge',ex,ey,490,490,-t*1.2,...COOL,(.22+.05*sin(t*3))*ea)
 if(ship||e.type==='shark'||e.type==='manta'||(e.type==='hermit'&&e.charge>0))Q('foam'+(f%8),ex-cos(e.angle)*e.r,ey-sin(e.angle)*e.r,size,size,a,1,1,1,(e.charge>0?.85:.46)*ea)
 if(e.scared>0){Q(e.type+(ship?'_'+(f%4):f%8),ex+2*Math.round(sin(t*30+e.id)),ey,size,size,a,.8,.95,1.15,.85);continue}
 if(e.type==='fish'){
  // Stagger dives, and keep nearby threats at the surface.
  const depth=(.5+.5*sin(t*(3.4+.35*cos(e.phase))+e.phase))*Math.min(1,Math.max(0,(s.players.reduce((d,q)=>q.dead?d:Math.min(d,Math.hypot(ex-q.x,ey-q.y)),1e9)-55)/80))
  const sub=depth*depth
  Q('fish'+(f%8),ex,ey,size,size,a,e.hit?1.7:1-.74*sub,e.hit?1.7:1,e.hit?1.9:1,(1-.42*sub)*ea)
  if(sub>.18)Q('fin',ex,ey,size*1.15,size*1.15,a,1,1,1,Math.min(1,sub*1.65)*ea)
  if(depth>.24&&depth<.68)Q('ripple'+(f%8),ex,ey,25,16,0,1,1,1,.62*sin((depth-.24)*7.14)*ea)
 }else Q(e.type+(ship?'_'+(f%4):f%8),ex,ey,size,size,a,...(e.hit?[1.7,1.7,1.9]:[1,1,1]),(e.type==='ghost'||e.type==='flagship'?.88+.1*sin(t*4+e.phase):1)*ea)
 if(e.hit)Q('shine',ex,ey,size*.75,size*.75,t,1,.75,.42,e.hit*9*ea)}
 for(let e of s.effects){let f=e.life/e.max,u=1-f,x=e.x,y=e.y,r=e.r||24,foe=foeFx(e),tone=foe?COOL:WARM
 switch(e.kind){
 case 'bolt':{let dx=e.x2-x,dy=e.y2-y;if(this.px)this.bolt(x*sc+ox,y*sc+oy,e.x2*sc+ox,e.y2*sc+oy,k,Math.sqrt(f));else Q('arc'+k,x+dx/2,y+dy/2,Math.hypot(dx,dy)+4,34,Math.atan2(dy,dx),1,1,1,Math.sqrt(f));Q('shine',e.x2,e.y2,48*f,48*f,0,1,.9,.6);break}
 case 'wave':case 'slam':{let d=2.22*r*(1-f*f);Q('surge',x,y,d,d,t,...tone,Math.sqrt(f));Q('surge',x,y,d*.8,d*.8,-t,...tone,f);break}
 case 'warning':Q('warning',x,y,175,175,0,1,1,1,.8+.2*cos(t*22));break
 case 'explosion':{let d=2.2*r*(1-f*f*f);Q(foe?'fusecold':'fuse',x,y,d,d,u,1,1,1,Math.sqrt(f));Q('spray'+Math.min(7,Math.floor(u*8)),x,y,d*1.4,d*1.4,0,...tone);break}
 case 'keg':Q('barrel',x,y,31,31);Q('shine',x,y-9,f<.35?24:14,f<.35?24:14,0,1,.55,.1,k&1?1:.5);break
 case 'freeze':for(let j=0;j<3;j++)halo('shine',x,y,(u-j*.09)*700,18-j*4,1,.8,.4,f);break
 case 'dread':if(e.r)halo('dash',x,y,e.r*Math.min(1,u*3),14,1,.8,.3,f);for(let j=0;j<4;j++){const q=u*1.5-j*.17;if(q<1)halo('shine',x,y,q*640,j&1?36:20,1,j&1?.88:.7,j&1?.55:.25,(1-q)*.9)}break
 case 'shatter':for(let i=0;i<9;i++){const a=i*TAU/9+x,z=10+(r-10)*(1-f*f);Q('shine',x+cos(a)*z,y+sin(a)*z,20*f+6,20*f+6,0,1,.8,.4,Math.sqrt(f))}break
 case 'gild':for(let i=0;i<6;i++){const a=i*TAU/6+x,z=6+(r+10)*(1-f*f);Q('shine',x+cos(a)*z,y+sin(a)*z,20*f+6,20*f+6,0,1,.85,.3,Math.sqrt(f))}break
 case 'geyser':{const k=Math.min(7,Math.floor(u*8)),d=2.2*r*(1-f*f);Q('surge',x,y,d,d,t,...WARM,Math.sqrt(f));halo('spray'+k,x,y,r*(.3+.6*(1-f*f)),110,...WARM,Math.sqrt(f)*.9);if(u<.7)Q('spray'+Math.min(7,Math.floor(u*11)),x,y,220,220,0,...WARM,1);break}
 case 'fling':{const q=s.players[e.player];if(!q||q.dead)break;const z=flingRadius(u);halo('dash',q.x,q.y,z,10,1,.76,.4,.9,u*5);for(let i=0;i<8;i++){const a=u*5+i*TAU/8;Q('spray'+Math.floor(u*32+i)%8,q.x+cos(a-.16)*z,q.y+sin(a-.16)*z,80,80,0,...WARM,.8);for(let j=1;j<4;j++)Q('shine',q.x+cos(a-j*.13)*(z-j*3),q.y+sin(a-j*.13)*(z-j*3),26-j*5,26-j*5,0,1,.8,.4,1-j*.2);Q('anchor',q.x+cos(a)*z,q.y+sin(a)*z,35,35,a+Math.PI/2)}break}
 case 'lure':{const beat=.5+.5*sin(e.life*(e.life<1.2?26:8)),z=e.life<1.2?48:36;Q('whirlpool',x,y,168,168,-t*2,...WARM,.55);Q('surge',x,y,96+48*beat,96+48*beat,t,...WARM,.6);Q('bubble',x,y,40,40,0,...WARM);Q('shine',x,y,z+12*beat,z+12*beat,0,1,.82,.4);for(let i=0;i<3;i++){const a=t*3+i*TAU/3;Q('shine',x+cos(a)*34,y+sin(a)*34,12,12,0,1,.6,.35)}break}
 case 'flash':Q('shine',x,y,55*f,55*f,t,1,.8,.4);break
 case 'dash':break
 default:Q('spray'+Math.min(7,Math.floor(u*8)),x,y,r*3+15,r*3+15,x,...(foe?COOL:SEA),f)
 }}
 for(let b of s.shots){let a=Math.atan2(b.vy,b.vx),har=b.kind==='harpoon'
 if(!har){Q('trail',b.x-cos(a)*14,b.y-sin(a)*14,38,24,a,1,.88,.48);continue}
 // A swaying rope trails behind the spear, but never past the ship that threw it.
 let rope=76;for(const q of s.players)rope=Math.min(rope,Math.hypot(q.x-b.x,q.y-b.y)-14)
 for(let j=22;j<rope;j+=11){const w=sin(j*.09-time*14)*(j-22)*.07;Q('dash',b.x-cos(a)*j-sin(a)*w,b.y-sin(a)*j+cos(a)*w,10,10,a,.95,.78,.5)}
 Q('harpoon',b.x,b.y,42,20,a)}
 const many=s.players.length>1
 if(winEl>=1.25)this.krakenSurface(win.kx,win.ky,winEl-1.25,Q,time)
 for(const q of s.players)if(q!==p&&!q.gone)this.ship(q,s,Q,P,k,m,many,time,partyEl)
 this.ship(p,s,Q,P,k,m,many,time,partyEl)
 if(winEl>=0)this.krakenParty(win.kx,win.ky,camX,camY,p,s,winEl,partyEl,Q,time)
 if(m>.1)for(let i=0;i<120;i++)this.quad('white',((i*197+time*180)%w),((i*131+time*460)%h),Math.max(1,this.px),17,-.35,.57,.82,1,.28*m)
 this.end()
}
krakenSurface(kx,ky,pe,Q,time){
 if(pe<2.2){
  let u=Math.min(1,pe/.32),sz=330*(1-(1-u)**3),fade=pe<1?1:Math.max(0,1-(pe-1)/1.2)
  Q('inkblot',kx,ky,sz,sz,.4,1,1,1,fade*.92)
  Q('whirlpool',kx,ky,sz*.72,sz*.72,pe*3.2,.85,.35,1,fade*.65)
 }
 for(let [lag,clr,max] of [[0,[1,.32,.92],520],[.12,[1,.86,.32],640],[.24,[.32,.96,1],760]]){
  let u=(pe-lag)/.85;if(u>0&&u<1){let d=max*(1-(1-u)**3);Q('surge',kx,ky,d,d,time*(lag?.15:-1.5),...clr,(1-u)*.95)}
 }
}
krakenParty(kx,ky,camX,camY,p,s,el,party,Q,time){
 const bob=i=>party>.3?Math.abs(sin((party-.3)*6.2+i))*13:0
 // Beat 1: Knocked-out X_X Kraken swells up like an over-pressurized balloon while mini-explosions pop all over it.
 if(el<1.25){
  let u=el/1.25,swell=1+.58*u*u,sq=.13*sin(el*34),sz=148*swell,ang=sin(el*22)*.24+u*u*2.2,fl=.5+.5*sin(el*44*u)
  Q('whirlpool',kx,ky,210*swell,210*swell,-el*4,.9,.4,1,.55*u)
  if(s.level!==2)Q('kraken_ko'+(Math.floor(el*15)&1),kx+sin(el*65)*5*u,ky+cos(el*59)*5*u,sz*(1+sq),sz*(1-sq),ang,1,.55+.45*(1-u*fl),.8+.2*(1-u))
  for(let i=0;i<5;i++){let a=el*6.5+i*TAU/5;Q('shine',kx+cos(a)*56*swell,ky-52*swell+sin(a)*18,28,28,el*8,1,.9,.35,.95)}
  for(let i=0;i<11;i++){let start=i*.105,pu=(el-start)/.28;if(pu>0&&pu<1){let a=i*2.399,r=(24+(i%4)*18)*swell,px=kx+cos(a)*r,py=ky+sin(a)*r,d=82*(1-(1-pu)**3)
   Q('fuse',px,py,d,d,pu*3,1,.75,.95,1-pu);Q('shine',px,py,52*(1-pu),52*(1-pu),el*5,1,1,.6,1-pu)}}

 }else{
  const pe=el-1.25
  if(pe<.32){let u=pe/.32,d=250*(1-(1-u)**3);Q('fuse',kx,ky,d,d,u*2,1,.85,1,1-u);Q('shine',kx,ky,290*(1-u),290*(1-u),pe*4,1,.95,.7,1-u)}
  // 8 flying comical purple tentacles arcing across the sky and splashing into the sea.
  for(let i=0;s.level!==2&&i<8;i++){
   let dur=.92+(i%3)*.17,ta=i*TAU/8+.22,dist=175+(i%3)*58
   if(pe<dur){let u=pe/dur,tx=kx+cos(ta)*dist*u,ty=ky+sin(ta)*dist*u-4*u*(1-u)*(120+(i%2)*36)
    Q('tentacle',tx,ty,66,66,pe*(11-(i%2)*22)+i,1,1,1,1)
   }else if(pe<dur+.48){let su=(pe-dur)/.48,tx=kx+cos(ta)*dist,ty=ky+sin(ta)*dist
    Q('spray'+Math.min(7,Math.floor(su*8)),tx,ty,92,92,i,.8,.8,1,1-su);Q('ripple'+(Math.floor(time*10+i)%8),tx,ty,58*(.5+su),34*(.5+su),0,.95,.75,1,(1-su)*.85)}
  }
  // Giant comical rising bubbles where the Kraken sank.
  if(pe<2.2)for(let i=0;i<16;i++){
   let bu=(pe-i*.08)/.95;if(bu>0&&bu<1){let a=i*2.399,r=14+(i%5)*16,bx=kx+cos(a)*r+sin(pe*9+i)*6,by=ky+sin(a)*r*.6-bu*74,bs=(14+(i%4)*7)*(1+.25*bu)
    Q('bubble',bx,by,bs,bs,0,.65,.85,1,(1-bu)*.95)}
  }
  // Gleaming Sea-King Crown launches out of the explosion and crowns the victorious ship(s)!
  const cu=Math.min(1,pe/1.15)
  if(cu<1){
   let hop=bob(p.i),tx=p.x,ty=p.y-hop-(30+p.stage*9),cx=kx+(tx-kx)*cu,cy=ky+(ty-ky)*cu-4*cu*(1-cu)*155
   for(let j=1;j<5;j++){let u2=Math.max(0,cu-j*.035),sx=kx+(tx-kx)*u2,sy=ky+(ty-ky)*u2-4*u2*(1-u2)*155;Q('shine',sx,sy,24-j*4,24-j*4,pe*7,1,.9,.4,.85-j*.18)}
   Q('crown',cx,cy,42,42,(1-cu)*TAU*2,1,1,1,1)
  }else{
   for(const q of s.players){if(q.dead||q.gone)continue
    let hop=bob(q.i),cx=q.x,cy=q.y-hop-(30+q.stage*9)+sin(time*4+q.i)*2.5
    if(pe<1.6){let lu=(pe-1.15)/.45;Q('shine',cx,cy,78*(1-lu),78*(1-lu),time*5,1,.95,.45,1-lu)}
    Q('shine',cx,cy,46,46,time*1.8,1,.88,.35,.45+.15*sin(time*6));Q('crown',cx,cy,36,36,sin(time*3+q.i)*.1,1,1,1,1)}
  }
 }
 // Pirate fireworks & fluttering confetti across the view!
 const PAL=[[1,.84,.32],[.3,.96,1],[1,.38,.6],[.38,1,.62],[.84,.52,1],[1,.56,.22]]
 if(party>.25){
  el=party
  const slot=Math.floor((el-.25)/.26)
  for(let fi=Math.max(0,slot-6);fi<=slot;fi++){
   let age=el-.25-fi*.26,fx=camX+sin(fi*12.9898)*320,fy=camY+cos(fi*78.233)*175-35,clr=PAL[fi%6]
   if(age<.38){let u=age/.38,ry=fy+175*(1-u);Q('trail',fx,ry+18,42,16,-Math.PI/2,...clr,.9);Q('shine',fx,ry,26,26,age*12,1,1,.75,1)}
   else if(age<1.5){let u=(age-.38)/1.12,rad=(95+(fi%3)*28)*(1-(1-u)**3),drop=u*u*44,tw=.65+.35*sin(age*42+fi)
    if(u<.25)Q('shine',fx,fy,110*(1-u*4),110*(1-u*4),fi,...clr,1-u*4)
    for(let r=0;r<14;r++){let a=r*TAU/14+fi*.4,px=fx+cos(a)*rad,py=fy+sin(a)*rad+drop,sz=26*(1-u*.75)*tw
     Q('shine',px,py,sz,sz,age*6+r,...clr,(1-u)*tw);if(r%2===0)Q('confetti',px*.5+fx*.5,py*.5+fy*.5+drop*.3,14*(1-u*.5),9*(1-u*.5),a+age*5,...PAL[(fi+r)%6],(1-u)*.9)}
   }
  }
  for(let i=0;i<36;i++){
   let ce=el-.25-(i%9)*.08;if(ce<=0)continue
   let x=camX+((sin(i*91.7)*43758.5453)%1)*440+sin(time*2.6+i)*18,y=camY-260+((ce*(58+(i%5)*14)+i*37)%520),clr=PAL[i%6],spin=cos(time*7+i*1.7)
   Q('confetti',x,y,15*Math.max(.22,Math.abs(spin)),10,time*3+i,...clr,Math.min(1,ce*2)*.88)
  }
 }
}
// Each captain has a raft of their own; the later boats are shared. Classic view keeps its old raft, sailor included.
boat(p,stage,k){const raft='raft_'+p.primary;return!stage&&this.px&&this.mini[raft]?raft:'ship'+stage+'_'+k}
// The captain stands upright on the boat whichever way it heads, and turns around only once it clearly sails the other way.
captain(p,st,Q,x,y,heading,f,r,g,b){
 if(!this.px||!this.mini['cap_'+p.primary+'R0'])return
 const c=cos(heading);if(Math.abs(c)>.15||!st.side)st.side=c<-.15?'L':'R'
 const [dx,dy]=this.mini.helm(st.stage,heading);Q('cap_'+p.primary+st.side+f,x+dx,y+dy,36,36,0,r,g,b)
}
ship(p,s,Q,P,k,m,many,time,winEl){
 if(!this.wakes)this.wakes=new WeakMap()
 const t=s.t||time
 let st=this.ships.get(p);if(!st)this.ships.set(p,st={dead:p.dead,sunkAt:p.dead&&(s.t||0)>.2?time-99:time,angle:p.angle,stage:p.stage})
 if(!p.dead){st.dead=false;st.angle=p.angle;st.stage=p.stage}else if(!st.dead){st.dead=true;st.sunkAt=time}
 if(p.dead){
  this.wakes.delete(p)
  const el=Math.max(0,time-st.sunkAt),SINK=2.4
  if(el<SINK){
   const sz=46+st.stage*15,a=st.angle,fx=cos(a),fy=sin(a),rx=-fy,ry=fx,spr=this.boat(p,st.stage,0)
   const wf=el<.35?el/.35:Math.max(0,1-(el-1.5)/.9),ws=(98+st.stage*18)*(.55+.55*Math.min(1,el/.7))
   Q('whirlpool',p.x,p.y,ws,ws,-el*3.8,.72,.95,1,wf*.9);Q('whirlpool',p.x,p.y,ws*.6,ws*.6,-el*5.6+1,.35,.78,.95,wf*.72)
   if(el<.65){let u=el/.65,d=(135+st.stage*22)*(1-(1-u)**3);Q('surge',p.x,p.y,d,d,el*2,1,.82,.55,(1-u)*.9)}
   if(el<.48){
    // Violent shudder & steep side-to-side listing while powder kegs blow across the deck.
    let jx=sin(el*74)*3.5,jy=cos(el*67)*3.5,list=sin(el*17)*.26,fl=.5+.5*sin(el*48)
    Q(spr,p.x+jx,p.y+jy,sz*(1-Math.abs(list)*.5),sz,a+Math.PI/2+list*.4,1,.48+.38*fl,.36+.2*fl,1)
    this.captain(p,st,Q,p.x+jx,p.y+jy,a,0,1,.48+.38*fl,.36+.2*fl)
   }else{
    // Keel snaps in half! Bow lists and plunges first; stern rears high before sliding into the abyss.
    let bu=Math.min(1,(el-.48)/1.28)
    if(bu<1){
     let bx=p.x+fx*(sz*.26+bu*28)+rx*(4+bu*15),by=p.y+fy*(sz*.26+bu*28)+ry*(4+bu*15)+bu*bu*16
     P(spr,0,.52,bx,by,sz*(1.05-bu*.48),sz*.54*(1.05-bu*.35),a+Math.PI/2+bu*.78,1-bu*.68,.82-bu*.28,.74+bu*.18,1-bu**2.4)
     if(bu>.65){let su=(bu-.65)/.35;Q('spray'+Math.min(7,Math.floor(su*8)),bx,by,84,84,1,...SEA,(1-su)*.9)}
    }
    let su=Math.min(1,(el-.48)/1.68)
    if(su<1){
     let rear=su<.58?sin(su/.58*Math.PI)*.32:0,plunge=su<.58?0:((su-.58)/.42)**2
     let sx=p.x-fx*(sz*.26+su*22*(1-plunge*.55))-rx*(3+su*12),sy=p.y-fy*(sz*.26+su*22*(1-plunge*.55))-ry*(3+su*12)-rear*42+plunge*24
     let scW=sz*(1.06+rear*.55-plunge*.55),scH=sz*.54*(1.06+rear*.95-plunge*.5)
     P(spr,.48,1,sx,sy,scW,scH,a+Math.PI/2-su*.88,1-plunge*.68,.84-su*.22,.74+plunge*.2,1-plunge**1.8)
     if(su<.65)Q('fuse',sx+fx*sz*.12,sy+fy*sz*.12,34*(1-su),34*(1-su),el*5,1,.75,.3,.75*(1-su))
     if(su>.7){let pu=(su-.7)/.3;Q('spray'+Math.min(7,Math.floor(pu*8)),sx,sy,102,102,2,...SEA,(1-pu)*.95);Q('surge',sx,sy,120*pu+30,120*pu+30,-el*2,...SEA,(1-pu)*.75)}
    }
   }
   // Rising dark smoke plumes from the burning hull.
   for(let i=0;i<6;i++){let su=(el-.08-i*.2)/1.15;if(su>0&&su<1){let ox=(i%2?1:-1)*(6+i*3), d=(32+i*6)*(.5+su*.9)
    Q('smoke',p.x+ox+sin(el*4+i)*5,p.y-su*48,d,d,el+i,1,1,1,(1-su)*.72)}}
   // Staggered deck magazine explosions culminating in the 0.48s keel-snap blast.
   for(let [at,off,rad] of [[0,2,52],[.17,sz*.28,46],[.33,-sz*.24,48],[.48,0,76]]){
    let eu=(el-at)/.42;if(eu>0&&eu<1){let ex=p.x+fx*off,ey=p.y+fy*off,d=rad*2*(1-(1-eu)**3)
     Q('fuse',ex,ey,d,d,eu*2,1,1,1,1-eu);Q('spray'+Math.min(7,Math.floor(eu*8)),ex,ey,d*1.3,d*1.3,at,1,.64,.2,1-eu);Q('shine',ex,ey,rad*(1-eu),rad*(1-eu),el*7,1,.9,.5,1-eu)}
   }
   // Splintered wooden planks flying out and bobbing on the sea.
   if(el>.45)for(let i=0;i<7;i++){
    let pe=el-.45,dur=.68+(i%3)*.14,pa=a+i*TAU/7+.4,dist=30+(i%3)*18,u=Math.min(1,pe/dur),px=p.x+cos(pa)*dist*u,py=p.y+sin(pa)*dist*u
    if(pe<dur)Q('plank',px,py-4*u*(1-u)*28,24,24,pe*(8-(i%2)*16)+i,1,1,1,1)
    else{let bu=(pe-dur)/1.25;if(bu<1){if(bu<.25)Q('ripple'+(Math.floor(time*10+i)%8),px,py,30*(.5+bu*2),18*(.5+bu*2),0,1,1,1,1-bu*4)
     Q('plank',px,py+sin(time*4+i)*1.8,22,22,pa+.2*sin(time*2+i),1,1,1,1-bu*.85)}}
   }
   // Boiling underwater air bubbles & rising floating wreck.
   if(el>.85)for(let i=0;i<14;i++){
    let bu=(el-.85-i*.08)/.78;if(bu>0&&bu<1){let ba=i*2.399,br=6+(i%4)*11,bs=(9+(i%3)*5)*(1+.25*bu)
     Q('bubble',p.x+cos(ba)*br+sin(el*10+i)*4,p.y+sin(ba)*br*.6-bu*44,bs,bs,0,.5,.92,1,(1-bu)*.92)}
   }
   if(el>1.65){let wu=Math.min(1,(el-1.65)/.75),es=wu*wu*(3-2*wu);Q('wreck',p.x,p.y+sin(t*2)*2+(1-es)*10,80*(.72+.28*es),80*(.72+.28*es),.08*sin(t*1.7),.45+.55*es,.75+.25*es,1,es)}
  }else Q('wreck',p.x,p.y+sin(t*2)*2,80,80,.08*sin(t*1.7))
  if(!many)return
  // The ring is the rescue zone. Gold segments fill clockwise from the top as a crewmate stays inside.
  const done=p.rescue/RESCUE.need(p),active=p.savior>=0,N=40
  for(let i=0;i<N;i++){let a=(i+.5)/N*TAU-Math.PI/2,full=i/N<done,z=full?1:active?.75:.45+.3*sin(t*5)
   Q('dash',p.x+cos(a)*RESCUE.radius,p.y+sin(a)*RESCUE.radius,full?20:15,full?24:12,a+Math.PI/2,1,full?.8:active?1:.45,full?.25:active?1:.4,z)}
  return
 }
 let hop=0,wiggle=0
 const skip=s.effects.find(e=>e.kind==='dash'&&e.player===p.i)
 if(skip){const u=1-skip.life/skip.max,h=Math.abs(sin(u*Math.PI*3));hop=h*20;for(let i=1;i<6;i++)Q('shine',p.x-cos(p.angle)*i*17,p.y-sin(p.angle)*i*17-hop,24-i*3,24-i*3,0,1,.8,.4,1-i*.16);Q('smoke',p.x,p.y+8,34,20,0,.1,.2,.3,.45);if(h<.4)Q('spray'+Math.floor(h*10),p.x-cos(p.angle)*12,p.y+6-sin(p.angle)*12,80,80,0,...SEA,.95)}
 if(winEl>.3){let hp=(winEl-.3)*6.2+p.i;hop=Math.abs(sin(hp))*13;wiggle=sin(hp)*.14;if(hop<3.2)Q('ripple'+(k%8),p.x,p.y+8,54+p.stage*10,26+p.stage*5,0,1,1,1,.55)}
 if(many){const c=crewTint[p.i%crewTint.length];Q('mark',p.x,p.y,70+p.stage*15,70+p.stage*15,0,...c,.5)}
 if(p.safe>0)Q('surge',p.x,p.y,96+p.stage*12,96+p.stage*12,t*2,...WARM,.6+.3*sin(t*14))
 const ring=anchorRing(p),r=ring.r
 if(!s.effects.some(e=>e.kind==='fling'&&e.player===p.i))for(let i=0;i<ring.n;i++){let a=s.t*ring.spin+i*TAU/ring.n
 for(let j=1;j<5;j++)Q('shine',p.x+cos(a-j*.07)*r,p.y+sin(a-j*.07)*r,18-j*2,18-j*2,a,1,.62,.25,1-j*.19)
 Q('anchor',p.x+cos(a)*r,p.y+sin(a)*r,35,35,a+Math.PI/2)}
 let sz=46+p.stage*15,a=p.angle
 // Deposit foam along the travelled path. Each patch stays in world space.
 let v=this.wakes.get(p);if(!v)this.wakes.set(p,v={wake:[],lastX:p.x,lastY:p.y,lastTime:s.t,travel:0})
 const elapsed=s.t-v.lastTime
 if(elapsed>0){
  const dx=p.x-v.lastX,dy=p.y-v.lastY,dist=Math.hypot(dx,dy)
  if(dist>elapsed*22&&dist<100){
   const ux=dx/dist,uy=dy/dist,strength=Math.min(1,dist/elapsed/176)
   for(let i=5-v.travel;i<=dist;i+=5){
    v.wake.push({x:v.lastX+ux*(i-sz*.31),y:v.lastY+uy*(i-sz*.31),ux,uy,at:v.lastTime+elapsed*i/dist,strength,width:sz*.115})
   }
   v.travel=(v.travel+dist)%5
  }else v.travel=0
  v.lastTime=s.t;v.lastX=p.x;v.lastY=p.y
 }
 while(v.wake.length&&s.t-v.wake[0].at>=.29)v.wake.shift()
 for(const q of v.wake){
  let age=(s.t-q.at)/.29,spread=q.width+age*7
  for(let side of [-1,1])Q('froth',q.x-side*q.uy*spread,q.y+side*q.ux*spread,12+age*5,8+age*5,Math.atan2(q.uy,q.ux)-side*.25,1,1,1,.36*q.strength*(1-age)**1.4)
 }
 Q(this.boat(p,p.stage,k%4),p.x,p.y+(this.px?0:sin(t*4))-hop,sz,sz,a+Math.PI/2+wiggle,1,p.hit?.6:1,p.hit?.6:1)
 this.captain(p,st,Q,p.x,p.y-hop,a,Math.floor(t*2.5+p.i*.4)&1,1,p.hit?.6:1,p.hit?.6:1)
}
}
g.Renderer=Renderer;g.seaAtlas={atlas,cells,bakeMini,FX:{WARM,COOL,SEA}};})(globalThis);

