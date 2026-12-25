/* Einstellungen: G.settings, gespeichert als df_settings, Aenderung -> Ereignis 'settings'. */
import {h,fill,btn} from './dom.js';
import {read,write} from '../core/save.js';
const DEF={ton:.8,musik:.5,maus:1,fov:74,grafik:'hoch',inverty:false,bob:true,ruhig:false,tipps:true,chat:true};
export function init(G){ const s=read('df_settings',{}); G.settings={...DEF}; if(G.TOUCH) G.settings.grafik='mittel'; for(const k in DEF) if(typeof s[k]===typeof DEF[k]) G.settings[k]=s[k]; }
export function set(G,k,v){ G.settings[k]=v; write('df_settings',G.settings); G.emit('settings',G.settings); }
const KEYS=[['W A S D','Laufen'],['Leertaste','Springen'],['Umschalt','Rennen'],['C','Schleichen, abtauchen'],['Linke Maustaste','Pflücken, abbauen, schlagen'],['Rechte Maustaste','Benutzen, kochen, servieren, setzen'],['1 – 9, Mausrad','Gegenstand in die Hand nehmen'],['E','Rucksack und Herstellen'],['R','Rezeptbuch'],['M','Karte'],['J','Aufgaben'],['Q','Wegwerfen (mit Umschalt: alles)'],['Z, mittlere Maustaste','Stelle für alle markieren'],['G','Gesten'],['Eingabe','Chat'],['F','Aussteigen'],['V','Ansicht wechseln'],['Esc','Pause']];
const TKEYS=[['Linke Hälfte ziehen','Laufen, weit ziehen: rennen'],['Rechte Hälfte ziehen','Umsehen'],['Faust gedrückt halten','Pflücken, abbauen, schlagen'],['Großer Knopf','Benutzen: steht darauf, was passiert'],['Gegenstand in der Leiste','Antippen nimmt ihn in die Hand'],['Rucksack','Tragen, anziehen, herstellen']];
export const keyHelp=G=>h('dl.keys',(G.TOUCH?TKEYS:KEYS).map(([k,t])=>[h('dt',k.split(', ').map(x=>h('kbd',x))),h('dd',t)]));
export function form(G){
  const range=(k,lbl,min,max,step,fmt)=>{ const o=h('output',fmt(G.settings[k])); return h('label.row',h('span',lbl),h('input',{type:'range',min,max,step,value:G.settings[k],oninput:e=>{ const v=+e.target.value; o.textContent=fmt(v); set(G,k,v); }}),o); };
  const tick=(k,lbl)=>h('label.row.tick',h('span',lbl),h('input',{type:'checkbox',checked:G.settings[k],onchange:e=>set(G,k,e.target.checked)}));
  const pick=(k,lbl,opts)=>{ const box=h('span.seg'); const draw=()=>fill(box,opts.map(([v,t])=>btn(t,()=>{ set(G,k,v); draw(); },G.settings[k]===v?'on':'',{'aria-pressed':G.settings[k]===v}))); draw(); return h('div.row',h('span',lbl),box); };
  const pc=v=>Math.round(v*100)+' %';
  return h('div.form',range('ton','Geräusche',0,1,.05,pc),range('musik','Musik',0,1,.05,pc),range('maus',G.TOUCH?'Umsehen':'Maustempo',.2,3,.05,v=>v.toFixed(2).replace('.',',')),range('fov','Blickfeld',60,100,1,v=>v+'°'),
    pick('grafik','Grafik',[['niedrig','Niedrig'],['mittel','Mittel'],['hoch','Hoch']]),tick('inverty','Oben und unten vertauschen'),tick('bob','Wippen beim Laufen'),tick('ruhig','Weniger Bewegung in Bild und Menüs'),tick('tipps','Tipps anzeigen'),tick('chat','Chat anzeigen'));
}
