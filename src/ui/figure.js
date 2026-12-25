/* Die vier Spielfiguren fuer Startbild und Rucksack: Pixelkoerper in den Kleidern von den Fotos,
   darauf der echte Kopf. Die Nummer ist auch die der 3D-Figur
   (src/entities/people-looks.js): 0..3 eigene Kleider, 4..7 Kochkleidung. */
import {head} from './portraits.js';
const BE='#cbb89a', SK='#e8b795';
export const SKINS=[
  {who:'dominik',nm:'Dominik',shirt:'#f08a2c',sleeve:'#f08a2c',pants:'#3f5a86',shoe:'#4a3226',leg:'#3f5a86',print(p){ p('#fff3d9',8,17,6,7); p('#dd4530',8,19,6,1); }},
  {who:'manni',nm:'Manni',shirt:'#25262c',sleeve:'#25262c',pants:BE,shoe:'#e9e9ec',leg:SK},
  {who:'jannes',nm:'Jannes',shirt:'#f4f2ec',sleeve:'#33343c',pants:'#4f74a8',shoe:'#a9702f',leg:'#4f74a8',print(p){ p('#55555c',7,17,8,1); p('#b9b9bd',8,19,6,1); p('#8a5228',5,24,12,1); }},
  {who:'benni',nm:'Benni',shirt:'#178a4a',sleeve:SK,pants:BE,shoe:'#7a2a26',leg:SK,print(p){ p('#fff',5,14,1,10); p('#fff',16,14,1,10); p('#fff',7,18,3,4); p('#fff',12,18,3,4); p('#178a4a',7,19,1,2); p('#178a4a',12,19,1,2); }},
];
['#dd4530','#3f7fd0','#3fa85a','#f0b52a'].forEach((c,i)=>{ const s=SKINS[i]; SKINS.push({...s,shirt:'#f7f5ee',sleeve:'#f7f5ee',koch:c,print(p){ p('#8a8a8a',8,15,1,1); p('#8a8a8a',13,15,1,1); p(c,6,18,10,8); p(c,5,14,12,1); }}); });
const cache=new Map();
export function figureUrl(i=0,armor=null){ const s=SKINS[i]||SKINS[0], k=s.nm+(s.koch||'')+'|'+armor+'|'+!!head(s.who); if(cache.has(k)) return cache.get(k);
  const S=8, c=document.createElement('canvas'); c.width=22*S; c.height=36*S; const x=c.getContext('2d'), p=(col,a,b,w,hh)=>{ x.fillStyle=col; x.fillRect(a*S,(b+2)*S,w*S,hh*S); };
  p('#2a1820',0,13,22,12); p('#2a1820',4,12,14,22); p(s.shirt,5,14,12,10); p(s.sleeve,1,14,3,5); p(s.sleeve,18,14,3,5); p(SK,1,19,3,5); p(SK,18,19,3,5); p('rgba(0,0,0,.14)',5,22,12,2); s.print?.(p);
  p(s.pants,5,25,5,4); p(s.pants,12,25,5,4); p(s.leg,5,29,5,3); p(s.leg,12,29,5,3); p('#2a1820',10,26,2,8); p(s.shoe,5,32,5,1); p(s.shoe,12,32,5,1);
  const a={apron:['#fff3d9','#e0452f'],mail_i:['#b9c4cc','#87939c'],mail_d:['#7fd6d0','#3f9d9a']}[armor]; if(a){ p(a[0],6,14,10,11); p(a[1],6,17,10,1); p(a[1],10,14,2,11); }
  const f=head(s.who); if(f){ const hh=17*S, w=f.width/f.height*hh; x.imageSmoothingQuality='high'; const y=s.koch?3*S:0; x.drawImage(f,c.width/2-w/2,y,w,hh); if(s.koch){ x.fillStyle='#2a1820'; x.fillRect(5.5*S,0,11*S,5.2*S); x.fillStyle='#ffffff'; x.fillRect(6*S,.5*S,10*S,3.2*S); x.fillStyle=s.koch; x.fillRect(6*S,3.7*S,10*S,1*S); } } else { p('#2a1820',5,1,12,12); p(SK,6,2,10,10); }
  const u=c.toDataURL(); cache.set(k,u); return u; }
export const figure=(i,armor)=>{ const e=new Image(); e.src=figureUrl(i,armor); e.alt=(SKINS[i]||SKINS[0]).nm; e.className='figur'; e.draggable=false; return e; };
