"use strict";
const $=id=>document.getElementById(id), clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), TAU=Math.PI*2, I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function mm(a,b){let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3];return o}
function trs(n){if(n.matrix)return new Float32Array(n.matrix);let [x,y,z,w]=n.rotation||[0,0,0,1],s=n.scale||[1,1,1],t=n.translation||[0,0,0],m=new Float32Array([1-2*y*y-2*z*z,2*x*y+2*w*z,2*x*z-2*w*y,0,2*x*y-2*w*z,1-2*x*x-2*z*z,2*y*z+2*w*x,0,2*x*z+2*w*y,2*y*z-2*w*x,1-2*x*x-2*y*y,0,...t,1]);for(let c=0;c<3;c++)for(let r=0;r<3;r++)m[c*4+r]*=s[c];return m}
function model(x,y,z,a=0,s=1,sx=s,sy=s){let c=Math.cos(a),d=Math.sin(a);return new Float32Array([c*sx,0,-d*sx,0,0,sy,0,0,d*s,0,c*s,0,x,y,z,1])}
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,b)=>a.map(x=>x*b),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/Math.max(.000001,Math.hypot(...a)));
function look(e,t){let z=norm(sub(e,t)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])}
function perspective(f,a,n,F){let q=1/Math.tan(f/2);return new Float32Array([q/a,0,0,0,0,q,0,0,0,0,(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0])}
function linear(h){let s=h.replace('#','');return [0,2,4].map(i=>{let x=parseInt(s.slice(i,i+2),16)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).concat(1)}
const gl=$('view').getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL2 fehlt – bitte in einem aktuellen Desktop-Browser öffnen.');
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
let vs=`#version 300 es
precision highp float;layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;layout(location=2) in vec2 uv0;layout(location=3) in vec4 joints;layout(location=4) in vec4 weight;layout(location=5) in vec4 vertColor;layout(location=6) in mat4 instanceModel;
uniform mat4 vp,model,bones[40];uniform vec3 posOff,posScale;uniform vec2 uvOff,uvScale;uniform int skin,hasColor,instanced;out vec3 p,n;out vec2 uv;out vec4 vc;
void main(){mat4 sk=mat4(1.);if(skin==1){sk=bones[int(joints.x)]*weight.x+bones[int(joints.y)]*weight.y+bones[int(joints.z)]*weight.z+bones[int(joints.w)]*weight.w;}mat4 M=instanced==1?instanceModel:model;vec4 q=M*sk*vec4(pos*posScale+posOff,1.);p=q.xyz;n=mat3(M*sk)*normal;uv=uv0*uvScale+uvOff;vc=hasColor==1?vertColor:vec4(1.);gl_Position=vp*q;}`;
let fs=`#version 300 es
precision highp float;in vec3 p,n;in vec2 uv;in vec4 vc;out vec4 color;uniform vec4 base;uniform vec3 emissive,eye,fogColor,lightDir,lightTint;uniform float lightPower,metal,rough,fade,fogStart,fogEnd,ambient,glow;uniform sampler2D tex,ntex;uniform int hasTex,hasN,alphaMode,groundKind;uniform float alphaCut,fogStrength,distanceLimit,assetReveal;
float hash2(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
float grain(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec4 texel=hasTex==1?texture(tex,uv):vec4(1.);float A=base.a*texel.a*vc.a;if(alphaMode==1&&A<alphaCut)discard;if(hasN==1){vec3 a=dFdx(p),b=dFdy(p);vec2 u=dFdx(uv),v=dFdy(uv);vec3 T=a*v.y-b*u.y,B=-a*v.x+b*u.x;float k=max(dot(T,T),dot(B,B));if(k>.00001){vec3 nm=texture(ntex,uv).xyz*2.-1.;N=normalize(mat3(T*inversesqrt(k),B*inversesqrt(k),N)*nm);}}
if(groundKind>0){
 vec2 q=p.xz;float cover=clamp((texel.a-.251)/.749,0.,1.);// Cathedral forecourt and its two relocated shop approaches use the same stone paving as the city roads.
 if(groundKind==1){
  float plaza=min(min(q.x+68.2,-41.8-q.x),min(q.y-3.,16.58-q.y));
  float approach1=min(.98-abs(q.x+61.),min(q.y+7.,.15-q.y));
  float approach2=min(.98-abs(q.y+20.),min(q.x+86.7,-81.8-q.x));
  cover=max(cover,smoothstep(-.18,.18,max(plaza,max(approach1,approach2))));
 }
 float ro=smoothstep(.25,.78,cover),edge=smoothstep(.10,.45,cover)*(1.-smoothstep(.55,.92,cover));
 float lod=max(length(dFdx(q)),length(dFdy(q)));float fine=1.-smoothstep(.045,.25,lod);
 float fleck=(grain(q*22.)-.5)*.16*fine+(grain(q*4.7)-.5)*.14+(grain(q*.48)-.5)*.09;
 vec3 earth=texel.rgb*(1.+fleck)+vec3(.014,.018,.007)*(grain(q*3.1)-.5);
 bool urban=groundKind==1&&max(abs(q.x),abs(q.y))<100.&&abs(q.x)+abs(q.y)<182.;
 vec3 paved=texel.rgb*(1.+fleck*.8);
 if(urban){
  float row=floor(q.y/.44);vec2 cell=vec2(q.x/.76+mod(row,2.)*.5,q.y/.44);
  vec2 local=fract(cell);vec2 idx=floor(cell);float rv=hash2(idx);
  vec2 v=vec2(min(local.x,1.-local.x)*.76,min(local.y,1.-local.y)*.44);
  float distB=min(v.x,v.y)+(grain(q*18.)-.5)*.014;float aa=max(.006,lod*.65);
  float grout=1.-smoothstep(.017-aa,.022+aa,distB);
  vec3 stone=mix(vec3(.39,.375,.34),vec3(.64,.60,.51),rv);
  stone*=1.+fleck*.7;stone=mix(stone,vec3(.235,.22,.195),grout*(1.-smoothstep(.16,.52,lod)));
  float rim=(smoothstep(.02,.045,distB)-smoothstep(.045,.09,distB))*.07;
  paved=mix(stone+rim,texel.rgb,smoothstep(.20,.9,lod)*.57);
  paved=mix(paved,vec3(.34,.33,.30)*(1.+fleck),edge*.65);
 }else{
  float pebble=smoothstep(.67,.92,grain(q*12.))*fine;
  paved=texel.rgb*(1.+fleck*.9)+vec3(.09,.07,.04)*pebble;
 }
 texel.rgb=mix(earth,paved,ro);
 // Gradient relief adds small surface shadows without stacking any extra polygons.
 float bump=(grain(q*17.)-.5)*.085*fine;texel.rgb*=1.+bump;
}
vec3 al=base.rgb*pow(clamp(texel.rgb,0.,1.),vec3(2.2))*vc.rgb;vec3 L=normalize(lightDir),V=normalize(eye-p),H=normalize(L+V);float d=max(dot(N,L),0.),spec=pow(max(dot(N,H),0.),mix(100.,7.,rough))*d;vec3 rim=vec3(.13,.21,.31)*max(dot(N,normalize(vec3(.65,.30,-.75))),0.);vec3 c=al*(vec3(.29,.34,.39)*ambient+lightTint*d*lightPower*(1.-metal*.55)+rim)+mix(vec3(.04),al,metal)*spec*2.9*lightPower+emissive*glow;c=c/(1.+.65*c);c=pow(max(c,vec3(0.)),vec3(1./2.2));float dd=length(eye-p);
 float edge=distanceLimit>0.?smoothstep(distanceLimit*.70,distanceLimit,dd):0.;
 // Stable screen-door coverage gives opaque meshes a smooth fade without sorting/depth artifacts.
 // The geometry is already tinted into the mist when coverage starts to diminish.
 float coverage=(1.-smoothstep(.35,1.,edge))*assetReveal;
 if(coverage<=0.)discard;
 if(coverage<1. && hash2(floor(gl_FragCoord.xy))>coverage)discard;
 float f=max(smoothstep(fogStart,fogEnd,dd)*fogStrength,max(edge*.82,(1.-assetReveal)*.72));
 color=vec4(mix(c,fogColor,f),alphaMode==2?A*fade:fade);}`;
let pg=gl.createProgram();gl.attachShader(pg,shader(gl.VERTEX_SHADER,vs));gl.attachShader(pg,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));const U={};for(let k of ['vp','model','bones[0]','skin','base','emissive','eye','metal','rough','tex','ntex','hasTex','hasN','hasColor','alphaMode','alphaCut','fade','fogStart','fogEnd','fogColor','fogStrength','distanceLimit','assetReveal','lightDir','lightTint','lightPower','ambient','glow','posOff','posScale','uvOff','uvScale','instanced','groundKind'])U[k]=gl.getUniformLocation(pg,k);
// A single camera-centered sky pass. Sun and moon are world directions rather
// than screen-space sprites, and all weather detail stays fixed in the sky.
let skyVS=`#version 300 es
precision highp float;out vec2 screen;
void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);screen=q*2.-1.;gl_Position=vec4(screen,1.,1.);}`;
let skyFS=`#version 300 es
precision highp float;in vec2 screen;out vec4 color;
uniform vec3 forward,right,up,sun,moon,horizon;uniform float ratio,day,twilight,time;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){return n(p)*.53+n(p*2.04+17.)*.26+n(p*4.11-3.)*.14+n(p*8.2)*.07;}
void main(){
 vec3 ray=normalize(forward+right*(screen.x*ratio*.434)+up*(screen.y*.434));float elevation=max(0.,ray.y);
 vec3 nightTop=vec3(.018,.026,.067),dayTop=vec3(.15,.35,.57),zenith=mix(nightTop,dayTop,day);
 vec3 col=mix(horizon,zenith,smoothstep(-.015,.82,ray.y));
 float sd=dot(ray,sun),md=dot(ray,moon);
 float horizonWarm=twilight*pow(max(0.,sd),5.)*(1.-smoothstep(.05,.7,elevation));
 col=mix(col,vec3(.79,.31,.14),horizonWarm*.73);
 col+=vec3(.55,.28,.10)*pow(max(sd,0.),24.)*day*.16;
 // Stars are tied to spherical longitude/latitude, not the camera.
 vec2 uv=vec2(atan(ray.z,ray.x)/6.2831853+.5,asin(clamp(ray.y,-1.,1.))/3.1415926+.5);
 vec2 cell=uv*vec2(640.,320.);vec2 id=floor(cell),f=fract(cell);float hv=h(id);
 vec2 center=vec2(h(id+19.),h(id-2.));float dd=length(f-center);
 float stars=(1.-smoothstep(.032,.15,dd))*step(.984,hv)*(1.-day)*smoothstep(.01,.24,ray.y);
 col+=stars*mix(vec3(.67,.78,1.),vec3(1.,.89,.65),h(id+7.))*(.45+.55*h(id+3.));
 // Fine layered high clouds, with smooth horizon fade and warm evening rims.
 vec2 plane=ray.xz/(max(.08,ray.y)+.23)*2.7+vec2(time*.016,time*.008);
 float c=cloud(plane),wisps=cloud(plane*.57+vec2(13.2,7.));
 float coverage=smoothstep(.48,.69,c*.79+wisps*.21)*smoothstep(.025,.19,ray.y);
 vec3 cloudColor=mix(vec3(.10,.12,.20),vec3(.81,.87,.91),day);
 cloudColor=mix(cloudColor,vec3(.64,.31,.19),horizonWarm*.62);
 col=mix(col,cloudColor,coverage*(.26+.53*day));
 // Sun disc and bloom. Fade out as the sun passes below the skyline.
 float vis=smoothstep(-.035,.035,sun.y)*smoothstep(-.02,.012,ray.y);
 float solar=smoothstep(.99955,.99983,sd)*vis;
 float halo=pow(max(sd,0.),160.)*.30*vis;
 col+=vec3(1.,.70,.31)*halo;col=mix(col,vec3(1.,.92,.69),solar);
 // Visible lunar disc with two-tone maria and a fixed crescent shadow.
 float mvis=smoothstep(-.035,.035,moon.y)*smoothstep(-.01,.025,ray.y);
 float disc=smoothstep(.99948,.99972,md)*mvis;
 vec3 east=normalize(cross(vec3(0,1,0),moon));vec3 north=cross(moon,east);vec2 mp=vec2(dot(ray,east),dot(ray,north))/.032;
 float maria=cloud(mp*4.+19.);float phaseMask=smoothstep(-.72,-.55,mp.x+sqrt(max(0.,1.-dot(mp,mp)))*.25);
 vec3 moonColor=mix(vec3(.54,.61,.72),vec3(.88,.91,.96),maria);
 col+=vec3(.22,.30,.52)*pow(max(md,0.),260.)*.18*mvis;
 col=mix(col,moonColor,disc*phaseMask*.95);
 color=vec4(clamp(col,0.,1.),1.);
}`;
let skyProgram=gl.createProgram();gl.attachShader(skyProgram,shader(gl.VERTEX_SHADER,skyVS));gl.attachShader(skyProgram,shader(gl.FRAGMENT_SHADER,skyFS));gl.linkProgram(skyProgram);if(!gl.getProgramParameter(skyProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(skyProgram));
const SKY={};for(let k of ['forward','right','up','sun','moon','horizon','ratio','day','twilight','time'])SKY[k]=gl.getUniformLocation(skyProgram,k);const skyVAO=gl.createVertexArray();
function sunState(minutes){let angle=(minutes/1440-.25)*TAU,sun=norm([Math.cos(angle),Math.sin(angle)*.97,.21]),moon=mul(sun,-1),v=clamp((sun[1]+.12)/.36,0,1),day=v*v*(3-2*v),twilight=Math.exp(-Math.pow(sun[1]/.17,2));return {sun,moon,day,twilight,time:minutes/60};}
function drawSky(state,horizon,ratio){gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.useProgram(skyProgram);gl.bindVertexArray(skyVAO);for(let [k,v] of Object.entries({forward:viewDir,right:viewRight,up:viewUp,sun:state.sun,moon:state.moon,horizon}))gl.uniform3fv(SKY[k],v);gl.uniform1f(SKY.ratio,ratio);gl.uniform1f(SKY.day,state.day);gl.uniform1f(SKY.twilight,state.twilight);gl.uniform1f(SKY.time,state.time);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);}
const comps={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},types={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const assetIds=new Set(ARC.files);
const loaded=new Map(),pending=new Map(),queue=[], failures=new Map();let busy=0;
function loadAsset(id,priority=0){if(loaded.has(id))return Promise.resolve(loaded.get(id));if(pending.has(id)){
 const item=queue.find(q=>q.id===id);
 if(item&&item.priority<priority){item.priority=priority;queue.sort((a,b)=>b.priority-a.priority)}
 return pending.get(id).promise;
}if(failures.has(id))return Promise.reject(failures.get(id));if(!assetIds.has(id))return Promise.reject(Error('Unbekanntes Modell '+id));let res,rej,promise=new Promise((a,b)=>{res=a;rej=b});pending.set(id,{promise,res,rej});queue.push({id,priority});queue.sort((a,b)=>b.priority-a.priority);pump();return promise}
function pump(){while(busy<3&&queue.length){let {id}=queue.shift();busy++;let s=document.createElement('script');s.src='models/'+id+'.js';s.async=true;s.onerror=()=>{fail(id,Error('Modell fehlt: '+id));s.remove()};s.onload=()=>s.remove();document.head.append(s)}}
function fail(id,e){console.error(id,e);failures.set(id,e);let p=pending.get(id);pending.delete(id);busy--;p?.rej(e);pump()}
window.ARC_DATA=async(id,s)=>{try{let binary=atob(s),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);let buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),v=new DataView(buf);if(v.getUint32(0,true)!==0x46546c67)throw Error('GLB ungültig');let n=v.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n))),bin=new Uint8Array(buf,28+n);let a=new Asset(g,bin);a.readyAt=performance.now();loaded.set(id,a);let p=pending.get(id);pending.delete(id);busy--;p?.res(a);pump()}catch(e){fail(id,e)}};
const anisotropy=gl.getExtension("EXT_texture_filter_anisotropic");
const filterLimit=anisotropy?Math.min(8,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1):1;
// All materials use the same WebGL sampler settings. Compare the complete
// encoded image before sharing a texture across independent GLB packages.
const sharedTextures=new Map();
function sameBytes(a,b){
 if(a.length!==b.length)return false;
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
 return true;
}
function textureForImage(bytes,mime){
 const key=mime+':'+bytes.length;
 const bucket=sharedTextures.get(key)||[];
 for(const entry of bucket)if(sameBytes(entry.bytes,bytes))return entry.texture;
 const texture=gl.createTexture();
 bucket.push({bytes,texture});
 sharedTextures.set(key,bucket);
 gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([180,180,180,255]));
 const url=URL.createObjectURL(new Blob([bytes],{type:mime})),img=new Image();
 img.onload=()=>{
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  if(anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,filterLimit);
  URL.revokeObjectURL(url);
 };
 img.onerror=()=>{URL.revokeObjectURL(url);console.error('Textur konnte nicht geladen werden',key)};
 img.src=url;
 return texture;
}
class Asset{
 constructor(g,bin){this.g=g;this.bin=bin;this.buffers=new Map();this.tex=new Map();this.prims=new Map();this.cpu=new Map();this.names=new Map(g.nodes.map((n,i)=>[n.name,i]));this.parents=new Map();g.nodes.forEach((n,i)=>{for(let c of n.children||[])this.parents.set(c,i)});this.base=g.nodes.map(trs);this.world=this.pose(null,0);this.items=[];let stack=g.scenes[g.scene||0].nodes.slice();while(stack.length){let i=stack.pop(),n=g.nodes[i];if(n.mesh!==undefined)this.items.push(i);stack.push(...(n.children||[]))}this.anims=new Map((g.animations||[]).map(a=>[a.name,a]));}
 raw(i){if(this.cpu.has(i))return this.cpu.get(i);let a=this.g.accessors[i],v=this.g.bufferViews[a.bufferView],T=types[a.componentType],n=comps[a.type],off=(v.byteOffset||0)+(a.byteOffset||0),r=new T(this.bin.buffer,this.bin.byteOffset+off,a.count*n);this.cpu.set(i,r);return r}
 buffer(i,t){let key=i+':'+t;if(this.buffers.has(key))return this.buffers.get(key);let v=this.g.bufferViews[i],b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,this.bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),gl.STATIC_DRAW);this.buffers.set(key,b);return b}
 texture(i){
  if(i==null)return null;
  if(!this.tex.has(i)){
   const image=this.g.images[this.g.textures[i].source],view=this.g.bufferViews[image.bufferView];
   const offset=view.byteOffset||0;
   this.tex.set(i,textureForImage(this.bin.subarray(offset,offset+view.byteLength),image.mimeType));
  }
  return this.tex.get(i);
 }
 primitive(q){if(this.prims.has(q))return this.prims.get(q);let g=this.g,vao=gl.createVertexArray();gl.bindVertexArray(vao);for(let [k,slot,n] of [['POSITION',0,3],['NORMAL',1,3],['TEXCOORD_0',2,2],['JOINTS_0',3,4],['WEIGHTS_0',4,4],['COLOR_0',5,4]]){if(q.attributes[k]==null)continue;let a=g.accessors[q.attributes[k]],v=g.bufferViews[a.bufferView];gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer(a.bufferView,gl.ARRAY_BUFFER));gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,comps[a.type],a.componentType,!!a.normalized,v.byteStride||0,a.byteOffset||0)}let a=g.accessors[q.indices];gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.buffer(a.bufferView,gl.ELEMENT_ARRAY_BUFFER));let m=g.materials?.[q.material]||{},p=m.pbrMetallicRoughness||{},o={vao,type:a.componentType,count:a.count,offset:a.byteOffset||0,base:p.baseColorFactor||[1,1,1,1],em:(m.emissiveFactor||[0,0,0]).map(x=>x*(m.extensions?.KHR_materials_emissive_strength?.emissiveStrength||1)),metal:p.metallicFactor??0,rough:p.roughnessFactor??.6,t:this.texture(p.baseColorTexture?.index),nt:this.texture(m.normalTexture?.index),name:m.name||'',alpha:m.alphaMode==='BLEND'?2:m.alphaMode==='MASK'?1:0,cut:m.alphaCutoff??.5,vc:q.attributes.COLOR_0!=null,po:g.accessors[q.attributes.POSITION].extras?.arcOffset||[0,0,0],ps:g.accessors[q.attributes.POSITION].extras?.arcScale||[1,1,1],uo:g.accessors[q.attributes.TEXCOORD_0]?.extras?.arcOffset||[0,0],us:g.accessors[q.attributes.TEXCOORD_0]?.extras?.arcScale||[1,1]};this.prims.set(q,o);return o}
 duration(a){if(!a)return 0;return a.extras?.duration||Math.max(...a.samplers.map(s=>{let t=this.raw(s.input);return t[t.length-1]}))}
 pose(anim,t,extra=null,overrides=null){let g=this.g,local=new Map();for(let [a,time] of [[anim,t],...(extra?[extra]:[])])if(a){for(let ch of a.channels){let s=a.samplers[ch.sampler],ts=this.raw(s.input),vv=this.raw(s.output),n=comps[g.accessors[s.output].type],lo=0,hi=ts.length-1;if(time<=ts[0])hi=0;else if(time>=ts[hi])lo=hi;else while(hi-lo>1){let m=(hi+lo)>>1;if(ts[m]<=time)lo=m;else hi=m}let f=lo===hi?0:clamp((time-ts[lo])/(ts[hi]-ts[lo]),0,1),v=[],sg=1;if(n===4){let d=0;for(let k=0;k<n;k++)d+=vv[lo*n+k]*vv[hi*n+k];if(d<0)sg=-1}for(let k=0;k<n;k++)v.push(vv[lo*n+k]*(1-f)+vv[hi*n+k]*sg*f);if(n===4)v=norm(v);let id=ch.target.node,x=local.get(id)||{...g.nodes[id]};x[ch.target.path]=v;local.set(id,x)}}
 if(overrides)for(let [name,change] of Object.entries(overrides)){let i=this.names.get(name);if(i!==undefined)local.set(i,{...g.nodes[i],...(local.get(i)||{}),...change})}
 let worlds=new Array(g.nodes.length);const walk=(i)=>{if(worlds[i])return worlds[i];let pa=this.parents.get(i),m=local.has(i)?trs(local.get(i)):this.base[i];return worlds[i]=pa===undefined?m:mm(walk(pa),m)};for(let i=0;i<g.nodes.length;i++)walk(i);return worlds}
 bonePose(world){let skin=this.g.skins?.[0];let b=new Float32Array(40*16);if(!skin)return b;let ib=this.raw(skin.inverseBindMatrices);for(let [j,i] of skin.joints.entries())b.set(mm(world[i],ib.subarray(j*16,j*16+16)),j*16);return b}
 drawBatch(roots,opt={}){if(roots.length===1){this.draw(roots[0],opt);return}let all=new Float32Array(roots.length*16);for(let i of this.items){let n=this.g.nodes[i];if(n.mesh===undefined)continue;for(let j=0;j<roots.length;j++)all.set(mm(roots[j],this.world[i]),j*16);for(let q of this.g.meshes[n.mesh].primitives){let p=this.primitive(q);if(p.alpha===2){gl.enable(gl.BLEND);gl.depthMask(false)}renderPrim(p,I(),false,opt,n,all);if(p.alpha===2){gl.depthMask(true);gl.disable(gl.BLEND)}}}}
 draw(root,opt={}){let w=opt.world||this.world,ids=opt.ids||this.items,blend=[];for(let i of ids){let n=this.g.nodes[i];if(n.mesh===undefined||opt.hide?.(n))continue;let m=opt.matrix?.(n,i)||mm(root,w[i]);let skin=opt.bones&&n.skin!==undefined;for(let q of this.g.meshes[n.mesh].primitives){let p=this.primitive(q);if(p.alpha===2)blend.push([p,m,skin,n]);else renderPrim(p,m,skin,opt,n)}}if(blend.length){gl.enable(gl.BLEND);gl.depthMask(false);for(let [p,m,skin,n] of blend)renderPrim(p,m,skin,opt,n);gl.depthMask(true);gl.disable(gl.BLEND)}}
}
let lastBones=null,drawCalls=0,instanceBuffer=gl.createBuffer();
function renderPrim(p,m,skin,opt,n,instances=null){gl.uniform1i(U.instanced,instances?1:0);gl.uniform1i(U.groundKind,p.name==="City_streets"?1:p.name==="Compact_world_terrain"?2:0);gl.uniformMatrix4fv(U.model,false,m);gl.uniform3fv(U.posOff,p.po);gl.uniform3fv(U.posScale,p.ps);gl.uniform2fv(U.uvOff,p.uo);gl.uniform2fv(U.uvScale,p.us);gl.uniform1i(U.skin,skin?1:0);if(skin&&lastBones!==opt.bones){gl.uniformMatrix4fv(U['bones[0]'],false,opt.bones);lastBones=opt.bones}gl.uniform4fv(U.base,opt.tint?.(p,n)||p.base);gl.uniform3fv(U.emissive,p.em);gl.uniform1f(U.metal,p.metal);gl.uniform1f(U.rough,p.rough);gl.uniform1f(U.glow,opt.glow??1);gl.uniform1f(U.fade,1);gl.uniform1f(U.fogStrength,opt.fogStrength??1);gl.uniform1f(U.distanceLimit,opt.distanceLimit??0);gl.uniform1f(U.assetReveal,opt.assetReveal??1);gl.uniform1i(U.hasTex,p.t?1:0);gl.uniform1i(U.hasN,p.nt?1:0);gl.uniform1i(U.hasColor,p.vc?1:0);gl.uniform1i(U.alphaMode,p.alpha);gl.uniform1f(U.alphaCut,p.cut);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,p.t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,p.nt);gl.bindVertexArray(p.vao);if(instances){gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);gl.bufferData(gl.ARRAY_BUFFER,instances,gl.DYNAMIC_DRAW);for(let j=0;j<4;j++){gl.enableVertexAttribArray(6+j);gl.vertexAttribPointer(6+j,4,gl.FLOAT,false,64,j*16);gl.vertexAttribDivisor(6+j,1)}gl.drawElementsInstanced(gl.TRIANGLES,p.count,p.type,p.offset,instances.length/16);for(let j=0;j<4;j++){gl.disableVertexAttribArray(6+j);gl.vertexAttribDivisor(6+j,0)}}else gl.drawElements(gl.TRIANGLES,p.count,p.type,p.offset);drawCalls++}
function drawAsset(id,m,opt={}){let a=loaded.get(id);if(!a){if(!pending.has(id)&&!failures.has(id))loadAsset(id,opt.priority||0).catch(()=>{});return null}if(opt.distanceLimit>0)opt.assetReveal=assetReveal(a);a.draw(m,opt);return a}
function assetReveal(a){return a.readyAt===undefined?1:clamp((performance.now()-a.readyAt)/800,0,1)}
let VP=I(),eye=[0,0,0],viewDir=[0,0,-1],viewRight=[1,0,0],viewUp=[0,1,0],aspect=1;
function visibleSphere(o){let r=Math.max(o.w||1,o.d||1,o.h||1)*.62+1,delta=[o.x-eye[0],(o.y||0)+(o.h||1)*.5-eye[1],o.z-eye[2]],f=dot(delta,viewDir);if(f < -r)return false;let h=Math.abs(dot(delta,viewRight)),v=Math.abs(dot(delta,viewUp));return h<=Math.max(0,f)*.47*aspect+r*1.2&&v<=Math.max(0,f)*.47+r*1.2;}
function frameBegin(ee,target,fog=[.18,.24,.27],end=350,amb=1,skyClock=null){eye=ee;viewDir=norm(sub(target,ee));viewRight=norm(cross(viewDir,[0,1,0]));viewUp=norm(cross(viewRight,viewDir));let canvas=$('view'),ratio=Math.min(1.35,devicePixelRatio||1),w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}aspect=w/Math.max(1,h);VP=mm(perspective(.82,w/Math.max(1,h),.08,2400),look(eye,target));gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);let celestial=skyClock===null?null:sunState(skyClock);if(celestial){let d=celestial.day;fog=fog.map((v,i)=>v*(.31+.69*d)+[.012,.015,.035][i]*(1-d));amb*=.36+.64*d;}gl.clearColor(...fog,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(celestial)drawSky(celestial,fog,aspect);gl.useProgram(pg);gl.uniformMatrix4fv(U.vp,false,VP);gl.uniform3fv(U.eye,eye);gl.uniform3fv(U.fogColor,fog);gl.uniform3fv(U.lightDir,celestial?(celestial.sun[1]>-.015?celestial.sun:celestial.moon):[-.5,.9,.45]);gl.uniform3fv(U.lightTint,celestial?[.54+.61*celestial.day,.72+.22*celestial.day,1.08-.32*celestial.day]:[1.15,.94,.76]);gl.uniform1f(U.lightPower,celestial?(.18+.82*celestial.day):1);gl.uniform1f(U.fogStart,end*(celestial?.28:.34));gl.uniform1f(U.fogEnd,end);gl.uniform1f(U.ambient,amb);gl.uniform1i(U.tex,0);gl.uniform1i(U.ntex,1);lastBones=null;drawCalls=0}
function project(x,y,z){let m=VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<.1)return null;let xx=(m[0]*x+m[4]*y+m[8]*z+m[12])/w,yy=(m[1]*x+m[5]*y+m[9]*z+m[13])/w;if(Math.abs(xx)>1.2||Math.abs(yy)>1.2)return null;return [(xx*.5+.5)*$('view').clientWidth,(-yy*.5+.5)*$('view').clientHeight]}
