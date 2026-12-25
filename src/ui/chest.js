/* Truhe: ein Klick bringt einen Stapel auf die andere Seite, Ziehen legt ihn gezielt ab. */
import {h,fill,btn,slotEl} from './dom.js';
import {carrier,bagGrid} from './grid.js';
import {CSIZE} from '../../shared/sim/chests.js';
export function init(G){ let cur=null;
  G.blockUse.chest={hint:'Truhe öffnen',open:c=>G.ui.open('chest',{c})};
  G.net.on('chest',m=>{ if(!cur||m.x!==cur.c.x||m.y!==cur.c.y||m.z!==cur.c.z) return; if(!m.slots) return G.ui.close(); cur.slots=m.slots; cur.draw(); });
  G.ui.define('chest',{titel:'Truhe',cls:'wide',build(w){ const c=w.data.c, me=cur={c,slots:null,draw}, say=r=>{ if(!r.ok&&r.why) G.ui.toast(r.why,'warn'); return r; };
    const put=(i,slot=-1)=>{ const s=G.inv.takeSlot(i,64); return s&&G.ask({t:'chestPut',...c,slot,id:s.id,n:s.n,q:s.q},[[s.id,s.n,s.q]],true).then(say); }, take=(i,n=64)=>me.slots[i]&&G.ask({t:'chestTake',...c,slot:i,n:Math.min(n,me.slots[i].n)}).then(say);
    const k=carrier(G,w,{quick:i=>put(i),outside:(d,t)=>{ if(t?.[0]==='inv') take(d.i); }}); w.zones={chest:(i,it)=>G.ask({t:'chestPut',...c,slot:i,id:it.id,n:it.n,q:it.q},[[it.id,it.n,it.q]],true).then(say)};
    function draw(){ const s=me.slots; if(!w.el.isConnected) return; fill(w.body,h('div.truhe',s?h('div.grid.main',s.map((it,i)=>{ const e=slotEl(it,{cls:'ch',attr:{'data-zone':'chest','data-i':String(i),tabIndex:0,role:'button'}}); e.addEventListener('pointerdown',ev=>{ ev.preventDefault(); if(!k.carry) k.hold('chest',i,ev); }); e.addEventListener('click',()=>take(i)); e.addEventListener('contextmenu',ev=>{ ev.preventDefault(); if(it) take(i,Math.ceil(it.n/2)); }); e.addEventListener('keydown',q=>{ if(q.code==='Enter'){ q.preventDefault(); take(i); } }); return e; })):h('p.leer','wird geöffnet …'),
        h('div.leiste',btn('Alles nehmen',async()=>{ for(let i=0;i<CSIZE;i++) if(me.slots?.[i]){ if(!G.inv.slots.some((x,j)=>!x||x.id===me.slots[i].id&&x.q===me.slots[i].q&&x.n<64)){ G.ui.toast('Dein Rucksack ist voll','warn'); break; } await take(i); } }),btn('Gleiches ablegen',async()=>{ const ids=new Set((me.slots||[]).filter(Boolean).map(x=>x.id)); for(let i=0;i<36;i++) if(G.inv.slots[i]&&ids.has(G.inv.slots[i].id)) await put(i); },'plain',{title:'Legt alles ab, wovon schon etwas in der Truhe ist'}),h('small.tip',G.TOUCH?'Antippen legt auf die andere Seite.':'Klick legt auf die andere Seite, rechte Maustaste nimmt die Hälfte.')),h('h4','Rucksack'),bagGrid(G,k))); }
    draw(); w.on('inv',draw); G.net.send({t:'chestOpen',...c}); w.done(()=>{ cur=null; G.net.send({t:'chestShut'}); }); }});
}
