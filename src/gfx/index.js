/* Grafik. Haengt an G: scene, camera, renderer, gfx.
   G.gfx.icon(id)      -> data-URL eines Bildchens fuer jeden Gegenstand (auch 'block:<id>')
   G.gfx.itemMesh(id)  -> THREE.Object3D fuer Hand, liegende Gegenstaende (etwa 1 Einheit gross)
   G.gfx.tile(blockId) -> THREE.Texture · G.gfx.fx(kind,x,y,z,opt) Partikel · G.gfx.shake(st) · G.gfx.crack(cell|null,frac) · G.gfx.outline(cell|null)
   G.gfx.hand.swing()/use()/eat() · G.gfx.quality 'niedrig'|'mittel'|'hoch' (wirkt sofort) · G.gfx.trip(0..1)
   Zusaetzlich: G.gfx.lightAt(x,y,z) -> {r,g,b} Licht an einem Ort (fuer eigene Materialien) · G.gfx.hurt(0..1) roter Rand ·
   G.gfx.photo(name) -> Promise<Canvas> Gesicht (benni|manni|jannes|dominik) · G.gfx.stats */
import * as THREE from '../../vendor/three.module.min.js';
import {U} from './glsl.js';
import * as env from './env.js';
import * as terrain from './terrain.js';
import * as sky from './sky.js';
import * as post from './post.js';
import * as photos from './photos.js';
import * as fx from './fx.js';
import * as hand from './hand.js';
import * as marks from './marks.js';
import * as icons from './icons.js';
import {itemMesh,tile,dominikIcon} from './items3d.js';
import {B} from '../../shared/data/blocks.js';
let G, q='hoch', usePost=true, frameNo=0;
const Q={niedrig:{radius:5,fancy:0,shadow:0,samples:0,post:false,refl:0,px:1,view:.62,clouds:true},mittel:{radius:9,fancy:1,shadow:1536,samples:0,post:true,refl:0,px:1.25,view:.9,clouds:true},hoch:{radius:12,fancy:2,shadow:2048,samples:4,post:true,refl:.5,px:2,view:1,clouds:true}};
const ALIAS={low:'niedrig',medium:'mittel',high:'hoch'};
let scale=1, slowT=0, slowN=0, paceAt=0, lastF=0, hold=0; const FIXED=!!navigator.webdriver;      // im Test feste Aufloesung
let refl=null, shakeT=0, shakeS=0;
export async function init(g){ G=g; const T=THREE;
  q=G.TOUCH?'niedrig':'hoch'; const R=G.renderer=new T.WebGLRenderer({antialias:!G.TOUCH,powerPreference:'high-performance'}); document.body.prepend(R.domElement);
  R.toneMapping=T.NeutralToneMapping; R.toneMappingExposure=1.08; R.shadowMap.type=T.PCFShadowMap; R.info.autoReset=false; if(/SwiftShader|llvmpipe/i.test(name(R))) R.debug.checkShaderErrors=true;
  G.scene=new T.Scene(); G.camera=new T.PerspectiveCamera(74,1,.09,1100); G.scene.add(G.camera); G.camera.layers.enable(1);   // Ebene 1: nicht in Spiegelungen
  const urls=new Map(); G.gfx={icon(id){ let u=urls.get(id); if(u===undefined){ const c=icons.canvas(String(id)); u=c?c.toDataURL():''; urls.set(id,u); } return u; },itemMesh,tile,fx:fx.fx,crack:marks.crack,outline:marks.outline,hand:{swing:hand.swing,use:hand.use,eat:hand.eat},lightAt:terrain.lightAt,stats:terrain.stats,
    shake(s=1){ if(!G.settings?.ruhig) shakeS=Math.max(shakeS,Math.min(1.2,s)); }, trip(v){ if(G.settings?.ruhig) v*=.35; post.comp.trip.value=Math.max(0,Math.min(1,v||0)); if(!usePost||!cfg().post) R.domElement.style.filter=v>.01?`hue-rotate(${U.uTime.value*70%360|0}deg) saturate(${1+v*1.6})`:''; }, hurt(v){ post.comp.hurt.value=v; },
    get quality(){ return q; }, set quality(v){ v=ALIAS[v]||v; if(!Q[v]||v===q) return; q=v; apply(); }, get fancy(){ return cfg().fancy; }, get radius(){ return cfg().radius; }, get view(){ return cfg().view; }, get clouds(){ return cfg().clouds; } };
  usePost=post.supported(R); env.init(G); terrain.init(G); sky.init(G); apply(true);
  const rs=()=>{ R.setPixelRatio(Math.min(devicePixelRatio||1,cfg().px)*scale); R.setSize(innerWidth,innerHeight); G.camera.aspect=innerWidth/innerHeight; G.camera.updateProjectionMatrix(); }; addEventListener('resize',rs); G.gfx.resize=rs; rs(); G.gfx.photo=photos.photo; await photos.init(G); icons.override('dominik',dominikIcon(photos.put)); fx.init(G); hand.init(G); marks.init(G);
  const set=s=>{ if(!s) return; if(s.grafik) G.gfx.quality=s.grafik; }; G.listen('settings',set); G.listen('booted',()=>set(G.settings)); G.listen('ate',()=>hand.eat(.15)); }
const cfg=()=>Q[q];
function name(R){ try{ const x=R.getContext(), e=x.getExtension('WEBGL_debug_renderer_info'); return e?x.getParameter(e.UNMASKED_RENDERER_WEBGL):''; }catch(e){ return ''; } }
function apply(first){ const c=cfg(), R=G.renderer, s=env.env.sun; R.shadowMap.enabled=!!c.shadow; s.castShadow=!!c.shadow; if(c.shadow){ s.shadow.map?.dispose(); s.shadow.map=null; s.shadow.mapSize.set(c.shadow,c.shadow); const k=s.shadow.camera, e=c.shadow>1600?74:56; k.left=k.bottom=-e; k.right=k.top=e; k.near=1; k.far=360; k.updateProjectionMatrix(); s.shadow.bias=-.0006; s.shadow.normalBias=.04; s.shadow.radius=1.5; } U.uShadowOn.value=0;
  if(!c.refl&&refl){ refl.dispose(); refl=null; terrain.reflU.uReflOn.value=0; } if(!c.post) post.dispose(); if(!first){ G.gfx.resize(); terrain.remesh(); G.scene.traverse(o=>{ if(o.material&&!o.material.isShaderMaterial) o.material.needsUpdate=true; }); } }
// Laeuft es zaeh, sinkt zuerst unauffaellig die Aufloesung
function pace(){ const now=performance.now(), dt=(now-paceAt)/1000; paceAt=now; if(FIXED||document.hidden||!G.running||dt>.7){ slowT=slowN=0; return; } slowT+=dt; slowN++; if(slowT<2) return;
  const f=slowN/slowT; slowT=slowN=0; let s=scale; const was=lastF; lastF=0;
  if(was&&f<was*1.06){ s=Math.min(1,scale/.86); hold=30; }             // hat nichts gebracht (30-Hz-Bildschirm, Prozessor): zurueck und eine Minute Ruhe
  else if(hold>0) hold--; else if(f<42&&scale>.56){ s=Math.max(.55,scale*.86); lastF=f; } else if(f>57&&scale<1) s=Math.min(1,scale*1.06);
  if(Math.abs(s-scale)>.01){ scale=s; G.gfx.resize(); } }
export function update(g,dt){ pace(); env.update(G,dt); const c=G.camera.position; env.env.under=!!G.world&&G.world.get(c.x,c.y,c.z)===B.water&&c.y-Math.floor(c.y)<(G.world.get(c.x,c.y+1,c.z)===B.water?2:.86); U.uUnder.value=env.env.under?1:0; terrain.update(G,dt); sky.update(G,dt); photos.update(G,dt); hand.update(G,dt); fx.update(G,dt);
  if(shakeS>0){ shakeT+=dt*46; shakeS=Math.max(0,shakeS-dt*(1.6+shakeS)); } }
// ---- Sonnenschatten: Ausschnitt um den Blick, auf Schattenpixel gerastet, damit nichts kriecht
const Z=new THREE.Vector3(), X=new THREE.Vector3(), Y=new THREE.Vector3(), C=new THREE.Vector3(), F=new THREE.Vector3(), UP=new THREE.Vector3(0,1,0), LD=new THREE.Vector3(0,1,0);
function shadows(){ const s=env.env.sun, c=cfg(); if(!c.shadow){ U.uShadowOn.value=0; s.position.copy(G.camera.position).addScaledVector(U.uSunDir.value,100); s.target.position.copy(G.camera.position); s.target.updateMatrixWorld(); return; }
  if(LD.angleTo(U.uSunDir.value)>.011) LD.copy(U.uSunDir.value); Z.copy(LD); X.crossVectors(UP,Z).normalize(); Y.crossVectors(Z,X); const e=s.shadow.camera.right, px=e*2/c.shadow; G.camera.getWorldDirection(F); F.y*=.3; C.copy(G.camera.position).addScaledVector(F,e*.52); const a=Math.round(C.dot(X)/px)*px,b=Math.round(C.dot(Y)/px)*px,d=C.dot(Z); C.set(0,0,0).addScaledVector(X,a).addScaledVector(Y,b).addScaledVector(Z,d); s.target.position.copy(C); s.position.copy(C).addScaledVector(Z,170); s.target.updateMatrixWorld(); s.updateMatrixWorld();
  // Schatten und Spiegelung im Wechsel
  G.renderer.shadowMap.autoUpdate=false; G.renderer.shadowMap.needsUpdate=(frameNo&1)===1||!s.shadow.map; U.uShadow.value=s.shadow.map?.texture||null; U.uShadowM.value=s.shadow.matrix; U.uShadowOn.value=s.shadow.map?1:0; }
// ---- Spiegelung: das ganze Wasser liegt auf einer Hoehe, eine gespiegelte Kamera reicht
const WL=24.86, vc=new THREE.PerspectiveCamera(), bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
function reflection(){ const c=cfg(), o=terrain.reflU, cam=G.camera; if(!c.refl||env.env.under||cam.position.y<WL+.2||!terrain.waterInView()){ o.uReflOn.value=0; return; } if(frameNo%2&&o.uReflOn.value) return;
  const R=G.renderer, s=R.getDrawingBufferSize(new THREE.Vector2()), w=s.x*c.refl|0,h=s.y*c.refl|0; if(!refl||refl.width!==w||refl.height!==h){ refl?.dispose(); refl=new THREE.WebGLRenderTarget(w,h,{type:usePost?THREE.HalfFloatType:THREE.UnsignedByteType}); }
  cam.updateMatrixWorld(); const p=cam.position; F.set(0,0,-1).applyQuaternion(cam.quaternion); Y.set(0,1,0).applyQuaternion(cam.quaternion); vc.position.set(p.x,2*WL-p.y,p.z); vc.up.set(Y.x,-Y.y,Y.z); vc.lookAt(C.set(vc.position.x+F.x,vc.position.y-F.y,vc.position.z+F.z)); vc.projectionMatrix.copy(cam.projectionMatrix); vc.projectionMatrixInverse.copy(cam.projectionMatrixInverse); vc.updateMatrixWorld(); vc.layers.set(0);
  o.uReflM.value.multiplyMatrices(bias,vc.projectionMatrix).multiply(vc.matrixWorldInverse); o.uRefl.value=null; o.uReflOn.value=0; terrain.showWater(false); U.uClip.value=WL-.12; U.uCam.value.copy(vc.position); const su=R.shadowMap.needsUpdate; R.shadowMap.needsUpdate=false; R.setRenderTarget(refl); R.setClearColor(0,0); R.clear(); try{ R.render(G.scene,vc); } finally{ R.setRenderTarget(null); terrain.showWater(true); U.uClip.value=-1e3; U.uCam.value.copy(p); R.shadowMap.needsUpdate=su; } o.uRefl.value=refl.texture; o.uReflOn.value=1; }
export function render(){ const R=G.renderer, cam=G.camera; frameNo++; R.info.reset(); let sx=0,sy=0; if(shakeS>.001){ const k=shakeS*shakeS*.05; sx=Math.sin(shakeT*1.13)*k; sy=Math.cos(shakeT*.91)*k; cam.rotation.x+=sx; cam.rotation.y+=sy; cam.rotation.z+=sx*.6; }
  cam.updateMatrixWorld(); U.uCam.value.copy(cam.position); R.setClearColor(U.uHor.value,1); shadows(); reflection(); R.setClearColor(U.uHor.value,1);
  if(usePost&&cfg().post) try{ post.render(G,{samples:cfg().samples,rays:q==='hoch'}); }catch(e){ console.warn('Nachbearbeitung aus:',e.message); usePost=false; post.dispose(); R.setRenderTarget(null); }
  if(!usePost||!cfg().post){ R.setRenderTarget(null); R.render(G.scene,cam); }
  if(sx||sy){ cam.rotation.x-=sx; cam.rotation.y-=sy; cam.rotation.z-=sx*.6; } }
