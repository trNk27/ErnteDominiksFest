/* Geld, Laden, Ruf. Alles Team-Eigentum, der Server (shared/sim) entscheidet. */
import {RECIPES} from './recipes.js';
import {ITEMS} from './items.js';
// Grundpreis; Guete 1/2/3 zahlt mal QUAL[q]. Bestellungen zahlen darueber.
export const PRICES={dominik:1,mushroom:1,tomato:2,wheat:1,corn:2,pepper:3,berry:4,chili:4,lotus:4,fish:4,goldfish:45,egg:2,meat:3,
 iron:6,gold:14,domin:45,gel:4,ember:6,frost:5,fang:8,
 compote:8,salad:9,bread:10,popcorn:7,tomsoup:16,panfry:20,omelett:24,grillfish:28,roast:32,pancake:26,cake:45,
 pizza:50,soup:62,burger:64,sundae:82,chilicon:84,sushi:90,feast:480};
export const QUAL=[0,1,1.3,1.7];
export const ORDER_MUL=1.4;                    // Gaeste zahlen mehr als Manni
export const CATS={saat:'Saatgut',zutat:'Zutaten',zeug:'Ausrüstung',bau:'Bauen',fahrzeug:'Fahrzeuge'};
export const SHOP=[ // {id,price,n,lvl,cat}
 {id:'s_dominik',price:5,n:4,lvl:1,cat:'saat'},{id:'s_tomato',price:10,n:4,lvl:1,cat:'saat'},{id:'s_wheat',price:8,n:4,lvl:2,cat:'saat'},
 {id:'s_corn',price:12,n:4,lvl:2,cat:'saat'},{id:'s_shroom',price:12,n:4,lvl:2,cat:'saat'},{id:'s_pepper',price:20,n:3,lvl:3,cat:'saat'},
 {id:'salt',price:6,n:4,lvl:2,cat:'zutat'},{id:'egg',price:14,n:2,lvl:3,cat:'zutat'},{id:'coal',price:16,n:4,lvl:2,cat:'zutat'},
 {id:'apron',price:120,n:1,lvl:2,cat:'zeug'},{id:'ball',price:15,n:3,lvl:2,cat:'zeug'},{id:'arrow',price:18,n:12,lvl:4,cat:'zeug'},{id:'p_heal',price:90,n:1,lvl:4,cat:'zeug'},
 {id:'torch',price:12,n:6,lvl:1,cat:'bau'},{id:'awning',price:20,n:8,lvl:2,cat:'bau'},{id:'path',price:16,n:8,lvl:2,cat:'bau'},{id:'lantern',price:45,n:2,lvl:3,cat:'bau'},
 {id:'board',price:250,n:1,lvl:3,cat:'fahrzeug'},{id:'boat',price:500,n:1,lvl:4,cat:'fahrzeug'},{id:'glider',price:1200,n:1,lvl:5,cat:'fahrzeug'},{id:'truck',price:3000,n:1,lvl:7,cat:'fahrzeug'},
].filter(s=>ITEMS[s.id]);
// Ausbau des Standes: gilt fuer alle, bleibt fuer immer. steps: [Preis, noetige Stufe]
export const UPGRADES={
 topf  :{ic:'pot',    nm:'Großer Topf',   txt:l=>`Bis zu ${PORTIONS[l]} Portionen auf einmal kochen`, steps:[[90,2],[700,4],[3500,7]]},
 bank  :{ic:'bed',    nm:'Sitzbänke',     txt:l=>`Gäste warten ${l*15} % länger`,                      steps:[[70,2],[500,4],[2500,6]]},
 schild:{ic:'awning', nm:'Werbeschild',   txt:l=>`${l*15} % mehr Gäste am Tag`,                        steps:[[150,3],[1100,5],[4500,7]]},
 glas  :{ic:'glass',  nm:'Trinkgeldglas', txt:l=>`${l*25} % mehr Trinkgeld`,                           steps:[[100,2],[600,4],[3000,6]]},
 musik :{ic:'crown',  nm:'Festkapelle',   txt:l=>`Das Fest beginnt mit ${60+l*10} % Stimmung`,           steps:[[6000,8],[11000,9],[18000,10]]},
};
export const PORTIONS=[2,3,4,6];
// Ruf (xp) aus Bestellungen, Verkauf, Aufgaben, Bossen. Stufe schaltet frei.
export const LEVELS=[null,
 {xp:0,nm:'Klappstuhl'},{xp:50,nm:'Imbiss'},{xp:180,nm:'Geheimtipp'},{xp:500,nm:'Stammlokal'},{xp:1200,nm:'Gasthaus'},
 {xp:2600,nm:'Feinschmecker'},{xp:4800,nm:'Dorfgespräch'},{xp:8200,nm:'Sterneküche'},{xp:13000,nm:'Legende'},{xp:19500,nm:'Das Fest'}];
export const MAXLVL=10;
export const levelOf=xp=>{ let l=1; while(l<MAXLVL&&xp>=LEVELS[l+1].xp) l++; return l; };
// Kleine Teams bekommen je Gast mehr Ruf, grosse weniger: der Bogen dauert etwa gleich lang.
export const TEAMXP=[1.3,1.3,1,.85,.75];
export const dishXp=id=>Math.round(3+2*Math.sqrt(PRICES[id]||1));
// Was Jannes fuer ein Rezept will. Fest, damit man gezielt sammeln kann.
export const TRADES={ pancake:{dominik:6,mushroom:4}, cake:{egg:4,wheat:6,dominik:8}, burger:{meat:4,bread:2,tomato:6}, soup:{pepper:6,mushroom:10,tomsoup:2} };
// Gericht des Tages: zahlt doppelt. Reine Funktion von Tag und Auswahl.
export const dishOfDay=(day,pool)=>{ let h=(day*2654435761)>>>0; h=(h^h>>>15)*2246822507>>>0; h^=h>>>13; return pool.length?pool[(h>>>0)%pool.length]:null; };
export const sellPrice=(id,q,dish)=>Math.round((PRICES[id]||0)*(ITEMS[id]?.dish?QUAL[q||1]:1)*(id===dish?2:1));
// Darf das Team dieses Rezept? eco = {level, known:Set|Array}
export const can=(r,eco)=>r.lvl>0?eco.level>=r.lvl:(eco.known.has?eco.known.has(r.id):eco.known.includes(r.id));
export const unlocksAt=l=>({rec:RECIPES.filter(r=>r.lvl===l),shop:SHOP.filter(s=>s.lvl===l),ups:Object.entries(UPGRADES).filter(([,u])=>u.steps.some(s=>s[1]===l)).map(([id])=>id)});
