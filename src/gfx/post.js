/* Nachbearbeitung von Hand: Szene in ein HDR-Bild, Leuchten, Sonnenstrahlen, Farbe, Vignette, Rausch.
   Scheitert irgendetwas daran, wird ohne sie direkt gezeichnet. */
import * as THREE from '../../vendor/three.module.min.js';
import {U,HASH} from './glsl.js';
const V=`varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1), tri=new THREE.BufferGeometry(); tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
const mk=(f,u,o={})=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:'varying vec2 v; uniform sampler2D a; uniform vec2 px;\n'+f,uniforms:{a:{value:null},px:{value:new THREE.Vector2()},...u},depthTest:false,depthWrite:false,...o});
const BRIGHT=mk(`void main(){ vec3 c=vec3(0); for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)*2.-1.; vec3 s=min(texture2D(a,v+o*px).rgb,vec3(12.)); c+=s/(1.+max(s.r,max(s.g,s.b))*.25); } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.62,1.5,l),1.); }`);
const DOWN=mk(`void main(){ vec3 c=texture2D(a,v).rgb*.4; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)*2.-1.; c+=texture2D(a,v+o*px*1.2).rgb*.15; } gl_FragColor=vec4(c,1.); }`);
const UP=mk(`void main(){ vec3 c=texture2D(a,v).rgb*.25; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)*2.-1.; c+=texture2D(a,v+o*px).rgb*.0625; vec2 q=i<2?vec2(float(i)*2.-1.,0):vec2(0,float(i)*2.-5.); c+=texture2D(a,v+q*px).rgb*.125; } gl_FragColor=vec4(c,1.); }`,{},{blending:THREE.AdditiveBlending,transparent:true});
const RAYS=mk(`uniform vec2 s; void main(){ vec2 d=(s-v)/16.; vec2 p=v; float w=1.; vec3 c=vec3(0); for(int i=0;i<16;i++){ p+=d*.85; c+=texture2D(a,p).rgb*w; w*=.92; } gl_FragColor=vec4(c/9.,1.); }`,{s:{value:new THREE.Vector2()}});
const COMP=mk(`uniform sampler2D b,r; uniform float uTime,trip,ray,sat,hurt,uUnder,vig,fl; uniform vec3 raycol,tintS,tintH;
#define saturate(a) clamp(a,0.,1.)
#include <tonemapping_pars_fragment>
`+HASH+`
vec3 hue(vec3 c,float a){ const vec3 k=vec3(.57735); float q=cos(a); return c*q+cross(k,c)*sin(a)+k*dot(k,c)*(1.-q); }
void main(){ vec2 u=v,c0=v-.5; if(uUnder>.5) u+=vec2(sin(v.y*22.+uTime*2.),cos(v.x*18.+uTime*1.7))*.0022;
  if(trip>.001){ float R=length(c0),A=atan(c0.y,c0.x); A+=sin(R*9.-uTime*1.4)*.22*trip; R*=1.+sin(uTime*1.1+A*3.)*.10*trip+sin(R*26.-uTime*3.)*.018*trip; u=vec2(cos(A),sin(A))*R+.5; u+=vec2(sin(v.y*14.+uTime*2.1),cos(v.x*12.+uTime*1.8))*.013*trip; u=abs(u); u=1.-abs(1.-u); }
  vec3 c=texture2D(a,u).rgb; if(trip>.001){ float e=.012*trip; c.r=texture2D(a,u+vec2(e,e*.5)).r; c.b=texture2D(a,u-vec2(e,-e*.5)).b; }
  c+=texture2D(b,u).rgb*(.16+trip*.35)+texture2D(r,u).rgb*raycol*ray+fl;
  if(trip>.001){ float R=length(c0); c=mix(c,hue(c,uTime*1.3+R*7.+c.g*4.),trip*.85); c+=(.5+.5*cos(uTime*2.+R*16.+vec3(0,2.1,4.2)))*.12*trip; c*=1.+.15*trip*sin(uTime*4.); }
  c=max(c,0.); c=NeutralToneMapping(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c=mix(c*tintS,c*tintH,smoothstep(.0,.75,l)); c=clamp(c,0.,1.); c=mix(c,c*c*(3.-2.*c),.22);
  float w=dot(c0,c0); c*=1.-w*vig; c=mix(c,vec3(.55,.02,.02),clamp(hurt*(w*2.4+.05),0.,.8));
  c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h12(gl_FragCoord.xy+fract(uTime)*61.)-.5)/255.; gl_FragColor=vec4(c,1.); }`,
  {b:{value:null},r:{value:null},uTime:U.uTime,trip:{value:0},ray:{value:0},sat:{value:1.12},hurt:{value:0},fl:{value:0},uUnder:U.uUnder,vig:{value:.75},raycol:{value:new THREE.Color(1,1,1)},tintS:{value:new THREE.Vector3(.96,.99,1.06)},tintH:{value:new THREE.Vector3(1.03,1.0,.965)},toneMappingExposure:{value:1.08}},{toneMapped:false});
export const comp=COMP.uniforms;
let rt=null,lv=[],ray=null,black,quad=new THREE.Mesh(tri,COMP),qs=new THREE.Scene(),W=0,Hh=0,SS=0; quad.frustumCulled=false; qs.add(quad);
const target=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:THREE.HalfFloatType,depthBuffer:false,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter,...o});
export function dispose(){ rt?.dispose(); rt=null; for(const t of lv) t.dispose(); lv=[]; ray?.dispose(); ray=null; }
export function supported(R){ const x=R.getContext(); return !!(x.getExtension('EXT_color_buffer_float')||x.getExtension('EXT_color_buffer_half_float')); }
function size(R,samples){ const s=R.getDrawingBufferSize(new THREE.Vector2()); if(rt&&s.x===W&&s.y===Hh&&samples===SS) return; dispose(); W=s.x; Hh=s.y; SS=samples; rt=target(W,Hh,{depthBuffer:true,samples}); let w=W/4,h=Hh/4; for(let i=0;i<5&&w>4&&h>4;i++,w/=2,h/=2) lv.push(target(w,h)); ray=target(W/4,Hh/4); black=black||new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1); black.needsUpdate=true; }
const pass=(R,m,src,dst)=>{ m.uniforms.a.value=src.texture; m.uniforms.px.value.set(1/src.width,1/src.height); quad.material=m; R.setRenderTarget(dst); R.render(qs,cam); };
let checked=false; const sp=new THREE.Vector3(), fw=new THREE.Vector3();
export function render(G,o){ const R=G.renderer; size(R,o.samples); const ac=R.autoClear;
  R.setRenderTarget(rt); R.render(G.scene,G.camera); o.overlay?.();
  if(!checked){ checked=true; const x=R.getContext(); if(x.checkFramebufferStatus(x.FRAMEBUFFER)!==x.FRAMEBUFFER_COMPLETE) throw Error('HDR-Bild unvollstaendig'); }
  pass(R,BRIGHT,rt,lv[0]); for(let i=1;i<lv.length;i++) pass(R,DOWN,lv[i-1],lv[i]);
  // Sonnenstrahlen nur, wenn die Sonne im Bild ist
  const f=G.camera.getWorldDirection(fw).dot(U.uSun.value); sp.copy(U.uSun.value).multiplyScalar(500).add(G.camera.position).project(G.camera); const on=o.rays&&f>.15&&U.uSun.value.y>-.03&&U.uUnder.value<.5?Math.max(0,1-Math.max(Math.abs(sp.x),Math.abs(sp.y))*.62)*Math.min(1,(f-.15)*4):0;
  if(on>0){ RAYS.uniforms.s.value.set(sp.x*.5+.5,sp.y*.5+.5); pass(R,RAYS,lv[1],ray); } comp.ray.value=on*.42; comp.raycol.value.copy(U.uGlow.value).lerp(U.uSunCol.value,.3); comp.r.value=on>0?ray.texture:black;
  R.autoClear=false; for(let i=lv.length-1;i>0;i--) pass(R,UP,lv[i],lv[i-1]); R.autoClear=ac;
  comp.b.value=lv[0].texture; pass(R,COMP,rt,null); }
