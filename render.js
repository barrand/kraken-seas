/* Single-texture WebGL sprite batch. All original art is drawn into a sprite atlas at startup. */
(function(g){'use strict';
const atlas=document.createElement('canvas');atlas.width=atlas.height=2048;const ctx=atlas.getContext('2d');ctx.imageSmoothingEnabled=false;const cells={};let idx=0;
const P=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}, E=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}, L=(pts,c,w=1)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.stroke()}, G=(pts,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.closePath();ctx.fill()};
let randSeed=77;function R(){randSeed=(Math.imul(randSeed,1664525)+1013904223)>>>0;return randSeed/4294967296}
function cell(name,fn){let x=(idx%16)*128,y=Math.floor(idx/16)*128;idx++;cells[name]=[x/2048,y/2048,(x+128)/2048,(y+128)/2048];ctx.save();ctx.translate(x,y);fn();ctx.restore()}
cell('white',()=>P(0,0,128,128,'#fff'));
cell('coin',()=>{E(64,64,41,45,'#93511c');E(64,62,37,40,'#e8a831');E(64,60,27,30,'#ffd66b');E(64,60,20,23,'#c88323');P(58,44,12,31,'#ffe78c');P(50,53,28,8,'#ffe78c');P(40,35,9,9,'#fff4b0')});
cell('crate',()=>{P(25,25,78,78,'#493e2d');P(30,30,68,68,'#ae8853');P(34,34,60,60,'#d2a86a');P(58,38,12,52,'#e7f3d5');P(38,58,52,12,'#e7f3d5');P(33,32,60,5,'#604a32')});cell('shot',()=>{E(64,64,53,33,'#f79e3140');E(64,64,40,22,'#ff9d38');E(64,64,27,13,'#fff5b8')});
cell('harpoon',()=>{G([[9,58],[83,58],[83,38],[123,64],[83,90],[83,70],[9,70]],'#eff7cd');P(7,61,75,6,'#94743f')});
cell('barrel',()=>{E(64,64,32,41,'#35291f');P(36,32,56,65,'#b37842');for(let i=0;i<5;i++)P(38+i*10,35,3,58,'#754735');P(32,40,64,9,'#394a48');P(32,80,64,9,'#394a48');E(64,30,27,10,'#d09957')});
cell('anchor',()=>{E(64,20,13,13,'#c3d8d7');E(64,20,6,6,'#254657');P(58,30,12,69,'#c3d8d7');P(41,44,46,8,'#92b5c2');L([[20,71],[28,97],[47,110],[64,112],[81,110],[100,97],[108,71]],'#c3d8d7',10);G([[10,69],[34,62],[29,88]],'#d7eeeb');G([[118,69],[94,62],[99,88]],'#d7eeeb')});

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
 G([[57,70],[60,42],[73,65]],'#ff8559')
 L([[32,78],[45,72],[56,73],[71,80],[90,76]],'#a9f8fa',5)
})
cell('shine',()=>{halo(64,64,64,'#99ffff60');G([[64,4],[72,55],[122,64],[72,72],[64,124],[56,72],[6,64],[56,55]],'#ffffff')})
cell('trail',()=>{for(let i=0;i<100;i++)E(119-i,64,7,17-i*.155,'#ffa13522');E(108,64,16,18,'#fffbd3')})
cell('surge',()=>{for(let n=0;n<9;n++)ring(48+n,'#19eaff34',3);ring(57,foam,2);ring(43,'#6ef5ff99',1);for(let i=0;i<210;i++){let a=R()*TAU,r=52+R()*8;E(64+cos(a)*r,64+sin(a)*r,R()*2,R()*2,foam)}})
cell('warning',()=>{E(64,64,60,60,'#ff34354f');ring(59,'#ff6546',5);ring(54,'#ffce91',1);P(60,29,8,45,'#fff1cb');P(60,82,8,9,'#fff1cb')})
cell('fuse',()=>{halo(64,64,64,'#ff6524ff');for(let i=0;i<34;i++){let a=i*2.4,r=R()*42;E(64+cos(a)*r,64+sin(a)*r,9,10,r>30?'#ff5728':r>18?'#ffac21':'#fff4a7')}})
for(let k=0;k<8;k++){
 let t=k*TAU/8,b=sin(t),f=k/8
 cell('ripple'+k,()=>{for(let j=0;j<3;j++){let a=[];for(let i=0;i<27;i++)a.push([10+i*4,45+j*19+sin(i*.35+t+j)*7+cos(i*.76+t)*3]);L(a.slice(j*3,26-j*4),'#84edf3',3);L(a.slice(6,14),'#edfffd',4)}})
 cell('spray'+k,()=>{for(let i=0;i<22;i++){let a=i*2.4,r=(26+29*(.5+sin(i*9)*.5))*Math.sqrt(f+.1);E(64+cos(a)*r,64+sin(a)*r,5-4*f,7-6*f,i%2?foam:'#6cdffe')}})
 cell('foam'+k,()=>{for(let j of [-1,1])for(let i=0;i<65;i++){let y=(i*47+f*100)%100,x=64+j*(9+y*.45+sin(i*12)*6);E(x,14+y,3,5,'#cfffff'+(y<55?'aa':'55'))}})
 cell('arc'+k,()=>{let pts=[[2,64]];for(let i=1;i<13;i++)pts.push([i*10,64+R()*60-30]);pts.push([126,64]);L(pts,'#8944ff99',24);L(pts,'#41baff',12);L(pts,'#ffffff',5)})
 for(let type of ['fish','shark'])cell(type+k,()=>{
 let shark=type==='shark',c=shark?'#4c89bd':'#fb583d',light=shark?'#a2d8f5':'#ffc246',x=64+b*19
 shape([[57,81],[x-23,119],[x,110],[x+24,119],[71,81]],c,5)
 for(let j of [-1,1])shape([[64,45],[64+j*50,83+b*6*j],[64+j*18,78]],c,4)
 shape([[64,6],[84,21],[91,46],[84,73],[x,101],[44,76],[36,48],[43,20]],c,5)
 G([[64,11],[78,25],[83,43],[64,32],[45,43],[50,23]],light)
 G([[64,39],[74,78],[62,67],[54,73]],ink)
 for(let j of [-1,1]){E(64+j*15,33,8,10,ink);E(64+j*15,31,4,5,shark?'#ffda5a':'#fff');L([[64+j*20,49],[64+j*14,57]],light,4)}
 })
 cell('crab'+k,()=>{for(let j of [-1,1]){for(let i=0;i<4;i++){let y=51+i*11;let pts=[[64+j*19,y],[64+j*(48+4*sin(t+i)),y+4],[64+j*54,y+16+6*sin(t+i)]];L(pts,ink,10);L(pts,'#ff7941',5)}
 let x=64+j*39,y=28+b*j*9;E(x,y,22,21,ink);E(x,y,18,17,'#ee4335');E(x-3,y-5,12,8,'#ff9956');G([[x-7,y-20],[x+10,y-20],[x,y]],ink)}
 E(64,67,40,35,ink);E(64,65,35,30,'#bd3837');E(64,57,30,20,'#fe7840');for(let j of [-1,1]){E(64+j*12,44,8,10,ink);E(64+j*12,42,4,6,'#ffefaa');L([[64+j*24,71],[64+j*8,80]],gold,3)}})
 cell('kraken'+k,()=>{for(let j=0;j<8;j++){let pts=[];for(let i=0;i<10;i++){let a=j*TAU/8+i*.1+.29*sin(t+i*.5+j);pts.push([64+cos(a)*(16+i*4.6),64+sin(a)*(16+i*4.6)])}L(pts,ink,13);L(pts,'#b33698',9);for(let q of pts.slice(4))E(...q,1.6,1.6,'#ffaca3')}
 E(64,60,32,37,ink);E(64,59,29,33,'#862786');E(64,49,24,22,'#ce429b');E(60,39,13,7,'#ff86b0');for(let j of [-1,1]){E(64+j*13,65,10,10,ink);E(64+j*13,65,7,6+b*2,'#ffd045');E(64+j*13,65,2,6,ink)}})
 cell('puffer'+k,()=>{
  const pr=30+b*3.5
  for(let i=0;i<10;i++){let a=i*TAU/10+.15*b,r1=pr-3,r2=pr+15+b*3;shape([[64+cos(a-.18)*r1,64+sin(a-.18)*r1],[64+cos(a)*r2,64+sin(a)*r2],[64+cos(a+.18)*r1,64+sin(a+.18)*r1]],'#fff099',4)}
  for(let j of [-1,1])shape([[64+j*(pr-4),62],[64+j*(pr+14),72+b*5*j],[64+j*(pr-2),77]],'#ff7043',4)
  E(64,64,pr+4,pr+5,ink);E(64,64,pr,pr+1,'#ff9429');E(64,54,pr*.74,pr*.56,'#ffd15c')
  for(let [sx,sy,sr] of [[46,68,6],[82,68,6],[64,82,7],[52,86,4],[76,86,4]])E(sx,sy,sr,sr,'#e62e7a')
  for(let j of [-1,1]){E(64+j*13,43,9,10,ink);E(64+j*13,43,6,7,'#fff');E(64+j*13,41,3,3.5,ink)}
 })
 cell('manta'+k,()=>{
  const wy=58+b*10,tx=64+b*9
  L([[64,86],[64-b*4,104],[tx,123]],ink,8);L([[64,86],[64-b*4,104],[tx,123]],'#29b6f6',4)
  shape([[64,18],[49,10],[45,24],[7,wy],[42,76+b*4],[64,92],[86,76+b*4],[121,wy],[83,24],[79,10]],'#1b4f9c',5)
  G([[64,24],[20,wy],[46,70+b*3],[64,58],[82,70+b*3],[108,wy]],'#2689c9')
  L([[32,wy-2],[64,36],[96,wy-2]],'#4df7ff',4);L([[44,66],[64,50],[84,66]],'#99ffff',3)
  for(let j of [-1,1]){E(64+j*14,26,5,6,ink);E(64+j*14,25,2.5,3,'#7affff')}
 })
 cell('eel'+k,()=>{
  let pts=[];for(let i=0;i<9;i++){let u=i/8,y=16+u*102,x=64+sin(t+u*5.2)*(8+u*12);pts.push([x,y])}
  for(let j of [-1,1]){let hx=pts[0][0],hy=pts[0][1];shape([[hx+j*8,hy+8],[hx+j*25,hy+18+b*4],[hx+j*10,hy+24]],'#b54cff',3)}
  L(pts,ink,24);L(pts,'#1d5e6e',16);L(pts,'#2df2a4',7);for(let i=1;i<8;i+=2)E(pts[i][0],pts[i][1],5,4,'#b54cff')
  let [hx,hy]=pts[0];E(hx,hy,14,15,ink);E(hx,hy,10,11,'#227487');G([[hx-7,hy-12],[hx-3,hy-3],[hx+3,hy-3],[hx+7,hy-12]],'#fff8b8')
  for(let j of [-1,1]){E(hx+j*6,hy-2,4.5,5,ink);E(hx+j*6,hy-3,2.5,3,'#ffe64d')}
 })
 cell('hermit'+k,()=>{
  for(let j of [-1,1]){
   for(let i=0;i<3;i++){let y=40+i*12,pts=[[64+j*22,y],[64+j*(50+3*sin(t+i)),y-3],[64+j*57,y+9+5*sin(t+i)]];L(pts,ink,11);L(pts,'#d93848',6)}
   let cx=64+j*36,cy=22+b*j*6;E(cx,cy,21,19,ink);E(cx,cy,17,15,'#e63b4a');E(cx-3,cy-4,10,7,'#ff945e');L([[cx-8,cy-10],[cx+8,cy-10]],gold,3);G([[cx-6,cy-19],[cx+8,cy-19],[cx,cy-2]],ink)
  }
  E(64,46,32,22,ink);E(64,46,27,18,'#a8243b')
  for(let j of [-1,1]){E(64+j*12,33,7,9,ink);E(64+j*12,31,4,5,'#ffe359')}
  // Upside-down gilded sunken galleon worn as a giant crab shell.
  shape([[20,58],[34,44],[94,44],[108,58],[98,104],[64,121],[30,104]],'#5c2d23',6)
  L([[28,60],[98,60]],gold,5);L([[35,82],[93,82]],'#d98a3c',4);L([[64,46],[64,117]],gold,6)
  P(88,66,28,8,ink);P(90,68,24,4,'#b56e38');G([[108,70],[124,60+b*5],[118,82]],'#ff3b4e')
  P(44,65,20,14,ink);P(46,67,16,10,gold)
 })
}

for(let k=0;k<4;k++)for(let n of [0,1,2,3,4,5,6])cell((n===4?'skiff':n===5?'ghost':n===6?'flagship':'ship'+n)+'_'+k,()=>{
 const b=sin(k*1.57),flag=n===6,ghost=n>=5,enemy=n>=4,d=flag?'#231942':ghost?'#17516b':'#61302a',light=flag?'#c77dff':ghost?'#6effec':'#ffc366'
 if(!n){
 for(let i=0;i<5;i++){let x=19+i*18,y=19+(i%3)*3;P(x,y,20,87,ink);P(x+3,y+3,14,80,'#a75a2b');P(x+4,y+3,9,78,'#f5ae52');P(x+6,y+6,3,65,'#ffda76')}
 for(let y of [33,87]){P(15,y,98,11,ink);P(16,y+2,96,6,'#ffe49a')}
 E(64,69,27,22,ink);E(64,67,21,19,'#2a9fcb');E(64,48,23,23,ink);E(64,44,19,16,'#ffbc78');P(44,30,40,12,'#ed3925');P(50,27,28,5,'#ff6543');G([[76,32],[105,23+b*7],[95,40]],'#ff3525');P(51,42,6,6,ink);P(70,42,6,6,ink);return}
 let w=flag?45:enemy?37:28+n*4
 shape([[64,5],[64+w,37],[64+w-3,93],[88,117],[40,117],[67-w,93],[64-w,37]],d,5)
 L([[64-w+6,41],[64-w+8,90],[43,111],[85,111],[64+w-8,90],[64+w-6,41]],light,5)
 for(let j of [-1,1])for(let i=0;i<(flag?3:enemy?2:n);i++){let x=64+j*w-8,y=44+i*16;P(x,y,17,13,ink);P(x+2,y+2,13,4,flag?'#6effec':'#92a1ae')}
 P(60,7,8,102,ink);G([[64,6],[94,9+b*4],[87,15],[96,22],[64,18]],flag?'#6effec':enemy?'#f53c44':'#ffba39')
 for(let i=0;i<(n===1?1:2);i++){let y=29+i*38,sw=w-1,clr=flag?'#7b2cbf':ghost?'#46e3cf':enemy?'#cc3d3c':'#fff1cb'
 shape([[64-sw,y],[64+sw,y],[64+sw+3*b,y+29],[64,y+37],[64-sw+3*b,y+29]],clr,4)
 G([[64-sw+3,y+3],[64-sw+13,y+4],[64-sw+12+b*3,y+28],[64-sw+3+b*3,y+26]],flag?'#56ffe0':enemy?'#78243e':'#ffa649')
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
 P(26,39,89,21,'#96b4ca');P(27,41,86,5,'#eefaff');P(102,36,10,28,gold);P(26,36,9,26,gold);P(19,90,20,8,gold);E(43,58,9,9,gold)
})
cell('gunboat',()=>{E(50,87,32,32,ink);E(50,87,23,23,'#cb7c37');E(50,87,11,11,gold);shape([[12,58],[91,13],[113,48],[35,89]],'#45557a',5);L([[24,57],[98,21]],'#adc6d3',7);L([[88,16],[109,51]],gold,10)})
cell('electric',()=>shape([[63,9],[104,9],[76,48],[105,48],[32,120],[51,72],[24,72]],'#ffe383',5,'#ed8820'))
cell('defense',()=>{shape([[64,9],[109,23],[101,81],[64,115],[27,81],[19,23]],'#4287b9',9,gold);G([[64,18],[100,30],[94,78],[64,102]],'#194874')})
cell('wreck',()=>{
 E(64,74,50,30,'#0b2c4a88');shape([[14,70],[40,56],[58,62],[52,92],[26,94]],'#61302a',5);shape([[74,58],[104,64],[116,84],[92,98],[70,88]],'#61302a',5);L([[22,74],[50,68]],'#ffc366',5);L([[80,68],[104,76]],'#ffc366',5)
 L([[60,86],[82,20]],ink,11);L([[60,86],[82,20]],'#a75a2b',6);shape([[82,22],[112,34],[98,44],[106,56],[74,50]],'#fff1cb',4);P(30,100,26,7,'#a75a2b');P(82,104,22,6,'#a75a2b')
})
cell('mark',()=>{ring(56,'#ffffff',4);ring(50,'#ffffff44',8)})
cell('dash',()=>{shape([[10,46],[118,46],[118,82],[10,82]],'#ffffff',6,'#06182ecc')})
cell('whirlpool',()=>{
 halo(64,64,62,'#031024ee');E(64,64,22,22,'#020814')
 for(let arm=0;arm<4;arm++){let p1=[],p2=[];for(let i=0;i<26;i++){let u=i/25,r=11+u*49,a=arm*TAU/4+u*3.7;p1.push([64+cos(a)*r,64+sin(a)*r]);if(i>4)p2.push([64+cos(a+.14)*(r-2),64+sin(a+.14)*(r-2)])}L(p1,'#0d637d',7);L(p1,'#4dd7e388',3);L(p2,'#cefffbcc',2)}
 E(64,64,14,14,'#01050d')
})
cell('plank',()=>{
 shape([[14,50],[108,47],[116,54],[104,61],[114,70],[102,78],[20,77],[10,69],[21,61]],'#a75a2b',5)
 P(24,54,78,8,'#f5ae52');P(28,65,70,5,'#753b1c');E(30,63,3,3,gold);E(94,63,3,3,gold)
})
cell('bubble',()=>{E(64,64,46,46,'#84edf338');ring(45,'#7be9ff',6);ring(41,foam,3);E(45,44,13,9,'#ffffff');E(79,80,6,5,'#cefffbaa')})
cell('smoke',()=>{halo(64,64,60,'#131c2bcc');for(let [x,y,r,c] of [[52,66,28,'#1b2638dd'],[76,68,25,'#253347cc'],[62,48,26,'#38485ebb'],[66,64,22,'#53647aa0']])E(x,y,r,r,c)})
for(let k=0;k<2;k++)cell('kraken_ko'+k,()=>{
 const s=k?1:-1
 for(let j=0;j<8;j++){let pts=[];for(let i=0;i<10;i++){let a=j*TAU/8+sin(i*.9+j+k*2.2)*.34*s;pts.push([64+cos(a)*(16+i*4.6),64+sin(a)*(16+i*4.6)])}L(pts,ink,13);L(pts,'#b33698',9);for(let q of pts.slice(3))E(...q,2,2,'#ffaca3')}
 E(64,58,34,38,ink);E(64,57,30,34,'#962b96');E(64,47,25,22,'#df4db0');E(59,36,13,7,'#ff9ec4')
 shape([[56,83],[72,83],[75+s*4,104],[64+s*5,112],[53+s*2,103]],'#ff6392',4);L([[64,84],[64+s*3,103]],'#c92a5b',3)
 for(let j of [-1,1]){let ex=64+j*14,ey=63;E(ex,ey,12,12,ink);E(ex,ey,9,9,'#fff3a8');L([[ex-5,ey-5],[ex+5,ey+5]],ink,4);L([[ex+5,ey-5],[ex-5,ey+5]],ink,4)}
 E(26,34,4,7,'#7be9ff');E(102,38,4,7,'#7be9ff')
})
cell('tentacle',()=>{
 let pts=[];for(let i=0;i<11;i++){let u=i/10,x=22+u*84,y=68+sin(u*4.6)*24*(1-u*.35);pts.push([x,y])}
 L(pts,ink,20-4);L(pts,'#b33698',11);L(pts.slice(0,7),'#df4db0',5)
 for(let i=1;i<10;i+=2)E(pts[i][0],pts[i][1]+7,4.2,3.5,'#ffaca3')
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
 E(64,70,7,9,'#ff3b4e');E(37,73,5,6,'#4df7ff');E(91,73,5,6,'#4df7ff');E(64,24,6,6,'#fff6b8')
})
cell('chest',()=>{
 shape([[22,58],[30,24],[98,24],[106,58]],'#592b13',6)
 P(36,26,8,30,gold);P(84,26,8,30,gold)
 for(let [cx,cy,r,c] of [[42,56,11,'#ffd66b'],[56,52,13,'#ffe999'],[72,53,12,'#ffd66b'],[86,57,10,'#f5b841'],[50,57,7,'#ff3b5c'],[77,57,7,'#4df7ff'],[64,56,10,'#fff3b0']])E(cx,cy,r,r*.8,c)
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
const crewTint=(g.CREW_COLORS||['#ffd166','#5ee6ff','#ff8ad8']).map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255))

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
  const w=-1+b*1.6;line([[0,4],[b*.8,6.6],[b*1.8,9.4]],'#29b6f6',1.2)
  poly([[0,-7.2],[-2.5,-8.8],[-3.4,-6],[-10,w],[-3.6,2.6],[0,4.8],[3.6,2.6],[10,w],[3.4,-6],[2.5,-8.8]],'#1b5fb0')
  poly([[0,-5.6],[-7.4,w],[-3,1.4],[0,-.8],[3,1.4],[7.4,w]],'#2aa3dc');line([[-5.4,w-.2],[0,-3.6],[5.4,w-.2]],'#7affff',1.1)
  return[[-2.5,-6,'#f4ffff'],[2.5,-6,'#f4ffff']]})
 add('eel',4,47,24,32,(b,t)=>{
  const pts=[];for(let i=0;i<9;i++){const u=i/8;pts.push([sin(t+u*5.2)*(1.4+u*2),-7.4+u*15.8])}
  const [x,y]=pts[0];both(j=>poly([[x+j*1.2,y+1],[x+j*4.6,y+3.4],[x+j*1.4,y+4.4]],'#b54cff'))
  line(pts,'#1f8a86',3.2);line(pts.slice(1),'#2df2a4',1.4);el(x,y,2.5,2.9,'#2aa09a')
  return[[x-1.4,y-.8,'#fff27a'],[x+1.4,y-.8,'#fff27a'],[...pts[3],'#b54cff'],[...pts[5],'#b54cff']]})
 add('shark',4,39.95,20,32,b=>{
  const x=b*2;poly([[-1.2,4],[-3.6+x,9],[x,6.2],[3.6+x,9],[1.2,4]],'#4c89bd')
  both(j=>poly([[j*2,-1.6],[j*7.2,3.4],[j*2,3]],'#396d9f'))
  el(0,-1.4,3.3,7,'#4c89bd');el(0,-5.6,2.4,2.8,'#a2d8f5');poly([[0,-2.4],[1.3,3.4],[-1.3,3.4]],'#28527c')
  return[[-1.5,-2.4,'#ffda5a'],[1.5,-2.4,'#ffda5a']]})
 add('puffer',4,42.3,20,16,b=>{
  const r=5.2+b*.5;for(let i=0;i<10;i++){const a=(i+.5)*TAU/10,o=r+2.6+b*.5;poly([[cos(a-.24)*r,sin(a-.24)*r],[cos(a)*o,sin(a)*o],[cos(a+.24)*r,sin(a+.24)*r]],'#fff099')}
  el(0,0,r,r,'#ff9429');el(0,-1.8,r*.72,r*.54,'#ffd15c');both(j=>el(j*2.2,-2.6,1.4,1.4,'#ffffff'))
  return[[-2.2,-3.2,ink],[2.2,-3.2,ink],[-2.8,1.6,'#e62e7a'],[2.8,1.6,'#e62e7a'],[0,3,'#e62e7a']]})
 add('anchor',1,35,20,32,()=>{
  c.strokeStyle=use('#d7eeeb');c.lineWidth=1.4;c.beginPath();c.arc(0,-6.2,1.8,0,TAU);c.stroke()
  line([[0,-4.2],[0,6]],'#d7eeeb',1.8);line([[-3,-1.8],[3,-1.8]],'#92b5c2',1.6)
  line([[-6,1.6],[-4.8,4.6],[-2.4,6.4],[0,7],[2.4,6.4],[4.8,4.6],[6,1.6]],'#c3d8d7',1.8);both(j=>poly([[j*7.6,2.6],[j*6,-.8],[j*3.6,2.2]],'#d7eeeb'))})
 add('fish',4,23.5,16,32,b=>{
  const x=b*1.5;poly([[-.8,2],[-2.8+x,5.8],[x,3.8],[2.8+x,5.8],[.8,2]],'#fb583d')
  both(j=>poly([[j*1.4,-.8],[j*4.4,2],[j*1.4,2]],'#d63a2e'))
  el(0,-1,2.5,4.3,'#fb583d');el(0,-3.6,1.8,1.7,'#ffc246')
  return[[-1.5,-1.4,'#ffffff'],[1.5,-1.4,'#ffffff']]})
 add('fin',1,27,16,32,()=>{poly([[-1.6,2.4],[-1,-3],[1.6,.4],[1.4,2.4]],'#ff8559');return[[-4,2,'#a9f8fa'],[-3,3,'#a9f8fa'],[3,3,'#a9f8fa'],[4,2,'#a9f8fa']]})
 add('harpoon',1,47,32,32,()=>{line([[-13,0],[7,0]],'#a8733a',2.2);line([[-13,-.6],[7,-.6]],'#e0b06a',1);line([[2,0],[5,0]],'#ee4335',3.6);poly([[14.5,0],[3.5,-6.5],[7,0],[3.5,6.5]],'#eff7cd');poly([[14.5,0],[7,0],[3.5,6.5]],'#9db8c4');line([[-13,-2],[-13,2]],'#eff7cd',1.6)})
 add('barrel',1,31,16,1,()=>{
  poly([[-4.2,-6],[4.2,-6],[5.4,0],[4.2,6],[-4.2,6],[-5.4,0]],'#b37842');for(const x of [-2,2])line([[x*.8,-5],[x*1.2,0],[x*.8,5]],'#8a5231',1)
  c.fillStyle=use('#5d7775');c.fillRect(-5,-3,10,1);c.fillRect(-5,3,10,1);el(0,-5.4,4,1.4,'#e0ad68');return[[0,-7,'#ffe28a']]})
 // Ships: a pointed hull with a lit deck, sails that sway with b, and guns showing at the sides.
 const ship=(b,o)=>{
  const {L,W,sails,guns,hull,deck,trim,sail,shade,mark,flag,skull}=o
  for(let i=0;i<guns;i++)both(j=>box(j>0?W-1:-W-2,-L*.28+i*L*.36,3,2,'#92a1ae'))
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
 const crewShip={hull:'#61302a',deck:'#a5662f',trim:'#ffc366',sail:'#fff1cb',shade:'#f2bd7c',mark:'#ce3827',flag:'#ffba39'}
 const raider={...crewShip,deck:'#8a4a2c',sail:'#d9423f',shade:'#8f2a3c',mark:'#fff1dc',flag:'#f53c44',skull:true}
 add('ship0_',4,46,28,32,b=>{
  box(-8,-8,16,16.4,ink);for(let i=0;i<5;i++){const x=-8.4+i*3.4,y=-8.6+(i%3)*.8;box(x,y,2.5,17,'#f5ae52');box(x+1.6,y,.95,17,'#a75a2b')}
  for(const y of [-6.4,5.2]){box(-9.4,y-.6,18.8,2.6,ink);box(-9.4,y,18.8,1.5,'#ffe49a')}
  el(0,1.8,4.9,4.2,ink);el(0,1.6,3.9,3.3,'#2a9fcb');el(0,-2.4,4.7,4.5,ink);el(0,-2.4,3.7,3.5,'#ffbc78')
  poly([[-3.8,-2.8],[-3,-5.6],[0,-6.4],[3,-5.6],[3.8,-2.8]],'#ed3925');poly([[3,-4.6],[7.4,-5.8+b*1.3],[5.8,-2.8+b*.8]],'#ff6543')
  return[[-1.5,-1.6,ink],[1.5,-1.6,ink]]},4)
 add('ship1_',4,61,32,32,b=>ship(b,{...crewShip,L:13,W:6.8,sails:1,guns:1}),4)
 add('ship2_',4,76,40,32,b=>ship(b,{...crewShip,L:16.6,W:8.6,sails:2,guns:2}),4)
 add('ship3_',4,91,48,32,b=>ship(b,{...crewShip,L:20.4,W:10.8,sails:3,guns:3}),4)
 add('skiff_',4,54.6,32,32,b=>ship(b,{...raider,L:12.4,W:7,sails:1,guns:2}),4)
 add('ghost_',4,59.8,34,32,b=>ship(b,{...raider,L:13.8,W:7.8,sails:2,guns:2,hull:'#17516b',deck:'#1f7a86',trim:'#9dfff0',sail:'#46e3cf',shade:'#249a9c',mark:'#f2fffb',flag:'#c8fff4'}),4)
 add('flagship_',4,124.8,64,32,b=>ship(b,{...raider,L:28,W:16,sails:3,guns:3,hull:'#231942',deck:'#4a2f7a',trim:'#c77dff',sail:'#7b2cbf',shade:'#56208f',mark:'#6effec',flag:'#6effec'}),4)
 add('crab',4,56.4,36,32,(b,t)=>{
  both(j=>{for(let i=0;i<3;i++){const y=-.5+i*3.3;line([[j*6,y],[j*(10.6+.6*sin(t+i)),y+.6],[j*12,y+3.2+sin(t+i)]],'#ff7941',1.5)}line([[j*5,-3],[j*8.6,-6]],'#bd3837',2.4)})
  el(0,1.4,8.8,7.4,ink);el(0,1.4,8,6.6,'#bd3837');el(0,-.4,6.8,4.6,'#fe7840');el(-2.2,-1.4,2.6,1.2,'#ffa866')
  both(j=>{const x=j*8.6,y=-8+b*j*1.4;el(x,y,5,4.8,ink);el(x,y,4.1,3.9,'#ee4335');el(x-j*.6,y+1,2.4,1.6,'#ff9956');poly([[x-1.7,y-5],[x+1.7,y-5],[x,y-.4]],ink);el(j*2.6,-4.4,1.7,2,'#ffefaa');line([[j*4.2,4.2],[j*1.6,5.6]],'#ffd06a',1)})
  return[[-2.5,-4.6,ink],[2.5,-4.6,ink]]})
 add('hermit',4,98.7,60,32,(b,t)=>{
  both(j=>{for(let i=0;i<3;i++){const y=-9+i*4.6;line([[j*8,y],[j*(18+1.2*sin(t+i)),y-1],[j*21.5,y+3.6+1.8*sin(t+i)]],'#d93848',2.3)}line([[j*7,-10],[j*12,-13]],'#a8243b',4)})
  el(0,-7,11.4,8,ink);el(0,-7,10.4,7,'#a8243b');el(0,-9,8,3.8,'#d93848')
  both(j=>{const x=j*13.6,y=-16.4+b*j*2;el(x,y,8,7.4,ink);el(x,y,6.9,6.3,'#e63b4a');el(x-j,y+1.8,4,2.4,'#ff945e');poly([[x-2.6,y-8],[x+2.6,y-8],[x,y-.6]],ink);line([[x-4.6,y-2.6],[x-2.8,y-4.4]],'#ffd06a',1.2);line([[x+4.6,y-2.6],[x+2.8,y-4.4]],'#ffd06a',1.2)
   el(j*4.4,-12.6,2.9,3.3,ink);el(j*4.4,-12.8,2,2.4,'#ffe359');box(j*4.4-.6,-14,1.2,2.4,ink)})
  const sh=g=>[[-17-g,-2.4],[-11.6-g*.6,-8-g],[11.6+g*.6,-8-g],[17+g,-2.4],[13+g,15],[0,22+g],[-13-g,15]]
  poly(sh(1),ink);poly(sh(0),'#6b3626');for(const x of [-10.5,-5.5,5.5,10.5])line([[x,-6.6],[x*.86,15.4-Math.abs(x)*.12]],'#4a2219',1)
  poly([[-17,-2.4],[17,-2.4],[16.2,.6],[-16.2,.6]],'#ffd06a');line([[-14,8.4],[14,8.4]],'#d98a3c',2);line([[0,-7],[0,20.4]],'#ffd06a',2.2)
  el(0,-.8,4.4,4,ink);el(0,-.8,3.3,2.9,'#ffe9a0');box(-.6,-1.8,1.2,2.4,ink)
  box(10,3,10.4,4,ink);box(10,4,9.4,2,'#b56e38');poly([[15,1.4],[21.4,-2+b*1.4],[19.4,3]],'#ff3b4e')})
 const arm=(pts,w0,w1)=>{for(const [g,col] of [[2,ink],[0,'#b33698']])for(let i=1;i<pts.length;i++)line([pts[i-1],pts[i]],col,w0+(w1-w0)*i/(pts.length-1)+g)}
 const krakenArt=(b,t)=>{
  const dots=[];for(let j=0;j<8;j++){const pts=[];for(let i=0;i<10;i++){const a=j*TAU/8+i*.1+.29*sin(t+i*.5+j),d=9.2+i*2.75;pts.push([cos(a)*d,sin(a)*d])}arm(pts,7,3.4);for(const p of pts.slice(4))dots.push([...p,'#ffaca3'])}
  el(0,-2.4,18.6,21.4,ink);el(0,-2.4,17.4,20.2,'#862786');el(0,-8.4,14.6,13.4,'#ce429b');el(-3.6,-15.4,6,3,'#ff86b0');el(7,-13.4,1.6,1.2,'#ff86b0')
  both(j=>{el(j*7.6,1.4,6,6,ink);el(j*7.6,1.4,4.6,4+b*.7,'#ffd045');box(j*7.6-1,-1.4,2,5.6,ink);line([[j*13,-6.4],[j*3.4,-2.6]],ink,2.2)})
  line([[-3,11.4],[0,10],[3,11.4]],ink,1.4);return dots.filter(p=>Math.hypot(p[0],p[1]+2.4)>22)}
 add('kraken',8,148,80,1,krakenArt)
 add('kraken_ko',2,148,80,16,(b,t,f)=>{
  const s=f?1:-1,dots=[];for(let j=0;j<8;j++){const pts=[];for(let i=0;i<10;i++){const a=j*TAU/8+sin(i*.9+j+f*2.2)*.34*s,d=9.2+i*2.75;pts.push([cos(a)*d,sin(a)*d])}arm(pts,7,3.4);for(const p of pts.slice(4))dots.push([...p,'#ffaca3'])}
  el(0,-3.4,19.6,22,ink);el(0,-3.4,18.4,20.8,'#962b96');el(0,-9.4,15.4,13.6,'#df4db0');el(-3.6,-16.4,6,3,'#ff9ec4')
  poly([[-5.4,10],[5.4,10],[7+s*2,23],[s*3,27],[-7+s,22.6]],ink);poly([[-4.2,11],[4.2,11],[5.8+s*2,22.4],[s*3,25.6],[-5.8+s,22]],'#ff6392');line([[0,12],[s*2,22]],'#c92a5b',1.4)
  both(j=>{const x=j*8;el(x,0,6.8,6.8,ink);el(x,0,5.6,5.6,'#fff3a8');line([[x-2.8,-2.8],[x+2.8,2.8]],ink,1.8);line([[x+2.8,-2.8],[x-2.8,2.8]],ink,1.8)})
  return dots.filter(p=>Math.hypot(p[0],p[1]+2.4)>23&&!(p[1]>8&&Math.abs(p[0])<10))},2)
 add('wreck',1,80,44,1,()=>{
  for(const [q,m] of [[[[-16,3],[-8,-2],[-1,0],[-4,8],[-12,9]],[[-13,4],[-5,2]]],[[[4,-1],[13,1],[17,8],[9,11],[2,7]],[[6,3],[13,6]]]]){poly(q,'#7a4030');line(m,'#ffc366',1.4)}
  line([[-1,8],[6,-14]],ink,3.6);line([[-1,8],[6,-14]],'#a75a2b',1.8);poly([[6,-14],[15.6,-10],[11.4,-6.6],[14,-3],[4,-5]],'#fff1cb');poly([[5,-9],[12,-7],[11.4,-6.6],[14,-3],[4,-5]],'#f2bd7c');box(-10,12,8,2,'#a75a2b');box(6,14,7,1.8,'#a75a2b')})
 add('crate',1,30,18,1,()=>{box(-7,-7,14,14,'#8a6238');box(-6,-6,12,12,'#d2a86a');box(-6,-6,12,1,'#ecca8c');box(-1.5,-5,3,10,'#ffffff');box(-5,-1.5,10,3,'#ffffff');box(-1,-4,2,8,'#ee4335');box(-4,-1,8,2,'#ee4335')})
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
  family('spray'+k,[18,28,44,66,96,140],1,n=>raw(n,put=>{const f=k/4+.08,z=Math.max(1,Math.round(n/17*(1-f*.75)));for(let i=0;i<34;i++){const a=i*2.4,q=(.2+.74*rnd(i,n))*Math.sqrt(f+.1)*n*.5,e=Math.max(1,z-(i%3===0?1:0));put(n/2+cos(a)*q-e/2,n/2+sin(a)*q-e/2,i%3?'#e2ffff':'#6cdffe',1,e)}}))
  family('foam'+k,[20,30,56],16,(n,ang)=>raw(n,put=>{const z=n>40?2:1;for(const j of [-1,1])for(let i=0;i<34;i++){const y=(i*47+(k&1)*50)%100,x=j*(9+y*.45+sin(i*12)*5)*n/128,v=(y-50)*n/128;put(x*cos(ang)-v*sin(ang)+n/2,x*sin(ang)+v*cos(ang)+n/2,'#cfffff',y<55?.75:.4,z)}}))
 }
 for(const q of ['spray','foam']){const f=[0,1,2,3].map(k=>mini[q+k]);for(let k=0;k<8;k++)mini[q+k]=f[q==='foam'?(k>>1)&1:k>>1]}
 const surge=(n,ang)=>plot(n,(x,y,d,a,i,j)=>{const q=n/2-1.5-d,w=sin((a+ang)*16);if(q<0)return w>.9&&q>-1?['#ffffff',.7]:null;return q<(n>90?2:1.2)+w*.5?['#e8fffb']:q<3.4?['#6ef5ff',.65]:q>4.4&&q<5.6&&w>.1?['#d8ffff',.8]:q<n*.085+3&&dither(i,j)>q/(n*.085+3)?['#19eaff',.4]:null})
 family('surge',[24,36,48,60,70],4,surge,16);mini.surge={sym:16,fam:[...mini.surge.fam,...(family('ring',[86,106,130,160,200,245],1,surge),mini.ring.fam)]};delete mini.ring
 family('whirlpool',[36,56,84,120],4,(n,ang)=>plot(n,(x,y,d,a,i,j)=>{
  const R=n/2-1,u=(d/R-.16)/.8;if(d<R*.22)return['#020814'];if(d>R)return null
  let p=((a-u*3.7-ang)*4/TAU)%1;p=(p+1)%1;const q=(p<.5?p:p-1)*TAU/4*d*.75
  return u<1&&Math.abs(q)<.7?['#cefffb']:u<1&&q>0&&q<2?['#4dd7e3',.8]:u<1&&q<0&&q>-2.4?['#0d637d',.85]:dither(i,j)<(1-d/R)*1.5?['#031024',.75]:null}),4)
 family('bubble',[6,8,12,16,20],1,n=>plot(n,(x,y,d)=>{const q=n/2-d;return q<0?null:q<1.1?['#7be9ff']:x<0&&y<0&&d>n*.16&&d<n*.36?['#ffffff']:['#84edf3',.25]}))
 family('inkblot',[44,88,128,166],1,n=>plot(n,(x,y,d,a)=>{const e=n/2*(.66+.2*Math.abs(sin(a*4.5+1))+.12*Math.abs(sin(a*7)))-d;return e<0?(rnd(Math.floor((x+n)/3),Math.floor((y+n)/3))>.95&&d<n/2?['#4a1163',.8]:null):[e<n*.05?'#4a1163':e<n*.14?'#32094a':'#1e062c',.9]}))
 // Fire, sparks and smoke
 family('fuse',[12,18,26,36,48,62,78,96,118],1,n=>plot(n,(x,y,d,a,i,j)=>{const R=(n/2-.5)*(.8+.13*Math.abs(sin(a*3.5+n))+.07*Math.abs(sin(a*6.5+n))),q=Math.hypot(x+n*.03,y+n*.05)/R+(dither(i,j)-.5)*.07;return d>R?(d<n/2&&rnd(i,j)>.93?['#ff8a2a']:null):[q<.36?'#fffbd8':q<.6?'#ffd95a':q<.82?'#ff9f24':d>R-1.3?'#c4302a':'#ff5c28']}))
 family('shine',[6,8,10,14,18,24,32,44,60,84,112,146],1,n=>plot(n,(x,y,d)=>{const R=n/2,m=Math.max(Math.abs(x),Math.abs(y)),l=Math.min(Math.abs(x),Math.abs(y));return m<R&&l<=Math.max(.5,(1-m/R)**2*R*.42)?['#ffffff',n<8&&m>1?.45:1]:d<R*.42?['#c8ffff',.4]:d<R*.62?['#99ffff',.2]:null}))
 family('smoke',[10,16,24,32,44],1,n=>plot(n,(x,y,d,a)=>{const R=n/2*(.76+.24*Math.abs(sin(a*3+n)));return d>R?null:[Math.hypot(x+n*.1,y+n*.13)<R*.4?'#6a7b90':Math.hypot(x+n*.05,y+n*.07)<R*.72?'#43546b':'#253347',.88]}))
 family('warning',[88],1,n=>plot(n,(x,y,d)=>{const q=n/2-1-d;if(q<0)return null;const X=Math.abs(x),bar=(g)=>(X<3+g&&y>-24-g&&y<7+g)||(X<3+g&&y>12-g&&y<18+g);return bar(0)?['#fff1cb']:bar(1)?[ink]:q<2?['#ff6546']:q>3&&q<4?['#ffce91']:['#ff3435',.32]}))
 family('trail',[20],32,()=>({flat:true,art:()=>{line([[-9,0],[2,0]],'#f0661c',1.2);poly([[-6,0],[3,-1.9],[3,1.9]],'#ffb136');el(5,0,4,2.2,'#ffdf72');el(6,0,2.6,1.5,'#fffbe0')}}))
 // Markers and loose pieces
 family('mark',[36,42,50,58],1,n=>plot(n,(x,y,d)=>{const q=n/2-1-d;return q<0?null:q<1.1?['#ffffff']:q>2&&q<3.4?['#ffffff',.35]:null}))
 family('dash',[[7.5,10],[10,14]],16,(n,a,z)=>({art:()=>{z>8?box(-4,-1.5,8,3,'#ffffff'):box(-3,-1,6,2,'#ffffff')}}),2)
 family('plank',[[12,16]],16,()=>({art:()=>{poly([[-5.6,-1.6],[4.6,-1.8],[5.8,-.4],[4.8,1.8],[-5,1.8],[-5.8,.2]],'#a75a2b');box(-4.6,-1.6,9,1.2,'#f5ae52')}}))
 family('confetti',[[2,8],[5,8],[7.5,10]],8,(n,a,z)=>({flat:true,art:()=>box(-z/2,-1.8,z,3.6,'#ffffff')}))
 family('tentacle',[[33,36]],16,()=>({art:()=>{const pts=[];for(let i=0;i<11;i++){const u=i/10;pts.push([-12+u*24,1+sin(u*4.6)*7*(1-u*.35)])}for(let i=1;i<11;i++)line([pts[i-1],pts[i]],'#b33698',5.4-i*.28);line(pts.slice(0,7).map(p=>[p[0],p[1]-1]),'#df4db0',1.4);return pts.filter((p,i)=>i%2).map(p=>[p[0],p[1]+1,'#ffaca3'])}}))
 family('gem',[[10,14]],16,()=>({art:()=>{poly([[-3.4,-4.6],[3.4,-4.6],[5.2,-1.6],[0,5],[-5.2,-1.6]],'#dceeff');poly([[-3,-4.6],[.6,-4.6],[-1.6,-1.6],[-5.2,-1.6]],'#ffffff');poly([[1.8,-1.6],[5.2,-1.6],[0,5]],'#8fb2cf')}}))
 family('chest',[[19,22]],32,()=>({art:()=>{
  poly([[-6.8,-2],[-5.6,-6.6],[5.6,-6.6],[6.8,-2]],'#6e3517');box(-5,-6.2,1.4,4,'#ffc83d');box(3.6,-6.2,1.4,4,'#ffc83d')
  el(0,-1.6,6,1.9,'#ffd66b');el(-1.2,-2.4,2.2,1.2,'#fff3b0');box(-7.4,-.6,14.8,1,ink);poly([[-7.4,0],[7.4,0],[6.4,7],[-6.4,7]],'#8a4621');box(-7,.2,14,1.4,'#b86835');box(-4.9,.2,1.5,6.8,'#ffc83d');box(3.4,.2,1.5,6.8,'#ffc83d');box(-1.5,.4,3,3.4,'#ffc83d')
  return[[-3.4,-1.6,'#ff3b5c'],[3.4,-1.6,'#4df7ff'],[.2,2.2,ink]]}}))
 family('crown',[[20,24]],16,()=>({art:()=>{poly([[-7.4,4.4],[-8.6,-4],[-4,-.2],[0,-6.6],[4,-.2],[8.6,-4],[7.4,4.4]],'#ffc83d');poly([[-7.2,2.8],[7.2,2.8],[7,5.6],[-7,5.6]],'#e89923');line([[-7,-1.6],[-6.4,2]],'#fff6b8',1);el(0,.8,1.2,1.5,'#ff3b4e');return[[-4,1.4,'#4df7ff'],[4,1.4,'#4df7ff'],[.2,-5,'#fff6b8']]}}))
 // Menu and weapon icons: one 20 by 20 grid for all of them, and a 40 by 40 Kraken for the title.
 const gold='#ffc83d',icon=(name,art)=>family(name,[[32,20]],1,()=>({art}))
 icon('gun',()=>{
  poly([[-7,-4.4],[2.6,-2],[2.6,.6],[-1.6,1],[-3.6,8],[-8,7.2],[-6,1]],'#b96832');line([[-5.6,-1],[-6.8,6]],'#e0924f',1.2);line([[-7.6,7.4],[-3.8,8]],gold,1.6)
  box(-5,-5.4,13.4,3.6,'#7f9db5');box(-5,-5.4,13.4,1.3,'#eefaff');box(6.6,-6,1.8,4.8,gold);box(-5.6,-5.8,1.8,4.4,gold);line([[.4,1],[1,3.2],[-1.6,3.4]],gold,1)})
 icon('iconHarpoon',()=>{line([[-7.6,7.6],[3.4,-3.4]],'#a8733a',2.4);line([[-7.8,7],[2.8,-3.6]],'#e0b06a',1);line([[.4,-.4],[2.4,-2.4]],'#ee4335',3.4);poly([[8.6,-8.6],[6.8,.4],[3.6,-3.6],[-.4,-6.8]],'#eff7cd');poly([[8.6,-8.6],[6.8,.4],[3.6,-3.6]],'#9db8c4')})
 icon('gunboat',()=>{
  poly([[-8.2,-3.6],[7.4,-6.6],[8.4,-1],[-7.4,3]],'#45557a');line([[-7,-2.8],[6.4,-5.4]],'#adc6d3',1.4);line([[7,-6.6],[8,-1]],gold,2);line([[-1.8,-4.6],[-.8,1]],gold,1.2);el(-8,-.2,1.3,1.3,gold)
  el(-1.6,4.2,5,4.8,ink);el(-1.6,4.2,4,3.8,'#cb7c37');el(-1.6,4.2,2.2,2,'#8a4621');el(-1.6,4.2,1.1,1.1,gold)})
 icon('iconBarrel',()=>{
  poly([[-5,-7],[5,-7],[7,.6],[5,8.4],[-5,8.4],[-7,.6]],'#a75a2b');poly([[-3.6,-7],[-.6,-7],[-.6,8.4],[-3.6,8.4],[-5,.6]],'#d98a3c');box(-6.2,-4.8,12.4,1.7,'#6d879b');box(-6.2,4.6,12.4,1.7,'#6d879b')
  el(0,.4,2.8,2.4,'#fff1dc');box(-1,1.6,2,1.8,'#fff1dc');line([[0,-7],[1,-8.6]],'#ffe49a',1.2);return[[-1.1,.4,ink],[1.1,.4,ink],[2.2,-8.6,'#ff7a2e']]})
 icon('iconAnchor',()=>{
  const m='#c9c2ea',d='#8f86c4';el(0,-6.8,2.5,2.3,m);line([[0,-4.6],[0,7]],m,2.6);line([[-4.6,-2.6],[4.6,-2.6]],m,2);line([[-7,2],[-5.4,5.6],[0,7.8],[5.4,5.6],[7,2]],d,2.4);both(j=>poly([[j*9,2.8],[j*7.2,-1.4],[j*4.4,2.8]],m));box(.4,-4,1,11,d)
  return[[-.5,-6.6,ink],[.5,-6.6,ink]]})
 icon('electric',()=>{poly([[1,-8.8],[7,-8.8],[2.8,-2.2],[7.2,-2.2],[-4.8,8.8],[-1.6,1],[-6.6,1]],'#ffd84f');poly([[1,-8.8],[3.4,-8.8],[-2.6,1],[-6.6,1]],'#fff8c8');poly([[7.2,-2.2],[-4.8,8.8],[-2.6,3.6],[3,-1]],'#f39a27')})
 icon('defense',()=>{const sh=k=>[[0,-8.8*k],[7.8*k,-6.2*k],[6.6*k,3*k],[0,8.8*k],[-6.6*k,3*k],[-7.8*k,-6.2*k]];poly(sh(1),gold);poly(sh(.76),'#4f9fd0');poly(sh(.76).slice(0,4),'#24608f');el(0,-.6,2.2,2.2,gold);el(-.3,-.9,1.1,1.1,'#fff8c8')})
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
  // A drowned temple: a ring of columns, some fallen, round a mosaic.
  [96,()=>{el(0,0,34,30,stoneD);el(0,-1,30,26,'#76867a');el(0,-1,19,16,'#4a7d74');el(0,-1,12,10,'#76867a');el(0,-1,6,5,'#d9b45a')
   for(let i=0;i<8;i++){const a=i*TAU/8+.3,x=cos(a)*31,y=sin(a)*27;if(i===2||i===5){line([[x,y],[x+cos(a+1.9)*16,y+sin(a+1.9)*14]],stone,6);el(x+cos(a+1.9)*19,y+sin(a+1.9)*17,3,3,stoneD);continue}
    box(x-3,y-12,6,13,stone);box(x+1,y-12,2,13,stoneD);box(x-4.4,y-14,8.8,3,'#c6d0bd');box(x-4.4,y,8.8,2.6,stoneD)}
   return[[0,-1,'#fff3b0']]}],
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
 const eye=(x,y,state,p=0)=>[x,y,state===1?'#ffffff':state===3?'#6b6b7a':'#ffe359']
 const S=Math.sin,C=Math.cos,up=p=>Math.max(0,S(p))
 const deepArt={
  glass:[18,16,8,(p,st)=>{const w=S(p)*(st===5?3:1.8),gut=1.5+.7*up(p*2);poly([[-3,w*.3],[-7.4,w-2.8],[-6,w],[-7.4,w+2.8]],'#7fd6c8');el(0,0,4.8,2.8,'#bdf3e8');el(-.4,0,gut,gut*.8,'#ffb03a');for(const j of [-1,1])line([[0,j*2],[-2.4,j*(3.6+up(p+j))]],'#7fd6c8',1);line([[-1,-1.6],[2,-1.8]],'#ffffff',.8);return[[3,-1,ink],[3,1,ink]]}],
  pike:[30,16,8,(p,st)=>{const a=st===2?.6:st===1?.25:1,y=x=>S(p+x*.42)*2.2*a*(8-x)/16,jaw=st===5?up(p*2)*3.6:st===1?3:st===3?2.6:up(p)*1.2,pts=[-9,-6,-3,0,3,6];
   poly([[-7,y(-7)],[-13.4,y(-12)-4.6],[-10.6,y(-10)],[-13.4,y(-12)+4.6]],'#8aa07a');for(let i=0;i<pts.length;i++)el(pts[i],y(pts[i]),2.8,[1.6,2.4,3,3.4,3.4,3][i],'#b9c99a')
   for(const x of [-5,-2,1])line([[x,y(x)-2.4],[x-1,y(x)+2.4]],'#5f7358',.9);poly([[-2,y(-2)-3],[1,y(1)-6.6-up(p)],[3,y(3)-3]],'#8aa07a')
   poly([[5,y(5)-2.6],[13.6,y(6)-.6-jaw*.5],[6,y(5)]],'#d8e2b6');poly([[4,y(4)+.6],[13.4,y(6)+1.4+jaw],[5,y(5)+3.4]],'#8aa07a');for(const x of [7,9,11])box(x,y(6)+.4-jaw*.2,1,1.4,'#ffffff');return[eye(5,y(5)-2,st),eye(5,y(5)+2,st)]}],
  roller:[30,16,8,(p,st)=>{if(st===2){el(0,0,10,10,'#8d6f9e');for(let i=0;i<5;i++){const x=((i*4+p/TAU*4)%20)-10,h=Math.sqrt(Math.max(0,96-x*x));line([[x,-h],[x+1.6,0],[x,h]],'#5a4470',1.2)}el(-2.6,-3,3,2,'#b99cc9');return[]}
   const curl=st===5?up(p)*3:0,w=10-curl*.8
   for(const j of [-1,1])for(let i=0;i<4;i++){const k=S(p*2+i*1.7+(j<0?0:2)),x=-5+i*3.6;line([[x,j*5],[x+k*2,j*(9.6+(st===3?0:up(p*2+i))*1.4-curl)]],'#c89a7a',1.3)}
   el(0,0,w,7.4+curl*.6,'#8d6f9e');for(const x of [-5,-1,3])line([[x*w/10,-6.6],[x*w/10+.6+S(p+x)*.6,6.6]],'#5a4470',1);el(w-2.4,0,3,4,'#b99cc9');for(const j of [-1,1]){const feel=S(p*(st===5?3:1)+j*1.6)*2.6;line([[w-1,j*2],[w+2.2,j*4.4+feel],[w+3.6,j*3.4+feel*1.6]],'#c89a7a',.9)}
   return st===5&&S(p*2)>.7?[]:[eye(w-2,-2,st),eye(w-2,2,st)]}],
  lurker:[32,16,8,(p,st)=>{if(!st||st===5){el(0,0,12,11,'#2b1c33');el(0,0,9,8,'#160c1d');const look=S(p)*2.4,shut=S(p*2)>.93
    if(st===5){line([[2,0],[8+up(p)*5,S(p*3)*3]],'#e0566a',2);el(9+up(p)*5,S(p*3)*3,1.6,1.6,'#e0566a')}
    return shut?[]:[[3,Math.round(-3+look),'#ff5f7a'],[4,Math.round(-3+look),'#ffd0d8'],[3,Math.round(3+look),'#ff5f7a'],[4,Math.round(3+look),'#ffd0d8']]}
   const sway=S(p*2)*1.6,gape=st===2?S(p*2)*2+3.4:st===1?up(p*3)*2+1:1.4
   el(-9,sway,6,5,'#8c3552');el(-3,-sway*.6,6,5.6,'#a83f5c');for(const x of [-9,-3])for(const j of [-1,1])line([[x,j*4],[x-2,j*(7+up(p*3+x))]],'#c7516a',1);el(3,sway*.4,7,6.6,'#c7516a')
   poly([[5,-4],[13.6,-gape-1.6],[6,-.6]],'#f2e6c4');poly([[5,4],[13.6,gape+1.6],[6,.6]],'#f2e6c4');el(7,sway*.4,3,1+gape*.5,'#2b1c33');return[eye(4,-3.4,st),eye(4,3.4,st)]}],
  jelly:[34,8,8,(p,st)=>{const beat=S(p),long=8-beat*1.8+(st===5?2.5:0),wide=9+beat*1.8+(st===5?up(p)*2:0)
   for(let i=-2;i<=2;i++){const pts=[];for(let k=0;k<5;k++)pts.push([-k*3.2+(k?-beat:0),i*3+S(p-k*1.1+i)*k*.8]);line(pts,i&1?'#e0a8ff':'#a866e8',1.2)}
   el(2,0,long,wide,'#9a5fe0');el(3,0,long-2,wide*.7,'#c99cff');for(let i=0;i<3;i++)el(1+C(p+i*2.1)*3,S(p+i*2.1)*4,1.3,1.3,'#ff9ee0');el(4.6,-2,1.4,2,'#f0dcff');return S(p+2)>.3?[[2,3,'#ffffff'],[1,-4,'#ffffff']]:[]}],
  jellyling:[20,8,8,(p,st)=>{const beat=S(p);for(let i=-1;i<=1;i++){const pts=[];for(let k=0;k<4;k++)pts.push([-k*2.4,i*2.4+S(p-k*1.3+i)*k*.7]);line(pts,'#c58bff',.9)}el(1,0,4.4-beat,5+beat,'#9a5fe0');el(2,0,2.6-beat*.5,3,'#c99cff');return[[2,-1,'#ffffff'],...(st===5?[[2,1,'#ffffff']]:[])]}],
  lobber:[34,16,8,(p,st)=>{const wind=st===1?up(p*2)*2:0,dy=S(p)*.8
   for(let i=0;i<5;i++){const y=(i-2)*2.6,reach=st===5?S(p+i*1.3)*4:S(p+i)*1.8;line([[3,y*.6],[8+reach*.4,y+reach],[11+reach*.7,y*1.3-reach*.8]],'#e8875f',1.6)}
   el(-3-wind,dy,9.4,8.8,'#d9a24e');el(-4-wind,dy,6.4,6,'#a86b32');const turn=st===5?p:st===2?p*2:0;el(-4.6-wind+C(turn),dy+S(turn),3.6,3.4,'#d9a24e');el(-5-wind,dy,1.4,1.4,'#6d3f1c');el(5,dy*.5,3.6,4.6+up(p)*.6,'#f3a579')
   if(st===5){const k=up(p);el(12,-7+k*4,2.6,2.6,'#3b1550');el(12,7-k*4,2.2,2.2,'#3b1550')}else if(st===1||st===0&&S(p)>.9)el(11,0,1.4+wind,1.4+wind,'#3b1550')
   return S(p*1+4)>.95?[]:[eye(6,-3,st),eye(6,3,st)]}],
  shield:[42,32,8,(p,st)=>{const step=S(p*2),raise=st===5?up(p)*5:0,push=S(p)*1.2
   for(const j of [-1,1]){for(let i=0;i<3;i++){const k=(i&1?step:-step)*j*2;line([[-7+i*3.6,j*6],[-9+i*4+k,j*(12.6+up(p*2+i)*1.2)]],'#c9613f',1.9)}
    const cx=8-raise*1.6,cy=j*(11+raise),snap=st===5?up(p*3)*2.6:up(p+j)*1.2;line([[2,j*7],[cx,cy]],'#a8492e',2.6);el(cx+1,cy,3,2.6,'#e86a45');line([[cx+2,cy-1],[cx+5.6,cy-1.4-snap]],'#e86a45',1.6);line([[cx+2,cy+1],[cx+5.6,cy+1.4+snap]],'#e86a45',1.6)}
   el(-2,0,8.6,9+step*.4,'#d97a4a');el(-3,0,5,6,'#b35a36');const o=push;poly([[8+o,-13],[13+o,-11],[15+o,0],[13+o,11],[8+o,13],[10+o,0]],'#a9b8a6');line([[11+o,-9],[12.6+o,0],[11+o,9]],'#6f8578',1.4);box(10+o,-2,3,4,S(p)>.6?'#fff3b0':'#d9b45a')
   for(const j of [-1,1])line([[3,j*2.6],[5.6,j*(4+S(p*2+j))]],'#d97a4a',1.4);return[[6,Math.round(-4-S(p*2-1)*.6),ink],[6,Math.round(4+S(p*2+1)*.6),ink]]}],
  lamprey:[30,16,8,(p,st)=>{const amp=st===5?4:st===3?1:2.8,y=x=>S(p+x*.45)*amp*(9-x)/20,pts=[];for(let x=-13;x<=5;x+=2)pts.push([x,y(x)])
   line(pts,'#6d7f4a',3.8);line(pts.slice(2,-2).map(q=>[q[0],q[1]-.8]),'#94a864',1.2);const suck=1+up(p*2)*.7;el(6,y(6),3.6,3.8,'#8c9e5c');el(7.6,y(6),2*suck,2.2*suck,'#e0566a');el(7.8,y(6),.8*suck,.9*suck,'#3a0f18');return[[5,y(5)-2,'#ffe359'],[5,y(5)+2,'#ffe359']]}],
  marrow:[96,16,6,(p,st)=>{const bone='#e8e0c4',dim='#a89f86',a=st===2?3:st===3?1.5:6,y=x=>S(p+x*.07)*a*(20-x)/50,jaw=st===5?up(p)*9:st===1?7:st===3?4:up(p)*3,spine=[];for(let x=-38;x<=16;x+=6)spine.push([x,y(x)])
   line(spine,dim,5);const tail=y(-42)*1.5;poly([[-34,y(-34)],[-46,tail-12],[-39,tail],[-46,tail+12]],bone)
   for(let i=0;i<6;i++){const x=-24+i*7.4,w=13+S(i*.6+.4)*9+S(p*2-i*.7)*1.6;for(const j of [-1,1])line([[x,y(x)],[x+3,y(x)+j*w*.7],[x-2-up(p-i)*2,y(x)+j*w]],bone,2.6);el(x,y(x),2.8,2.6,bone)}
   for(const j of [-1,1])line([[0,y(0)+j*8],[-4+S(p+j)*5,y(0)+j*24],[-14+S(p+j)*7,y(0)+j*30]],dim,2.6)
   const h=y(20);poly([[14,h-15],[32,h-10],[44,h-2-jaw*.6],[30,h-1],[19,h]],bone);poly([[14,h+15],[32,h+10],[44,h+2+jaw*.6],[30,h+1],[19,h]],bone);poly([[20,h],[34,h-jaw*.5],[34,h+jaw*.5]],ink);for(const x of [30,35,40])for(const j of [-1,1])poly([[x,h+j*(1+jaw*.5)],[x+2,h+j*(1+jaw*.5)],[x+1,h+j*Math.max(0,jaw*.5-2)]],'#ffffff')
   const glow=1.8+up(p*2)*.6;for(const j of [-1,1]){el(22,h+j*8,4,4.4,ink);el(23,h+j*8,glow,glow*1.1,st===3?'#6b6b7a':st?'#ff5f46':'#7affd0')}return[]}],
  pearl:[84,1,8,(p,st)=>{const lip=(y,d,a,b,wave)=>{poly([[-34,y],[-30,y+d*(18+wave)],[-18,y+d*14],[-7,y+d*(25+wave)],[5,y+d*15],[17,y+d*(24+wave)],[27,y+d*13],[34,y],[20,y+d*3],[-20,y+d*3]],a);for(let i=-2;i<=2;i++)line([[i*5,y+d*3],[i*12,y+d*16]],b,1.6)}
   if(st===2){const b=S(p);lip(-10-b,-1,'#c98fb6','#8d5f86',b);el(0,0,28,15+b,'#4a1f45');for(let i=-3;i<=3;i++)line([[i*7,8],[i*8+S(p+i)*3,15+S(p*2+i)*2]],'#c95f8a',2.4);el(0,3,22,11,'#e8779c');el(0,2+b*1.4,11+up(p*2),10,'#fdf6ff');el(-3+C(p)*3,-1+b*2,4,3.6,'#ffffff');el(3,5,3,2.4,'#cdbbe8');lip(12+b,1,'#b47aa8','#8d5f86',b)
    return[...[-15,15].flatMap(x=>[[x,-2+Math.round(b),ink],[x,-3+Math.round(b),'#ffe359'],[x+1,-3+Math.round(b),'#ffe359']])]}
   const gap=st===1?2+up(p*3)*4:st===5?up(p)*7:up(p)*1.6,dx=st===1?S(p*4)*1.4:0;el(dx,0,26,gap,'#4a1f45');if(gap>2.5){el(dx+S(p)*6,0,Math.min(7,gap),Math.min(4,gap*.7),'#fdf6ff')}lip(-gap*.7-1,-1,'#c98fb6','#8d5f86',0);lip(gap*.7+1,1,'#a86f9c','#7a4f74',0);if(gap<1)line([[-33,0],[33,0]],ink,1.4)
   const glint=Math.floor(p/TAU*8);return glint<3?[[-20+glint*14,-9,'#ffffff'],[-19+glint*14,-9,'#ffffff'],[-20+glint*14,-10,'#ffffff']]:[]}],
  undertow:[72,32,6,(p,st)=>{const hide='#2f6f8f',pale='#7fd0d8',jaw=st===5?up(p)*10:st===2?5+S(p*2)*3:up(p)*3,flap=S(p)*4
   for(const j of [-1,1]){poly([[-10,j*13],[-30,j*(23+flap)],[-16,j*8]],'#c95f8a');poly([[-2,j*15],[-15,j*(28+S(p+1.4)*5)],[4,j*13]],'#e0799f')}
   el(-8,0,18,15,hide);el(6,0,17,12,hide);for(const j of [-1,1]){poly([[10,j*11],[30,j*(4+jaw*.6)],[30,j*(1+jaw*.5)],[14,j*1]],hide);for(const x of [19,23,27])poly([[x,j*(1.4+jaw*.45)],[x+2,j*(1.4+jaw*.45)],[x+1,j*Math.max(.2,jaw*.45-2.6)]],'#f2fff5')}
   poly([[14,-1],[30,-jaw*.5],[30,jaw*.5],[14,1]],'#14334a');if(jaw>2.5){const flick=S(p*3)*2.4;line([[16,0],[28,flick],[33,flick-1.6]],'#e0566a',1.4);line([[28,flick],[33,flick+1.6]],'#e0566a',1.2)}
   for(const j of [-1,1]){line([[18,j*8],[29,j*(13+S(p+j)*3)],[31+S(p)*3,j*(20+S(p*2)*2)]],pale,1.6);el(8,j*7.4,4.6,3.6,ink);el(9,j*7.4,2.8,st!==5&&S(p+3)>.92?.6:2.2,st===3?'#6b6b7a':'#ffd045');box(9,j*7.4-1.6,1,3.2,ink)}
   line([[-22,0],[2,0]],pale,3);for(const [i,x] of [-18,-10,-2].entries()){line([[x,-7],[x+3,0],[x,7]],'#1f4f6c',1.4);if(S(p-i*1.6)>.5)el(x+1,0,1.6,1.6,'#e8ffff')}return[]}],
  coil:[40,16,8,(p,st)=>{const fin=S(p)*4;for(const j of [-1,1])poly([[-4,j*11],[-10-fin,j*(17+up(p+j)*2)],[5,j*10]],'#c95f8a');el(0,0,14,13+S(p)*.7,'#2f6f8f');el(0,0,9,8.4,'#3b86a3');line([[-12,0],[12,0]],'#7fd0d8',3);line([[-6,-9],[-2,0],[-6,9]],'#1f4f6c',1.4);if(S(p)>.55)el(2,0,2.4,2.4,'#e8ffff');return[]}],
  orb:[12,1,1,()=>{el(0,0,4.4,4.4,'#f3e9ff');el(-1,-1,1.6,1.6,'#ffffff');el(1.4,1.6,2,1.6,'#c9a8e8');return[]}],
  bubble:[10,1,1,()=>{el(0,0,3.4,3.4,'#8fd8cf');el(0,0,2,2,'#1d5a4a');el(-1,-1,.9,.9,'#ffffff');return[]}],
  rib:[22,8,1,()=>{line([[-8,5],[-4,-5],[4,-6],[8,3]],'#e8e0c4',3);el(-8,5,2,2,'#e8e0c4');el(8,3,2,2,'#e8e0c4');return[]}],
  sting:[18,1,8,p=>{for(const [i,[x,y,r]] of [[-3,1,4],[3,-2,3.6],[2,4,2.6],[-1,-4,2]].entries())el(x+C(p+i*2),y+S(p+i*1.4),r*(1+S(p+i)*.18),r*.8,'#7b3fb0');el(-2,S(p),1.6,1.4,'#c58bff');el(3,-2,1,1,'#f0dcff');return[]}],
  inkbomb:[20,1,8,p=>{el(0,0,6.6+S(p)*.8,6.6-S(p)*.8,'#3b1550');el(-2,-2,2,2,'#9a5fe0');el(C(p)*7,S(p)*7,1.6,1.6,'#3b1550');el(C(p+3)*7,S(p+3)*7,1.2,1.2,'#3b1550');return[]}]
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

const iconMap={flintlock:'gun',harpoon:'iconHarpoon',broadside:'gunboat',cannon:'gunboat',barrels:'iconBarrel',barrel:'iconBarrel',anchors:'iconAnchor',anchor:'iconAnchor',lightning:'electric',bolt:'electric',shield:'defense',sail:'iconSail',coin:'iconCoin',kraken:'iconKraken'}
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
// A small chart of the channels around (x,y), for the corner of the screen.
g.drawChart=(ctx,T,x,y,cx,cy,rad,range)=>{for(let j=-rad;j<rad;j+=2)for(let i=-rad;i<rad;i+=2){if(Math.hypot(i+1,j+1)>rad)continue;const wx=x+(i+1)/rad*range,wy=y+(j+1)/rad*range;ctx.fillStyle=Math.hypot(wx,wy)>WORLD_RADIUS?'#3b1d63':T.depth(wx,wy)>0?'#2b6e48':'#b08a66';ctx.fillRect(cx+i,cy+j,2,2)}}
const STORM_GLSL="uniform float stormTime;\nfloat hsh(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\nfloat nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1.,0.)),f.x),mix(hsh(i+vec2(0.,1.)),hsh(i+vec2(1.,1.)),f.x),f.y);}\nvec2 spin(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}\nvoid storm(){\n vec2 g=floor(wp.xy*.5),q=g*2.+1.;\n float r=length(q*.01)*100.,R=wp.z,T=stormTime;\n if(r<R-190.)discard;\n float a=atan(q.y,q.x),dth=mod(mod(g.x,2.)*2.+mod(g.y,2.)*3.,4.)/4.;\n float swell=sin(a*90.+T*1.9)*22.+sin(a*151.-T*2.7)*13.+sin(a*47.+T*1.1)*28.;\n float n1=nz(spin(q,T*.021)/130.),n2=nz(spin(q,-T*.034)/57.+19.);\n float e=r-R+swell+(n1-.5)*90.+(n2-.5)*45.;\n if(e<-62.)discard;\n if(e<-34.){if(dth>(e+62.)/28.||n2<.45)discard;gl_FragColor=vec4(.55,.42,.85,.85);return;}\n vec3 col;\n if(e<30.){\n  float churn=nz(spin(q,T*.09)/17.)+(dth-.5)*.25;\n  col=e<-12.?(churn>.5?vec3(.98,.93,1.):vec3(.80,.66,.98)):(churn>.62?vec3(.94,.86,1.):churn>.38?vec3(.66,.47,.91):vec3(.47,.27,.73));\n }else{\n  float far=e-30.;\n  vec2 warp=vec2(nz(spin(q,T*.05)/240.+7.),nz(spin(q,-T*.04)/240.+31.))-.5;\n  float roll=nz((spin(q,T*.028)+warp*260.)/150.),curl=nz((spin(q,-T*.046)-warp*190.)/66.+3.);\n  float wave=sin(far/34.-T*2.2+roll*9.+sin(a*63.+T*.8)*1.6);\n  float v=roll*.55+curl*.45+wave*.17-far/900.+(dth-.5)*.09;\n  col=v>.72?vec3(.71,.42,.93):v>.60?vec3(.52,.27,.77):v>.49?vec3(.37,.17,.60):v>.38?vec3(.25,.11,.45):v>.27?vec3(.16,.07,.31):vec3(.08,.04,.18);\n  if(wave>.93&&curl>.55&&far<420.)col=vec3(.86,.62,1.);\n }\n gl_FragColor=vec4(col,1.);\n}\n"
class Renderer{constructor(canvas){this.canvas=canvas;const gl=this.gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL is required');let vs='attribute vec2 a;attribute vec2 uv;attribute vec4 color;uniform vec2 resolution;uniform vec4 rim;varying vec2 v;varying vec4 c;varying vec3 wp;void main(){gl_Position=vec4(a/resolution*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);v=uv;c=color;wp=vec3((a-rim.xy)/rim.z,rim.w);}';let fs='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v;varying vec4 c;varying vec3 wp;uniform sampler2D tex;uniform float vs;uniform float plain;\n'+STORM_GLSL+'void main(){if(plain>1.5){storm();return;}if(plain>.5){gl_FragColor=texture2D(tex,v)*c;return;}vec4 px=texture2D(tex,vec2(v.x,v.y*vs))*c;if((v.y>=.75&&v.y<1.&&(v.x<.25||v.x>=.5)||v.y>=1.&&v.y<1.09375&&v.x<.234375)){vec2 q=floor(wp.xy*.5)*2.+1.;float r=length(q*.01)*100.,a=atan(q.y,q.x);float gap=max(max(.23-abs(a-.75),.24-abs(a-1.57)),.23-abs(a-2.39));float wf=clamp((gap+.038)*24.,0.,1.);float wob=floor((sin(a*37.)*5.+sin(a*83.)*3.)*.5)*2.;float lim=wp.z+(1.-wf)*190.+wob;if(r>lim)discard;if(v.x<.25&&wf>.5&&r>lim-68.){float b=(r-(lim-68.))/68.;if(b>.86)px.rgb=vec3(.92,1.,1.);else if(b>.60)px.rgb=mix(px.rgb,vec3(.40,.92,.97),.68);else if(b>.28)px.rgb=mix(px.rgb,vec3(.15,.76,.88),.40);}}gl_FragColor=px;}';function shader(type,s){let x=gl.createShader(type);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x}let prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);this.res=gl.getUniformLocation(prog,'resolution');this.rimLoc=gl.getUniformLocation(prog,'rim');this.vs=gl.getUniformLocation(prog,'vs');this.plain=gl.getUniformLocation(prog,'plain');this.prog=prog;this.stormTime=gl.getUniformLocation(prog,'stormTime');gl.uniform1f(this.vs,1);let tex=this.atlasTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);this.data=new Float32Array(6*8*20000);gl.bufferData(gl.ARRAY_BUFFER,this.data.byteLength,gl.DYNAMIC_DRAW);for(let [name,n,off] of [['a',2,0],['uv',2,8],['color',4,16]]){let l=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,32,off)}gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);this.resize()}
// Pixel mode: 0 = classic, 1 = about 640x360 with one art pixel per 2 world units.
setPixel(mode){this.pixel=mode;if(mode&&!this.mini)this.loadMini();this.resize()}
// Doubles the texture height: the classic atlas stays on top and pixel-mode sprites fill the lower half.
loadMini(){
 const gl=this.gl;this.mini={};if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096)return
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2048,4096,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.uniform1f(this.vs,.5)
 this.mini=bakeMini((img,x,y)=>gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,img))
}
resize(){this.canvas.style.cssText='';this.px=0;if(this.pixel)return this.resizePixel();let d=Math.min(devicePixelRatio||1,1.5,Math.max(.75,1200/innerWidth));this.w=this.cw=innerWidth;this.h=this.ch=innerHeight;this.canvas.width=Math.round(this.w*d);this.canvas.height=Math.round(this.h*d);this.gl.viewport(0,0,this.canvas.width,this.canvas.height);this.gl.uniform2f(this.res,this.w,this.h);this.scale=Math.min(this.h/720,this.w/850);this.scale=Math.max(.55,this.scale)}
// Draws into a tiny canvas that CSS enlarges by a whole number of device pixels. It is centred, and at least one art pixel larger than the window on every side.
resizePixel(){
 const dpr=devicePixelRatio||1,st=this.canvas.style;this.w=innerWidth;this.h=innerHeight
 const dw=Math.round(this.w*dpr),dh=Math.round(this.h*dpr),z=Math.max(1,Math.round(Math.max(.55,Math.min(this.h/720,this.w/850))*dpr*2))
 const vw=Math.ceil(dw/z/2)*2+2,vh=Math.ceil(dh/z/2)*2+2
 this.px=z/dpr;this.scale=this.px/2;this.cw=vw*this.px;this.ch=vh*this.px
 this.canvas.width=vw;this.canvas.height=vh;this.gl.viewport(0,0,vw,vh);this.gl.uniform2f(this.res,this.cw,this.ch)
 st.position='absolute';st.width=this.cw+'px';st.height=this.ch+'px';st.left=Math.round((dw-vw*z)/2)/dpr+'px';st.top=Math.round((dh-vh*z)/2)/dpr+'px'
}
snap(v){return Math.round(v/this.px)*this.px}
// 32 facings keep a sprite's pixels still between turns. Lightning keeps its exact angle so it still meets its targets.
facing(name,a){return name.startsWith('arc')?a:Math.round(a/TAU*32)/32*TAU}
// Lightning in pixel mode: a jagged line of small square blocks, so it is never stretched.
bolt(x0,y0,x1,y1,k,a){
 const u=this.px,len=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/len,ny=(x1-x0)/len,segs=Math.max(2,Math.round(len/(12*u))),pts=[]
 for(let i=0;i<=segs;i++){const j=i&&i<segs?(field[(k*131+i*17+Math.floor(len))&65535]-.5)*14*u:0;pts.push([x0+(x1-x0)*i/segs+nx*j,y0+(y1-y0)*i/segs+ny*j])}
 for(const [size,step,r,g,b,al] of [[6,5,.45,.3,1,.5],[2,1.5,.92,.98,1,1]])for(let i=1;i<pts.length;i++){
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
  else if(o.kind==='rib')put('rib',o.x,o.y,0,0,o.id*2.4,[1,1,1],o.t/o.max<.2&&blink?.4:1)
  else{const u=Math.max(0,Math.min(1,o.t/o.max)),n=Math.round(o.r/4),spin=t*1.5
   for(let i=0;i<n;i++){const a=i/n*TAU+spin;put('orb',o.x+Math.cos(a)*o.r,o.y+Math.sin(a)*o.r,0,0,0,[.62,.3,.85],.9)}
   put('inkbomb',o.x,o.y,f,0,0,[1,1,1],1,u*u*150)}}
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
  if(e.type==='glass'){if(antic)angle+=u*TAU;lift=Math.sin(t*5+e.id)*2}
  else if(e.type==='pike'){if(!state)angle+=Math.sin(t*3+e.id)*.12}
  else if(e.type==='roller'){if(e.state===2)lift=Math.abs(Math.sin(t*11+e.id))*5;else if(antic)angle+=Math.sin(u*TAU*3)*.45}
  else if(e.type==='jelly'||e.type==='jellyling'){lift=Math.sin(t*(e.type==='jelly'?5:7.5)+e.id)*3+(antic?Math.sin(u*Math.PI)*9:0)}
  else if(e.type==='lobber'){lift=Math.sin(t*2+e.id)*3;if(e.state===1)x+=Math.sin(t*30)*1.5}
  else if(e.type==='shield'){if(antic)lift=Math.abs(Math.sin(u*TAU*2))*5}
  else if(e.type==='lamprey'){if(antic&&e.latch===undefined)angle+=u*TAU;else if(!state)angle+=Math.sin(t*8+e.id)*.25}
  else if(e.type==='pearl')lift=Math.sin(t*1.4)*2
  if(e.state===1){x+=Math.sin(t*40+e.id)*2}
  if(e.state===3&&e.type!=='lurker')angle+=Math.sin(t*9+e.id)*.3
  const c=e.hit>0?[1,.45,.45]:iced(e)?[.55,.85,1]:e.state===3?[.7,.7,.85]:[1,1,1]
  // A charge leaves ghosts of itself and a froth of bubbles behind.
  if(e.state===2&&(e.type==='pike'||e.type==='marrow'||e.type==='roller'))for(let i=3;i;i--){const back=i*(e.r*.7+6),bx=x-Math.cos(angle)*back,by=y-Math.sin(angle)*back;put(e.type,bx,by,phase-i*.12,state,angle,[.6,1,.9],.34-i*.08,lift);bubble(bx,by,(t*3+i*.33+e.id)%1)}
   put(e.type,x,y,phase,state,angle,c,e.type==='glass'?.88:1,lift)
  if(e.type==='jelly'&&antic||e.type==='pearl'&&e.state!==1&&clock<3)for(let i=0;i<4;i++)bubble(x+(i-1.5)*9,y-e.r*.5,(t*1.4+i*.27)%1)
  if(e.type==='marrow'&&antic)for(let i=0;i<5;i++)bubble(x+Math.cos(angle)*58+(i-2)*7,y+Math.sin(angle)*58,(t*2+i*.21)%1)
  if(e.type==='undertow'&&antic)for(let i=0;i<14;i++){const a=angle+(i/14-.5)*2.2,d=60+u*70;put('bubble',x+Math.cos(a)*d,y+Math.sin(a)*d,0,0,0,[1,1,1],1-u)}
  if(e.type==='lobber'&&e.state===1)put('inkbomb',x,y,t*3,0,0,[1,1,1],1,26)
  if((e.type==='glass'||e.type==='pike'||e.type==='lamprey')&&(e.id+Math.floor(t*2))%11===0)bubble(x+Math.cos(angle)*e.r,y+Math.sin(angle)*e.r,(t*2)%1)
  if(e.state===3&&e.type!=='lurker')for(let i=0;i<3;i++){const a=t*5+i*TAU/3;put('orb',x+Math.cos(a)*(e.r*.8+4),y-e.r+Math.sin(a)*5,0,0,0,[1,.9,.4])}}
 this.flush();gl.uniform1f(this.plain,0);gl.bindTexture(gl.TEXTURE_2D,this.atlasTex)
}
// Draws the seabed chunks in view, painting any that are new. Sixty-four of them fit one 2048 texture; the least recently seen is replaced.
seabed(T,ox,oy,sc,w,h){
 const gl=this.gl
 if(!this.ground){const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2048,2048,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);this.ground={tex}}
 const G=this.ground
 if(G.terrain!==T){const set=bakeMini(()=>{});Object.assign(G,{terrain:T,slots:new Map(),stamp:0,props:strew(T),images:set.props.map(([n,art])=>set.prop(n,art))})}
 G.stamp++;this.flush();gl.bindTexture(gl.TEXTURE_2D,G.tex)
 const load=(cx,cy)=>{const key=cx+','+cy;let q=G.slots.get(key)
  if(!q){let i=G.slots.size;if(i>=64){let old,at=1e18;for(const [k,v] of G.slots)if(v.seen<at){at=v.seen;old=k}i=G.slots.get(old).i;G.slots.delete(old)}
   G.slots.set(key,q={i,seen:0});gl.texSubImage2D(gl.TEXTURE_2D,0,(i%8)*CHUNK,(i>>3)*CHUNK,gl.RGBA,gl.UNSIGNED_BYTE,paintChunk(T,cx,cy,G.props,G.images))}
  q.seen=G.stamp;return q}
 const ax=Math.floor(-ox/sc/WSPAN),bx=Math.floor((w-ox)/sc/WSPAN),ay=Math.floor(-oy/sc/WSPAN),by=Math.floor((h-oy)/sc/WSPAN),size=WSPAN*sc,d=this.data
 for(let cx=ax;cx<=bx;cx++)for(let cy=ay;cy<=by;cy++){const q=load(cx,cy),u=(q.i%8)/8,v=(q.i>>3)/8,X=cx*size+ox,Y=cy*size+oy
  if(this.n>=d.length-48)break
  for(let i=0;i<6;i++){const right=i===1||i===2||i===4,down=i===2||i>=4;let n=this.n;d[n++]=X+(right?size:0);d[n++]=Y+(down?size:0);d[n++]=u+(right?.125:0);d[n++]=v+(down?.125:0);d[n++]=1;d[n++]=1;d[n++]=1;d[n++]=1;this.n=n}}
 gl.uniform1f(this.plain,1);this.flush();gl.uniform1f(this.plain,0)
 // One chunk a frame is painted ahead of the view, so sailing on does not stutter.
 ahead:for(let cx=ax-1;cx<=bx+1;cx++)for(let cy=ay-1;cy<=by+1;cy++)if(!G.slots.has(cx+','+cy)){load(cx,cy);break ahead}
 gl.bindTexture(gl.TEXTURE_2D,this.atlasTex)
}
flush(){if(this.n)this.end();this.n=0}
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
 const winEl=s.bossKilled?Math.max(0,time-win.at):-1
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
   const sm=u=>u*u*(3-2*u),pIn=sm(Math.min(1,winEl/.35)),pOut=winEl<2.35?1:sm(Math.max(0,1-(winEl-2.35)/1.05)),pan=.55*pIn*pOut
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
   let wf=Math.max(0,Math.min(1,(gap+.038)*24)),wob=Math.floor((sin(a*37)*5+sin(a*83)*3)*.5)*2,lim=WORLD_RADIUS+(1-wf)*190+wob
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
   for(let i=-30;i<=30;i++){const n=Math.round(at*WORLD_RADIUS/90)+i,a=n*90/WORLD_RADIUS,beat=(t*1.3+field[n&65535]*5)%1,rr=WORLD_RADIUS-20-beat*34;Q('spray'+Math.min(7,Math.floor(beat*8)),cos(a)*rr,sin(a)*rr,90,90,a,1,1,1,1-beat)}
   const cycle=Math.floor(t*1.7),flash=(t*1.7)%1
   if(flash<.3){const a=at+(field[cycle&65535]-.5)*.3,far=WORLD_RADIUS+60,end=far+160+field[(cycle*7)&65535]*140;if(this.px)this.bolt(cos(a)*far*sc+ox,sin(a)*far*sc+oy,cos(a+.02)*end*sc+ox,sin(a+.02)*end*sc+oy,cycle,1-flash*3);Q('shine',cos(a)*far,sin(a)*far,140,140,0,.7,.7,1,.8-flash*2)}}
 }
 for(let o of s.obstacles){let r=o.r;Q('lagoon',o.x,o.y,r*4.4,r*4.4,0,1,1,1,1-m*.58)}
 for(let o of s.obstacles){let r=o.r,d=r*2.42,surf=r*(2.49+.105*sin(t*2+o.x));if(this.px)Q('shore'+o.style,o.x,o.y,d+14,d+14,0,.77,1,1,.28+.22*sin(t*2+o.x));else Q('shore'+o.style,o.x,o.y,surf,surf,0,.77,1,1,.44);Q('shore'+o.style,o.x,o.y,d,d,0,1-m*.3,1-m*.28,1-m*.1)}
 for(let o of s.obstacles){let d=o.r*2.42;Q('beach'+o.style,o.x,o.y,d,d,0,1-m*.3,1-m*.28,1-m*.1)}
 for(let o of s.obstacles){let d=o.r*2.42;Q('canopy'+o.style,o.x,o.y,d,d,0,1-m*.3,1-m*.28,1-m*.1)}
 for(let l of s.loot){let f=sin(time*5+l.phase),sz=l.heal?30:l.value>4?19:14;Q(l.heal?'crate':'coin',l.x,l.y+f*1.5,sz*(l.heal?1:.77+.23*f),sz);if(f>.95)Q('shine',l.x+3,l.y-2,9,9)}
 for(let b of s.mines){Q('barrel',b.x,b.y,31,31,.1*sin(t*4));Q('shine',b.x,b.y-9,12,12,0,1,.55,.1,.75)}
 if(T)this.deepLayer(s,ox,oy,sc,w,h,t)
 for(let e of s.enemies){if(e.deep)continue;
 let ex=e.x,ey=e.y, ship=e.type==='skiff'||e.type==='ghost'||e.type==='flagship',boss=e.type==='kraken',size=e.r*(ship?2.6:2.35),a=boss?0:e.angle+Math.PI/2,f=Math.floor(t*(ship?6:12)+e.phase*3),ea=1
 if(iced(e)){Q(e.type+(ship?'_0':'0'),ex,ey,size,size,a,.62,1.25,1.7);const d=Math.min(44,size+8);Q('bubble',ex,ey,d,d,0,1,1,1,.9);if((e.id+Math.floor(t*6))%9===0)Q('shine',ex-size*.2,ey-size*.2,14,14);continue}
 if(winEl>1.25){let bu=Math.min(1,(winEl-1.25)/1.05);if(bu>=1)continue;let dx=ex-win.kx,dy=ey-win.ky,d=Math.hypot(dx,dy)||1;ex+=dx/d*bu*420;ey+=dy/d*bu*420;a+=bu*11;size*=1-bu*.45;ea=1-bu}
 if(e.type==='flagship')Q('surge',ex,ey,490,490,-t*1.2,.55,1,.9,(.22+.05*sin(t*3))*ea)
 if(ship||e.type==='shark'||e.type==='manta'||(e.type==='hermit'&&e.charge>0))Q('foam'+(f%8),ex-cos(e.angle)*e.r,ey-sin(e.angle)*e.r,size,size,a,1,1,1,(e.charge>0?.85:.46)*ea)
 if(e.scared>0){Q(e.type+(ship?'_'+(f%4):f%8),ex+2*Math.round(sin(t*30+e.id)),ey,size,size,a,.55,1.35,1.4,.85);continue}
 if(e.type==='fish'){
  // Stagger dives, and keep nearby threats at the surface.
  const depth=(.5+.5*sin(t*(3.4+.35*cos(e.phase))+e.phase))*Math.min(1,Math.max(0,(s.players.reduce((d,q)=>q.dead?d:Math.min(d,Math.hypot(ex-q.x,ey-q.y)),1e9)-55)/80))
  const sub=depth*depth
  Q('fish'+(f%8),ex,ey,size,size,a,1-.74*sub,e.hit?.47:1,e.hit?.46:1,(1-.42*sub)*ea)
  if(sub>.18)Q('fin',ex,ey,size*1.15,size*1.15,a,1,1,1,Math.min(1,sub*1.65)*ea)
  if(depth>.24&&depth<.68)Q('ripple'+(f%8),ex,ey,25,16,0,1,1,1,.62*sin((depth-.24)*7.14)*ea)
 }else Q(e.type+(ship?'_'+(f%4):f%8),ex,ey,size,size,a,1,e.hit?.47:1,e.hit?.46:1,(e.type==='ghost'||e.type==='flagship'?.88+.1*sin(t*4+e.phase):1)*ea)
 if(e.hit)Q('shine',ex,ey,size*.75,size*.75,t,1,.75,.42,e.hit*9*ea)}
 for(let e of s.effects){let f=e.life/e.max,u=1-f,x=e.x,y=e.y,r=e.r||24
 switch(e.kind){
 case 'bolt':{let dx=e.x2-x,dy=e.y2-y;if(this.px)this.bolt(x*sc+ox,y*sc+oy,e.x2*sc+ox,e.y2*sc+oy,k,Math.sqrt(f));else Q('arc'+k,x+dx/2,y+dy/2,Math.hypot(dx,dy)+4,34,Math.atan2(dy,dx),1,1,1,Math.sqrt(f));Q('shine',e.x2,e.y2,48*f,48*f);break}
 case 'wave':case 'slam':{let d=2.22*r*(1-f*f);Q('surge',x,y,d,d,t,1,1,1,Math.sqrt(f));Q('surge',x,y,d*.8,d*.8,-t,.32,.92,1,f);break}
 case 'warning':Q('warning',x,y,175,175,0,1,1,1,.8+.2*cos(t*22));break
 case 'explosion':{let d=2.2*r*(1-f*f*f);Q('fuse',x,y,d,d,u,1,1,1,Math.sqrt(f));Q('spray'+Math.min(7,Math.floor(u*8)),x,y,d*1.4,d*1.4,0,1,.64,.2);break}
 case 'keg':Q('barrel',x,y,31,31);Q('shine',x,y-9,f<.35?24:14,f<.35?24:14,0,1,.55,.1,k&1?1:.5);break
 case 'freeze':for(let j=0;j<3;j++)halo('shine',x,y,(u-j*.09)*700,18-j*4,.6,.95,1,f);break
 case 'dread':for(let j=0;j<4;j++){const q=u*1.5-j*.17;if(q<1)halo('shine',x,y,q*640,j&1?36:20,j&1?.75:.3,1,j&1?1:.85,(1-q)*.9)}break
 case 'shatter':for(let i=0;i<9;i++){const a=i*TAU/9+x,z=10+(r-10)*(1-f*f);Q('shine',x+cos(a)*z,y+sin(a)*z,20*f+6,20*f+6,0,.65,.95,1,Math.sqrt(f))}break
 case 'gild':for(let i=0;i<6;i++){const a=i*TAU/6+x,z=6+(r+10)*(1-f*f);Q('shine',x+cos(a)*z,y+sin(a)*z,20*f+6,20*f+6,0,1,.85,.3,Math.sqrt(f))}break
 case 'geyser':{const k=Math.min(7,Math.floor(u*8)),d=2.2*r*(1-f*f);Q('surge',x,y,d,d,t,1,1,1,Math.sqrt(f));halo('spray'+k,x,y,r*(.3+.6*(1-f*f)),110,1,1,1,Math.sqrt(f)*.9);if(u<.7)Q('spray'+Math.min(7,Math.floor(u*11)),x,y,220,220,0,1,1,1,1);break}
 case 'fling':{const q=s.players[e.player];if(!q||q.dead)break;const z=flingRadius(u);halo('dash',q.x,q.y,z,10,.6,.75,.85,.9,u*5);for(let i=0;i<8;i++){const a=u*5+i*TAU/8;Q('spray'+Math.floor(u*32+i)%8,q.x+cos(a-.16)*z,q.y+sin(a-.16)*z,80,80,0,1,1,1,.8);for(let j=1;j<4;j++)Q('shine',q.x+cos(a-j*.13)*(z-j*3),q.y+sin(a-j*.13)*(z-j*3),26-j*5,26-j*5,0,.75,.95,1,1-j*.2);Q('anchor',q.x+cos(a)*z,q.y+sin(a)*z,35,35,a+Math.PI/2,1,.86,1)}break}
 case 'lure':{const beat=.5+.5*sin(e.life*(e.life<1.2?26:8)),z=e.life<1.2?48:36;Q('whirlpool',x,y,168,168,-t*2,.6,1,1,.55);Q('surge',x,y,96+48*beat,96+48*beat,t,.5,1,.95,.6);Q('bubble',x,y,40,40);Q('shine',x,y,z+12*beat,z+12*beat,0,.6,1,.95);for(let i=0;i<3;i++){const a=t*3+i*TAU/3;Q('shine',x+cos(a)*34,y+sin(a)*34,12,12,0,.8,.6,1)}break}
 case 'flash':Q('shine',x,y,55*f,55*f,t,1,.8,.4);break
 case 'dash':break
 default:Q('spray'+Math.min(7,Math.floor(u*8)),x,y,r*3+15,r*3+15,x,1,1,1,f)
 }}
 for(let b of s.shots){let a=Math.atan2(b.vy,b.vx),har=b.kind==='harpoon'
 if(!har){Q('trail',b.x-cos(a)*14,b.y-sin(a)*14,38,24,a,1,.88,.48);continue}
 // A swaying rope trails behind the spear, but never past the ship that threw it.
 let rope=150;for(const q of s.players)rope=Math.min(rope,Math.hypot(q.x-b.x,q.y-b.y)-14)
 for(let j=34;j<rope;j+=11){const w=sin(j*.09-time*14)*(j-34)*.07;Q('dash',b.x-cos(a)*j-sin(a)*w,b.y-sin(a)*j+cos(a)*w,10,10,a,.95,.78,.5)}
 Q('harpoon',b.x,b.y,64,30,a)}
 const many=s.players.length>1
 if(winEl>=1.25)this.krakenSurface(win.kx,win.ky,winEl-1.25,Q,time)
 for(const q of s.players)if(q!==p&&!q.gone)this.ship(q,s,Q,P,k,m,many,time,winEl)
 this.ship(p,s,Q,P,k,m,many,time,winEl)
 if(winEl>=0)this.krakenParty(win.kx,win.ky,camX,camY,p,s,winEl,Q,time)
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
krakenParty(kx,ky,camX,camY,p,s,el,Q,time){
 // Beat 1: Knocked-out X_X Kraken swells up like an over-pressurized balloon while mini-explosions pop all over it.
 if(el<1.25){
  let u=el/1.25,swell=1+.58*u*u,sq=.13*sin(el*34),sz=148*swell,ang=sin(el*22)*.24+u*u*2.2,fl=.5+.5*sin(el*44*u)
  Q('whirlpool',kx,ky,210*swell,210*swell,-el*4,.9,.4,1,.55*u)
  Q('kraken_ko'+(Math.floor(el*15)&1),kx+sin(el*65)*5*u,ky+cos(el*59)*5*u,sz*(1+sq),sz*(1-sq),ang,1,.55+.45*(1-u*fl),.8+.2*(1-u))
  for(let i=0;i<5;i++){let a=el*6.5+i*TAU/5;Q('shine',kx+cos(a)*56*swell,ky-52*swell+sin(a)*18,28,28,el*8,1,.9,.35,.95)}
  for(let i=0;i<11;i++){let start=i*.105,pu=(el-start)/.28;if(pu>0&&pu<1){let a=i*2.399,r=(24+(i%4)*18)*swell,px=kx+cos(a)*r,py=ky+sin(a)*r,d=82*(1-(1-pu)**3)
   Q('fuse',px,py,d,d,pu*3,1,.75,.95,1-pu);Q('shine',px,py,52*(1-pu),52*(1-pu),el*5,1,1,.6,1-pu)}}
  // A few loose coins already shake free as the Kraken thrashes!
  for(let i=0;i<6;i++){let ce=el-.2-i*.15;if(ce>0&&ce<.7){let u=ce/.7,a=i*1.1+.4,cx=kx+cos(a)*58*u,cy=ky+sin(a)*44*u-4*u*(1-u)*48;Q('coin',cx,cy,18*Math.abs(cos(ce*16+i)),18,ce*4,1,1,1,1-u*.3)}}
 }else{
  const pe=el-1.25
  if(pe<.32){let u=pe/.32,d=250*(1-(1-u)**3);Q('fuse',kx,ky,d,d,u*2,1,.85,1,1-u);Q('shine',kx,ky,290*(1-u),290*(1-u),pe*4,1,.95,.7,1-u)}
  // 8 flying comical purple tentacles arcing across the sky and splashing into the sea.
  for(let i=0;i<8;i++){
   let dur=.92+(i%3)*.17,ta=i*TAU/8+.22,dist=175+(i%3)*58
   if(pe<dur){let u=pe/dur,tx=kx+cos(ta)*dist*u,ty=ky+sin(ta)*dist*u-4*u*(1-u)*(120+(i%2)*36)
    Q('tentacle',tx,ty,66,66,pe*(11-(i%2)*22)+i,1,1,1,1)
   }else if(pe<dur+.48){let su=(pe-dur)/.48,tx=kx+cos(ta)*dist,ty=ky+sin(ta)*dist
    Q('spray'+Math.min(7,Math.floor(su*8)),tx,ty,92,92,i,1,.85,1,1-su);Q('ripple'+(Math.floor(time*10+i)%8),tx,ty,58*(.5+su),34*(.5+su),0,.95,.75,1,(1-su)*.85)}
  }
  // Small pirate treasure eruption: gold doubloons, overflowing treasure chests, and ruby/emerald/sapphire gems!
  const GEMS=[[1,.26,.44],[.24,1,.64],[.34,.88,1]]
  for(let i=0;i<24;i++){
   let lag=(i%8)*.045,te=pe-lag;if(te<=0)continue
   let dur=.62+(i%4)*.1,ca=i*2.39996+.3,dist=18+(i%6)*16,h=64+(i%5)*13,u=Math.min(1,te/dur),cx=kx+cos(ca)*dist*u,cy=ky+sin(ca)*dist*.78*u
   if(te<dur){let arc=4*u*(1-u)*h,spin=.32+.68*Math.abs(cos(te*16+i))
    Q('coin',cx,cy-arc,21*spin,21,te*3,1,1,1,1);if(spin>.9)Q('shine',cx,cy-arc,18,18,te*6,1,.96,.55,.9)
   }else{let la=te-dur,hop=la<.36?Math.sin(la/.36*Math.PI)*13:0,bob=sin(time*5.5+i)*2
    if(la<.28){let su=la/.28;Q('ripple'+(Math.floor(time*10+i)%8),cx,cy,28*(.5+su),16*(.5+su),0,1,1,1,(1-su)*.75)}
    Q('coin',cx,cy-hop+bob,18*(.78+.22*sin(time*4+i)),18,0,1,1,1,1);if((i+Math.floor(time*9))%6===0)Q('shine',cx+3,cy-hop+bob-3,14,14,time*3,1,1,.72,.9)}
  }
  for(let i=0;i<9;i++){
   let lag=.06+(i%5)*.05,te=pe-lag;if(te<=0)continue
   let dur=.68+(i%3)*.11,ga=i*TAU/9+.55,dist=30+(i%4)*19,h=74+(i%3)*15,u=Math.min(1,te/dur),gx=kx+cos(ga)*dist*u,gy=ky+sin(ga)*dist*.78*u,clr=GEMS[i%3]
   if(te<dur){let arc=4*u*(1-u)*h
    Q('gem',gx,gy-arc,22,22,te*(9-(i%2)*18)+i,...clr,1);Q('shine',gx,gy-arc,18,18,te*8,...clr,.65)
   }else{let la=te-dur,hop=la<.34?Math.sin(la/.34*Math.PI)*11:0,bob=sin(time*5+i*2)*2
    if(la<.26){let su=la/.26;Q('spray'+Math.min(7,Math.floor(su*8)),gx,gy,36,36,i,1,1,1,(1-su)*.8)}
    Q('gem',gx,gy-hop+bob,19,19,sin(time*2.5+i)*.18,...clr,1);if((i+Math.floor(time*10))%4===0)Q('shine',gx+2,gy-hop+bob-3,16,16,time*4,1,1,1,.92)}
  }
  for(let i=0;i<4;i++){
   let lag=.04+i*.07,te=pe-lag;if(te<=0)continue
   let dur=.76+(i%2)*.1,ta=i*TAU/4+.78,dist=36+(i%2)*24,h=76+(i%2)*14,u=Math.min(1,te/dur),tx=kx+cos(ta)*dist*u,ty=ky+sin(ta)*dist*.75*u,spr=i<3?'chest':'crate',sz=i<3?38:30
   if(te<dur){let arc=4*u*(1-u)*h
    Q(spr,tx,ty-arc,sz,sz,sin(te*11+i)*.28,1,1,1,1);Q('shine',tx,ty-arc-4,24,24,te*5,1,.92,.45,.75)
   }else{let la=te-dur,hop=la<.42?Math.sin(la/.42*Math.PI)*15:0,bob=sin(time*4.2+i*1.7)*2.4
    if(la<.38){let su=la/.38;Q('spray'+Math.min(7,Math.floor(su*8)),tx,ty,62,62,i,1,.96,.75,1-su);Q('ripple'+(Math.floor(time*10+i)%8),tx,ty,46*(.5+su),26*(.5+su),0,1,1,1,(1-su)*.85)}
    Q(spr,tx,ty-hop+bob,sz*.94,sz*.94,sin(time*2.4+i)*.1,1,1,1,1);if((i+Math.floor(time*7))%3===0)Q('shine',tx+5,ty-hop+bob-7,18,18,time*3,1,.95,.55,.95)}
  }
  // Giant comical rising bubbles where the Kraken sank.
  if(pe<2.2)for(let i=0;i<16;i++){
   let bu=(pe-i*.08)/.95;if(bu>0&&bu<1){let a=i*2.399,r=14+(i%5)*16,bx=kx+cos(a)*r+sin(pe*9+i)*6,by=ky+sin(a)*r*.6-bu*74,bs=(14+(i%4)*7)*(1+.25*bu)
    Q('bubble',bx,by,bs,bs,0,1,.9,1,(1-bu)*.95)}
  }
  // Gleaming Sea-King Crown launches out of the explosion and crowns the victorious ship(s)!
  const cu=Math.min(1,pe/1.15)
  if(cu<1){
   let hop=Math.abs(sin((el-.3)*6.2))*13,tx=p.x,ty=p.y-hop-(30+p.stage*9),cx=kx+(tx-kx)*cu,cy=ky+(ty-ky)*cu-4*cu*(1-cu)*155
   for(let j=1;j<5;j++){let u2=Math.max(0,cu-j*.035),sx=kx+(tx-kx)*u2,sy=ky+(ty-ky)*u2-4*u2*(1-u2)*155;Q('shine',sx,sy,24-j*4,24-j*4,pe*7,1,.9,.4,.85-j*.18)}
   Q('crown',cx,cy,42,42,(1-cu)*TAU*2,1,1,1,1)
  }else{
   for(const q of s.players){if(q.dead||q.gone)continue
    let hop=Math.abs(sin((el-.3)*6.2+q.i))*13,cx=q.x,cy=q.y-hop-(30+q.stage*9)+sin(time*4+q.i)*2.5
    if(pe<1.6){let lu=(pe-1.15)/.45;Q('shine',cx,cy,78*(1-lu),78*(1-lu),time*5,1,.95,.45,1-lu)}
    Q('shine',cx,cy,46,46,time*1.8,1,.88,.35,.45+.15*sin(time*6));Q('crown',cx,cy,36,36,sin(time*3+q.i)*.1,1,1,1,1)}
  }
 }
 // Pirate fireworks & fluttering confetti across the view!
 const PAL=[[1,.84,.32],[.3,.96,1],[1,.38,.6],[.38,1,.62],[.84,.52,1],[1,.56,.22]]
 if(el>.25){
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
ship(p,s,Q,P,k,m,many,time,winEl){
 if(!this.wakes)this.wakes=new WeakMap()
 const t=s.t||time
 let st=this.ships.get(p);if(!st)this.ships.set(p,st={dead:p.dead,sunkAt:p.dead&&(s.t||0)>.2?time-99:time,angle:p.angle,stage:p.stage})
 if(!p.dead){st.dead=false;st.angle=p.angle;st.stage=p.stage}else if(!st.dead){st.dead=true;st.sunkAt=time}
 if(p.dead){
  this.wakes.delete(p)
  const el=Math.max(0,time-st.sunkAt),SINK=2.4
  if(el<SINK){
   const sz=46+st.stage*15,a=st.angle,fx=cos(a),fy=sin(a),rx=-fy,ry=fx,spr='ship'+st.stage+'_0'
   const wf=el<.35?el/.35:Math.max(0,1-(el-1.5)/.9),ws=(98+st.stage*18)*(.55+.55*Math.min(1,el/.7))
   Q('whirlpool',p.x,p.y,ws,ws,-el*3.8,.72,.95,1,wf*.9);Q('whirlpool',p.x,p.y,ws*.6,ws*.6,-el*5.6+1,.35,.78,.95,wf*.72)
   if(el<.65){let u=el/.65,d=(135+st.stage*22)*(1-(1-u)**3);Q('surge',p.x,p.y,d,d,el*2,1,.82,.55,(1-u)*.9)}
   if(el<.48){
    // Violent shudder & steep side-to-side listing while powder kegs blow across the deck.
    let jx=sin(el*74)*3.5,jy=cos(el*67)*3.5,list=sin(el*17)*.26,fl=.5+.5*sin(el*48)
    Q(spr,p.x+jx,p.y+jy,sz*(1-Math.abs(list)*.5),sz,a+Math.PI/2+list*.4,1,.48+.38*fl,.36+.2*fl,1)
   }else{
    // Keel snaps in half! Bow lists and plunges first; stern rears high before sliding into the abyss.
    let bu=Math.min(1,(el-.48)/1.28)
    if(bu<1){
     let bx=p.x+fx*(sz*.26+bu*28)+rx*(4+bu*15),by=p.y+fy*(sz*.26+bu*28)+ry*(4+bu*15)+bu*bu*16
     P(spr,0,.52,bx,by,sz*(1.05-bu*.48),sz*.54*(1.05-bu*.35),a+Math.PI/2+bu*.78,1-bu*.68,.82-bu*.28,.74+bu*.18,1-bu**2.4)
     if(bu>.65){let su=(bu-.65)/.35;Q('spray'+Math.min(7,Math.floor(su*8)),bx,by,84,84,1,.85,1,1,(1-su)*.9)}
    }
    let su=Math.min(1,(el-.48)/1.68)
    if(su<1){
     let rear=su<.58?sin(su/.58*Math.PI)*.32:0,plunge=su<.58?0:((su-.58)/.42)**2
     let sx=p.x-fx*(sz*.26+su*22*(1-plunge*.55))-rx*(3+su*12),sy=p.y-fy*(sz*.26+su*22*(1-plunge*.55))-ry*(3+su*12)-rear*42+plunge*24
     let scW=sz*(1.06+rear*.55-plunge*.55),scH=sz*.54*(1.06+rear*.95-plunge*.5)
     P(spr,.48,1,sx,sy,scW,scH,a+Math.PI/2-su*.88,1-plunge*.68,.84-su*.22,.74+plunge*.2,1-plunge**1.8)
     if(su<.65)Q('fuse',sx+fx*sz*.12,sy+fy*sz*.12,34*(1-su),34*(1-su),el*5,1,.75,.3,.75*(1-su))
     if(su>.7){let pu=(su-.7)/.3;Q('spray'+Math.min(7,Math.floor(pu*8)),sx,sy,102,102,2,.9,1,1,(1-pu)*.95);Q('surge',sx,sy,120*pu+30,120*pu+30,-el*2,.8,1,1,(1-pu)*.75)}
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
     Q('bubble',p.x+cos(ba)*br+sin(el*10+i)*4,p.y+sin(ba)*br*.6-bu*44,bs,bs,0,1,1,1,(1-bu)*.92)}
   }
   if(el>1.65){let wu=Math.min(1,(el-1.65)/.75),es=wu*wu*(3-2*wu);Q('wreck',p.x,p.y+sin(t*2)*2+(1-es)*10,80*(.72+.28*es),80*(.72+.28*es),.08*sin(t*1.7),.45+.55*es,.75+.25*es,1,es)}
  }else Q('wreck',p.x,p.y+sin(t*2)*2,80,80,.08*sin(t*1.7))
  if(!many)return
  // The ring is the rescue zone. Gold segments fill clockwise from the top as a crewmate stays inside.
  const done=p.rescue/RESCUE.time,active=p.savior>=0,N=40
  for(let i=0;i<N;i++){let a=(i+.5)/N*TAU-Math.PI/2,full=i/N<done,z=full?1:active?.75:.45+.3*sin(t*5)
   Q('dash',p.x+cos(a)*RESCUE.radius,p.y+sin(a)*RESCUE.radius,full?20:15,full?24:12,a+Math.PI/2,1,full?.8:active?1:.45,full?.25:active?1:.4,z)}
  return
 }
 let hop=0,wiggle=0
 const skip=s.effects.find(e=>e.kind==='dash'&&e.player===p.i)
 if(skip){const u=1-skip.life/skip.max,h=Math.abs(sin(u*Math.PI*3));hop=h*20;for(let i=1;i<6;i++)Q('shine',p.x-cos(p.angle)*i*17,p.y-sin(p.angle)*i*17-hop,24-i*3,24-i*3,0,1,.8,.4,1-i*.16);Q('smoke',p.x,p.y+8,34,20,0,.1,.2,.3,.45);if(h<.4)Q('spray'+Math.floor(h*10),p.x-cos(p.angle)*12,p.y+6-sin(p.angle)*12,80,80,0,1,1,1,.95)}
 if(winEl>.3){let hp=(winEl-.3)*6.2+p.i;hop=Math.abs(sin(hp))*13;wiggle=sin(hp)*.14;if(hop<3.2)Q('ripple'+(k%8),p.x,p.y+8,54+p.stage*10,26+p.stage*5,0,1,1,1,.55)}
 if(many){const c=crewTint[p.i%crewTint.length];Q('mark',p.x,p.y,70+p.stage*15,70+p.stage*15,0,...c,.5)}
 if(p.safe>0)Q('surge',p.x,p.y,96+p.stage*12,96+p.stage*12,t*2,1,1,1,.6+.3*sin(t*14))
 const ring=anchorRing(p),r=ring.r
 if(!s.effects.some(e=>e.kind==='fling'&&e.player===p.i))for(let i=0;i<ring.n;i++){let a=s.t*ring.spin+i*TAU/ring.n
 for(let j=1;j<5;j++)Q('shine',p.x+cos(a-j*.07)*r,p.y+sin(a-j*.07)*r,18-j*2,18-j*2,a,.9,.5,1,1-j*.19)
 Q('anchor',p.x+cos(a)*r,p.y+sin(a)*r,35,35,a+Math.PI/2,1,.86,1)}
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
 Q('ship'+p.stage+'_'+(k%4),p.x,p.y+(this.px?0:sin(t*4))-hop,sz,sz,a+Math.PI/2+wiggle,1,p.hit?.6:1,p.hit?.6:1)
}
}
g.Renderer=Renderer;g.seaAtlas={atlas,cells,bakeMini};})(globalThis);

