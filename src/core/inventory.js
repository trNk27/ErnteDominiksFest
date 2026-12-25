/* Rucksack: gehoert dem Spieler, liegt im Browser. 36 Faecher, 0..8 sind die Leiste.
   Fach {id,n,q?} — q ist die Guete eines Gerichts (1..3), verschieden gute stapeln nicht.
   Ruestung steckt in G.player.armor. Startet ausserdem ask.js, team.js und save.js. */
import {ITEMS} from '../../shared/data/items.js';
import * as ask from './ask.js'; import * as team from './team.js'; import * as save from './save.js';
export const NSLOT=36, NBAR=9;
const single=id=>{ const i=ITEMS[id]; return !!(i.tool||i.dmg&&!i.throw||i.armor||i.vehicle||i.hoe||i.water||i.rod||i.ranged||i.grapple||i.magnet); };
export const stackMax=id=>single(id)?1:64;
export function init(G){
  const slots=Array(NSLOT).fill(null); let sel=0; const ch=()=>G.emit('inv');
  G.inv={slots,get sel(){return sel;},set sel(v){ sel=(v+NBAR)%NBAR; G.emit('sel',{sel}); },
    held:()=>slots[sel], heldId:()=>slots[sel]?.id||null, changed:ch,
    count:(id,minq=0)=>slots.reduce((a,s)=>a+(s&&s.id===id&&(s.q||0)>=minq?s.n:0),0),
    give(id,n=1,q,quiet=false){ if(!ITEMS[id]||!(n>0)) return 0; q=ITEMS[id].dish?q||1:undefined; const m=stackMax(id), n0=n;          // gibt zurueck, was nicht passte
      for(const s of slots) if(n&&s&&s.id===id&&s.q===q&&s.n<m){ const t=Math.min(n,m-s.n); s.n+=t; n-=t; }
      for(let i=0;i<NSLOT&&n;i++) if(!slots[i]){ const t=Math.min(n,m); slots[i]={id,n:t,...(q?{q}:{})}; n-=t; }
      ch(); if(!quiet&&n<n0) G.emit('gain',{id,n:n0-n,q}); return n; },
    // Passt es nicht in den Rucksack, liegt es vor den Fuessen: nichts geht verloren.
    giveOrDrop(id,n,q,quiet){ const rest=this.give(id,n,q,quiet); if(rest){ const p=G.player; for(let r=rest;r>0;r-=64) G.net.send({t:'dropNew',item:id,n:Math.min(64,r),q,x:p.x-Math.sin(p.yaw),y:p.y+1.2,z:p.z-Math.cos(p.yaw),vx:0,vy:2,vz:0}); G.ui?.toast('Dein Rucksack ist voll. Der Rest liegt vor dir.','warn'); } },
    take(id,n=1){ return !!this.remove(id,n); },
    // nimmt n Stueck heraus, schlechteste Guete zuerst, und nennt genau, was es war
    remove(id,n=1,q){ const c=slots.reduce((a,s)=>a+(s&&s.id===id&&(q==null||(s.q||1)===q)?s.n:0),0); if(c<n) return null; const out=[];
      for(const want of q!=null?[q]:[undefined,1,2,3]) for(let i=NSLOT-1;i>=0&&n;i--){ const s=slots[i]; if(s?.id!==id||(q==null?s.q!==want:(s.q||1)!==q)) continue; const t=Math.min(n,s.n); out.push([id,t,s.q]); s.n-=t; n-=t; if(!s.n) slots[i]=null; }
      ch(); return out; },
    takeSlot(i,n=1){ const s=slots[i]; if(!s) return null; const t=Math.min(n,s.n), r={...s,n:t}; s.n-=t; if(!s.n) slots[i]=null; ch(); return r; },
    useHeld(n=1){ return this.takeSlot(sel,n); },
    has:need=>Object.entries(need).every(([id,n])=>G.inv.count(id)>=n),
    clear(){ slots.fill(null); ch(); },
    sort(){ const o=Object.keys(ITEMS), rest=slots.splice(NBAR); const m=[];
      for(const s of rest) if(s){ for(const t of m) if(s.n&&t.id===s.id&&t.q===s.q&&t.n<stackMax(s.id)){ const k=Math.min(s.n,stackMax(s.id)-t.n); t.n+=k; s.n-=k; } if(s.n) m.push(s); }
      m.sort((a,b)=>o.indexOf(a.id)-o.indexOf(b.id)||(b.q||0)-(a.q||0)); while(m.length<NSLOT-NBAR) m.push(null); slots.push(...m); ch(); },
    // Umraeumen im Fenster: auf Fach j ablegen; gibt zurueck, was am Zeiger haengen bleibt
    drop(j,c){ const s=slots[j]; if(!s){ slots[j]=c; ch(); return null; }
      if(s.id===c.id&&s.q===c.q&&s.n<stackMax(s.id)){ const t=Math.min(c.n,stackMax(s.id)-s.n); s.n+=t; c.n-=t; ch(); return c.n?c:null; }
      slots[j]=c; ch(); return s; } };
  ask.init(G); team.init(G); save.init(G);
}
export function update(G,dt){ ask.update(G,dt); }
