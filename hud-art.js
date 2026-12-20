window.createArt=(()=>{
/* ARCANUM original raster HUD artwork. Coordinates are logical pixels at 1000 × 224. */
const P=Math.PI,T=P*2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
function createArt(canvas){
 const c=canvas.getContext('2d');
 function path(pts,close=true){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath()}
 function lin(x,y,X,Y,stops){let g=c.createLinearGradient(x,y,X,Y);stops.forEach(([s,k])=>g.addColorStop(s,k));return g}
 function radial(x,y,r,stops,ox=x,oy=y){let g=c.createRadialGradient(ox,oy,0,x,y,r);stops.forEach(([s,k])=>g.addColorStop(s,k));return g}
 function circle(x,y,r,fill,stroke,w=1){c.beginPath();c.arc(x,y,r,0,T);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}}
 function stroke(pts,color,w=1){path(pts,false);c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=w;c.stroke()}
 function polygon(pts,fill,st,w=1){path(pts);if(fill){c.fillStyle=fill;c.fill()}if(st){c.strokeStyle=st;c.lineWidth=w;c.stroke()}}
 function ring(x,y,r,a,b,col,w=1){c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
 function diamond(x,y,r,h,color,edge){polygon([[x,y-h],[x+r,y],[x,y+h],[x-r,y]],color,edge)}
 function chamfer(x,y,w,h,k=8){return [[x+k,y],[x+w-k,y],[x+w,y+k],[x+w,y+h-k],[x+w-k,y+h],[x+k,y+h],[x,y+h-k],[x,y+k]]}
 function bolt(x,y,r,met){circle(x,y,r+1,'#101215');circle(x,y,r,radial(x,y,r,[[0,'#e2c19a'],[.43,met],[1,'#352e2a']],x-r*.3,y-r*.4));stroke([[x-r*.5,y+r*.3],[x+r*.5,y-r*.3]],'#251d18',.85)}
 function plate(pts,job,depth=5){c.save();c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=6;c.shadowOffsetY=3;polygon(pts,'#080a0c','#08090b',depth+4);c.restore();let ys=pts.map(q=>q[1]),lo=Math.min(...ys),hi=Math.max(...ys);polygon(pts,lin(0,lo,0,hi,[[0,'#8b8880'],[.065,job.metal],[.13,'#292c2f'],[.38,'#4a4b49'],[.48,'#2b3031'],[.85,'#15191b'],[.93,job.metal],[1,'#211c19']]),'#171719',2);c.save();path(pts);c.clip();c.globalAlpha=.12;for(let k=0;k<180;k++){let x=(Math.sin(k*129.1)*.5+.5)*1000,y=(Math.sin(k*79.35+1)*.5+.5)*224;c.fillStyle=k%3?'#d7c7a2':'#01080a';c.fillRect(x,y,1+(k%3),.6)}c.restore();path(pts);c.lineWidth=1;c.strokeStyle=job.metal;c.stroke()}
 function text(s,x,y,size=12,col='#eee9db',align='center',font='Georgia'){c.font='600 '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';c.shadowColor='#030507';c.shadowBlur=4;c.fillStyle=col;c.fillText(s,x,y);c.shadowBlur=0}
 function crest(job,x,y,r,alpha=1){c.save();c.globalAlpha=alpha;job.paths.forEach(p=>{let pts=p.pts.map(([a,b])=>[x+a*r,y-b*r]);stroke(pts,p.role==='trim'?job.metal:job.color,Math.max(1,p.w*r));});c.restore()}
 function roundRect(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
 function outer(x,y,r,j,job,health=false){let pts=[];const teeth=[8,10,14,12,8,12][j],R=r+12;
 for(let k=0;k<teeth;k++){let t=-P/2+k*T/teeth;for(let [o,rr]of [[-.37, r+4],[-.18,R],[.18,R],[.37,r+4]]){let aa=t+o*T/teeth;pts.push([x+rr*Math.cos(aa),y+rr*Math.sin(aa)])}}
 plate(pts,job,3);circle(x,y,r+3,radial(x,y,r+3,[[0,'#0a1014'],[.72,'#141719'],[.81,'#171819'],[.87,job.metal],[.91,'#5e6261'],[.96,'#24272b'],[1,job.metal]]));circle(x,y,r-8,'#080d10','#111414',3)
 // Engraved ring: short ticks, bevel segments, inset bolts.
 for(let a=0;a<48;a++){let t=a*T/48;let rr=a%6===0?r-1:r-3;stroke([[x+(r-6)*Math.cos(t),y+(r-6)*Math.sin(t)],[x+rr*Math.cos(t),y+rr*Math.sin(t)]],a%6===0?job.metal:'#5e625d',a%6===0?1.6:.8)}
 for(let k=0;k<4;k++){let t=P/4+k*P/2;bolt(x+(r+5)*Math.cos(t),y+(r+5)*Math.sin(t),3,job.metal)}
 // original heraldic crest on upper and lower frame
 diamond(x,y-r-7,9,12,job.dark,job.metal);diamond(x,y+r+7,8,10,job.dark,job.metal);
 if(health)diamond(x,y-r-8,3.7,6,'#b94c45','#ffd3b1');
 }
 function health(x,y,r,f,job,t){outer(x,y,r,job.index,job,true);let rr=r-11;circle(x,y,rr,radial(x,y,rr,[[0,'#361316'],[.76,'#220a0d'],[1,'#07070b']]));c.save();circle(x,y,rr);c.clip();let h=y+rr-2*rr*f;
 c.beginPath();c.moveTo(x-rr,h);for(let a=0;a<=60;a++){let X=x-rr+2*rr*a/60;c.lineTo(X,h+2.8*Math.sin(a*.15+t*.9)+1.3*Math.sin(a*.47-t*1.6))}c.lineTo(x+rr,y+rr);c.lineTo(x-rr,y+rr);c.closePath();c.fillStyle=radial(x,y,rr*1.25,[[0,'#ed6a55'],[.38,'#ae251f'],[.70,'#771317'],[1,'#30080c']],x-rr*.2,y-rr*.1);c.fill();c.strokeStyle='#e59178';c.lineWidth=1.1;c.stroke();
 for(let i=0;i<16;i++){let a=i*2.399,rr2=(i*17%43)/50*rr,X=x+Math.cos(a)*rr2,Y=h+10+((i*19.7+t*7)%(Math.max(1,y+rr-h-10)));if(Y<y+rr-4)circle(X,Y,1.4+i%4*.65,'rgba(247,121,96,.22)','rgba(255,170,142,.24)',.6)}
 c.fillStyle=radial(x,y,rr,[[0,'rgba(255,255,255,.57)'],[.18,'rgba(255,255,255,.17)'],[.56,'rgba(255,255,255,0)']],x-rr*.37,y-rr*.53);c.fillRect(x-rr,y-rr,rr*2,rr*2);c.restore();ring(x,y,rr,0,T,'#8f554e',2);ring(x,y,rr-2,3.8,5.25,'rgba(240,223,200,.36)',2.2);
 }
 function glowLine(pts,col,w=2){c.save();c.shadowColor=col;c.shadowBlur=9;stroke(pts,col,w);c.restore()}
 function energy(x,y,r,f,j,t){let k=j.index,rr=r-11;
 // Same footprint, differing engineering, silhouette and fill behavior.
 if(k===0){
  let pts=[];for(let n=0;n<8;n++){let a=T*n/8+P/8;pts.push([x+(r+12)*Math.cos(a),y+(r+12)*Math.sin(a)])}plate(pts,j,5);
  let inner=[];for(let n=0;n<8;n++){let a=T*n/8+P/8;inner.push([x+(r-4)*Math.cos(a),y+(r-4)*Math.sin(a)])}polygon(inner,'#091221',j.metal,3);
  c.save();path(inner);c.clip();
  let top=y+rr-2*rr*f; c.fillStyle=lin(x,top,x,y+rr,[[0,'#235cba'],[.40,'#122d7c'],[1,'#0b183b']]);c.fillRect(x-r,top,2*r,2*r*f+10);
  for(let n=0;n<9;n++){let X=x-rr+n*rr/4;glowLine([[X,top+9*Math.sin(n+t)],[X+9,top+15],[X+12,y+rr*.85]],n%2?'#5e9aff':'#96dcff',1.3)}
  polygon([[x,y-rr*.82],[x+rr*.33,y-rr*.08],[x+rr*.22,y+rr*.63],[x,y+rr*.80],[x-rr*.24,y+rr*.54],[x-rr*.33,y-rr*.08]],radial(x,y,rr,[[0,'#a8d7fc'],[.28,'#418aff'],[.8,'#102e66']]),'#9ecfff',1.1);
  c.fillStyle='#091221b0';c.fillRect(x-r,y-r,2*r,Math.max(0,top-(y-r)));c.restore();
  for(let s of [-1,1]){let X=x+s*r*.84;plate([[X-s*6,y-r*.55],[X+s*12,y-r*.34],[X+s*12,y+r*.38],[X-s*6,y+r*.55]],j,3);for(let n=0;n<5;n++)circle(X+s*4,y-22+n*11,2.4,n/5<f?'#9ad6ff':'#27313e')}
  diamond(x,y-r-8,10,11,j.dark,j.metal);diamond(x,y+r+8,10,11,j.dark,j.metal);
 }else if(k===1){
  outer(x,y,r,k,j);circle(x,y,rr,radial(x,y,rr,[[0,'#05030c'],[.5,'#160d2a'],[.78,'#38234d'],[1,'#0d0913']]));c.save();circle(x,y,rr);c.clip();
  for(let s=0;s<6;s++){let pts=[];let phase=s*T/6+t*.25;for(let u=0;u<90;u++){let g=u/89,a=phase+g*4.8,R=rr*(.10+.91*g);pts.push([x+Math.cos(a)*R,y+Math.sin(a)*R*.90])}c.globalAlpha=.22+.62*f;glowLine(pts,s%2?'#ca8dff':'#7442c4',2+s%2);c.globalAlpha=1}
  circle(x,y,rr*.31,radial(x,y,rr*.31,[[0,'#000008'],[.75,'#090417'],[1,'#3a146a']]));
  for(let n=0;n<14;n++){let a=n*T/14-P/2;ring(x,y,rr-5,a+.02,a+.34,n/14<f?'#d9b1ff':'#41334b',4)}
  c.restore();ring(x,y,rr,0,T,'#76658c',1.5);
 }else if(k===2){
  outer(x,y,r,k,j);circle(x,y,rr,radial(x,y,rr,[[0,'#382316'],[.67,'#1a1411'],[1,'#090d0c']]),'#b3874d',2);
  for(let n=0;n<10;n++){let a=n*T/10+t*.15;let R=rr*.72;let X=x+R*Math.cos(a),Y=y+R*Math.sin(a);
   c.save();c.translate(X,Y);c.rotate(a);plate([[-10,-7],[7,-7],[10,0],[7,7],[-10,7]],j,2);c.fillStyle=n/10<f?'#ffba68':'#3a302c';c.fillRect(-6,-3,11,6);c.restore()}
  circle(x,y,rr*.44,'#332817','#9b793b',4);let g=radial(x,y,rr*.37,[[0,'#ffdfa0'],[.42,'#e69536'],[1,'#67371d']]);polygon([[x,y-rr*.39],[x+rr*.28,y-rr*.03],[x,y+rr*.39],[x-rr*.28,y-rr*.03]],f>.01?g:'#292426','#e8b86c',1);
  for(let t0=0;t0<T;t0+=T/6){stroke([[x+rr*.43*Math.cos(t0),y+rr*.43*Math.sin(t0)],[x+rr*.59*Math.cos(t0),y+rr*.59*Math.sin(t0)]],'#ad8a56',5)}
  for(let s of [-1,1]){plate(chamfer(x+s*(r+5)-8,y-30,16,60,3),j,2);for(let q=0;q<4;q++)bolt(x+s*(r+5),y-21+q*14,2.5,j.metal)}
 }else if(k===3){
  // Scientific double-cylinder glass tank held by riveted brass pressure collars.
  plate(chamfer(x-r-11,y-r-4,2*r+22,2*r+12,18),j,4);
  for(let s of [-1,1]){let X=x+s*31;roundRect(X-25,y-r+8,50,2*r-16,19);c.fillStyle='#0a1512';c.fill();c.lineWidth=2;c.strokeStyle='#556f56';c.stroke();c.save();c.clip();let top=y+r-8-(2*r-16)*f;
   c.fillStyle=lin(X-22,top,X+22,top,[[0,'#173c29'],[.24,'#84d27a'],[.52,'#4f9f46'],[1,'#153b21']]);c.fillRect(X-26,top,52,2*r);stroke([[X-27,top],[X+26,top]],'#b7ee9d',1.5);
   for(let n=0;n<14;n++){let xx=X-18+(n*19.7)%36,yy=top+((n*31+t*9)%(Math.max(1,y+r-top)));circle(xx,yy,1.4+n%3,'#a6eeb36b','#cbeec1a8',.65)}
   c.fillStyle=lin(X-23,0,X+23,0,[[0,'#020a0855'],[.26,'#d7ffdd43'],[.39,'#ffffff0a'],[.75,'#fff0'],[1,'#020a0877']]);c.fillRect(X-26,y-r,52,2*r);c.restore();
   for(let yy of [y-r+7,y+r-7]){plate(chamfer(X-28,yy-8,56,16,4),j,2);bolt(X-19,yy,2.6,j.metal);bolt(X+19,yy,2.6,j.metal)}
  }
  circle(x,y-3,18,'#17241b','#c3ab63',3);ring(x,y-3,13,P*.75,P*2.25,'#b9d498',1.8);let a=P*.75+f*1.5*P;stroke([[x,y-3],[x+Math.cos(a)*11,y-3+Math.sin(a)*11]],'#dce9b8',2);bolt(x,y-3,2,j.metal);
  for(let s of [-1,1]){stroke([[x+s*57,y-45],[x+s*72,y-45],[x+s*77,y-33],[x+s*77,y+35],[x+s*58,y+35]],'#161b16',8);stroke([[x+s*57,y-45],[x+s*72,y-45],[x+s*77,y-33],[x+s*77,y+35],[x+s*58,y+35]],j.metal,4)}
 }else if(k===4){
  outer(x,y,r,k,j);circle(x,y,rr,radial(x,y,rr,[[0,'#4b101c'],[.6,'#221018'],[1,'#090709']]));c.save();circle(x,y,rr);c.clip();for(let i=0;i<9;i++){let a=(i-4)*12;stroke([[x-rr,y+a],[x+rr,y+a]],'#933b4348',.7);stroke([[x+a,y-rr],[x+a,y+rr]],'#933b4338',.7)}
  for(let n=0;n<4;n++){let pts=[];for(let q=0;q<90;q++){let u=q/89;pts.push([x-rr+2*rr*u,y+Math.sin(u*T*(2+n*.65)-t*(1+n*.18)+n*.4)*rr*.42*(.13+.88*f)*(1-n*.17)])}glowLine(pts,['#ff858c','#e94356','#bb314b','#8e2842'][n],n===0?2.7:1.3)}
  for(let n=0;n<12;n++){let a=-P/2+n*T/12;ring(x,y,rr-4,a+.02,a+.30,n/12<f?'#ff727f':'#473137',4)}
  c.restore();
  // Tuning-fork fork ends and two swept metal terminals.
  for(let s of [-1,1]){let X=x+s*(r+5);plate([[X-s*5,y+r*.72],[X+s*11,y+r*.62],[X+s*11,y-r*.29],[X+s*2,y-r*.56],[X-s*7,y-r*.48],[X-s*3,y+r*.18]],j,2);glowLine([[X+s*2,y-r*.35],[X+s*4,y+r*.4]],'#e74456',1.8)}
 }else{
  outer(x,y,r,k,j);circle(x,y,rr,radial(x,y,rr,[[0,'#28333c'],[.7,'#131b27'],[1,'#070e15']]),'#c7cece',2);
  for(let n=0;n<24;n++){let a=n*T/24-P/2;stroke([[x+(rr-5)*Math.cos(a),y+(rr-5)*Math.sin(a)],[x+(rr-(n%2?9:13))*Math.cos(a),y+(rr-(n%2?9:13))*Math.sin(a)]],n/24<f?'#f9fbef':'#59666c',n%2?1:2)}
  // real hourglass with flowing pearl-white granular energy, calibrated circular calendar.
  let pts=[[x-30,y-36],[x+30,y-36],[x+24,y-20],[x+4,y-2],[x+4,y+2],[x+24,y+20],[x+30,y+36],[x-30,y+36],[x-24,y+20],[x-4,y+2],[x-4,y-2],[x-24,y-20]];
  polygon(pts,'#9cbed021','#c6d4d8',1.5);c.save();path(pts);c.clip();
  c.fillStyle=lin(x,y-36,x+24,y+36,[[0,'#fffdee'],[.45,'#d9e9ec'],[1,'#849ea7']]);c.fillRect(x-32,y-36+(1-f)*36,64,f*36);c.fillRect(x-32,y+36-(1-f)*36,64,(1-f)*36);glowLine([[x,y-6],[x,y+26]],'#f8f7ea',1.3);c.restore();
  for(let Y of [y-39,y+39]){plate(chamfer(x-34,Y-3,68,7,2),j,2)}for(let n=0;n<8;n++){let a=n*T/8, X=x+(rr-14)*Math.cos(a),Y=y+(rr-14)*Math.sin(a);diamond(X,Y,2.2,3.4,'#dde7e7',null)}
 }
 }
 function skillIcon(x,y,s,j,idx){
  let hue=j.color;let bg=radial(x+s/2,y+s/2,s*.70,[[0,j.dark],[.6,'#1c252c'],[1,'#080d10']]);polygon(chamfer(x,y,s,s,7),bg,j.metal,1.4);polygon(chamfer(x+3,y+3,s-6,s-6,5),'#06101528','#080c0d',1);
  let X=x+s/2,Y=y+s/2;
  c.save();c.beginPath();c.rect(x+5,y+5,s-10,s-10);c.clip();c.globalAlpha=.26;for(let k=0;k<7;k++){let a=k*T/7;stroke([[X,Y],[X+s*Math.cos(a),Y+s*Math.sin(a)]],hue,1)}c.globalAlpha=1;
  if(idx===0)crest(j,X,Y,s*.34);
  else if(idx===5){ring(X,Y,s*.34,0,T,hue,2);crest(j,X,Y,s*.31);for(let k=0;k<8;k++){let a=k*T/8;diamond(X+s*.37*Math.cos(a),Y+s*.37*Math.sin(a),2,3,hue,null)}}
  else {
   let a=s*.28;const type=[[0,1,0,3,2,5],[0,1,2,5,4,5],[0,9,0,3,4,5],[0,9,3,8,4,5],[0,7,6,7,4,5],[0,8,2,4,2,5]][j.index][idx];let L=(pts,col=hue,w=2.5)=>glowLine(pts.map(([x,y])=>[X+x*a,Y+y*a]),col,w);
   if(type===0){L([[-1,-.8],[.7,-.8],[.7,.6],[-.35,.6],[-.35,-.3],[1,-.3]]);for(let k of [-.7,.0,.7])diamond(X+k*a,Y+a*.8,3,4,j.metal,null)}
   else if(type===1){for(let n=0;n<3;n++){let ang=n*T/3;let xx=X+a*Math.cos(ang),yy=Y+a*Math.sin(ang);diamond(xx,yy,5,7,hue,j.metal);stroke([[X,Y],[xx,yy]],hue,1.4)}circle(X,Y,4,'#f4efe0')}
   else if(type===2){let p=[];for(let n=0;n<33;n++){let t=n/32*P*1.5; p.push([Math.cos(t),Math.sin(t)])}L(p);L([[.1,1],[0,0],[.7,-.8]],j.metal,2.6)}
   else if(type===3){for(let k=0;k<8;k++){let ang=k*T/8;L([[.22*Math.cos(ang),.22*Math.sin(ang)],[Math.cos(ang),Math.sin(ang)]])}circle(X,Y,6,hue,'#fff1ca',1)}
   else if(type===4){L([[-.7,-.8],[0,-1],[.7,-.8],[.8,.3],[0,1],[-.8,.3],[-.7,-.8]],j.metal,2.8);L([[-.37,0],[.4,0],[0,0],[0,-.42],[0,.4]])}
   else if(type===5){L([[-.9,.8],[.8,-.9],[.38,-.22],[-.32,.48]],hue,4);L([[-.8,.05],[-.05,.8]],j.metal,3.5)}
   else if(type===6){for(let n=0;n<3;n++){ring(X,Y,a*(.38+.3*n),-P*.8,P*.8,hue,1.7)}L([[-.9,0],[.9,0]])}
   else if(type===7){L([[-1,.2],[-.7,-.4],[-.42,.7],[-.1,-.65],[.2,.42],[.5,-.7],[1,0]])}
   else if(type===8){L([[-.72,-.8],[.7,-.8],[.24,-.24],[-.24,.24],[-.72,.8],[.72,.8]]);L([[-.24,-.6],[.28,-.3],[.4,.3]],j.metal,1.8)}
   else {for(let n=0;n<3;n++){let ang=n*T/3;circle(X+a*.7*Math.cos(ang),Y+a*.7*Math.sin(ang),a*.39,'#090e13',hue,2)}}
  } c.restore();
  ring(X,Y,s*.45,P*.98,P*1.65,'#fff3dc32',.9)
 }
 function hud(job,state,opts={}){
  let t=state.t||0;c.clearRect(0,0,1000,224);let xL=111,xR=889,y=115,r=77;
  // Long human-forged bridge, raised center crest, fine filigree and inset skill cassette.
  plate([[180,85],[222,68],[410,68],[445,49],[500,37],[555,49],[590,68],[778,68],[820,85],[820,173],[775,191],[585,191],[550,200],[500,211],[450,200],[415,191],[225,191],[180,173]],job,5);
  polygon(chamfer(221,79,558,104,10),lin(0,79,0,183,[[0,'#0a1118'],[.50,'#20262b'],[1,'#0a0e10']]),'#8d877a',1.6)
  // wing engraving and directional groove work on both sides
  for(let side of [-1,1]){let X=500+side*291;for(let n=0;n<4;n++){
   let Y=84+n*24;stroke([[X,Y],[X+side*12,Y+5],[X+side*26,Y-5],[X+side*39,Y+2]],job.metal,1.8);diamond(X+side*16,Y+4,2.5,4,job.dark,job.metal);
  }for(let Y of [76,183])bolt(X+side*10,Y,3.1,job.metal)}
  // job crest in crestplate above hotbar, flanking experience trace.
  plate([[466,50],[490,34],[510,34],[534,50],[524,74],[476,74]],job,3);crest(job,500,55,17);
  let xp=state.xp||0;for(let s of [-1,1]){let X=s===-1?248:556;polygon(chamfer(X,62,196,7,3),'#0a1015',job.metal,1);c.fillStyle=lin(X,62,X+196,62,[[0,'#99643b'],[1,'#ffc777']]);c.fillRect(X+2,64,192*xp,3)}
  // six actions, the existing demo keys, rendered at scale and visible numerical cooldown.
  for(let i=0;i<6;i++){let X=279+i*74,Y=90,S=60,sk=job.skills[i];skillIcon(X,Y,S,job,i);text(sk.key,X+7,Y+9,12,'#f5ebd7','left','system-ui');text(sk.cost||'+',X+S-6,Y+S-7,10,job.color,'right','system-ui');
   let cd=state.cooldowns[i]||0;if(cd>0){c.fillStyle='rgba(0,0,0,.58)';c.fillRect(X+3,Y+3,S-6,S-6);text(cd.toFixed(1),X+S/2,Y+S/2,19,'#fff1dd','center','system-ui')}else if(sk.cost>state.energy){c.fillStyle='rgba(9,11,18,.40)';c.fillRect(X+3,Y+3,S-6,S-6)}
   text(sk.short,X+S/2,Y+S+11,10,'#d0c8b9','center','system-ui');
  }
  // Utility row has a distinct small geometry, deliberately separated from job attacks.
  for(let i=0;i<6;i++){let X=369+i*45;polygon(chamfer(X,174,34,22,4),'#11191f',job.metal,1);let cx=X+17,cy=185,col='#bfae8c';if(i===0){stroke([[cx-5,cy],[cx+5,cy]],col,2);stroke([[cx,cy-5],[cx,cy+5]],col,2)}else if(i===1){polygon([[cx-5,cy-5],[cx+5,cy-5],[cx+6,cy+5],[cx-6,cy+5]],null,col,1.3);stroke([[cx-3,cy-5],[cx-3,cy-8],[cx+3,cy-8],[cx+3,cy-5]],col,1)}else if(i===2){circle(cx,cy-3,3,null,col,1.3);stroke([[cx-6,cy+5],[cx-3,cy+1],[cx+3,cy+1],[cx+6,cy+5]],col,1.2)}else if(i===3){stroke([[cx-6,cy-6],[cx,cy-3],[cx+6,cy-6],[cx+6,cy+4],[cx,cy+7],[cx-6,cy+4],[cx-6,cy-6]],col,1.2)}else if(i===4){diamond(cx,cy,5,7,null,col);circle(cx,cy,2,col)}else{for(let k=-1;k<=1;k++)circle(cx+4*k,cy,1.3,col)}}
  health(xL,y,r,state.health,job,t);
  energy(xR,y,r,state.energy/100,job,t);
  // Compact readable instrument labels, integrated with rims.
  plate(chamfer(29,194,164,26,6),job,2);text('VITALITÄT  '+Math.round(state.health*state.maxHP)+' / '+state.maxHP,111,207,12,'#f0b3a4','center','system-ui');
  plate(chamfer(807,194,164,26,6),job,2);text(job.resource.toUpperCase()+'  '+Math.round(state.energy)+'/100',889,207,11,job.color,'center','system-ui');
  if(opts.labels){text(job.name.toUpperCase()+'  ·  ST. '+state.level,500,15,14,job.color);text('EP '+state.xpPoints+' / '+(state.level*100),500,205,10,'#e1c291','center','system-ui')}
  return c;
 }
 return {hud,health,energy,crest,skillIcon,plate,bolt,circle,stroke,polygon,ring,radial,lin,text};
}

return createArt})();
window.JOBART=[
  {
    "name": "Cybermage",
    "color": "#3979ff",
    "dark": "#203761",
    "crest": "Arkanklinge",
    "paths": [
      {
        "pts": [
          [
            -0.23,
            -0.4
          ],
          [
            -0.08,
            -0.47
          ],
          [
            0.08,
            -0.47
          ],
          [
            0.23,
            -0.4
          ]
        ],
        "w": 0.085,
        "role": "trim"
      },
      {
        "pts": [
          [
            0,
            -0.47
          ],
          [
            0,
            -0.8
          ]
        ],
        "w": 0.105,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.12,
            -0.79
          ],
          [
            0,
            -0.89
          ],
          [
            0.12,
            -0.79
          ]
        ],
        "w": 0.067,
        "role": "trim"
      },
      {
        "pts": [
          [
            0,
            -0.35
          ],
          [
            -0.18,
            0.02
          ],
          [
            -0.12,
            0.48
          ],
          [
            0,
            0.89
          ],
          [
            0.12,
            0.48
          ],
          [
            0.18,
            0.02
          ],
          [
            0,
            -0.35
          ]
        ],
        "w": 0.073,
        "role": "accent"
      },
      {
        "pts": [
          [
            0,
            -0.28
          ],
          [
            0,
            0.62
          ]
        ],
        "w": 0.048,
        "role": "accent"
      },
      {
        "pts": [
          [
            -0.3,
            -0.15
          ],
          [
            -0.57,
            0.09
          ],
          [
            -0.57,
            0.45
          ],
          [
            -0.32,
            0.68
          ]
        ],
        "w": 0.065,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.239,
            0.68
          ],
          [
            -0.23969296622872138,
            0.6905726215698242
          ],
          [
            -0.24176000807058545,
            0.7009643426533042
          ],
          [
            -0.2451657578665858,
            0.7109973580215723
          ],
          [
            -0.24985194229346047,
            0.7205
          ],
          [
            -0.25573837943641,
            0.7293096757497064
          ],
          [
            -0.26272435072388967,
            0.7372756492761104
          ],
          [
            -0.2706903242502936,
            0.7442616205635901
          ],
          [
            -0.27949999999999997,
            0.7501480577065396
          ],
          [
            -0.28900264197842773,
            0.7548342421334143
          ],
          [
            -0.29903565734669585,
            0.7582399919294146
          ],
          [
            -0.3094273784301758,
            0.7603070337712787
          ],
          [
            -0.32,
            0.761
          ],
          [
            -0.3305726215698242,
            0.7603070337712787
          ],
          [
            -0.34096434265330416,
            0.7582399919294146
          ],
          [
            -0.3509973580215723,
            0.7548342421334143
          ],
          [
            -0.3605,
            0.7501480577065396
          ],
          [
            -0.3693096757497064,
            0.7442616205635901
          ],
          [
            -0.37727564927611035,
            0.7372756492761104
          ],
          [
            -0.38426162056359003,
            0.7293096757497064
          ],
          [
            -0.39014805770653954,
            0.7205
          ],
          [
            -0.3948342421334142,
            0.7109973580215724
          ],
          [
            -0.3982399919294145,
            0.7009643426533042
          ],
          [
            -0.40030703377127863,
            0.6905726215698242
          ],
          [
            -0.401,
            0.68
          ],
          [
            -0.40030703377127863,
            0.6694273784301759
          ],
          [
            -0.39823999192941456,
            0.6590356573466959
          ],
          [
            -0.3948342421334142,
            0.6490026419784278
          ],
          [
            -0.39014805770653954,
            0.6395000000000001
          ],
          [
            -0.38426162056359003,
            0.6306903242502937
          ],
          [
            -0.3772756492761104,
            0.6227243507238898
          ],
          [
            -0.3693096757497064,
            0.61573837943641
          ],
          [
            -0.36050000000000004,
            0.6098519422934605
          ],
          [
            -0.3509973580215723,
            0.6051657578665858
          ],
          [
            -0.34096434265330416,
            0.6017600080705855
          ],
          [
            -0.3305726215698242,
            0.5996929662287214
          ],
          [
            -0.32,
            0.5990000000000001
          ],
          [
            -0.30942737843017587,
            0.5996929662287214
          ],
          [
            -0.29903565734669585,
            0.6017600080705855
          ],
          [
            -0.2890026419784278,
            0.6051657578665858
          ],
          [
            -0.27949999999999997,
            0.6098519422934605
          ],
          [
            -0.2706903242502937,
            0.61573837943641
          ],
          [
            -0.26272435072388967,
            0.6227243507238897
          ],
          [
            -0.25573837943641,
            0.6306903242502937
          ],
          [
            -0.2498519422934605,
            0.6395
          ],
          [
            -0.2451657578665858,
            0.6490026419784278
          ],
          [
            -0.2417600080705855,
            0.6590356573466958
          ],
          [
            -0.23969296622872138,
            0.6694273784301759
          ],
          [
            -0.239,
            0.68
          ]
        ],
        "w": 0.044,
        "role": "accent"
      },
      {
        "pts": [
          [
            -0.5149999999999999,
            0.09
          ],
          [
            -0.5154705326244404,
            0.09717894057210283
          ],
          [
            -0.5168740795541011,
            0.10423504748063864
          ],
          [
            -0.5191866257118791,
            0.11104758878007993
          ],
          [
            -0.5223686027918558,
            0.1175
          ],
          [
            -0.526365566283982,
            0.12348187859547963
          ],
          [
            -0.5311091270347399,
            0.1288908729652601
          ],
          [
            -0.5365181214045203,
            0.13363443371601794
          ],
          [
            -0.5425,
            0.13763139720814413
          ],
          [
            -0.54895241121992,
            0.14081337428812077
          ],
          [
            -0.5557649525193613,
            0.14312592044589875
          ],
          [
            -0.5628210594278971,
            0.14452946737555958
          ],
          [
            -0.57,
            0.145
          ],
          [
            -0.5771789405721028,
            0.14452946737555958
          ],
          [
            -0.5842350474806386,
            0.14312592044589875
          ],
          [
            -0.5910475887800799,
            0.14081337428812077
          ],
          [
            -0.5974999999999999,
            0.13763139720814413
          ],
          [
            -0.6034818785954796,
            0.13363443371601794
          ],
          [
            -0.60889087296526,
            0.1288908729652601
          ],
          [
            -0.6136344337160179,
            0.12348187859547965
          ],
          [
            -0.6176313972081441,
            0.1175
          ],
          [
            -0.6208133742881208,
            0.11104758878007995
          ],
          [
            -0.6231259204458987,
            0.10423504748063865
          ],
          [
            -0.6245294673755595,
            0.09717894057210286
          ],
          [
            -0.625,
            0.09
          ],
          [
            -0.6245294673755595,
            0.08282105942789715
          ],
          [
            -0.6231259204458988,
            0.07576495251936136
          ],
          [
            -0.6208133742881208,
            0.06895241121992006
          ],
          [
            -0.6176313972081441,
            0.06250000000000001
          ],
          [
            -0.6136344337160179,
            0.05651812140452036
          ],
          [
            -0.6088908729652601,
            0.0511091270347399
          ],
          [
            -0.6034818785954796,
            0.04636556628398208
          ],
          [
            -0.5974999999999999,
            0.042368602791855885
          ],
          [
            -0.5910475887800799,
            0.03918662571187922
          ],
          [
            -0.5842350474806386,
            0.03687407955410124
          ],
          [
            -0.5771789405721028,
            0.03547053262444042
          ],
          [
            -0.57,
            0.034999999999999996
          ],
          [
            -0.5628210594278972,
            0.03547053262444042
          ],
          [
            -0.5557649525193613,
            0.036874079554101234
          ],
          [
            -0.54895241121992,
            0.03918662571187921
          ],
          [
            -0.5425,
            0.04236860279185587
          ],
          [
            -0.5365181214045204,
            0.04636556628398203
          ],
          [
            -0.5311091270347399,
            0.051109127034739875
          ],
          [
            -0.526365566283982,
            0.056518121404520345
          ],
          [
            -0.5223686027918558,
            0.06249999999999997
          ],
          [
            -0.5191866257118791,
            0.06895241121992007
          ],
          [
            -0.5168740795541013,
            0.07576495251936131
          ],
          [
            -0.5154705326244404,
            0.08282105942789715
          ],
          [
            -0.5149999999999999,
            0.08999999999999998
          ]
        ],
        "w": 0.041,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.3,
            -0.15
          ],
          [
            0.57,
            0.09
          ],
          [
            0.57,
            0.45
          ],
          [
            0.32,
            0.68
          ]
        ],
        "w": 0.065,
        "role": "trim"
      },
      {
        "pts": [
          [
            0.401,
            0.68
          ],
          [
            0.40030703377127863,
            0.6905726215698242
          ],
          [
            0.39823999192941456,
            0.7009643426533042
          ],
          [
            0.3948342421334142,
            0.7109973580215723
          ],
          [
            0.39014805770653954,
            0.7205
          ],
          [
            0.38426162056359003,
            0.7293096757497064
          ],
          [
            0.37727564927611035,
            0.7372756492761104
          ],
          [
            0.3693096757497064,
            0.7442616205635901
          ],
          [
            0.36050000000000004,
            0.7501480577065396
          ],
          [
            0.3509973580215723,
            0.7548342421334143
          ],
          [
            0.34096434265330416,
            0.7582399919294146
          ],
          [
            0.3305726215698242,
            0.7603070337712787
          ],
          [
            0.32,
            0.761
          ],
          [
            0.3094273784301758,
            0.7603070337712787
          ],
          [
            0.29903565734669585,
            0.7582399919294146
          ],
          [
            0.28900264197842773,
            0.7548342421334143
          ],
          [
            0.2795,
            0.7501480577065396
          ],
          [
            0.2706903242502936,
            0.7442616205635901
          ],
          [
            0.26272435072388967,
            0.7372756492761104
          ],
          [
            0.25573837943641,
            0.7293096757497064
          ],
          [
            0.24985194229346047,
            0.7205
          ],
          [
            0.2451657578665858,
            0.7109973580215724
          ],
          [
            0.24176000807058548,
            0.7009643426533042
          ],
          [
            0.23969296622872138,
            0.6905726215698242
          ],
          [
            0.239,
            0.68
          ],
          [
            0.23969296622872138,
            0.6694273784301759
          ],
          [
            0.24176000807058545,
            0.6590356573466959
          ],
          [
            0.2451657578665858,
            0.6490026419784278
          ],
          [
            0.24985194229346047,
            0.6395000000000001
          ],
          [
            0.25573837943641,
            0.6306903242502937
          ],
          [
            0.2627243507238896,
            0.6227243507238898
          ],
          [
            0.2706903242502936,
            0.61573837943641
          ],
          [
            0.27949999999999997,
            0.6098519422934605
          ],
          [
            0.28900264197842773,
            0.6051657578665858
          ],
          [
            0.29903565734669585,
            0.6017600080705855
          ],
          [
            0.3094273784301758,
            0.5996929662287214
          ],
          [
            0.32,
            0.5990000000000001
          ],
          [
            0.33057262156982414,
            0.5996929662287214
          ],
          [
            0.34096434265330416,
            0.6017600080705855
          ],
          [
            0.3509973580215722,
            0.6051657578665858
          ],
          [
            0.36050000000000004,
            0.6098519422934605
          ],
          [
            0.3693096757497063,
            0.61573837943641
          ],
          [
            0.37727564927611035,
            0.6227243507238897
          ],
          [
            0.38426162056359003,
            0.6306903242502937
          ],
          [
            0.3901480577065395,
            0.6395
          ],
          [
            0.3948342421334142,
            0.6490026419784278
          ],
          [
            0.3982399919294145,
            0.6590356573466958
          ],
          [
            0.40030703377127863,
            0.6694273784301759
          ],
          [
            0.401,
            0.68
          ]
        ],
        "w": 0.044,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.625,
            0.09
          ],
          [
            0.6245294673755595,
            0.09717894057210283
          ],
          [
            0.6231259204458988,
            0.10423504748063864
          ],
          [
            0.6208133742881208,
            0.11104758878007993
          ],
          [
            0.6176313972081441,
            0.1175
          ],
          [
            0.6136344337160179,
            0.12348187859547963
          ],
          [
            0.60889087296526,
            0.1288908729652601
          ],
          [
            0.6034818785954796,
            0.13363443371601794
          ],
          [
            0.5974999999999999,
            0.13763139720814413
          ],
          [
            0.5910475887800799,
            0.14081337428812077
          ],
          [
            0.5842350474806386,
            0.14312592044589875
          ],
          [
            0.5771789405721028,
            0.14452946737555958
          ],
          [
            0.57,
            0.145
          ],
          [
            0.5628210594278971,
            0.14452946737555958
          ],
          [
            0.5557649525193613,
            0.14312592044589875
          ],
          [
            0.54895241121992,
            0.14081337428812077
          ],
          [
            0.5425,
            0.13763139720814413
          ],
          [
            0.5365181214045203,
            0.13363443371601794
          ],
          [
            0.5311091270347399,
            0.1288908729652601
          ],
          [
            0.526365566283982,
            0.12348187859547965
          ],
          [
            0.5223686027918558,
            0.1175
          ],
          [
            0.5191866257118791,
            0.11104758878007995
          ],
          [
            0.5168740795541013,
            0.10423504748063865
          ],
          [
            0.5154705326244404,
            0.09717894057210286
          ],
          [
            0.5149999999999999,
            0.09
          ],
          [
            0.5154705326244404,
            0.08282105942789715
          ],
          [
            0.5168740795541011,
            0.07576495251936136
          ],
          [
            0.5191866257118791,
            0.06895241121992006
          ],
          [
            0.5223686027918558,
            0.06250000000000001
          ],
          [
            0.526365566283982,
            0.05651812140452036
          ],
          [
            0.5311091270347398,
            0.0511091270347399
          ],
          [
            0.5365181214045203,
            0.04636556628398208
          ],
          [
            0.5425,
            0.042368602791855885
          ],
          [
            0.54895241121992,
            0.03918662571187922
          ],
          [
            0.5557649525193613,
            0.03687407955410124
          ],
          [
            0.5628210594278971,
            0.03547053262444042
          ],
          [
            0.57,
            0.034999999999999996
          ],
          [
            0.5771789405721027,
            0.03547053262444042
          ],
          [
            0.5842350474806386,
            0.036874079554101234
          ],
          [
            0.5910475887800799,
            0.03918662571187921
          ],
          [
            0.5974999999999999,
            0.04236860279185587
          ],
          [
            0.6034818785954795,
            0.04636556628398203
          ],
          [
            0.60889087296526,
            0.051109127034739875
          ],
          [
            0.6136344337160179,
            0.056518121404520345
          ],
          [
            0.6176313972081441,
            0.06249999999999997
          ],
          [
            0.6208133742881208,
            0.06895241121992007
          ],
          [
            0.6231259204458987,
            0.07576495251936131
          ],
          [
            0.6245294673755595,
            0.08282105942789715
          ],
          [
            0.625,
            0.08999999999999998
          ]
        ],
        "w": 0.041,
        "role": "accent"
      }
    ],
    "resource": "Energie",
    "instrument": "Arkanprisma",
    "metal": "#85b6d6",
    "skills": [
      {
        "name": "Arkanimpuls",
        "short": "Impuls",
        "key": "T",
        "icon": "✦",
        "cost": 0,
        "cd": 0.42,
        "desc": "+18 Energie · Fernprojektil"
      },
      {
        "name": "Energieknoten",
        "short": "Knoten",
        "key": "1",
        "icon": "⟐",
        "cost": 20,
        "cd": 2,
        "desc": "Platziert einen Energieknoten (max. 3, 18 Sek.)"
      },
      {
        "name": "Leitungsverbindung",
        "short": "Verkettung",
        "key": "2",
        "icon": "⤳",
        "cost": 15,
        "cd": 3,
        "desc": "Verbindet vorhandene Knoten zu einer Energiekette"
      },
      {
        "name": "Overdrive",
        "short": "Overdrive",
        "key": "3",
        "icon": "✹",
        "cost": 30,
        "cd": 5,
        "desc": "Dreifacher Energieschub, Knoten verstärken die Welle"
      },
      {
        "name": "Raumimpuls",
        "short": "Raumimpuls",
        "key": "4",
        "icon": "↝",
        "cost": 20,
        "cd": 4,
        "desc": "Sicherer Kurzteleport mit Raumimpuls"
      },
      {
        "name": "Arkanarchitektur",
        "short": "Architektur",
        "key": "Q",
        "icon": "✧",
        "cost": 80,
        "cd": 15,
        "desc": "Überlädt alle Knoten und erzeugt ein Energiefeld"
      }
    ]
  },
  {
    "name": "Void Knight",
    "color": "#b78aff",
    "dark": "#332541",
    "crest": "Klinge der Leere",
    "paths": [
      {
        "pts": [
          [
            0.7090767216419817,
            0.17352291729180824
          ],
          [
            0.6922093303617003,
            0.23183235960539764
          ],
          [
            0.6705559656451983,
            0.2885389002156135
          ],
          [
            0.6442663400487677,
            0.3432504669773452
          ],
          [
            0.6135222214917853,
            0.39558878110455153
          ],
          [
            0.5785361765033047,
            0.4451919726106223
          ],
          [
            0.5395501005253678,
            0.4917170822973974
          ],
          [
            0.4968335454345947,
            0.5348424329939525
          ],
          [
            0.450681855845662,
            0.5742698536502765
          ],
          [
            0.40141412708237006,
            0.6097267409083341
          ],
          [
            0.3493709989349985,
            0.6409679438966985
          ],
          [
            0.29491230045803446,
            0.6677774592171781
          ],
          [
            0.23841456209227058,
            0.6899699244042097
          ],
          [
            0.18026841231259869,
            0.7073918995311544
          ],
          [
            0.12087587680121901,
            0.7199229281024021
          ],
          [
            0.06064759881993039,
            0.7274763698962164
          ],
          [
            2.0679216976415125e-16,
            0.73
          ],
          [
            -0.060647598819929975,
            0.7274763698962164
          ],
          [
            -0.12087587680121861,
            0.7199229281024022
          ],
          [
            -0.18026841231259827,
            0.7073918995311546
          ],
          [
            -0.2384145620922702,
            0.6899699244042098
          ],
          [
            -0.2949123004580341,
            0.6677774592171782
          ],
          [
            -0.3493709989349983,
            0.6409679438966986
          ],
          [
            -0.40141412708236984,
            0.6097267409083343
          ],
          [
            -0.4506818558456618,
            0.5742698536502766
          ],
          [
            -0.49683354543459446,
            0.5348424329939526
          ],
          [
            -0.5395501005253677,
            0.4917170822973975
          ],
          [
            -0.5785361765033045,
            0.44519197261062254
          ],
          [
            -0.6135222214917851,
            0.39558878110455176
          ],
          [
            -0.6442663400487676,
            0.34325046697734546
          ],
          [
            -0.670555965645198,
            0.28853890021561374
          ],
          [
            -0.6922093303617002,
            0.2318323596053979
          ],
          [
            -0.7090767216419815,
            0.1735229172918085
          ]
        ],
        "w": 0.085,
        "role": "accent"
      },
      {
        "pts": [
          [
            -0.7090767216419815,
            -0.17352291729180833
          ],
          [
            -0.6922093303617003,
            -0.23183235960539772
          ],
          [
            -0.6705559656451981,
            -0.28853890021561357
          ],
          [
            -0.6442663400487677,
            -0.3432504669773453
          ],
          [
            -0.6135222214917851,
            -0.3955887811045516
          ],
          [
            -0.5785361765033047,
            -0.4451919726106224
          ],
          [
            -0.5395501005253677,
            -0.49171708229739747
          ],
          [
            -0.4968335454345946,
            -0.5348424329939525
          ],
          [
            -0.45068185584566195,
            -0.5742698536502765
          ],
          [
            -0.40141412708237,
            -0.6097267409083342
          ],
          [
            -0.34937099893499846,
            -0.6409679438966985
          ],
          [
            -0.2949123004580344,
            -0.6677774592171781
          ],
          [
            -0.2384145620922705,
            -0.6899699244042098
          ],
          [
            -0.1802684123125986,
            -0.7073918995311544
          ],
          [
            -0.12087587680121896,
            -0.7199229281024021
          ],
          [
            -0.060647598819930315,
            -0.7274763698962164
          ],
          [
            -1.3409882450663516e-16,
            -0.73
          ],
          [
            0.060647598819930044,
            -0.7274763698962164
          ],
          [
            0.1208758768012187,
            -0.7199229281024022
          ],
          [
            0.18026841231259835,
            -0.7073918995311546
          ],
          [
            0.23841456209227027,
            -0.6899699244042098
          ],
          [
            0.2949123004580341,
            -0.6677774592171782
          ],
          [
            0.34937099893499823,
            -0.6409679438966986
          ],
          [
            0.40141412708236973,
            -0.6097267409083343
          ],
          [
            0.45068185584566167,
            -0.5742698536502766
          ],
          [
            0.4968335454345944,
            -0.5348424329939526
          ],
          [
            0.5395501005253676,
            -0.49171708229739763
          ],
          [
            0.5785361765033045,
            -0.4451919726106226
          ],
          [
            0.613522221491785,
            -0.39558878110455187
          ],
          [
            0.6442663400487675,
            -0.3432504669773455
          ],
          [
            0.670555965645198,
            -0.2885389002156138
          ],
          [
            0.6922093303617002,
            -0.23183235960539797
          ],
          [
            0.7090767216419815,
            -0.17352291729180855
          ]
        ],
        "w": 0.085,
        "role": "accent"
      },
      {
        "pts": [
          [
            -0.16,
            0.45
          ],
          [
            -0.23,
            0.1
          ],
          [
            -0.17,
            -0.53
          ],
          [
            0,
            -0.9
          ],
          [
            0.17,
            -0.53
          ],
          [
            0.23,
            0.1
          ],
          [
            0.16,
            0.45
          ],
          [
            -0.16,
            0.45
          ]
        ],
        "w": 0.085,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.35,
            0.41
          ],
          [
            0,
            0.33
          ],
          [
            0.35,
            0.41
          ]
        ],
        "w": 0.095,
        "role": "trim"
      },
      {
        "pts": [
          [
            0,
            0.42
          ],
          [
            0,
            0.77
          ]
        ],
        "w": 0.1,
        "role": "trim"
      },
      {
        "pts": [
          [
            0,
            0.9199999999999999
          ],
          [
            0.1,
            0.82
          ],
          [
            0,
            0.72
          ],
          [
            -0.1,
            0.82
          ],
          [
            0,
            0.9199999999999999
          ]
        ],
        "w": 0.05,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.04,
            0.24
          ],
          [
            -0.07,
            -0.03
          ],
          [
            0.035,
            -0.28
          ],
          [
            -0.025,
            -0.53
          ]
        ],
        "w": 0.071,
        "role": "accent"
      }
    ],
    "resource": "Raumenergie",
    "instrument": "Risskern",
    "metal": "#8e77b5",
    "skills": [
      {
        "name": "Rissklinge",
        "short": "Rissklinge",
        "key": "T",
        "icon": "╱",
        "cost": 0,
        "cd": 0.55,
        "desc": "+16 Raumenergie · Nahkampfschnitt"
      },
      {
        "name": "Rissmarke",
        "short": "Marke",
        "key": "1",
        "icon": "◇",
        "cost": 12,
        "cd": 1.8,
        "desc": "Setzt einen räumlichen Anker (max. 3, 20 Sek.)"
      },
      {
        "name": "Risssprung",
        "short": "Risssprung",
        "key": "2",
        "icon": "↬",
        "cost": 18,
        "cd": 3.6,
        "desc": "Springt zur nächsten Rissmarke oder kurz nach vorne"
      },
      {
        "name": "Leerenbrecher",
        "short": "Brecher",
        "key": "3",
        "icon": "✴",
        "cost": 28,
        "cd": 4.8,
        "desc": "Breiter, schwerer Dimensionsschnitt"
      },
      {
        "name": "Dimensionswacht",
        "short": "Wacht",
        "key": "4",
        "icon": "⬡",
        "cost": 20,
        "cd": 7,
        "desc": "Reduziert eingehenden Schaden für 4 Sek."
      },
      {
        "name": "Ereignishorizont",
        "short": "Horizont",
        "key": "Q",
        "icon": "◎",
        "cost": 80,
        "cd": 15,
        "desc": "Zieht Rissmarken zusammen und entfesselt eine Leerenwelle"
      }
    ]
  },
  {
    "name": "Seeleningenieur",
    "color": "#f6bb69",
    "dark": "#563c26",
    "crest": "Seelenrad",
    "paths": [
      {
        "pts": [
          [
            0.6392382108403448,
            -0.20068510109531024
          ],
          [
            0.7892917983000808,
            -0.13045480878919177
          ],
          [
            0.7892917983000808,
            0.13045480878919177
          ],
          [
            0.6392382108403448,
            0.20068510109531024
          ],
          [
            0.5939154695463655,
            0.31010387781116217
          ],
          [
            0.6503590628461438,
            0.46586810297967995
          ],
          [
            0.46586810297967995,
            0.6503590628461438
          ],
          [
            0.31010387781116217,
            0.5939154695463655
          ],
          [
            0.20068510109531026,
            0.6392382108403448
          ],
          [
            0.13045480878919177,
            0.7892917983000808
          ],
          [
            -0.13045480878919166,
            0.7892917983000809
          ],
          [
            -0.2006851010953102,
            0.6392382108403448
          ],
          [
            -0.3101038778111622,
            0.5939154695463655
          ],
          [
            -0.4658681029796798,
            0.6503590628461439
          ],
          [
            -0.6503590628461438,
            0.46586810297967984
          ],
          [
            -0.5939154695463654,
            0.31010387781116233
          ],
          [
            -0.6392382108403448,
            0.20068510109531015
          ],
          [
            -0.7892917983000808,
            0.130454808789192
          ],
          [
            -0.7892917983000808,
            -0.1304548087891918
          ],
          [
            -0.6392382108403449,
            -0.20068510109531001
          ],
          [
            -0.5939154695463655,
            -0.31010387781116217
          ],
          [
            -0.650359062846144,
            -0.4658681029796798
          ],
          [
            -0.46586810297967995,
            -0.6503590628461438
          ],
          [
            -0.3101038778111624,
            -0.5939154695463654
          ],
          [
            -0.2006851010953102,
            -0.6392382108403448
          ],
          [
            -0.13045480878919202,
            -0.7892917983000808
          ],
          [
            0.13045480878919175,
            -0.7892917983000808
          ],
          [
            0.20068510109531,
            -0.6392382108403449
          ],
          [
            0.31010387781116217,
            -0.5939154695463655
          ],
          [
            0.4658681029796797,
            -0.650359062846144
          ],
          [
            0.6503590628461438,
            -0.46586810297967995
          ],
          [
            0.5939154695463654,
            -0.3101038778111624
          ],
          [
            0.6392382108403448,
            -0.20068510109531024
          ]
        ],
        "w": 0.088,
        "role": "trim"
      },
      {
        "pts": [
          [
            0.49,
            0
          ],
          [
            0.48580798207316706,
            0.06395783418782527
          ],
          [
            0.47330365488164344,
            0.12682133210023516
          ],
          [
            0.45270097093053047,
            0.18751488185889398
          ],
          [
            0.424352447854375,
            0.24499999999999997
          ],
          [
            0.3887431367427052,
            0.29829310021427313
          ],
          [
            0.3464823227814083,
            0.3464823227814082
          ],
          [
            0.29829310021427313,
            0.3887431367427052
          ],
          [
            0.24500000000000005,
            0.4243524478543749
          ],
          [
            0.187514881858894,
            0.45270097093053047
          ],
          [
            0.12682133210023516,
            0.47330365488164344
          ],
          [
            0.06395783418782534,
            0.48580798207316706
          ],
          [
            3.0003846579110155e-17,
            0.49
          ],
          [
            -0.06395783418782529,
            0.48580798207316706
          ],
          [
            -0.1268213321002351,
            0.47330365488164344
          ],
          [
            -0.18751488185889387,
            0.4527009709305305
          ],
          [
            -0.24499999999999988,
            0.424352447854375
          ],
          [
            -0.29829310021427313,
            0.3887431367427052
          ],
          [
            -0.3464823227814082,
            0.3464823227814083
          ],
          [
            -0.38874313674270516,
            0.29829310021427324
          ],
          [
            -0.424352447854375,
            0.24499999999999997
          ],
          [
            -0.45270097093053047,
            0.18751488185889403
          ],
          [
            -0.4733036548816434,
            0.1268213321002353
          ],
          [
            -0.48580798207316706,
            0.06395783418782547
          ],
          [
            -0.49,
            6.000769315822031e-17
          ],
          [
            -0.48580798207316706,
            -0.06395783418782537
          ],
          [
            -0.47330365488164344,
            -0.1268213321002352
          ],
          [
            -0.4527009709305305,
            -0.18751488185889392
          ],
          [
            -0.42435244785437504,
            -0.24499999999999986
          ],
          [
            -0.3887431367427052,
            -0.29829310021427313
          ],
          [
            -0.34648232278140845,
            -0.3464823227814081
          ],
          [
            -0.29829310021427324,
            -0.3887431367427051
          ],
          [
            -0.24500000000000022,
            -0.4243524478543748
          ],
          [
            -0.18751488185889387,
            -0.4527009709305305
          ],
          [
            -0.1268213321002351,
            -0.47330365488164344
          ],
          [
            -0.0639578341878253,
            -0.48580798207316706
          ],
          [
            -9.001153973733046e-17,
            -0.49
          ],
          [
            0.06395783418782512,
            -0.4858079820731671
          ],
          [
            0.12682133210023494,
            -0.4733036548816435
          ],
          [
            0.1875148818588937,
            -0.4527009709305306
          ],
          [
            0.24500000000000005,
            -0.4243524478543749
          ],
          [
            0.29829310021427274,
            -0.3887431367427055
          ],
          [
            0.34648232278140817,
            -0.34648232278140834
          ],
          [
            0.3887431367427051,
            -0.29829310021427324
          ],
          [
            0.4243524478543748,
            -0.24500000000000022
          ],
          [
            0.4527009709305305,
            -0.18751488185889387
          ],
          [
            0.47330365488164333,
            -0.12682133210023558
          ],
          [
            0.48580798207316706,
            -0.06395783418782533
          ],
          [
            0.49,
            -1.2001538631644062e-16
          ]
        ],
        "w": 0.061,
        "role": "accent"
      },
      {
        "pts": [
          [
            0,
            0.36
          ],
          [
            0.22,
            0
          ],
          [
            0,
            -0.36
          ],
          [
            -0.22,
            0
          ],
          [
            0,
            0.36
          ]
        ],
        "w": 0.08,
        "role": "accent"
      },
      {
        "pts": [
          [
            -0.26,
            0
          ],
          [
            -0.46,
            0
          ],
          [
            -0.65,
            0
          ]
        ],
        "w": 0.065,
        "role": "accent"
      },
      {
        "pts": [
          [
            -0.455,
            0
          ],
          [
            -0.45555608401070236,
            0.008484202494303353
          ],
          [
            -0.4572148212912106,
            0.016823237931663848
          ],
          [
            -0.4599478303867664,
            0.024874423103730836
          ],
          [
            -0.4637083487540115,
            0.032499999999999994
          ],
          [
            -0.4684320328810697,
            0.03956949288556685
          ],
          [
            -0.47403805922287445,
            0.045961940777125586
          ],
          [
            -0.4804305071144332,
            0.05156796711893029
          ],
          [
            -0.4875,
            0.05629165124598851
          ],
          [
            -0.4951255768962692,
            0.06005216961323364
          ],
          [
            -0.5031767620683362,
            0.06278517870878944
          ],
          [
            -0.5115157975056966,
            0.06444391598929768
          ],
          [
            -0.52,
            0.065
          ],
          [
            -0.5284842024943034,
            0.06444391598929768
          ],
          [
            -0.5368232379316639,
            0.06278517870878944
          ],
          [
            -0.5448744231037308,
            0.06005216961323365
          ],
          [
            -0.5525,
            0.05629165124598852
          ],
          [
            -0.5595694928855669,
            0.05156796711893029
          ],
          [
            -0.5659619407771256,
            0.04596194077712559
          ],
          [
            -0.5715679671189303,
            0.03956949288556686
          ],
          [
            -0.5762916512459886,
            0.032499999999999994
          ],
          [
            -0.5800521696132337,
            0.024874423103730843
          ],
          [
            -0.5827851787087894,
            0.016823237931663865
          ],
          [
            -0.5844439159892977,
            0.00848420249430338
          ],
          [
            -0.585,
            7.960204194457797e-18
          ],
          [
            -0.5844439159892977,
            -0.008484202494303365
          ],
          [
            -0.5827851787087894,
            -0.01682323793166385
          ],
          [
            -0.5800521696132337,
            -0.02487442310373083
          ],
          [
            -0.5762916512459886,
            -0.03249999999999998
          ],
          [
            -0.5715679671189303,
            -0.03956949288556685
          ],
          [
            -0.5659619407771256,
            -0.045961940777125565
          ],
          [
            -0.5595694928855669,
            -0.051567967118930275
          ],
          [
            -0.5525,
            -0.0562916512459885
          ],
          [
            -0.5448744231037308,
            -0.06005216961323365
          ],
          [
            -0.5368232379316639,
            -0.06278517870878944
          ],
          [
            -0.5284842024943034,
            -0.06444391598929768
          ],
          [
            -0.52,
            -0.065
          ],
          [
            -0.5115157975056966,
            -0.06444391598929769
          ],
          [
            -0.5031767620683362,
            -0.06278517870878945
          ],
          [
            -0.49512557689626924,
            -0.060052169613233654
          ],
          [
            -0.4875,
            -0.05629165124598851
          ],
          [
            -0.48043050711443325,
            -0.05156796711893032
          ],
          [
            -0.47403805922287445,
            -0.0459619407771256
          ],
          [
            -0.4684320328810697,
            -0.03956949288556686
          ],
          [
            -0.4637083487540115,
            -0.03250000000000003
          ],
          [
            -0.45994783038676634,
            -0.024874423103730822
          ],
          [
            -0.4572148212912106,
            -0.016823237931663904
          ],
          [
            -0.45555608401070236,
            -0.00848420249430336
          ],
          [
            -0.455,
            -1.5920408388915593e-17
          ]
        ],
        "w": 0.05,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.26,
            0
          ],
          [
            0.46,
            0
          ],
          [
            0.65,
            0
          ]
        ],
        "w": 0.065,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.585,
            0
          ],
          [
            0.5844439159892977,
            0.008484202494303353
          ],
          [
            0.5827851787087894,
            0.016823237931663848
          ],
          [
            0.5800521696132337,
            0.024874423103730836
          ],
          [
            0.5762916512459886,
            0.032499999999999994
          ],
          [
            0.5715679671189303,
            0.03956949288556685
          ],
          [
            0.5659619407771256,
            0.045961940777125586
          ],
          [
            0.5595694928855669,
            0.05156796711893029
          ],
          [
            0.5525,
            0.05629165124598851
          ],
          [
            0.5448744231037309,
            0.06005216961323364
          ],
          [
            0.5368232379316639,
            0.06278517870878944
          ],
          [
            0.5284842024943034,
            0.06444391598929768
          ],
          [
            0.52,
            0.065
          ],
          [
            0.5115157975056966,
            0.06444391598929768
          ],
          [
            0.5031767620683362,
            0.06278517870878944
          ],
          [
            0.4951255768962692,
            0.06005216961323365
          ],
          [
            0.48750000000000004,
            0.05629165124598852
          ],
          [
            0.4804305071144332,
            0.05156796711893029
          ],
          [
            0.47403805922287445,
            0.04596194077712559
          ],
          [
            0.4684320328810697,
            0.03956949288556686
          ],
          [
            0.4637083487540115,
            0.032499999999999994
          ],
          [
            0.4599478303867664,
            0.024874423103730843
          ],
          [
            0.4572148212912106,
            0.016823237931663865
          ],
          [
            0.45555608401070236,
            0.00848420249430338
          ],
          [
            0.455,
            7.960204194457797e-18
          ],
          [
            0.45555608401070236,
            -0.008484202494303365
          ],
          [
            0.4572148212912106,
            -0.01682323793166385
          ],
          [
            0.45994783038676634,
            -0.02487442310373083
          ],
          [
            0.4637083487540115,
            -0.03249999999999998
          ],
          [
            0.4684320328810697,
            -0.03956949288556685
          ],
          [
            0.4740380592228744,
            -0.045961940777125565
          ],
          [
            0.48043050711443314,
            -0.051567967118930275
          ],
          [
            0.4875,
            -0.0562916512459885
          ],
          [
            0.4951255768962692,
            -0.06005216961323365
          ],
          [
            0.5031767620683362,
            -0.06278517870878944
          ],
          [
            0.5115157975056966,
            -0.06444391598929768
          ],
          [
            0.52,
            -0.065
          ],
          [
            0.5284842024943034,
            -0.06444391598929769
          ],
          [
            0.5368232379316639,
            -0.06278517870878945
          ],
          [
            0.5448744231037308,
            -0.060052169613233654
          ],
          [
            0.5525,
            -0.05629165124598851
          ],
          [
            0.5595694928855668,
            -0.05156796711893032
          ],
          [
            0.5659619407771256,
            -0.0459619407771256
          ],
          [
            0.5715679671189303,
            -0.03956949288556686
          ],
          [
            0.5762916512459885,
            -0.03250000000000003
          ],
          [
            0.5800521696132337,
            -0.024874423103730822
          ],
          [
            0.5827851787087894,
            -0.016823237931663904
          ],
          [
            0.5844439159892977,
            -0.00848420249430336
          ],
          [
            0.585,
            -1.5920408388915593e-17
          ]
        ],
        "w": 0.05,
        "role": "accent"
      }
    ],
    "resource": "Seelenladung",
    "instrument": "Seelenreaktor",
    "metal": "#c09754",
    "skills": [
      {
        "name": "Seelenfunke",
        "short": "Funke",
        "icon": "✦",
        "cost": 0,
        "cd": 0.5,
        "desc": "+18 Seelenladung · Seelenprojektil",
        "key": "T"
      },
      {
        "name": "Kampfautomat",
        "short": "Automat",
        "icon": "⚙",
        "cost": 22,
        "cd": 2.4,
        "desc": "Baut einen autonomen Kampfautomaten (max. 3)",
        "key": "1"
      },
      {
        "name": "Modulkopplung",
        "short": "Kopplung",
        "icon": "⛓",
        "cost": 15,
        "cd": 3.5,
        "desc": "Verstärkt vorhandene Automaten und ihren nächsten Angriff",
        "key": "2"
      },
      {
        "name": "Seelenopfer",
        "short": "Opfer",
        "icon": "✹",
        "cost": 15,
        "cd": 4.5,
        "desc": "Opfert den ältesten Automaten; starke Detonation",
        "key": "3"
      },
      {
        "name": "Reparaturfeld",
        "short": "Reparatur",
        "icon": "✚",
        "cost": 24,
        "cd": 8,
        "desc": "Heilt dich und verlängert die Laufzeit der Automaten",
        "key": "4"
      },
      {
        "name": "Maschinenseele",
        "short": "Erwachen",
        "icon": "☀",
        "cost": 80,
        "cd": 18,
        "desc": "Erweckt eine verstärkte Automatenflotte und entlädt Seelenenergie",
        "key": "Q"
      }
    ]
  },
  {
    "name": "Seuchenalchemist",
    "color": "#8ee69d",
    "dark": "#244a35",
    "crest": "Atem der Seuche",
    "paths": [
      {
        "pts": [
          [
            -0.14,
            0.2
          ],
          [
            -0.14,
            -0.06
          ],
          [
            -0.48,
            -0.5
          ],
          [
            -0.43,
            -0.72
          ],
          [
            -0.3,
            -0.82
          ],
          [
            0.3,
            -0.82
          ],
          [
            0.43,
            -0.72
          ],
          [
            0.48,
            -0.5
          ],
          [
            0.14,
            -0.06
          ],
          [
            0.14,
            0.2
          ]
        ],
        "w": 0.075,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.25,
            0.2
          ],
          [
            0.25,
            0.2
          ]
        ],
        "w": 0.085,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.32,
            -0.51
          ],
          [
            -0.15,
            -0.42
          ],
          [
            0,
            -0.51
          ],
          [
            0.16,
            -0.59
          ],
          [
            0.32,
            -0.51
          ]
        ],
        "w": 0.075,
        "role": "accent"
      },
      {
        "pts": [
          [
            -0.12,
            0.35
          ],
          [
            -0.34,
            0.45
          ],
          [
            -0.36,
            0.58
          ],
          [
            -0.24,
            0.68
          ],
          [
            -0.28,
            0.79
          ]
        ],
        "w": 0.07,
        "role": "accent"
      },
      {
        "pts": [
          [
            0,
            0.35
          ],
          [
            0.16,
            0.46
          ],
          [
            0.14,
            0.59
          ],
          [
            0.02,
            0.66
          ],
          [
            0.03,
            0.87
          ]
        ],
        "w": 0.08,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.21,
            0.32
          ],
          [
            0.39,
            0.42
          ],
          [
            0.43,
            0.57
          ],
          [
            0.35,
            0.7
          ]
        ],
        "w": 0.06,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.1,
            -0.27
          ],
          [
            0.09948669168242863,
            -0.26216842846679694
          ],
          [
            0.09795554957734409,
            -0.2544708572938488
          ],
          [
            0.0954327719506772,
            -0.24703899405809462
          ],
          [
            0.09196152422706633,
            -0.24000000000000002
          ],
          [
            0.0876012004174741,
            -0.2334743142594768
          ],
          [
            0.08242640687119285,
            -0.22757359312880718
          ],
          [
            0.07652568574052324,
            -0.2223987995825259
          ],
          [
            0.07,
            -0.2180384757729337
          ],
          [
            0.06296100594190539,
            -0.21456722804932282
          ],
          [
            0.055529142706151245,
            -0.2120444504226559
          ],
          [
            0.0478315715332031,
            -0.2105133083175714
          ],
          [
            0.04000000000000001,
            -0.21000000000000002
          ],
          [
            0.032168428466796906,
            -0.2105133083175714
          ],
          [
            0.024470857293848763,
            -0.2120444504226559
          ],
          [
            0.01703899405809463,
            -0.21456722804932282
          ],
          [
            0.010000000000000016,
            -0.2180384757729337
          ],
          [
            0.0034743142594767656,
            -0.2223987995825259
          ],
          [
            -0.002426406871192846,
            -0.22757359312880715
          ],
          [
            -0.007601200417474099,
            -0.23347431425947676
          ],
          [
            -0.011961524227066318,
            -0.24000000000000002
          ],
          [
            -0.015432771950677202,
            -0.24703899405809462
          ],
          [
            -0.01795554957734409,
            -0.2544708572938488
          ],
          [
            -0.01948669168242862,
            -0.2621684284667969
          ],
          [
            -0.019999999999999997,
            -0.27
          ],
          [
            -0.01948669168242862,
            -0.27783157153320315
          ],
          [
            -0.017955549577344097,
            -0.28552914270615126
          ],
          [
            -0.015432771950677208,
            -0.2929610059419054
          ],
          [
            -0.011961524227066325,
            -0.3
          ],
          [
            -0.007601200417474106,
            -0.30652568574052325
          ],
          [
            -0.002426406871192874,
            -0.31242640687119283
          ],
          [
            0.0034743142594767518,
            -0.3176012004174741
          ],
          [
            0.009999999999999974,
            -0.3219615242270663
          ],
          [
            0.01703899405809463,
            -0.3254327719506772
          ],
          [
            0.024470857293848763,
            -0.32795554957734413
          ],
          [
            0.032168428466796906,
            -0.3294866916824286
          ],
          [
            0.03999999999999999,
            -0.33
          ],
          [
            0.047831571533203075,
            -0.32948669168242867
          ],
          [
            0.05552914270615122,
            -0.32795554957734413
          ],
          [
            0.06296100594190535,
            -0.3254327719506772
          ],
          [
            0.07,
            -0.3219615242270663
          ],
          [
            0.0765256857405232,
            -0.31760120041747414
          ],
          [
            0.08242640687119285,
            -0.3124264068711929
          ],
          [
            0.0876012004174741,
            -0.30652568574052325
          ],
          [
            0.0919615242270663,
            -0.30000000000000004
          ],
          [
            0.0954327719506772,
            -0.2929610059419054
          ],
          [
            0.09795554957734409,
            -0.2855291427061513
          ],
          [
            0.09948669168242863,
            -0.2778315715332031
          ],
          [
            0.1,
            -0.27
          ]
        ],
        "w": 0.035,
        "role": "accent"
      }
    ],
    "resource": "Reagenzien",
    "instrument": "Reagenztank",
    "metal": "#a99f65",
    "skills": [
      {
        "name": "Reagenzsplitter",
        "short": "Reagenz",
        "icon": "✧",
        "cost": 0,
        "cd": 0.48,
        "desc": "+18 Reagenzien · ätzendes Projektil",
        "key": "T"
      },
      {
        "name": "Sporenfeld",
        "short": "Sporen",
        "icon": "☣",
        "cost": 20,
        "cd": 2.5,
        "desc": "Platziert ein schädigendes Sporenfeld (max. 3)",
        "key": "1"
      },
      {
        "name": "Katalyse",
        "short": "Katalyse",
        "icon": "✹",
        "cost": 15,
        "cd": 3.8,
        "desc": "Reagiert mit Sporenfeldern: Detonation und Verlangsamung",
        "key": "2"
      },
      {
        "name": "Mutation",
        "short": "Mutation",
        "icon": "↟",
        "cost": 24,
        "cd": 8,
        "desc": "6 Sek. Bewegungstempo und Resistenz",
        "key": "3"
      },
      {
        "name": "Transmutation",
        "short": "Heilung",
        "icon": "✚",
        "cost": 28,
        "cd": 9,
        "desc": "Stellt Vitalität wieder her und erzeugt ein Schutzfeld",
        "key": "4"
      },
      {
        "name": "Reaktionskaskade",
        "short": "Kaskade",
        "icon": "☄",
        "cost": 80,
        "cd": 18,
        "desc": "Drei sich überlagernde Reaktionsfelder",
        "key": "Q"
      }
    ]
  },
  {
    "name": "Resonator",
    "color": "#e74456",
    "dark": "#572330",
    "crest": "Doppelklinge der Resonanz",
    "paths": [
      {
        "pts": [
          [
            -0.11,
            0.08
          ],
          [
            -0.3,
            0.4
          ],
          [
            -0.66,
            0.78
          ],
          [
            -0.65,
            0.51
          ],
          [
            -0.38,
            0.16
          ],
          [
            -0.19,
            -0.03
          ],
          [
            -0.11,
            0.08
          ]
        ],
        "w": 0.07,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.1,
            -0.1
          ],
          [
            -0.3,
            0.05
          ]
        ],
        "w": 0.078,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.16,
            -0.04
          ],
          [
            -0.01,
            -0.24
          ],
          [
            0.15,
            -0.4
          ]
        ],
        "w": 0.09,
        "role": "trim"
      },
      {
        "pts": [
          [
            0.11,
            0.08
          ],
          [
            0.3,
            0.4
          ],
          [
            0.66,
            0.78
          ],
          [
            0.65,
            0.51
          ],
          [
            0.38,
            0.16
          ],
          [
            0.19,
            -0.03
          ],
          [
            0.11,
            0.08
          ]
        ],
        "w": 0.07,
        "role": "trim"
      },
      {
        "pts": [
          [
            0.1,
            -0.1
          ],
          [
            0.3,
            0.05
          ]
        ],
        "w": 0.078,
        "role": "trim"
      },
      {
        "pts": [
          [
            0.16,
            -0.04
          ],
          [
            0.01,
            -0.24
          ],
          [
            -0.15,
            -0.4
          ]
        ],
        "w": 0.09,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.715,
            -0.6
          ],
          [
            -0.67925,
            -0.5673176490601732
          ],
          [
            -0.6435,
            -0.5364413300364634
          ],
          [
            -0.60775,
            -0.5090772732337743
          ],
          [
            -0.572,
            -0.4867376207875073
          ],
          [
            -0.53625,
            -0.4706568654484198
          ],
          [
            -0.5005,
            -0.4617236323166807
          ],
          [
            -0.46475,
            -0.46043157327736206
          ],
          [
            -0.429,
            -0.4668520877186785
          ],
          [
            -0.39325,
            -0.48063037699042704
          ],
          [
            -0.3575,
            -0.5010050506338833
          ],
          [
            -0.32175,
            -0.5268502009397672
          ],
          [
            -0.286,
            -0.5567376207875073
          ],
          [
            -0.25025,
            -0.5890157265981016
          ],
          [
            -0.21450000000000002,
            -0.6219008251056323
          ],
          [
            -0.17874999999999996,
            -0.6535756805311126
          ],
          [
            -0.14300000000000002,
            -0.6822899353209462
          ],
          [
            -0.10724999999999996,
            -0.7064568351840043
          ],
          [
            -0.07150000000000001,
            -0.7247409133863715
          ],
          [
            -0.03575000000000006,
            -0.7361317888556748
          ],
          [
            0,
            -0.74
          ],
          [
            0.03574999999999995,
            -0.7361317888556748
          ],
          [
            0.07150000000000001,
            -0.7247409133863715
          ],
          [
            0.10725000000000007,
            -0.7064568351840044
          ],
          [
            0.14300000000000002,
            -0.6822899353209463
          ],
          [
            0.17875000000000008,
            -0.6535756805311126
          ],
          [
            0.21450000000000002,
            -0.6219008251056324
          ],
          [
            0.25025,
            -0.5890157265981016
          ],
          [
            0.2859999999999999,
            -0.5567376207875073
          ],
          [
            0.3217500000000001,
            -0.5268502009397672
          ],
          [
            0.35750000000000004,
            -0.5010050506338833
          ],
          [
            0.39325,
            -0.48063037699042704
          ],
          [
            0.42899999999999994,
            -0.4668520877186785
          ],
          [
            0.4647499999999999,
            -0.46043157327736206
          ],
          [
            0.5005000000000001,
            -0.4617236323166807
          ],
          [
            0.53625,
            -0.4706568654484198
          ],
          [
            0.572,
            -0.48673762078750726
          ],
          [
            0.6077499999999999,
            -0.5090772732337742
          ],
          [
            0.6434999999999998,
            -0.5364413300364634
          ],
          [
            0.67925,
            -0.5673176490601732
          ],
          [
            0.715,
            -0.6
          ]
        ],
        "w": 0.082,
        "role": "accent"
      },
      {
        "pts": [
          [
            -0.6,
            -0.85
          ],
          [
            -0.3,
            -0.85
          ]
        ],
        "w": 0.043,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.3,
            -0.85
          ],
          [
            0.6,
            -0.85
          ]
        ],
        "w": 0.043,
        "role": "accent"
      }
    ],
    "resource": "Resonanz",
    "instrument": "Frequenzkammer",
    "metal": "#c78d89",
    "skills": [
      {
        "name": "Grundschwingung",
        "short": "Schwingung",
        "icon": "≋",
        "cost": 0,
        "cd": 0.46,
        "desc": "+18 Resonanz · Frequenzprojektil",
        "key": "T"
      },
      {
        "name": "Tiefton",
        "short": "Tiefton",
        "icon": "◉",
        "cost": 15,
        "cd": 2,
        "desc": "Druckwelle, setzt tiefe Frequenz",
        "key": "1"
      },
      {
        "name": "Hochton",
        "short": "Hochton",
        "icon": "✺",
        "cost": 20,
        "cd": 3,
        "desc": "Hohe Frequenz · verstärkt nach Tiefton",
        "key": "2"
      },
      {
        "name": "Dissonanz",
        "short": "Dissonanz",
        "icon": "≈",
        "cost": 30,
        "cd": 5,
        "desc": "Unterbricht und destabilisiert nahe Gegner",
        "key": "3"
      },
      {
        "name": "Harmonieschild",
        "short": "Harmonie",
        "icon": "⬡",
        "cost": 25,
        "cd": 8,
        "desc": "5 Sek. Schutz, heilt leicht",
        "key": "4"
      },
      {
        "name": "Weltenakkord",
        "short": "Akkord",
        "icon": "◎",
        "cost": 80,
        "cd": 17,
        "desc": "Drei mächtige Schwingungsimpulse",
        "key": "Q"
      }
    ]
  },
  {
    "name": "Chronophage",
    "color": "#f4f7ff",
    "dark": "#343d47",
    "crest": "Chronostern",
    "paths": [
      {
        "pts": [
          [
            0.53,
            0
          ],
          [
            0.5254657765281195,
            0.06917888187662734
          ],
          [
            0.5119406879332062,
            0.137174093904336
          ],
          [
            0.489656152230982,
            0.2028222191534976
          ],
          [
            0.4589934640057525,
            0.26499999999999996
          ],
          [
            0.42047727035435467,
            0.32264355737462197
          ],
          [
            0.37476659402887025,
            0.3747665940288702
          ],
          [
            0.32264355737462197,
            0.42047727035435467
          ],
          [
            0.26500000000000007,
            0.45899346400575247
          ],
          [
            0.20282221915349763,
            0.489656152230982
          ],
          [
            0.137174093904336,
            0.5119406879332062
          ],
          [
            0.06917888187662741,
            0.5254657765281195
          ],
          [
            3.245314017740486e-17,
            0.53
          ],
          [
            -0.06917888187662735,
            0.5254657765281195
          ],
          [
            -0.13717409390433594,
            0.5119406879332062
          ],
          [
            -0.20282221915349744,
            0.4896561522309821
          ],
          [
            -0.2649999999999999,
            0.4589934640057525
          ],
          [
            -0.32264355737462197,
            0.42047727035435467
          ],
          [
            -0.3747665940288702,
            0.37476659402887025
          ],
          [
            -0.4204772703543546,
            0.3226435573746221
          ],
          [
            -0.4589934640057525,
            0.26499999999999996
          ],
          [
            -0.489656152230982,
            0.20282221915349766
          ],
          [
            -0.5119406879332061,
            0.13717409390433616
          ],
          [
            -0.5254657765281195,
            0.06917888187662756
          ],
          [
            -0.53,
            6.490628035480972e-17
          ],
          [
            -0.5254657765281195,
            -0.06917888187662743
          ],
          [
            -0.5119406879332062,
            -0.13717409390433602
          ],
          [
            -0.4896561522309821,
            -0.20282221915349755
          ],
          [
            -0.4589934640057526,
            -0.26499999999999985
          ],
          [
            -0.42047727035435467,
            -0.32264355737462197
          ],
          [
            -0.3747665940288704,
            -0.37476659402886997
          ],
          [
            -0.3226435573746221,
            -0.42047727035435456
          ],
          [
            -0.26500000000000024,
            -0.45899346400575236
          ],
          [
            -0.20282221915349744,
            -0.4896561522309821
          ],
          [
            -0.13717409390433594,
            -0.5119406879332062
          ],
          [
            -0.06917888187662737,
            -0.5254657765281195
          ],
          [
            -9.735942053221457e-17,
            -0.53
          ],
          [
            0.06917888187662717,
            -0.5254657765281195
          ],
          [
            0.13717409390433577,
            -0.5119406879332062
          ],
          [
            0.20282221915349727,
            -0.48965615223098213
          ],
          [
            0.26500000000000007,
            -0.45899346400575247
          ],
          [
            0.3226435573746215,
            -0.42047727035435495
          ],
          [
            0.37476659402887014,
            -0.3747665940288703
          ],
          [
            0.42047727035435456,
            -0.3226435573746221
          ],
          [
            0.45899346400575236,
            -0.26500000000000024
          ],
          [
            0.4896561522309821,
            -0.2028222191534975
          ],
          [
            0.5119406879332061,
            -0.13717409390433644
          ],
          [
            0.5254657765281195,
            -0.0691788818766274
          ],
          [
            0.53,
            -1.2981256070961945e-16
          ]
        ],
        "w": 0.075,
        "role": "trim"
      },
      {
        "pts": [
          [
            0.83,
            0
          ],
          [
            0.8228992349402626,
            0.10833673954264281
          ],
          [
            0.8017184358199266,
            0.2148198074350922
          ],
          [
            0.766820011984368,
            0.3176272488630245
          ],
          [
            0.7188010851410841,
            0.4149999999999999
          ],
          [
            0.6584832724417251,
            0.5052719860772381
          ],
          [
            0.5868986283848344,
            0.5868986283848344
          ],
          [
            0.5052719860772381,
            0.6584832724417251
          ],
          [
            0.4150000000000001,
            0.718801085141084
          ],
          [
            0.31762724886302457,
            0.766820011984368
          ],
          [
            0.2148198074350922,
            0.8017184358199266
          ],
          [
            0.10833673954264292,
            0.8228992349402626
          ],
          [
            5.0822842164615156e-17,
            0.83
          ],
          [
            -0.10833673954264282,
            0.8228992349402626
          ],
          [
            -0.2148198074350921,
            0.8017184358199266
          ],
          [
            -0.3176272488630243,
            0.766820011984368
          ],
          [
            -0.4149999999999998,
            0.7188010851410841
          ],
          [
            -0.5052719860772381,
            0.6584832724417251
          ],
          [
            -0.5868986283848344,
            0.5868986283848344
          ],
          [
            -0.6584832724417251,
            0.5052719860772383
          ],
          [
            -0.7188010851410841,
            0.4149999999999999
          ],
          [
            -0.766820011984368,
            0.31762724886302457
          ],
          [
            -0.8017184358199265,
            0.21481980743509244
          ],
          [
            -0.8228992349402626,
            0.10833673954264314
          ],
          [
            -0.83,
            1.0164568432923031e-16
          ],
          [
            -0.8228992349402626,
            -0.10833673954264296
          ],
          [
            -0.8017184358199266,
            -0.21481980743509224
          ],
          [
            -0.766820011984368,
            -0.3176272488630244
          ],
          [
            -0.7188010851410842,
            -0.41499999999999976
          ],
          [
            -0.6584832724417251,
            -0.5052719860772381
          ],
          [
            -0.5868986283848348,
            -0.5868986283848341
          ],
          [
            -0.5052719860772383,
            -0.658483272441725
          ],
          [
            -0.41500000000000037,
            -0.7188010851410838
          ],
          [
            -0.3176272488630243,
            -0.766820011984368
          ],
          [
            -0.2148198074350921,
            -0.8017184358199266
          ],
          [
            -0.10833673954264285,
            -0.8228992349402626
          ],
          [
            -1.5246852649384544e-16,
            -0.83
          ],
          [
            0.10833673954264254,
            -0.8228992349402626
          ],
          [
            0.21481980743509183,
            -0.8017184358199267
          ],
          [
            0.317627248863024,
            -0.7668200119843681
          ],
          [
            0.4150000000000001,
            -0.718801085141084
          ],
          [
            0.5052719860772374,
            -0.6584832724417257
          ],
          [
            0.5868986283848343,
            -0.5868986283848345
          ],
          [
            0.658483272441725,
            -0.5052719860772383
          ],
          [
            0.7188010851410838,
            -0.41500000000000037
          ],
          [
            0.766820011984368,
            -0.3176272488630243
          ],
          [
            0.8017184358199265,
            -0.2148198074350929
          ],
          [
            0.8228992349402626,
            -0.10833673954264289
          ],
          [
            0.83,
            -2.0329136865846063e-16
          ]
        ],
        "w": 0.055,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.44,
            0
          ],
          [
            0.36,
            0
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            0.381051177665153,
            0.21999999999999997
          ],
          [
            0.3117691453623979,
            0.17999999999999997
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            0.22000000000000006,
            0.381051177665153
          ],
          [
            0.18000000000000002,
            0.31176914536239786
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            2.694222958124177e-17,
            0.44
          ],
          [
            2.2043642384652358e-17,
            0.36
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.2199999999999999,
            0.381051177665153
          ],
          [
            -0.1799999999999999,
            0.3117691453623979
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.381051177665153,
            0.21999999999999997
          ],
          [
            -0.3117691453623979,
            0.17999999999999997
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.44,
            5.388445916248354e-17
          ],
          [
            -0.36,
            4.4087284769304716e-17
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.38105117766515306,
            -0.2199999999999999
          ],
          [
            -0.31176914536239797,
            -0.17999999999999988
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            -0.2200000000000002,
            -0.3810511776651529
          ],
          [
            -0.18000000000000016,
            -0.3117691453623978
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            -8.08266887437253e-17,
            -0.44
          ],
          [
            -6.613092715395706e-17,
            -0.36
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            0.22000000000000006,
            -0.381051177665153
          ],
          [
            0.18000000000000002,
            -0.31176914536239786
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            0.3810511776651529,
            -0.2200000000000002
          ],
          [
            0.3117691453623978,
            -0.18000000000000016
          ]
        ],
        "w": 0.03,
        "role": "trim"
      },
      {
        "pts": [
          [
            0,
            0.34
          ],
          [
            0,
            0
          ],
          [
            0.26,
            -0.14
          ]
        ],
        "w": 0.075,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.058,
            0
          ],
          [
            0.05750380195968101,
            0.007570519148762992
          ],
          [
            0.05602369792476596,
            0.015011504615946204
          ],
          [
            0.053585012885654634,
            0.022195639077175207
          ],
          [
            0.05022947341949745,
            0.028999999999999998
          ],
          [
            0.04601449373689164,
            0.0353081628825058
          ],
          [
            0.041012193308819764,
            0.04101219330881976
          ],
          [
            0.0353081628825058,
            0.04601449373689164
          ],
          [
            0.02900000000000001,
            0.05022947341949744
          ],
          [
            0.02219563907717521,
            0.053585012885654634
          ],
          [
            0.015011504615946204,
            0.05602369792476596
          ],
          [
            0.007570519148763,
            0.05750380195968101
          ],
          [
            3.551475717527324e-18,
            0.058
          ],
          [
            -0.007570519148762994,
            0.05750380195968101
          ],
          [
            -0.015011504615946197,
            0.05602369792476596
          ],
          [
            -0.022195639077175193,
            0.05358501288565464
          ],
          [
            -0.028999999999999988,
            0.05022947341949745
          ],
          [
            -0.0353081628825058,
            0.04601449373689164
          ],
          [
            -0.04101219330881976,
            0.041012193308819764
          ],
          [
            -0.046014493736891635,
            0.035308162882505816
          ],
          [
            -0.05022947341949745,
            0.028999999999999998
          ],
          [
            -0.053585012885654634,
            0.022195639077175214
          ],
          [
            -0.056023697924765956,
            0.01501150461594622
          ],
          [
            -0.05750380195968101,
            0.007570519148763016
          ],
          [
            -0.058,
            7.102951435054648e-18
          ],
          [
            -0.05750380195968101,
            -0.007570519148763003
          ],
          [
            -0.05602369792476596,
            -0.015011504615946207
          ],
          [
            -0.05358501288565464,
            -0.022195639077175203
          ],
          [
            -0.050229473419497454,
            -0.028999999999999984
          ],
          [
            -0.04601449373689164,
            -0.0353081628825058
          ],
          [
            -0.04101219330881978,
            -0.041012193308819736
          ],
          [
            -0.035308162882505816,
            -0.04601449373689163
          ],
          [
            -0.029000000000000026,
            -0.05022947341949743
          ],
          [
            -0.022195639077175193,
            -0.05358501288565464
          ],
          [
            -0.015011504615946197,
            -0.05602369792476596
          ],
          [
            -0.0075705191487629945,
            -0.05750380195968101
          ],
          [
            -1.0654427152581972e-17,
            -0.058
          ],
          [
            0.007570519148762974,
            -0.05750380195968101
          ],
          [
            0.015011504615946178,
            -0.05602369792476597
          ],
          [
            0.022195639077175172,
            -0.05358501288565465
          ],
          [
            0.02900000000000001,
            -0.05022947341949744
          ],
          [
            0.03530816288250575,
            -0.046014493736891676
          ],
          [
            0.04101219330881975,
            -0.04101219330881977
          ],
          [
            0.04601449373689163,
            -0.035308162882505816
          ],
          [
            0.05022947341949743,
            -0.029000000000000026
          ],
          [
            0.05358501288565464,
            -0.022195639077175196
          ],
          [
            0.05602369792476595,
            -0.015011504615946253
          ],
          [
            0.05750380195968101,
            -0.007570519148762998
          ],
          [
            0.058,
            -1.4205902870109297e-17
          ]
        ],
        "w": 0.05,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.72,
            0.075
          ],
          [
            0.7051507575950825,
            0.0148492424049175
          ],
          [
            0.645,
            9.184850993605149e-18
          ],
          [
            0.7051507575950825,
            -0.014849242404917497
          ],
          [
            0.72,
            -0.075
          ],
          [
            0.7348492424049174,
            -0.014849242404917503
          ],
          [
            0.7949999999999999,
            -1.8369701987210297e-17
          ],
          [
            0.7348492424049174,
            0.014849242404917496
          ],
          [
            0.72,
            0.075
          ]
        ],
        "w": 0.033,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.5091168824543142,
            0.5841168824543141
          ],
          [
            0.4942676400493967,
            0.5239661248592317
          ],
          [
            0.4341168824543142,
            0.5091168824543142
          ],
          [
            0.49426764004939666,
            0.4942676400493967
          ],
          [
            0.5091168824543142,
            0.4341168824543142
          ],
          [
            0.5239661248592317,
            0.49426764004939666
          ],
          [
            0.5841168824543141,
            0.5091168824543142
          ],
          [
            0.5239661248592317,
            0.5239661248592317
          ],
          [
            0.5091168824543142,
            0.5841168824543141
          ]
        ],
        "w": 0.033,
        "role": "accent"
      },
      {
        "pts": [
          [
            4.8679710266107293e-17,
            0.7949999999999999
          ],
          [
            -0.014849242404917454,
            0.7348492424049174
          ],
          [
            -0.07499999999999996,
            0.72
          ],
          [
            -0.01484924240491746,
            0.7051507575950825
          ],
          [
            3.031000827889699e-17,
            0.645
          ],
          [
            0.014849242404917539,
            0.7051507575950825
          ],
          [
            0.07500000000000004,
            0.72
          ],
          [
            0.014849242404917546,
            0.7348492424049174
          ],
          [
            4.8679710266107293e-17,
            0.7949999999999999
          ]
        ],
        "w": 0.033,
        "role": "accent"
      },
      {
        "pts": [
          [
            -0.5091168824543142,
            0.5841168824543141
          ],
          [
            -0.5239661248592317,
            0.5239661248592317
          ],
          [
            -0.5841168824543141,
            0.5091168824543142
          ],
          [
            -0.5239661248592317,
            0.4942676400493967
          ],
          [
            -0.5091168824543142,
            0.4341168824543142
          ],
          [
            -0.4942676400493967,
            0.49426764004939666
          ],
          [
            -0.4341168824543142,
            0.5091168824543142
          ],
          [
            -0.49426764004939666,
            0.5239661248592317
          ],
          [
            -0.5091168824543142,
            0.5841168824543141
          ]
        ],
        "w": 0.033,
        "role": "accent"
      },
      {
        "pts": [
          [
            -0.72,
            0.07500000000000008
          ],
          [
            -0.7348492424049174,
            0.014849242404917588
          ],
          [
            -0.7949999999999999,
            9.735942053221459e-17
          ],
          [
            -0.7348492424049174,
            -0.014849242404917409
          ],
          [
            -0.72,
            -0.07499999999999991
          ],
          [
            -0.7051507575950825,
            -0.014849242404917414
          ],
          [
            -0.645,
            6.980486755139914e-17
          ],
          [
            -0.7051507575950825,
            0.014849242404917584
          ],
          [
            -0.72,
            0.07500000000000008
          ]
        ],
        "w": 0.033,
        "role": "accent"
      },
      {
        "pts": [
          [
            -0.5091168824543143,
            -0.4341168824543142
          ],
          [
            -0.5239661248592318,
            -0.4942676400493967
          ],
          [
            -0.5841168824543143,
            -0.5091168824543142
          ],
          [
            -0.5239661248592318,
            -0.5239661248592317
          ],
          [
            -0.5091168824543143,
            -0.5841168824543141
          ],
          [
            -0.49426764004939683,
            -0.5239661248592317
          ],
          [
            -0.4341168824543143,
            -0.5091168824543142
          ],
          [
            -0.4942676400493968,
            -0.4942676400493967
          ],
          [
            -0.5091168824543143,
            -0.4341168824543142
          ]
        ],
        "w": 0.033,
        "role": "accent"
      },
      {
        "pts": [
          [
            -1.2766942881111154e-16,
            -0.645
          ],
          [
            -0.01484924240491763,
            -0.7051507575950825
          ],
          [
            -0.07500000000000014,
            -0.72
          ],
          [
            -0.014849242404917634,
            -0.7348492424049174
          ],
          [
            -1.4603913079832185e-16,
            -0.7949999999999999
          ],
          [
            0.014849242404917364,
            -0.7348492424049174
          ],
          [
            0.07499999999999986,
            -0.72
          ],
          [
            0.01484924240491737,
            -0.7051507575950825
          ],
          [
            -1.2766942881111154e-16,
            -0.645
          ]
        ],
        "w": 0.033,
        "role": "accent"
      },
      {
        "pts": [
          [
            0.5091168824543141,
            -0.4341168824543143
          ],
          [
            0.4942676400493966,
            -0.49426764004939683
          ],
          [
            0.43411688245431407,
            -0.5091168824543143
          ],
          [
            0.49426764004939655,
            -0.5239661248592318
          ],
          [
            0.5091168824543141,
            -0.5841168824543143
          ],
          [
            0.5239661248592316,
            -0.5239661248592318
          ],
          [
            0.584116882454314,
            -0.5091168824543143
          ],
          [
            0.5239661248592316,
            -0.49426764004939683
          ],
          [
            0.5091168824543141,
            -0.4341168824543143
          ]
        ],
        "w": 0.033,
        "role": "accent"
      }
    ],
    "resource": "Zeitfragmente",
    "instrument": "Chronometer",
    "metal": "#c4d0d1",
    "skills": [
      {
        "name": "Zeitnadel",
        "short": "Zeitnadel",
        "icon": "✦",
        "cost": 0,
        "cd": 0.5,
        "desc": "+18 Zeitfragmente · speichert Angriff",
        "key": "T"
      },
      {
        "name": "Zeitabdruck",
        "short": "Abdruck",
        "icon": "◷",
        "cost": 14,
        "cd": 2,
        "desc": "Speichert Standort und Vitalität für 16 Sek.",
        "key": "1"
      },
      {
        "name": "Echo",
        "short": "Echo",
        "icon": "↺",
        "cost": 20,
        "cd": 3,
        "desc": "Wiederholt die letzte Zeitnadel nach 0.85 Sek.",
        "key": "2"
      },
      {
        "name": "Stasisfeld",
        "short": "Stasis",
        "icon": "⬡",
        "cost": 28,
        "cd": 5,
        "desc": "Verlangsamt Gegner und verursacht Schaden",
        "key": "3"
      },
      {
        "name": "Rückkopplung",
        "short": "Rücklauf",
        "icon": "↶",
        "cost": 24,
        "cd": 8,
        "desc": "Kehrt zum gespeicherten Abdruck zurück und stellt Vitalität wieder her",
        "key": "4"
      },
      {
        "name": "Epochenbruch",
        "short": "Epoche",
        "icon": "✧",
        "cost": 80,
        "cd": 18,
        "desc": "Friert Gegner kurz ein und zerreisst Zeit in drei Pulsen",
        "key": "Q"
      }
    ]
  }
];window.JOBART.forEach((job,i)=>job.index=i);
