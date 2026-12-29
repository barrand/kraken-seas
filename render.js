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
const iconMap={flintlock:'gun',harpoon:'harpoon',broadside:'gunboat',cannon:'gunboat',barrels:'barrel',barrel:'barrel',anchors:'anchor',anchor:'anchor',lightning:'electric',bolt:'electric',shield:'defense',sail:'ship2_2',coin:'coin',kraken:'kraken2'}
g.seaIcons={}
for(let [key,name] of Object.entries(iconMap)){
 let c=document.createElement('canvas'),uv=cells[name];c.width=c.height=96
 c.getContext('2d').drawImage(atlas,uv[0]*2048,uv[1]*2048,128,128,0,0,96,96)
 g.seaIcons[key]='<img alt="" class="sprite" src="'+c.toDataURL()+'">'
}

class Renderer{constructor(canvas){this.canvas=canvas;const gl=this.gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL is required');let vs='attribute vec2 a;attribute vec2 uv;attribute vec4 color;uniform vec2 resolution;uniform vec4 rim;varying vec2 v;varying vec4 c;varying vec3 wp;void main(){gl_Position=vec4(a/resolution*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);v=uv;c=color;wp=vec3((a-rim.xy)/rim.z,rim.w);}';let fs='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v;varying vec4 c;varying vec3 wp;uniform sampler2D tex;void main(){vec4 px=texture2D(tex,v)*c;if(v.y>=.75&&(v.x<.25||v.x>=.5)){vec2 q=floor(wp.xy*.5)*2.+1.;float r=length(q*.01)*100.,a=atan(q.y,q.x);float gap=max(max(.23-abs(a-.75),.24-abs(a-1.57)),.23-abs(a-2.39));float wf=clamp((gap+.038)*24.,0.,1.);float wob=floor((sin(a*37.)*5.+sin(a*83.)*3.)*.5)*2.;float lim=wp.z+(1.-wf)*190.+wob;if(r>lim)discard;if(v.x<.25&&wf>.5&&r>lim-68.){float b=(r-(lim-68.))/68.;if(b>.86)px.rgb=vec3(.92,1.,1.);else if(b>.60)px.rgb=mix(px.rgb,vec3(.40,.92,.97),.68);else if(b>.28)px.rgb=mix(px.rgb,vec3(.15,.76,.88),.40);}}gl_FragColor=px;}';function shader(type,s){let x=gl.createShader(type);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x}let prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);this.res=gl.getUniformLocation(prog,'resolution');this.rimLoc=gl.getUniformLocation(prog,'rim');let tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);this.data=new Float32Array(6*8*20000);gl.bufferData(gl.ARRAY_BUFFER,this.data.byteLength,gl.DYNAMIC_DRAW);for(let [name,n,off] of [['a',2,0],['uv',2,8],['color',4,16]]){let l=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,32,off)}gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);this.resize()}
resize(){let d=Math.min(devicePixelRatio||1,1.5,Math.max(.75,1200/innerWidth));this.w=innerWidth;this.h=innerHeight;this.canvas.width=Math.round(this.w*d);this.canvas.height=Math.round(this.h*d);this.gl.viewport(0,0,this.canvas.width,this.canvas.height);this.gl.uniform2f(this.res,this.w,this.h);this.scale=Math.min(this.h/720,this.w/850);this.scale=Math.max(.55,this.scale)}
begin(){this.n=0;this.gl.clearColor(.016,.039,.086,1);this.gl.clear(this.gl.COLOR_BUFFER_BIT)}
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
 const uv=cells[name],va=uv[1]+(uv[3]-uv[1])*v0,vb=uv[1]+(uv[3]-uv[1])*v1,cs=cos(angle)*.5,sn=sin(angle)*.5,d=this.data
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
 const uv=cells[name],cs=cos(angle)*.5,sn=sin(angle)*.5,d=this.data
 let n=this.n
 for(let i=0;i<6;i++){
  let right=i===1||i===2||i===4,down=i===2||i>=4,u=right?w:-w,v=down?h:-h
  d[n++]=x+u*cs-v*sn;d[n++]=y+u*sn+v*cs;d[n++]=uv[right?2:0];d[n++]=uv[down?3:1]
  d[n++]=r;d[n++]=g;d[n++]=b;d[n++]=a
 }
 this.n=n
}
end(){let gl=this.gl;gl.bufferSubData(gl.ARRAY_BUFFER,0,this.data.subarray(0,this.n));gl.drawArrays(gl.TRIANGLES,0,this.n/8)}
draw(s,time){
 this.begin()
 if(!this.ships)this.ships=new WeakMap()
 if(!this.wins)this.wins=new WeakMap()
 let p=s.p,sc=this.scale,w=this.w,h=this.h,m=s.weather,t=s.t||time,k=Math.floor(t*10)%8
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
 this.gl.uniform4f(this.rimLoc,ox,oy,sc,WORLD_RADIUS)
 const Q=(name,x,y,u,v,ang=0,r=1,g=1,b=1,a=1)=>{
 let X=x*sc+ox,Y=y*sc+oy,rad=Math.max(u,v)*sc
 if(X<-rad||X>w+rad||Y<-rad||Y>h+rad)return
 this.quad(name,X,Y,u*sc,v*sc,ang,r,g,b,a)}
 const P=(name,v0,v1,x,y,u,v,ang=0,r=1,g=1,b=1,a=1)=>{
 let X=x*sc+ox,Y=y*sc+oy,rad=Math.max(u,v)*sc
 if(X<-rad||X>w+rad||Y<-rad||Y>h+rad)return
 this.part(name,v0,v1,X,Y,u*sc,v*sc,ang,r,g,b,a)}
 // Crisp 1:1 parallax starry cosmos beneath the world edge whenever the rim is near the screen.
 if(Math.hypot(camX,camY)>WORLD_RADIUS-Math.hypot(w,h)/sc-280){
  const px=ox*.35+w*.325,py=oy*.35+h*.325,ts=1024*sc
  for(let sx=Math.floor(-px/ts)*ts;sx<w-px+ts;sx+=ts)
  for(let sy=Math.floor(-py/ts)*ts;sy<h-py+ts;sy+=ts)this.quad('cosmos',sx+px+ts*.5,sy+py+ts*.5,ts+.5,ts+.5,0)
 }
 for(let x=Math.floor(-ox/sc/1024)*1024;x<(w-ox)/sc;x+=1024)
 for(let y=Math.floor(-oy/sc/1024)*1024;y<(h-oy)/sc;y+=1024)if(Math.hypot(x+512,y+512)<WORLD_RADIUS+1024)Q('sea',x+512,y+512,1024.5,1024.5,0,1-m*.33,1-m*.43,1-m*.24)
 for(let x=Math.floor(-ox/sc/106)-1;x<(w-ox)/sc/106+1;x++)
 for(let y=Math.floor(-oy/sc/76)-1;y<(h-oy)/sc/76+1;y++){
 let z=field[((x&255)<<8)+(y&255)],px=x*106+z*100+sin(t+z*58)*6,py=y*76+cos(z*76)*33+sin(t*1.3+z*34)*5,alpha=.5+.5*sin(t*1.8+z*67)
 if(Math.hypot(px,py)>WORLD_RADIUS-40)continue
 Q('ripple'+((k+Math.floor(z*8))%8),px,py,32+z*62,14+z*17,.08*sin(z*63),.78,1,1,(.08+alpha*.32)*(1-m*.44))
 if(z>.74&&alpha>.6)Q('shine',px,py,12,12,0,1,1,1,(alpha-.6)*1.9)}
 // Vertical pixel-locked waterfalls (+Y gravity, 4-unit/2-texel single-pixel steps, zero rotation or stretching) along the three southern flat-earth gaps.
 if((h-oy)/sc>2400){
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
 for(let o of s.obstacles){let r=o.r;Q('lagoon',o.x,o.y,r*4.4,r*4.4,0,1,1,1,1-m*.58)}
 for(let o of s.obstacles){let r=o.r,d=r*2.42,surf=r*(2.49+.105*sin(t*2+o.x));Q('shore'+o.style,o.x,o.y,surf,surf,0,.77,1,1,.44);Q('shore'+o.style,o.x,o.y,d,d,0,1-m*.3,1-m*.28,1-m*.1)}
 for(let o of s.obstacles){let d=o.r*2.42;Q('beach'+o.style,o.x,o.y,d,d,0,1-m*.3,1-m*.28,1-m*.1)}
 for(let o of s.obstacles){let d=o.r*2.42;Q('canopy'+o.style,o.x,o.y,d,d,0,1-m*.3,1-m*.28,1-m*.1)}
 for(let l of s.loot){let f=sin(time*5+l.phase),sz=l.heal?30:l.value>4?19:14;Q(l.heal?'crate':'coin',l.x,l.y+f*1.5,sz*(l.heal?1:.77+.23*f),sz);if(f>.95)Q('shine',l.x+3,l.y-2,9,9)}
 for(let b of s.mines){Q('barrel',b.x,b.y,31,31,.1*sin(t*4));Q('shine',b.x,b.y-9,12,12,0,1,.55,.1,.75)}
 for(let e of s.enemies){
 let ex=e.x,ey=e.y, ship=e.type==='skiff'||e.type==='ghost'||e.type==='flagship',boss=e.type==='kraken',size=e.r*(ship?2.6:2.35),a=boss?0:e.angle+Math.PI/2,f=Math.floor(t*(ship?6:12)+e.phase*3),ea=1
 if(winEl>1.25){let bu=Math.min(1,(winEl-1.25)/1.05);if(bu>=1)continue;let dx=ex-win.kx,dy=ey-win.ky,d=Math.hypot(dx,dy)||1;ex+=dx/d*bu*420;ey+=dy/d*bu*420;a+=bu*11;size*=1-bu*.45;ea=1-bu}
 if(e.type==='flagship')Q('surge',ex,ey,490,490,-t*1.2,.55,1,.9,(.22+.05*sin(t*3))*ea)
 if(ship||e.type==='shark'||e.type==='manta'||(e.type==='hermit'&&e.charge>0))Q('foam'+(f%8),ex-cos(e.angle)*e.r,ey-sin(e.angle)*e.r,size,size,a,1,1,1,(e.charge>0?.85:.46)*ea)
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
 case 'bolt':{let dx=e.x2-x,dy=e.y2-y;Q('arc'+k,x+dx/2,y+dy/2,Math.hypot(dx,dy)+4,34,Math.atan2(dy,dx),1,1,1,Math.sqrt(f));Q('shine',e.x2,e.y2,48*f,48*f);break}
 case 'wave':case 'slam':{let d=2.22*r*(1-f*f);Q('surge',x,y,d,d,t,1,1,1,Math.sqrt(f));Q('surge',x,y,d*.8,d*.8,-t,.32,.92,1,f);break}
 case 'warning':Q('warning',x,y,175,175,0,1,1,1,.8+.2*cos(t*22));break
 case 'explosion':{let d=2.2*r*(1-f*f*f);Q('fuse',x,y,d,d,u,1,1,1,Math.sqrt(f));Q('spray'+Math.min(7,Math.floor(u*8)),x,y,d*1.4,d*1.4,0,1,.64,.2);break}
 case 'flash':Q('shine',x,y,55*f,55*f,t,1,.8,.4);break
 default:Q('spray'+Math.min(7,Math.floor(u*8)),x,y,r*3+15,r*3+15,x,1,1,1,f)
 }}
 for(let b of s.shots){let a=Math.atan2(b.vy,b.vx),har=b.kind==='harpoon',l=har?47:38
 Q('trail',b.x-cos(a)*l*.38,b.y-sin(a)*l*.38,l,har?14:24,a,1,har?1:.88,har?1:.48)
 if(har)Q('harpoon',b.x,b.y,28,19,a)}
 const many=s.players.length>1
 if(winEl>=1.25)this.krakenSurface(win.kx,win.ky,winEl-1.25,Q,time)
 for(const q of s.players)if(q!==p&&!q.gone)this.ship(q,s,Q,P,k,m,many,time,winEl)
 this.ship(p,s,Q,P,k,m,many,time,winEl)
 if(winEl>=0)this.krakenParty(win.kx,win.ky,camX,camY,p,s,winEl,Q,time)
 if(m>.1)for(let i=0;i<120;i++)this.quad('white',((i*197+time*180)%w),((i*131+time*460)%h),1,17,-.35,.57,.82,1,.28*m)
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
 if(winEl>.3){let hp=(winEl-.3)*6.2+p.i;hop=Math.abs(sin(hp))*13;wiggle=sin(hp)*.14;if(hop<3.2)Q('ripple'+(k%8),p.x,p.y+8,54+p.stage*10,26+p.stage*5,0,1,1,1,.55)}
 if(many){const c=crewTint[p.i%crewTint.length];Q('mark',p.x,p.y,70+p.stage*15,70+p.stage*15,0,...c,.5)}
 if(p.safe>0)Q('surge',p.x,p.y,96+p.stage*12,96+p.stage*12,t*2,1,1,1,.6+.3*sin(t*14))
 let n=p.passives.anchors||0
 if(n)for(let i=0;i<Math.min(n+1,5);i++){let a=s.t*2.2+i*TAU/Math.min(n+1,5),r=55+n*7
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
 Q('ship'+p.stage+'_'+(k%4),p.x,p.y+sin(t*4)-hop,sz,sz,a+Math.PI/2+wiggle,1,p.hit?.6:1,p.hit?.6:1)
}
}
g.Renderer=Renderer;g.seaAtlas={atlas,cells};})(globalThis);

