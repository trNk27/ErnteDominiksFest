/* Faecher mit Ziehen, Klicken, Umschalt-Klick, Rechtsklick (teilen) und Zifferntasten.
   zones: {name:{get(i),n,drop(i,c)->Rest|null,takeable}}; der Rucksack ist immer dabei. */
import {h,fill,icon,slotEl,hideTip} from './dom.js';
import {ITEMS} from '../../shared/data/items.js';
import {NBAR,NSLOT} from '../core/inventory.js';
export const throwOut=(G,c)=>{ if(!c) return; const p=G.player,f=Math.cos(p.pitch||0); G.net.send({t:'dropNew',item:c.id,n:c.n,q:c.q,x:p.x,y:p.y+1.4,z:p.z,vx:-Math.sin(p.yaw)*4*f,vy:1.5,vz:-Math.cos(p.yaw)*4*f}); G.sfx?.('wurf',{vol:.4}); };
export function carrier(G,w,{quick,outside,onPick}={}){
  const S=G.inv.slots, ghost=h('div.ghost'); G.uiRoot.append(ghost); let c=null, from=-1, hov=-1, down=null, sel=-1;
  const paint=e=>{ fill(ghost,c?slotEl(c):null); ghost.classList.toggle('on',!!c); if(e) ghost.style.transform=`translate(${e.clientX}px,${e.clientY}px)`; };
  const back=()=>{ if(c){ const r=c; c=null; if(from>=0&&!S[from]){ S[from]=r; G.inv.changed(); } else G.inv.giveOrDrop(r.id,r.n,r.q,true); paint(); } };
  const pick=(i,half,e)=>{ const s=S[i]; if(!s) return; const n=half?Math.ceil(s.n/2):s.n; c={...s,n}; s.n-=n; if(!s.n) S[i]=null; from=i; hideTip(); G.inv.changed(); paint(e); };
  const place=(i,one,e)=>{ if(!c) return; if(one&&c.n>1){ const r=G.inv.drop(i,{...c,n:1}); if(!r) c.n--; else if(r!==c){ /* fremdes Fach: zuruecktauschen */ S[i]=r; G.inv.changed(); } } else c=G.inv.drop(i,c); from=i; paint(e); };
  const at=e=>{ const t=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-zone]'); return t&&w.el.contains(t)?[t.dataset.zone,+t.dataset.i]:null; };
  const mv=e=>{ if(c) ghost.style.transform=`translate(${e.clientX}px,${e.clientY}px)`; if(down&&!down.drag&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>8){ down.drag=true; if(!c&&down.zone==='inv') pick(down.i,down.btn===2,e); } };
  const up=e=>{ const d=down; down=null; if(!d) return; if(d.drag){ if(!c) return d.zone!=='inv'?outside?.(d,at(e)):null; const t=at(e); if(t&&t[0]==='inv'){ if(t[1]===d.i) return back(); const f0=from; place(t[1],false,e); if(c&&!S[f0]){ S[f0]=c; c=null; G.inv.changed(); paint(); } else if(c) back(); } else if(t&&w.zones?.[t[0]]){ const r=c; c=null; paint(); w.zones[t[0]](t[1],r); } else if(!document.elementFromPoint(e.clientX,e.clientY)?.closest('.win')){ throwOut(G,c); c=null; paint(); } else back(); } };
  addEventListener('pointermove',mv); addEventListener('pointerup',up); const cancel=()=>{ down=null; back(); }; addEventListener('pointercancel',cancel);
  w.done(()=>{ removeEventListener('pointermove',mv); removeEventListener('pointerup',up); removeEventListener('pointercancel',cancel); back(); ghost.remove(); });
  w.key(e=>{ const m=/^(?:Digit|Numpad)([1-9])$/.exec(e.code); if(m&&hov>=0){ const j=m[1]-1; [S[j],S[hov]]=[S[hov],S[j]]; G.inv.changed(); return true; } if(e.code==='KeyQ'&&hov>=0&&S[hov]){ throwOut(G,G.inv.takeSlot(hov,e.shiftKey?64:1)); return true; } if(e.code==='KeyE'){ G.ui.close(); return true; } });
  // ein Fach des Rucksacks
  const slot=(i,cls='')=>{ const e=slotEl(S[i],{cls:cls+(i===sel?' an':''),attr:{'data-zone':'inv','data-i':String(i),tabIndex:0,role:'button','aria-label':S[i]?`${ITEMS[S[i].id].nm}, ${S[i].n}`:'leeres Fach'}});
    e.addEventListener('pointerenter',()=>hov=i); e.addEventListener('pointerleave',()=>{ if(hov===i) hov=-1; }); e.addEventListener('keydown',k=>{ if(k.code==='Enter'||k.code==='Space'){ k.preventDefault(); k.stopPropagation(); if(quick) quick(i); else c?place(i,false):pick(i,false); } });
    e.addEventListener('pointerdown',ev=>{ ev.preventDefault(); if(ev.button===1) return; if(c) return place(i,ev.button===2,ev); if(ev.shiftKey&&S[i]) return quick?quick(i):swift(i); e.releasePointerCapture?.(ev.pointerId); down={zone:'inv',i,x:ev.clientX,y:ev.clientY,btn:ev.button}; });
    e.addEventListener('click',ev=>{ if(!S[i]&&!c) { if(ev.pointerType==='touch'){ sel=-1; onPick?.(-1); } return; } if(ev.pointerType==='touch'||G.TOUCH){ if(quick) return quick(i); if(sel>=0&&sel!==i&&S[sel]&&!S[i]){ S[i]=S[sel]; S[sel]=null; sel=-1; G.inv.changed(); return; } sel=sel===i?-1:i; onPick?.(sel); return; } if(quick) return quick(i); if(!c&&!placed(ev)) pick(i,false,ev); });
    e.addEventListener('contextmenu',ev=>{ ev.preventDefault(); if(!c&&S[i]&&!placed(ev)&&!quick) pick(i,true,ev); }); return e; };
  let lastPlace=0; const placed=ev=>ev.timeStamp-lastPlace<350; const place0=place; const swift=i=>{ const s=S[i]; if(!s) return; if(ITEMS[s.id].armor&&w.zones?.armor) return w.zones.armor(0,G.inv.takeSlot(i,1)); S[i]=null; const lo=i<NBAR?NBAR:0, hi=i<NBAR?NSLOT:NBAR; for(let j=lo;j<hi&&s.n;j++) if(S[j]?.id===s.id&&S[j].q===s.q){ const r=G.inv.drop(j,s); if(!r) return; } for(let j=lo;j<hi;j++) if(!S[j]){ S[j]=s; return G.inv.changed(); } S[i]=s; G.inv.changed(); };
  w.el.addEventListener('pointerdown',ev=>{ if(c) lastPlace=ev.timeStamp; },true);
  return {slot,get carry(){ return c; },setCarry(v){ c=v; paint(); },back,get sel(){ return sel; },set sel(v){ sel=v; },hold:(zone,i,e)=>{ down={zone,i,x:e.clientX,y:e.clientY,btn:e.button}; }};
}
export const bagGrid=(G,k)=>[h('div.grid.main',Array.from({length:NSLOT-NBAR},(_,i)=>k.slot(i+NBAR))),h('div.grid.hot',Array.from({length:NBAR},(_,i)=>k.slot(i,'hot')))];
