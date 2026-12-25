/* Kochtopf, Backofen, Trankkessel: Rezeptliste, dann ein kurzes Minispiel (minigames.js). */
import {h,fill,icon,gl,nm,stars,btn,euro,slotEl,tip} from './dom.js';
import {ITEMS} from '../../shared/data/items.js';
import {RECIPES} from '../../shared/data/recipes.js';
import {PORTIONS,PRICES,sellPrice} from '../../shared/data/economy.js';
import {lockText,where,stationName} from './info.js';
import {recipeList} from './craft.js'; import {MINI} from './minigames.js';
let G; const last={};
export const kitchens={pot:'Kochen',oven:'Backen',alchemy:'Brauen'};
export function init(g){ G=g; for(const at in kitchens) G.blockUse[at]={hint:kitchens[at],open:c=>G.ui.open('cook',{at,c})};
  G.ui.define('cook',{titel:'Kochen',cls:'wide cook',build}); }
const reicht=r=>Math.min(...Object.entries(r.in).map(([i,n])=>Math.floor(G.inv.count(i)/n))), maxN=r=>Math.min(PORTIONS[G.team.eco.ups.topf||0],reicht(r));
function build(w){ const {at,c}=w.data, k=c.x+','+c.y+','+c.z, box=h('div'); let sel=null,n=1,mode='list',game=null; w.body.append(box); w.title(kitchens[at]);
  const busy=()=>{ const s=G.team.stations.get(k); return s&&s.pid!==G.pid?s:null; };
  const wanted=()=>{ const m={}; for(const g of G.team.orders.l) if(g.st!=='out') for(const [d,x] of g.want) if(!x) m[d]=(m[d]||0)+1; return m; };
  const list=()=>RECIPES.filter(r=>r.at===at&&r.mini&&(r.from!=='shrine'||G.team.can(r.id)));
  const draw=()=>{ if(mode!=='list') return; const b=busy(); if(b) return help(b); const W=wanted(), all=list(), rank=r=>(G.team.can(r.id)?0:100)+(maxN(r)?0:10)-(W[r.id]?5:0); all.sort((a,b)=>rank(a)-rank(b)||a.lvl-b.lvl);
    if(!sel||!all.includes(sel)) sel=all.find(r=>r.id===(w.data.pick||last[at]))||null; if(!w.touched) sel=(sel&&maxN(sel)&&!all.some(r=>W[r.id]&&maxN(r)&&!W[sel.id])?sel:null)||all[0]; const m=sel?maxN(sel):0, can=sel&&G.team.can(sel.id); n=Math.max(1,Math.min(n,Math.max(1,m)));
    fill(box,h('div.split',h('div.rlist',{role:'listbox'},all.map(r=>{ const ok=G.team.can(r.id), x=maxN(r); return h('button.rcard',{type:'button',role:'option','aria-selected':r===sel,class:(r===sel?'on ':'')+(ok?x?'geht':'':'zu'),onclick:()=>{ sel=r; n=1; w.touched=true; last[at]=r.id; draw(); w.el.querySelector('.detail')?.scrollIntoView({block:'nearest'}); }},icon(r.id,'big'),h('span',h('b',nm(r.id)),h('small',ok?x?`Zutaten für ${reicht(r)}`:'Zutaten fehlen':lockText(r))),W[r.id]&&ok?h('em',W[r.id]===1?'1 Gast wartet':W[r.id]+' Gäste warten'):null,ok?null:gl('lock','#8a6f63')); })),
      sel?h('div.detail',h('div.dkopf',icon(sel.id,'huge'),h('div',h('h3',nm(sel.id)),h('p',ITEMS[sel.id].dish?`Verkauft für ${euro(sellPrice(sel.id,1,G.team.eco.dish))} bis ${euro(sellPrice(sel.id,3,G.team.eco.dish))}, Gäste zahlen mehr`:'Zum Trinken'))),
        h('ul.need',Object.entries(sel.in).map(([i,q])=>{ const have=G.inv.count(i), ok=have>=q*n; return h('li',{class:ok?'ok':'no'},icon(i),h('span',h('b',nm(i)),ok?null:h('small',where(i))),h('span.zahl',`${have} / ${q*n}`)); })),
        can?[PORTIONS[G.team.eco.ups.topf||0]>1?h('div.menge',h('span','Portionen'),btn('−',()=>{ n--; draw(); },'sq',{disabled:n<2,'aria-label':'weniger'}),h('b',n),btn('+',()=>{ n++; draw(); },'sq',{disabled:n>=m,'aria-label':'mehr'}),btn('Max',()=>{ n=m; draw(); },'plain',{disabled:n>=m})):null,
          h('div.foot',btn([h('span',kitchens[at]),h('small','bis zu drei Sterne')],()=>go(false),'big',{disabled:!m,'data-focus':''}),btn([h('span','Schnell'),stars(1,1)],()=>go(true),'plain',{disabled:!m,title:'Ohne Minispiel, immer ein Stern'}))]:h('p.sperre',gl('lock','#8a6f63'),lockText(sel))):null)); };
  const smeltView=()=>fill(box,recipeList(G,w,{at:'oven',station:c}));
  const show=()=>{ if(mode!=='list') return; if(at==='oven'){ w.tab([['cook','Backen'],['smelt','Schmelzen']],t=>t==='smelt'?smeltView():draw()); } else draw(); };
  const go=async quick=>{ if(mode!=='list'||!sel||!maxN(sel)) return; const r=sel, m=n; mode='wait'; const a=await G.ask({t:'cook',...c,id:r.id,n:m,quick},Object.entries(r.in).map(([i,q])=>[i,q*m])); if(!w.el.isConnected){ if(a.ok&&!quick) G.net.send({t:'cookStop',...c}); return; } if(!a.ok){ mode='list'; G.ui.toast(a.why,'warn'); return show(); }
    G.sfx?.('koch',{x:c.x,y:c.y,z:c.z}); if(quick){ mode='list'; G.ui.close(); G.ui.toast(`${nm(r.id)} ist gleich fertig`); return; } play(r,m); };
  const play=(r,m)=>{ mode='mini'; w.title(nm(r.id)); fill(w.tabs); const stage=h('div.stage'), helpEl=h('p.hilft'); fill(box,stage,helpEl);
    game=MINI[r.mini](G,stage,r,async score=>{ game=null; mode='wait'; const e=await G.ask({t:'cookEnd',...c,score}); if(!e.ok){ mode='list'; G.ui.toast(e.why,'warn'); return w.el.isConnected&&show(); } G.emit('cooked',{id:r.id,q:e.q,n:e.give[0][1]}); G.sfx?.(e.q===3?'perfekt':'fertig',{vol:.8}); if(w.el.isConnected) result(r,m,e); });
    w.helpEl=helpEl; };
  const result=(r,m,e)=>{ mode='done'; const can=maxN(r), waits=wanted()[r.id]; fill(box,h('div.fertig',{class:'q'+e.q},h('div.strahl'),icon(r.id,'riesig'),h('div.sterne',[1,2,3].map(i=>h('span',{style:{animationDelay:i*.13+'s'}},gl('star',i<=e.q?'#ffc93c':'#cdb594')))),h('h3',e.q===3?'Perfekt!':e.q===2?'Gut gelungen':'Essbar'),h('p',`${e.give[0][1]}× ${nm(r.id)}`+(e.help?' · mit Hilfe':'')),
      h('div.foot',btn('Fertig',()=>G.ui.close(),'big',{'data-focus':''}),can?btn('Noch einmal',()=>{ mode='list'; sel=r; n=Math.min(m,can); go(false); },'plain'):btn('Anderes Gericht',()=>{ mode='list'; show(); },'plain')),waits?h('p.note','Ein Gast wartet schon darauf.'):null)); box.querySelector('button').focus(); };
  const help=b=>{ w.title(b.nm+' kocht'); fill(box,h('div.fertig',icon(b.id,'riesig'),h('h3',`${nm(b.id)}`),h('p',b.mode==='quick'?'Gleich fertig.':'Hilf mit: Jeder Handgriff macht das Gericht besser.'),b.mode==='quick'?null:h('div.hilfbar',h('i',{style:{width:b.help/.3*100+'%'}})),h('div.foot',b.mode==='quick'?null:btn('Mithelfen',()=>{ G.net.send({t:'cookHelp',...c}); G.sfx?.('ruehr',{vol:.5}); },'big',{'data-focus':'',disabled:b.help>=.299})))); };
  show(); w.on('inv eco',show); w.on('stations',()=>{ const s=G.team.stations.get(k); if(mode==='mini'&&w.helpEl) w.helpEl.textContent=s?.help?`Jemand hilft dir: +${Math.round(s.help*100)} %`:''; if(mode==='list'){ if(!busy()) w.title(kitchens[at]); show(); } });
  w.tick(dt=>game?.update(dt)); w.key(e=>{ if(game&&!e.repeat) return game.key(e); if(e.code==='KeyE'){ G.ui.close(); return true; } if(mode==='list'&&e.code==='Enter'&&document.activeElement?.tagName!=='BUTTON'){ go(false); return true; } });
  w.done(()=>{ game?.end?.(); if(mode==='mini') G.net.send({t:'cookStop',...c}); });
}
