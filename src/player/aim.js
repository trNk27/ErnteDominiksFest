/* Worauf schaut man? Sucht Block, Gegner, Ding, Fahrzeug, Mitspieler und sagt, was ein Klick tut. */
import {ray,boxRay} from '../../shared/sim/phys.js'; import {BLOCKS,B} from '../../shared/data/blocks.js'; import {ITEMS} from '../../shared/data/items.js'; import {weapon} from '../../shared/sim/combat.js';
import {EYE} from './index.js';
export const REACH=4.7;
let G; const e={x:0,y:0,z:0,dx:0,dy:0,dz:0};
export const init=g=>{ G=g; G.eye=e; };
export const click=()=>G.TOUCH?'Antippen':'Rechtsklick', hold=()=>G.TOUCH?'Gedrückt halten':'Halten';
const TOOL={pick:'Spitzhacke',axe:'Axt',shovel:'Schaufel'}, TIER=['','Stein','Eisen','Dominit-'];
export const toolName=b=>(TIER[b.tier||1]+TOOL[b.tool].replace(/^./,c=>b.tier===3?c:c.toLowerCase()));
export const tooWeak=(b,id)=>!!b.tier&&!(ITEMS[id]?.tool===b.tool&&ITEMS[id].tier>=b.tier);
const free=(x,y,z)=>{ const b=BLOCKS[G.world.get(x,y,z)]; return b.n===0||!!b.fluid||b.id==='tallgrass'||b.id==='deadbush'||b.id==='drygrass'||b.id==='fern'; };
// Darf der Block in der Hand hierhin? Nicht in Koerper, Pflanzen brauchen Boden.
export function placeAt(t,id){
  const n=B[ITEMS[id]?.block]; if(n===undefined||!t?.cell) return null; const b=BLOCKS[n], c=t.cell; let [x,y,z]=[c.x+t.face[0],c.y+t.face[1],c.z+t.face[2]]; if(BLOCKS[t.n].cross&&free(c.x,c.y,c.z)) [x,y,z]=[c.x,c.y,c.z];
  const p=G.player, r={x,y,z,n,ok:true}; if(!free(x,y,z)||y<1||y>94) r.ok=false;
  else if(b.cross&&b.id!=='torch'&&!G.world.solid(x,y-1,z)||b.id==='torch'&&!G.world.solid(x,y-1,z)&&!(t.face[1]===0)) r.ok=false;
  else if(!b.pass){ const hit=(q,w,h)=>q.x+w>x&&q.x-w<x+1&&q.z+w>z&&q.z-w<z+1&&q.y+h>y+.01&&q.y<y+.99; if(hit(p,p.hw,p.h)) r.ok=false; else{ for(const m of G.ents.mobs.values()) if(!m.dead&&hit(m,m.hw,m.h)) r.ok=false; for(const q of G.players.values()) if(hit(q,.3,1.8)) r.ok=false; } }
  return r;
}
function sphere(o,max){ const vx=o.x-e.x,vy=o.y-e.y,vz=o.z-e.z,t=vx*e.dx+vy*e.dy+vz*e.dz; if(t<0||t>max+(o.r||.6)) return null; const d2=vx*vx+vy*vy+vz*vz-t*t,r=o.r||.6; return d2<=r*r?Math.max(0,t-r*.5):null; }
export function update(i){
  const p=G.player,cp=Math.cos(p.pitch); Object.assign(e,{x:p.x,y:p.viewY+EYE-(p.low||0)+(p.seat||0),z:p.z,dx:-Math.sin(p.yaw)*cp,dy:Math.sin(p.pitch),dz:-Math.cos(p.yaw)*cp});
  if(p.dead||p.downT>0||p.sleep){ G.target=null; return G.ents.ghost(null); }
  const id=G.inv.heldId(), it=ITEMS[id]||{}, b=ray(G.world,e.x,e.y,e.z,e.dx,e.dy,e.dz,REACH,{cross:true}), wall=b?b.dist:REACH, wp=weapon(id);
  let t=null;
  const m=G.ents.pick(e,Math.min(wp.range+.6,(b&&!BLOCKS[b.n].pass?b.dist:9)+.2),.12); if(m) t={kind:'mob',mob:m.m,dist:m.d,hint:'',nm:m.m.nm};
  for(const o of G.things.list){ const d=sphere(o,Math.min(4.4,wall+.7)); if(d==null||t&&t.dist<=d) continue; const h=o.hint?.(); if(!h) continue; t={kind:'thing',thing:o,dist:d,verb:h,hint:`${click()}: ${h}`,use:o.use}; }
  for(const v of p.ride?[]:G.ents.vehicles.values()){ const d=boxRay(e.x,e.y,e.z,e.dx,e.dy,e.dz,v.x-v.r,v.y,v.z-v.r,v.x+v.r,v.y+v.ph,v.z+v.r); if(d==null||d>4.2||d>wall+.6||t&&t.dist<=d) continue; const seat=v.riders.findIndex(r=>!r); t={kind:'vehicle',v,dist:d,verb:seat<0?'':seat?'Mitfahren':'Aufsteigen',hint:seat<0?'Schon besetzt':`${click()}: ${seat?'Mitfahren':'Aufsteigen'}${v.riders.some(r=>r)?'':' · Schlagen: Einpacken'}`,use:()=>G.ents.mount(v)}; }
  for(const q of G.players.values()) if(q.state==='down'){ const d=sphere({x:q.x,y:q.y+.4,z:q.z,r:1},3.6); if(d!=null&&(!t||t.kind==='mob')) t={kind:'player',player:q,dist:d,verb:'Aufhelfen',hint:`${click()} halten: ${q.name} aufhelfen`}; }
  if(!t&&b) t=block(b,id,it,p); G.target=t;
  const pl=t?.place; G.ents.ghost(pl&&!p.view?pl:null); if(G.gfx.outline) G.gfx.outline(t?.kind==='block'&&!BLOCKS[t.n].fluid?t.cell:null); void i;
}
function block(b,id,it,p){
  const c={x:b.x,y:b.y,z:b.z}, d=BLOCKS[b.n], t={kind:'block',cell:c,face:b.face,n:b.n,id:d.id,dist:b.dist,hint:'',verb:''}, act=(v,h)=>{ t.verb=v; t.hint=h||`${click()}: ${v}`; };
  const u=d.use&&G.blockUse[d.use]; if((u||d.use==='bed')&&!p.sneaking){ const bed=d.use==='bed', h=bed?p.bedHint():typeof u.hint==='function'?u.hint(c):u.hint; if(h){ act(h); t.use=()=>bed?p.bed(c,u?.open):u.open(c); return t; } }
  if(d.ripe){ act('Ernten',`${hold()}: ${d.nm} ernten`); t.harvest=true; return t; }
  if(d.crop){ if(it.water) act('Gießen'); else t.hint=G.ents.wet?.has(c.x+','+c.y+','+c.z)?`${d.nm}, gegossen`:`${d.nm}. Gießen macht schneller`; return t; }
  const up=BLOCKS[G.world.get(c.x,c.y+1,c.z)];
  if(it.hoe&&(d.id==='grass'||d.id==='dirt'||d.id==='mud')&&(!up.n||up.cross&&!up.ripe&&!up.crop)) return act('Acker anlegen'),t.till=true,t;
  if(d.id==='farm'){ if(it.seed&&!up.n) return act(`${it.nm} säen`),t.sow=true,t; if(it.water) return act('Gießen'),t; if(!up.n&&!it.block) t.hint='Acker. Hier wächst, was du säst'; }
  else if(it.seed&&(d.id==='grass'||d.id==='dirt')) t.hint='Säen geht nur auf Ackerboden. Den macht die Hacke';
  if(it.block){ const pl=placeAt(t,id); if(pl){ t.place=pl; return t; } }
  if(it.vehicle&&b.face[1]===1) return act(`${it.nm} abstellen`),t;
  if(!d.fixed&&tooWeak(d,id)) t.hint=`Dafür brauchst du eine ${toolName(d)}`;
  return t;
}
