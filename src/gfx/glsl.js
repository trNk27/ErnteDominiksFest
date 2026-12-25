/* Gemeinsame Shaderbausteine: Himmelsfarbe, Dunst, Licht. Himmel, Land, Wasser und Fernsicht
   rechnen mit denselben Funktionen, darum gibt es keine Naht zwischen Dunst und Himmel. */
import * as THREE from '../../vendor/three.module.min.js';
const C=(r,g,b)=>new THREE.Color().setRGB(r,g,b,THREE.LinearSRGBColorSpace);
// Ein Satz Uniforms fuer alle Materialien (gleiche Objekte, env.js schreibt hinein)
export const U={
  uTime:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uSunDir:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:C(1,1,1)},uAmbA:{value:C(.5,.6,.9)},uAmbB:{value:C(.3,.3,.3)},uHor:{value:C(.6,.8,.95)},uZen:{value:C(.15,.35,.8)},uGlow:{value:C(1,.6,.3)},
  uTorch:{value:C(1.9,1.02,.42)},uFog:{value:new THREE.Vector4(300,.0,24,0)},uCam:{value:new THREE.Vector3()},uClip:{value:-1e3},uUnder:{value:0},uNight:{value:0},uWet:{value:0},
  uShadow:{value:null},uShadowM:{value:new THREE.Matrix4()},uShadowOn:{value:0},uAtlas:{value:null},uTint:{value:null},uFace:{value:null},uMask:{value:null},uSway:{value:1},uMin:{value:.02},
};
export const SKY=`
uniform vec3 uSun,uSunDir,uSunCol,uAmbA,uAmbB,uHor,uZen,uGlow,uTorch,uCam; uniform vec4 uFog; uniform float uTime,uUnder,uNight,uMin,uClip;
vec3 skyCol(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uHor,uZen,1.-pow(1.-clamp(y*1.15,0.,1.),2.6)); float s=max(dot(d,uSun),0.); c+=uGlow*(pow(s,5.)*.42*(1.-y*.8)+pow(s,48.)*.55); return c; }
vec3 fogged(vec3 col,vec3 w){ vec3 v=w-uCam; float d=length(v); vec3 dir=v/max(d,.001);
  if(uUnder>.5){ return mix(col*vec3(.55,.85,1.),vec3(.03,.16,.26)*(uAmbA*1.2+.05),1.-exp(-d*.075)); }
  float q=d/uFog.x, f=1.-exp(-q*sqrt(q)); float m=uFog.y*exp(-max(w.y-uFog.z,0.)*.13)*(1.-exp(-d*.014)); f=clamp(f+m*(1.-f),0.,1.);
  dir.y=max(dir.y,0.)*.6+.02; return mix(col,skyCol(normalize(dir)),f); }`;
export const HASH=`
uint hs(ivec3 c){ uint h=uint(c.x)*374761393u+uint(c.y)*1103515245u+uint(c.z)*668265263u; h=(h^(h>>13))*1274126177u; return h^(h>>16); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y); }`;
export const LIGHT=`
#include <packing>
uniform sampler2D uShadow; uniform mat4 uShadowM; uniform float uShadowOn;
float shadowAt(vec3 w,vec3 n){ if(uShadowOn<.5) return 1.; vec4 s=uShadowM*vec4(w+n*.07,1.); vec3 c=s.xyz; vec2 e=min(c.xy,1.-c.xy); float edge=smoothstep(0.,.06,min(e.x,e.y)); if(edge<=0.||c.z>1.) return 1.;
  vec2 t=1./vec2(textureSize(uShadow,0)); float z=c.z-.0006,r=0.; for(int i=0;i<5;i++){ vec2 o=i==0?vec2(0):i==1?vec2(1.1,.4):i==2?vec2(-.4,1.1):i==3?vec2(-1.1,-.4):vec2(.4,-1.1); r+=step(z,unpackRGBAToDepth(texture2D(uShadow,c.xy+o*t))); } return mix(1.,r*.2,edge); }
vec3 lit(vec3 n,float sky,float blk,float ao,float ndl,float sh){
  float s=sky*sky*(.35+.65*sky), b=blk*blk*(.25+.75*blk*blk)*1.5;
  vec3 amb=mix(uAmbB,uAmbA,n.y*.5+.5)*(1.-abs(n.x)*.10-abs(n.z)*.02); float fl=.96+.04*sin(uTime*7.3+floor(uCam.x)*0.)*sin(uTime*3.1);
  vec3 l=amb*s+uSunCol*ndl*sh*smoothstep(.5,.93,sky)+uTorch*b*fl*mix(1.,.5,s*(1.-uNight))+uMin; return l*mix(ao,1.,.12+.2*b); }`;
export const OUT=`
#include <tonemapping_fragment>
#include <colorspace_fragment>`;
export const lin=(h)=>new THREE.Color(h);                        // sRGB-Schreibweise, intern linear
