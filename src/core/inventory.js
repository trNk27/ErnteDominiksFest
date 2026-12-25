/* Rucksack: gehoert dem Spieler, liegt im Browser. 36 Faecher, 0..8 sind die Leiste.
   Fach {id,n,q?} — q ist die Guete eines Gerichts (1..3), verschieden gute stapeln nicht. */
import {ITEMS} from '../../shared/data/items.js';
export const NSLOT=36, NBAR=9;
const single=id=>{ const i=ITEMS[id]; return !!(i.tool||i.dmg&&!i.throw||i.armor||i.vehicle||i.hoe||i.water||i.rod||i.ranged); };
export const stackMax=id=>single(id)?1:64;
export function init(G){
  const slots=Array(NSLOT).fill(null); let sel=0; const ch=()=>G.emit('inv');
  G.inv={slots,get sel(){return sel;},set sel(v){ sel=(v+NBAR)%NBAR; G.emit('sel',{sel}); },
    held:()=>slots[sel], heldId:()=>slots[sel]?.id||null, changed:ch,
    count:(id)=>slots.reduce((a,s)=>a+(s&&s.id===id?s.n:0),0),
    give(id,n=1,q){ if(!ITEMS[id]) return n; const m=stackMax(id);          // gibt zurueck, was nicht passte
      for(const s of slots) if(n&&s&&s.id===id&&s.q===q&&s.n<m){ const t=Math.min(n,m-s.n); s.n+=t; n-=t; }
      for(let i=0;i<NSLOT&&n;i++) if(!slots[i]){ const t=Math.min(n,m); slots[i]={id,n:t,...(q?{q}:{})}; n-=t; }
      ch(); return n; },
    take(id,n=1){ if(this.count(id)<n) return false; for(let i=NSLOT-1;i>=0&&n;i--){ const s=slots[i]; if(s?.id!==id) continue; const t=Math.min(n,s.n); s.n-=t; n-=t; if(!s.n) slots[i]=null; } ch(); return true; },
    takeSlot(i,n=1){ const s=slots[i]; if(!s) return null; const t=Math.min(n,s.n), r={...s,n:t}; s.n-=t; if(!s.n) slots[i]=null; ch(); return r; },
    useHeld(n=1){ return this.takeSlot(sel,n); },
    has:need=>Object.entries(need).every(([id,n])=>G.inv.count(id)>=n) };
}
