/* Kampf aus Spielersicht: Schlagbogen, Blocken, Schiessen, Werfen, Haken. Sofortige Rueckmeldung hier,
   ueber Schaden entscheidet die Simulation (shared/sim/mobs.js). */
import {ITEMS} from '../../shared/data/items.js'; import {BLOCKS} from '../../shared/data/blocks.js'; import {weapon,SHOTS} from '../../shared/sim/combat.js'; import {ray,los} from '../../shared/sim/phys.js';
let G,p,cd=0,want=0,dogT=0,hookT=0;
export function init(g){ G=g; p=G.player; p.blockAt=0;
  G.listen('blocked',({perfect,m})=>{ if(perfect&&m) G.net.send({t:'guard',id:m}); });
  G.net.on('altarOk',m=>{ G.inv.take(m.item,m.n); }); G.net.on('altarNo',m=>p.say(m.txt,'schlecht'));
  G.blockUse.altar={hint:c=>{ const a=altar(c); return a?`Boss rufen (${3}× ${ITEMS[a.need].nm})`:'Altar'; },open:c=>{ const a=altar(c); if(!a) return p.say('Dieser Altar schweigt.'); if(G.inv.count(a.need)<3) return p.say(`Der Altar verlangt 3× ${ITEMS[a.need].nm}. Die Bennis hier tragen sie bei sich.`); G.net.send({t:'altar',...c}); }}; }
const altar=c=>{ const b=G.world.poi.bosses.find(b=>Math.hypot(b.x-c.x,b.z-c.z)<(b.r||14)+8); return b&&G.MOBS[b.kind]; };
const eye=()=>G.eye;
export function update(dt,i){
  cd-=dt; want-=dt; dogT-=dt; hookT-=dt; const id=G.inv.heldId(), it=ITEMS[id]||{}, T=G.target, w=weapon(id), pr=i.pressed.has('primary'), se=i.pressed.has('secondary');
  if(i.pressed.has('dog')){ if(!(p.trip>0)) p.say('Die Hunde kommen nur im LSDominik-Rausch.'); else if(dogT<=0){ dogT=.4; const e=eye(); G.net.send({t:'dog',x:e.x+e.dx,y:e.y+e.dy,z:e.z+e.dz,vx:e.dx*17,vy:e.dy*17+2,vz:e.dz*17}); G.sfx('bark',{vol:.8,net:true}); G.gfx.hand.swing(); } }
  if(p.ride&&p.ride.kind!=='boat'&&p.ride.kind!=='board'){ p.blocking=false; return; }
  // Blocken: Schwert oder Pfanne vor sich halten, solange es sonst nichts zu tun gibt
  const bl=!!w.block&&i.secondary&&!T?.use&&!T?.harvest&&T?.kind!=='player'&&!i.primary; if(bl&&!p.blocking) p.blockAt=G.now; p.blocking=bl;
  // Spannen und Loslassen
  if(it.charge){ if(i.primary&&!T?.use){ if(!G.inv.count(it.ranged)){ if(pr) p.say('Keine Pfeile mehr.'); p.charge=0; } else if(cd<=0){ if(!p.drawing) G.sfx('draw',{vol:.4}); p.drawing=true; p.charge=Math.min(1,p.charge+dt/.75); } } else if(p.drawing){ if(p.charge>.18&&G.inv.take(it.ranged,1)){ shoot('arrow',id,it.sp*(.45+.55*p.charge),{ch:p.charge}); G.sfx('bow',{vol:.6,net:true}); cd=.25; } p.drawing=false; p.charge=0; } return; }
  p.drawing=false; p.charge=0;
  if(it.ranged){ if(i.primary&&cd<=0){ if(!G.inv.take(it.ranged,1)){ if(pr) p.say(`Die Schleuder braucht ${ITEMS[it.ranged].nm}s.`); } else{ cd=.46; shoot(it.ranged,id,it.sp); G.sfx('sling',{vol:.6,net:true}); G.gfx.hand.swing(); } } G.swung=true; return; }
  if(it.throw||it.bait){ if((pr||se&&!T?.use||i.primary&&cd<-.15)&&cd<=0){ G.inv.useHeld(1); cd=.42; shoot(id,id,it.sp||12); G.sfx(id==='cracker'?'fuse':'throw',{vol:.6,net:true}); G.gfx.hand.swing(); } G.swung=true; return; }
  if(it.grapple){ if((pr||se&&!T?.use)&&hookT<=0){ if(p.hook) p.hook=null; else{ const e=eye(),h=ray(G.world,e.x,e.y,e.z,e.dx,e.dy,e.dz,30); if(!h) p.say('Zu weit weg. Der Haken reicht 30 Blöcke.'); else{ hookT=.8; p.hook={x:e.x+e.dx*h.dist,y:e.y+e.dy*h.dist,z:e.z+e.dz*h.dist,t:0}; p.onGround=false; G.sfx('hook',{vol:.7,net:true}); G.net.send({t:'relay',k:'hook',x:p.hook.x,y:p.hook.y,z:p.hook.z}); } } G.gfx.hand.swing(); } G.swung=true; return; }
  if(it.rod) return;
  if(pr) want=.18;
  if(T?.kind==='vehicle'&&pr){ G.net.send({t:'vehTake',id:T.v.id}); G.gfx.hand.swing(); return; }
  if(cd<=0&&(want>0||i.primary)) swing(w,T,want>0,i);
}
const SFX={sword:'swing',axe:'swingheavy',hammer:'swingheavy',pan:'swing',fist:'swing',pick:'swing',shovel:'swing'};
function swing(w,T,fresh,i){
  const e=eye(), l=[]; let main=T?.kind==='mob'?T.mob:null;
  for(const m of G.ents.mobs.values()){ if(m.dead||m.under) continue; if(m!==main&&(m.cfg.peaceful)) continue; const cx=m.x,cy=Math.max(m.y+.1,Math.min(m.y+m.h,e.y-.2)),cz=m.z, dx=cx-e.x,dy=cy-e.y,dz=cz-e.z,d=Math.hypot(dx,dy,dz)||.01, flat=Math.hypot(dx,dz)||.01; if(d-m.hw>w.range) continue;
    const dot=(dx*e.dx+dz*e.dz)/flat/(Math.hypot(e.dx,e.dz)||.01); if(m!==main&&(dot<w.arc||Math.abs(dy)>2.6)) continue; if(!los(G.world,e.x,e.y,e.z,cx,cy,cz)&&!los(G.world,e.x,e.y,e.z,cx,m.y+m.h*.85,cz)) continue; l.push([m===main?-1:d-dot,m]); }
  // Auf einen Block gezielt und niemand in Reichweite: das ist Abbauen, kein Schlag
  if(!l.length&&T?.kind==='block'&&!(w.cls==='hammer'&&p.vy<-3)) return; if(!l.length&&!fresh) return;
  let parry=false; for(const s of G.ents.shots.values()) if(!s.mine&&!s.o&&s.id>0&&Math.hypot(s.x-e.x,s.y-e.y,s.z-e.z)<3.9&&((s.x-e.x)*e.dx+(s.z-e.z)*e.dz)>-.5){ G.net.send({t:'parry',id:s.id}); parry=true; }
  const haste=p.has('strength')?.92:1; cd=w.cd*haste; want=0; G.swung=true; G.gfx.hand.swing(); G.emit('swing',{w:w.cls}); G.sfx(SFX[w.cls],{vol:.5,net:true}); if(p.safeT>0&&p.safeT<4.5) p.safeT=0;
  if(parry){ G.sfx('parry',{vol:.8,net:true}); G.gfx.shake(.12); G.gfx.fx('spark',e.x+e.dx,e.y+e.dy,e.z+e.dz,{n:12}); }
  const fall=!p.onGround&&p.vy<-1.2&&!p.inWater&&!p.ride, smash=w.cls==='hammer'; if(smash) impact(w,fall);
  if(!l.length) return; l.sort((a,b)=>a[0]-b[0]); const hit=l.slice(0,w.max).map(a=>a[1]), crit=fall, n=Math.hypot(e.dx,e.dz)||1;
  G.net.send({t:'hit',ids:hit.map(m=>m.id),w:w.id,crit,ch:smash?(fall?1:.4):1,dx:e.dx/n,dz:e.dz/n,sp:p.sprinting}); if(p.sprinting&&!smash){ p.vx*=.6; p.vz*=.6; }
  for(const m of hit) G.ents.flash(m,crit); p.punch=crit?1:.5; G.gfx.shake(crit||smash?.22:.09); G.sfx(w.cls==='pan'?'pan':w.cls==='fist'?'punch':'hit',{x:hit[0].x,y:hit[0].y+1,z:hit[0].z,vol:.8,net:true});
  for(const m of hit) G.gfx.fx(crit?'crit':'hit',m.x-e.dx*m.hw,m.y+m.h*.6,m.z-e.dz*m.hw,{n:crit?14:7}); void i; void BLOCKS;
}
function impact(w,fall){ const e=eye(),x=p.x+e.dx*2,z=p.z+e.dz*2; setTimeout(()=>{ if(!G.running) return; G.ents.tele({k:'pulse',x,y:p.y,z,r:fall?4:2.6,dur:.3,c:'gold'}); G.gfx.fx('dust',x,p.y+.1,z,{n:fall?22:10}); G.gfx.shake(fall?.4:.2); G.sfx('slam',{vol:.7,net:true}); },90); }
function shoot(k,id,sp,o={}){ const e=eye(), s=Math.cos(p.yaw)*.22,c=-Math.sin(p.yaw)*.22, ox=e.x+s+e.dx*.5,oy=e.y-.16+e.dy*.5,oz=e.z+c+e.dz*.5, far=ray(G.world,e.x,e.y,e.z,e.dx,e.dy,e.dz,40), D=Math.max(4,far?far.dist:40);
  // Aus der Hand, aber auf das Fadenkreuz
  let vx=e.x+e.dx*D-ox,vy=e.y+e.dy*D-oy,vz=e.z+e.dz*D-oz; const l=Math.hypot(vx,vy,vz); vx=vx/l*sp; vy=vy/l*sp+(SHOTS[k].g>12?2:.6); vz=vz/l*sp; if(ITEMS[id].throw){ vx+=p.vx*.5; vz+=p.vz*.5; }
  G.ents.fire(k,ox,oy,oz,vx,vy,vz,{mine:true,w:id,...o}); const r=v=>Math.round(v*100)/100; G.net.send({t:'relay',k:'shot',s:k,x:r(ox),y:r(oy),z:r(oz),vx:r(vx),vy:r(vy),vz:r(vz)}); p.kick=(p.kick||0)+.018; }
