/* Bestellzettel am rechten Rand, Bedienen und das Fenster der Theke (Gaeste, Speisekarte). */
import {h,fill,icon,gl,euro,nm,stars,btn,slotEl} from './dom.js';
import {ITEMS} from '../../shared/data/items.js';
import {PRICES,QUAL,ORDER_MUL} from '../../shared/data/economy.js';
import {recipeOf} from '../../shared/data/recipes.js';
import {KINDS,comboBonus,guestPos} from '../../shared/sim/orders.js';
let G,rail,combo,tick=0;
export const left=g=>g.st==='wait'?Math.max(0,g.pat-(performance.now()-G.team.orders.at)/1000):g.pat;
export const stock=(id,q=1)=>G.inv.count(id,q);
// Was braucht dieses Gericht noch? 0 = kochbar
export const lacks=id=>{ const r=recipeOf(id); return Object.entries(r.in).filter(([i,n])=>G.inv.count(i)<n); };
const pickQ=(id,min)=>{ const held=G.inv.held(); if(held?.id===id&&(held.q||1)>=min) return held.q||1; for(const q of [3,2,1]) if(q>=min&&G.inv.slots.some(s=>s?.id===id&&(s.q||1)===q)) return q; return 0; };
export const ready=g=>g.want.find(([d,done])=>!done&&pickQ(d,g.q));
export async function serve(g,dish,q){
  const w=dish?[dish]:ready(g); if(!w){ const d=g.want.find(w=>!w[1])[0]; if(stock(d)) return G.ui.toast(`${g.nm} möchte ${nm(d)} mit mindestens ${g.q} Sternen`,'warn'); return G.ui.open('orders',{guest:g.id}); }
  q=q||pickQ(w[0],g.q); const r=await G.ask({t:'serve',oid:g.id,item:w[0],q},[[w[0],1,q]]);
  if(!r.ok) return r.why&&G.ui.toast(r.why,'warn'); G.gfx?.hand?.use?.(); G.sfx?.('kasse',{vol:.7});
}
export function init(g){ G=g; rail=h('div.rail'); combo=h('div.combo'); G.hud.tr.append(rail,combo); G.orders={serve,ready,left};
  for(const e of ['orders','inv','eco','stop']) G.listen(e,draw);
  G.listen('served',m=>{ if(m.done&&m.combo>=2){ combo.classList.remove('pop'); void combo.offsetWidth; combo.classList.add('pop'); } if(m.pid!==G.pid&&G.players.get(m.pid)) G.ui.toast(`${G.players.get(m.pid).name.slice(0,16)}: ${nm(m.id)} serviert, ${euro(m.sum+m.tip)}`,'geld'); });
  G.listen('guestLeft',m=>G.ui.toast(`${m.nm} hat zu lange gewartet und ist gegangen`,'bad'));
  G.blockUse.counter={hint:'Gäste und Speisekarte',open:()=>G.ui.open('orders')};
  G.ui.define('orders',{titel:'Theke',cls:'wide',build(w){ const draw=()=>w.tab([['gaeste','Gäste'],['karte','Speisekarte']],t=>t==='gaeste'?guests(w):carte(w)); draw(); w.on('orders inv',()=>w.go(w.cur())); w.tick(()=>{ for(const e of w.body.querySelectorAll('[data-g]')){ const g=G.team.orders.l.find(x=>x.id==e.dataset.g); if(g) e.style.width=100*left(g)/g.max+'%'; } }); }});
}
const state=(g,d)=>pickQ(d,g.q)?'da':lacks(d).length===0?'koch':'fehlt';
function draw(){ const o=G.team.orders, l=G.running?o.l.filter(g=>g.st!=='out').sort((a,b)=>left(a)/a.max-left(b)/b.max):[], sig=l.map(g=>g.id+g.st+g.want.map(([d,x])=>d+x+state(g,d)).join()).join('|');
  if(rail._s!==sig){ rail._s=sig; fill(rail,l.slice(0,6).map(g=>h('div.zettel',{'data-k':g.k,onclick:()=>G.TOUCH&&(ready(g)&&close(g)?serve(g):G.ui.open('orders'))},h('div.kopf',h('b',g.nm),g.k!=='normal'?h('small',KINDS[g.k].nm):null,g.q>1?stars(g.q,g.q):null),
      h('div.want',g.want.map(([d,x])=>h('span.w',{class:x?'ok':state(g,d),title:nm(d)},icon(d),x?gl('check','#3b7d1c'):state(g,d)==='da'?gl('check','#3b7d1c'):null))),g.want.length===1?h('div.wn',nm(g.want[0][0])):null,h('div.bar',h('i',{'data-id':g.id}))))); }
  const c=o.combo||0; combo.textContent=c>=2?`Serie ${c}: +${Math.round(comboBonus(c)*100)} %`:''; combo.classList.toggle('on',c>=2&&G.running); bars(); }
const close=g=>{ const p=guestPos(G.world.poi,g,G.time); return Math.hypot(p.x-G.player.x,p.z-G.player.z)<12; };
const bars=()=>{ for(const e of rail.querySelectorAll('[data-id]')){ const g=G.team.orders.l.find(x=>x.id==e.dataset.id); if(!g) continue; const f=left(g)/g.max; e.style.width=100*f+'%'; e.className=f<.25?'rot':f<.5?'gelb':''; e.closest('.zettel').classList.toggle('eilig',f<.25&&g.st==='wait'); } };
export function update(g,dt){ if((tick+=dt)>.3&&G.running){ tick=0; bars(); } }
function guests(w){ const o=G.team.orders, l=o.l.filter(g=>g.st!=='out'); fill(w.body,l.length?h('div.glist',l.map(g=>h('article.gast',{class:w.data.guest===g.id?'an':''},h('div.kopf',h('b',g.nm),h('small',KINDS[g.k].nm+(KINDS[g.k].txt?': '+KINDS[g.k].txt:'')),h('div.bar',h('i',{'data-g':g.id}))),
    h('div.wants',g.want.map(([d,x])=>{ const opts=[3,2,1].map(q=>[q,G.inv.slots.reduce((a,s)=>a+(s?.id===d&&(s.q||1)===q?s.n:0),0)]).filter(e=>e[1]); const mi=lacks(d);
      return h('div.wrow',icon(d,'big'),h('div.txt',h('b',nm(d)),x?h('small.ok','serviert'):opts.length?h('small',`Zahlt etwa ${euro(PRICES[d]*QUAL[opts[0][0]]*ORDER_MUL*KINDS[g.k].pay*(d===G.team.eco.dish?2:1))}`):h('small',mi.length?'Dir fehlt: '+mi.map(([i,n])=>`${n-G.inv.count(i)} ${nm(i)}`).join(', '):'Du kannst es sofort kochen')),
        x?gl('check','#3b7d1c'):opts.length?h('div.qs',opts.map(([q])=>btn([stars(q),h('span','Servieren')],()=>serve(g,d,q),'',{disabled:q<g.q,title:q<g.q?`Mindestens ${g.q} Sterne`:''}))):btn('Rezept',()=>G.ui.open('bag',{tab:'book',pick:d}),'plain')); }))))):h('p.leer',o.open?'Gerade ist niemand da. Der nächste Gast kommt bald.':'Geschlossen. Morgens kommen wieder Gäste.')); 
  for(const e of w.body.querySelectorAll('[data-g]')){ const g=l.find(x=>x.id==e.dataset.g); e.style.width=100*left(g)/g.max+'%'; } }
function carte(w){ const o=G.team.orders, on=new Set(o.menu.filter(d=>!o.off.includes(d))); fill(w.body,h('p.note','Gäste bestellen, was auf der Karte steht. Neue Gerichte kommen dazu, sobald ihr sie einmal gekocht habt.'),o.menu.length?h('div.karte',o.menu.map(d=>h('label.kart',{class:on.has(d)?'on':''},icon(d,'big'),h('span',h('b',nm(d)),h('small',euro(PRICES[d]*ORDER_MUL)+(d===G.team.eco.dish?' · heute doppelt':''))),h('input',{type:'checkbox',checked:on.has(d),disabled:on.has(d)&&on.size<2,onchange:e=>G.net.send({t:'menu',id:d,on:e.target.checked})})))):h('p.leer','Noch leer. Koch zuerst ein Dominik-Kompott.')); }
