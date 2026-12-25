/* Ankuendigungen am Boden: rot heisst gleich wehtun. Die Flaeche fuellt sich, ist sie voll, schlaegt es ein.
   Dazu Pfuetzen/Feuer (zone), Effekte der Simulation (fx), Bau-Geist und feuchte Aecker. */
import {BLOCKS,B} from '../../shared/data/blocks.js';
let G,T,plane,wall,ghost,wetM; const L=[], Z=new Map(), W=new Set();
const COL={'':[1,.16,.08],fire:[1,.42,.05],ice:[.3,.8,1],slime:[.45,.9,.15],sand:[1,.75,.25],dirt:[.85,.5,.2],gold:[1,.8,.2]};
const MODE={circle:0,donut:1,cone:2,line:3,wave:4,pulse:5,beam:6,pull:7,zone:8,aim:3};
// Flaeche einen Hauch zur Kamera gezogen, damit kleine Bodenwellen sie nicht verschlucken
const VS=`varying vec2 p; uniform float uPull; void main(){ p=position.xz*2.; vec4 m=modelViewMatrix*vec4(position,1.); vec4 c=projectionMatrix*m; float l=length(m.xyz); vec4 q=projectionMatrix*vec4(m.xyz*(1.-min(uPull,l*.4)/l),1.); c.z=q.z/q.w*c.w; gl_Position=c; }`;
const FS=`varying vec2 p; uniform vec3 uC; uniform float uK,uF,uT,uA,uB,uS; 
void main(){ float d=length(p),a=0.,e=.05/uS*8.; int k=int(uK+.5);
 if(k==0){ if(d>1.) discard; a=.16+.26*step(d,uF)+smoothstep(1.-e,1.,d)*.75+.12*smoothstep(uF-e*2.,uF,d)*step(d,uF); }
 else if(k==1){ if(d>1.||d<uB) discard; a=.22+.3*uF+(smoothstep(1.-e*.6,1.,d)+1.-smoothstep(uB,uB+e*.6,d))*.7+.08*sin(d*60.-uT*9.); }
 else if(k==2){ float g=abs(atan(p.x,-p.y)); if(d>1.||g>uB) discard; a=.14+.28*step(d,uF)+smoothstep(uB-.07,uB,g)*.5+smoothstep(1.-e,1.,d)*.6; }
 else if(k==3){ vec2 q=abs(p); float y=(1.-p.y)*.5; a=.16+.28*step(y,uF)+smoothstep(.82,1.,q.x)*.6+.16*step(.5,fract(y*uB-uT*2.))*step(q.x,.5); }
 else if(k==4||k==5){ float w=k==4?.55/uS:.9/uS; float r=abs(d-uF); if(r>w||d>1.) discard; a=(1.-r/w)*(k==4?1.1:.6*(1.-uF)); }
 else if(k==7){ if(d>1.) discard; float s=fract(d*4.+uT*1.6); a=.12+.4*smoothstep(.75,1.,s)*(1.-d*.4); }
 else { if(d>1.+.06*sin(atan(p.y,p.x)*7.+uT*2.)) discard; a=.42+.14*sin(d*16.-uT*4.)+.2*smoothstep(.8,1.,d); a*=min(1.,uF*4.); }
 gl_FragColor=vec4(uC,min(.92,a*uA)); }`;
// Senkrechter Schein am Rand: macht Kreise auch von der Seite und in Mulden lesbar
const VW=`varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, FW=`varying float h; uniform vec3 uC; uniform float uA; void main(){ gl_FragColor=vec4(uC,(1.-h)*(1.-h)*uA); }`;
const mat=(c,k,pull=.9)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uC:{value:new T.Color(...c)},uK:{value:k},uF:{value:0},uT:{value:0},uA:{value:1},uB:{value:0},uS:{value:4},uPull:{value:pull}}});
const wmat=(c,a)=>new T.ShaderMaterial({vertexShader:VW,fragmentShader:FW,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uC:{value:new T.Color(...c)},uA:{value:a}}});
export function init(g){ G=g; T=G.THREE; plane=new T.PlaneGeometry(1,1); plane.rotateX(-Math.PI/2); wall=new T.CylinderGeometry(1,1,1,40,1,true); wall.translate(0,.5,0); G.ents.tele=add; G.ents.wet=W;
  G.net.on('tele',add); G.net.on('zone',zone); G.listen('sys:mobs',s=>{ for(const z of s?.zones||[]) zone(z); });
  G.net.on('wet',m=>{ for(const c of m.l) W.add(c.join()); wetT=0; }); G.listen('sys:crops',s=>{ W.clear(); for(const c of s?.wet||[]) W.add(c.join()); wetT=0; });
  G.net.on('fx',m=>{ const n={slam:26,crash:22,dig:18,ice:14,fire:14,splat:14,star:20}[m.k]||14, near=Math.hypot(m.x-G.player.x,m.z-G.player.z); const k={slam:'dust',crash:'dust',rise:'dig',swipe:'spark',ringfire:'flame',star:'dust',frost:'snow',splat:'slime',ice:'ice',fire:'flame',bones:'dust'}[m.k]||m.k;
    if(m.k==='slam'||m.k==='crash'){ G.gfx.fx('slam',m.x,m.y,m.z,{r:m.r||2}); } else if(m.k==='ringfire'||m.k==='star') for(let i=0;i<14;i++){ const a=Math.random()*6.283,r=(m.r||3)*Math.sqrt(Math.random()); G.gfx.fx(k,m.x+Math.cos(a)*r,m.y+.1,m.z+Math.sin(a)*r,{n:3,block:B.dirt}); } else if(m.k==='frost') for(let i=0;i<16;i++){ const a=(m.yaw||0)+(Math.random()-.5)*1.1,r=Math.random()*(m.r||4); G.gfx.fx(k,m.x-Math.sin(a)*r,m.y+Math.random()*.6,m.z-Math.cos(a)*r,{n:2}); } else G.gfx.fx(k,m.x,m.y+.2,m.z,{n,r:m.r,block:B.dirt});
    const s={slam:'slam',crash:'crash',dig:'dig',ice:'shatter',fire:'fireball',ringfire:'explode',star:'slam',splat:'splat',swipe:'whoosh',frost:'freeze',rise:'dig',bones:'bones'}[m.k]; if(s&&near<45) G.sfx(s,{x:m.x,y:m.y+1,z:m.z,vol:.9}); if(/slam|crash|ringfire|star/.test(m.k)) G.gfx.shake(Math.max(0,(m.r||3)*.09-near*.012)); });
  G.listen('world',()=>{ for(const o of L.splice(0)) rm(o); for(const z of Z.values()) rm(z); Z.clear(); });
  ghost=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.004,1.004,1.004)),new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthWrite:false})); ghost.visible=false; G.scene.add(ghost); G.ents.ghost=c=>{ ghost.visible=!!c; if(!c) return; const cr=BLOCKS[c.n]?.cross; ghost.scale.setScalar(cr?.7:1); ghost.position.set(c.x+.5,c.y+(cr?.35:.5),c.z+.5); ghost.material.color.setHex(c.ok?0xffffff:0xff4a3a); ghost.material.opacity=c.ok?.32:.7; };
  const wg=new T.PlaneGeometry(.98,.98); wg.rotateX(-Math.PI/2); wetM=new T.InstancedMesh(wg,new T.MeshBasicMaterial({color:0x1a2a4a,transparent:true,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),400); wetM.count=0; wetM.frustumCulled=false; G.scene.add(wetM); }
const rm=o=>{ o.m?.removeFromParent(); o.m?.material.dispose(); o.wl?.removeFromParent(); o.wl?.material.dispose(); for(const b of o.b||[]){ b.removeFromParent(); b.material.dispose(); } };
function add(o){ if(o.k==='aim'){ return L.push({...o,t:0,aim:true,m:laser()}); } const c=COL[o.c||'']||COL[''], k=MODE[o.k]??0, e={...o,t:0}, m=e.m=new T.Mesh(plane,mat(c,k)); m.renderOrder=3; const r=o.r||1; m.position.set(o.x,o.y+.05,o.z);
  if(o.k==='line'){ m.scale.set(o.w,1,o.len); m.rotation.y=o.yaw; m.position.x-=Math.sin(o.yaw)*o.len/2; m.position.z-=Math.cos(o.yaw)*o.len/2; m.material.uniforms.uB.value=o.len*.6; m.material.uniforms.uS.value=o.len/2; } else if(o.k==='beam'){ m.visible=false; e.b=Array.from({length:o.arms||1},()=>laser(c)); }
  else{ m.scale.set(r*2,1,r*2); m.rotation.y=o.yaw||0; m.material.uniforms.uS.value=r; if(o.k==='donut') m.material.uniforms.uB.value=(o.r2||0)/r; if(o.k==='cone') m.material.uniforms.uB.value=o.w; if(o.soft) m.material.uniforms.uA.value=.55; }
  if(/circle|donut|wave|pulse/.test(o.k)){ const w=e.wl=new T.Mesh(wall,wmat(c,.5)); w.position.set(o.x,o.y,o.z); w.scale.set(r,.7,r); w.renderOrder=4; G.scene.add(w); }
  G.scene.add(m); L.push(e); if(o.k==='circle'&&Math.hypot(o.x-G.player.x,o.z-G.player.z)<r+1.5) G.emit('danger',{x:o.x,z:o.z,dur:o.dur}); }
let _lg; const laser=(c=[1,.2,.1])=>{ _lg||=new T.BoxGeometry(1,1,1).translate(0,0,-.5); const m=new T.Mesh(_lg,new T.MeshBasicMaterial({color:new T.Color(...c),transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending})); m.frustumCulled=false; G.scene.add(m); return m; };
function zone(z){ if(Z.has(z.id)) return; const c=z.k==='bait'?COL.gold:COL[z.k]||COL.fire, m=new T.Mesh(plane,mat(c,8,.5)); m.position.set(z.x,z.y+.04,z.z); m.scale.set(z.r*2,1,z.r*2); m.material.uniforms.uS.value=z.r; m.renderOrder=2; G.scene.add(m); Z.set(z.id,{...z,m,age:0}); }
let wetT=0;
export function update(g,dt){
  for(let i=L.length-1;i>=0;i--){ const e=L[i]; e.t+=dt; if(e.aim){ const m=G.ents.mobs.get(e.id),p=e.pid===G.pid?G.player:G.players.get(e.pid); if(!m||!p||e.t>e.dur){ rm(e); L.splice(i,1); continue; } put(e.m,m.x,m.y+m.h*.85,m.z,p.x,p.y+1.1,p.z,.02+.05*e.t/e.dur); e.m.material.opacity=.25+.6*(e.t/e.dur)*(Math.sin(e.t*40)>0?1:.6); continue; }
    if(e.id&&e.k==='circle'){ const m=G.ents.mobs.get(e.id); if(m){ e.m.position.set(m.x,m.y+.05,m.z); e.wl.position.set(m.x,m.y,m.z); } else if(e.t>.3){ rm(e); L.splice(i,1); continue; } }
    const u=e.m.material.uniforms, wait=e.wait||0, f=Math.min(1,Math.max(0,e.t-(e.k==='wave'?wait:0))/e.dur); u.uT.value=e.t; u.uF.value=e.k==='wave'?Math.min(1,(.5+Math.max(0,e.t-wait)*e.sp)/e.r):e.k==='pulse'?1-Math.pow(1-f,2):f; if(e.wl){ if(e.k==='wave'||e.k==='pulse'){ const s=Math.max(.01,e.r*u.uF.value); e.wl.scale.set(s,e.k==='wave'?1.1:.9,s); e.wl.material.uniforms.uA.value=e.k==='wave'?.9:.6*(1-f); } else e.wl.material.uniforms.uA.value=.25+.55*f; }
    if(e.k==='beam'){ const on=e.t>wait, b=G.ents.mobs.get(e.id), a=e.yaw+(on?(e.t-wait)*e.sp:0); e.b.forEach((q,j)=>{ const g=a+j*Math.PI*2/e.arms, x=b?b.x:e.x,z=b?b.z:e.z, y=e.y; put(q,x,y,z,x-Math.sin(g)*e.len,y,z-Math.cos(g)*e.len,on?.42+Math.sin(e.t*40)*.06:.05); q.material.opacity=on?.85:.35+.3*Math.sin(e.t*24); if(on&&Math.random()<dt*20){ const r=Math.random()*e.len; G.gfx.fx('spark',x-Math.sin(g)*r,e.y-.8,z-Math.cos(g)*r,{n:2}); } }); if(!b&&e.t>.5) e.t=1e9; }
    const over=e.t-(e.dur+(e.k==='wave'?wait:0)); if(over>0){ if(e.k==='circle'||e.k==='line'||e.k==='cone'||e.k==='donut'){ u.uA.value=Math.max(0,1.6-over*8); if(over<.2) continue; } rm(e); L.splice(i,1); } }
  for(const [id,z] of Z){ z.t-=dt; z.age+=dt; z.m.material.uniforms.uT.value=z.age; z.m.material.uniforms.uF.value=Math.min(z.age*1.2,z.t*.6); if(Math.random()<dt*7) G.gfx.fx({fire:'flame',slime:'slime',ice:'snow',sand:'dust',bait:'sparkle'}[z.k]||'dust',z.x+(Math.random()-.5)*z.r*1.4,z.y+.1,z.z+(Math.random()-.5)*z.r*1.4,{n:1}); if(z.t<=0){ rm(z); Z.delete(id); } }
  if((wetT-=dt)<=0){ wetT=1.5; let n=0; const m=new T.Matrix4(), p=G.player; for(const k of W){ const [x,y,z]=k.split(',').map(Number), b=BLOCKS[G.world.get(x,y,z)]; if(!b?.crop){ W.delete(k); continue; } if(n<400&&Math.hypot(x-p.x,z-p.z)<50) wetM.setMatrixAt(n++,m.makeTranslation(x+.5,y+.012,z+.5)); } wetM.count=n; wetM.instanceMatrix.needsUpdate=true; } }
function put(m,ax,ay,az,bx,by,bz,w){ m.position.set(ax,ay,az); m.lookAt(ax*2-bx,ay*2-by,az*2-bz); m.scale.set(w,w,Math.hypot(bx-ax,by-ay,bz-az)); }
