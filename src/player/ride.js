/* Fahren: Skateboard (Schwung), Boot, Gleitschirm (Fallen gegen Fahrt tauschen), Monstertruck (bricht durch). */
import {move,hits} from '../../shared/sim/phys.js'; import {VEH} from '../../shared/sim/vehicles.js'; import {BLOCKS,B} from '../../shared/data/blocks.js';
let G,p,sent=0,oldView=0,smT=0;
export function init(g){ G=g; p=G.player; G.leaveRide=leave; G.net.on('vehNo',m=>G.inv.give(m.item,1)); }
// Die Simulation hat den Sitz bestaetigt (siehe entities/vehicles.js).
export function seated(v,i){ const c=VEH[v.kind]; if(p.ride?.id===v.id){ p.ride.seat=i; return; } p.ride={id:v.id,kind:v.kind,seat:i,sp:0,vy:0,yaw:v.yaw,pitch:0}; p.seat=c.seat; p.vx=p.vy=p.vz=p.kx=p.kz=0; p.hook=null; if(!i){ p.x=v.x; p.y=v.y; p.z=v.z; p.viewY=p.y; } oldView=p.view; if(v.kind==='truck') p.view=1; p.yaw=v.yaw; G.emit('mount',{kind:v.kind,seat:i});
  p.say(v.kind==='glider'?'Springen: abheben. Nach unten schauen: schneller. Ducken: absteigen.':v.kind==='truck'?'Ducken: aussteigen. Mit Schwung fährst du durch Wände.':'Ducken: absteigen.'); }
export function leave(silent){ const r=p.ride; if(!r) return; p.ride=null; p.seat=0; p.gliding=false; p.fall=p.y; if(r.kind==='truck') p.view=oldView; if(r.kind==='truck'||r.kind==='boat') for(const s of [1.7,-1.7]){ const x=p.x+Math.cos(p.yaw)*s,z=p.z-Math.sin(p.yaw)*s; if(!hits(G.world,x,p.y+.2,z,p.hw,1.7)){ p.x=x; p.z=z; p.y+=.2; break; } } if(silent!==true) G.net.send({t:'vehLeave'}); G.emit('dismount',{}); }
export function update(dt,i){ const r=p.ride; if(!r) return; if(i.pressed.has('exit')||i.sneak) return leave();
  if(!r.seat&&(sent+=dt)>.1){ sent=0; G.net.send({t:'vehMove',id:r.id,x:p.x,y:p.y,z:p.z,yaw:r.yaw,pitch:r.pitch}); } }
export function rideStep(dt,i,jp){
  const r=p.ride,w=G.world,c=VEH[r.kind], v=G.ents.vehicles.get(r.id); p.gliding=false; p.sprinting=p.sneaking=false;
  if(r.seat){ if(!v) return leave(); p.x=v.x; p.y=v.y; p.z=v.z; p.vx=p.vz=0; p.fall=p.y; return; }
  const wet=p.inWater||r.kind==='boat'&&w.water(p.x,p.y+.05,p.z), b={x:p.x,y:p.y,z:p.z,hw:c.hw,h:c.h,onGround:p.onGround}, stepUp=r.kind==='board'||r.kind==='boat'?1.01:r.kind==='truck'?1.3:0;
  const max=(wet?c.water:c.land)*(p.has('speed')?1.15:1), f=i.move.z, turn=i.move.x; let tx,tz;
  if(r.kind==='glider'&&!p.onGround&&!wet){ // Sinken gibt Fahrt, Ziehen gibt Hoehe
    p.gliding=true; const dive=Math.max(-.5,Math.min(1,-p.pitch*1.3)); r.sp+=((9+dive*13)-r.sp)*Math.min(1,dt*.9); r.vy+=((dive>0?-1.2-dive*8:-1.2+Math.max(0,r.sp-9)*.75*-dive*2)-r.vy)*Math.min(1,dt*2.4); r.yaw=p.yaw; tx=-Math.sin(r.yaw)*r.sp; tz=-Math.cos(r.yaw)*r.sp; p.vy=r.vy; }
  else{ const steer=r.kind==='truck'||r.kind==='boat';
    if(steer){ r.sp+=((f>0?max:f<0?-max*.45:0)-r.sp)*Math.min(1,dt*(f?1.5:.9)); r.yaw-=turn*dt*(r.kind==='truck'?1.9:1.7)*Math.min(1,Math.abs(r.sp)/4+.25*(r.kind==='boat'))*(r.sp<-.5?-1:1); const d=turn*dt*(r.kind==='truck'?1.9:1.7)*Math.min(1,Math.abs(r.sp)/4)*(r.sp<-.5?-1:1); p.yaw-=d; tx=-Math.sin(r.yaw)*r.sp; tz=-Math.cos(r.yaw)*r.sp; const k=Math.min(1,dt*(r.kind==='boat'?2.2:7)); tx=p.vx+(tx-p.vx)*k; tz=p.vz+(tz-p.vz)*k; }
    else{ r.sp+=((f>0?max:f<0?-2:0)-r.sp)*Math.min(1,dt*(f>0?1.7:f<0?4:.35)); r.yaw=p.yaw; const k=Math.min(1,dt*4.5); tx=p.vx+(-Math.sin(p.yaw)*r.sp-p.vx)*k; tz=p.vz+(-Math.cos(p.yaw)*r.sp-p.vz)*k; }
    if(wet){ const surf=r.kind==='boat'?.3:.2, top=w.water(p.x,p.y+surf,p.z); p.vy+=((top?2.6:-.4)-p.vy)*Math.min(1,dt*7); }
    else{ p.vy-=26*dt; if(jp&&p.onGround&&(r.kind==='board'||r.kind==='glider')){ p.vy=r.kind==='glider'?12.5:8.6; r.vy=p.vy; r.sp=Math.max(r.sp,8); G.sfx('jump',{vol:.4}); } } }
  p.vx=tx; p.vz=tz; const y0=p.y;
  if(r.kind==='truck'&&Math.hypot(tx,tz)>4.5) smash(dt,tx,tz,c);
  const was=!b.onGround, vy=p.vy; move(w,b,tx*dt,p.vy*dt,tz*dt,{step:wet&&r.kind!=='boat'?1.01:stepUp}); p.x=b.x; p.y=b.y; p.z=b.z; p.onGround=b.onGround; if(b.hitY) p.vy=0;
  if(b.hitX||b.hitZ){ if(Math.abs(r.sp)>7){ G.sfx('bump',{vol:.5}); G.gfx.shake(.2); if(r.kind==='glider') r.sp*=.4; } if(b.hitX) p.vx=0; if(b.hitZ) p.vz=0; r.sp*=b.hitX&&b.hitZ?.3:Math.exp(-dt*4); }
  if(r.kind==='glider'){ p.fall=p.y; if(b.onGround){ r.vy=0; if(was&&vy<-9) p.hurt(3,'fall',{pure:1}); } }
  if(p.onGround||wet){ const h=(p.fall??p.y)-p.y; if(h>6&&!wet&&r.kind!=='truck') p.hurt(Math.round(h-6),'fall',{pure:1}); p.fall=p.y; } else p.fall=Math.max(p.fall??p.y,p.y);
  r.pitch=r.kind==='glider'?Math.max(-.7,Math.min(.5,r.vy*.05)):Math.max(-.5,Math.min(.5,(p.y-y0)/Math.max(.02,Math.hypot(tx,tz)*dt)*.5*(Math.hypot(tx,tz)>1)));
  if(r.kind==='board'&&p.onGround&&Math.hypot(tx,tz)>4&&(r.pt=(r.pt||0)-dt)<=0){ r.pt=.12; G.gfx.fx('step',p.x,p.y+.05,p.z,{n:2,block:w.get(p.x,p.y-.5,p.z)}); } if(r.kind==='boat'&&Math.abs(r.sp)>3&&(r.pt=(r.pt||0)-dt)<=0){ r.pt=.15; G.gfx.fx('splash',p.x+Math.sin(r.yaw)*1.2,p.y+.5,p.z+Math.cos(r.yaw)*1.2,{n:3}); }
}
function smash(dt,tx,tz,c){ if((smT-=dt)>0) return; const l=[],s=Math.hypot(tx,tz),ux=tx/s,uz=tz/s; for(let a=-1;a<=1;a++) for(let y=0;y<3;y++) for(const d of [c.hw+.4,c.hw+1.1]){ const x=Math.floor(p.x+ux*d-uz*a*.95),z=Math.floor(p.z+uz*d+ux*a*.95),k=[x,Math.floor(p.y+.05)+y,z],b=BLOCKS[G.world.get(...k)]; if(!b.n||b.fluid||b.fixed||b.use||y===0&&!b.pass&&!G.world.solid(x,k[1]+1,z)) continue; if(!l.some(q=>q[0]===k[0]&&q[1]===k[1]&&q[2]===k[2])) l.push(k); }
  if(!l.length) return; smT=.09; G.net.send({t:'vehSmash',l}); for(const k of l.slice(0,5)) G.gfx.fx('break',k[0]+.5,k[1]+.5,k[2]+.5,{n:8,block:G.world.get(...k)}); G.sfx('crash',{vol:.7,net:true}); G.gfx.shake(.3); p.ride.sp*=.93; void B; }
