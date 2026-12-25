/* Angeln: auswerfen, warten, beim Ruck (nicht beim Zupfen) einholen. Der Fang fliegt einem zu. */
import {ITEMS} from '../../shared/data/items.js'; import {B} from '../../shared/data/blocks.js'; import {stepShot,makeShot} from '../../shared/sim/combat.js';
let G,p,b=null,cd=0;
export function init(g){ G=g; p=G.player; G.listen('playerDied',()=>end()); G.listen('world',()=>end()); }
const tell=()=>G.net.send({t:'relay',k:'bob',on:!!b,x:b?.x,y:b?.y,z:b?.z}); const end=()=>{ if(!b) return; b=null; p.fishing=null; G.ents.bob(null); if(G.running) tell(); };
const plan=()=>{ b.wait=(3.5+Math.random()*7)*(p.has('luck')?.6:1)*(G.night?.8:1); b.nib=Math.random()<.75?b.wait*(.3+Math.random()*.4):0; b.bite=0; };
function loot(){ const r=Math.random()*(p.has('luck')?.75:1), bio=G.world.biomeAt(b.x,b.z); if(r<.05) return ['goldfish',1]; if(r<.085) return [bio==='schnee'?'frost':bio==='sumpf'?'gel':bio==='glut'?'ember':'iron',1]; if(r>.93) return ['string',1]; if(r>.9) return ['s_lotus',1]; return ['fish',r<.22?2:1]; }
export function update(dt,i){
  cd-=dt; const it=ITEMS[G.inv.heldId()], go=i.pressed.has('primary')||i.pressed.has('secondary')&&!G.target?.use;
  if(!it?.rod){ end(); return; } G.swung=true;
  if(b&&Math.hypot(b.x-p.x,b.z-p.z)>26){ end(); return; }
  if(go&&cd<=0){ cd=.35; G.gfx.hand.swing(); const e=G.eye;
    if(!b){ b=makeShot('ball',e.x+e.dx*.6,e.y+e.dy*.6,e.z+e.dz*.6,e.dx*13+p.vx*.4,e.dy*13+4,e.dz*13+p.vz*.4,{life:9,bounce:0}); b.st='fly'; G.sfx('cast',{vol:.6}); tell(); }
    else{ if(b.st==='bite'){ const [id,n]=loot(), t=.85,dx=p.x-b.x,dy=p.y+1-b.y,dz=p.z-b.z,f=Math.min(1,11/Math.max(.1,Math.hypot(dx,dz)/t)); G.net.send({t:'dropNew',item:id,n,x:b.x,y:b.y+.4,z:b.z,vx:dx/t*f,vy:Math.min(11.5,dy/t+20*t/2),vz:dz/t*f}); G.gfx.fx('splash',b.x,b.y+.3,b.z,{n:22}); G.sfx('catch',{vol:.8,net:true}); G.emit('fished',{id,n}); p.say(id==='goldfish'?'Ein Goldfisch!':`Gefangen: ${ITEMS[id].nm}`,'gut'); }
      else if(b.st==='wait') p.say(b.nibT>0?'Zu früh. Warte, bis der Korken untergeht.':'Eingeholt. Warte beim nächsten Mal auf den Ruck.'); G.sfx('reel',{vol:.5}); end(); } return; }
  if(!b) return; b.nibT=(b.nibT||0)-dt;
  if(b.st==='fly'){ const hit=stepShot(G.world,b,dt), wet=G.world.get(b.x,b.y,b.z)===B.water; if(wet){ let y=Math.floor(b.y); while(G.world.get(b.x,y+1,b.z)===B.water) y++; b.y=y+.86; b.st='wait'; plan(); G.gfx.fx('splash',b.x,b.y,b.z,{n:8}); G.sfx('plop',{x:b.x,y:b.y,z:b.z,vol:.6}); tell(); } else if(hit){ p.say('Der Haken braucht Wasser.'); end(); return; } }
  else if(b.st==='wait'){ b.wait-=dt; if(b.nib&&b.wait<b.nib){ b.nib=0; b.nibT=.35; G.sfx('nibble',{x:b.x,y:b.y,z:b.z,vol:.4}); } if(b.wait<=0){ b.st='bite'; b.bite=.95; G.gfx.fx('splash',b.x,b.y,b.z,{n:12}); G.sfx('bite',{vol:.9}); p.biteAt=G.now; } }
  else if((b.bite-=dt)<=0){ b.st='wait'; plan(); }
  p.fishing=b.st; G.ents.bob({x:b.x,y:b.y-(b.st==='bite'?.32:b.nibT>0?.1:0)+(b.st==='wait'?Math.sin(G.now*2.4)*.03:0),z:b.z,bite:b.st==='bite'}); }
