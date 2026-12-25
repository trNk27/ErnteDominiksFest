/* Spieler: hier laufen Eingabe, Bewegung, Zielen, Arbeiten, Kaempfen und Befinden zusammen.
   G.player {x,y,z,vx,vy,vz,yaw,pitch,hp,maxhp,food,maxfood,armor,buffs:{k:sek},onGround,inWater,skin,trip,
             dead,downT,deadT, air 0..1, view 0|1|2, useT/charge 0..1 (Halten), blocking, ride, sleep, state}
   G.player.hurt(dmg,by,{kx,ky,kz,burn,slow,pure}) heal(n) eat(fach) teleport(x,y,z) has(buff) equip(fach) say(txt,art)
   G.target: worauf man schaut, sonst null —
     {kind:'block'|'mob'|'thing'|'vehicle'|'player',dist,cell?,face?,mob?,hint,verb?,use?(),place?}
     hint sagt, was ein Klick tut ("Rechtsklick: Kochen"); verb nur das Tun ("Kochen") fuer Knoepfe am Handy.
   Anmelden fuer andere Teile:
     G.blockUse[use]={hint:'Kochen'|(cell)=>'…',open(cell){}}  Rechtsklick auf Block mit use
     G.things.add({x,y,z,r,hint:()=>'…'|null,use(){}})         ansprechbares Ding — gibt remove() zurueck
   Zusaetzliche Ereignisse: 'downed'{t} 'revived'{by} 'respawn' 'hazard'{kind:'cold'|'heat'|'air'|'lava'|'fire',on,level} 'mount'{kind,seat} 'dismount'
     'swing' 'blocked'{perfect} 'landed'{v} 'tripEnd' */
import * as move from './move.js'; import * as aim from './aim.js'; import * as work from './work.js';
import * as fight from './fight.js'; import * as status from './status.js'; import * as fish from './fish.js'; import * as ride from './ride.js';
import {hits,ray,clamp} from '../../shared/sim/phys.js';
export const EYE=1.62;
const NONE={move:{x:0,z:0},look:{x:0,y:0},jump:false,sneak:false,sprint:false,primary:false,secondary:false,pressed:new Set()};
let G,nt=0,sent='',fov=74,bob=0,bobA=0,dip=0,roll=0;
export function init(g){ G=g;
  const p=G.player={x:.5,y:30,z:8.5,vx:0,vy:0,vz:0,kx:0,kz:0,hw:.3,h:1.8,yaw:0,pitch:0,hp:20,maxhp:20,food:20,maxfood:20,armor:null,buffs:{},onGround:false,inWater:false,skin:0,trip:0,dead:false,downT:0,deadT:0,
    air:1,view:0,useT:0,charge:0,blocking:false,ride:null,sleep:null,state:'',viewY:30,
    has:k=>p.buffs[k]>0||p.buffs.fest>0, heal(n){ if(p.dead||p.downT>0) return; p.hp=Math.min(p.maxhp,p.hp+n); },
    teleport(x,y,z){ Object.assign(p,{x,y,z,vx:0,vy:0,vz:0,kx:0,kz:0,viewY:y,fall:y,hook:null}); if(p.ride) ride.leave(); nt=1; },
    say(txt,art){ if(txt===p.said&&G.now-p.saidT<2.2) return; p.said=txt; p.saidT=G.now; G.ui?.toast?.(txt,art); }};
  G.now=0; G.things=(list=>({list,add(o){ list.add(o); return ()=>list.delete(o); }}))(new Set()); G.blockUse={}; G.target=null;
  for(const m of [status,move,aim,work,fight,fish,ride]) m.init(G);
  G.listen('world',({again})=>{ if(!again){ const s=G.world.poi.spawn; p.teleport(s.x,s.y,s.z); } });
  G.listen('start',()=>{ sent=''; nt=1; });
}
// Frei bewegen und handeln? Fenster offen, am Boden oder tot: die Welt laeuft weiter, die Haende ruhen.
const active=()=>!G.ui?.isOpen?.()&&!G.player.dead;
export function update(g,dt){
  const p=G.player; if(!G.running||!G.world) return; G.now+=dt;
  const on=active(), i=on?G.input:NONE; NONE.pressed.clear();
  // Ein Klick, der kuerzer ist als ein Bild, zaehlt trotzdem
  for(const k of ['primary','secondary']) if(i.pressed.has(k)) i[k]=true;
  if(!on){ G.input.look.x=G.input.look.y=0; }
  else{ p.yaw=(p.yaw-i.look.x)%(Math.PI*2); p.pitch=clamp(p.pitch-i.look.y,-1.55,1.55); i.look.x=i.look.y=0; if(i.pressed.has('view')) p.view=(p.view+1)%3; }
  // Kleine Schritte, damit Bewegung bei jeder Bildrate gleich ist
  const n=Math.max(1,Math.ceil(dt/.025)); for(let k=0;k<n;k++) move.step(dt/n,i);
  status.update(dt,i); aim.update(i);
  if(p.downT>0||p.dead||p.sleep){ p.blocking=false; p.useT=p.charge=0; work.stop(); if(p.sleep&&(i.move.x||i.move.z||i.jump||i.pressed.has('exit'))) status.wake(); }
  else{ ride.update(dt,i); fish.update(dt,i); fight.update(dt,i); work.update(dt,i); }
  camera(dt,i); net(dt);
}
function camera(dt,i){
  const p=G.player,c=G.camera, sp=Math.hypot(p.vx,p.vz), smooth=p.ride?22:16;
  p.viewY=Math.abs(p.y-p.viewY)>2.5?p.y:p.viewY+(p.y-p.viewY)*(1-Math.exp(-dt*smooth)); if(p.vy<-3&&!p.onGround&&!p.ride) p.viewY=Math.max(p.y,p.viewY);
  const walk=p.onGround&&sp>.6&&!p.ride; bobA+=((walk?Math.min(1,sp/6):0)-bobA)*Math.min(1,dt*9); if(walk) bob+=dt*sp*1.55;
  dip+=(0-dip)*Math.min(1,dt*9); if(p.landV){ dip=Math.min(.34,p.landV*.022); p.landV=0; }
  const low=p.downT>0||p.dead||p.sleep?1.15:p.sneaking?.28:0; p.low=(p.low||0)+(low-(p.low||0))*Math.min(1,dt*10);
  const noBob=G.settings?.bob===false||p.view, ey=p.viewY+EYE-p.low+(p.seat||0)-dip+(noBob?0:Math.sin(bob*2)*.045*bobA), bx=noBob?0:Math.cos(bob)*.03*bobA;
  const y=p.view===2?p.yaw+Math.PI:p.yaw, pt=p.view===2?-p.pitch:p.pitch, cp=Math.cos(pt), dx=-Math.sin(y)*cp,dy=Math.sin(pt),dz=-Math.cos(y)*cp;
  c.position.set(p.x+Math.cos(p.yaw)*bx,ey,p.z-Math.sin(p.yaw)*bx);
  if(p.view){ const far=p.ride?.kind==='truck'?7:4.2; let d=far; for(const [a,b] of [[0,0],[.25,.2],[-.25,.2],[0,-.2]]){ const h=ray(G.world,p.x+Math.cos(y)*a,ey+b,p.z-Math.sin(y)*a,-dx,-dy,-dz,far+.3); if(h) d=Math.min(d,Math.max(.3,h.dist-.3)); } p.camD=Math.min(d,(p.camD||0)+dt*14); c.position.x-=dx*p.camD; c.position.y-=dy*p.camD; c.position.z-=dz*p.camD; } else p.camD=.5;
  const side=(p.vx*Math.cos(p.yaw)-p.vz*Math.sin(p.yaw))||0; roll+=((p.dead||p.downT>0?.5:-side*.0028)-roll)*Math.min(1,dt*7);
  if(p.punch>0) p.punch=Math.max(0,p.punch-dt*7); c.rotation.set(pt+(p.kick||0),y,roll,'YXZ'); p.kick=(p.kick||0)*Math.exp(-dt*12);
  const base=G.settings?.fov||74, want=base+(p.sprinting?7:0)+(p.has('speed')&&sp>5?4:0)+(p.ride&&sp>7?8:0)+(p.gliding?6:0)+(p.hook?10:0)-(p.charge>0&&p.drawing?14*p.charge:0)-(p.punch||0)*2.5;
  fov+=(want-fov)*Math.min(1,dt*9); if(Math.abs(c.fov-fov)>.02){ c.fov=fov; c.updateProjectionMatrix(); } void i;
}
const stateOf=p=>p.dead?'dead':p.downT>0?'down':p.sleep?'sleep':p.ride?'ride':p.trip>0?'trip':p.blocking?'block':p.useT>0?'eat':p.gliding?'glide':p.inWater&&!p.onGround?'swim':p.sneaking?'sneak':'';
function net(dt){ const p=G.player; p.state=stateOf(p); nt+=dt; const id=G.inv.heldId(), key=id+p.state+p.armor;      // Wechsel sofort melden: die Simulation rechnet mit dem Werkzeug in der Hand
  if(nt<(key!==sent?.03:.1)) return; nt=0; sent=key; const r=v=>Math.round(v*1000)/1000;
  G.net.send({t:'pos',x:r(p.x),y:r(p.y),z:r(p.z),yaw:r(p.yaw),pitch:r(p.pitch),hp:Math.max(0,r(p.hp)),food:r(p.food),held:id,armor:p.armor,skin:p.skin,fl:(p.has('strength')?1:0)|(p.has('luck')?2:0),state:p.state}); }
export {hits};
