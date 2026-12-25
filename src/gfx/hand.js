/* Eigene Hand: kleiner Arm und der Gegenstand der Leiste, mit Wippen, Schlag, Benutzen, Essen, Wechseln.
   Liegt in einem duennen Tiefenbereich vorn, damit nichts in Waende sticht. */
import * as THREE from '../../vendor/three.module.min.js';
import {ITEMS} from '../../shared/data/items.js';
import {itemMesh} from './items3d.js';
import {lightAt} from './terrain.js';
let G,root,arm,skinM,sleeveM,cur=null,curId='',want='',eq=1,sw=9,us=9,ea=0,bobT=0,bobA=0,lagX=0,lagY=0,py=0,pp=0,lit=1,lt=0,time=0;
const SLEEVE=[0xd8dde6,0x1b1b20,0x23232c,0,0xdd4530,0x3f7fd0,0x3fa85a,0xf0b52a,0xf3efe4,0], SKIN=0xe8b48c;
const first=o=>{ o.traverse(m=>{ if(!m.isMesh) return; m.layers.set(1); m.frustumCulled=false; m.renderOrder=6; m.castShadow=m.receiveShadow=false; m.onBeforeRender=R=>R.getContext().depthRange(0,.06); m.onAfterRender=R=>R.getContext().depthRange(0,1); }); return o; };
export function init(g){ G=g; root=new THREE.Group(); G.camera.add(root); skinM=new THREE.MeshLambertMaterial({color:SKIN}); sleeveM=new THREE.MeshLambertMaterial({color:SLEEVE[0]}); arm=new THREE.Group();
  const b=(w,h,d,x,y,z,m)=>{ const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); q.position.set(x,y,z); arm.add(q); return q; }; b(.135,.135,.34,0,0,.05,skinM); b(.155,.155,.34,0,0,.36,sleeveM); b(.045,.05,.09,-.075,.045,-.07,skinM); for(let i=0;i<3;i++) b(.036,.035,.05,-.045+i*.044,-.05,-.135,skinM); root.add(first(arm)); }
function equip(id){ if(cur){ cur.removeFromParent(); cur.traverse(m=>{ if(m.isMesh) m.material.dispose(); }); cur=null; } curId=id; if(!id||!ITEMS[id]) return; const it=ITEMS[id], m=itemMesh(id); m.material=m.material.clone(); cur=new THREE.Group(); cur.add(m); cur.userData={m,base:m.material.color.clone(),em:m.material.emissive.clone()};
  const kind=m.userData.cube?'cube':it.ranged?'bow':(it.dmg&&!it.throw)||it.hoe||it.sickle||it.rod||id==='stick'||id==='torch'?'tool':'food'; cur.userData.kind=kind;
  // Griff bei 0,0: Werkzeug wird unten links im Bild gehalten
  if(kind==='cube'){ m.scale.setScalar(id==='dominik'?.30:.32); m.position.set(-.035,id==='dominik'?.20:.17,-.07); m.rotation.set(.10,id==='dominik'?-.12:.72,0); } else if(kind==='tool'){ const k=id==='stick'||id==='torch'?.55:.86; m.scale.setScalar(k); m.position.set(-.12*k,.33*k,-.30*k); m.rotation.set(0,2.02,0,'YXZ'); m.rotation.z=id==='torch'?-.05:.10; } else if(kind==='bow'){ m.scale.setScalar(.68); m.position.set(-.04,.15,-.12); m.rotation.set(0,1.0,-.35); } else{ m.scale.setScalar(.36); m.position.set(-.03,.15,-.10); m.rotation.set(0,.42,0); } first(cur); root.add(cur); }
const ez=t=>t*t*(3-2*t);
export function update(g,dt){ const p=G.player; time+=dt; const hide=!G.running||!p||p.view||p.dead||p.downT>0||p.sleep||p.state==='trip0'||(p.ride&&(p.ride.kind??p.ride)!=='board'); root.visible=!hide; if(hide) return;
  const id=G.inv?.heldId?.()||''; if(id!==want){ want=id; } if(want!==curId){ eq-=dt*6.5; if(eq<=0){ eq=0; equip(want); } } else eq=Math.min(1,eq+dt*5.2);
  sw+=dt; us+=dt; ea=Math.max(0,ea-dt); const it=ITEMS[curId], eating=ea>0||!!(it&&(it.food||it.drink)&&p.useT>0&&p.useT<1);
  // Wippen und Nachziehen
  const sp=Math.hypot(p.vx||0,p.vz||0), still=G.settings?.bob===false||G.settings?.ruhig; bobA+=((p.onGround&&!still?Math.min(1,sp/5):0)-bobA)*Math.min(1,dt*8); bobT+=dt*(5+sp*1.05); let dy=p.yaw-py; if(dy>3.2) dy-=6.283; if(dy<-3.2) dy+=6.283; lagX+=(THREE.MathUtils.clamp(dy*1.4,-.09,.09)-lagX)*Math.min(1,dt*12); lagY+=(THREE.MathUtils.clamp((p.pitch-pp)*1.4,-.07,.07)-lagY)*Math.min(1,dt*12); py=p.yaw; pp=p.pitch;
  const asp=Math.min(1,G.camera.aspect/1.35), kind=cur?.userData.kind; let x=.46*asp,y=-.40,z=-.68, rx=0,ry=0,rz=0; if(!cur){ x=.50*asp; y=-.44; z=-.62; }
  x+=Math.sin(bobT)*.016*bobA+lagX; y+=-Math.abs(Math.cos(bobT))*.022*bobA-lagY+Math.sin(time*1.5)*.004-(1-ez(eq))*.55; if(p.vy) y-=THREE.MathUtils.clamp(p.vy*.006,-.05,.05);
  const S=kind==='tool'?.30:.26; if(sw<S){ const t=sw/S, a=Math.sin(Math.sqrt(t)*Math.PI), b=Math.sin(t*t*Math.PI); x-=a*(kind==='tool'?.34:.22); y+=Math.sin(Math.sqrt(t)*Math.PI*2)*.12+a*.06; z-=a*.18; rx-=b*(kind==='tool'?1.15:.55); ry+=a*.45; rz+=a*.35; }
  if(us<.24){ const a=Math.sin(us/.24*Math.PI); z-=a*.16; y+=a*.07; rx-=a*.35; }
  if(eating){ x=.10; y=-.27+Math.sin(time*21)*.016; z=-.48; ry=-.35; rx=.12; } if(p.blocking){ x=.20*asp; y=-.30; z=-.55; rz=.95; ry=.5; } if(kind==='bow'&&p.charge>0){ x=.24*asp; y=-.24; z=-.60+p.charge*.10; ry=-.2; x+=p.charge>=1?Math.sin(time*46)*.003:0; }
  root.position.set(x,y,z); root.rotation.set(rx,ry,rz); arm.position.set(.045,-.045,.10); arm.rotation.set(.42,.30,.12); if(!cur){ arm.position.set(.02,.02,0); arm.rotation.set(.42,.34,.15); }
  if((lt-=dt)<0){ lt=.15; const c=G.camera.position, l=lightAt(c.x,c.y,c.z), o=l.sky*(1-.0)+0; lit=Math.max(.14,Math.min(1.25,o*.85+l.blk*.75+.1)); const k=curId==='torch'||curId==='lantern'?Math.max(lit,1):lit; skinM.color.setHex(SKIN).multiplyScalar(k); const s=SLEEVE[p.skin||0]; sleeveM.color.setHex(s||SKIN).multiplyScalar(k); const e=Math.max(0,l.blk-.15)*.22*(G.night?1:.4); for(const m of [skinM,sleeveM]) m.emissive.copy(m.color).multiplyScalar(e); if(cur){ const u=cur.userData; u.m.material.color.copy(u.base).multiplyScalar(k); if(!u.em.r&&u.m.material.map){ const f=.16*k*(G.night?.35:1); u.m.material.emissiveMap=u.m.material.map; u.m.material.emissive.setRGB(f+e,f+e*.8,f+e*.55); } } } }
export const swing=()=>{ if(sw>.16) sw=0; }, use=()=>{ us=0; }, eat=(t=.9)=>{ ea=t; };
