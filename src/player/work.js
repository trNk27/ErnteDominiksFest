/* Abbauen, Setzen, Feldarbeit, Essen, Benutzen, Wegwerfen, Aufhelfen. */
import {BLOCKS,B} from '../../shared/data/blocks.js'; import {ITEMS} from '../../shared/data/items.js'; import {ray} from '../../shared/sim/phys.js';
import {tooWeak,toolName} from './aim.js';
let G,p,key='',t=0,wait=0,tick=0,useKey='',placeT=0,rev=0;
export function init(g){ G=g; p=G.player; G.net.on('plantNo',m=>G.inv.give(m.item,1)); G.listen('playerDied',stop); }
export function stop(){ if(key){ key=''; t=0; G.gfx.crack(null,0); } p.useT=0; useKey=''; rev=0; }
const at=c=>[c.x+.5,c.y+.5,c.z+.5];
// Sekunden bis der Block faellt; das richtige Werkzeug macht den Unterschied.
export function digTime(b,it){ if(!b.hard) return 0; const m=it?.tool&&it.tool===b.tool?[1,3.2,4.8,7.5][it.tier]:b.tool==='pick'?.62:1; return b.hard/m*(p.inWater&&!p.onGround?1.8:1); }
function harvest(c,b){ const sk=ITEMS[G.inv.heldId()]?.sickle; G.net.send({t:'harvest',...c}); G.gfx.hand.swing(); G.sfx('harvest',{x:c.x+.5,y:c.y,z:c.z+.5,vol:.7,net:true}); G.gfx.fx('leaf',...at(c),{n:sk?22:9,block:b.n}); G.emit('harvested',{id:b.drop});
  if(sk) for(let a=-sk;a<=sk;a++) for(let e=-sk;e<=sk;e++){ const o=BLOCKS[G.world.get(c.x+a,c.y,c.z+e)]; if(o.cross&&!o.crop&&!o.ripe&&!o.light&&!o.trap&&o.id!=='scare') G.setBlock(c.x+a,c.y,c.z+e,0); } }
function smashed(c,n){ const b=BLOCKS[n]; if(b.id==='reed') for(let y=c.y+5;y>c.y;y--) if(G.world.get(c.x,y,c.z)===n) G.setBlock(c.x,y,c.z,0);
  G.setBlock(c.x,c.y,c.z,0); G.gfx.fx('break',...at(c),{n:14,block:n}); G.sfx('break',{x:c.x+.5,y:c.y+.5,z:c.z+.5,mat:b.id,vol:.8,net:true}); G.emit('blockBroken',{...c,n}); }
function mine(dt,i,T){
  wait-=dt; const hit=T?.kind==='block'&&i.primary&&!G.swung; if(!hit||p.ride){ if(key){ key=''; t=0; G.gfx.crack(null,0); } return; }
  const c=T.cell,n=T.n,b=BLOCKS[n],id=G.inv.heldId(),it=ITEMS[id]; if(b.fluid) return;
  if(b.ripe){ if(wait<=0){ harvest(c,b); wait=.16; } return; }
  if(b.fixed){ if(i.pressed.has('primary')&&b.id!=='bedrock') p.say('Das gehört zum Festplatz und bleibt stehen.'); return; }
  if(tooWeak(b,id)){ if(i.pressed.has('primary')){ p.say(`${b.nm}: Dafür brauchst du eine ${toolName(b)}.`,'schlecht'); G.sfx('clank',{vol:.5}); G.gfx.hand.swing(); G.gfx.fx('spark',...at(c),{n:4}); } return; }
  if(wait>0) return; const k=c.x+','+c.y+','+c.z+','+n; if(k!==key){ key=k; t=0; tick=0; }
  const need=b.crop?.6:b.use?Math.max(.5,digTime(b,it)):digTime(b,it); if(need>.05){ t+=dt; if((tick-=dt)<=0){ tick=.24; G.gfx.hand.swing(); G.sfx('dig',{x:c.x+.5,y:c.y+.5,z:c.z+.5,mat:b.id,vol:.45,net:true}); const f=T.face; G.gfx.fx('dig',c.x+.5+f[0]*.52,c.y+.5+f[1]*.52,c.z+.5+f[2]*.52,{n:4,block:n}); } G.gfx.crack(c,Math.min(.99,t/need)); if(t<need) return; } else G.gfx.hand.swing();
  G.gfx.crack(null,0); key=''; t=0; wait=need>.05?.1:.17; smashed(c,n);
}
function place(T){ const pl=T.place,id=G.inv.heldId(); if(!pl) return false; if(!pl.ok) return false; if(!G.inv.useHeld(1)) return false;
  G.setBlock(pl.x,pl.y,pl.z,pl.n); G.gfx.hand.use(); G.sfx('place',{x:pl.x+.5,y:pl.y+.5,z:pl.z+.5,mat:BLOCKS[pl.n].id,vol:.7,net:true}); G.emit('blockPlaced',{x:pl.x,y:pl.y,z:pl.z,n:pl.n}); void id; return true; }
function field(T,it){ const c=T.cell, up={x:c.x,y:c.y+1,z:c.z};
  if(T.till){ if(G.world.get(up.x,up.y,up.z)) G.setBlock(up.x,up.y,up.z,0); G.setBlock(c.x,c.y,c.z,B.farm); G.gfx.hand.swing(); G.sfx('till',{x:c.x,y:c.y,z:c.z,vol:.6,net:true}); G.gfx.fx('dig',c.x+.5,c.y+1,c.z+.5,{n:8,block:B.dirt}); return true; }
  if(T.sow){ const s=G.inv.useHeld(1); if(!s) return false; G.net.send({t:'plant',item:s.id,...up}); G.gfx.hand.use(); G.sfx('plant',{x:c.x,y:c.y,z:c.z,vol:.5,net:true}); G.emit('planted',{id:s.id}); return true; }
  if(it.water&&(BLOCKS[T.n].crop||T.id==='farm')){ const o=BLOCKS[T.n].crop?c:up; G.net.send({t:'water',...o}); G.gfx.hand.use(); G.sfx('water',{x:c.x,y:c.y,z:c.z,vol:.6,net:true}); for(let a=0;a<5;a++) G.gfx.fx('drops',o.x+Math.random()*4-1.5,o.y+.9,o.z+Math.random()*4-1.5,{n:5}); G.emit('watered',{}); return true; }
  return false; }
export function update(dt,i){
  G.swung=G.swung&&i.primary; const T=G.target, id=G.inv.heldId(), it=ITEMS[id]||{}, sec=i.pressed.has('secondary'); placeT-=dt;
  mine(dt,i,T);
  if(i.pressed.has('drop')||i.pressed.has('dropAll')){ const all=i.pressed.has('dropAll'), s=G.inv.held(), d=s&&G.inv.takeSlot(G.inv.sel,all?s.n:1); if(d){ const e=G.eye; G.net.send({t:'dropNew',item:d.id,n:d.n,q:d.q,x:e.x+e.dx*.4,y:e.y-.3,z:e.z+e.dz*.4,vx:e.dx*6+p.vx*.5,vy:e.dy*5+2.2,vz:e.dz*6+p.vz*.5}); G.gfx.hand.use(); G.sfx('drop',{vol:.4}); } }
  // Aufhelfen: gedrueckt halten
  if(T?.kind==='player'&&i.secondary){ rev+=dt; p.useT=Math.min(1,rev/2.4); if(rev>=2.4){ rev=0; p.useT=0; G.net.send({t:'revive',pid:T.player.pid}); G.sfx('revive',{vol:.8,net:true}); G.gfx.fx('heal',T.player.x,T.player.y+.6,T.player.z,{n:16}); } return; } rev=0;
  if(!i.secondary){ p.useT=0; useKey=''; return; }
  if(sec&&T?.use){ G.gfx.hand.use(); useKey='used'; p.blocking=false; return T.use(); }
  if(sec&&T?.kind==='mob'&&T.mob.kind==='sheep'&&!T.mob.sheared&&!it.dmg){ G.net.send({t:'shear',id:T.mob.id}); G.gfx.hand.use(); G.sfx('shear',{vol:.6}); useKey='used'; return; }
  if(useKey==='used') return;                                                          // Fenster ging auf: nicht gleich weiterbauen
  if(T?.harvest){ if(placeT<=0){ placeT=.16; harvest(T.cell,BLOCKS[T.n]); } return; }
  if(T?.kind==='block'&&placeT<=0&&(T.till||T.sow||it.water&&(BLOCKS[T.n].crop||T.id==='farm'))){ if(field(T,it)){ placeT=it.water?.7:.2; return; } }
  if(it.water){ if(sec&&placeT<=0) p.say('Zeig auf Pflanzen oder Acker.'); return; }
  if(it.block){ if(T?.kind==='block'&&(sec||placeT<=0)){ if(place(T)) placeT=.21; else if(sec&&T.place) G.sfx('nope',{vol:.3}); } return; }
  if(it.armor){ if(sec) p.equip(G.inv.sel); return; }
  if(it.vehicle){ if(sec){ const e=G.eye,h=ray(G.world,e.x,e.y,e.z,e.dx,e.dy,e.dz,6,{fluid:it.vehicle==='boat'}); if(!h||h.face[1]!==1) return p.say(it.vehicle==='boat'?'Setz das Boot aufs Wasser.':'Such dir einen Platz am Boden.'); G.inv.useHeld(1); G.net.send({t:'vehPlace',item:id,x:h.x+.5,y:h.y+(BLOCKS[h.n].fluid?.6:1),z:h.z+.5,yaw:p.yaw}); G.gfx.hand.use(); useKey='used'; } return; }
  if((it.food||it.drink)&&!it.dmg){ const k='eat'+G.inv.sel+id; if(useKey!==k){ if(!sec&&useKey) return; if(it.food&&!it.buff&&p.food>=p.maxfood-.5){ if(sec) p.say('Du bist satt.'); return; } useKey=k; p.useT=0; tick=0; }
    p.useT+=dt/(it.drink?.75:.95); if((tick-=dt)<=0){ tick=.2; G.sfx(it.drink?'gulp':'chew',{vol:.4}); if(!it.drink) G.gfx.fx('crumbs',p.x-Math.sin(p.yaw)*.45,p.y+1.35,p.z-Math.cos(p.yaw)*.45,{n:3,item:id}); } if(p.useT>=1){ p.useT=0; useKey=p.food<p.maxfood-1&&!it.buff?'':'used'; p.eat(G.inv.sel); } return; }
}
