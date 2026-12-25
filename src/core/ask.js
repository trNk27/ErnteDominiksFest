/* G.ask(msg, nehmen) -> Promise<{ok,why,...}>   Anfrage an die Simulation, bei der Gegenstaende
   den Besitzer wechseln (Gegenstueck: shared/sim/ask.js). nehmen: [[id,n,q?]] wird sofort aus dem
   Rucksack genommen und kommt bei Ablehnung zurueck. Offene Anfragen ueberleben Abbruch und Neustart. */
export const pend=new Map();      // rid -> {take,res,t}
let G;
const fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>'abcdefghijklmnopqrstuvwxyz012345'[b&31]).join('');
function settle(m){
  const o=pend.get(m.rid); if(!o) return; pend.delete(m.rid);
  if(m.ok) for(const [id,n,q] of m.give||[]) G.inv.giveOrDrop(id,n,q??undefined);
  else for(const [id,n,q] of o.take) G.inv.giveOrDrop(id,n,q??undefined,true);
  o.res?.(m); G.emit('save');
}
export function init(g){ G=g;
  G.ask=(msg,take=[],taken=false)=>{ let out=take;
    if(!taken){ out=[]; for(const [id,n,q] of take){ const r=G.inv.remove(id,n,q); if(!r){ for(const [a,b,c] of out) G.inv.give(a,b,c,true); return Promise.resolve({ok:false,why:'Dir fehlt etwas'}); } out.push(...r); } }
    return new Promise(res=>{ const rid=fresh(); pend.set(rid,{take:out,res,t:0}); G.net.send({...msg,rid}); }); };
  G.net.on('re',settle);
  G.net.on('gift',m=>{ for(const [id,n,q] of m.l||[]) G.inv.giveOrDrop(id,n,q??undefined); });
  const again=()=>{ if(pend.size) G.net.send({t:'rids',l:[...pend.keys()]}); };
  G.net.on('_back',again); G.listen('start',()=>setTimeout(again,0)); G.recheckAsk=again;
}
export function update(g,dt){ if(!G.running) return; let old=false; for(const o of pend.values()) if((o.t+=dt)>6){ o.t=0; old=true; } if(old) G.recheckAsk(); }
