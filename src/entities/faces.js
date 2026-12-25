/* Die Koepfe der vier Freunde: vorn das echte Gesicht aus dem Foto (nur ausgeschnitten und verkleinert,
   kein Bildpunkt wird umgefaerbt), Haare, Ohren und Kiefer drumherum aus Klötzchen in passenden Farben.
   faceTexture(T,wer) -> eigene Textur eines Gesichts · headMesh(T,wer) -> Kopf als Gruppe (1 Block hoch, Blick nach -z)
   photoHead(B,wer,…) baut den Kopf in eine Figur (voxel.js) · atlas(T) gemeinsame Textur aller Figuren · ready: Promise
   Fehlt ein Foto, springt eine gezeichnete Fassung ein. */
import {Builder,instance,shade} from './voxel.js';
// rect: Kopf ohne Ohren vom Haaransatz bis zum Kinn · line: von Hand nachgezogener Rand, damit kein Hintergrund mitkommt
export const WHO={
  benni:{rect:[480,212,222,317],skin:'#dcae9b',hair:'#33271f',eye:'#5a7a8a',line:[[486,240],[504,226],[540,217],[600,214],[660,217],[688,234],[701,262],[701,330],[697,390],[690,436],[676,474],[657,504],[637,522],[606,527],[578,519],[552,500],[531,476],[517,446],[507,424],[502,385],[498,352],[487,344],[484,300]]},
  manni:{rect:[497,205,222,316],skin:'#cd9984',hair:'#1b1718',eye:'#3a2a20',line:[[504,300],[507,262],[520,238],[548,218],[600,207],[640,207],[676,217],[702,242],[714,282],[716,340],[710,354],[698,362],[695,410],[688,450],[674,484],[650,507],[620,518],[590,517],[562,500],[542,472],[529,436],[523,400],[520,362],[506,352],[502,330]]},
  jannes:{rect:[288,90,106,161],skin:'#d9a898',hair:'#352b28',eye:'#4a5a6a',line:[[291,130],[296,112],[312,98],[340,92],[366,94],[383,104],[390,122],[391,150],[388,178],[385,204],[377,226],[367,241],[354,249],[336,246],[319,237],[309,221],[305,200],[304,170],[301,162],[293,160],[291,146]]},
  dominik:{rect:[100,4,814,1144],skin:'#e2ae98',hair:'#372d28',eye:'#4a3020',line:[[112,300],[128,220],[160,160],[215,100],[275,74],[345,14],[420,6],[690,6],[755,42],[845,76],[888,130],[900,240],[884,330],[872,450],[858,560],[842,640],[838,760],[822,890],[776,980],[700,1064],[612,1136],[450,1140],[384,1078],[304,1004],[252,920],[220,800],[208,680],[200,590],[140,530],[118,410]]}};
const N=128, KEYS=Object.keys(WHO), data=new Uint8Array(N*2*N*2*4), slots={}; let tex=null; const single=new Map(), done=new Set();
const url=w=>new URL(`../../${w}.png`,import.meta.url).href;
// Platz im gemeinsamen Bild: 2 x 2 Felder zu 128, das Gesicht mittig darin
KEYS.forEach((w,i)=>{ const [,,rw,rh]=WHO[w].rect, pw=Math.round((N-4)*rw/rh); slots[w]={x:(i&1)*N+Math.floor((N-pw)/2),y:(i>>1)*N+2,w:pw,h:N-4}; });
export const slot=w=>{ const s=slots[w], S=N*2; return {u0:s.x/S,u1:(s.x+s.w)/S,v0:1-(s.y+s.h)/S,v1:1-s.y/S,a:s.w/s.h}; };
const rgb=c=>{ const n=parseInt(c.slice(1),16); return [n>>16&255,n>>8&255,n&255]; };
function write(w,px){ const s=slots[w], W=WHO[w], hair=rgb(W.hair), skin=rgb(W.skin), S=N*2, i=KEYS.indexOf(w), ox=(i&1)*N, oy=(i>>1)*N;
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const X=x-(s.x-ox), Y=y-(s.y-oy), o=((S-1-(oy+y))*S+ox+x)*4, a=X>=0&&Y>=0&&X<s.w&&Y<s.h?(Y*s.w+X)*4:-1; if(a>=0&&px[a+3]>=128){ data[o]=px[a]; data[o+1]=px[a+1]; data[o+2]=px[a+2]; data[o+3]=255; } else{ const c=y<N*.34?hair:skin; data[o]=c[0]; data[o+1]=c[1]; data[o+2]=c[2]; data[o+3]=0; } }
  if(tex) tex.needsUpdate=true; const t=single.get(w); if(t){ fillSingle(w,t.image.data); t.needsUpdate=true; } }
function fillSingle(w,out){ const s=slots[w],S=N*2; for(let y=0;y<s.h;y++) for(let x=0;x<s.w;x++){ const a=((S-1-(s.y+s.h-1-y))*S+s.x+x)*4, o=(y*s.w+x)*4; out.set(data.subarray(a,a+4),o); } }
// Ersatz, bis das Foto da ist oder falls es fehlt
function drawn(w){ const s=slots[w], W=WHO[w], c=document.createElement('canvas'); c.width=s.w; c.height=s.h; const x=c.getContext('2d'), k=s.w/10, r=(a,b,e,f,col)=>{ x.fillStyle=col; x.fillRect(Math.round(a*k),Math.round(b*k),Math.round(e*k),Math.round(f*k)); };
  r(0,0,10,15,W.skin); r(0,0,10,3,W.hair); r(0,3,1,4,W.hair); r(9,3,1,4,W.hair); r(1.6,5.4,2.6,.8,W.hair); r(5.8,5.4,2.6,.8,W.hair); r(1.8,6.5,2.2,1.2,'#ffffff'); r(6,6.5,2.2,1.2,'#ffffff'); r(2.6,6.5,1,1.2,W.eye); r(6.6,6.5,1,1.2,W.eye); r(4.4,7.6,1.4,2,shade(W.skin,.86)); r(3,11,4.4,.6,'#9a4a44'); r(7,10.6,.8,.6,'#9a4a44'); if(w==='dominik'||w==='jannes') r(3,11,4,.8,'#ffffff');
  x.globalCompositeOperation='destination-in'; trace(x,W,s); x.fill(); return x.getImageData(0,0,s.w,s.h).data; }
function trace(x,W,s){ const [X,Y,A,B]=W.rect; x.beginPath(); W.line.forEach(([a,b],j)=>x[j?'lineTo':'moveTo']((a-X)/A*s.w,(b-Y)/B*s.h)); x.closePath(); }
function cut(w,img){ const W=WHO[w], s=slots[w], [X,Y,A,B]=W.rect; let c=document.createElement('canvas'), x=c.getContext('2d'), cw=A, ch=B; c.width=cw; c.height=ch; x.drawImage(img,-X,-Y); // in Halbschritten verkleinern: scharf ohne Flimmern
  while(cw>s.w*2){ const d=document.createElement('canvas'); d.width=cw=Math.max(s.w,Math.ceil(cw/2)); d.height=ch=Math.max(s.h,Math.ceil(ch/2)); const y=d.getContext('2d'); y.imageSmoothingQuality='high'; y.drawImage(c,0,0,cw,ch); c=d; }
  const o=document.createElement('canvas'); o.width=s.w; o.height=s.h; const z=o.getContext('2d',{willReadFrequently:true}); z.imageSmoothingQuality='high'; z.save(); trace(z,W,s); z.clip(); z.drawImage(c,0,0,s.w,s.h); z.restore(); return z.getImageData(0,0,s.w,s.h).data; }
const load=w=>new Promise(ok=>{ const i=new Image(); i.onload=()=>{ try{ write(w,cut(w,i)); done.add(w); }catch(e){ console.warn('Gesicht',w,e); } ok(); }; i.onerror=()=>{ console.warn('Foto fehlt:',w); ok(); }; i.src=url(w); });
export let ready=null;
function start(){ if(ready) return; for(const w of KEYS) write(w,drawn(w)); ready=Promise.all(KEYS.map(load)); }
const setup=(T,t)=>{ t.colorSpace=T.SRGBColorSpace; t.magFilter=T.NearestFilter; t.minFilter=T.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; return t; };
export function atlas(T){ start(); return tex||=setup(T,new T.DataTexture(data,N*2,N*2,T.RGBAFormat)); }
export function faceTexture(T,w){ start(); let t=single.get(w); if(!t){ const s=slots[w], d=new Uint8Array(s.w*s.h*4); fillSingle(w,d); single.set(w,t=setup(T,new T.DataTexture(d,s.w,s.h,T.RGBAFormat))); } return t; }
/* Kopf aus Klötzchen um das Gesicht: b Knochen, y Unterkante, hh Hoehe (Breite folgt dem Foto).
   hair:false laesst das Haar weg (Kapuze), cap:true nur den Schopf (Muetze). Liefert {w,h,d,top,brow}: brow = Haaransatz, darueber darf ein Hut sitzen. */
const SHAPE={benni:{brow:.79,ear:.42,quiff:1},manni:{brow:.76,ear:.42},jannes:{brow:.72,ear:.42,messy:1},dominik:{brow:.76,ear:.42,quiff:1}};
export function photoHead(B,w,b,x,y,z,hh=13,{hair=true,ears=true,cap=false}={}){
  const W=WHO[w], S=SHAPE[w], k=hh/13, fw=hh*slots[w].w/slots[w].h, d=9.6*k, H=W.hair, sk=W.skin, dk=shade(sk,.9), top=y+hh, by=y+hh*S.brow;
  // Schaedel, Wangen, Kinn: in Stufen schmaler, damit der Umriss dem Gesicht folgt
  B.box(b,x,y+hh*.36,z,fw-.3,hh*.6,d,{c:sk,flat:1,n:.03,t:H,b:H,l:P=>side(P,-1),r:P=>side(P,1),f:P=>{ for(let j=0;j<P.h;j++) for(let i=0;i<P.w;i++) if(j<P.h*.4||((i===0||i===P.w-1)&&j<P.h*.62)) P.r(i,j,1,1,shade(H,.92+((i*7+j*5)%4)*.06)); }});
  function side(P,s){ const q=t=>s>0?P.w-1-t:t; for(let j=0;j<P.h;j++) for(let i=0;i<P.w;i++){ const u=q(i)/P.w, v=j/P.h; if(v<.26||u>.42||(u>.22&&v<.55)||(u>.3&&v<.75)) P.r(i,j,1,1,shade(H,.9+((i*7+j*5)%4)*.07)); } }
  B.box(b,x,y+hh*.14,z+d*.04,fw*.84,hh*.23,d*.88,{c:dk,flat:1,n:.03,b:P=>P.r(0,0,P.w,P.h*.5|0,H)}).box(b,x,y+hh*.02,z-d*.06,fw*.56,hh*.13,d*.72,{c:shade(sk,.84),flat:1,n:.03});
  B.face(b,w,x,y,z-d/2-.06,fw,hh);
  if(ears) B.mirror(s=>B.box(b,x+s*(fw/2+.25),y+hh*S.ear,z-d*.02,1.1*k,2.9*k,2*k,{c:sk,flat:1,n:.02}).box(b,x+s*(fw/2+.45),y+hh*(S.ear+.05),z-d*.1,.9*k,1.6*k,1*k,{c:shade(sk,.82),flat:1}));
  if(hair){ const m={c:H,n:.16,flat:1}; if(!cap) B.box(b,x,top-hh*.05,z+d*.03,fw*.86,1.5*k,d*.9,m); B.box(b,x,y+hh*.52,z+d*.5,fw*.94,hh*.42,1*k,m); B.mirror(s=>B.box(b,x+s*(fw/2-.05),y+hh*.68,z+d*.1,.9*k,hh*.24,d*.74,m));
    if(S.quiff&&!cap) for(let i=0;i<4;i++) B.box(b,x+(-1.5+i)*fw*.2,top+(i%2?.6:.25)*k,z-d*.28+(i%2)*.6*k,fw*.21,1.3*k,d*.36,{...m,c:shade(H,1.12+.1*(i%2)),rot:[.18,0,0]});
    if(S.messy&&!cap) for(let i=0;i<5;i++) B.box(b,x+(-2+i)*fw*.17,top+(i%2?.7:.2)*k,z+((i*5)%3-1.4)*1.6*k,fw*.2,1.5*k,3*k,{...m,c:shade(H,1.1+.12*(i%2)),rot:[.2,0,(i-2)*.08]}); }
  return {w:fw,h:hh,d,top,brow:by}; }
const heads=new Map();
export function headMesh(T,w){ let a=heads.get(w); if(!a){ const B=new Builder(); photoHead(B,w,'root',0,0,0,16); heads.set(w,a=B.build(T)); } const i=instance(T,a); i.root.userData.dispose=i.dispose; return i.root; }
