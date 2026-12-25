/* Herstellen per Klick: Liste mit Suche und Gruppen. Fuer Rucksack, Werkbank und Ofen (Schmelzen). */
import {h,fill,icon,gl,nm,btn} from './dom.js';
import {ITEMS} from '../../shared/data/items.js';
import {RECIPES} from '../../shared/data/recipes.js';
import {BLOCKS} from '../../shared/data/blocks.js';
import {lockText,where,stationName,describe} from './info.js';
import {stackMax} from '../core/inventory.js';
const GRP=[['alle','Alles'],['werk','Werkzeug'],['kampf','Kampf'],['bau','Bauen'],['stoff','Material']];
const grp=id=>{ const i=ITEMS[id]; return i.tool||i.hoe||i.water||i.rod||i.sickle||i.grapple||i.magnet?'werk':i.dmg||i.armor||i.ranged||i.bait||id==='arrow'?'kampf':i.block?'bau':'stoff'; };
// Steht in der Naehe eine Werkbank oder ein Ofen?
export function nearby(G,id){ const p=G.player, X=Math.floor(p.x),Y=Math.floor(p.y),Z=Math.floor(p.z); for(let y=Y-2;y<=Y+3;y++) for(let x=X-5;x<=X+5;x++) for(let z=Z-5;z<=Z+5;z++) if(BLOCKS[G.world.get(x,y,z)].id===id) return true; return false; }
export const maxCraft=(G,r)=>Math.min(...Object.entries(r.in).map(([i,n])=>Math.floor(G.inv.count(i)/n)));
export function craft(G,r,times){ times=Math.min(times,maxCraft(G,r)); if(times<1) return 0; for(const [i,n] of Object.entries(r.in)) G.inv.remove(i,n*times); G.inv.giveOrDrop(r.id,r.n*times); G.emit('crafted',{id:r.id,n:r.n*times}); G.sfx?.('bau',{vol:.6}); G.emit('save'); return times; }
export function recipeList(G,w,{at=null}={}){
  const st=w.craft||(w.craft={q:'',g:'alle',sel:null,here:at?[at]:null}); if(!at&&!st.here) st.here=['hand',...['bench','oven'].filter(b=>nearby(G,b))];
  const box=h('div.craft'), list=h('div.rlist',{role:'listbox'}), det=h('div.detail'); let all=RECIPES.filter(r=>!r.mini&&(!at||r.at===at));
  const canHere=r=>st.here.includes(r.at), ok=r=>G.team.can(r.id)&&canHere(r)&&maxCraft(G,r)>0;
  const rank=r=>ok(r)?0:G.team.can(r.id)&&canHere(r)?1:G.team.can(r.id)?2:3;
  const draw=()=>{ const l=all.filter(r=>(st.g==='alle'||grp(r.id)===st.g)&&nm(r.id).toLowerCase().includes(st.q.toLowerCase())).sort((a,b)=>rank(a)-rank(b)||a.lvl-b.lvl); if(!st.sel||!l.includes(st.sel)) st.sel=l[0]||null;
    const y=list.scrollTop; fill(list,l.length?l.map(r=>{ const k=rank(r); return h('button.rcard',{type:'button',role:'option','aria-selected':r===st.sel,class:(r===st.sel?'on ':'')+['geht','','fern','zu'][k],onclick:()=>{ st.sel=r; draw(); },ondblclick:()=>make(1)},icon(r.id,'big'),h('span',h('b',nm(r.id)+(r.n>1?` ×${r.n}`:'')),h('small',k===0?`${maxCraft(G,r)}-mal möglich`:k===1?'Material fehlt':k===2?`${stationName(r.at)} nötig`:lockText(r))),k===3?gl('lock','#8a6f63'):null); }):h('p.leer','Nichts gefunden.')); list.scrollTop=y;
    const r=st.sel; if(!r) return fill(det); const m=maxCraft(G,r), can=G.team.can(r.id), here=canHere(r), one=stackMax(r.id)===1;
    fill(det,h('div.dkopf',icon(r.id,'huge'),h('div',h('h3',nm(r.id)+(r.n>1?` ×${r.n}`:'')),describe(r.id).slice(0,2).map(t=>h('p',t)))),
      h('ul.need',Object.entries(r.in).map(([i,q])=>{ const have=G.inv.count(i), y=have>=q, sub=!y&&RECIPES.find(z=>z.id===i&&!z.mini); return h('li',{class:y?'ok':'no'},icon(i),h('span',h('b',nm(i)),y?null:h('small',where(i))),h('span.zahl',`${have} / ${q}`),sub&&(!at||sub.at===at)?btn('Zeigen',()=>{ st.sel=sub; st.g='alle'; st.q=''; draw(); },'plain mini'):null); })),
      !can?h('p.sperre',gl('lock','#8a6f63'),lockText(r)):!here?h('p.sperre',icon(r.at==='oven'?'oven':'bench'),`Stell dich neben eine${r.at==='oven'?'n Backofen':' Werkbank'}`):h('div.foot',btn('Herstellen',()=>make(1),'big',{disabled:!m,'data-focus':''}),one?null:[btn('5×',()=>make(5),'plain',{disabled:m<2}),btn('Alles',()=>make(m),'plain',{disabled:m<2,title:`${m}-mal`})])); };
  const make=n=>{ if(!st.sel||!ok(st.sel)) return; craft(G,st.sel,n); draw(); };
  if(!at){ const seg=h('div.seg'), ds=()=>fill(seg,GRP.map(([g,t])=>btn(t,()=>{ st.g=g; ds(); draw(); },st.g===g?'on':'',{'aria-pressed':st.g===g}))); ds(); box.append(h('div.leiste',h('input.such',{type:'search',placeholder:'Suchen','aria-label':'Rezepte suchen',value:st.q,oninput:e=>{ st.q=e.target.value; draw(); }}),seg)); }
  box.append(h('div.split',list,det)); draw(); w.redraw=draw; return box;
}
