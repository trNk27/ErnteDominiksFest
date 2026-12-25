/* Laufen, Springen, Schwimmen, Fliegen (Rausch), Haken. Ein fester kleiner Zeitschritt. */
import {move,hits,unstick,clamp} from '../../shared/sim/phys.js'; import {B,BLOCKS} from '../../shared/data/blocks.js';
import {rideStep} from './ride.js';
const GRAV=26, JUMP=8.9, COYOTE=.12, BUFFER=.15, FREE=4;
let G,coy=0,buf=0,wasJump=false,stepD=0;
export function init(g){ G=g; }
export function step(dt,i){
  const p=G.player,w=G.world, wet=w.water(p.x,p.y+.35,p.z), head=w.water(p.x,p.y+1.6,p.z), was=p.inWater; p.inWater=wet||w.water(p.x,p.y+1,p.z); p.headWet=head;
  const jp=i.jump&&!wasJump; wasJump=i.jump; if(jp) buf=BUFFER; else buf-=dt; coy=p.onGround?COYOTE:coy-dt;
  if(p.inWater&&!was&&p.vy<-4){ G.gfx.fx('splash',p.x,p.y+.8,p.z,{n:18}); G.sfx('splash',{vol:.7}); }
  if(p.dead||p.sleep){ p.vx=p.vz=0; if(p.sleep) return; }
  if(hits(w,p.x,p.y+.01,p.z,p.hw,1.2)) unstick(w,p);
  if(p.ride) return rideStep(dt,i,jp);
  let mx=i.move.x,mz=i.move.z; const l=Math.hypot(mx,mz); if(l>1){ mx/=l; mz/=l; }
  const down=p.downT>0, fly=p.trip>0&&!down; p.sneaking=i.sneak&&!fly&&!p.inWater&&!down;
  p.sprinting=i.sprint&&mz>.3&&!p.sneaking&&!down&&!p.blocking&&p.food>2&&!(p.useT>0)&&(!p.inWater||p.has('swim'));
  let sp=down?0:fly?(i.sprint?13:9):p.inWater?(p.has('swim')?5.6:3.4):p.sneaking?1.9:p.sprinting?7.1:4.9;
  if(p.has('speed')) sp*=1.28; if(p.slow>0) sp*=.55; if(p.blocking||p.useT>0) sp*=.5; if(p.charge>.05) sp*=.6; if(w.get(p.x,p.y+.2,p.z)===B.spikes) sp*=.5;
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw), wx=(-s*mz+c*mx)*sp, wz=(-c*mz-s*mx)*sp;
  const a=1-Math.exp(-dt*(fly?6:p.inWater?5:p.onGround?(w.get(p.x,p.y-.5,p.z)===B.ice?1.6:15):l>.05?5.5:1.2)); p.vx+=(wx-p.vx)*a; p.vz+=(wz-p.vz)*a;
  // Senkrecht
  if(p.hook){ hook(dt,jp); }
  else if(fly){ p.vy+=(((i.jump?1:0)-(i.sneak?1:0))*8-p.vy)*Math.min(1,dt*7); }
  else if(p.inWater){
    const surf=!w.water(p.x,p.y+1.25,p.z); if(i.jump&&!down) p.vy=Math.min(p.vy+26*dt,surf?2.4:4.4); else if(i.sneak) p.vy=Math.max(p.vy-20*dt,-4); else p.vy+=((surf?0:down?.4:-.5)-p.vy)*Math.min(1,dt*4);
    p.vy=clamp(p.vy,-6,8); if(i.jump&&(p.hitX||p.hitZ)&&!hits(w,p.x+wx*.12,p.y+1.05,p.z+wz*.12,p.hw,1.7)) p.vy=6.2;   // ueber die Boeschung hinaus
  }else{
    if(buf>0&&coy>0&&!down){ p.vy=JUMP; buf=coy=0; p.onGround=false; if(p.sprinting){ p.vx*=1.06; p.vz*=1.06; } G.sfx('jump',{vol:.25}); }
    if(!i.jump&&p.vy>3.5&&!p.launched) p.vy-=GRAV*.9*dt;                                   // kurzer Druck, kurzer Sprung
    p.vy=Math.max(-42,p.vy-GRAV*dt); if(p.onGround) p.launched=false;
  }
  const v0=p.vy, air=!p.onGround, y0=p.y; p.kx*=Math.exp(-dt*(p.onGround?7:3)); p.kz*=Math.exp(-dt*(p.onGround?7:3));
  if(!fly&&!p.hook) for(const m of G.ents.mobs.values()){ if(m.dead||m.under||m.cfg.peaceful||p.y>m.y+m.h||p.y+1.8<m.y) continue; const r=m.hw+.75,dx=p.x-m.x,dz=p.z-m.z,d=Math.hypot(dx,dz)||.01; if(d<r){ const f=(r-d)*Math.min(1,dt*9)/dt/d; p.kx+=(dx*f-p.kx)*.3; p.kz+=(dz*f-p.kz)*.3; } }   // nicht in einem Kopf stehen
  move(w,p,(p.vx+p.kx)*dt,p.vy*dt,(p.vz+p.kz)*dt,{step:p.hook?0:1.01,sneak:p.sneaking&&p.vy<=0});
  if(p.hitY) p.vy=0; if(p.hitX) p.kx=0; if(p.hitZ) p.kz=0;
  if(p.fall===undefined||p.y>p.fall||p.inWater||fly||p.hook) p.fall=p.y;
  if(p.onGround){ if(air&&v0<-5){ p.landV=-v0; G.emit('landed',{v:-v0}); G.sfx('land',{vol:Math.min(1,-v0/22)}); if(v0<-9) G.gfx.fx('dust',p.x,p.y,p.z,{n:10}); }
    const h=p.fall-p.y; p.fall=p.y; if(h>FREE&&!(p.safeT>0)) p.hurt(Math.round((h-FREE)*1.1),'fall',{pure:1}); }
  // Schritte
  const d=Math.hypot(p.vx,p.vz)*dt; if(p.onGround&&d>.01){ stepD+=d; if(stepD>(p.sprinting?2.5:1.9)){ stepD=0; const b=BLOCKS[w.get(p.x,p.y-.5,p.z)]; if(!p.sneaking) G.sfx('step',{vol:.3,mat:b.id}); if(p.sprinting) G.gfx.fx('step',p.x,p.y+.05,p.z,{n:3,block:b.n}); } }
  if(p.y<-8) p.teleport(G.world.poi.spawn.x,G.world.poi.spawn.y,G.world.poi.spawn.z); void y0;
}
function hook(dt,jp){ const p=G.player,h=p.hook, dx=h.x-p.x,dy=h.y-p.y-1,dz=h.z-p.z,d=Math.hypot(dx,dy,dz); h.t+=dt;
  if(d<1.5||h.t>2.6||jp||(h.t>.35&&p.hitX+p.hitZ+p.hitY>0&&d<3.5)||(h.t>.6&&Math.hypot(p.x-h.lx,p.y-h.ly,p.z-h.lz)<.02)){ p.hook=null; p.vy=Math.max(p.vy*.5,jp||dy>-1?7.5:3); p.launched=true; G.sfx('hookEnd',{vol:.4}); return; }
  h.lx=p.x; h.ly=p.y; h.lz=p.z; const v=Math.min(19,8+h.t*40); p.vx=dx/d*v; p.vy=dy/d*v+1; p.vz=dz/d*v; p.onGround=false; }
