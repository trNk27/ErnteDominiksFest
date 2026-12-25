/* Gegner und Tiere im Bild: weiche Positionen aus den 10-Hz-Meldungen, Haltung, Treffer, Tod, Stimmen. */
import {MOBS,MOBK,ST,FL} from '../../shared/data/mobs.js'; import {angDiff,boxRay} from '../../shared/sim/phys.js';
import {asset} from './looks.js'; import {instance} from './voxel.js'; import {poseMob} from './anim.js'; import {Bar} from './nums.js';
const LAG=.13, SC={spider:.95,boss_ice:1,mini:1};
let G,T; const V=new Map(), dying=[], N=[], VOICE={benni:1,dribbler:1.35,spider:.8,thief:1.3,boomer:1.1,center:.6,cursed:1.5,frosty:.95,mummy:.65,blaze:.85,shielder:.8,ref:1.2,mole:.9,golden:1.6};
export function init(g){ G=g; T=G.THREE; G.ents.mobs=V; G.ents.flash=(m,crit)=>{ m.hurtT=.22; m.stop=crit?.09:.05; m.seen=G.now; };
  G.ents.pick=(e,max,pad)=>{ let b=null,bd=max; for(const m of V.values()){ if(m.dead||m.under) continue; const h=m.hw+pad,d=boxRay(e.x,e.y,e.z,e.dx,e.dy,e.dz,m.x-h,m.y-.05,m.z-h,m.x+h,m.y+m.h+.15,m.z+h); if(d!=null&&d<bd){ bd=d; b=m; } } return b&&{m:b,d:bd}; };
  G.ents.mobModel=kind=>{ const v=make(0,kind,true); return {root:v.root,view:v,update(dt,o={}){ Object.assign(v,o); v.t+=dt; v.age+=dt; v.stT+=dt; v.g+=dt*8*v.mv; apply(v); },dispose:()=>v.inst.dispose()}; };
  G.net.on('mobs',m=>{ const l=m.l,t=G.now,ids=new Set(); for(let i=0;i<l.length;i+=9){ const id=l[i],k=MOBK[l[i+1]]; if(!k) continue; ids.add(id); let v=V.get(id); if(!v) V.set(id,v=make(id,k)); if(!v.buf.length) Object.assign(v,{x:l[i+2],y:l[i+3],z:l[i+4],yaw:l[i+5]}); v.buf.push([t,l[i+2],l[i+3],l[i+4],l[i+5]]); if(v.buf.length>8) v.buf.shift(); v.hp=l[i+6]/100; state(v,l[i+7]); v.fl=l[i+8]; v.under=v.st===ST.burrow; v.sheared=!!(v.fl&FL.sheared); v.carry=!!(v.fl&FL.carry); v.rage=!!(v.fl&FL.rage); }
    for(const [id,v] of V) if(!ids.has(id)) drop(v); });
  G.net.on('mobHurt',m=>{ const v=V.get(m.id), mine=m.pid===G.pid; if(!v) return; if(m.stun){ G.ents.num(v.x,v.y+v.h+.5,v.z,'Pariert!',{color:'#ffe14a',size:1.1}); return; } if(m.blk){ if(mine||near(v)<14){ G.ents.num(v.x,v.y+v.h+.3,v.z,v.fl&FL.immune?'Unverwundbar':'Geblockt',{color:'#bfd4e0',size:.8}); G.sfx('block',{x:v.x,y:v.y+1,z:v.z,vol:.6}); G.gfx.fx('spark',v.x,v.y+v.h*.6,v.z,{n:6}); } return; }
    if(!mine) v.hurtT=.22; v.seen=G.now; if(m.dmg>0&&(mine||near(v)<22)) G.ents.num(v.x,v.y+v.h+.25,v.z,String(Math.max(1,Math.round(m.dmg))),{color:m.crit?'#ffd24a':mine?'#ffffff':'#c9c2b4',size:m.crit?1.5:mine?1:.75}); if(mine&&m.crit) G.sfx('crit',{x:v.x,y:v.y,z:v.z,vol:.6}); });
  G.net.on('mobDead',m=>{ const v=V.get(m.id), kind=MOBK[m.k], mine=m.pid===G.pid; if(m.how!=='weg') G.emit('mobDied',{kind,x:m.x,y:m.y,z:m.z,mine,pid:m.pid}); if(!v) return; V.delete(m.id); v.dead=true; v.how=m.how; v.dieT=0; if(v.bar) v.bar.show(false); dying.push(v);
    if(m.how==='weg'){ G.gfx.fx('poof',m.x,m.y+.6,m.z,{n:6}); return; } if(near(v)<40) G.sfx(v.cfg.peaceful?'animalDie':v.cfg.ai==='boss'?'bossDie':'mobDie',{x:m.x,y:m.y+1,z:m.z,vol:.8,rate:VOICE[kind]||1}); if(mine&&!v.cfg.peaceful){ G.gfx.shake(.1); v.stop=.06; } });
  G.net.on('say',m=>{ const v=V.get(m.id); if(!v) return; const S={whistle:'whistle',steal:'giggle',love:'love',shear:'shear',roar:'roar',shield:'shield',break:'crack',enrage:'roar',slurp:'slurp',split:'splat'}[m.k]; G.sfx(S||m.k,{x:v.x,y:v.y+v.h,z:v.z,vol:m.k==='roar'||m.k==='enrage'?1.2:.8}); if(m.k==='love') G.gfx.fx('heart',v.x,v.y+v.h+.3,v.z,{n:5}); if(m.k==='enrage') G.ents.num(v.x,v.y+v.h+1,v.z,'Jetzt reicht es ihm!',{color:'#ff5a3a',size:1.4}); if(m.k==='roar') G.gfx.shake(.5); });
  G.listen('world',()=>{ for(const v of V.values()) v.inst.dispose(),v.root.removeFromParent(); V.clear(); for(const v of dying) v.inst.dispose(),v.root.removeFromParent(); dying.length=0; });
}
const near=v=>G.player?Math.hypot(v.x-G.player.x,v.y-G.player.y,v.z-G.player.z):0;
function drop(v){ V.delete(v.id); v.dead=true; v.how='weg'; v.dieT=.3; dying.push(v); }
function state(v,s){ if(s===v.st) return; const o=v.st; v.st=s; v.stT=0; if(near(v)>32||v.cfg.peaceful) return; const at={x:v.x,y:v.y+1,z:v.z}, r=VOICE[v.kind]||1;
  if(s===ST.wind||s===ST.wind2||s===ST.wind3) G.sfx(v.kind==='cursed'?'shriek':v.kind==='guard'?'charge':'windup',{...at,vol:.55,rate:r}); else if(s===ST.fuse) G.sfx('fuse',{...at,vol:1}); else if(s===ST.strike) G.sfx('whoosh',{...at,vol:.5,rate:r}); else if(s===ST.air&&o!==ST.air&&v.kind!=='mini') G.sfx(v.kind==='slime'||v.kind==='boss_swamp'?'squish':'hop',{...at,vol:.4}); else if(s===ST.stun) G.ents.num(v.x,v.y+v.h+.4,v.z,'★',{color:'#ffe14a',size:.9}); }
export function make(id,kind,still){ const cfg=MOBS[kind], ghost=kind==='cursed'?.86:kind==='slime'||kind==='mini'?.88:1, inst=instance(T,asset(T,kind),{alpha:ghost}), root=new T.Group(); root.add(inst.root); if(!still) G.scene.add(root);
  return {id,kind,cfg,nm:cfg.nm,inst,b:inst.b,root,x:0,y:0,z:0,yaw:0,hw:cfg.w/2,h:cfg.h,hp:1,st:0,stT:0,fl:0,buf:[],g:Math.random()*6,mv:0,t:Math.random()*20,seed:Math.random()*6.28,age:still?9:0,hurtT:0,stop:0,pose:{},pitch:0,look:0,scream:3+Math.random()*9,seen:-9,scale:1,night:true}; }
function apply(v){ const P=v.pose; poseMob(v); const r=v.inst.root, s=v.scl||1; r.position.y=P.y; r.rotation.set(P.rx,0,P.rz); r.scale.set(P.sx*s,P.sy*s,P.sz*s); }
export function update(g,dt){
  const now=G.now, cam=G.camera.position, dark=G.night?1:.25;
  for(const v of V.values()){
    // Position zwischen den letzten Meldungen
    const at=now-LAG,b=v.buf; while(b.length>2&&b[1][0]<=at) b.shift(); const a=b[0],c=b[1]; if(!a) continue; let x=a[1],y=a[2],z=a[3],yw=a[4]; if(c){ const f=Math.max(0,Math.min(1,(at-a[0])/Math.max(.02,c[0]-a[0]))); if(Math.hypot(c[1]-a[1],c[3]-a[3])<6){ x+=(c[1]-a[1])*f; y+=(c[2]-a[2])*f; z+=(c[3]-a[3])*f; } yw+=angDiff(c[4],a[4])*f; }
    if(v.stop>0){ v.stop-=dt; } else{ const vx=(x-v.x)/Math.max(dt,.001),vz=(z-v.z)/Math.max(dt,.001),sp=Math.min(14,Math.hypot(vx,vz)); v.vyS=(v.vyS||0)+((y-v.y)/Math.max(dt,.001)-(v.vyS||0))*Math.min(1,dt*14); v.x=x; v.y=y; v.z=z; v.yaw=yw; v.sp=(v.sp||0)+(sp-(v.sp||0))*Math.min(1,dt*9); v.mv=Math.min(1,v.sp/2.2); v.g+=dt*v.sp*(v.cfg.ai==='boss'?1.15:2.5/Math.sqrt(v.cfg.h)); v.t+=dt; v.stT+=dt; v.age+=dt; }
    const d=Math.hypot(v.x-cam.x,v.y-cam.y,v.z-cam.z); v.hurtT=Math.max(0,v.hurtT-dt); v.land=Math.max(0,(v.land||0)-dt*4);
    v.root.position.set(v.x,v.y,v.z); v.root.rotation.y=v.yaw; v.night=G.night; v.angry=v.hp<1;
    const boss=v.cfg.ai==='boss'; if(v.kind==='boss_swamp'){ v.scl=1; const w=v.hp<=.4?.64:v.hp<=.7?.82:1; v.scale+=(w-v.scale)*Math.min(1,dt*3); v.h=v.cfg.h*v.scale; v.hw=v.cfg.w/2*v.scale; } else v.scl=(SC[v.kind]||1)*(v.fl&FL.elite?1.18:1);
    // Blickkontakt mit dem Spieler
    const p=G.player; if(p){ const dx=p.x-v.x,dz=p.z-v.z,l=Math.hypot(dx,dz); if(l<16&&!v.cfg.peaceful){ v.pitch+=(Math.max(-.6,Math.min(.6,Math.atan2(p.y+1.4-v.y-v.h*.85,l||1)))-v.pitch)*Math.min(1,dt*6); v.look+=(Math.max(-.8,Math.min(.8,angDiff(Math.atan2(-dx,-dz),v.yaw)))-v.look)*Math.min(1,dt*6); } }
    if(v.cfg.peaceful&&v.kind!=='x'){ if(v.peck>0) v.peck-=dt; else if(v.mv<.1&&Math.random()<dt*.35) v.peck=1.4; v.flap=v.mv>.8&&v.sp>2.4||v.hurtT>0; }
    if(d<78||boss) apply(v);
    const u=v.inst.u, blink=v.st===ST.fuse?(Math.sin(v.stT*v.stT*26)>0?.65:0):0; if(v.fl&FL.immune) u.uFlash.value.set(1,.85,.3,.22+.12*Math.sin(v.t*6)); else if(v.hurtT>0) u.uFlash.value.set(1,.25,.2,v.hurtT/.22*.62); else if(blink) u.uFlash.value.set(1,1,1,blink); else if(v.fl&FL.slow) u.uFlash.value.set(.55,.85,1,.28); else if(v.fl&FL.rage) u.uFlash.value.set(1,.35,.1,.16+.08*Math.sin(v.t*12)); else u.uFlash.value.w=0;
    if((v.litT=(v.litT||0)-dt)<=0){ v.litT=.3+Math.random()*.2; v.lit=Math.min(1,Math.max(0,G.lights?.at(v.x,v.y+1,v.z)||0)/13); } const L=v.lit*dark*.75; u.uLit.value.setRGB(L,L*.78,L*.5); v.inst.mat.emissiveIntensity=(v.fl&FL.blood?1.5:.35+dark*.75);
    if(v.fl&FL.burn&&Math.random()<dt*14) G.gfx.fx('flame',v.x+(Math.random()-.5)*v.hw,v.y+Math.random()*v.h,v.z+(Math.random()-.5)*v.hw,{n:1}); if(v.fl&FL.elite&&Math.random()<dt*5||v.kind==='golden'&&Math.random()<dt*7) G.gfx.fx('sparkle',v.x+(Math.random()-.5),v.y+Math.random()*v.h,v.z+(Math.random()-.5),{n:1}); if(v.under&&Math.random()<dt*12) G.gfx.fx('dig',v.x,v.y+.2,v.z,{n:2,block:3});
    v.root.visible=!(v.st===ST.burrow&&boss);
    // Balken: nur wer verletzt ist oder angesehen wird
    const aim=G.target?.mob===v, show=!boss&&!v.under&&v.st!==ST.down&&d<26&&(aim||now-v.seen<4&&v.hp<1); if(show&&!v.bar) v.bar=new Bar(v.root,Math.max(.8,v.cfg.w*1.25),v.fl&FL.elite); if(v.bar){ if(v.bar.on!==show) v.bar.show(show); if(show) v.bar.set(v.h*v.scl+.62+(v.kind==='benni'||v.kind==='shielder'?.25:0),v.hp,dt); }
    if(!v.cfg.peaceful&&VOICE[v.kind]&&d<20&&(v.scream-=dt)<=0){ v.scream=9+Math.random()*12; G.sfx('scream',{x:v.x,y:v.y+1.5,z:v.z,vol:.55,rate:VOICE[v.kind]*(.95+Math.random()*.1)}); } else if(v.cfg.peaceful&&d<16&&(v.scream-=dt)<=0){ v.scream=8+Math.random()*16; G.sfx(v.kind,{x:v.x,y:v.y+.5,z:v.z,vol:.4}); }
  }
  for(let i=dying.length-1;i>=0;i--){ const v=dying[i]; if(v.stop>0){ v.stop-=dt; continue; } v.dieT+=dt; const k=v.how==='weg'?Math.min(1,v.dieT/.5):Math.min(1,v.dieT/.75), r=v.inst.root, s=v.scl||1;
    if(v.how==='weg'){ r.scale.setScalar(s*(1-k)); r.position.y-=dt; } else if(v.how==='boom'){ r.scale.setScalar(s*(1+k*.5)*(k<.2?1:.001)); if(k>=.2) v.dieT=9; } else if(v.kind==='slime'||v.kind==='mini'||v.kind==='jar'){ r.scale.set(s*(1+k),s*Math.max(.02,1-k*1.2),s*(1+k)); } else{ const q=k*k*(3-2*k); r.rotation.x=1.5*Math.min(1,q*1.35)*(v.back?-1:-1); r.position.y=.15*q; if(k>.62) r.scale.setScalar(s*(1-(k-.62)/.38)); }
    v.inst.u.uFlash.value.set(1,.3,.2,(1-k)*.5); if(v.dieT>=(v.how==='weg'?.5:.75)){ if(v.how!=='weg'&&!v.puff){ G.gfx.fx(v.cfg.ai==='boss'?'bossPoof':'poof',v.x,v.y+.4,v.z,{n:v.cfg.ai==='boss'?70:16}); if(v.cfg.ai==='boss') G.gfx.shake(1); } v.inst.dispose(); v.root.removeFromParent(); dying.splice(i,1); } }
}
void N;
