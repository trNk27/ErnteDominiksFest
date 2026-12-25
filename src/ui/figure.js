/* Kleine Pixelfigur fuer Startbild und Rucksack, in den Farben der Spielfigur. */
export const SKINS=[{nm:'Apfelgrün',shirt:'#5c9e31',hair:'#5a3a22',skin:'#f0c39a',pants:'#3a4a6b'},{nm:'Tomatenrot',shirt:'#d8432b',hair:'#2a1c18',skin:'#d89b6c',pants:'#4a3b32'},{nm:'Himmelblau',shirt:'#3a8fd0',hair:'#d9a441',skin:'#f5d0ac',pants:'#2f3440'},{nm:'Sonnengelb',shirt:'#f2b632',hair:'#7a3b1e',skin:'#8f5a3a',pants:'#5b4a7a'},{nm:'Pflaume',shirt:'#8a4a9c',hair:'#1f1a22',skin:'#e6b48a',pants:'#35503a'},{nm:'Kürbis',shirt:'#e87a22',hair:'#c9c3b8',skin:'#b97a50',pants:'#2f4a5a'}];
const cache=new Map();
export function figureUrl(i=0,armor=null){ const k=i+'|'+armor; if(cache.has(k)) return cache.get(k); const s=SKINS[i%SKINS.length], c=document.createElement('canvas'); c.width=22; c.height=34; const x=c.getContext('2d'), p=(col,a,b,w,h)=>{ x.fillStyle=col; x.fillRect(a,b,w,h); };
  p('#2a1820',4,0,14,14); p('#2a1820',0,13,22,12); p('#2a1820',4,24,14,10); p(s.skin,5,2,12,11); p(s.hair,5,1,12,4); p(s.hair,5,5,2,3); p(s.hair,15,5,2,3); p('#fff',7,7,3,2); p('#fff',12,7,3,2); p('#2a1820',8,7,2,2); p('#2a1820',12,7,2,2); p('#a4543c',9,11,4,1);
  p(s.shirt,5,14,12,10); p(s.shirt,1,14,3,6); p(s.shirt,18,14,3,6); p(s.skin,1,20,3,4); p(s.skin,18,20,3,4); p('rgba(0,0,0,.18)',5,22,12,2); p(s.pants,5,24,5,8); p(s.pants,12,24,5,8); p('#2a1820',10,24,2,8); p('#3a2a24',5,31,5,2); p('#3a2a24',12,31,5,2);
  const a={apron:['#fff3d9','#e0452f'],mail_i:['#b9c4cc','#87939c'],mail_d:['#7fd6d0','#3f9d9a']}[armor]; if(a){ p(a[0],6,14,10,10); p(a[1],6,17,10,1); p(a[1],10,14,2,10); }
  const u=c.toDataURL(); cache.set(k,u); return u; }
export const figure=(i,armor)=>{ const e=new Image(); e.src=figureUrl(i,armor); e.alt=''; e.className='figur'; e.draggable=false; return e; };
