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
 let p=s.p,sc=this.scale,w=this.w,h=this.h,m=s.weather,ox=w/2-p.x*sc,oy=h/2-p.y*sc,t=s.t||time,k=Math.floor(t*10)%8
 this.gl.uniform4f(this.rimLoc,ox,oy,sc,WORLD_RADIUS)
 const Q=(name,x,y,u,v,ang=0,r=1,g=1,b=1,a=1)=>{
 let X=x*sc+ox,Y=y*sc+oy
 if(X<-u*sc||X>w+u*sc||Y<-v*sc||Y>h+v*sc)return
 this.quad(name,X,Y,u*sc,v*sc,ang,r,g,b,a)}
 // Crisp 1:1 parallax starry cosmos beneath the world edge whenever the rim is near the screen.
 if(Math.hypot(p.x,p.y)>WORLD_RADIUS-Math.hypot(w,h)/sc-280){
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
 let ship=e.type==='skiff'||e.type==='ghost'||e.type==='flagship',boss=e.type==='kraken',size=e.r*(ship?2.6:2.35),a=boss?0:e.angle+Math.PI/2,f=Math.floor(t*(ship?6:12)+e.phase*3)
 if(e.type==='flagship')Q('surge',e.x,e.y,490,490,-t*1.2,.55,1,.9,.22+.05*sin(t*3))
 if(ship||e.type==='shark'||e.type==='manta'||(e.type==='hermit'&&e.charge>0))Q('foam'+(f%8),e.x-cos(e.angle)*e.r,e.y-sin(e.angle)*e.r,size,size,a,1,1,1,e.charge>0?.85:.46)
 if(e.type==='fish'){
  // Stagger dives, and keep nearby threats at the surface.
  const depth=(.5+.5*sin(t*(3.4+.35*cos(e.phase))+e.phase))*Math.min(1,Math.max(0,(s.players.reduce((d,q)=>q.dead?d:Math.min(d,Math.hypot(e.x-q.x,e.y-q.y)),1e9)-55)/80))
  const sub=depth*depth
  Q('fish'+(f%8),e.x,e.y,size,size,a,1-.74*sub,e.hit?.47:1,e.hit?.46:1,1-.42*sub)
  if(sub>.18)Q('fin',e.x,e.y,size*1.15,size*1.15,a,1,1,1,Math.min(1,sub*1.65))
  if(depth>.24&&depth<.68)Q('ripple'+(f%8),e.x,e.y,25,16,0,1,1,1,.62*sin((depth-.24)*7.14))
 }else Q(e.type+(ship?'_'+(f%4):f%8),e.x,e.y,size,size,a,1,e.hit?.47:1,e.hit?.46:1,e.type==='ghost'||e.type==='flagship'?.88+.1*sin(t*4+e.phase):1)
 if(e.hit)Q('shine',e.x,e.y,size*.75,size*.75,t,1,.75,.42,e.hit*9)}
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
 for(const q of s.players)if(q!==p&&!q.gone)this.ship(q,s,Q,k,m,many)
 this.ship(p,s,Q,k,m,many)
 if(m>.1)for(let i=0;i<120;i++)this.quad('white',((i*197+time*180)%w),((i*131+time*460)%h),1,17,-.35,.57,.82,1,.28*m)
 this.end()
}
ship(p,s,Q,k,m,many){
 if(!this.wakes)this.wakes=new WeakMap()
 const t=s.t
 if(p.dead){
  this.wakes.delete(p);Q('wreck',p.x,p.y+sin(t*2)*2,80,80,.08*sin(t*1.7))
  if(!many)return
  // The ring is the rescue zone. Gold segments fill clockwise from the top as a crewmate stays inside.
  const done=p.rescue/RESCUE.time,active=p.savior>=0,N=40
  for(let i=0;i<N;i++){let a=(i+.5)/N*TAU-Math.PI/2,full=i/N<done,z=full?1:active?.75:.45+.3*sin(t*5)
   Q('dash',p.x+cos(a)*RESCUE.radius,p.y+sin(a)*RESCUE.radius,full?20:15,full?24:12,a+Math.PI/2,1,full?.8:active?1:.45,full?.25:active?1:.4,z)}
  return
 }
 if(many){const c=crewTint[p.i%3];Q('mark',p.x,p.y,70+p.stage*15,70+p.stage*15,0,...c,.5)}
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
 Q('ship'+p.stage+'_'+(k%4),p.x,p.y+sin(t*4),sz,sz,a+Math.PI/2,1,p.hit?.6:1,p.hit?.6:1)
}
}
g.Renderer=Renderer;})(globalThis);

