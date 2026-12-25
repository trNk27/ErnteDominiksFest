/* Chunks auf dem Bildschirm: verteilt Vernetzungsauftraege an Worker (naechste zuerst, Aenderungen
   vor allem anderen), haelt die Netze und ihre Materialien. Faellt der Worker aus, rechnet der Hauptfaden. */
import * as THREE from '../../vendor/three.module.min.js';
import {U,SKY,HASH,LIGHT,OUT} from './glsl.js';
import {paintAtlas,NTILE,TILE} from './tiles.js';
import {meshChunk} from './mesher.js';
import {farMesh,tintMap} from './farmesh.js';
import {H,HALF} from '../../shared/world.js';
import {BLOCKS,B} from '../../shared/data/blocks.js';
const UNPACK=`
attribute uvec2 aD; uniform float uTime,uSway;
vec3 sway(vec3 w,float k){ float t=uTime*1.7; float g=sin(w.x*.35+w.z*.27+t*.8)*.5+.5; return vec3(sin(t+w.x*.9+w.y*.6+w.z*.35),sin(t*1.3+w.x*.7+w.z*.8)*.4,cos(t*.9+w.z*.95+w.y*.5+w.x*.3))*k*(.4+g*.9)*uSway; }
void unpack(out vec3 p,out vec3 w,out uint nI,out uint b){ uint a=aD.x; b=aD.y; p=vec3(float(a&511u),float((a>>9)&2047u),float((a>>20)&511u))/16.; nI=a>>29; w=(modelMatrix*vec4(p,1.)).xyz; }
vec3 bend(vec3 w,uint nI,uint b){ uint s=(b>>24)&3u; if(s==0u) return w; if(s==1u) return w+sway(w,.045); return ((b>>23)&1u)==1u?w+sway(floor(w),.13)*vec3(1,.2,1):w; }`;
const NRM=`const vec3 NR[8]=vec3[8](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1),vec3(0,1,0),vec3(0,1,0));`;
const VERT=UNPACK+NRM+`
varying vec3 vW,vO; varying vec2 vUv; varying vec3 vL; flat varying uint vB; flat varying uint vN;
void main(){ vec3 p,w; uint nI,b; unpack(p,w,nI,b); vO=w; w=bend(w,nI,b); vW=w; vB=b; vN=nI; vUv=vec2(float((b>>22)&1u),1.-float((b>>23)&1u));
  float a=float((b>>20)&3u); vL=vec3(float((b>>10)&31u)/31.,float((b>>15)&31u)/31.,a>2.5?1.:a>1.5?.80:a>.5?.62:.46); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const FRAG=`
precision highp sampler2DArray;
varying vec3 vW,vO; varying vec2 vUv; varying vec3 vL; flat varying uint vB; flat varying uint vN;
uniform sampler2DArray uAtlas; uniform sampler2D uTint,uFace;`+NRM+SKY+HASH+LIGHT+`
void main(){
  if(vW.y<uClip) discard;
  vec3 n=NR[vN]; vec2 base; ivec3 cell;
  #ifdef CUT
  if(vN>=6u){ base=vUv; cell=ivec3(floor(vO+vec3(0.,.3,0.)))/ (vN==7u?1:1); } else
  #endif
  { base=vN<2u?vec2(vN==0u?-vO.z:vO.z,-vO.y):vN<4u?vec2(vO.x,vO.z):vec2(vN==4u?vO.x:-vO.x,-vO.y); cell=ivec3(floor(vO-n*.02)); }
  uint h=hs(cell), lay=(vB&255u)+(h&((1u<<((vB>>8)&3u))-1u));
  vec2 dx=dFdx(base),dy=dFdy(base),uv=base;
  if((vB>>31)==1u&&(vN==2u||vN==3u)){ uint r=(h>>7)&3u; if(r==1u){ uv=vec2(-uv.y,uv.x); dx=vec2(-dx.y,dx.x); dy=vec2(-dy.y,dy.x); } else if(r==2u){ uv=-uv; } else if(r==3u){ uv=vec2(uv.y,-uv.x); dx=vec2(dx.y,-dx.x); dy=vec2(dy.y,-dy.x); } }
  uint glow=(vB>>28)&3u; float T=uTime;
  if(glow==3u){ uv+=vec2(sin(T*.35+vO.z*.7),cos(T*.3+vO.x*.6))*.35+T*.03; }
  // Kanten der Pixel geglaettet statt flimmernd
  vec2 px=uv*16., fw=max(abs(dx)+abs(dy),1e-5)*16., sm=floor(px)+.5; vec2 q=px-sm; if(max(fw.x,fw.y)<1.) uv=(sm+clamp(q/min(fw,vec2(1.)),-.5+0.,.5)*1.+ (q-clamp(q,-.5+fw*.5,.5-fw*.5))*0.)/16.;
  vec4 c; bool face=false;
  #ifdef CUT
  face=(vB&255u)==DFACE;
  #endif
  if(face) c=texture2D(uFace,vUv); else c=textureGrad(uAtlas,vec3(uv,float(lay)),dx,dy);
  #ifdef CUT
  float lod=max(0.,log2(max(max(fw.x,fw.y),1.))); if(vN>=6u||((vB>>24)&3u)==1u) c.a*=1.+lod*.35; if(c.a<.45) discard;
  #endif
  vec3 al=c.rgb; uint t=(vB>>26)&3u; float big=vn(vO.xz*.09)*.6+vn(vO.xz*.31+7.)*.4;
  if(t==1u||t==2u){ vec3 g=texture2D(uTint,(vO.xz+256.)/512.).rgb*1.62*(.86+big*.28); al=t==1u?al*g:mix(al,al*g,c.a); }
  else if(t==3u){ float k=vn(floor(vO.xz*.16)*3.1+floor(vO.y*.07)); al*=mix(vec3(.80,.90,.86),vec3(1.24,1.12,.86),k); }
  if(!face) al*=.955+.06*float(h>>9&3u)/3.+ (big-.5)*.07;
  bool fol=vN>=6u||((vB>>24)&3u)==1u; float ndl=max(dot(n,uSunDir),0.); vec3 V=normalize(vW-uCam); if(fol) ndl=mix(.62,ndl,vN>=6u?.15:.45);
  float d=length(vW-uCam), sh=(ndl>0.&&vL.x>.5&&d<150.)?shadowAt(vW,vN>=6u?vec3(0,.5,0):n):1.;
  vec3 col=al*lit(n,vL.x,vL.y,vL.z,ndl,sh);
  if(fol) col+=al*uSunCol*pow(max(dot(V,uSunDir),0.),5.)*.55*sh*smoothstep(.6,1.,vL.x);
  if(glow>0u){ float l=max(al.r,max(al.g,al.b)); if(glow==1u) col+=al*smoothstep(.45,.9,l)*(1.1+.35*sin(T*2.+float(h&7u))); else if(glow==2u){ float w=1.; if((vB&255u)>=DANCE0&&(vB&255u)<DANCE1) w=.35+.9*step(.5,fract(sin(float(h&255u)+floor(T*2.4))*43.7)); col+=al*l*l*(.7+1.5*uNight+.5*vL.y)*w; } else col=al*al*vec3(1.25,.95,.7)*(1.15+.25*sin(T*.9+vO.x*.5+vO.z*.7))+al*.10; }
  gl_FragColor=vec4(fogged(col,vW),1.);`+OUT+`
}`;
const WVERT=`attribute uvec2 aD; uniform float uTime;
varying vec3 vW; varying vec3 vL; varying float vD; flat varying uint vN; varying float vS;
void main(){ uint a=aD.x,b=aD.y; vec3 p=vec3(float(a&511u),float((a>>9)&2047u),float((a>>20)&511u))/16.; vN=a>>29; vec3 w=(modelMatrix*vec4(p,1.)).xyz; vD=float(b&255u); vL=vec3(float((b>>10)&31u)/31.,float((b>>15)&31u)/31.,1.); vS=float((b>>20)&3u)/3.;
  w.y+=sin(w.x*.5+uTime*1.1)*cos(w.z*.42+uTime*.9)*.045-.02; vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const WATERF=`
vec3 wNorm(vec2 p,float k){ float t=uTime; vec2 g=vec2(0); for(int i=0;i<4;i++){ float f=float(i),a=f*1.9+.6; vec2 d=vec2(cos(a),sin(a)); float q=.55+f*.75, w=.62/(1.+f*.55); float s=dot(p,d)*q+t*(1.1+f*.42)+vn(p*.23+f*9.)*3.; g+=d*cos(s)*w; } g+=(vec2(vn(p*2.1+t*.7),vn(p*2.1-t*.6+31.))-.5)*1.5; return normalize(vec3(-g.x*k,1.,-g.y*k)); }
uniform sampler2D uRefl; uniform float uReflOn; uniform mat4 uReflM;
vec4 water(vec3 w,vec3 V,float dep,float shore,vec2 L,float sh){
  float d=length(w-uCam), k=.085/(1.+d*.012); vec3 n=wNorm(floor(w.xz*8.)/8.*.35+w.xz*.65,k); float fr=.03+.97*pow(1.-max(dot(-V,n),0.),4.2); fr=min(fr,.86);
  vec3 r=reflect(V,n); r.y=abs(r.y)+.03; r=normalize(r); vec3 sky=skyCol(r); 
  if(uReflOn>.5){ vec4 c=uReflM*vec4(w,1.); vec2 q=c.xy/c.w; q+=n.xz*.42; if(c.w>0.){ vec4 m=texture2D(uRefl,clamp(q,.002,.998)); sky=mix(sky,m.rgb,m.a*.94); } }
  float s=L.x*L.x; vec3 li=mix(uAmbB,uAmbA,.8)*s+uSunCol*.42*sh*smoothstep(.5,.95,L.x)+uTorch*pow(L.y,3.)*1.2+uMin;
  float dk=1.-exp(-dep*.42); vec3 body=mix(vec3(.16,.62,.58),vec3(.015,.13,.27),dk)*li; float foamN=vn(w.xz*3.2+vec2(uTime*.35,-uTime*.22)); float fo=smoothstep(.55,1.,shore*(.55+foamN*.75)-.12)*.55; vec3 col=mix(body,sky*mix(.25,1.,L.x),fr);
  vec3 hv=normalize(uSunDir-V); float sp=pow(max(dot(n,hv),0.),420.)*7.+pow(max(dot(n,hv),0.),60.)*.32; col+=uSunCol*sp*sh*L.x; col=mix(col,vec3(.92,.97,1.)*li*1.05,fo*.72);
  float a=mix(.60,.97,dk); a=max(a,max(fr,fo)); return vec4(col,a); }`;
const WFRAG=`varying vec3 vW; varying vec3 vL; varying float vD; flat varying uint vN; varying float vS;`+SKY+HASH+LIGHT+WATERF+`
void main(){ if(vW.y<uClip) discard; vec3 V=normalize(vW-uCam); float sh=shadowAt(vW,vec3(0,1,0)); vec4 c; if(uUnder>.5){ c=vec4(skyCol(vec3(0,1,0))*.5+vec3(.05,.25,.3)*uAmbA,.55); } else c=water(vW,V,vN==2u?vD:1.5,vS,vL.xy,sh); gl_FragColor=vec4(fogged(c.rgb,vW),c.a);`+OUT+`}`;
const FVERT=`attribute vec4 aP; attribute vec4 aC; varying vec3 vW; varying vec4 vC; flat varying vec3 vNo; uniform sampler2D uMask;`+NRM+`
void main(){ vec3 w=aP.xyz/8.; vNo=NR[int(aP.w+.5)]; vW=w; vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const FFRAG=`varying vec3 vW; varying vec4 vC; flat varying vec3 vNo; uniform sampler2D uMask;`+SKY+HASH+LIGHT+WATERF+`
void main(){ if(vW.y<uClip) discard; vec2 c=(vW.xz-vNo.xz*.05+256.)/512.; if(c.x>0.&&c.y>0.&&c.x<1.&&c.y<1.&&texture2D(uMask,c).r>.5) discard; vec3 V=normalize(vW-uCam); vec3 col;
  if(abs(vC.a-.502)<.02){ col=water(vW,V,8.,0.,vec2(1.,0.),1.).rgb; }
  else{ vec3 al=vC.rgb*(.90+.2*vn(floor(vW.xz)*.5)+(h12(floor(vW.xz)+floor(vW.y))-.5)*.10); col=al*lit(vNo,1.,0.,1.,max(dot(vNo,uSunDir),0.),1.); if(vC.a>.9) col=al*vec3(1.15,.8,.6); else if(vC.a>.55) col+=al*(.2+2.2*uNight); }
  gl_FragColor=vec4(fogged(col,vW),1.);`+OUT+`}`;
const DVERT=UNPACK+`varying vec2 vUv; varying vec3 vO; flat varying uint vB; flat varying uint vN; void main(){ vec3 p,w; uint nI,b; unpack(p,w,nI,b); vO=w; vB=b; vN=nI; vUv=vec2(float((b>>22)&1u),1.-float((b>>23)&1u)); w=bend(w,nI,b); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const DFRAG=`#include <packing>
#ifdef CUT
precision highp sampler2DArray; uniform sampler2DArray uAtlas; varying vec2 vUv; varying vec3 vO; flat varying uint vB; flat varying uint vN;
#endif
void main(){
#ifdef CUT
 vec2 uv=vN>=6u?vUv:vN<2u?vec2(vO.z,-vO.y):vN<4u?vO.xz:vec2(vO.x,-vO.y); if(textureLod(uAtlas,vec3(uv,float(vB&255u)),0.).a<.45) discard;
#endif
 gl_FragColor=packDepthToRGBA(gl_FragCoord.z); }`;

const key=(cx,cz)=>(cx+64)*256+cz+64;
let G,workers=[],chunks=new Map(),want=[],gen=0,ver=0,group,index=null,mats={},ready=[],dirty=new Map(),local=null,wantFor='',maskData,far=null,localFar=false;
export const stats={chunks:0,quads:0,pending:0,meshMs:0,worker:true};
const reflU={uRefl:{value:null},uReflOn:{value:0},uReflM:{value:new THREE.Matrix4()}}; export {reflU,mats};
export function init(g){ G=g; group=new THREE.Group(); G.scene.add(group);
  const T=new THREE.DataArrayTexture(paintAtlas(),16,16,NTILE); T.colorSpace=THREE.SRGBColorSpace; T.wrapS=T.wrapT=THREE.RepeatWrapping; T.magFilter=THREE.LinearFilter; T.minFilter=THREE.LinearMipmapLinearFilter; T.generateMipmaps=true; T.anisotropy=G.TOUCH?1:4; T.needsUpdate=true; U.uAtlas.value=T;
  const tint=new Uint8Array(4).fill(120); tint[1]=170; tint[2]=60; setTint(tint,1);
  maskData=new Uint8Array(32*32); const M=new THREE.DataTexture(maskData,32,32,THREE.RedFormat); M.magFilter=M.minFilter=THREE.NearestFilter; M.unpackAlignment=1; M.needsUpdate=true; U.uMask.value=M;
  const mk=(v,f,o)=>new THREE.ShaderMaterial({uniforms:{...U,...reflU},vertexShader:v,fragmentShader:f,...o}), dn=TILE.dance.i, df={DANCE0:dn+'u',DANCE1:(dn+TILE.dance.v)+'u',DFACE:TILE.dface.i+'u'};
  mats.solid=mk(VERT,FRAG,{defines:df}); mats.cut=mk(VERT,FRAG,{defines:{...df,CUT:1},side:THREE.DoubleSide}); mats.water=mk(WVERT,WFRAG,{transparent:true,side:THREE.DoubleSide,depthWrite:true}); mats.far=mk(FVERT,FFRAG,{});
  mats.dsolid=mk(DVERT,DFRAG,{}); mats.dcut=mk(DVERT,DFRAG,{defines:{CUT:1},side:THREE.DoubleSide});
  G.listen('world',reset);
}
function setTint(d,n){ const t=new THREE.DataTexture(d,n,n); t.colorSpace=THREE.SRGBColorSpace; t.magFilter=t.minFilter=THREE.LinearFilter; t.needsUpdate=true; U.uTint.value?.dispose(); U.uTint.value=t; }
function spawn(){ const n=G.TOUCH?1:Math.max(1,Math.min(3,(navigator.hardwareConcurrency||2)-1)); for(let i=0;i<n;i++) try{ const w=new Worker(new URL('./worker.js',import.meta.url),{type:'module'}); w.busy=0; w.onmessage=e=>got(w,e.data); w.onerror=e=>{ console.warn('Worker faellt aus, rechne selbst:',e.message); w.terminate(); workers=workers.filter(q=>q!==w); if(!workers.length){ stats.worker=false; for(const c of chunks.values()) c.asked=0; localFar=!far; } }; workers.push(w); }catch(e){ stats.worker=false; } }
function reset(){ gen++; for(const c of chunks.values()) drop(c); chunks.clear(); dirty.clear(); ready.length=0; wantFor=''; maskData.fill(0); U.uMask.value.needsUpdate=true;
  if(!workers.length&&stats.worker) spawn(); const e=G.world.exportEdits(); for(const w of workers){ w.busy=0; w.postMessage({t:'world',seed:G.world.seed,edits:e}); } if(far){ group.remove(far); far.geometry.dispose(); far=null; } if(workers.length) workers[workers.length-1].postMessage({t:'far',gen,step:farStep()}); else localFar=true;
  G.world.listeners.add(edited); }
const farStep=()=>G.gfx.quality==='hoch'?2:4;
function got(w,m){ if(m.t==='mesh') w.busy--; if(m.gen!==gen) return; if(m.t==='tint') return setTint(m.tint,128); if(m.t==='far') return setFar(m); if(m.v===undefined) return; const c=chunks.get(key(m.cx,m.cz)); if(!c) return; c.asked--; if(m.v<c.got) return; c.got=m.v; if(c.urgent){ c.urgent=0; apply(c,m); } else ready.push([c,m]); }
function setFar(m){ const g=new THREE.BufferGeometry(); g.setAttribute('aP',new THREE.BufferAttribute(m.pos,4)); g.setAttribute('aC',new THREE.BufferAttribute(m.col,4,true)); const ix=new Uint32Array(m.quads*6); for(let i=0;i<m.quads;i++) ix.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6); g.setIndex(new THREE.BufferAttribute(ix,1)); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),500); far=new THREE.Mesh(g,mats.far); far.frustumCulled=false; far.matrixAutoUpdate=false; far.renderOrder=2; group.add(far); }
function idx(q){ if(!index||index.count<q*6){ const n=Math.max(24000,q*1.5|0), a=new Uint32Array(n*6); for(let i=0,k=0;i<n;i++){ const v=i*4; a[k++]=v;a[k++]=v+1;a[k++]=v+2;a[k++]=v;a[k++]=v+2;a[k++]=v+3; } index=new THREE.BufferAttribute(a,1); } return index; }
function drop(c){ for(const m of c.meshes){ group.remove(m); m.geometry.index=null; m.geometry.dispose(); stats.quads-=m.userData.q; } c.meshes.length=0; }
function apply(c,m){ drop(c); c.lamps=m.lamps; for(const [k,o] of [['solid',0],['cut',1],['water',3]]){ const a=m[k]; if(!a.length) continue; const q=a.length/8, g=new THREE.BufferGeometry(); g.setAttribute('aD',new THREE.BufferAttribute(a,2)); g.setIndex(idx(q)); g.setDrawRange(0,q*6); const h=m.y1/2; g.boundingSphere=new THREE.Sphere(new THREE.Vector3(8,h,8),Math.hypot(8.5,h+1,8.5));
    const s=new THREE.Mesh(g,mats[k]); s.position.set(c.cx*16,0,c.cz*16); s.updateMatrix(); s.matrixAutoUpdate=false; s.renderOrder=o; s.userData.q=q; stats.quads+=q; if(k!=='water'){ s.castShadow=true; s.customDepthMaterial=k==='cut'?mats.dcut:mats.dsolid; } if(k==='water') s.userData.water=true; group.add(s); s.updateMatrixWorld(true); c.meshes.push(s); }
  if(!c.on){ c.on=true; mask(c,255); } }
function mask(c,v){ const x=c.cx+16,z=c.cz+16; if(x>=0&&z>=0&&x<32&&z<32){ maskData[z*32+x]=v; U.uMask.value.needsUpdate=true; } }
// Eine Aenderung: eigener Chunk sofort, Nachbarn an der Kante auch, Lichtquellen strahlen weiter
function edited(x,y,z,n,old){ for(const w of workers) w.postMessage({t:'set',x,y,z,n}); const cx=x>>4,cz=z>>4,lx=x&15,lz=z&15; const L=Math.max(BLOCKS[n].light||0,BLOCKS[old].light||0);
  for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const dx=a<0?lx+1:a>0?16-lx:0, dz=b<0?lz+1:b>0?16-lz:0, d=dx+dz; if(!a&&!b||dx<=1&&dz<=1) touch(cx+a,cz+b,2); else if(d<L||d<8&&!L) touch(cx+a,cz+b,1); }
  if(!soon){ soon=true; queueMicrotask(()=>{ soon=false; urgent(); }); } }
let soon=false; const urgent=()=>{ for(const [k,p] of dirty) if(p>1){ dirty.delete(k); const c=chunks.get(k); if(c) ask(c,true); } };
function touch(cx,cz,p){ const k=key(cx,cz); if(chunks.has(k)) dirty.set(k,Math.max(p,dirty.get(k)||0)); }
function ask(c,urgent){ const v=++ver, m={t:'mesh',gen,cx:c.cx,cz:c.cz,v,fancy:G.gfx.fancy}; if(urgent) c.urgent=1; c.asked++;
  if(workers.length){ let w=workers[0]; for(const q of workers) if(q.busy<w.busy) w=q; w.busy++; w.postMessage(m); } else{ const t=performance.now(); got({busy:1},{...m,...meshChunk(G.world,c.cx,c.cz,m.fancy)}); stats.meshMs=performance.now()-t; } }
export function update(g,dt){ if(!G.world||!workers.length&&stats.worker) return; const p=G.camera.position, cx=Math.floor(p.x)>>4, cz=Math.floor(p.z)>>4, R=G.gfx.radius;
  if(localFar){ localFar=false; setTint(tintMap(G.world),128); setFar(farMesh(G.world,4)); }
  const id=cx+','+cz+','+R; if(id!==wantFor){ wantFor=id; want=[]; for(let a=-R;a<=R;a++) for(let b=-R;b<=R;b++){ const d=Math.hypot(a,b); if(d>R+.3||cx+a<-16||cx+a>15||cz+b<-16||cz+b>15) continue; want.push([d,cx+a,cz+b]); } want.sort((a,b)=>a[0]-b[0]);
    for(const [k,c] of chunks) if(Math.hypot(c.cx-cx,c.cz-cz)>R+2){ drop(c); mask(c,0); chunks.delete(k); } }
  for(const [k,pr] of dirty){ const c=chunks.get(k); if(!c){ dirty.delete(k); continue; } if(pr<2&&c.asked>0) continue; dirty.delete(k); ask(c,pr>1); }
  let slot=workers.length?workers.reduce((a,w)=>a+Math.max(0,(ready.length>60?0:dt>.05?10:4)-w.busy),0):1;
  if(slot>0){ G.camera.getWorldDirection(D); for(const [d,x,z] of want){ if(slot<=0) break; const k=key(x,z); if(chunks.has(k)) continue; if(d>3){ const dx=x-cx,dz=z-cz; if((dx*D.x+dz*D.z)/d<.2&&behind++<40&&want.some(([e,a,b])=>e<=d+3&&!chunks.has(key(a,b))&&((a-cx)*D.x+(b-cz)*D.z)/Math.max(e,1)>=.2)) continue; } const c={cx:x,cz:z,meshes:[],asked:0,got:0,on:false}; chunks.set(k,c); ask(c); slot--; } behind=0; }
  const t0=performance.now(), bud=ready.length>24?9:4; while(ready.length&&performance.now()-t0<bud){ const [c,m]=ready.shift(); if(chunks.get(key(c.cx,c.cz))===c&&m.v>=c.got) apply(c,m); }
  stats.chunks=chunks.size; stats.pending=want.length-[...chunks.values()].filter(c=>c.on).length; }
let behind=0; const D=new THREE.Vector3();
export function remesh(){ for(const k of chunks.keys()) dirty.set(k,1); }
const fr=new THREE.Frustum(), pm=new THREE.Matrix4(), sph=new THREE.Sphere();
// Ist Wasser in der Naehe im Blick? Nur dann lohnt die Spiegelung.
export function waterInView(){ const c=G.camera; fr.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)); for(const q of chunks.values()) for(const m of q.meshes) if(m.userData.water){ sph.center.set(q.cx*16+8,25,q.cz*16+8); sph.radius=11; if(sph.center.distanceTo(c.position)<120&&fr.intersectsSphere(sph)) return true; } return false; }
export function showWater(v){ for(const q of chunks.values()) for(const m of q.meshes) if(m.userData.water) m.visible=v; }
export const terrainGroup=()=>group;
// ---- Licht an einem Ort: Himmel (nach oben frei?) und die naechsten Lampen; je Zelle kurz gemerkt
const memo=new Map(); let memoT=0;
export function lampsNear(x,z,r){ const o=[], a=Math.floor(x-r)>>4,b=Math.floor(x+r)>>4,c=Math.floor(z-r)>>4,d=Math.floor(z+r)>>4; for(let i=a;i<=b;i++) for(let j=c;j<=d;j++){ const l=chunks.get(key(i,j))?.lamps; if(l) for(let q=0;q<l.length;q+=4) if((l[q]-x)**2+(l[q+2]-z)**2<r*r) o.push([l[q],l[q+1],l[q+2],l[q+3]]); } return o; }
export function lightAt(x,y,z){ const w=G.world; if(!w) return {sky:1,blk:0}; const now=performance.now(); if(now-memoT>400||memo.size>400){ memo.clear(); memoT=now; } const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z), k=X+','+Y+','+Z; let r=memo.get(k); if(r) return r;
  const open=(a,b)=>{ for(let q=Y+1;q<H;q++){ const n=w.get(a,q,b); if(n&&!BLOCKS[n].cross&&BLOCKS[n].id!=='water') return /leaf|blossom|needle/.test(BLOCKS[n].id)?.7:0; } return 1; }; let s=open(X,Z); if(s<1){ let m=0; for(const [a,b] of [[3,0],[-3,0],[0,3],[0,-3]]) if(!w.solid(X+Math.sign(a),Y,Z+Math.sign(b))&&!w.solid(X+a,Y,Z+b)) m+=open(X+a,Z+b)*.2; s=Math.max(s,m); }
  let b=0; for(const [a,c,d,n] of lampsNear(x,z,15)){ const L=BLOCKS[n].light, q=Math.abs(a+.5-x)+Math.abs(c+.5-y)+Math.abs(d+.5-z); b=Math.max(b,(L-q*.8)/15); } r={sky:s,blk:Math.max(0,Math.min(1,b))}; memo.set(k,r); return r; }
