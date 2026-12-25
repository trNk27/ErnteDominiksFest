/* Aus einem Chunk werden drei Netze: solid (volle Wuerfel), cut (freigestellt: Laub, Pflanzen,
   Moebel) und water. Reine Rechnung ohne three.js, laeuft im Worker.
   Je Ecke zwei 32-Bit-Zahlen:
   A  x:9 y:11 z:9 (Sechzehntel) · Normale:3 (0 +x 1 -x 2 +y 3 -y 4 +z 5 -z 6 Kreuz 7 Buschkreuz)
   B  Schicht:8 Spielarten:2 (Zweierlogarithmus) Himmel:5 Licht:5 Ecke(AO):2 uv:2 Wiegen:2 Toenung:2 Gluehen:2 drehbar:1
      Wasser: Tiefe:8 · 2 frei · Himmel · Licht · Ufer:2 */
import {BLOCKS,B} from '../../shared/data/blocks.js';
import {H,HALF} from '../../shared/world.js';
import {TILE,FACE} from './tiles.js';
const N=BLOCKS.length, W=48, WW=W*W, RY=H+1;
const FULL=new Uint8Array(N), OCC=new Uint8Array(N), PASSL=new Uint8Array(N), COST=new Uint8Array(N), LIGHT=new Uint8Array(N), LEAF=new Uint8Array(N), KIND=new Uint8Array(N), MERGE=new Uint8Array(N);
// Gestalten: 0 nichts 1 Wuerfel 2 Laub 3 Kreuz 4 Wasser 5 Kasten/Sonderform 6 Glas
const SHAPE={torch:5,lantern:5,pot:5,chest:5,bed:5,cactus:5,bunting:5,fairy:5,banner:5,lilypad:5,fence:5,table:5,stool:5,firebowl:5,barrel:5,c_wheat:5,c_wheat0:5,c_wheat1:5,fruit:5,c_dominik:5};
BLOCKS.forEach((b,n)=>{ LIGHT[n]=b.light||0; if(!n){ PASSL[0]=COST[0]=1; return; }
  LEAF[n]=/leaf$|needle|blossom/.test(b.id)?1:0; KIND[n]=b.id==='water'?4:SHAPE[b.id]||(LEAF[n]?2:b.cross?3:b.id==='glass'||b.id==='ice'||b.id==='crystal'?6:1);
  if(b.id==='ice'||b.id==='crystal') KIND[n]=1;
  FULL[n]=KIND[n]===1?1:0; OCC[n]=FULL[n]||LEAF[n]?1:0; PASSL[n]=FULL[n]?0:1; COST[n]=LEAF[n]?2:b.id==='water'?2:1; });
const TINT=new Uint8Array(N), GLOW=new Uint8Array(N); for(const id of ['tallgrass']) TINT[B[id]]=1; TINT[B.grass]=1; TINT[B.leaf]=3; TINT[B.fern]=3; TINT[B.needle]=3; TINT[B.swampleaf]=3; TINT[B.birchleaf]=3;
for(const [id,g] of [['lava',3],['magma',1],['domore',1],['lantern',2],['torch',2],['firebowl',2],['fairy',2],['dance',2],['glowshroom',2],['crystal',1],['waystone',1],['shrine',1],['altar',1],['alchemy',1],['oven',1],['goldblock',0]]) GLOW[B[id]]=g;
const TUFT={[B.leaf]:'leaftuft',[B.needle]:'needletuft',[B.blossom]:'blossomtuft',[B.birchleaf]:'birchtuft',[B.goldleaf]:'goldtuft',[B.swampleaf]:'swamptuft'};
const lay=n=>{ const t=TILE[n]; return t.i|(t.v>=4?2:t.v>=2?1:0)<<8; }, ROTB=n=>TILE[n].rot?1<<31:0;
const FT=FACE.map(f=>f.map(n=>(lay(n)|ROTB(n))>>>0));
const reg=new Uint8Array(WW*(RY+1)), sky=new Uint8Array(WW*(RY+1)), blk=new Uint8Array(WW*(RY+1)), topOf=new Int16Array(WW), Q=new Int32Array(1<<18), QM=(1<<18)-1;
const DX=[1,-1,0,0,0,0],DY=[0,0,1,-1,0,0],DZ=[0,0,0,0,1,-1];
// Je Seite: vier Ecken (im Gegenuhrzeigersinn von aussen) und die zwei Richtungen dazu
const CORN=[[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]];
class Out{ constructor(){ this.a=new Uint32Array(1<<15); this.n=0; } room(k){ if(this.n+k>this.a.length){ const b=new Uint32Array(this.a.length*2); b.set(this.a); this.a=b; } } take(){ return this.a.slice(0,this.n); } }
const outs=[new Out(),new Out(),new Out()];
const h3=(x,y,z)=>{ let h=Math.imul(x,374761393)+Math.imul(y,1103515245)+Math.imul(z,668265263)|0; h=Math.imul(h^h>>>13,1274126177); return (h^h>>>16)>>>0; };
function spread(L,head,tail){ while(head!==tail){ const i=Q[head]; head=head+1&QM; const v=L[i]; if(v<2) continue; const x=i%W, z=(i/W|0)%W, y=i/WW|0;
  for(let d=0;d<6;d++){ if(d===0&&x===W-1||d===1&&x===0||d===4&&z===W-1||d===5&&z===0||d===2&&y>=RY||d===3&&y===0) continue; const j=i+DX[d]+DY[d]*WW+DZ[d]*W, b=reg[j]; if(!PASSL[b]) continue; const w=v-COST[b]; if(w>L[j]&&w>0){ L[j]=w; Q[tail]=j; tail=tail+1&QM; } } } }
export function meshChunk(world,cx,cz,fancy=1){
  // --- Ausschnitt 3x3 Chunks
  let ymax=26;
  for(let c=0;c<9;c++){ const ax=c%3,az=c/3|0,x=cx+ax-1,z=cz+az-1, out=x<-HALF/16||x>=HALF/16||z<-HALF/16||z>=HALF/16, s=out?null:world.chunk(x,z);
    if(s){ let y=H-1; for(;y>ymax;y--){ let any=0; for(let i=y*256,e=i+256;i<e;i+=4) if(s[i]|s[i+1]|s[i+2]|s[i+3]){ any=1; break; } if(any) break; } ymax=y>ymax?y:ymax; } }
  ymax=Math.min(H-1,ymax+1);
  for(let c=0;c<9;c++){ const ax=c%3,az=c/3|0,x=cx+ax-1,z=cz+az-1, out=x<-HALF/16||x>=HALF/16||z<-HALF/16||z>=HALF/16, s=out?null:world.chunk(x,z);
    for(let y=0;y<=ymax;y++) for(let q=0;q<16;q++){ let d=y*WW+(az*16+q)*W+ax*16; if(!s){ reg.fill(y<=24?B.water:0,d,d+16); continue; } let i=y*256+q*16; for(let p=0;p<16;p++) reg[d++]=s[i++]; } }
  const top=ymax+1; reg.fill(0,top*WW,(top+1)*WW);
  // --- Himmelslicht: senkrecht, dann seitlich ausgebreitet
  sky.fill(15,top*WW,(top+1)*WW); blk.fill(0,0,(top+1)*WW); let tail=0;
  for(let c=0;c<WW;c++){ let L=15, t=0; for(let y=ymax,i=ymax*WW+c;y>=0;y--,i-=WW){ const b=reg[i]; if(b){ if(!PASSL[b]) L=0; else if(COST[b]===2) L=L>2?L-2:0; if(LIGHT[b]){ blk[i]=LIGHT[b]; Q[tail++]=i; } } if(L<15&&!t) t=y; sky[i]=L; } topOf[c]=t; }
  spread(blk,0,tail); tail=0;
  for(let z=0;z<W;z++) for(let x=0;x<W;x++){ const c=z*W+x; let m=0; if(x) m=topOf[c-1]; if(x<W-1&&topOf[c+1]>m) m=topOf[c+1]; if(z&&topOf[c-W]>m) m=topOf[c-W]; if(z<W-1&&topOf[c+W]>m) m=topOf[c+W];
    for(let y=m,i=m*WW+c;y>0;y--,i-=WW){ const v=sky[i]; if(v<2){ if(!PASSL[reg[i]]) break; continue; } if(x&&sky[i-1]<v-1&&PASSL[reg[i-1]]||x<W-1&&sky[i+1]<v-1&&PASSL[reg[i+1]]||z&&sky[i-W]<v-1&&PASSL[reg[i-W]]||z<W-1&&sky[i+W]<v-1&&PASSL[reg[i+W]]){ Q[tail++]=i; if(tail>QM-8){ spread(sky,0,tail); tail=0; } } } }
  spread(sky,0,tail);
  // --- Flaechen
  for(const o of outs) o.n=0; const [S,C,WA]=outs, X0=cx*16,Z0=cz*16, T=world.terrain;
  const V=new Uint32Array(4);                                  // B-Anteile Licht/AO der vier Ecken
  const lit=(i,d)=>{ const q=i+DX[d]+DY[d]*WW+DZ[d]*W, k=CORN[d]; let same=1;    // i Zelle, Licht aus der Nachbarzelle q
    for(let v=0;v<4;v++){ const c=k[v]; let e1,e2; if(d<2){ e1=c[1]?WW:-WW; e2=c[2]?W:-W; } else if(d<4){ e1=c[0]?1:-1; e2=c[2]?W:-W; } else{ e1=c[0]?1:-1; e2=c[1]?WW:-WW; }
      const a=reg[q+e1]||0,b=reg[q+e2]||0,e=reg[q+e1+e2]||0, o1=OCC[a],o2=OCC[b],o3=OCC[e], ao=o1&&o2?0:3-o1-o2-o3; let s=sky[q],l=blk[q],n=1; if(!FULL[a]){ s+=sky[q+e1]; l+=blk[q+e1]; n++; } if(!FULL[b]){ s+=sky[q+e2]; l+=blk[q+e2]; n++; } if(!(FULL[a]&&FULL[b])&&!FULL[e]){ s+=sky[q+e1+e2]; l+=blk[q+e1+e2]; n++; }
      V[v]=((s*31/(15*n)+.5|0)<<10|(l*31/(15*n)+.5|0)<<15|ao<<20)>>>0; if(v&&V[v]!==V[0]) same=0; } return same; };
  const quad=(o,p,d,b,vl,uv)=>{ o.room(8); const a=o.a; let k=o.n;     // p: 12 Koordinaten in Sechzehnteln
    let r=0; if(vl){ const f=v=>(vl[v]>>>20&3)*8+(vl[v]>>>15&31)+(vl[v]>>>10&31)*.5; if(f(0)+f(2)<f(1)+f(3)) r=1; }
    for(let j=0;j<4;j++){ const v=(j+r)&3; a[k++]=(p[v*3]|p[v*3+1]<<9|p[v*3+2]<<20|d<<29)>>>0; a[k++]=(b|(vl?vl[v]:0)|(uv?uv[v]<<22:0))>>>0; } o.n=k; };
  const P=new Int32Array(12);
  for(let d=0;d<6;d++){ const D=DX[d]+DY[d]*WW+DZ[d]*W, k=CORN[d], alongX=d>=2, fi=d===2?0:d===3?2:1;
    for(let y=1;y<=ymax;y++) for(let u=0;u<16;u++){ let run=0,rb=0,rv=0,rs=0,ro=null;
      const flush=()=>{ if(!run) return; for(let v=0;v<4;v++){ const c=k[v]; const lx=alongX?rs+(c[0]?run:0):u+c[0], lz=alongX?u+c[2]:rs+(c[2]?run:0); P[v*3]=lx*16; P[v*3+1]=(y+c[1])*16; P[v*3+2]=lz*16; } V.fill(rv); quad(ro,P,d,rb,V); run=0; };
      for(let w=0;w<16;w++){ const lx=alongX?w:u, lz=alongX?u:w, i=y*WW+(lz+16)*W+lx+16, b=reg[i], kd=KIND[b];
        if(kd!==1&&kd!==2&&kd!==6){ flush(); continue; } const nb=reg[i+D];
        if(FULL[nb]||kd===6&&nb===b||kd===2&&LEAF[nb]&&(!(fancy>1)||nb===b)){ flush(); continue; }
        let f=FT[b][fi]; if(b===B.needle&&d===2&&T&&T.at(X0+lx,Z0+lz).b===1) f=lay('needlesnow');
        const o=kd===1?S:C; let bb=f|(GLOW[b]<<28); if(TINT[b]===1) bb|=d===2?1<<26:d===3?0:2<<26; else if(TINT[b]&&f!==lay('needlesnow')) bb|=TINT[b]<<26; if(kd===2) bb|=1<<24; if(b===B.lava) bb|=0; bb>>>=0;
        if(lit(i,d)){ if(run&&rb===bb&&rv===V[0]&&ro===o){ run++; continue; } flush(); run=1; rb=bb; rv=V[0]; rs=w; ro=o; }
        else{ flush(); for(let v=0;v<4;v++){ const c=k[v]; P[v*3]=(lx+c[0])*16; P[v*3+1]=(y+c[1])*16; P[v*3+2]=(lz+c[2])*16; } quad(o,P,d,bb,V); } }
      flush(); } }
  // --- Alles, was kein Wuerfel ist
  const light=i=>((sky[i]*31/15+.5|0)<<10|(blk[i]*31/15+.5|0)<<15|3<<20)>>>0, UV=[0,1,3,2], L4=new Uint32Array(4);
  const cross=(x,y,z,i,tile,{s=16,h=16,sway=2,tint=0,glow=0,n=6,o=C,jit=1,dy=0}={})=>{ const r=h3(X0+x,y,Z0+z), jx=jit?(r&7)-3:0, jz=jit?(r>>3&7)-3:0, m=(16-s)/2, a=Math.max(0,x*16+m+jx),b=Math.min(256,x*16+16-m+jx),c=Math.max(0,z*16+m+jz),e=Math.min(256,z*16+16-m+jz), y0=Math.max(0,y*16+dy), y1=y*16+h+dy; L4.fill(light(i)); const bb=(lay(tile)|sway<<24|tint<<26|glow<<28)>>>0;
    quad(o,[a,y0,c,b,y0,e,b,y1,e,a,y1,c],n,bb,L4,UV); quad(o,[a,y0,e,b,y0,c,b,y1,c,a,y1,e],n,bb,L4,UV); };
  const box=(x,y,z,i,x0,y0,z0,x1,y1,z1,ft,{glow=0,skip=0,lift=0}={})=>{ L4.fill(light(i)); const lo=[x0,y0,z0],hi=[x1,y1,z1]; for(let d=0;d<6;d++){ if(skip>>d&1) continue; const f=d===2?ft[0]:d===3?ft[2]:ft[1], k=CORN[d], p=[]; for(const c of k) p.push(x*16+(c[0]?hi[0]:lo[0]),y*16+(c[1]?hi[1]:lo[1]),z*16+(c[2]?hi[2]:lo[2])); const nb=reg[i+DX[d]+DY[d]*WW+DZ[d]*W]; const edge=d===0?x1===16:d===1?x0===0:d===2?y1===16:d===3?y0===0:d===4?z1===16:z0===0; if(edge&&FULL[nb]) continue; quad(C,p,d,(f&0x3ff|glow<<28)>>>0,L4); } };
  const flat=(x,y,z,i,axis,tile,o={})=>{ const bb=(lay(tile)|(o.glow||0)<<28|(o.sway||0)<<24)>>>0, m=o.at??8; L4.fill(light(i)); const X=x*16,Y=y*16,Z=z*16; if(axis) quad(C,[X,Y,Z+m,X+16,Y,Z+m,X+16,Y+16,Z+m,X,Y+16,Z+m],6,bb,L4,UV); else quad(C,[X+m,Y,Z,X+m,Y,Z+16,X+m,Y+16,Z+16,X+m,Y+16,Z],6,bb,L4,UV); };
  for(let y=1;y<=ymax;y++) for(let z=0;z<16;z++) for(let x=0;x<16;x++){ const i=y*WW+(z+16)*W+x+16, b=reg[i]; if(!b) continue; const kd=KIND[b];
    if(kd===1){ if(fancy&&b===B.grass&&!reg[i+WW]){ const r=h3(X0+x,y,Z0+z); if((r&15)<(fancy>1?6:3)) cross(x,y+1,z,i+WW,'grasstuft',{tint:1,sway:2,s:18}); } continue; }
    if(kd===2){ if(fancy&&TUFT[b]){ let open=0; for(let d=0;d<6;d++) if(!OCC[reg[i+DX[d]+DY[d]*WW+DZ[d]*W]]) open++; if(open>=(fancy>1?1:2)){ let bi=i; for(const d of [2,0,1,4,5,3]){ const j=i+DX[d]+DY[d]*WW+DZ[d]*W; if(!OCC[reg[j]]&&sky[j]+blk[j]>sky[bi]+blk[bi]) bi=j; } const o={s:26,h:26,dy:-5,n:7,sway:1,tint:TINT[b],jit:1}; const xx=x*16+8,r=h3(X0+x,y,Z0+z); clampCross(x,y,z,bi,TUFT[b],o,r); } } continue; }
    if(kd===3){ const id=BLOCKS[b].id, crop=id.startsWith('c_'); cross(x,y,z,i,id,{tint:TINT[b],glow:GLOW[b],sway:id==='fruit'||id==='spikes'||id==='flag'||id==='scare'?0:2,jit:!(crop||id==='fruit'||id==='spikes'||id==='flag'||id==='scare'),s:id==='tallgrass'||id==='fern'?18:16}); continue; }
    if(kd===4){ water(x,y,z,i); continue; }
    if(kd===5){ special(x,y,z,i,b,BLOCKS[b].id); } }
  function clampCross(x,y,z,i,tile,o,r){ const cxp=x*16+8+(r&3)-1,czp=z*16+8+(r>>2&3)-1,q=11+(r>>4&3); const a=Math.max(0,cxp-q),b=Math.min(256,cxp+q),c=Math.max(0,czp-q),e=Math.min(256,czp+q),y0=y*16-5,y1=y*16+21; L4.fill((light(i)&~(3<<20)|2<<20)>>>0); const bb=(lay(tile)|1<<24|o.tint<<26)>>>0;
    quad(C,[a,y0,c,b,y0,e,b,y1,e,a,y1,c],7,bb,L4,UV); quad(C,[a,y0,e,b,y0,c,b,y1,c,a,y1,e],7,bb,L4,UV); }
  function water(x,y,z,i){ const up=reg[i+WW]; let dep=0; for(let j=i;dep<12&&reg[j]===B.water;j-=WW) dep++; const Y=y*16, open=up!==B.water, h=open?14:16;
    const sh=(ex,ez)=>{ let f=0; for(const [p,q] of [[0,0],[ex,0],[0,ez],[ex,ez]]){ const n=reg[i+p+q*W]; if(n!==B.water&&(FULL[n]||!n)) f=3; } return f; };
    if(open&&!(FULL[up]&&up!==B.ice)){ const p=[x*16,Y+h,z*16+16,x*16+16,Y+h,z*16+16,x*16+16,Y+h,z*16,x*16,Y+h,z*16], l=light(i+WW)&~(3<<20); L4[0]=l|sh(-1,1)<<20; L4[1]=l|sh(1,1)<<20; L4[2]=l|sh(1,-1)<<20; L4[3]=l|sh(-1,-1)<<20; quad(WA,p,2,dep,L4); }
    for(const d of [0,1,4,5]){ const n=reg[i+DX[d]+DZ[d]*W]; if(n===B.water||FULL[n]) continue; const p=[]; for(const c of CORN[d]) p.push((x+c[0])*16,c[1]?Y+h:Y,(z+c[2])*16); L4.fill(light(i)&~(3<<20)); quad(WA,p,d,dep,L4); } }
  // Dominik: Wuerfel aus Schale, sein Gesicht auf allen vier Seiten, zwei Blaetter
  function dom(x,y,z,i,a,h,c,s){ const pl=lay('peel'); L4.fill(light(i)); box(x,y,z,i,a,h,c,a+s,h+s,c+s,[pl,pl,pl],{skip:0b110011}); const g=lay('needle'); box(x,y,z,i,a+(s>>2),h+s,c+(s>>2)+1,a+s-(s>>2)+1,h+s+1,c+s-(s>>2),[g,g,g]); L4.fill(light(i)); const lo=[a,h,c]; for(const d of [0,1,4,5]){ const p=[]; for(const k of CORN[d]) p.push(x*16+lo[0]+k[0]*s,y*16+lo[1]+k[1]*s,z*16+lo[2]+k[2]*s); quad(C,p,d,lay('dface'),L4,UV); } }
  function special(x,y,z,i,b,id){ const f=FT[b], at=(d)=>reg[i+DX[d]+DY[d]*WW+DZ[d]*W], G=GLOW[b];
    if(id==='fruit'){ dom(x,y,z,i,2,1,2,12); box(x,y,z,i,7,14,7,9,16,9,[lay('log'),lay('log'),lay('log')]); }
    else if(id==='c_dominik'){ cross(x,y,z,i,'c_dominik1',{sway:2,jit:0,tint:3}); dom(x,y,z,i,1,5,2,6); dom(x,y,z,i,9,3,8,6); dom(x,y,z,i,3,1,10,5); }
    else if(id==='torch'){ const t=(lay('torch')|G<<28)>>>0; box(x,y,z,i,7,0,7,9,10,9,[t,t,t],{}); cross(x,y,z,i,'torch',{glow:2,sway:0,jit:0,s:16}); }
    else if(id==='lantern'){ const hang=at(3)===0||KIND[at(3)]===3||BLOCKS[at(3)].pass, wood=[FT[B.obsidian][1],FT[B.obsidian][1],FT[B.obsidian][1]], o=hang&&at(2)?3:0; box(x,y,z,i,4,o,4,12,o+10,12,f,{glow:2}); box(x,y,z,i,3,o+10,3,13,o+11,13,[lay('iron'),lay('iron'),lay('iron')]); if(hang&&at(2)) box(x,y,z,i,7,o+11,7,9,16,9,[lay('iron'),lay('iron'),lay('iron')]); else box(x,y,z,i,6,o+11,6,10,o+13,10,[lay('iron'),lay('iron'),lay('iron')]); }
    else if(id==='pot'){ const I=[lay('iron'),lay('potside'),lay('iron')]; box(x,y,z,i,2,3,2,14,13,14,[lay('pottop'),lay('potside'),lay('iron')]); for(const [a,c] of [[1,1],[13,1],[1,13],[13,13]]) box(x,y,z,i,a,0,c,a+2,5,c+2,I); box(x,y,z,i,1,12,1,15,14,3,I); box(x,y,z,i,1,12,13,15,14,15,I); box(x,y,z,i,1,12,3,3,14,13,I); box(x,y,z,i,13,12,3,15,14,13,I); const m=lay('magma')|1<<28; box(x,y,z,i,4,0,4,12,2,12,[m&0x3ff,m&0x3ff,m&0x3ff],{glow:2}); }
    else if(id==='chest'){ box(x,y,z,i,1,0,1,15,14,15,f); }
    else if(id==='bed'){ box(x,y,z,i,0,2,0,16,9,16,f); const p=[lay('plank'),lay('plank'),lay('plank')]; for(const [a,c] of [[0,0],[13,0],[0,13],[13,13]]) box(x,y,z,i,a,0,c,a+3,2,c+3,p); }
    else if(id==='cactus'){ box(x,y,z,i,1,0,1,15,16,15,f,{skip:(at(2)===b?4:0)|(at(3)===b?8:0)}); }
    else if(id==='barrel'){ box(x,y,z,i,2,0,2,14,16,14,f); box(x,y,z,i,1,3,1,15,13,15,f); }
    else if(id==='fence'){ box(x,y,z,i,6,0,6,10,16,10,f,{}); const con=n=>n===B.fence||FULL[n]&&!LEAF[n]; for(const [d,a] of [[0,[10,6,7,16,9,9]],[1,[0,6,7,6,9,9]],[4,[7,6,10,9,9,16]],[5,[7,6,0,9,9,6]]]) if(con(at(d))&&at(2)!==B.lantern&&at(2)!==B.fence&&at(3)!==B.fence){ box(x,y,z,i,...a,f); a[1]=12; a[4]=15; box(x,y,z,i,...a,f); } }
    else if(id==='table'){ box(x,y,z,i,0,13,0,16,16,16,f); for(const [a,c] of [[1,1],[12,1],[1,12],[12,12]]) box(x,y,z,i,a,0,c,a+3,13,c+3,f); }
    else if(id==='stool'){ box(x,y,z,i,3,8,3,13,10,13,f); for(const [a,c] of [[3,3],[11,3],[3,11],[11,11]]) box(x,y,z,i,a,0,c,a+2,8,c+2,f); }
    else if(id==='firebowl'){ const I=[lay('iron'),lay('iron'),lay('iron')]; box(x,y,z,i,5,0,5,11,3,11,I); box(x,y,z,i,2,3,2,14,7,14,[lay('magma'),lay('iron'),lay('iron')],{}); cross(x,y,z,i,'fire',{glow:2,sway:0,jit:0,dy:6,s:14}); }
    else if(id==='bunting'||id==='fairy'){ const c=n=>n===b||n===B.fence||n===B.log||n===B.lantern; const ax=c(at(0))||c(at(1)), az=c(at(4))||c(at(5)); if(ax||!az) flat(x,y,z,i,1,id,{glow:G,sway:id==='bunting'?1:0}); if(az) flat(x,y,z,i,0,id,{glow:G,sway:id==='bunting'?1:0}); }
    else if(id==='banner'){ flat(x,y,z,i,1,'banner',{sway:1}); }
    else if(id==='lilypad'){ L4.fill(light(i)); quad(C,[x*16,y*16-1,z*16+16,x*16+16,y*16-1,z*16+16,x*16+16,y*16-1,z*16,x*16,y*16-1,z*16],2,lay('lilypad'),L4); }
    else if(id.startsWith('c_wheat')) for(const m of [3,8,13]){ flat(x,y,z,i,1,id,{at:m,sway:2}); flat(x,y,z,i,0,id,{at:m,sway:2}); } }
  // Lichtquellen dieses Chunks, die frei liegen (fuer Flammen, Funken, Licht auf Figuren)
  const lamps=[]; for(let z=16;z<32;z++) for(let x=16;x<32;x++) for(let y=1,i=WW+z*W+x;y<=ymax;y++,i+=WW){ const b=reg[i]; if(LIGHT[b]&&lamps.length<480&&(b!==B.lava&&b!==B.magma?PASSL[reg[i+WW]]||PASSL[reg[i+1]]||PASSL[reg[i-1]]||PASSL[reg[i+W]]||PASSL[reg[i-W]]||PASSL[reg[i-WW]]:!reg[i+WW]&&!(h3(x,y,z)&15))) lamps.push(X0+x-16,y,Z0+z-16,b); }
  return {lamps,solid:S.take(),cut:C.take(),water:WA.take(),y1:ymax+1};
}
