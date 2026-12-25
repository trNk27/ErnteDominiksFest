/* Tageszeit, Wetter und Gegend -> Licht, Farben, Dunst. Schreibt die gemeinsamen Uniforms und
   die Szenenlichter (fuer Figuren anderer Module). */
import * as THREE from '../../vendor/three.module.min.js';
import {U} from './glsl.js';
const V=(a)=>new THREE.Vector3(...a), k=(...a)=>a.map(V);
// Reihenfolge: Sonnenlicht, Umgebung oben, Umgebung unten, Horizont, Zenit, Schein um die Sonne
const KEY=[ // nach Sonnenhoehe
  {e:-.40,c:k([.20,.30,.62],[.150,.205,.40],[.075,.095,.17],[.040,.075,.17],[.010,.020,.065],[.0,.0,.0])},
  {e:-.16,c:k([.16,.22,.46],[.17,.21,.42],[.09,.10,.18],[.20,.16,.30],[.022,.04,.13],[.32,.10,.10])},
  {e:-.02,c:k([.55,.25,.16],[.30,.29,.46],[.17,.15,.17],[.86,.42,.30],[.075,.12,.32],[.95,.34,.14])},
  {e:.10,c:k([1.6,.82,.36],[.34,.35,.50],[.21,.18,.16],[.90,.56,.34],[.09,.19,.50],[.95,.48,.16])},
  {e:.32,c:k([1.75,1.42,1.00],[.36,.44,.62],[.25,.24,.20],[.52,.72,.92],[.055,.20,.62],[.42,.33,.18])},
  {e:1,c:k([1.85,1.62,1.28],[.38,.48,.68],[.28,.27,.22],[.46,.70,.94],[.045,.18,.62],[.26,.24,.18])}];
// Gegend faerbt Dunst und Umgebung, x: Sichtweite in Bloecken
// h, z: eigene Himmelsfarben (Horizont, Zenit) bei Tag, k wie stark sie ueberwiegen
const LAND={tal:{t:[1,1,1],x:330,h:[.5,.7,.92],z:[.05,.19,.62],k:0},schnee:{t:[.98,1.02,1.08],x:230,h:[.74,.85,.95],z:[.17,.36,.66],k:.6},wueste:{t:[1.14,1.0,.82],x:290,h:[.95,.74,.48],z:[.11,.30,.60],k:.7},sumpf:{t:[.86,1.0,.80],x:125,h:[.40,.50,.36],z:[.13,.24,.25],k:.8},glut:{t:[1.12,.80,.66],x:170,h:[.66,.27,.15],z:[.13,.07,.10],k:.88}};
const cur={t:V([1,1,1]),h:V([.5,.7,.92]),z:V([.05,.19,.62]),k:0,x:330,mist:0}, o=Array.from({length:6},()=>new THREE.Vector3()), RED=V([1.35,.42,.40]);
export const env={sunE:1,ang:0,night:0,dayF:1,blood:0,biome:'tal',under:false};
export function init(G){
  env.hemi=new THREE.HemisphereLight(0xffffff,0x888888,1); env.sun=new THREE.DirectionalLight(0xffffff,1); G.scene.add(env.hemi,env.sun,env.sun.target);
  G.scene.fog=new THREE.Fog(0x9fd0e8,30,400); G.scene.background=null;
}
let tb=0;
export function update(G,dt){
  U.uTime.value=(U.uTime.value+dt)%3600; const t=G.world?G.dayT:.12; if(!Number.isFinite(t)) return;
  const a=t<.62?(t+.05)/.67*Math.PI:t<.95?Math.PI*(1+(t-.62)/.33):(t-.95)/.67*Math.PI; env.ang=a;
  const e=env.sunE=Math.sin(a), sx=Math.cos(a), dir=U.uSun.value.set(sx,e*.86,.34*Math.abs(e)+.16).normalize();
  let i=0; while(i<KEY.length-2&&e>KEY[i+1].e) i++; const p=KEY[i],q=KEY[i+1]; let f=Math.max(0,Math.min(1,(e-p.e)/(q.e-p.e))); f=f*f*(3-2*f); for(let j=0;j<6;j++) o[j].lerpVectors(p.c[j],q.c[j],f);
  env.night=THREE.MathUtils.smoothstep(-e,-.02,.22); U.uNight.value=env.night; env.dayF=1-env.night;
  env.blood+=((G.world&&G.blood&&t>.55?1:0)*env.night-env.blood)*Math.min(1,dt*.8);
  if((tb-=dt)<0&&G.world){ tb=.5; const c=G.camera.position; env.biome=G.world.biomeAt(c.x,c.z); }
  const L=LAND[env.biome], g=Math.min(1,dt*.55); cur.t.lerp(tmp.set(...L.t),g); cur.x+=(L.x-cur.x)*g; cur.h.lerp(tmp.set(...L.h),g); cur.z.lerp(tmp.set(...L.z),g); cur.k+=(L.k-cur.k)*g; { const l=Math.max(o[3].x,o[3].y,o[3].z)/.93, k=cur.k*THREE.MathUtils.smoothstep(e,-.12,.3); o[3].lerp(tmp.copy(cur.h).multiplyScalar(l),k); o[4].lerp(tmp.copy(cur.z).multiplyScalar(l),k); }
  for(const j of [1,3]) o[j].multiply(cur.t); o[4].lerp(tmp.copy(o[4]).multiply(cur.t),.6);
  if(env.blood>.01) for(let j=0;j<5;j++) o[j].lerp(tmp.copy(o[j]).multiply(RED).multiplyScalar(j===3?2.2:1.25),env.blood);
  if(e<-.02) U.uSunDir.value.set(-dir.x,Math.abs(dir.y)+.25,-dir.z*.4+.3).normalize(); else U.uSunDir.value.copy(dir).setY(Math.max(.12,dir.y)).normalize();
  const fade=THREE.MathUtils.smoothstep(Math.abs(e+.02),0,.09); o[0].multiplyScalar(fade);    // Wechsel von Sonne zu Mond ohne Sprung der Schatten
  const set=(u,v)=>u.value.setRGB(v.x,v.y,v.z,THREE.LinearSRGBColorSpace); set(U.uSunCol,o[0]); set(U.uAmbA,o[1]); set(U.uAmbB,o[2]); set(U.uHor,o[3]); set(U.uZen,o[4]); set(U.uGlow,o[5]);
  const mist=(e>-.1&&e<.45&&t<.3||t>.95?(1-Math.abs(e-.12)/.34):0); cur.mist+=(Math.max(0,mist)*(env.biome==='wueste'?.1:.42)+(env.biome==='sumpf'?.34:0)+env.night*.10-cur.mist)*Math.min(1,dt); U.uFog.value.set(cur.x*(1-env.night*.35)*(G.gfx?.view||1),Math.max(0,cur.mist),25,0);
  // Szenenlichter fuer Lambert-Figuren: Faktor pi, weil three durch pi teilt
  env.sun.color.setRGB(o[0].x,o[0].y,o[0].z,THREE.LinearSRGBColorSpace); env.sun.intensity=Math.PI*.8; env.hemi.color.setRGB(o[1].x,o[1].y,o[1].z,THREE.LinearSRGBColorSpace); env.hemi.groundColor.setRGB(o[2].x,o[2].y,o[2].z,THREE.LinearSRGBColorSpace); env.hemi.intensity=Math.PI*1.08;
  const F=G.scene.fog; F.color.copy(U.uHor.value).lerp(U.uZen.value,.12); F.near=cur.x*.1; F.far=cur.x*1.5;
}
const tmp=new THREE.Vector3();
