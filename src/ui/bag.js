/* Rucksack, Herstellen, Rezeptbuch. */
import {h,fill,icon,gl,nm,btn,stars,euro,slotEl,tip} from './dom.js';
import {ITEMS,BUFFS} from '../../shared/data/items.js';
import {RECIPES} from '../../shared/data/recipes.js';
import {sellPrice} from '../../shared/data/economy.js';
import {carrier,bagGrid,throwOut} from './grid.js'; import {recipeList} from './craft.js'; import {lockText,where,stationName,describe} from './info.js'; import {figure} from './figure.js';
export function init(G){
  G.blockUse.bench={hint:'Herstellen',open:()=>G.ui.open('bag',{tab:'craft'})};
  G.ui.define('bag',{titel:'Rucksack',cls:'wide bag',build(w){ let k=null;
    const pack=()=>{ k=k||carrier(G,w,{onPick:()=>pack()}); const p=G.player, s=k.sel>=0?G.inv.slots[k.sel]:null, it=s&&ITEMS[s.id];
      w.zones={armor:(i,c)=>{ if(ITEMS[c.id].armor&&c.n===1){ const old=p.armor; p.armor=c.id; if(old) G.inv.giveOrDrop(old,1,undefined,true); G.emit('inv'); } else { G.ui.toast('Das kann man nicht anziehen','warn'); G.inv.giveOrDrop(c.id,c.n,c.q,true); } }};
      const arm=slotEl(p.armor?{id:p.armor,n:1}:null,{cls:'arm',attr:{'data-zone':'armor','data-i':'0',role:'button',tabIndex:0,'aria-label':'Rüstung',onclick:()=>{ if(k.carry){ const c=k.carry; k.setCarry(null); return w.zones.armor(0,c); } if(p.armor){ const a=p.armor; p.armor=null; G.inv.giveOrDrop(a,1,undefined,true); } }}}); if(!p.armor) arm.append(gl('shield','#d9bd8c'));
      fill(w.body,h('div.pack',h('aside.wer',h('div.fig',figure(p.skin||0,p.armor)),h('div.armz',arm,h('span',h('b','Rüstung'),h('small',p.armor?nm(p.armor):'Zieh sie hierher')))),
        h('div.faecher',bagGrid(G,k),h('div.leiste',btn('Sortieren',()=>G.inv.sort(),'plain'),s?h('div.tun',h('b',nm(s.id)+(s.n>1?` ×${s.n}`:'')),h('small',describe(s.id,s.q)[0]||''),
            k.sel>8?btn('In die Leiste',()=>{ const S=G.inv.slots,i=k.sel; let j=S.slice(0,9).findIndex(x=>!x); if(j<0) j=G.inv.sel; [S[i],S[j]]=[S[j],S[i]]; k.sel=j; G.inv.changed(); }):null, it.armor?btn('Anziehen',()=>{ const a=G.inv.takeSlot(k.sel,1); k.sel=-1; w.zones.armor(0,a); }):null, it.food||it.drink?btn(it.drink?'Trinken':'Essen',()=>{ G.player.eat(k.sel); G.inv.changed(); }):null,
            s.n>1?btn('Teilen',()=>{ const S=G.inv.slots,j=S.findIndex(x=>!x); if(j<0) return; const t=G.inv.takeSlot(k.sel,Math.floor(s.n/2)); S[j]=t; G.inv.changed(); },'plain'):null, btn('Wegwerfen',()=>{ throwOut(G,G.inv.takeSlot(k.sel,64)); k.sel=-1; pack(); },'plain rot')):h('small.tip',G.TOUCH?'Tippe einen Gegenstand an, um etwas damit zu tun.':'Ziehen oder klicken verschiebt, rechte Maustaste teilt, Umschalt-Klick räumt um, 1 bis 9 legt in die Leiste. Nach draußen ziehen wirft weg.'))))); };
    const draw=t=>{ if(k&&t!=='inv') k.back(); w.title({inv:'Rucksack',craft:'Herstellen',book:'Rezeptbuch'}[t]); t==='inv'?pack():t==='craft'?fill(w.body,recipeList(G,w)):book(G,w); };
    if(!w.data.tab) w.data.tab='inv'; w.tab([['inv','Rucksack'],['craft','Herstellen'],['book','Rezepte']],draw); const re=()=>{ const t=w.cur(); if(t==='inv') pack(); else if(t==='craft') w.redraw?.(); else book(G,w); }; w.on('inv eco',re); }});
}
function book(G,w){ const all=RECIPES.filter(r=>r.mini), st=w.book||(w.book={sel:all.find(r=>r.id===w.data.pick)||all[0]}), r=st.sel, can=G.team.can(r.id);
  const y=w.body.querySelector('.rlist')?.scrollTop||0; fill(w.body,h('div.split',h('div.rlist',[['pot','Kochtopf'],['oven','Backofen'],['alchemy','Trankkessel']].map(([at,t])=>[h('h4',t),all.filter(x=>x.at===at&&(x.from!=='shrine'||G.team.can(x.id))).map(x=>h('button.rcard',{type:'button',class:(x===r?'on ':'')+(G.team.can(x.id)?'geht':'zu'),onclick:()=>{ st.sel=x; book(G,w); }},icon(x.id,'big'),h('span',h('b',nm(x.id)),h('small',G.team.can(x.id)?(ITEMS[x.id].dish?euro(sellPrice(x.id,1,G.team.eco.dish)):'Trank'):lockText(x))),G.team.eco.dish===x.id?h('em','heute doppelt'):null,G.team.can(x.id)?null:gl('lock','#8a6f63')))])),
    h('div.detail',h('div.dkopf',icon(r.id,'huge'),h('div',h('h3',nm(r.id)),describe(r.id).map(t=>h('p',t)))),h('ul.need',Object.entries(r.in).map(([i,n])=>{ const have=G.inv.count(i); return h('li',{class:have>=n?'ok':'no'},icon(i),h('span',h('b',nm(i)),h('small',where(i))),h('span.zahl',`${have} / ${n}`)); })),
      h('p.note',can?`Wird im ${stationName(r.at)} gemacht${r.n>1?`, ergibt ${r.n} Stück`:''}.`:lockText(r)),ITEMS[r.id].dish?h('table.preis',h('tr',[1,2,3].map(q=>h('td',stars(q)))),h('tr',[1,2,3].map(q=>h('td',euro(sellPrice(r.id,q,G.team.eco.dish)))))):null))); w.body.querySelector('.rlist').scrollTop=y; }
