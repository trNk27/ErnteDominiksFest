/* Anfragen, bei denen Gegenstaende den Besitzer wechseln. Der Client nimmt sie beim Fragen
   heraus und schickt eine Zufallskennung rid mit; die Antwort ist immer genau eine:
     S->C re{rid,ok:true, give?:[[id,n,q]], ...}   oder   re{rid,ok:false,why}  (Client legt alles zurueck)
   Jede rid wirkt nur einmal: bricht die Leitung ab, fragt der Client mit C->S rids{l:[...]}
   nach, was aus seinen offenen Anfragen wurde — so geht nichts verloren und nichts doppelt.
   Ein Handler gibt einen Text zurueck (Ablehnung) oder ein Objekt (Zusage). */
const KEEP=600;
const book=sim=>sim._ledger||(sim._ledger=new Map());
function note(sim,rid,re){ const L=book(sim); L.set(rid,re); if(L.size>KEEP) L.delete(L.keys().next().value); }
const okRid=r=>typeof r==='string'&&r.length>5&&r.length<=24;
export const ask=fn=>function(p,m){
  const sim=this.sim, rid=okRid(m.rid)?m.rid:null, old=rid&&book(sim).get(rid);
  if(old) return sim.send(p.pid,old);
  let r; try{ r=fn.call(this,p,m); }catch(e){ console.error(m.t,e); r='Das hat nicht geklappt'; }
  const re=typeof r==='string'?{t:'re',rid,ok:false,why:r}:{t:'re',rid,ok:true,...r};
  if(rid) note(sim,rid,re);
  sim.send(p.pid,re);
};
export function recheck(sim,p,l){
  if(!Array.isArray(l)) return;
  for(const rid of l.slice(0,60)) if(okRid(rid)){
    let re=book(sim).get(rid);
    if(!re){ re={t:'re',rid,ok:false,why:''}; note(sim,rid,re); }        // kam nie an und darf auch spaeter nicht mehr wirken
    sim.send(p.pid,re);
  }
}
export const near=(p,o,r)=>!!o&&(p.x-o.x)**2+(p.z-o.z)**2<=r*r&&Math.abs(p.y-(o.y??p.y))<=r;
// Geschenk ohne Anfrage (Belohnung, Rueckgabe): der Client legt es in den Rucksack.
export const gift=(sim,pid,l,why='')=>{ if(l?.length) sim.send(pid,{t:'gift',l,why}); };
