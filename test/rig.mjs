/* Simulation ohne Netz fuer Tests: ask() schickt eine Anfrage und liefert die Antwort. */
import {Sim} from '../shared/sim/sim.js';
let R=0; const rid=()=>'test'+(++R).toString().padStart(6,'0');
export function rig(save,players=1){ const out=[]; const sim=new Sim({strict:true,save,send:(pid,m)=>out.push([pid,JSON.parse(JSON.stringify(m))])}); for(let i=1;i<=players;i++) sim.join(i,{name:'P'+i});
  const last=(t,pid)=>out.filter(([p,m])=>m.t===t&&(pid==null||p===pid)).at(-1)?.[1];
  const ask=(pid,m)=>{ const r=rid(); sim.message(pid,{...m,rid:r}); return out.filter(([p,x])=>p===pid&&x.rid===r).at(-1)?.[1]; };
  const at=(pid,o)=>Object.assign(sim.players.get(pid),{x:o.x,y:o.y,z:o.z,ready:true});
  const run=(s,d=.1)=>{ for(let t=0;t<s;t+=d) sim.tick(d); };
  return {sim,out,last,ask,at,run}; }
