/* Die Gesichter der vier Freunde. Sie kommen aus den Fotos im Hauptordner und werden nur
   zugeschnitten und verkleinert, nie veraendert. Jedes Foto wird einmal geladen; danach
   arbeitet alles mit dem kleinen Ausschnitt.
   portrait(wer,{art,cls}) -> Rahmen mit Bild · head(wer) -> freigestellter Kopf (Canvas) */
import {h} from './dom.js';
export const WHO={
  dominik:{nm:'Dominik',face:[-106,-60,1224],bust:[-106,-60,1224],head:[96,0,820,1150]},
  manni:{nm:'Manni',face:[398,168,420],bust:[330,170,620],head:[488,198,238,326]},
  jannes:{nm:'Jannes',face:[238,66,200],bust:[215,70,250],head:[284,86,112,171]},
  benni:{nm:'Benni',face:[380,160,430],bust:[300,0,640],head:[474,204,236,334]},
};
const heads={}, wait={}, urls={}; let G;
const load=w=>wait[w]??=new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>{ try{ cut(w,i); ok(); }catch(e){ no(e); } }; i.onerror=()=>no(new Error('Foto fehlt: '+w)); i.src=new URL(`../../${w}.png`,import.meta.url).href; });
function cut(w,i){ const W=WHO[w], c=(ww,hh)=>{ const c=document.createElement('canvas'); c.width=ww; c.height=hh; const x=c.getContext('2d'); x.imageSmoothingQuality='high'; return [c,x]; };
  for(const art of ['face','bust']){ const [X,Y,S]=W[art], n=art==='face'?200:380, [k,x]=c(n,n), f=n/S; x.drawImage(i,-X*f,-Y*f,i.naturalWidth*f,i.naturalHeight*f); urls[w+art]=k.toDataURL(); }
  const [X,Y,A,B]=W.head, f=256/B, [k,x]=c(Math.round(A*f),256); const cw=k.width;
  // Nur der Kopf: Hals und Schultern bleiben ausserhalb der Schnittkante.
  if(w!=='dominik'){ x.beginPath(); [[0,0],[1,0],[1,.66],[.9,.84],[.68,1],[.32,1],[.1,.84],[0,.66]].forEach(([a,b],j)=>x[j?'lineTo':'moveTo'](a*cw,b*256)); x.clip(); }
  x.drawImage(i,-X*f,-Y*f,i.naturalWidth*f,i.naturalHeight*f); heads[w]=k; }
export const head=w=>heads[w]||null;
// Ohne Fotos (etwa bei einem Ladefehler) laeuft das Spiel weiter, dann fehlen nur die Bilder.
export function init(g){ G=g; Promise.allSettled(Object.keys(WHO).map(load)).then(r=>{ r.forEach(x=>x.reason&&console.warn(x.reason.message)); G.emit('faces',{}); }); }
export function portrait(w,{art='face',cls=''}={}){ const i=h('img',{alt:WHO[w].nm,draggable:false}), e=h('span.por',{class:w+' '+cls},h('span',i)), set=()=>{ if(urls[w+art]) i.src=urls[w+art]; else e.classList.add('ohne'); }; if(urls[w+art]) set(); else load(w).then(set,set); return e; }
// Jemand spricht: Bild, Name und ein kurzer Satz
export const speech=(w,text,art='bust')=>h('div.rede',portrait(w,{art}),h('p',h('b',WHO[w].nm),h('span',text)));
// Der Dominik am Strauch: das Gesicht als Frucht, mit Stiel und Blatt darueber
export function fruitUrl(){ if(urls.frucht||!heads.dominik) return urls.frucht; const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'); x.imageSmoothingQuality='high'; const k=heads.dominik, hh=108, w=k.width/k.height*hh;
  x.fillStyle='#2a1820'; x.fillRect(60,0,10,24); x.fillRect(66,2,40,20); x.fillStyle='#7a4a24'; x.fillRect(62,2,6,22); x.fillStyle='#6fb33c'; x.fillRect(70,6,32,12); x.fillStyle='#a6e36a'; x.fillRect(74,6,20,4); x.drawImage(k,64-w/2,20,w,hh); return urls.frucht=c.toDataURL(); }
