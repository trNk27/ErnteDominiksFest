/* Stellt Manni, die Jannesse und die Gaeste in die Welt und macht sie ansprechbar. */
import {iconUrl,nm} from './dom.js';
import {guestPos,KINDS} from '../../shared/sim/orders.js';
import {left,ready,serve} from './orders.js';
import {TRADES} from '../../shared/data/economy.js';
let G,off=[]; const guests=new Map();
const RC=()=>G.TOUCH?'':'Rechtsklick: ';
const clear=()=>{ for(const f of off) f(); off=[]; for(const [id,g] of guests){ G.people.remove('gast'+id); g.off(); } guests.clear(); };
export function init(g){ G=g; G.listen('world',setup); G.listen('stop',clear);
  G.listen('served',m=>{ const o=guests.get(m.oid); if(o&&m.done) o.cheer=G.time+1.6; }); }
function setup(){ clear(); const {poi}=G.world, face=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
  const put=(id,o,hint,use)=>{ G.people.set(id,o); const rm=G.things.add({x:o.x,y:o.y+1,z:o.z,r:o.r||.9,id,hint,use}); off.push(()=>{ rm?.(); G.people.remove(id); }); };
  const m=poi.manni; put('manni',{x:m.x,y:m.y,z:m.z,yaw:m.yaw??face(m,poi.spawn),look:'manni',anim:'idle',label:'Manni'},()=>RC()+'Mit Manni handeln',()=>G.ui.open('shop'));
  for(const j of poi.jannes||[]) put('jannes'+j.id,{x:j.x,y:j.y,z:j.z,yaw:j.yaw??face(j,poi.spawn),look:'jannes',anim:'idle',label:'Jannes'},()=>RC()+(G.team.eco.known.includes(j.give)||!TRADES[j.give]?'Mit Jannes reden':`Rezept: ${nm(j.give)}`),()=>G.ui.open('trade',{j}));
}
export function update(g,dt){ if(!G.running||!G.world) return; const l=G.team.orders.l, seen=new Set();
  for(const o of l){ seen.add(o.id); const p=guestPos(G.world.poi,o,G.time); let e=guests.get(o.id);
    if(!e){ const t={x:p.x,y:p.y+1,z:p.z,r:.9,id:'gast'+o.id,hint:()=>{ const c=e.o; if(c.st==='out') return null; const r=ready(c); return RC()+(r?`${nm(r[0])} servieren`:`Bestellung von ${c.nm} ansehen`); },use:()=>{ if(e.o.st!=='out') serve(e.o); }}; e={t,off:G.things.add(t)||(()=>{}),y:p.y}; guests.set(o.id,e); }
    e.o=o; const gy=ground(p); e.y+=(gy-e.y)*Math.min(1,dt*10); Object.assign(e.t,{x:p.x,y:e.y+1,z:p.z}); const d=o.want.find(w=>!w[1]), f=left(o)/o.max;
    G.people.set('gast'+o.id,{x:p.x,y:e.y,z:p.z,yaw:p.yaw,look:o.look,anim:e.cheer>G.time?'cheer':p.walk?'walk':f<.25&&o.st==='wait'?'angry':'idle',label:o.k==='normal'?o.nm:`${o.nm} (${KINDS[o.k].nm})`,
      bubble:o.st==='out'?(o.happy?null:{icon:null,frac:0,text:'Zu langsam!'}):d?{icon:d[0],url:iconUrl(d[0]),frac:f,text:o.want.length>1?`${o.want.filter(w=>w[1]).length}/${o.want.length}`:o.q>1?'★'.repeat(o.q):''}:null}); }
  for(const [id,e] of guests) if(!seen.has(id)){ e.off(); G.people.remove('gast'+id); guests.delete(id); } }
// Der Weg ist aus Stuetzpunkten; dazwischen folgt der Gast dem Boden.
function ground(p){ const w=G.world, y=Math.floor(p.y+2.5); for(let k=y;k>y-7;k--) if(w.solid(p.x,k-1,p.z)&&!w.solid(p.x,k,p.z)) return k; return p.y; }
