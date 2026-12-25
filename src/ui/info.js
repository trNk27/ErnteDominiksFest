/* Was ein Gegenstand kann und wo man ihn findet — fuer Hinweise und Rezeptlisten. */
import {ITEMS,BUFFS} from '../../shared/data/items.js';
import {PRICES,SHOP,sellPrice} from '../../shared/data/economy.js';
import {RECIPES,recipeOf} from '../../shared/data/recipes.js';
import {h,fill,setTip,stars,euro,gl,nm} from './dom.js';
const WHERE={
 log:'Bäume fällen',stone:'Steine und Felsen abbauen',dirt:'Gras und Erde abbauen',sand:'am Wasser und in der Wüste',snow:'am Frostkamm',gravel:'im Boden, oft am Wasser',
 string:'Schilf am Wasser, Spinnen-Bennis',coal:'schwarze Punkte im Stein, mit Spitzhacke',ironraw:'helle Punkte tiefer im Stein, mit Spitzhacke',goldraw:'tief im Stein, mit Eisenspitzhacke',domin:'leuchtet tief im Fels der Regionen, mit Eisenspitzhacke',salt:'weiße Punkte im Stein, oder bei Manni',
 gel:'von Glibber-Bennis im Sumpf',ember:'von Glut-Bennis in den Glutlanden',frost:'von Frost-Bennis am Frostkamm',fang:'von Spinnen-Bennis',
 dominik:'orange Früchte an Sträuchern im Tal',mushroom:'im Gras und unter Bäumen',tomato:'selbst anbauen, Samen bei Manni',wheat:'selbst anbauen, Saat bei Manni',corn:'selbst anbauen, Körner bei Manni',pepper:'selbst anbauen, Samen bei Manni ab Stufe 3',
 berry:'Sträucher am Frostkamm',chili:'Sträucher in der Dominikwüste',lotus:'im Glibbersumpf',egg:'von Hühnern oder bei Manni ab Stufe 3',meat:'von Hühnern',fish:'mit der Angel am Wasser',goldfish:'selten beim Angeln',
 s_berry:'Eisbeersträucher',s_chili:'Chilisträucher',s_lotus:'Lotus im Sumpf',s_shroom:'Pilze pflücken oder bei Manni',redwood:'in der Pagode',paper:'in der Pagode',
};
const ST={hand:'Rucksack',bench:'Werkbank',oven:'Backofen',pot:'Kochtopf',alchemy:'Trankkessel'};
export const stationName=at=>ST[at]||at;
export function where(id){ if(WHERE[id]) return WHERE[id]; const r=recipeOf(id); if(r) return (r.mini?'kochen: ':'herstellen: ')+ST[r.at]; const s=SHOP.find(s=>s.id===id); return s?'bei Manni'+(s.lvl>1?` ab Stufe ${s.lvl}`:''):''; }
export const lockText=r=>r.from==='jannes'?'Zeigt dir ein Jannes':r.from==='shrine'?'Liegt im Schrein der Pagode':r.lvl>0?`Ab Stufe ${r.lvl}`:'Muss gefunden werden';
const zahl=v=>v.toLocaleString('de-DE');
export function describe(id,q){ const i=ITEMS[id], out=[]; if(!i) return out;
  if(i.dmg) out.push(`${i.dmg} Schaden`+(i.blast?', explodiert':'')+(i.stun?', betäubt':'')+(i.slow?', macht langsam':'')); if(i.tool) out.push({pick:'Baut Stein und Erz ab',axe:'Fällt Bäume schneller',shovel:'Gräbt Erde schneller'}[i.tool]+(i.tier>1?`, Stufe ${i.tier}`:''));
  if(i.armor) out.push(`${Math.round(i.armor*100)} % weniger Schaden. Im Rucksack anziehen.`); if(i.food) out.push(`Sättigt: ${zahl(i.food/2)} ${i.food===2?'Keule':'Keulen'}`); if(i.heal) out.push(`Heilt ${zahl(i.heal/2)} Herzen`);
  if(i.buff) out.push(`${BUFFS[i.buff.k].nm}: ${BUFFS[i.buff.k].txt}, ${i.buff.t} Sekunden`); if(i.seed) out.push('Auf Ackerboden säen'); if(i.hoe) out.push('Macht aus Gras Ackerboden'); if(i.water) out.push('Gegossene Pflanzen wachsen schneller'); if(i.rod) out.push('Zum Angeln am Wasser');
  if(i.sickle) out.push('Erntet mehrere Felder auf einmal'); if(i.vehicle) out.push('Auf den Boden stellen und einsteigen'); if(i.trophy) out.push('Beweis für einen großen Sieg');
  const B={torch:'Licht hält Bennis fern',lantern:'Helles Licht, hält Bennis fern',spikes:'Verletzt, wer darüberläuft',hammer:'Aus dem Sprung trifft er alle ringsum',grapple:'Zieht dich bis zu 30 Blöcke weit heran',magnet:'Zieht Sachen am Boden zu dir',bait:'Werfen: lockt Bennis elf Sekunden lang weg',turret:'Wirft nachts von selbst Bälle auf Bennis',scare:'Schützt Felder in der Nähe',chest:'24 Fächer für alle',bed:'Liegen alle im Bett, ist sofort Morgen',pot:'Hier kochst du Gerichte',oven:'Backen und Erz schmelzen',bench:'Hier stellst du Werkzeug her',alchemy:'Hier braust du Tränke'}[id]; if(B) out.push(B); return out; }
export const usedIn=id=>RECIPES.filter(r=>r.in[id]).map(r=>r.id);
export function initTip(G,root){ const e=h('div#tip',{role:'tooltip'}); root.append(e);
  const move=ev=>{ const w=e.offsetWidth,hh=e.offsetHeight; let x=ev.clientX+16,y=ev.clientY+14; if(x+w>innerWidth-6) x=ev.clientX-w-12; if(y+hh>innerHeight-6) y=innerHeight-hh-6; e.style.transform=`translate(${Math.max(6,x)}px,${Math.max(6,y)}px)`; };
  setTip({move,hide(){ e.classList.remove('on'); },show(ev,id,q,extra){ if(!ITEMS[id]) return; const use=usedIn(id);
    fill(e,h('b',nm(id)),q?stars(q):null,describe(id,q).map(t=>h('p',t)),extra?h('p.hi',extra):null,where(id)&&!ITEMS[id].dish?h('p.lo','Woher: '+where(id)):null,use.length?h('p.lo','Für: '+use.slice(0,5).map(nm).join(', ')+(use.length>5?' …':'')):null,
      PRICES[id]?h('p.val',gl('coin','#ffc93c'),`Manni zahlt ${euro(sellPrice(id,q,G.team.eco.dish))}`):null); e.classList.add('on'); move(ev); }}); }
