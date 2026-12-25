/* Liegende Gegenstaende: faellt wie in der Simulation, huepft, dreht sich, fliegt zum Spieler. */
import {stepDrop} from '../../shared/sim/drops.js'; import {ITEMS} from '../../shared/data/items.js'; import {stackMax} from '../core/inventory.js';
let G,T,shade; const D=new Map(), fly=[];
const room=(id,q)=>{ let n=0; for(const s of G.inv.slots) n+=!s?stackMax(id):s.id===id&&(s.q||undefined)===(q||undefined)?Math.max(0,stackMax(id)-s.n):0; return n; };
function add(m,quiet){ if(D.has(m.id)) return; const g=new T.Group(), o=G.gfx.itemMesh(m.item); if(o){ o.scale.multiplyScalar(.36); g.add(o); if(m.n>4){ const c=o.clone(); c.position.set(.09,.05,.07); c.rotation.y+=.7; g.add(c); } } const s=new T.Mesh(shade.g,shade.m); s.rotation.x=-Math.PI/2; s.renderOrder=1; const d={...m,vx:m.vx||0,vy:m.vy||0,vz:m.vz||0,mesh:g,o,s,age:quiet?9:0,t:Math.random()*6,ask:0}; G.scene.add(g,s); D.set(m.id,d); }
function kill(d){ D.delete(d.id); d.mesh.removeFromParent(); d.s.removeFromParent(); }
export function init(g){ G=g; T=G.THREE; G.ents.drops=D; shade={g:new T.CircleGeometry(.2,10),m:new T.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})};
  G.listen('world',()=>{ for(const d of [...D.values()]) kill(d); }); G.listen('sys:drops',l=>{ for(const d of l||[]) add(d,true); });
  G.net.on('drop',m=>add(m)); G.net.on('dropN',m=>{ const d=D.get(m.id); if(d){ d.n=m.n; d.ask=0; } });
  G.net.on('dropGone',m=>{ const d=D.get(m.id), mine=m.pid===G.pid; if(mine){ const rest=G.inv.give(m.item,m.n,m.q??undefined), got=m.n-rest; if(got>0){ G.emit('picked',{id:m.item,n:got,q:m.q}); G.sfx('pickup',{vol:.45,rate:.95+Math.random()*.15}); } if(rest>0){ const p=G.player; G.net.send({t:'dropNew',item:m.item,n:rest,q:m.q,x:p.x,y:p.y+1,z:p.z,vx:-Math.sin(p.yaw)*4,vy:3,vz:-Math.cos(p.yaw)*4}); } }
    if(!d) return; D.delete(m.id); d.s.removeFromParent(); if(m.pid){ d.to=m.pid; d.ft=0; fly.push(d); } else d.mesh.removeFromParent(); }); }
let full=0;
export function update(g,dt){
  const p=G.player, ok=p&&G.running&&!p.dead&&!(p.downT>0), R=G.inv.slots.some(s=>s&&ITEMS[s.id].magnet)?7:2.3; full-=dt;
  for(const d of D.values()){
    d.age+=dt; d.t+=dt; d.ask-=dt; const dx=p.x-d.x,dy=p.y+.7-d.y,dz=p.z-d.z,l=Math.hypot(dx,dy,dz), wait=d.by===G.pid?1.3:.35;
    if(ok&&l<R&&d.age>wait&&d.ask<=0){ const n=Math.min(d.n,room(d.item,d.q)); if(n>0){ if(l<1.25){ d.ask=1.2; G.net.send(n<d.n?{t:'dropTake',id:d.id,n}:{t:'dropTake',id:d.id}); } else{ const f=Math.min(1,dt*(R>3?7:9)*(1.4-l/R)); d.x+=dx*f; d.y+=dy*f; d.z+=dz*f; d.rest=false; d.vy=0; } } else if(l<1.6&&full<=0){ full=6; p.say('Dein Rucksack ist voll.','schlecht'); } }
    else if(!d.rest||Math.floor(d.t*2)!==Math.floor((d.t-dt)*2)){ if(d.rest&&!G.world.solid(d.x,d.y-.5,d.z)) d.rest=false; stepDrop(G.world,d,Math.min(dt,.05)); }
    const far=l>44; d.mesh.visible=!far; d.s.visible=!far&&!!d.rest&&l<20; if(far) continue; d.mesh.position.set(d.x,d.y+.22+Math.sin(d.t*2.4)*.05,d.z); d.mesh.rotation.y=d.t*1.4; const s=Math.min(1,d.age*5); d.mesh.scale.setScalar(s); d.s.position.set(d.x,d.y+.015,d.z); }
  for(let i=fly.length-1;i>=0;i--){ const d=fly[i]; d.ft+=dt*6.5; const q=d.to===G.pid?p:G.players.get(d.to); if(d.ft>=1||!q){ d.mesh.removeFromParent(); fly.splice(i,1); continue; } const k=d.ft*d.ft; d.mesh.position.set(d.x+(q.x-d.x)*k,d.y+(q.y+.9-d.y)*k+.2,d.z+(q.z-d.z)*k); d.mesh.scale.setScalar(1-k*.75); }
}
