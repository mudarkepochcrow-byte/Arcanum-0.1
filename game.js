"use strict";
const A=ARC,C=A.catalog,L=A.layout,J=A.quests.jobs,Z=L.zones,SK=A.skills;
const site=id=>L.placements.find(q=>q.id===id&&q.kind==='building'),loc=(id,dx=0,dz=0)=>[site(id).x+dx,site(id).z+dz],P=L.points,compact=(x,z)=>[x*.62,z*.62];
const jobs=J.map(j=>j.name),pad=n=>String(n).padStart(2,'0'),keys=new Set(),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),now=()=>performance.now()/1000;
let started=false,creation=true,paused=false,dialogOpen=false,winOpen=false,zone=-1,dungeon=null,previewMode=false,sceneTime=0,clock=8*60,camYaw=.5,camElev=.5,camDist=8.5,createYaw=.35,createDist=3.45,camDrag=null,logMode='all',last=performance.now(),target=null,nearest=null,animName='Idle',animTime=0,animHold=0,sit=false,slow=false,drawn=false,moving=false,stepTimer=0,cast=null,lift=null,liftTime=0,ritual=null,wave=null,pet=null,mount=false,shield=0,imprint=null,nodes=[],fields=[],particles=[],hits=[],log=[],saveTimer=0,renderCount=0,zoom=1,dialogNext=null;
let introState=null,introRise=0,liftDock='bottom',liftArmed=true,liftWait=0,liftNotice=0,reins=null,stirrups=null;
let p={name:'Aren',x:L.spawn.position[0],z:L.spawn.position[1],y:L.spawn.bed_y,facing:0,job:null,chosen:null,level:1,xp:0,hp:120,maxHP:120,energy:0,coins:30,armor:null,weapon:null,appearance:{face:1,hair:2,skin:'#c2967c',hairColor:'#3d2c26',eye:'#5f8796',height:1,width:1,freckle:false,scar:false,beard:false},visited:[],done:[],chronicle:[],titles:[],title:'',inventory:[{id:'potion',name:'Kleiner Heiltrank',kind:'potion',count:3}],levels:{},flags:{},cooldowns:{},dy:0};
const cat=id=>C[id]||{name:id,dimensions_m:[1,1,1]},jobColor=()=>p.job===null?'#bccad0':J[p.job].color,jobId=()=>pad(p.job+1),levelId=n=>'L'+pad(n),jobGear=(type,n)=>type+jobId()+'_'+levelId(n);
function fmt(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function alertMsg(s){$('message').textContent=s;$('message').classList.remove('hidden');clearTimeout(alertMsg.t);alertMsg.t=setTimeout(()=>$('message').classList.add('hidden'),3600)}
function report(s,type='all'){log.push({s,type});if(log.length>100)log.shift();renderLog()}
function renderLog(){$('loglines').innerHTML=log.filter(a=>logMode==='all'||a.type===logMode).slice(-14).map(a=>'<div>'+fmt(a.s)+'</div>').join('');$('loglines').scrollTop=$('loglines').scrollHeight}
function note(s){p.chronicle.unshift({text:s,time:new Date().toLocaleString('de-CH')});report(s,'story');save()}
function unlockTitle(s){if(!p.titles.includes(s)){p.titles.push(s);note('Titel erhalten: '+s);alertMsg('Titel erhalten: '+s)}}
function save(){
 if(!started)return false;
 try{
  // Frame timestamps belong to this page. Only persist remaining durations.
  const t=now(),remaining={};
  for(const [key,end] of Object.entries(p.cooldowns))if(end>t)remaining[key]=end-t;
  const flags={...p.flags};
  delete flags.frozenUntil;
  const state={...p,flags,cooldowns:{},remaining,savedAt:Date.now(),dy:0,
   location:dungeon?{dungeon:dungeon.i,returnPoint:dungeon.return}:null,previewMode,pet,mount};
  if(introState&&completed('P00'))Object.assign(state,{x:L.spawn.rise[0],z:L.spawn.rise[1],y:L.spawn.rise_y});
  if(lift||ritual){
   const {x,y,z}=dockPositions.bottom;
   Object.assign(state,{x,y,z});
  }
  localStorage.setItem('ARCANUM_V27',JSON.stringify(state));
  return true;
 }catch(e){console.warn('Speichern nicht verfügbar',e);return false}
}
function restoreTimers(state){
 const elapsed=Math.max(0,(Date.now()-state.savedAt)/1000);
 p.cooldowns={};
 for(const [key,left] of Object.entries(state.remaining||{})){
  if(left>elapsed)p.cooldowns[key]=now()+left-elapsed;
 }
 delete p.remaining;
 delete p.savedAt;
 delete p.flags.frozenUntil;
}
function completed(id){return p.done.includes(id)}
function quest(id){return A.quests.quests.find(q=>q.id===id)}
function complete(id){if(completed(id))return;let q=quest(id);if(!q.requires.every(completed))return;p.done.push(id);note('Quest abgeschlossen: '+q.title);sound('interactions/quest_complete.ogg');if(q.reward?.xp){if(p.job===null)p.flags.pendingXP=(p.flags.pendingXP||0)+q.reward.xp;else addXP(q.reward.xp)};if(id==='S01')addItem({id:'potion',name:'Kleiner Heiltrank',kind:'potion',count:1});if(id==='M02'){addItem({id:'seal',name:'Wurzelgewölbe-Siegel',kind:'relic',count:1});unlockTitle('Bezwinger der Wurzeln')}updateUI()}
function addXP(x){if(p.job===null)return;let cap=previewMode?50:10;p.xp+=x;while(p.xp>=p.level*100&&p.level<cap){p.xp-=p.level*100;p.level++;p.maxHP=120+p.level*16;p.hp=p.maxHP;note('Joblevel '+p.level+' erreicht · '+jobs[p.job]);alertMsg('Level '+p.level+' erreicht!');if(p.level===10)unlockTitle('Erster Weg')}if(p.level>=cap)p.xp=Math.min(p.xp,cap*100);p.levels[p.job]={level:p.level,xp:p.xp};updateUI()}
function addItem(it){let ex=p.inventory.find(a=>a.id===it.id);if(ex)ex.count=(ex.count||1)+(it.count||1);else p.inventory.push({...it,count:it.count||1})}
function setGear(armor,weapon){p.armor=armor;p.weapon=weapon;if(armor)loadAsset(armor,8).catch(console.error);if(weapon)loadAsset(weapon,8).catch(console.error);updateUI()}
function drinkPotion(){
 const it=p.inventory.find(i=>i.kind==='potion');
 if(!it)return alertMsg('Kein Heiltrank im Inventar.');
 if(p.hp>=p.maxHP)return alertMsg('Vitalität ist bereits voll.');
 p.hp=Math.min(p.maxHP,p.hp+70);
 if(--it.count<=0)p.inventory=p.inventory.filter(i=>i!==it);
 sound('interactions/cloth.ogg');
 alertMsg('Heiltrank verwendet');
 updateHUD();
 save();
}
function equip(it){if(!it)return;if(it.kind==='potion'){drinkPotion();openPanel('inventory');return}else if(it.kind==='armor'||it.kind==='weapon'){let lv=+(it.id.match(/L(\d+)/)||[])[1]||1;if(lv>p.level&&!previewMode)return alertMsg('Benötigt Level '+lv);if(/^AR|^WA/.test(it.id)&&+(it.id.slice(2,4))!==p.job+1)return alertMsg('Diese Ausrüstung gehört einem anderen Job.');setGear(it.kind==='armor'?it.id:p.armor,it.kind==='weapon'?it.id:p.weapon);note('Ausgerüstet: '+it.name)}save();openPanel('inventory')}
let travel=0,rideBlend=0,motionDistance=0;let rng=4323;function rand(){rng=(rng*1664525+1013904223)>>>0;return rng/4294967296}
function terrain(x,z){const t=A.terrain,[xmin,xmax,zmin,zmax]=t.bounds,s=t.terrain_grid_m,n=t.grid_nx,m=t.grid_nz,fx=clamp((x-xmin)/s,0,n-1.00001),fz=clamp((z-zmin)/s,0,m-1.00001),ix=Math.floor(fx),iz=Math.floor(fz),u=fx-ix,v=fz-iz,i=iz*n+ix,a=t.heights[i],b=t.heights[i+1],c=t.heights[i+n],d=t.heights[i+n+1];return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
function inCity(x,z){return Math.abs(x)<=L.city_radius&&Math.abs(z)<=L.city_radius&&Math.abs(x)+Math.abs(z)<=182}
function zoneAt(x,z){if(inCity(x,z))return -1;for(let j=1;j<5;j++){let q=Z[j];if(Math.hypot(x-q.center[0],z-q.center[1])<q.radius*1.22)return j}return 0}
let objects=[],npcs=[],enemies=[],solids=[],worldInteract=[],assetTest=null;const city=L.placements;
function addObj(id,x,z,opt={}){let meta=cat(id),s=opt.scale||1,o={id,x,z,y:opt.y??terrain(x,z),angle:(opt.rotation||0)*Math.PI/180,s,sx:opt.scale_x?s*opt.scale_x:s,kind:opt.kind||'prop',name:opt.name||meta.name,w:opt.width||meta.dimensions_m?.[0]*s||1,d:opt.depth||meta.dimensions_m?.[2]*s||1,h:opt.height||meta.dimensions_m?.[1]*s||1,...opt};o.angle=(opt.rotation||0)*Math.PI/180;o.s=s;o.sx=opt.scale_x?s*opt.scale_x:s;objects.push(o);return o}
function addNPC(id,x,z,opt={}){let n=addObj(id,x,z,{kind:'npc',...opt});npcs.push(n);worldInteract.push(n);return n}
function makeEnemy(id,x,z,opt={}){let m=cat(id),lv=opt.level||m.level||1,hp=opt.dummy?99999:Math.round((opt.boss?380:40)+lv*(opt.boss?52:15)),e={id,x,z,y:opt.y??terrain(x,z),homeX:x,homeZ:z,name:opt.name||m.name,level:lv,hp,max:hp,boss:!!opt.boss,dummy:!!opt.dummy,angle:rand()*TAU,s:opt.scale||1,h:m.dimensions_m?.[1]||1,dead:0,attack:now()+2+rand()*3,status:{},...opt};enemies.push(e);return e}
const GEO=A.geometry,actorScale={P01:.63,P02:.69,P03:.71},meshGrids=new Map(),solidCells=new Map();
objects=A.world_scene.objects.map(o=>({...o}));npcs=objects.filter(o=>o.kind==='npc');enemies=A.world_scene.enemies.map(e=>({...e,status:{},attack:now()+2+rand()*3}));
worldInteract=objects.filter(o=>o.kind==='npc'||['portal','legacyPortal','crystal'].includes(o.role));
function gridData(id){if(meshGrids.has(id))return meshGrids.get(id);let g=GEO[id]?.grid;if(!g)return null;let bytes=Uint8Array.from(atob(g[5]),c=>c.charCodeAt(0)),v={x:g[0],z:g[1],step:g[2],w:g[3],h:g[4],bytes};meshGrids.set(id,v);return v}
function localPoint(o,x,z){let ca=Math.cos(o.angle),sa=Math.sin(o.angle),dx=x-o.x,dz=z-o.z;return [(dx*ca-dz*sa)/(o.sx||1),(dx*sa+dz*ca)/(o.s||1)]}
function meshBlocked(o,x,z){let g=gridData(o.id);if(!g)return false;let [lx,lz]=localPoint(o,x,z),u=Math.floor((lx-g.x)/g.step),v=Math.floor((lz-g.z)/g.step);if(u<0||u>=g.w||v<0||v>=g.h)return false;let i=v*g.w+u;return !!(g.bytes[i>>3]&(1<<(i&7)))}
function boxWorld(o){let b=GEO[o.id]?.bounds||[-o.w/2,0,-o.d/2,o.w/2,o.h,o.d/2],a=o.angle,cs=Math.cos(a),sn=Math.sin(a),q=[];for(let x of [b[0],b[3]])for(let z of [b[2],b[5]])q.push([o.x+x*(o.sx||1)*cs+z*(o.s||1)*sn,o.z-x*(o.sx||1)*sn+z*(o.s||1)*cs]);return [Math.min(...q.map(v=>v[0])),Math.min(...q.map(v=>v[1])),Math.max(...q.map(v=>v[0])),Math.max(...q.map(v=>v[1]))]}
function putSolid(o){o.bounds2=boxWorld(o);solids.push(o);let b=o.bounds2;for(let x=Math.floor((b[0]-.6)/8);x<=Math.floor((b[2]+.6)/8);x++)for(let z=Math.floor((b[1]-.6)/8);z<=Math.floor((b[3]+.6)/8);z++){let k=x+','+z;if(!solidCells.has(k))solidCells.set(k,[]);solidCells.get(k).push(o)}}
function solidsAt(x,z){return solidCells.get(Math.floor(x/8)+','+Math.floor(z/8))||[]}
for(let o of objects){
 if(o.kind==='npc'||o.kind==='portal'||o.id==='W20'||o.kind==='animal'&&o.id!=='T01')continue;
 if(o.kind==='green'){if(o.h>3.1&&o.w>1.2){o.core=Math.min(.64,Math.max(.20,o.w*.095));putSolid(o)}continue}
 if(o.kind==='crystal'&&o.h<.55)continue;
 if(GEO[o.id]?.grid||o.id==='T01')putSolid(o)
}
function staticBlocked(x,z,y=-100,r=.0){for(let o of solidsAt(x,z)){let b=o.bounds2;if(x<b[0]-.4-r||x>b[2]+.4+r||z<b[1]-.4-r||z>b[3]+.4+r)continue;if(y>-99&&(y>o.y+o.h+.08||y+1.8<o.y))continue;if(o.core){if(Math.hypot(x-o.x,z-o.z)<o.core+.24+r)return true;continue}if(o.id==='T01'){let [lx,lz]=localPoint(o,x,z),b=GEO[o.id].bounds;if(lx>b[0]-.25&&lx<b[3]+.25&&lz>b[2]-.25&&lz<b[5]+.25)return true;continue}
 if(meshBlocked(o,x,z))return true;if(r>0&&[[r,0],[-r,0],[0,r],[0,-r]].some(([dx,dz])=>meshBlocked(o,x+dx,z+dz)))return true}return false}
function segmentDistance(x,z,a,b){let dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/Math.max(.0001,dx*dx+dz*dz),0,1);return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)}
function enemyBlocked(x,z,r=.08){return inCity(x,z)||Math.abs(x)<37&&z>103&&z<158||Math.hypot(x,z)<37||staticBlocked(x,z,terrain(x,z),r)||npcs.some(n=>!inCity(n.x,n.z)&&Math.hypot(x-n.x,z-n.z)<2.7)}

const dungeonMusic=['Wurzelgewoelbe','Sporenkatakomben','Schmelzherz','Gletscherspiegel','Kathedrale_des_Risses'];
let audioOn=true,musicVol=.48,sfxVol=.58,ambVol=.12,streams={music:null,ambience:null};
function sound(file,vol=1){if(!audioOn||!started)return;let a=new Audio('audio/'+file);a.volume=clamp(vol*sfxVol,0,1);a.play().catch(()=>{});return a}
function fadeAudio(kind,file,vol,seconds){
 const old=streams[kind];
 if(old?.file===file)return;
 // Keep at most the current and the outgoing track per channel.
 old?.outgoing?.pause();
 const a=new Audio('audio/'+file),start=now(),initial=old?.a.volume||0;
 const fresh={a,file,vol,outgoing:old?.a};
 streams[kind]=fresh;
 a.loop=true;
 a.volume=0;
 if(audioOn)a.play().catch(()=>{});
 function tick(){
  if(streams[kind]!==fresh)return;
  const f=clamp((now()-start)/seconds,0,1);
  a.volume=audioOn?fresh.vol*f:0;
  if(fresh.outgoing)fresh.outgoing.volume=initial*(1-f);
  if(f<1)requestAnimationFrame(tick);
  else{fresh.outgoing?.pause();fresh.outgoing=null}
 }
 tick();
}
function updateAudio(){if(dungeon&&streams.machine){streams.machine.a.pause();streams.machine=null}let music=dungeon?dungeon.legacy?'Wurzelgewoelbe':dungeonMusic[dungeon.i]:zone<0?'Asterion':Z[zone].music,amb=dungeon?'cavern':zone<0?insideTavern()?'tavern':'city':Z[zone].ambience;fadeAudio('music','music/'+music+'.ogg',musicVol,3.5);fadeAudio('ambience','ambience/'+amb+'.ogg',ambVol,3.5)}
function insideTavern(){return !dungeon&&Math.abs(p.x-site('NH01').x)<8.5&&Math.abs(p.z-site('NH01').z)<7.3}
function anim(name,d=0){if(animName!==name){animName=name;animTime=0}animHold=d}
function oneShot(name,d){animName=name;animTime=0;animHold=d}
function qrot(x=0,y=0,z=0){let sx=Math.sin(x/2),cx=Math.cos(x/2),sy=Math.sin(y/2),cy=Math.cos(y/2),sz=Math.sin(z/2),cz=Math.cos(z/2);return [sx*cy*cz+cx*sy*sz,cx*sy*cz-sx*cy*sz,cx*cy*sz+sx*sy*cz,cx*cy*cz-sx*sy*sz]}
function ridingPose(){let b=rideBlend*Math.sin(travel*TAU/2.6)*.027,spread=clamp(.849+(1-p.appearance.width)*.73,.70,1.01),kneeTwist=clamp(.125-(1-p.appearance.width)*.70,.02,.25);return {Pelvis:{translation:[0,.96+b,0]},Spine:{rotation:qrot(-.12+b,0,0)},Chest:{rotation:qrot(-.06)},Hip_L:{rotation:qrot(-.532,0,-spread)},Hip_R:{rotation:qrot(-.532,0,spread)},Knee_L:{rotation:qrot(.419,0,kneeTwist)},Knee_R:{rotation:qrot(.419,0,-kneeTwist)},Foot_L:{rotation:qrot(.08,0,.38)},Foot_R:{rotation:qrot(.08,0,-.38)},Shoulder_L:{rotation:qrot(-.76,0,.34)},Shoulder_R:{rotation:qrot(-.76,0,-.34)},Elbow_L:{rotation:qrot(-.42,0,.14)},Elbow_R:{rotation:qrot(-.42,0,-.14)}}}
function reinSegment(a,b){let d=b.map((v,i)=>v-a[i]),len=Math.hypot(...d);if(len<.001)return;let u=d.map(v=>v/len),r=Math.abs(u[1])>.9?[1,0,0]:[0,1,0],cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],xx=cross3(r,u),ll=Math.hypot(...xx),x=xx.map(v=>v/ll),z=cross3(x,u);drawAsset('RIDE_REIN',new Float32Array([x[0],x[1],x[2],0,d[0],d[1],d[2],0,z[0],z[1],z[2],0,a[0],a[1],a[2],1]),{priority:8})}

function playerVisual(x,y,z,a,creationMode=false,ride=false){let asset=loaded.get('PLAYER');if(!asset)return;const ap=p.appearance,gear=creationMode?null:loaded.get(p.armor),wp=creationMode?null:p.weapon;
 const helmet=p.helmet&&gear&&gear.items.some(i=>gear.g.nodes[i].name?.includes('Kopfschutz'));
 let an=asset.anims.get(creationMode?'Idle':animName)||asset.anims.get('Idle'),dur=asset.duration(an)||1,t=(an.extras?.loop?animTime%dur:Math.min(animTime,dur)),world=ride?asset.pose(null,0,null,ridingPose()):asset.pose(an,t),bones=asset.bonePose(world);let root=model(x,y,z,a,ap.width,ap.width,ap.height);if(started&&!creationMode&&introState){let f=introState==='bed'?0:clamp(introRise/1.65,0,1),smooth=f*f*(3-2*f),bed=L.spawn.position,foot=L.spawn.rise,py=L.spawn.bed_y+(L.spawn.rise_y-L.spawn.bed_y)*smooth,zz=bed[1]+.88*ap.height+(foot[1]-bed[1]-.88*ap.height)*smooth;root=mm(model(bed[0],py,zz,0),trs({rotation:qrot(-Math.PI/2*(1-smooth)),scale:[ap.width,ap.height,ap.width]}))}
 let ids=asset.g.extras.appearance_nodes.filter(i=>{let part=asset.g.nodes[i].extras.part;if(part.startsWith('Body_'))return !gear||part==='Body_Neck';return part==='Face_'+ap.face||part==='Eyes_'+ap.face||part==='Brows_'+ap.face||part==='Hair_'+ap.hair&&!helmet||part==='Freckles_'+ap.face&&ap.freckle||part==='Scar_'+ap.face&&ap.scar||part==='Beard_'+ap.face&&ap.beard});
 const tint=q=>q.name==='Skin'||q.name==='FaceSkin'?linear(ap.skin):q.name==='Hair'||q.name==='HairHi'?linear(ap.hairColor):q.name==='Iris'?linear(ap.eye):q.base;
 asset.draw(root,{ids,bones,matrix:()=>root,tint});if(ride){reins=['Hand_L','Hand_R'].map(name=>{let m=mm(root,world[asset.names.get(name)]);return [m[12],m[13]-.035,m[14]+.02]});stirrups=['Foot_L','Foot_R'].map(name=>{let m=mm(root,world[asset.names.get(name)]);return [m[12],m[13]-.12*p.appearance.height,m[14]+.05]})}if(gear)gear.draw(root,{bones,matrix:()=>root,hide:n=>!helmet&&n.name.includes('Kopfschutz'),glow:1+p.energy/80});
 if(wp){let weapon=loaded.get(wp);if(weapon)weapon.draw(root,{bones,matrix:(n,i)=>{let e=n.extras||{};if(n.skin!==undefined)return root;if(e.tank)return mm(root,weapon.world[i]);if(e.group==='weapon'){let socket=asset.names.get('Socket_'+(e.side||'R'));if(!drawn&&!cast&&!animName.endsWith('__Draw')&&!animName.endsWith('__Sheathe')){return mm(root,model(e.side==='L'?-.32:.32,.87,-.24,e.side==='L'?-1.2:1.2,.9))}return mm(root,world[socket]||I())}return mm(root,weapon.world[i])},hide:n=>n.name.includes('Magieklinge')&&!drawn&&!cast||n.extras?.tank&&gear&&p.armor.startsWith('AR04'),glow:1+p.energy/100});else drawAsset(wp,root,{priority:8})}
}
// Navigation: use the accepted tower's spectator walk mesh, with spatial indexing.
const nav=A.nav,navSize=2,navGrid=new Map(),surfaceGrid=new Map(),wallGrid=new Map();
function indexSurface(grid,t,three=false){let xs=t.map(v=>v[0]),ys=t.map(v=>v[1]),zs=t.map(v=>v[2]);for(let x=Math.floor(Math.min(...xs)/2);x<=Math.floor(Math.max(...xs)/2);x++)for(let z=Math.floor(Math.min(...zs)/2);z<=Math.floor(Math.max(...zs)/2);z++){let lo=three?Math.floor(Math.min(...ys)/2):0,hi=three?Math.floor(Math.max(...ys)/2):0;for(let y=lo;y<=hi;y++){let k=three?x+','+z+','+y:x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(t)}}}
for(let tri of nav.triangles)indexSurface(navGrid,tri.map(i=>nav.vertices[i]));
for(let tri of A.tower_collision.floors)indexSurface(surfaceGrid,tri);
for(let tri of A.tower_collision.walls)indexSurface(wallGrid,tri,true);
function heightsAt(grid,x,z){let ts=grid.get(Math.floor(x/2)+','+Math.floor(z/2))||[],res=[];for(let [a,b,c] of ts){let d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-9)continue;let u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;if(u<-.001||v<-.001||u+v>1.001)continue;res.push(u*a[1]+v*b[1]+(1-u-v)*c[1])}return res}
function towerFloor(x,z,y,step=.48){if(Math.hypot(x,z)>34)return null;let exact=heightsAt(surfaceGrid,x,z).filter(h=>h<=y+step&&h>=y-1.5);if(exact.length)return Math.max(...exact);let fallback=heightsAt(navGrid,x,z).filter(h=>h<=y+step&&h>=y-.65);return fallback.length?Math.max(...fallback):null}
function towerBase(x,z){let f=heightsAt(surfaceGrid,x,z).filter(h=>h<1.27);return f.length?Math.max(...f):null}
function towerWall(x,z,y){let r=.24;for(let sy of [y+.48,y+.92,y+1.42])for(let ix=Math.floor((x-r)/2);ix<=Math.floor((x+r)/2);ix++)for(let iz=Math.floor((z-r)/2);iz<=Math.floor((z+r)/2);iz++){let ts=wallGrid.get(ix+','+iz+','+Math.floor(sy/2))||[];for(let t of ts){let pp=[];for(let i=0;i<3;i++){let a=t[i],b=t[(i+1)%3];if((a[1]<=sy&&b[1]>sy)||(b[1]<=sy&&a[1]>sy)){let f=(sy-a[1])/(b[1]-a[1]);pp.push([a[0]+(b[0]-a[0])*f,a[2]+(b[2]-a[2])*f])}}if(pp.length===2&&segmentDistance(x,z,pp[0],pp[1])<r)return true}}return false}
const legacyRooms=[{id:'D03',z:0,w:24,d:24},{id:'D04',z:-20,w:12,d:16},{id:'D05',z:-41,w:30,d:26},{id:'D06',z:-65,w:12,d:22},{id:'D07',z:-100,w:40,d:48}];
function legacyFloor(x,z){return legacyRooms.some(r=>Math.abs(x)<r.w/2-.35&&Math.abs(z-r.z)<=r.d/2+.025)?0:null}
function dungeonFloor(x,z){let rooms=dungeon.meta.design.rooms;for(let r of rooms)if(Math.abs(x-r[1])<r[3]/2-.36&&Math.abs(z+r[2])<r[4]/2-.36)return r[5];for(let [ia,ib] of dungeon.meta.design.edges){let a=rooms[ia],b=rooms[ib],ax=a[1],az=-a[2],bx=b[1],bz=-b[2],dx=bx-ax,dz=bz-az,len=dx*dx+dz*dz,f=clamp(((x-ax)*dx+(z-az)*dz)/len,0,1),dd=Math.hypot(x-(ax+f*dx),z-(az+f*dz));if(dd<2.0)return a[5]+(b[5]-a[5])*f}return null}
function enterable(o){return ['building','camp'].includes(o.kind)&&!!GEO[o.id]?.floor}
function localBounds(o,x,z){let ca=Math.cos(o.angle),sa=Math.sin(o.angle),dx=x-o.x,dz=z-o.z,dim=cat(o.id).dimensions_m||[o.w,o.h,o.d];return [dx*ca-dz*sa,dx*sa+dz*ca,o.box?o.box[0]/2:dim[0]*(o.sx||1)/2,o.box?o.box[1]/2:dim[2]*(o.s||1)/2]}
function buildingFloor(x,z){let f=null;for(let o of solidsAt(x,z)){if(o.exterior){let [lx,lz]=localPoint(o,x,z);if(Math.abs(lx)<(cat(o.id).dimensions_m[0]*.20)&&lz>-1.95&&lz<4.05)f=Math.max(f??-Infinity,o.y+.12)}
let b=GEO[o.id]?.floor;if(!b)continue;let [lx,lz]=localPoint(o,x,z);if(lx>=b[0]&&lx<=b[2]&&lz>=b[1]&&lz<=b[3])f=Math.max(f??-Infinity,o.y+b[4]*(o.s||1))}return f}

function floorAt(x,z){if(dungeon)return dungeon.legacy?0:dungeonFloor(x,z)??p.y;let df=dockFloor(x,z,p.y);if(df!==null)return df;let ground=terrain(x,z),bf=buildingFloor(x,z);if(bf!==null)ground=Math.max(ground,bf);if(Math.hypot(x,z)<34.2){let yy=towerFloor(x,z,p.y,p.dy>0?.04:.48),base=towerBase(x,z);if(p.y<2.2&&base!==null)ground=Math.max(ground,base);if(yy!==null)return Math.max(ground,yy);if(base!==null&&p.y<3.0)return Math.max(ground,base)}return ground}
function collides(x,z,ox,oz){if(dungeon){if(dungeon.legacy){if(legacyFloor(x,z)===null)return true;if(!dungeon.gates[0].open&&Math.abs(z+76)<.42)return true;return false}if(dungeonFloor(x,z)===null)return true;for(let g of dungeon.gates){if(g.open)continue;let [gx,gy,gz]=g.position_gltf;if(Math.abs(x-gx)<2.8&&Math.abs(z-gz)<.7)return true}return false}
const [xmin,xmax,zmin,zmax]=A.terrain.bounds;if(x<xmin+2||x>xmax-2||z<zmin+2||z>zmax-2)return true;
if(dockFloor(x,z,p.y)!==null)return false;if(dockBarrier(x,z,p.y))return true;if(Math.hypot(x,z)<35||Math.hypot(ox,oz)<35){let f=towerFloor(x,z,p.y),base=towerBase(x,z);if(p.y>2.2&&Math.hypot(ox,oz)<35&&f===null)return true;if(p.y<2.1&&base!==null&&base>p.y+.48)return true;
let py=f===null?p.y:Math.max(p.y,f);if(towerWall(x,z,py)&&!towerWall(ox,oz,p.y))return true}
if(staticBlocked(x,z,p.y))return true;
return false}

const walkers=npcs.filter(n=>n.wander&&n.route);
function npcBlocked(x,z){return !inCity(x,z)||Math.hypot(x,z)<35||staticBlocked(x,z,terrain(x,z),.05)}

function updateCitizens(dt){for(let o of walkers){o.walking=false;if(!o.route||dist(o,p)>75||o.waitUntil>sceneTime||nearest===o)continue;let [a,b]=o.route,len=Math.hypot(b[0]-a[0],b[1]-a[1]),speed=1.22,f=o.routeT+o.routeDir*speed*dt/len;if(f<0||f>1){o.routeDir*=-1;o.waitUntil=sceneTime+1.8;continue}let x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;if(npcBlocked(x,z)||npcs.some(n=>n!==o&&dist(n,{x,z})<.7)){o.routeDir*=-1;o.waitUntil=sceneTime+.9;continue}o.angle=Math.atan2(x-o.x,z-o.z);o.walkDistance+=Math.hypot(x-o.x,z-o.z);o.x=x;o.z=z;o.y=terrain(x,z);o.routeT=f;o.walking=true}}
// These monster and boss meshes have no animation clips or local joint origins.
// Cache attachment points in mesh space and rotate around them, not the origin.
function creaturePose(asset,e){
 if(!e.walking)return asset.world;
 if(!asset.limbs){
  asset.limbs=[];
  for(const [name,i] of asset.names){
   const match=/__(Bein|Arm|Fluegel)_(L|R)(.*)$/.exec(name);
   if(!match)continue;
   const node=asset.g.nodes[i],wing=match[1]==='Fluegel';
   const bounds=asset.g.meshes[node.mesh].primitives.map(q=>asset.g.accessors[q.attributes.POSITION]);
   const lo=[0,1,2].map(k=>Math.min(...bounds.map(b=>b.min[k])));
   const hi=[0,1,2].map(k=>Math.max(...bounds.map(b=>b.max[k])));
   const left=match[2]==='L',alternate=match[1]==='Arm'||/^(H|1|3)$/.test(match[3]);
   const x=wing?(left?hi[0]:lo[0]):(hi[0]+lo[0])/2;
   const y=wing?(hi[1]+lo[1])/2:hi[1],z=(hi[2]+lo[2])/2;
   asset.limbs.push({i,wing,sign:left===alternate?1:-1,origin:model(x,y,z,0),back:model(-x,-y,-z,0)});
  }
 }
 const world=asset.world.slice(),phase=(e.walkDistance||0)*TAU/clamp(e.h*.85,.75,3.6);
 // Serpentine creatures move the neck and head together with the body.
 if(!asset.limbs.length){
  const sway=trs({rotation:qrot(0,.07*Math.sin(phase))});
  for(let i of asset.items)world[i]=mm(sway,asset.world[i]);
 }
 for(const limb of asset.limbs){
  const a=.22*Math.sin(phase)*limb.sign;
  const rotation=trs({rotation:limb.wing?qrot(0,0,a):qrot(a)});
  world[limb.i]=mm(asset.world[limb.i],mm(limb.origin,mm(rotation,limb.back)));
 }
 return world;
}
function npcPose(a,o){if(!a)return null;let ph=(o.walkDistance||0)*TAU/1.55,amp=o.walking?.35:0,bend=Math.sin(ph)*amp,over={};for(let [name,i] of a.names){if(/__Bein_L$/.test(name))over[name]={rotation:qrot(bend)};else if(/__Bein_R$/.test(name))over[name]={rotation:qrot(-bend)};else if(/__Arm_L$/.test(name))over[name]={rotation:qrot(-bend*.68)};else if(/__Arm_R$/.test(name))over[name]={rotation:qrot(bend*.68)};else if(/__Kopf$/.test(name))over[name]={rotation:qrot(.025*Math.sin(sceneTime*1.2+o.x),.055*Math.sin(sceneTime*.65+o.z))}}
 return Object.keys(over).length?a.pose(null,0,null,over):null}
function mountPose(a,walking,phase){let over={},gait=walking;for(let [name,i] of a.names){let swing=Math.sin(phase),sway=Math.sin(phase*2),yaw=Math.sin(sceneTime*1.25);if(/__Bein_(LH|RV)$/.test(name))over[name]={rotation:qrot(swing*.48*gait)};else if(/__Bein_(LV|RH)$/.test(name))over[name]={rotation:qrot(-swing*.48*gait)};else if(/__Hals$/.test(name))over[name]={rotation:qrot(.035*Math.sin(sceneTime*2)+sway*.06*gait)};else if(/__Kopf$/.test(name))over[name]={rotation:qrot(-sway*.035*gait,yaw*.035)};else if(/__Schwanz$/.test(name))over[name]={rotation:qrot(.08*sway*gait,yaw*.10)};}return a.pose(null,0,null,over)}
function currentEnemies(){return dungeon?dungeon.enemies:enemies}
function danger(x,z,y,r,dmg,delay=1.35,opt={}){fields.push({x,z,y,r,color:'#e05742',start:now(),end:now()+delay,kind:'danger',dmg,...opt})}
function bossMove(e){let phase=Math.min(3,Math.floor((1-e.hp/e.max)*4)),base=(16+e.level*1.45)*(1+phase*.15),dx=p.x-e.x,dz=p.z-e.z,dir=Math.atan2(dx,dz),b=e.bossCount=(e.bossCount||0)+1,i=dungeon?.legacy?-1:dungeon?.i??0,description='';
 const circle=(x,z,r,delay=1.4,m=1,opt={})=>danger(x,z,p.y,r,base*m,delay,opt),
 strip=(x,z,angle,length,width,delay=1.5,m=1)=>danger(x,z,p.y,length,base*m,delay,{shape:'strip',angle,width,length});
 if(i===-1){description=b%2?'einen Eidstoß':'eine Obsidianentladung';b%2?strip(e.x,e.z,dir,13,2.7):circle(p.x,p.z,6)}
 else if(i===0){if(b%2){description='Geweihladung';strip(e.x,e.z,dir,15,2.6,1.15)}else{description='Wurzelschlag';circle(p.x,p.z,4.7,1.5);if(phase>=2)for(let k=0;k<3;k++){let a=k*TAU/3;circle(p.x+Math.cos(a)*5,p.z+Math.sin(a)*5,2.5,1.8,.6)}}}
 else if(i===1){let mode=b%3;if(mode===0){description='Giftwolke';circle(p.x,p.z,5,1.5,.8,{poison:true})}else if(mode===1){description='Sichelstoß';strip(e.x,e.z,dir,17,2.2,1.2)}else{description='Sporenwelle';circle(e.x,e.z,7+phase,1.65)}}
 else if(i===2){if(b%3===0){description='Flugphase – Schattenwarnung';e.airUntil=now()+2.25;circle(p.x,p.z,5.5,2.1,1.25)}else{description='Lavasektor';strip(e.x+Math.sin(dir)*1.4,e.z+Math.cos(dir)*1.4,dir+Math.PI/2,18,3.1,1.5);if(phase>=2)strip(e.x,e.z,dir,20,2.4,2.0,.75)}}
 else if(i===3){description=b%2?'Frostwelle':'Sturzender Eisanker';if(b%2){strip(e.x,e.z,dir,19,2.5,1.5);if(phase>=2)strip(e.x,e.z,dir+Math.PI/2,16,2.5,1.8,.75)}else{circle(p.x,p.z,4.8,1.5,1,{frost:true});circle(p.x+4,p.z-3,3,1.9,.6,{frost:true})}}
 else{description=['Risslinie','Wandernde Risse','Ankerentladung','Herz des Risses'][phase];if(phase===0)strip(e.x,e.z,dir,22,2.7,1.25);if(phase===1){for(let k=0;k<3;k++)strip(p.x+3*k-3,p.z,dir+Math.PI/2,11,1.8,1.15+k*.35,.65)}if(phase===2){for(let k=0;k<3;k++){let a=k*TAU/3+dir;circle(e.x+Math.sin(a)*6,e.z+Math.cos(a)*6,4.0,1.4+k*.25,.8)}}if(phase===3){circle(e.x,e.z,10,2,1.1);strip(e.x,e.z,dir,22,2,2.4,.7)}}
 e.attack=now()+Math.max(2.7,4.8-phase*.45);report(e.name+' · '+description+' – ausweichen!','combat')
}
function dangerHit(f){if(!dungeonPathClear(f,p))return false;if(f.shape!=='strip')return dist(f,p)<f.r;let dx=p.x-f.x,dz=p.z-f.z,front=dx*Math.sin(f.angle)+dz*Math.cos(f.angle),side=dx*Math.cos(f.angle)-dz*Math.sin(f.angle);return front>=-1&&front<=f.length&&Math.abs(side)<f.width}
function positionEnemy(e,dt){e.walking=false;const ex=e.x,ez=e.z;if(e.dummy)return;if(e.dead){if(!dungeon&&now()>e.dead+22){e.hp=e.max;e.dead=0;e.status={};e.x=e.homeX;e.z=e.homeZ;e.y=terrain(e.x,e.z)}return}let d=dist(e,p);if(p.job!==null&&Math.abs(p.y-e.y)<4&&d<(e.aggro?24:14)&&dungeonPathClear(p,e)){e.aggro=true;let vx=p.x-e.x,vz=p.z-e.z;e.angle=Math.atan2(vx,vz);if(d>(e.boss?4.5:1.75)&&!(e.status.stasis>now())){let s=(e.boss?2.25:2.0)*dt,xx=e.x+vx/d*s,zz=e.z+vz/d*s;if(dungeon?!collides(xx,zz,e.x,e.z):!enemyBlocked(xx,zz)){e.x=xx;e.z=zz}}if(d<(e.boss?10:2.6)&&now()>e.attack){if(e.boss){bossMove(e)}else{hurt(5+e.level*1.2);e.attack=now()+2.1+rand()}}}else{e.aggro=false;if(!dungeon&&dist(e,{x:e.homeX,z:e.homeZ})>1){let dx=e.homeX-e.x,dz=e.homeZ-e.z,d=Math.hypot(dx,dz);e.angle=Math.atan2(dx,dz);let xx=e.x+dx/d*dt,zz=e.z+dz/d*dt;if(!enemyBlocked(xx,zz)){e.x=xx;e.z=zz}}}
 e.walking=Math.hypot(e.x-ex,e.z-ez)>.001;e.walkDistance=(e.walkDistance||0)+Math.hypot(e.x-ex,e.z-ez);e.y=dungeon?(dungeon.legacy?0:dungeonFloor(e.x,e.z)??e.y):terrain(e.x,e.z);for(let k in e.status)if(e.status[k]<now())delete e.status[k]}
function hurt(d){if(shield>now())d*=.35;p.hp=Math.max(0,p.hp-d);hits.push({x:p.x,y:p.y+2,z:p.z,text:'−'+Math.round(d),color:'#ff7362',t:now()});if(p.hp<=0){clearCombat();if(dungeon){let r=dungeon.meta?.design?.rooms[0];p.x=r?r[1]:0;p.z=r?-r[2]:8;p.y=r?r[5]:0;for(let e of dungeon.enemies){if(!e.dead){e.x=e.homeX;e.z=e.homeZ;e.aggro=false}}}else{[p.x,p.z]=loc('NH01',0,10);p.y=terrain(p.x,p.z)}p.hp=p.maxHP;p.energy=0;alertMsg('Du wurdest gerettet.');report('Zusammenbruch – am sicheren Punkt wieder erwacht.','story')}}
function attackEnemy(e,dmg){if(!e||e.dead)return;let stat=(p.armor?+(p.armor.match(/L(\d+)/)||[])[1]||1:0)+(p.weapon?+(p.weapon.match(/L(\d+)/)||[])[1]||1:0);dmg=Math.round((dmg+p.level*1.5+stat*.85)*(e.airUntil>now()?.28:1));if(e.status.mark>now())dmg=Math.round(dmg*1.23);e.aggro=!e.dummy;e.hp=Math.max(0,e.hp-dmg);hits.push({x:e.x,y:e.y+e.h+0.6,z:e.z,text:String(dmg),color:jobColor(),t:now()});sound('interactions/hit.ogg',.45);if(e.dummy)e.hp=e.max;else if(e.hp===0){e.dead=now();e.aggro=false;report(e.name+' besiegt · '+(e.level*24+20)+' EP','combat');addXP(e.level*24+20);p.coins+=e.level*4+5;p.flags.kills=(p.flags.kills||0)+1;if(p.flags.kills===1)unlockTitle('Erstes Blut');if(dungeon?.legacy&&!e.boss&&dungeon.enemies.filter(o=>!o.boss).every(o=>o.dead)){dungeon.gates[0].open=true;alertMsg('Das Festungssiegel öffnet sich.')}if(e.boss){note('Boss besiegt: '+e.name);unlockTitle(e.name.split(',')[0]+'-Bezwinger');if(dungeon&&!dungeon.legacy&&dungeon.i===0&&p.flags.scout)complete('M02');dungeon&&(dungeon.clear=true);alertMsg('Dungeon abgeschlossen!');addItem({id:'relic_'+e.id,name:'Siegel · '+e.name,kind:'relic'});}else if(rand()<.35){let tier=[5,15,25,35,45].reduce((a,b)=>Math.abs(b-e.level)<Math.abs(a-e.level)?b:a),type=rand()<.5?'GR':'GW',id=type+pad(rand()<.5?1:2)+'_'+levelId(tier);addItem({id,name:(type==='GR'?'Allgemeine Rüstung':'Allgemeine Waffe')+' · St. '+tier,kind:type==='GR'?'armor':'weapon'});report('Beute erhalten: '+id,'combat')}}}
function chooseTarget(){let pool=currentEnemies().filter(e=>!e.dead&&dist(e,p)<36&&Math.abs(e.y-p.y)<4&&dungeonPathClear(p,e));if(!pool.length){target=null;return}pool.sort((a,b)=>dist(a,p)-dist(b,p));let i=pool.indexOf(target);target=pool[(i+1)%pool.length]}
function effect(type,x,z,y,color,r=3,dur=.9,to=null){fields.push({kind:type,x,z,y,color,r,start:now(),end:now()+dur,to});for(let i=0;i<(type==='bolt'?12:24);i++){let a=rand()*TAU,sp=.4+rand()*r,life=.45+rand()*.6;particles.push({x,y:y+.6,z,vx:Math.cos(a)*sp,vz:Math.sin(a)*sp,vy:rand()*2.5,color,life,t:now(),size:1.4+rand()*2.3})}}
function warpPathFree(x,z){
 const steps=Math.ceil(Math.hypot(x-p.x,z-p.z)/.16);
 let ox=p.x,oz=p.z;
 for(let i=1;i<=steps;i++){
  const nx=p.x+(x-p.x)*i/steps,nz=p.z+(z-p.z)*i/steps;
  if(collides(nx,nz,ox,oz))return false;
  ox=nx;oz=nz;
 }
 return true;
}
const selfSkills=new Set(['repair','shield','rewind','warp','construct','node','clock','fleet','architecture']);
// A closed passage blocks aggro and ranged hits as well as movement.
function dungeonPathClear(from,to){
 if(!dungeon)return true;
 const steps=Math.ceil(dist(from,to)/.3);
 for(let i=1;i<steps;i++){
  const t=i/steps;
  if(collides(from.x+(to.x-from.x)*t,from.z+(to.z-from.z)*t))return false;
 }
 return true;
}
function inSkillRange(e){
 return !e.dead&&Math.abs(e.y-p.y)<4&&dist(e,p)<=(p.job===1||p.job===4?8:30)&&dungeonPathClear(p,e);
}
function useSkill(key){if(!started||creation||dialogOpen||winOpen||lift||ritual||p.job===null){if(p.job===null&&started)alertMsg('Du hast noch keinen Job.');return}if(cast||sit)return;let sk=SK.find(s=>s.job===jobs[p.job]&&s.key===key);if(!sk)return;if((p.cooldowns[key]||0)>now())return;if(p.energy<sk.cost){alertMsg('Nicht genug '+JOBART[p.job].resource);return}let e=target&&!target.dead?target:currentEnemies().filter(e=>inSkillRange(e)).sort((a,b)=>dist(a,p)-dist(b,p))[0];let support=selfSkills.has(sk.effect);if(!e&&!support)return alertMsg('Kein Ziel in Reichweite.');if(e&&!inSkillRange(e)){
 if(!support)return alertMsg('Ziel außerhalb der Reichweite.');
 e=null;
}if(e){target=e;p.facing=Math.atan2(e.x-p.x,e.z-p.z)}drawn=true;oneShot(sk.animation,sk.duration);cast={sk,e,start:now(),impact:false};p.energy-=sk.cost;p.cooldowns[key]=now()+sk.cooldown;sound('skills/'+sk.sound);$('castbar').classList.remove('hidden');$('castname').textContent=sk.name}
function resolveSkill(sk,e){
 if(e&&!inSkillRange(e)){
  if(!selfSkills.has(sk.effect))return;
  e=null;
 }
 let ty=sk.effect,c=jobColor(),x=e?.x??p.x,z=e?.z??p.z,y=e?.y??p.y;base: {
 if(sk.generate){p.energy=Math.min(100,p.energy+sk.generate);if(e?.dummy)p.flags.generated=true}
 if(sk.cost&&e?.dummy)p.flags.spent=true;
 if(ty==='node'||ty==='construct'||ty==='clock'){const o={x:p.x+Math.sin(p.facing)*2,z:p.z+Math.cos(p.facing)*2,y:p.y+.3,kind:ty,end:now()+(ty==='clock'?16:18),color:c};
 if(ty==='clock'){
  nodes=[];
  imprint={x:p.x,y:p.y,z:p.z,hp:p.hp,energy:p.energy,end:o.end};
 }
 nodes.push(o);
 if(nodes.length>3)nodes.shift();
 effect('ring',o.x,o.z,o.y,c,2,1);if(e)attackEnemy(e,12);break base}
 if(['repair','shield','rewind'].includes(ty)){if(ty==='shield'){
  shield=now()+(p.job===4?5:4);
  if(p.job===4)p.hp=Math.min(p.maxHP,p.hp+Math.round(p.maxHP*.05));
 }else if(ty==='rewind'&&imprint?.end>now()){p.x=imprint.x;p.z=imprint.z;p.y=imprint.y;p.dy=0;p.hp=Math.max(p.hp,imprint.hp);p.energy=Math.max(p.energy,imprint.energy*.5)}else p.hp=Math.min(p.maxHP,p.hp+40+p.level*3);effect('shield',p.x,p.z,p.y,c,2,1.2);break base}
 if(ty==='warp'){let xx=e?e.x-Math.sin(p.facing)*2:p.x+Math.sin(p.facing)*7,zz=e?e.z-Math.cos(p.facing)*2:p.z+Math.cos(p.facing)*7;if(warpPathFree(xx,zz)){effect('warp',p.x,p.z,p.y,c,2);p.x=xx;p.z=zz;p.y=floorAt(xx,zz);effect('warp',p.x,p.z,p.y,c,2)}if(e)attackEnemy(e,22);break base}
 if(ty==='architecture'){
  for(const n of nodes)effect('beam',n.x,n.z,n.y,c,2,.9,[x,y+1,z]);
  nodes=[];
 }
 if(ty==='burst'&&e){
  const bot=nodes.find(n=>n.kind==='construct'&&n.end>now());
  if(bot){effect('ring',bot.x,bot.z,bot.y,c,4.2,.9);nodes.splice(nodes.indexOf(bot),1)}
 }
 if(!e){effect('ring',p.x,p.z,p.y,c,5,1);break base}
 if(ty==='anchor'||ty==='bass'||ty==='treble'||ty==='gas'){if(ty==='anchor'){
  const marked=currentEnemies().filter(o=>o!==e&&!o.dead&&o.status.mark>now()).sort((a,b)=>a.status.mark-b.status.mark);
  if(marked.length>=3)delete marked[0].status.mark;
 }
 e.status.mark=now()+(ty==='anchor'?20:8);effect(ty==='gas'?'gas':'ring',x,z,y,c,ty==='gas'?4:2.4,1.6);attackEnemy(e,22);if(ty==='gas'){
  const dots=fields.filter(f=>f.kind==='dot'&&f.end>now());
  if(dots.length>=3)fields.splice(fields.indexOf(dots[0]),1);
  fields.push({kind:'dot',x,z,y,r:4,color:c,start:now(),end:now()+5,next:now()+1,dmg:9})}break base}
 if(ty==='stasis'){e.status.stasis=now()+4;effect('clock',x,z,y,c,3,2);attackEnemy(e,38);break base}
 if(ty==='chain'||ty==='echo'){const nearby=nodes.filter(o=>o.end>now()&&dist(o,e)<25&&dungeonPathClear(o,e));for(let o of nearby)effect('beam',o.x,o.z,o.y,c,2,.9,[x,y+1,z]);attackEnemy(e,28+nearby.length*12);if(ty==='echo')e.status.mark=now()+5;break base}
 if(ty==='siphon'){attackEnemy(e,42);p.hp=Math.min(p.maxHP,p.hp+25);effect('beam',x,z,y+.8,c,1,1,[p.x,p.y+1,p.z]);break base}
 let ultimate=sk.key==='Q',area=ultimate||['burst','dissonance','greatslash','reaction','cascade','wave','chord','singularity','epoch'].includes(ty),r=ultimate?9:area?4.2:1.5,dmg=ultimate?105:sk.cost?32+sk.cost*.65:15;
 if(ty==='triple')dmg*=1.55;if(ty==='reaction'&&e.status.mark>now())dmg*=1.5;
 if(p.job===0||p.job===2||p.job===3||p.job===5)effect(ty==='gas'?'gas':'beam',p.x,p.z,p.y+1,c,r,.65,[x,y+Math.min(1.5,e.h*.5),z]);
 effect(ultimate?'ultimate':ty==='slash'||ty==='greatslash'?'slash':p.job===4?'wave':p.job===5?'clock':p.job===3?'gas':'ring',x,z,y,c,r,ultimate?2.1:.9);
 if(area){
  for(const other of currentEnemies()){
   if(other.dead||Math.abs(other.y-e.y)>=4||dist(other,e)>=r||!dungeonPathClear(e,other))continue;
   attackEnemy(other,dmg);
   if(ty==='singularity')delete other.status.mark;
  }
 }else attackEnemy(e,dmg)
 }report(sk.name,'combat');updateUI()}
function enterDungeon(i,legacy=false){if(p.job===null)return alertMsg('Führe zuerst deine Konvergenz durch.');if(!legacy&&i>0&&!previewMode)return alertMsg('Demo-Limit Level 10. Höhere Dungeons sind im Testmodus zugänglich.');if(!legacy&&p.level<Z[i].level[1]&&!previewMode)return showDialog('Dungeon','Gefährliches Gebiet','Empfohlene Stufe '+Z[i].level[1]+'. Möchtest du trotzdem eintreten?',[['Eintreten',()=>startDungeon(i,legacy)],['Zurück',closeDialog]]);startDungeon(i,legacy)}
function clearCombat(){
 particles=[];hits=[];animHold=0;
 cast=null;target=null;fields=[];nodes=[];imprint=null;shield=0;
 delete p.flags.frozenUntil;
 p.dy=0;
 $('castbar').classList.add('hidden');
}
function startDungeon(i,legacy){clearCombat();closeDialog();mount=false;let ret={x:p.x,z:p.z,y:p.y},meta=legacy?null:C['D0'+(i+1)+'_L'+pad((i+1)*10)],room=meta?.design.rooms[0],d={i,legacy,meta,return:ret,enemies:[],hooks:[],gates:[],clear:false};dungeon=d;p.x=room?room[1]:0;p.z=room?-room[2]:8;p.y=room?room[5]:0;p.facing=Math.PI;camYaw=0;
 if(legacy){let m=cat('E06');d.enemies.push({id:'E06',x:0,z:-100,y:0,homeX:0,homeZ:-100,angle:0,name:m.name,level:10,boss:true,h:m.dimensions_m[1],hp:1050,max:1050,s:1,status:{},attack:now()+6,dead:0});for(let [id,x,z] of [['E03',2,-40],['E04',-2,-64]]){let m=cat(id);d.enemies.push({id,x,z,y:0,homeX:x,homeZ:z,angle:0,name:m.name,level:8,h:m.dimensions_m[1],hp:200,max:200,s:1,status:{},attack:now()+4,dead:0})}d.gates=[{open:false}];report('Besiege die Wachposten in der Waffenhalle und Krypta, um das Festungssiegel zu öffnen.','story')}
 else{d.hooks=meta.mechanic_hooks.filter(h=>h.kind!=='gate'&&h.kind!=='boss_trigger').map(h=>({...h,on:false}));d.gates=meta.mechanic_hooks.filter(h=>h.kind==='gate').map((h,j)=>({...h,open:j===0}));for(let r of meta.design.rooms.slice(1,-1)){let id=Z[i].monsters[(d.enemies.length)%Z[i].monsters.length],m=cat(id),hp=80+m.level*18;d.enemies.push({id,x:r[1]+1.5,z:-r[2],y:r[5],homeX:r[1]+1.5,homeZ:-r[2],angle:0,name:m.name,level:m.level,h:m.dimensions_m[1],hp,max:hp,s:1,status:{},attack:now()+3,dead:0})}let r=meta.design.rooms.at(-1),id=Z[i].boss,m=cat(id),hp=350+m.level*58;d.enemies.push({id,x:r[1],z:-r[2],y:r[5],homeX:r[1],homeZ:-r[2],angle:0,name:m.name,level:m.level,h:m.dimensions_m[1],hp,max:hp,s:1,boss:true,status:{},attack:now()+5,dead:0});loadAsset(meta.id,10).catch(console.error);report(meta.design.mechanics.join(' · '),'story')}
 note('Dungeon betreten: '+(legacy?'Obsidianfestung':meta.name));updateAudio();updateUI();alertMsg(legacy?'Obsidianfestung':meta.name)}
function leaveDungeon(){let r=dungeon.return;dungeon=null;Object.assign(p,r);let portal=worldInteract.filter(o=>o.role==='portal'||o.role==='legacyPortal').sort((a,b)=>dist(a,p)-dist(b,p))[0];if(portal&&dist(portal,p)<8){p.x=portal.x+Math.sin(portal.angle)*6;p.z=portal.z+Math.cos(portal.angle)*6;p.y=floorAt(p.x,p.z)}clearCombat();zone=zoneAt(p.x,p.z);updateAudio();updateUI();alertMsg('Zurück in der offenen Welt')}
// The entrance gate is open. Later gates use the controls named in the
// dungeon design, so activating unrelated switches cannot skip a puzzle.
const passageControls=[
 [['root_gate',2,'Wurzelriegel']],
 [['valve',2,'Ventile']],
 [['cool',2,'Kühlkreisläufe']],
 [['mirror',3,'Spiegel'],['anchors',2,'Anker']],
 [['relay',3,'Relais'],['anchors',2,'Anker']]
];
function updatePassages(){
 for(let [index,[kind,total,label]] of passageControls[dungeon.i].entries()){
  const gate=dungeon.gates[index+1];
  if(gate.open)continue;
  const count=dungeon.hooks.filter(h=>h.kind===kind&&h.on).length;
  if(count<total)return label+' · '+count+'/'+total;
  gate.open=true;
  report(label+' aktiviert · Sperre geöffnet.','story');
 }
 return 'Alle Sperren geöffnet';
}
function dungeonHooks(){if(!dungeon)return [];let arr=[];let r=dungeon.meta?.design.rooms[0];arr.push({role:'exit',x:r?r[1]:0,z:r?-r[2]+3:8,y:r?r[5]:0,name:'Dungeon verlassen'});for(let h of dungeon.hooks){let [x,y,z]=h.position_gltf;arr.push({role:'mechanic',x,y,z,name:(h.on?'Aktiviert · ':'Aktivieren · ')+({root_gate:'Wurzelriegel',valve:'Ventil',cool:'Kühlkreislauf',relay:'Relais',mirror:'Spiegel',anchors:'Anker',roots:'Wurzelmechanismus',spores:'Sporen',vents:'Lüftung',ice:'Eis',boss_anchor:'Bossanker',phase:'Phasenwechsel'}[h.kind]||h.kind),hook:h})}return arr}
function closeDialog(){dialogOpen=false;$('dialogue').classList.add('hidden');dialogNext=null}
function showDialog(speaker,title,text,choices=[['Weiter',closeDialog]]){dialogOpen=true;keys.clear();$('dialogue').classList.remove('hidden');$('speaker').textContent=speaker;$('dialogtitle').textContent=title;$('dialogtext').textContent=text;let el=$('choices');el.replaceChildren();for(let [label,fn] of choices){let b=document.createElement('button');b.textContent=label;b.onclick=fn;el.append(b)}dialogNext=choices[0]?.[1]}
function sequence(speaker,title,lines,finish,label='Weiter'){let i=0;const next=()=>{if(i<lines.length){let text=lines[i++];showDialog(speaker,title,text,[[i===lines.length?label:'Weiter',next]])}else{closeDialog();finish?.()}};next()}
function intro(){if(completed('P00'))return;introState='bed';introRise=0;p.x=L.spawn.position[0];p.z=L.spawn.position[1];p.y=L.spawn.bed_y;sequence('Schwester Elara Voss','Erwachen im Bernsteinlicht',quest('P00').dialogue,()=>{complete('P00');p.flags.sideAccepted=false;introState='rise';introRise=0;note('Im Lazarett erwacht.');sound('interactions/quest_accept.ogg');alertMsg('Suche den Wächter der Konvergenz am zentralen Turm.');updateUI()},'Vorsichtig aufstehen')}
function claimCrystal(j){let id='convergence_'+j;p.chosen=j;p.flags.crystalJob=j;p.flags.ritualAllowed=false;p.inventory=p.inventory.filter(i=>!i.id.startsWith('convergence_'));addItem({id,name:J[j].name+' · Konvergenzkristall',kind:'relic',description:'Der Älteste hat dir diesen ungebundenen Kristall übergeben. Bringe ihn zum Wächter.'});note('Konvergenzkristall erhalten: '+J[j].name);effect('ring',p.x,p.z,p.y,J[j].color,1.5,.9);sound('interactions/quest_accept.ogg');showDialog(J[j].elder,'Dein erster Kristall','Trage diesen Kristall zum Wächter. Nur der Turm kann die Verbindung zwischen dir, ihm und deinem gewählten Weg herstellen. Dein Job ist erst nach der Konvergenz aktiv.',[['Zum Wächter zurückkehren',closeDialog]]);updateUI();save()}

function talk(o){if(!o)return;if(o.role==='nurse'){if(!completed('P00'))return intro();if(p.flags.linen&&!completed('S01')){complete('S01');return showDialog(o.name,'Eine helfende Hand','Danke für die Verbände. Möge deine Reise gut verlaufen.')}let opts=[];if(!p.flags.sideAccepted&&!completed('S01'))opts.push(['Ich hole die Verbände',()=>{p.flags.sideAccepted=true;sound('interactions/quest_accept.ogg');closeDialog();updateUI();save()}]);opts.push(['Bis bald',closeDialog]);return showDialog(o.name,'Bernsteinlicht',p.flags.guardianExam?'Wie geht es dir? In der Apotheke liegen noch dringend benötigte Verbände.':'Der Wächter am Turm kann dir vermutlich helfen. Ich habe so etwas noch nie gesehen.',opts)}
 if(o.role==='elder'){let j=J[o.job],opts=[];if(!p.flags.guardianExam&&!completed('P02'))return showDialog(j.elder,j.name,'Ich sehe, dass du noch nicht konvergiert bist. Sprich zuerst mit dem Wächter des Turms.');let already=p.visited.includes(o.job),allBefore=p.visited.length===6;if(!already){p.visited.push(o.job);note('Ältesten besucht: '+j.elder+' · '+j.name)}if((already&&allBefore||completed('P02'))&&o.job!==p.job)opts.push([j.name+' wählen · Kristall erhalten',()=>showDialog(j.elder,'Deine Entscheidung','Möchtest du den Weg '+j.name+' wählen und seinen Konvergenzkristall annehmen?',[['Kristall annehmen',()=>claimCrystal(o.job)],['Noch überlegen',closeDialog]])]);if(completed('J01')&&!completed('J02')&&p.job===o.job&&p.level>=10)opts.unshift(['Prüfung abschließen',()=>{complete('J02');let a=jobGear('AR',10),w=jobGear('WA',10);addItem({id:a,name:j.name+' · St. 10 Rüstung',kind:'armor'});addItem({id:w,name:j.name+' · St. 10 Waffe',kind:'weapon'});setGear(a,w);closeDialog()}]);opts.push(['Abschied',closeDialog]);showDialog(j.elder,'Stufe 50 · '+j.name,j.lesson+'\n\n'+(p.visited.length<6?'Besuchte Älteste: '+p.visited.length+' / 6':!allBefore?'Du kennst jetzt alle sechs Wege. Kehre zu dem Ältesten zurück, dessen Weg du wählen willst.':'Du hast alle sechs Wege kennengelernt.'),opts);updateUI();return}
 if(o.role==='guardian'){
 if(!completed('P00'))return showDialog(o.name,'Die Hüter der Konvergenz','Schwester Elara erwartet dich im Lazarett.');
 if(!p.flags.guardianExam&&!completed('P02'))return sequence(o.name,'Eine gefährliche Resonanz',['Warte. Deine Aura ist instabil. Der Konvergenzenergie warst du in einer Menge ausgesetzt, die dein Körper nicht allein bändigen kann.','Die Kristalle speichern die Energie der Konvergenz. Jeder Job verwendet eine eigene Frequenz und einen eigenen Kristall. Ohne einen solchen Fokus wirst du die Energie in dir nicht überleben.','Im nördlichen Stadtviertel gibt es sechs Jobhallen. Besuche jeden Ältesten. Sie erklären dir ihre Wege. Kehre danach zum Ältesten deiner Wahl zurück, nimm seinen Kristall entgegen und bring ihn zu mir.'],()=>{p.flags.guardianExam=true;note('Der Wächter hat die instabile Konvergenzenergie erkannt.');updateUI();save()},'Ich werde alle Ältesten besuchen');
 if(p.chosen===null||p.flags.crystalJob!==p.chosen&&!completed('P02'))return showDialog(o.name,'Sechs Wege','Besuche die sechs Ältesten, dann kehre zum Ältesten deiner Wahl zurück und nimm seinen Kristall an.');
 if(p.visited.length<6&&!completed('P02'))return alertMsg('Besuche zuerst alle sechs Ältesten.');
 if(p.chosen!==p.job||!completed('P02')){if(!p.inventory.some(i=>i.id==='convergence_'+p.chosen)&&!previewMode)return showDialog(o.name,'Der fehlende Kristall','Kehre zum Ältesten deiner Wahl zurück und hole seinen Kristall.');return sequence(o.name,'Das Ritual der Konvergenz',['Ah, der Kristall des '+jobs[p.chosen]+'. Er ist noch nicht an dich gebunden. Der Turm ist älter als alle Menschen. Niemand weiß, woher er stammt.','Wir können seine Energie nicht direkt entnehmen. Bei jeder Konvergenz sendet der Turm eine Welle aus, die die Kristalle der Welt auflädt. Dein eigener Jobkristall wird durch das Ritual mit dir verbunden.','Gehe zur äußeren Gondel am Turmfuß und betrete sie zu Fuß. Sie bringt dich von allein hinauf. Oben erreichst du die Absprungplattform. Springe in das lebendige Portal, um deinen ersten Job zu erwecken.'],()=>{if(!completed('P01'))complete('P01');p.flags.ritualAllowed=true;note('Der Wächter hat das Konvergenzritual freigegeben.');alertMsg('Gehe zur Gondel am Turmfuß.');updateUI();save()},'Ich bin bereit')}
 return showDialog(o.name,'Die Spur der Konvergenz','Die Kristalle rund um Asterion tragen das Echo der Konvergenz. Suche die Nordtorwachen und unseren Späher im Schimmerhain.')}

 if(o.role==='guard'){if(completed('P02')&&!p.flags.guard&&o.name.includes('Nordtor')){p.flags.guard=true;report('Torwache befragt.','story')}showDialog(o.name,'Wacht über Asterion',completed('P02')?'Folge dem Nordweg am Trainingslager vorbei. In der Nähe des Schimmerhains liegt die Kristallformation, bei der du gefunden wurdest.':'Die Stadt steht unter dem Schutz der Hüter.');updateUI();return}
 if(o.role==='crystal'){if(p.flags.guard&&!completed('M01')){complete('M01');showDialog('Konvergenzfragment','Ein fremdes Echo','Das Fragment pulsiert in derselben Frequenz wie dein Jobkristall. Etwas tief unter den Wurzeln antwortet. Sprich mit Späher Kael.')}else showDialog('Kristallformation','Konvergenzenergie','Sechs Farbfrequenzen. Sie werden durch die Wellen des Turms gespeist.');return}
 if(o.role==='scout'){if(completed('M01'))p.flags.scout=true;showDialog(o.name,'Das Echo unter den Wurzeln','Gravorn bewacht das Wurzelgewölbe. Die Riegel der alten Schutzanlagen sind überwuchert. Öffne sie und weiche seinen angekündigten Wurzelschlägen aus.');updateUI();return}
 if(o.role==='trainer'){if(p.flags.generated&&p.flags.spent&&!completed('J01'))complete('J01');showDialog(o.name,'Trainingscamp','Nutze die Grundtechnik [T] an einer Trainingspuppe, um deinen Kristall zu füllen. Setze danach [1–4] oder [Q] ein. Alle sechs Jobs können hier gefahrlos üben.');return}
 if(o.role==='apothecary'&&p.flags.sideAccepted&&!completed('S01')){p.flags.linen=true;showDialog(o.name,'Leinen für das Lazarett','Hier sind die Verbände. Bring sie zu Schwester Elara.');updateUI();return}
 if(o.role==='mountMerchant'){showDialog(o.name,'Eisenläuferhof','Der Eisenläufer ist ein treuer mechanischer Reisebegleiter. In der Demo erhältst du ihn zur Erprobung.',[['Eisenläufer erhalten',()=>{p.flags.mountUnlocked=true;note('Reittier erhalten: Eisenläufer');mount=true;closeDialog()}],['Abschied',closeDialog]]);return}
 if(o.role==='petMerchant'){showDialog(o.name,'Begleiterhaus','Wähle einen Begleiter. Du kannst ihn mit P rufen und mit K streicheln.',[...[['Nebelkatze','P01'],['Funkelratte','P02'],['Glutmoppel','P03']].map(([n,id])=>[n,()=>{p.flags.petId=id;pet=summonPet(id);note('Begleiter erhalten: '+n);closeDialog()}]),['Abschied',closeDialog]]);return}
 if(o.role==='merchant'||o.role==='apothecary'){showDialog(o.name,'Handel','Heiltränke und allgemeine Ausrüstung. Jobausrüstung erhältst du im Rahmen deiner Jobreise.',[['Heiltrank · 10 Kronen',()=>{if(p.coins<10)return alertMsg('Nicht genug Kronen');p.coins-=10;addItem({id:'potion',name:'Kleiner Heiltrank',kind:'potion'});save();alertMsg('Heiltrank gekauft')}],['Abschied',closeDialog]]);return}
 if(o.role==='portal')return enterDungeon(o.zone);if(o.role==='legacyPortal')return enterDungeon(0,true);
 if(o.role==='faithLight')return showDialog(o.name,'Die Kinder des Lichts','Wir halten den Turm nicht für einen Gott. Wir verehren das Licht und die göttliche Ordnung. Wir bekämpfen dich nicht, aber wir wollen seine Energie nicht verwenden.');
 if(o.role==='faith')return showDialog(o.name,'Die Hüter der Konvergenz','Wir bewahren den Turm, ohne seine Herkunft zu kennen. Der gebrochene Glaube will ihn vernichten; die Leeren wollen seine Macht an sich reißen.');
 if(o.role==='chronist'){openPanel('chronicle');return}
 showDialog(o.name,'Asterion','Die menschlichen Maschinen beziehen ihre Energie aus den Kristallen. Der Turm selbst ist unantastbar.')}
function towerAnchors(){let a=loaded.get('TOWER');if(!a)return null;let liftAnim=[...a.anims.values()].find(x=>x.name.includes('Elevator')),spin=[...a.anims.values()].find(x=>x.name.includes('Convergence'));let w=a.pose(liftAnim,liftTime,[spin,(sceneTime*(wave?4:1))%16.03]);return {a,w,lp:w[a.names.get('LIFT_Carriage_ANIMATED')],liftAnim}}
const dockPositions={bottom:{x:11.610119,z:27.460512,y:1.12,a:.66187},top:{x:7.201822,z:-11.947228,y:79.0,a:1.02832}};
function dockLocal(x,z,d){let dx=x-d.x,dz=z-d.z,c=Math.cos(d.a),s=Math.sin(d.a);return [dx*c-dz*s,dx*s+dz*c]}
function dockFloor(x,z,y){if(dungeon)return null;for(let [side,d] of Object.entries(dockPositions)){if(Math.abs(y-d.y)>1.25)continue;let [u,v]=dockLocal(x,z,d);if(u>=-3.37&&u<=-1.245&&Math.abs(v)<.79||liftDock===side&&Math.hypot(u,v)<=1.23||liftDock===side&&u>=-1.30&&u<=-1.11&&Math.abs(v)<.69)return d.y}return null}
function dockBarrier(x,z,y){if(liftDock===null||dungeon)return false;let d=dockPositions[liftDock];if(Math.abs(y-d.y)>1.25)return false;let [u,v]=dockLocal(x,z,d);return Math.hypot(u,v)<1.54&&!(u<-.80&&Math.abs(v)<.72)&&Math.hypot(u,v)>1.09}
function dockInside(){if(!liftDock||dungeon||mount)return false;let d=dockPositions[liftDock],[u,v]=dockLocal(p.x,p.z,d);return Math.abs(p.y-d.y)<.5&&Math.hypot(u,v)<.89}
function canRide(){return previewMode||completed('P02')||p.flags.ritualAllowed&&p.chosen!==null&&p.flags.crystalJob===p.chosen}
function boardLift(){if(lift||ritual||!liftDock||!dockInside()||!canRide())return false;let d=dockPositions[liftDock],[u,v]=dockLocal(p.x,p.z,d);lift={dir:liftDock==='bottom'?1:-1,u,v,facing:p.facing-d.a};liftTime=lift.dir===1?0:35;liftDock=null;liftWait=0;liftArmed=false;mount=false;keys.clear();note('Gondel betreten.');sound('interactions/door.ogg');alertMsg(lift.dir===1?'Die Gondel beginnt ihren Spiralaufstieg.':'Die Gondel fährt zum Turmfuß.');return true}
function stopLift(side){let d=dockPositions[side];lift=null;liftDock=side;liftTime=side==='top'?34.4:0;liftWait=0;liftArmed=false;p.y=d.y;alertMsg(side==='top'?'Angekommen. Verlasse die Gondel zur Absprungplattform.':'Am Turmfuß angekommen.')}
function autoLift(dt){if(!liftDock||dungeon||ritual||dialogOpen||winOpen||mount){liftWait=0;return}if(!dockInside()){liftWait=0;liftArmed=true;return}if(!canRide()){if(sceneTime>liftNotice){alertMsg('Der Wächter muss dein erstes Ritual freigeben.');liftNotice=sceneTime+4}return}if(liftArmed){liftWait+=dt;if(liftWait>=2.5)boardLift()}}

function finishRitual(){let j=p.chosen;if(j===null)return;clearCombat();p.cooldowns={};let prev=p.job;if(prev!==null)p.levels[prev]={level:p.level,xp:p.xp};p.job=j;p.inventory=p.inventory.filter(i=>i.id!=='convergence_'+j);p.flags.crystalJob=null;liftDock='bottom';liftArmed=true;liftWait=0;p.level=p.levels[j]?.level||1;p.xp=p.levels[j]?.xp||0;p.maxHP=120+16*p.level;p.hp=p.maxHP;p.energy=0;let a=jobGear('AR',1),w=jobGear('WA',1);if(!p.inventory.some(o=>o.id===a))addItem({id:a,name:jobs[j]+' · Startgewand',kind:'armor'});if(!p.inventory.some(o=>o.id===w))addItem({id:w,name:jobs[j]+' · Einstiegswaffe',kind:'weapon'});setGear(a,w);p.x=0;p.z=17;p.y=1.02;drawn=false;ritual=null;liftTime=0;wave={start:now(),color:J[j].color};sound('interactions/convergence.ogg');if(!completed('P02'))complete('P02');if(p.flags.pendingXP){addXP(p.flags.pendingXP);delete p.flags.pendingXP}note((prev===null?'Erste Konvergenz: ':'Jobwechsel: ')+jobs[j]);unlockTitle('Konvergiert');p.flags.ritualAllowed=false;alertMsg('Konvergenz · '+jobs[j]);updateUI();save()}
function ritualJump(){if(p.chosen===null)p.chosen=p.job;if(p.chosen===null)return;if(!previewMode&&(!p.flags.ritualAllowed||p.chosen!==p.flags.crystalJob||!p.inventory.some(it=>it.id==='convergence_'+p.chosen)))return alertMsg('Sprich zuerst mit dem Wächter.');ritual={start:now(),x:p.x,z:p.z,y:p.y};effect('ultimate',0,0,53.23,J[p.chosen].color,7,2.4);sound('interactions/convergence.ogg');alertMsg('Konvergenz beginnt …')}
function interactions(){if(dungeon)return dungeonHooks();let arr=worldInteract.slice();if(p.y>70){arr.push({role:'jump',x:0,z:-7.5,y:79.08,name:'Absprung zur Konvergenz'});}if(Math.hypot(p.x,p.z)<30&&p.y<2)arr.push({role:'stairs',x:0,z:-20.2,y:.9,name:'Zuschaueraufgang'});return arr}
function nearestInteraction(){let cand=interactions().filter(o=>dist(o,p)<(o.role==='portal'||o.role==='legacyPortal'?3.8:3.1)&&Math.abs((o.y||0)-p.y)<3.5);return cand.sort((a,b)=>dist(a,p)-dist(b,p))[0]}
function interact(){if(dialogOpen){dialogNext?.();return}if(winOpen||lift||ritual)return;let o=nearestInteraction();if(!o)return;if(o.role==='jump')return ritualJump();if(o.role==='stairs'){p.x=nav.start[0];p.y=nav.start[1];p.z=nav.start[2];return alertMsg('Folge der Treppe zu den Zuschauergalerien.')}if(o.role==='exit')return leaveDungeon();if(o.role==='mechanic'){let h=o.hook;if(h.on)return alertMsg('Bereits aktiviert.');h.on=true;sound('interactions/convergence.ogg');effect('ring',o.x,o.z,o.y,'#a0e8c9',2,1);alertMsg('Aktiviert · '+updatePassages());return}talk(o)}
function summonPet(id){for(let r of [1.05,1.5,2])for(let i=0;i<12;i++){let a=p.facing+Math.PI+i*TAU/12,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;let free=dungeon?(dungeon.legacy?legacyFloor(x,z)!==null:dungeonFloor(x,z)!==null):!staticBlocked(x,z,terrain(x,z))&&!npcs.some(n=>Math.hypot(x-n.x,z-n.z)<.75);if(free)return {id,x,z}}return {id,x:p.x,z:p.z}}
function emote(which){if(!started||dialogOpen||lift||ritual||cast)return;if(which==='sit'){if(sit){sit=false;oneShot('Stand_Up',1.25)}else{sit=true;drawn=false;oneShot('Sit_Down',1.2)}}if(which==='draw'&&p.job!==null){drawn=!drawn;oneShot(jobs[p.job]+(drawn?'__Draw':'__Sheathe'),1.05);sound('interactions/'+(drawn?'draw':'sheathe')+'.ogg')}if(which==='walk'){slow=!slow;alertMsg(slow?'RP-Gehen':'Normales Laufen')}if(which==='pet'){if(!pet)return alertMsg('Rufe zuerst einen Begleiter.');drawn=false;pet.x=p.x+Math.sin(p.facing)*.8;pet.z=p.z+Math.cos(p.facing)*.8;oneShot('Pet_Stroke',2.55);sound('interactions/pet.ogg')}}
function move(dt){motionDistance=0;const previousX=p.x,previousZ=p.z;if(creation)return;if(introState==='bed')return;if(introState==='rise'){introRise+=dt;if(introRise>=1.65){introState=null;[p.x,p.z]=L.spawn.rise;p.y=L.spawn.rise_y;p.facing=0;camYaw=Math.PI;camElev=.50;camDist=4.8;save()}return}
if(mount&&!dungeon&&Math.hypot(p.x,p.z)<35.8){mount=false;alertMsg('Der Konvergenzturm darf nur zu Fuss betreten werden.')}if(lift){liftTime+=dt;let t=towerAnchors();if(t?.lp){let m=t.lp;p.x=m[12]+m[0]*lift.u+m[8]*lift.v;p.y=m[13]+.26;p.z=m[14]+m[2]*lift.u+m[10]*lift.v;p.facing=Math.atan2(-m[2],m[0])+lift.facing}if(lift.dir===1&&liftTime>=34.4)stopLift('top');else if(lift.dir===-1&&liftTime>=68.6)stopLift('bottom');return}

 if(ritual){let f=clamp((now()-ritual.start)/2.7,0,1);p.x=ritual.x*(1-f);p.z=ritual.z*(1-f);p.y=ritual.y+(53.23-ritual.y)*f*f;if(f>=1)finishRitual();return}
 if(dialogOpen||winOpen)return;let fw=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),side=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);moving=!!(fw||side)&&!sit&&!cast&&!animHold;let yaw=camYaw+Math.PI;
 if(moving){let xx=Math.sin(yaw)*fw-Math.cos(yaw)*side,zz=Math.cos(yaw)*fw+Math.sin(yaw)*side,nn=Math.hypot(xx,zz);xx/=nn;zz/=nn;let speed=(slow?1.65:mount?13:keys.has('shift')?8.4:5.0)*(p.flags.frozenUntil>now()?.5:1);if(!dungeon&&Math.hypot(p.x,p.z)<35.8)speed=slow?1.65:keys.has('shift')?8.4:5.0;p.facing=Math.atan2(xx,zz);let dx=xx*speed*dt,dz=zz*speed*dt;for(let n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16)),i=0;i<n;i++){if(!collides(p.x+dx/n,p.z,p.x,p.z)){p.x+=dx/n;if(!p.dy)p.y=floorAt(p.x,p.z)}if(!collides(p.x,p.z+dz/n,p.x,p.z)){p.z+=dz/n;if(!p.dy)p.y=floorAt(p.x,p.z)}}motionDistance=Math.hypot(p.x-previousX,p.z-previousZ);travel+=motionDistance;stepTimer-=dt;if(stepTimer<=0&&motionDistance>.0001){stepTimer=(slow?.65:mount?.32:.39);let surface=dungeon?'stone':p.y>2?'metal':insideTavern()?'wood':inCity(p.x,p.z)?'stone':zone===3?'snow':'grass';sound('steps/'+surface+'_'+(1+Math.floor(rand()*4))+'.ogg',.35)}}
 moving=motionDistance>.001;rideBlend+=(Number(mount&&moving)-rideBlend)*Math.min(1,dt*9);let floor=floorAt(p.x,p.z);if(p.dy||p.y>floor+.35){p.dy-=14*dt;p.y+=p.dy*dt;if(p.y<=floor){p.y=floor;p.dy=0}}else p.y=floor;autoLift(dt);
 if(pet){let oldX=pet.x,oldZ=pet.z;let dx=Math.sin(p.facing),dz=Math.cos(p.facing),tx=p.x-dx*1.35+dz*.55,tz=p.z-dz*1.35-dx*.55;let allowed=(x,z)=>dungeon?(dungeon.legacy?legacyFloor(x,z)!==null:dungeonFloor(x,z)!==null):!staticBlocked(x,z,terrain(x,z))&&!npcs.some(n=>Math.hypot(x-n.x,z-n.z)<.65);if(!allowed(tx,tz)){for(let i=0;i<12;i++){let a=i*TAU/12,X=p.x+Math.cos(a)*1.5,Z=p.z+Math.sin(a)*1.5;if(allowed(X,Z)){tx=X;tz=Z;break}}}let d=Math.hypot(tx-pet.x,tz-pet.z);if(d>8&&allowed(tx,tz)){pet.x=tx;pet.z=tz}else if(d>.55){let X=pet.x+(tx-pet.x)*dt*3,Z=pet.z+(tz-pet.z)*dt*3;if(allowed(X,Z)){pet.x=X;pet.z=Z}else if(allowed(tx,tz)&&d>3){pet.x=tx;pet.z=tz}}
 const step=Math.hypot(pet.x-oldX,pet.z-oldZ);
 pet.walking=step>.001&&step<3;
 if(pet.walking)pet.travel=(pet.travel||0)+step;
 }

 let newZ=zoneAt(p.x,p.z);if(!dungeon&&newZ!==zone){zone=newZ;updateAudio();alertMsg(zone<0?'Asterion':Z[zone].name+' · Stufe '+Z[zone].level.join('–'))}
 if(!cast&&animHold<=0){let j=p.job===null?'':jobs[p.job]+'__';anim(sit?'Sit_Idle':moving?(j+(slow?'RP_Walk':keys.has('shift')||mount?'Run':'Walk')):j?(j+(drawn?'Idle':'Stowed')):'Idle')}
}
const ctx=$('effects').getContext('2d'),mapctx=$('map').getContext('2d'),art=createArt($('hud'));
function drawEffects(){let canvas=$('effects'),w=canvas.clientWidth,h=canvas.clientHeight;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.clearRect(0,0,w,h);let t=now();
 function line(points,c,thick=1.6,alpha=1){if(points.length<2)return;ctx.save();ctx.strokeStyle=c;ctx.globalAlpha=alpha;ctx.shadowColor=c;ctx.shadowBlur=12;ctx.lineWidth=thick;ctx.beginPath();let first=true;for(let v of points){let pt=project(...v);if(!pt){first=true;continue}if(first){ctx.moveTo(...pt);first=false}else ctx.lineTo(...pt)}ctx.stroke();ctx.restore()}
 function ring(x,y,z,r,c,alpha=1){let pts=[];for(let n=0;n<=64;n++){let a=n/64*TAU;pts.push([x+Math.cos(a)*r,y,z+Math.sin(a)*r])}line(pts,c,2,alpha)}
 for(let f of fields){let phase=clamp((t-f.start)/(f.end-f.start),0,1),alpha=f.kind==='danger'?.8:1-phase*.84;
 if(f.kind==='danger'){if(f.shape==='strip'){let sn=Math.sin(f.angle),cs=Math.cos(f.angle),w=f.width,l=f.length,pts=[];
 // Subdivide the outline so a warning stays visible when its ends are off-screen.
 const corners=[[-w,-1],[w,-1],[w,l],[-w,l],[-w,-1]];
 for(let i=1;i<corners.length;i++){
  const [ax,az]=corners[i-1],[bx,bz]=corners[i];
  const count=Math.ceil(Math.hypot(bx-ax,bz-az)*2);
  for(let j=0;j<count;j++)pts.push([ax+(bx-ax)*j/count,az+(bz-az)*j/count]);
 }
 pts.push(corners[0]);pts=pts.map(([x,z])=>[f.x+x*cs+z*sn,f.y+.08,f.z-x*sn+z*cs]);line(pts,f.color,3,.9);line([[-w,phase*l],[w,phase*l]].map(([x,z])=>[f.x+x*cs+z*sn,f.y+.11,f.z-x*sn+z*cs]),'#ffb36d',3,.85)}else{ring(f.x,f.y+.06,f.z,f.r,f.color,alpha);ring(f.x,f.y+.09,f.z,f.r*phase,f.color,.9)}continue}
 if(f.to){let pts=[];for(let k=0;k<=14;k++){let u=k/14;pts.push([f.x+(f.to[0]-f.x)*u+.15*Math.sin(k*3+t*50),f.y+(f.to[1]-f.y)*u+.15*Math.cos(k*5),f.z+(f.to[2]-f.z)*u])}line(pts,f.color,4*(1-phase)+1,alpha);line(pts,'#fff8e4',1,alpha)}
 if(['ring','ultimate','wave','clock','shield','warp','slash','dot','gas'].includes(f.kind)){for(let k=0;k<(f.kind==='ultimate'?5:3);k++){let r=f.r*(.25+.75*phase)*(1-k*.18);ring(f.x,f.y+.1+k*.16,f.z,r,f.color,alpha*(1-k*.16))}if(f.kind==='clock'||f.kind==='ultimate'){for(let k=0;k<12;k++){let a=k*TAU/12+t*.6,r=f.r*.7;line([[f.x+Math.cos(a)*r,f.y+.1,f.z+Math.sin(a)*r],[f.x+Math.cos(a)*r*1.2,f.y+.13,f.z+Math.sin(a)*r*1.2]],f.color,2,alpha)}}if(f.kind==='slash'){let pts=[];for(let k=0;k<32;k++){let a=p.facing-1.4+2.8*k/31;pts.push([f.x+Math.sin(a)*2.6,f.y+.8+Math.sin(k/31*Math.PI)*1.3,f.z+Math.cos(a)*2.6])}line(pts,f.color,9*(1-phase)+1,alpha)}if(f.kind==='gas'||f.kind==='dot'){let pt=project(f.x,f.y+1,f.z),r=project(f.x+f.r,f.y+1,f.z);if(pt&&r){let rad=Math.min(190,Math.max(10,Math.abs(r[0]-pt[0]))),g=ctx.createRadialGradient(...pt,0,...pt,rad);g.addColorStop(0,f.color+'55');g.addColorStop(1,f.color+'00');ctx.fillStyle=g;ctx.fillRect(pt[0]-rad,pt[1]-rad,rad*2,rad*2)}}}}
 for(let n of nodes){ring(n.x,n.y,n.z,1.2,n.color,.85);let pt=project(n.x,n.y+1+Math.sin(t*3)*.15,n.z);if(pt){ctx.save();ctx.shadowColor=n.color;ctx.shadowBlur=16;ctx.fillStyle=n.color;ctx.translate(...pt);ctx.rotate(t);ctx.fillRect(-5,-5,10,10);ctx.restore()}}
 if(wave&&!dungeon){let r=(t-wave.start)*55;ring(0,.15,0,r,wave.color,Math.max(0,1-(t-wave.start)/8));if(t-wave.start>12)wave=null}
 particles=particles.filter(q=>t-q.t<q.life);for(let q of particles){let f=t-q.t,pt=project(q.x+q.vx*f,q.y+q.vy*f-f*f*1.3,q.z+q.vz*f);if(!pt)continue;ctx.globalAlpha=1-f/q.life;ctx.shadowBlur=9;ctx.shadowColor=q.color;ctx.fillStyle=q.color;ctx.beginPath();ctx.arc(...pt,q.size*(1-f/q.life),0,TAU);ctx.fill()}ctx.globalAlpha=1;ctx.shadowBlur=0;
 hits=hits.filter(q=>t-q.t<1.3);for(let q of hits){let pt=project(q.x,q.y+(t-q.t)*1.2,q.z);if(!pt)continue;ctx.globalAlpha=1-(t-q.t)/1.3;ctx.fillStyle=q.color;ctx.font='bold 17px Georgia';ctx.textAlign='center';ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.fillText(q.text,...pt)}ctx.globalAlpha=1;ctx.shadowBlur=0
}
function tag(o,marker='',enemy=false){let pt=project(o.x,(o.y||0)+(o.h||1.8)*(o.s||1)+.35,o.z);if(!pt)return '';let lvl=enemy&&!o.dummy?' <span class="sub">St. '+o.level+'</span>':o.role==='elder'?' <span class="sub">St. 50</span>':'';return '<div class="nametag '+(enemy?'enemy':'')+'" style="left:'+pt[0].toFixed(1)+'px;top:'+pt[1].toFixed(1)+'px">'+(marker?'<span class="marker" style="color:'+marker[0]+'">'+marker[1]+'</span>':'')+fmt(o.name)+lvl+(enemy&&!o.dummy?'<div class="hp"><i style="width:'+100*o.hp/o.max+'%"></i></div>':'')+'</div>'}
function marker(n){if(n.role==='nurse'&&!completed('P00'))return ['#e1bc71','◆'];if(n.role==='nurse'&&!completed('S01')&&completed('P00'))return ['#9cd5bd',p.flags.linen?'?':'●'];
if(n.role==='guardian'&&completed('P00')&&(!p.flags.guardianExam||p.flags.crystalJob===p.chosen&&p.chosen!==null&&!p.flags.ritualAllowed))return ['#e1bc71','◆'];
if(n.role==='elder'&&p.flags.guardianExam&&!p.flags.ritualAllowed&&!completed('P02')&&(!p.visited.includes(n.job)||p.visited.length===6&&p.chosen===null))return ['#e1bc71','◆'];
if(n.role==='elder'&&p.job===n.job&&!completed('J02'))return [J[n.job].color,'⬡'];if(n.role==='guardian'&&p.chosen!==null&&p.chosen!==p.job&&!p.flags.ritualAllowed)return ['#e1bc71','◆'];
if(n.role==='guard'&&n.name.includes('Nordtor')&&completed('P02')&&!p.flags.guard)return ['#e1bc71','◆'];if(n.role==='crystal'&&p.flags.guard&&!completed('M01'))return ['#e1bc71','◆'];if(n.role==='scout'&&completed('M01')&&!p.flags.scout)return ['#e1bc71','◆'];if(n.role==='trainer'&&completed('P02')&&!completed('J01'))return [jobColor(),'⬡'];if(n.role==='apothecary'&&p.flags.sideAccepted&&!p.flags.linen)return ['#9cd5bd','●'];return ''}

function drawLabels(){let out=[];if(creation||introState){$('labels').innerHTML='';return}if(!dungeon){for(let n of npcs)if(dist(p,n)<18&&Math.abs(p.y-n.y)<12)out.push(tag(n,marker(n)));for(let n of landmarks)if(dist(p,n)<34)out.push(tag(n,marker(n)))}else for(let o of dungeonHooks())if(dist(p,o)<15)out.push(tag({...o,h:.7},o.role==='mechanic'?[o.hook.on?'#9ce4b0':'#d8c17e',o.hook.on?'✓':'◆']:['#d8c17e','◇']));for(let e of currentEnemies())if(!e.dead&&dist(e,p)<26)out.push(tag(e,e===target?['#fff0bf','▼']:'',true));$('labels').innerHTML=out.join('')}
const fogPalette=[[.25,.30,.31],[.20,.29,.27],[.19,.26,.25],[.32,.23,.19],[.31,.38,.45],[.19,.17,.30]];
function climateFog(x,z){let r=Math.hypot(x,z),w=[Math.exp(-Math.pow(r/100,3))*2.5,Math.exp(-Math.pow((r-150)/100,2))*2.1+.16];for(let q of Z.slice(1))w.push(Math.exp(-Math.pow(Math.hypot(x-q.center[0],z-q.center[1])/(q.radius*1.06),2.6))*3.0);let total=w.reduce((a,b)=>a+b,0);return [0,1,2].map(k=>w.reduce((a,b,i)=>a+b*fogPalette[i][k],0)/total)}
function cameraGround(x,z){if(dungeon)return dungeon.legacy?0:dungeonFloor(x,z)??p.y;let floor=Math.max(terrain(x,z),buildingFloor(x,z)??-100);if(Math.hypot(x,z)<34.2){let base=towerBase(x,z),y=towerFloor(x,z,p.y,.55);if(base!==null)floor=Math.max(floor,base);if(y!==null&&y<=p.y+.6)floor=Math.max(floor,y)}return floor}
function cameraEye(at,d,yaw,elev){let cx=Math.sin(yaw)*Math.cos(elev),cz=Math.cos(yaw)*Math.cos(elev),cy=Math.sin(elev),dd=d;
 // Preserve the requested pitch by shortening the orbit, not by letting the eye
 // descend through a hillside or the floor of a tower gallery.
 if(cy<0){for(let i=0;i<8;i++){let xx=at[0]+cx*dd,zz=at[2]+cz*dd,ground=cameraGround(xx,zz)+.33,limit=(at[1]-ground)/(-cy);if(dd<=limit+.003)break;dd=Math.max(.55,Math.min(dd*.9,limit))}}
 let x=at[0]+cx*dd,z=at[2]+cz*dd,y=at[1]+cy*dd;return [x,Math.max(cameraGround(x,z)+.33,y),z]}
function outdoorDrawRange(o){let size=Math.max(o.w||1,o.d||1,o.h||1),r=o.kind==='green'?Math.max(90,size*12):o.kind==='crystal'?Math.max(160,size*14):['building','landmark','tower','wall','gate','statue','portal'].includes(o.kind)?325:o.kind==='npc'||o.kind==='animal'?110:Math.max(105,size*12);return Math.min(350,Math.ceil(r/25)*25)}
const landmarks=worldInteract.filter(o=>['portal','crystal','legacyPortal'].includes(o.role));
const generators=objects.filter(o=>/^ME0[123]/.test(o.id));
function machineVolume(){
 let distance=12;
 for(const o of generators)distance=Math.min(distance,dist(o,p));
 return clamp(.16*(1-distance/12)*ambVol/.12,0,1);
}
function prefetchWorld(){if(dungeon||queue.length>10||busy>=3)return;let candidates=new Map();for(let o of objects){if(loaded.has(o.id)||pending.has(o.id)||failures.has(o.id))continue;let d=dist(o,p);if(d>outdoorDrawRange(o)+45)continue;if(!candidates.has(o.id)||d<candidates.get(o.id))candidates.set(o.id,d)}for(let [id,d] of [...candidates].sort((a,b)=>a[1]-b[1]).slice(0,3))loadAsset(id,70-d).catch(()=>{})}
function drawWorld(){let at=[p.x,p.y+(mount&&!lift&&!ritual?2.82:1.35),p.z],d=camDist;if((!dungeon||dungeon.legacy)&&!lift&&!ritual&&p.y<3){let interior=solidsAt(p.x,p.z).find(o=>o.kind==='building'&&Math.abs(p.x-o.x)<o.w*.51&&Math.abs(p.z-o.z)<o.d*.51);if(interior)d=Math.min(d,5.2);for(let k=1.1;k<d*Math.cos(camElev);k+=.35){let xx=p.x+Math.sin(camYaw)*k,zz=p.z+Math.cos(camYaw)*k;if(collides(xx,zz,p.x,p.z)){d=Math.min(d,Math.max(1.4,k/Math.cos(camElev)-.48));break}}}if(!mount&&!lift&&!ritual&&d<2.5)at[1]+=(2.5-d)*.24*p.appearance.height;
 let ee=cameraEye(at,d,camYaw,camElev);if(introState){let [x,z]=L.spawn.position;at=[x+.85,L.spawn.bed_y+.55,z+.25];ee=[x+3.3,2.85,z+2.25]}let fog=dungeon?[.075,.10,.13]:climateFog(p.x,p.z);frameBegin(ee,at,fog,dungeon?90:305,dungeon?.65:1.15,dungeon?null:clock);
 if(dungeon){if(dungeon.legacy){for(let r of legacyRooms)drawAsset(r.id,model(0,0,r.z),{hide:n=>n.name==='Dach'&&Math.abs(p.z-r.z)<r.d/2+3});for(let [id,x,y,z,a] of [['D09',-10,0,-3,0],['D09',10,0,-3,0],['D10',-3.7,0,-61,0],['D10',3.7,0,-69,0],['D11',-4.3,0,-70,0],['D12',-14.4,0,-41,Math.PI/2],['D13',0,5,-21,0],['D14',13.2,0,-40,-Math.PI/2],['D15',0,.08,-100,0],['D16',0,0,-119,0],['D17',13,0,-108,0],['D02',0,0,8,0]])drawAsset(id,model(x,y,z,a));if(!dungeon.gates[0].open)drawAsset('D08',model(0,0,-76));}else{drawAsset(dungeon.meta.id,I(),{priority:9,hide:n=>dungeon.gates.some(g=>g.open&&g.node===n.name),glow:1.05});}}
 else{drawAsset('CITY_GROUND',I(),{priority:10});drawAsset('WORLD_GROUND',I(),{priority:10});// The ancient tower is a permanent world landmark; never distance-culled or lost in fog.
 let td=Math.hypot(p.x,p.z),t=towerAnchors();if(t)t.a.draw(I(),{world:t.w,glow:wave?2.6:1.1,fogStrength:.12});else drawAsset('TOWER',I(),{priority:20,fogStrength:.12});
 for(let dock of Object.values(dockPositions))drawAsset('LIFT_DOCK',model(dock.x,dock.y,dock.z,dock.a),{priority:9,fogStrength:.12})
 let visible=[];for(let o of objects){let distance=dist(o,p),range=outdoorDrawRange(o),rad=Math.hypot(o.w||1,o.d||1,o.h||1)*.65+2;
 if(Math.hypot(o.x-ee[0],(o.y||0)+(o.h||1)*.5-ee[1],o.z-ee[2])>range+rad||!visibleSphere(o))continue;visible.push([o,distance,range])}
 visible.sort((a,b)=>a[1]-b[1]);let batch=new Map();for(let [o,distance,range] of visible){let am=loaded.get(o.id),animWorld=null;if(am&&o.kind==='npc'&&distance<38)animWorld=npcPose(am,o);else if(am&&o.id==='T01'&&distance<35)animWorld=mountPose(am,0,0);let inBuilding=enterable(o)&&(()=>{let [x,z]=localPoint(o,p.x,p.z),b=GEO[o.id].floor;return x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]})();let glow=o.kind==='crystal'&&wave&&Math.abs(Math.hypot(o.x,o.z)-(now()-wave.start)*55)<55?3.5:1;
 if(am&&!animWorld&&!inBuilding&&glow===1){let k=o.id+':'+range;if(!batch.has(k))batch.set(k,{id:o.id,range,roots:[]});batch.get(k).roots.push(model(o.x,o.y,o.z,o.angle,o.s,o.sx));continue}
 drawAsset(o.id,model(o.x,o.y,o.z,o.angle,o.s,o.sx),{world:animWorld||undefined,hide:inBuilding?n=>/Dach|Roof|Kamin_Lueftung/i.test(n.name):undefined,glow,priority:100-distance,distanceLimit:range})}
 for(let {id,range,roots} of batch.values())loaded.get(id).drawBatch(roots,{distanceLimit:range,assetReveal:assetReveal(loaded.get(id))})}
 for(let e of currentEnemies()){if(e.dead||dist(e,p)>(dungeon?(e.boss?130:70):(e.boss?185:125)))continue;let a=loaded.get(e.id),world=null;if(a&&!e.dummy&&dist(e,p)<38){if(e.id.startsWith('C'))world=npcPose(a,e);else if(/^[MB]\d+_L/.test(e.id)&&!a.anims.size)world=creaturePose(a,e);else if(a.anims.size){let an=a.anims.values().next().value;world=e.walking?a.pose(an,((e.walkDistance||0)/1.5%1)*(a.duration(an)||1)):a.pose(an,0)}}let bob=e.dummy?0:e.walking?Math.sin((e.walkDistance||0)*TAU*1.3)*.025+(e.airUntil>now()?2.2:0):(e.airUntil>now()?2.2:0);drawAsset(e.id,model(e.x,e.y+bob,e.z,e.angle,e.s),{world:world||undefined,priority:40-dist(e,p),distanceLimit:dungeon?0:(e.boss?165:105)})}
 if(assetTest&&previewMode&&!dungeon)drawAsset(assetTest.id,model(assetTest.x,assetTest.y,assetTest.z,assetTest.rotation),{priority:15});for(let n of nodes)if(n.kind==='construct')drawAsset('E07',model(n.x,n.y,n.z,sceneTime*.2,.7),{glow:1.5,priority:9});if(mount&&!lift&&!ritual){let horse=loaded.get('T01'),phase=travel*TAU/2.6,bob=rideBlend*(.034+.038*(1-Math.cos(phase*2)));drawAsset('T01',model(p.x,p.y+bob,p.z,p.facing),{priority:9,world:horse?mountPose(horse,rideBlend,phase):undefined});let offset=-.10;reins=null;playerVisual(p.x+Math.sin(p.facing)*offset,p.y+bob+2.145-p.appearance.height*.96,p.z+Math.cos(p.facing)*offset,p.facing,false,true);if(reins){let ca=Math.cos(p.facing),sa=Math.sin(p.facing);for(let i=0;i<2;i++){let side=i===0?-1:1,local=[side*.18,2.28,1.54],end=[p.x+ca*local[0]+sa*local[2],p.y+bob+local[1],p.z-sa*local[0]+ca*local[2]],hand=reins[i],mid=hand.map((v,j)=>(v+end[j])*.5);mid[1]-=.12;reinSegment(hand,mid);reinSegment(mid,end);if(stirrups){let foot=stirrups[i],side=i===0?-1:1,strap=[p.x+ca*side*.39+sa*.04,p.y+bob+2.02,p.z-sa*side*.39+ca*.04],loop=[foot[0],foot[1]+.21,foot[2]];drawAsset('RIDE_STIRRUP',model(foot[0],foot[1],foot[2],p.facing),{priority:8});reinSegment(strap,loop)}}}}else playerVisual(p.x,p.y,p.z,p.facing);
 if(pet&&!lift&&!ritual){
  const a=loaded.get(pet.id),clip=a?.anims.values().next().value;
  const world=clip&&pet.walking?a.pose(clip,(pet.travel%1)*a.duration(clip)):undefined;
  const y=floorAt(pet.x,pet.z);
  if(Math.abs(y-p.y)<3)drawAsset(pet.id,model(pet.x,y,pet.z,Math.atan2(p.x-pet.x,p.z-pet.z),actorScale[pet.id]||.68),{priority:8,world});
 }
 drawEffects();if(renderCount%4===0)drawLabels()
}
function drawCreation(){let at=[-.42,1.0,0],ee=[Math.sin(createYaw)*createDist,1.22,Math.cos(createYaw)*createDist];frameBegin(ee,at,[.105,.15,.18],12,1.15);playerVisual(0,0,0,0,true);$('effects').getContext('2d').clearRect(0,0,$('effects').width,$('effects').height);$('labels').innerHTML=''}
function activeQuests(){return A.quests.quests.filter(q=>!completed(q.id)&&q.requires.every(completed)&&(q.id!=='S01'||p.flags.sideAccepted))}
function mainObjective(){if(!completed('P00'))return 'Sprich mit Schwester Elara Voss.';if(!completed('P01')){if(!p.flags.guardianExam)return 'Sprich mit dem Wächter am Konvergenzturm.';if(p.visited.length<6)return 'Besuche alle sechs Ältesten ('+p.visited.length+'/6).';if(p.flags.crystalJob===null||p.flags.crystalJob===undefined)return 'Kehre zum Ältesten deines gewählten Jobs zurück und hole seinen Kristall.';return 'Bringe den Kristall zum Wächter zurück.'}if(p.flags.crystalJob!=null&&!p.flags.ritualAllowed)return 'Bringe den Kristall zum Wächter zurück.';if(!completed('P02')||p.flags.ritualAllowed)return p.y>70?'Gehe zur Absprungplattform und vollziehe die Konvergenz.':'Betrete die äußere Gondel zu Fuß. Sie fährt automatisch.';if(!completed('M01'))return p.flags.guard?'Untersuche die Kristallformation hinter dem Trainingslager.':'Sprich mit einer Nordtorwache.';if(!completed('M02'))return p.flags.scout?'Besiege Gravorn im Wurzelgewölbe.':'Sprich mit Späher Kael.';return 'Erkunde Arcanum und vollende deinen Jobweg.'}

// Match the utility icons drawn on the 1000 × 224 HUD canvas.
const utilityActions=[
 ['Heiltrank [H]',drinkPotion],['Inventar [I]',()=>openPanel('inventory')],
 ['Charakter [C]',()=>openPanel('character')],['Questbuch [J]',()=>openPanel('quest')],
 ['Chronik [L]',()=>openPanel('chronicle')],['Einstellungen [Esc]',()=>openPanel('settings')]
];
utilityActions.forEach(([title,action],i)=>{
 const button=document.createElement('button');
 button.title=title;
 button.setAttribute('aria-label',title);
 button.style.left=(36.6+i*4.5)+'%';
 button.onclick=()=>{if(!dialogOpen&&!winOpen&&!introState)action()};
 $('utilities').append(button);
});
function updateUI(){if(!started)return;const active=activeQuests(),q=active.find(q=>q.category==='main');$('mainquest').innerHTML='<b>◆ HAUPTGESCHICHTE</b><div style="margin-top:5px">'+fmt(q?.title||'Das nächste Kapitel')+'</div><small>'+fmt(mainObjective())+'</small>';$('tracker').innerHTML=active.filter(q=>q.category!=='main').map(q=>'<div class="type-'+q.category+'">'+(q.category==='job'?'⬡':'●')+' '+fmt(q.title)+'</div><small>'+fmt(q.id==='S01'?(p.flags.linen?'Verbände zurückbringen':'Apotheke besuchen'):q.id==='J01'?(p.flags.generated&&p.flags.spent?'Mit Ausbilderin sprechen':'Energie erzeugen / verbrauchen'):q.objectives[0])+'</small>').join('');$('neutral').classList.toggle('hidden',p.job!==null);$('hud').classList.toggle('hidden',p.job===null);$('skillbuttons').classList.toggle('hidden',p.job===null);$('utilities').classList.toggle('hidden',p.job===null);$('coins').textContent=p.coins+' ⛁';document.documentElement.style.setProperty('--job',jobColor());$('zone').textContent=dungeon?(dungeon.legacy?'OBSIDIANFESTUNG':dungeon.meta.name.toUpperCase()):zone<0?'ASTERION':Z[zone].name.toUpperCase();if(p.job!==null){let el=$('skillbuttons');if(el.dataset.job!==String(p.job)){el.dataset.job=p.job;el.replaceChildren();SK.filter(s=>s.job===jobs[p.job]).forEach((s,i)=>{let b=document.createElement('button');b.title=s.name+' ['+s.key+'] – '+s.description;b.style.cssText='left:'+(27.9+i*7.4)+'%;top:40.2%;width:6%;height:26.8%';b.onclick=()=>useSkill(s.key);el.append(b)})}}}
function mapDraw(ctx,w,h,full=false){ctx.clearRect(0,0,w,h);let cx=w/2,cy=h/2,scale=full?Math.min(w/740,h/840):(.48*zoom),origin=full?{x:0,z:-32}:p;const xy=(x,z)=>[cx+(x-origin.x)*scale,cy-(z-origin.z)*scale];ctx.fillStyle='#0d1d25';ctx.fillRect(0,0,w,h);ctx.save();if(!full){ctx.beginPath();ctx.arc(cx,cy,w/2-2,0,TAU);ctx.clip()}
 function path(points,color,width=1,fill=null){ctx.beginPath();points.forEach((v,i)=>{let pt=xy(...v);i?ctx.lineTo(...pt):ctx.moveTo(...pt)});if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
 function dot(x,z,c,r=3,shape='●'){let a=xy(x,z);ctx.beginPath();if(shape==='◆'){for(let i=0;i<4;i++){let a0=-Math.PI/2+i*Math.PI/2;let X=a[0]+Math.cos(a0)*(r+1),Y=a[1]+Math.sin(a0)*(r+1);i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)}ctx.closePath()}else if(shape==='⬡'){for(let i=0;i<6;i++){let a0=-Math.PI/2+i*TAU/6;let X=a[0]+Math.cos(a0)*(r+1),Y=a[1]+Math.sin(a0)*(r+1);i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)}ctx.closePath()}else ctx.arc(...a,r,0,TAU);ctx.fillStyle=c;ctx.fill()}
 if(dungeon&&!full){let rooms=dungeon.meta?.design.rooms||legacyRooms.map(r=>[r.id,0,-r.z,r.w,r.d,0]);for(let r of rooms){let [a,b]=xy(r[1]-r[3]/2,-r[2]+r[4]/2);ctx.fillStyle='#53626b';ctx.fillRect(a,b,r[3]*scale,r[4]*scale)}for(let h of dungeonHooks())dot(h.x,h.z,h.hook?.on?'#93d0a1':'#ddbd73',3)}else{for(let i=0;i<Z.length;i++){let q=Z[i],pt=xy(...q.center),r=(i===0?Z[0].outer_radius:q.radius)*scale;ctx.fillStyle=['#243c30','#293d3a','#493329','#394a5b','#37324e'][i];ctx.beginPath();ctx.arc(...pt,r,0,TAU);ctx.fill();if(full){ctx.font='12px Georgia';ctx.fillStyle='#e3dcc2';ctx.textAlign='center';ctx.fillText(q.name+' '+q.level.join('–'),pt[0],pt[1]-r*.65)}dot(...q.portal,'#e9bd7b',4)}
 path(L.wall_polygon,'#96836a',1.5,'#4a4b44');for(let road of L.roads)path(road.points,'#a69b7b',Math.max(1,road.width*scale));for(let o of city.filter(o=>o.kind==='building')){let [a,b]=xy(o.x-o.width/2,o.z+o.depth/2);ctx.fillStyle=o.id.startsWith('JH')?'#81746a':'#797b70';ctx.fillRect(a,b,o.width*scale,o.depth*scale)}dot(0,0,'#92e9e4',full?5:7);for(let n of npcs){let m=marker(n);if(m)dot(n.x,n.z,m[0],3,m[1])}for(let o of landmarks)dot(o.x,o.z,'#ccba8a',3)}
 let pos=full&&dungeon?xy(dungeon.return.x,dungeon.return.z):xy(p.x,p.z);ctx.save();ctx.translate(...pos);ctx.rotate(p.facing);ctx.fillStyle='#9de9ff';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.restore();ctx.restore()}
function updateHUD(){if(!started)return;let hp=clamp(p.hp/p.maxHP,0,1);$('neutralhp').textContent=Math.round(p.hp)+' / '+p.maxHP;$('neutralfill').style.width=(hp*100)+'%';if(p.job!==null){let job=JOBART[p.job],cd=SK.filter(s=>s.job===jobs[p.job]).map(s=>Math.max(0,(p.cooldowns[s.key]||0)-now()));art.hud(job,{t:sceneTime,health:hp,maxHP:p.maxHP,energy:p.energy,level:p.level,xp:clamp(p.xp/(p.level*100),0,1),xpPoints:p.xp,cooldowns:cd},{labels:true})}if(target&&!target.dead){$('target').classList.remove('hidden');$('target').innerHTML='<b>'+fmt(target.name)+'</b> · St. '+target.level+'<div class="meter"><i style="width:'+100*target.hp/target.max+'%"></i></div>'}else $('target').classList.add('hidden');let h=Math.floor(clock/60)%24,m=Math.floor(clock%60);$('clock').textContent=pad(h)+':'+pad(m);mapDraw(mapctx,220,220);nearest=nearestInteraction();$('prompt').classList.toggle('hidden',!nearest||dialogOpen||winOpen||lift||ritual);if(nearest)$('prompt').textContent='[E] '+nearest.name;if(liftDock&&!dialogOpen&&!winOpen&&!introState){let d=dockPositions[liftDock];if(Math.hypot(p.x-d.x,p.z-d.z)<4.4&&Math.abs(p.y-d.y)<1.6){$('prompt').classList.remove('hidden');$('prompt').textContent=dockInside()?(canRide()?(liftArmed?'Abfahrt in '+Math.max(0,2.5-liftWait).toFixed(1)+' s':'Gondel angekommen · Bitte aussteigen'):'Der Wächter muss dein Ritual freigeben.'):'Gondel · zu Fuß einsteigen'}}}
function closePanel(){
 if($('window').contains(document.activeElement))document.activeElement.blur();
 winOpen=false;
 $('window').classList.add('hidden');
 keys.clear();
}
function openPanel(type){if(!started||introState||dialogOpen)return;if(winOpen&&$('window').dataset.type===type&&type!=='inventory'){closePanel();return}winOpen=true;keys.clear();let win=$('window'),body=$('windowbody');win.dataset.type=type;win.classList.remove('hidden');let titles={character:'Charakter',inventory:'Inventar',quest:'Questbuch',chronicle:'Persönliche Chronik',emotes:'Gesten und Bewegungen',settings:'Einstellungen',worldmap:'Weltkarte'};$('windowtitle').textContent=titles[type];
 if(type==='character'){body.innerHTML='<div class="split"><div class="card"><div class="char-summary">'+(p.job===null?'':'<img src="sprites/'+jobs[p.job].replace(/ /g,'_')+'_Symbol.png" class="job-emblem">')+'<h2>'+fmt(p.name)+'</h2><p>'+fmt(p.title||'Noch kein Titel')+'</p></div><h3 style="color:'+jobColor()+'">'+(p.job===null?'Unkonvergiert':jobs[p.job])+' · Stufe '+p.level+'</h3><p>Vitalität: '+Math.round(p.hp)+' / '+p.maxHP+'</p><p>Energie: '+Math.round(p.energy)+' / 100</p><p>EP: '+p.xp+' / '+p.level*100+'</p><div class="equipgrid">'+[['helm','Kopf'],['chest','Brust'],['glove','Hände'],['legs','Beine'],['boots','Füße'],['weapon','Waffe']].map(([id,label])=>'<div class="equipSlot"><img src="sprites/Item_'+id+'.png"><span>'+label+'</span><small>'+fmt(id==='weapon'?p.weapon||'—':p.armor||'Zivil')+'</small></div>').join('')+'</div><label><input id="helmetToggle" type="checkbox" '+(p.helmet?'checked':'')+'> Kopfschutz anzeigen</label></div><div class="card"><h3>Jobfortschritt</h3>'+J.map((j,i)=>'<p style="color:'+j.color+'">'+fmt(j.name)+' · Stufe '+(p.job===i?p.level:p.levels[i]?.level||0)+'</p>').join('')+'<p class="small">Ausrüstung verändert die Werte, nicht die Fähigkeiten.</p></div></div>';$('helmetToggle').onchange=e=>{p.helmet=e.target.checked;save()}}
 if(type==='inventory'){body.innerHTML='<div class="card row"><b>⛁ '+p.coins+' Kronen</b><span>'+p.inventory.length+' Gegenstände</span><span class="small">Gegenstand anklicken zum Ausrüsten oder Verwenden.</span></div><div class="inventory">'+p.inventory.map((it,i)=>'<div class="item" data-item="'+i+'"><img src="sprites/Item_'+(it.kind==='armor'?'chest':it.kind==='weapon'?'weapon':it.kind==='potion'?'potion':'crystal')+'.png" onerror="this.src=\'sprites/Item_crystal.png\'"><div>'+fmt(it.name)+'</div><span class="small">'+(p.armor===it.id||p.weapon===it.id?'AUSGERÜSTET':(it.count||1)+'×')+'</span></div>').join('')+'</div>';body.querySelectorAll('[data-item]').forEach(el=>el.onclick=()=>equip(p.inventory[+el.dataset.item]))}
 if(type==='quest'){body.innerHTML=['main','side','job'].map(type=>'<h3 class="type-'+type+'">'+({main:'◆ Hauptquests',side:'● Nebenquests',job:'⬡ Jobquests'}[type])+'</h3>'+A.quests.quests.filter(q=>q.category===type).map(q=>'<div class="card"><h3>'+fmt(q.title)+'</h3><p>'+ (completed(q.id)?'✓ Abgeschlossen':!q.requires.every(completed)?'Noch nicht freigeschaltet':q.id==='S01'&&!p.flags.sideAccepted?'Verfügbar bei Schwester Elara':'Aktiv')+'</p>'+q.objectives.map(x=>'<p>• '+fmt(x)+'</p>').join('')+'</div>').join('')).join('')}
 if(type==='chronicle'){body.innerHTML='<div class="split"><div><h3>Errungenschaften und Titel</h3><div class="card">'+(p.titles.length?p.titles.map(t=>'<button class="titleSelect" data-value="'+fmt(t)+'">'+fmt(t)+(p.title===t?' ✓':'')+'</button> ').join(''):'Noch keine Titel verliehen.')+'</div><div class="card"><p>Älteste '+p.visited.length+' / 6</p><p>Quests '+p.done.length+' / '+A.quests.quests.length+'</p><p>Besiegte Gegner '+(p.flags.kills||0)+'</p></div></div><div><h3>Deine Geschichte</h3>'+p.chronicle.map(v=>'<div class="journal"><div class="small">'+fmt(v.time)+'</div>'+fmt(v.text)+'</div>').join('')+'</div></div>';body.querySelectorAll('.titleSelect').forEach(b=>b.onclick=()=>{p.title=b.dataset.value;note('Titel gewählt: '+p.title);closePanel();openPanel('chronicle')})}
 if(type==='emotes'){body.innerHTML='<div class="card"><h3>Emotes</h3><div class="row"><button data-emote="sit">Hinsetzen / aufstehen [X]</button><button data-emote="draw">Waffe ziehen / wegstecken [G]</button><button data-emote="walk">RP-Gehen [V]</button><button data-emote="pet">Begleiter streicheln [K]</button></div></div>';body.querySelectorAll('[data-emote]').forEach(b=>b.onclick=()=>{closePanel();emote(b.dataset.emote)})}
 if(type==='settings'){body.innerHTML='<div class="split"><div class="card"><h3>Ton und Steuerung</h3><label>Musik<input id="musvol" type="range" min="0" max="1" step=".05" value="'+musicVol+'"></label><label>Effekte<input id="sfxvol" type="range" min="0" max="1" step=".05" value="'+sfxVol+'"></label><label>Atmosphäre<input id="ambvol" type="range" min="0" max="1" step=".05" value="'+ambVol+'"></label><p>WASD · Maus ziehen: Kamera · Mausrad: Zoom · E: Interaktion · Tab: Ziel · T, 1–4, Q: Skills · Shift: Sprint · Leertaste: Springen · M/P: Reittier/Begleiter · H: Heiltrank.</p><button id="saveBtn">Spielstand speichern</button><button id="resetBtn">Neues Spiel</button></div><div class="card"><h3>Entwickler-Testmodus</h3><p>Der normale Spielstand ist auf Stufe 10 begrenzt. Der Testmodus erlaubt die Sichtprüfung der höheren Zonen, Bosse und Ausrüstung. Kein regulärer Questfortschritt nötig.</p><label><input type="checkbox" id="testmode" '+(previewMode?'checked':'')+'> Testmodus aktivieren</label><div id="testoptions" class="'+(previewMode?'':'hidden')+'"><div><strong>Spielzeit prüfen</strong><div class="buttonrow"><button data-time="360">Morgen</button> <button data-time="720">Mittag</button> <button data-time="1080">Abend</button> <button data-time="0">Nacht</button></div></div><label>Job<select id="testjob">'+jobs.map((j,i)=>'<option value="'+i+'" '+(p.job===i?'selected':'')+'>'+j+'</option>').join('')+'</select></label><label>Level<select id="testlvl">'+[1,5,10,15,20,25,30,35,40,45,50].map(i=>'<option>'+i+'</option>').join('')+'</select></label><button id="testequip">Job / Set testen</button><label>Allgemeine Ausrüstung<select id="teststyle"><option value="1">Nahkampf</option><option value="2">Fernkampf</option></select></label><button id="testgeneral">Allgemeines Set testen</button><label>Asset-Prüfplatz<select id="testAsset">'+Object.entries(C).filter(([id,a])=>!['Dungeons','Dungeon'].includes(a.category)).map(([id,a])=>'<option value="'+id+'">'+fmt(id+' · '+a.name)+'</option>').join('')+'</select></label><button id="assetCheck">Modell auf Prüfplatz ansehen</button><button id="assetRemove">Prüfobjekt entfernen</button><p>Reiseziele</p><div class="row">'+[['Asterion',0,-36],...Z.map((q,i)=>[q.name,...q.portal])].map(([n,x,z])=>'<button class="tele" data-x="'+x+'" data-z="'+z+'">'+fmt(n)+'</button>').join('')+'</div></div></div></div>';
 $('musvol').oninput=e=>{musicVol=+e.target.value;if(streams.music)streams.music.a.volume=streams.music.vol=musicVol};$('sfxvol').oninput=e=>sfxVol=+e.target.value;$('ambvol').oninput=e=>{ambVol=+e.target.value;if(streams.ambience)streams.ambience.a.volume=streams.ambience.vol=ambVol;if(streams.machine)streams.machine.a.volume=streams.machine.vol=machineVolume()};$('saveBtn').onclick=()=>{alertMsg(save()?'Spielstand gespeichert':'Speichern nicht verfügbar')};$('resetBtn').onclick=()=>{if(confirm('Lokalen Demo-Spielstand löschen und neu beginnen?')){try{localStorage.setItem('ARCANUM_V27_RESET','1');localStorage.removeItem('ARCANUM_V27');started=false;location.reload()}catch(e){alertMsg('Spielstand konnte nicht gelöscht werden')}}};$('testmode').onchange=e=>{previewMode=e.target.checked;if(!previewMode)assetTest=null; $('testoptions').classList.toggle('hidden',!previewMode);if(!previewMode){for(const level of Object.values(p.levels))if(level.level>10){level.level=10;level.xp=0}}if(!previewMode&&p.level>10){p.level=10;p.xp=0;p.maxHP=280;p.hp=p.maxHP;if(p.job!==null)setGear(jobGear('AR',10),jobGear('WA',10))}save()};$('testequip').onclick=()=>{if(!previewMode)return;clearCombat();p.cooldowns={};p.job=+$('testjob').value;p.chosen=p.job;p.level=+$('testlvl').value;p.maxHP=120+p.level*16;p.hp=p.maxHP;p.energy=100;let lv=p.level>=10?Math.floor(p.level/10)*10:1,a=jobGear('AR',lv),w=jobGear('WA',lv);addItem({id:a,name:jobs[p.job]+' Rüstung · St. '+lv,kind:'armor'});addItem({id:w,name:jobs[p.job]+' Waffe · St. '+lv,kind:'weapon'});setGear(a,w);closePanel();alertMsg('Testset · '+jobs[p.job]+' St. '+p.level)};$('assetCheck').onclick=()=>{if(!previewMode)return;let id=$('testAsset').value;if(!A.files.includes(id))return;let m=cat(id),dim=m.dimensions_m||[2,2,2],r=Math.max(...dim);if(dungeon)leaveDungeon();assetTest={id,x:P.assetTest[0],z:P.assetTest[1],y:terrain(...P.assetTest),rotation:0};p.x=P.assetTest[0];p.z=P.assetTest[1]-Math.max(5,Math.min(20,r*.65));p.y=terrain(p.x,p.z);camYaw=Math.PI;camDist=clamp(r*1.4,6,30);target=null;loadAsset(id,15).catch(()=>alertMsg('Modell konnte nicht geladen werden'));closePanel();alertMsg('Prüfplatz · '+m.name)};$('assetRemove').onclick=()=>{assetTest=null;closePanel()};$('testgeneral').onclick=()=>{if(!previewMode)return;let tier=[5,15,25,35,45].reduce((a,b)=>Math.abs(b-(+$('testlvl').value))<Math.abs(a-(+$('testlvl').value))?b:a);p.level=+$('testlvl').value;p.maxHP=120+p.level*16;p.hp=p.maxHP;let n=+$('teststyle').value||1;setGear('GR'+pad(n)+'_'+levelId(tier),'GW'+pad(n)+'_'+levelId(tier));closePanel()};body.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>{if(previewMode){clock=+b.dataset.time;updateHUD();closePanel()}});body.querySelectorAll('.tele').forEach(b=>b.onclick=()=>{if(!previewMode)return;if(dungeon)leaveDungeon();let qq=Z.find(q=>q.portal[0]===+b.dataset.x&&q.portal[1]===+b.dataset.z),aa=(qq?.portal_rotation??180)*Math.PI/180;p.x=+b.dataset.x+Math.sin(aa)*7;p.z=+b.dataset.z+Math.cos(aa)*7;p.y=terrain(p.x,p.z);clearCombat();zone=zoneAt(p.x,p.z);closePanel();updateAudio()})}
 if(type==='worldmap'){body.innerHTML='<canvas id="bigmap" class="worldmap" width="760" height="460"></canvas><div class="small">Asterion und die fünf Regionen · Portale in Gold · Haupt-/Neben-/Jobquestmarker in ihren jeweiligen Farben.</div>';mapDraw($('bigmap').getContext('2d'),760,460,true)}
}
function enterGame(saved=null){if(saved){Object.assign(p,saved);restoreTimers(saved);if(p.y>76&&Math.hypot(p.x,p.z)<34&&!saved.location){liftDock="top";liftTime=34.4;liftArmed=false}previewMode=!!saved.previewMode;pet=saved.pet||null;mount=!!saved.mount;delete p.location;if(saved.location?.returnPoint){Object.assign(p,saved.location.returnPoint)}else if(saved.location?.dungeon!=null){let z=Z[saved.location.dungeon];let aa=z.portal_rotation*Math.PI/180;p.x=z.portal[0]+Math.sin(aa)*7;p.z=z.portal[1]+Math.cos(aa)*7;p.y=terrain(p.x,p.z)}if(p.armor)loadAsset(p.armor,9).catch(()=>{});if(p.weapon)loadAsset(p.weapon,9).catch(()=>{})}else{p.name=$('playername').value.trim()||'Aren';p.appearance={face:+$('face').value,hair:+$('hair').value,skin:$('skin').value,hairColor:$('haircolor').value,eye:$('eyes').value,height:+$('height').value,width:+$('width').value,freckle:$('freckle').checked,scar:$('scar').checked,beard:$('beard').checked};p.x=L.spawn.position[0];p.z=L.spawn.position[1];p.y=L.spawn.bed_y}
 started=true;creation=false;$('creation').classList.add('hidden');document.querySelectorAll('.game').forEach(e=>e.classList.remove('hidden'));camYaw=.7;camElev=.52;camDist=7;zone=zoneAt(p.x,p.z);updateUI();updateAudio();if(!saved){note('Charakter erschaffen: '+p.name);intro()}else if(!completed('P00'))intro();else alertMsg('Willkommen zurück, '+p.name);save();
 // Schedule ahead only the immediate surroundings, not all models.
 for(let id of ['CITY_GROUND','WORLD_GROUND','TOWER','NH01','NN01','A03','A04','A05','A18'])loadAsset(id,8).catch(()=>{})
}
for(let id of ['face','hair','skin','haircolor','eyes','height','width','freckle','scar','beard'])$(id).oninput=()=>{p.appearance={face:+$('face').value,hair:+$('hair').value,skin:$('skin').value,hairColor:$('haircolor').value,eye:$('eyes').value,height:+$('height').value,width:+$('width').value,freckle:$('freckle').checked,scar:$('scar').checked,beard:$('beard').checked}};
$('start').onclick=()=>enterGame();let saved=null;try{saved=JSON.parse(localStorage.getItem('ARCANUM_V27'));if(!saved&&!localStorage.getItem('ARCANUM_V27_RESET')){let old=JSON.parse(localStorage.getItem('ARCANUM_V26')||localStorage.getItem('ARCANUM_V25'));if(old){let [x,z]=old.done?.includes('P00')?loc('NH01',0,9):L.spawn.position;saved={...old,x,z,y:old.done?.includes('P00')?terrain(x,z):L.spawn.bed_y,dy:0,location:null,pet:null,mount:false};if(!saved.done?.includes('P02')){saved.done=(saved.done||[]).filter(id=>id!=='P01');saved.visited=[];saved.job=null;saved.chosen=null;saved.flags={...saved.flags,guardianExam:false,crystalJob:null,ritualAllowed:false};}else saved.flags={...saved.flags,guardianExam:true};}}}catch(e){}if(saved){$('continue').disabled=true;$('continue').classList.remove('hidden');$('continue').onclick=()=>enterGame(saved)}

document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));document.querySelectorAll('[data-log]').forEach(b=>b.onclick=()=>{logMode=b.dataset.log;document.querySelectorAll('[data-log]').forEach(x=>x.classList.toggle('selected',x===b));renderLog()});$('closeWindow').onclick=closePanel;$('mapOpen').onclick=()=>openPanel('worldmap');$('zoomIn').onclick=()=>zoom=clamp(zoom+.16,.3,2);$('zoomOut').onclick=()=>zoom=clamp(zoom-.16,.3,2);
window.addEventListener('keydown',e=>{if((e.target.tagName==='INPUT'||e.target.tagName==='SELECT')&&!(winOpen&&e.key==='Escape'))return;let k=e.key.toLowerCase();if(['tab',' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(e.repeat)return;if(k==='escape'){if(introState==='bed')return;if(dialogOpen)closeDialog();else if(winOpen)closePanel();else openPanel('settings');return}if(creation||introState==='rise')return;if(dialogOpen){if(k==='e'||k==='enter'){e.preventDefault();dialogNext?.();}return}if(k==='c')return openPanel('character');if(k==='i')return openPanel('inventory');if(k==='j')return openPanel('quest');if(k==='l')return openPanel('chronicle');if(winOpen)return;if(k==='e')interact();else if(k==='tab')chooseTarget();else if(['t','1','2','3','4','q'].includes(k))useSkill(k.toUpperCase());else if(k==='x')emote('sit');else if(k==='g')emote('draw');else if(k==='v')emote('walk');else if(k==='k')emote('pet');else if(k==='m'){if(!p.flags.mountUnlocked)return alertMsg('Besuche den Eisenläuferhof.');if(!mount&&(dungeon||lift||ritual||Math.hypot(p.x,p.z)<35.8))return alertMsg('Hier sind keine Reittiere erlaubt.');mount=!mount;alertMsg(mount?'Eisenläufer gerufen':'Eisenläufer entlassen')}else if(k==='p'){if(!p.flags.petId)return alertMsg('Besuche das Begleiterhaus.');pet=pet?null:summonPet(p.flags.petId)}else if(k==='h')drinkPotion();else if(k===' '&&!sit&&!lift&&!ritual&&!introState){if(p.y>77&&Math.hypot(p.x,p.z+7.5)<5)ritualJump();else if(Math.abs(p.y-floorAt(p.x,p.z))<.25)p.dy=5.2}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();save()});
$('view').addEventListener('pointerdown',e=>{camDrag=[e.clientX,e.clientY,0];$('view').setPointerCapture(e.pointerId)});$('view').addEventListener('pointermove',e=>{if(camDrag){let dx=e.clientX-camDrag[0],dy=e.clientY-camDrag[1];camDrag[2]+=Math.abs(dx)+Math.abs(dy);if(creation)createYaw-=dx*.008;else{camYaw-=dx*.006;camElev=clamp(camElev+dy*.006,-.92,1.37)}camDrag[0]=e.clientX;camDrag[1]=e.clientY}});$('view').addEventListener('pointerup',e=>{if(camDrag&&camDrag[2]<5&&!creation&&!dialogOpen){let pool=currentEnemies().filter(o=>!o.dead&&dist(o,p)<36&&Math.abs(o.y-p.y)<4&&dungeonPathClear(p,o)).map(o=>({o,pt:project(o.x,o.y+o.h*.6,o.z)})).filter(v=>v.pt&&Math.hypot(v.pt[0]-e.clientX,v.pt[1]-e.clientY)<42).sort((a,b)=>dist(a.o,p)-dist(b.o,p));if(pool[0])target=pool[0].o}camDrag=null});$('view').onpointercancel=()=>camDrag=null;$('view').oncontextmenu=e=>e.preventDefault();$('view').addEventListener('wheel',e=>{e.preventDefault();if(creation)createDist=clamp(createDist*Math.exp(e.deltaY*.001),1.3,6);else camDist=clamp(camDist*Math.exp(e.deltaY*.001),2.1,33)},{passive:false});
function loop(ms){try{let dt=clamp((ms-last)/1000,0,.045);last=ms;sceneTime+=dt;clock=(clock+dt*.23)%1440;animTime+=dt;animHold=Math.max(0,animHold-dt);renderCount++;
 if(creation){drawCreation()}else{move(dt);if(cast){let f=now()-cast.start;$('castfill').style.width=clamp(100*f/cast.sk.duration,0,100)+'%';if(!cast.impact&&f>=cast.sk.impact){cast.impact=true;resolveSkill(cast.sk,cast.e)}if(f>=cast.sk.duration){cast=null;$('castbar').classList.add('hidden')}}
 if(!dialogOpen&&!winOpen&&!lift&&!ritual){if(!dungeon)updateCitizens(dt);for(let e of currentEnemies())if(dungeon||dist(e,p)<120)positionEnemy(e,dt);else e.aggro=false;if(dungeon&&!dungeon.legacy){for(let h of dungeon.meta.hazards||[]){let [x,y,z]=h.center_gltf;if(!dungeon.hooks.every(q=>q.on)&&Math.abs(p.x-x)<h.size_m[0]/2&&Math.abs(p.z-z)<h.size_m[1]/2&&Math.floor(sceneTime)%4<2){hurt(dt*(dungeon.i+1)*6)}}}if(p.job!==null&&currentEnemies().every(e=>!e.aggro||e.dead))p.hp=Math.min(p.maxHP,p.hp+dt*2)}
 for(let f of fields){if(f.kind==='danger'&&!f.hit&&now()>=f.end){f.hit=true;if(dangerHit(f)){hurt(f.dmg);if(f.poison)fields.push({kind:'poisonPlayer',x:f.x,z:f.z,y:f.y,r:f.r,color:'#90bd62',start:now(),end:now()+3,next:now()+1,dmg:f.dmg*.12});if(f.frost)p.flags.frozenUntil=now()+1.5}}if(f.kind==='poisonPlayer'&&now()>=f.next&&now()<f.end){f.next+=1;hurt(f.dmg)}if(f.kind==='dot'&&now()>=f.next&&now()<f.end){f.next+=1;for(let e of currentEnemies())if(!e.dead&&dist(f,e)<f.r&&Math.abs(e.y-f.y)<4&&dungeonPathClear(f,e))attackEnemy(e,f.dmg)}}fields=fields.filter(f=>now()<f.end+.05);nodes=nodes.filter(n=>now()<n.end);if(renderCount%5===0)updateHUD();if(renderCount%50===0)updateUI();if(renderCount%90===0&&!dungeon){updateAudio();let vol=machineVolume();if(vol>0){if(!streams.machine)fadeAudio('machine','ambience/generator.ogg',vol,1.2);else streams.machine.a.volume=streams.machine.vol=vol}else if(streams.machine){streams.machine.a.pause();streams.machine=null}}if(renderCount%25===0)prefetchWorld();saveTimer+=dt;if(saveTimer>12){save();saveTimer=0}drawWorld()}
 requestAnimationFrame(loop)}catch(e){console.error(e);$('fatal').classList.remove('hidden');$('fataltext').textContent=e.message}}
window.addEventListener('beforeunload',save);const bootAssets=['PLAYER','CITY_GROUND','NH01','NN01','TOWER','LIFT_DOCK'];let readyAssets=0;Promise.all(bootAssets.map((id,i)=>loadAsset(id,20-i).then(()=>{$('loading').textContent='Startszene wird geladen · '+(++readyAssets)+' / '+bootAssets.length}))).then(()=>{$('start').disabled=false;$('continue').disabled=false;$('loading').textContent='Charakter und Startszene bereit';window.ARC_READY=true}).catch(e=>{$('fatal').classList.remove('hidden');$('fataltext').textContent=e.message});requestAnimationFrame(loop);
window.ARC_TEST={get state(){return {started,creation,p,dungeon,zone,loaded:[...loaded.keys()],failures:[...failures.keys()],drawCalls,objects:objects.length,npcs:npcs.length,enemies:enemies.length}},start:()=>enterGame(),complete,showDialog,finishRitual,enterDungeon,loadAsset,useSkill,interact,openPanel,zoneAt,terrain,dungeonFloor,towerFloor,move};
