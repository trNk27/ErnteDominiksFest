/* GERUEST Spieler: Bewegung, Zielen, Abbauen, Setzen, Kampf, Benutzen.
   G.player {x,y,z,vx,vy,vz,yaw,pitch,hp,maxhp,food,maxfood,armor,buffs:{k:sek},onGround,inWater,skin,trip,dead,downT}
   G.player.hurt(dmg,by) heal(n) eat(slotIndex) teleport(x,y,z)
   G.target: worauf man schaut, sonst null — {kind:'block'|'mob'|'thing',dist,cell?,face?,hint,use?()}
   Anmelden fuer andere Teile:
     G.blockUse[use]={hint:'Kochen',open(cell){}}             Rechtsklick auf Block mit use
     G.things.add({x,y,z,r,hint:()=>'…'|null,use(){}})         ansprechbares Ding (Manni, Kunde, Wegstein) — gibt remove() zurueck
   Eingabe kommt aus G.input (siehe src/ui/input.js). */
export function init(G){ const p=G.player={x:.5,y:30,z:8.5,vx:0,vy:0,vz:0,yaw:0,pitch:0,hp:20,maxhp:20,food:20,maxfood:20,armor:null,buffs:{},onGround:false,inWater:false,skin:0,trip:0,dead:false,
    hurt(d){ p.hp=Math.max(0,p.hp-d); G.emit('playerHurt',{dmg:d}); },heal(n){ p.hp=Math.min(p.maxhp,p.hp+n); },eat(){},teleport(x,y,z){ Object.assign(p,{x,y,z,vy:0}); }};
  const list=new Set(); G.blockUse={}; G.things={list,add(o){ list.add(o); return ()=>list.delete(o); }}; G.target=null;
  G.listen('world',({again})=>{ if(!again) Object.assign(p,G.world.poi.spawn); }); }
let nt=0;
export function update(G,dt){ if(!G.running) return; const p=G.player,i=G.input,s=(i.sprint?7:4.5)*dt; p.yaw-=i.look.x; p.pitch=Math.max(-1.55,Math.min(1.55,p.pitch-i.look.y)); i.look.x=i.look.y=0;
  const f=i.move.z,r=i.move.x,nx=p.x+(-Math.sin(p.yaw)*f+Math.cos(p.yaw)*r)*s,nz=p.z+(-Math.cos(p.yaw)*f-Math.sin(p.yaw)*r)*s; if(!G.world.solid(nx,p.y+1.01,p.z)) p.x=nx; if(!G.world.solid(p.x,p.y+1.01,nz)) p.z=nz;
  const g=G.world.surfaceY(p.x,p.z); p.vy-=24*dt; p.y+=p.vy*dt; p.onGround=p.y<=g; if(p.onGround){ p.y=g; p.vy=i.jump?8:0; }
  G.camera.position.set(p.x,p.y+1.62,p.z); G.camera.rotation.set(p.pitch,p.yaw,0,'YXZ');
  if((nt+=dt)>.1){ nt=0; G.net.send({t:'pos',x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:p.pitch,hp:p.hp,food:p.food,held:G.inv.heldId(),armor:p.armor,skin:p.skin,state:''}); } }
