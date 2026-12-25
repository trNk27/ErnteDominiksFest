/* Ein Chunk aus dem Nichts: Schichten, Wasser, Hoehlen, Erze, Bewuchs, Baeume, Bauwerke.
   Alles ueber die Grenze hinweg kommt aus reinen Funktionen (Terrain, treeAt) oder dem Plan,
   darum ist das Ergebnis unabhaengig von der Reihenfolge. */
import {B,BLOCKS} from '../data/blocks.js';
import {hash,rng,smooth} from './noise.js';
import {SEA,F_ROAD,F_KEEP,F_WET,F_LAVA,F_BRIDGE,F_NOCAVE,F_MESA,F_VOLC,LAVA_Y} from './terrain.js';
import {treeAt,grow,CELL,MARGIN} from './trees.js';
import * as L from './layout.js';
const SOFT=BLOCKS.map(b=>b.id==='air'||!!b.cross||b.id==='lilypad'), LEAFY=BLOCKS.map(b=>/leaf|needle|blossom/.test(b.id)), WOOD=BLOCKS.map(b=>/log$|stem$/.test(b.id));
const STRATA=['terracotta','terracotta','terrapale','redsand','terracotta','sandstone','terracotta','terracotta','terrapale','terracotta','redsand'].map(i=>B[i]);
const PATCH=[B.c_wheat,B.c_tomato,B.c_corn,B.c_pepper,B.c_dominik];
const na=new Float32Array(5*5*26), nb=new Float32Array(5*5*26), nc=new Float32Array(5*5*26);
export function generate(T,plan,cx,cz){
  const a=new Uint8Array(24576), C=T.columns(cx,cz), {h,s,f}=C, X=cx*16, Z=cz*16, N=T.N, S=T.seed;
  let top=SEA; for(let i=0;i<256;i++) if(h[i]>top) top=h[i];
  const slope=new Uint8Array(256);
  for(let i=0;i<256;i++){ const lx=i&15,lz=i>>4,y=h[i]; const e=lx<15?h[i+1]:T.h(X+16,Z+lz), w=lx?h[i-1]:T.h(X-1,Z+lz), n=lz?h[i-16]:T.h(X+lx,Z-1), q=lz<15?h[i+16]:T.h(X+lx,Z+16); slope[i]=Math.max(y-e,y-w,y-n,y-q,0); }
  // --- Schichten
  for(let i=0;i<256;i++){
    const x=X+(i&15), z=Z+(i>>4), y=h[i], b=s[i], fl=f[i], sl=slope[i], r=hash(x,z,S+11);
    let t=B.grass, u=B.dirt, du=3, deep=B.stone;
    if(b===0){ if(y<=SEA){ t=N.n2(x/9,z/9)>.25?B.gravel:B.sand; u=B.sand; } else if(y===SEA+1&&fl&F_WET){ t=r<.75?B.sand:B.grass; u=B.sand; } else if(sl>=3||y>58){ t=sl>=3&&r<.18?B.mosscobble:B.stone; u=B.stone; } else if(sl===2&&N.n2(x/6,z/6)>.45){ t=B.stone; } }
    else if(b===1){ t=B.snow; u=B.dirt; if(y<=SEA){ t=u=B.gravel; } else if(sl>=3){ t=u=B.stone; du=2; } else if(y>44){ u=B.stone; } if(y>50&&sl>=2&&N.n2(x/12,z/12)>.3){ t=B.ice; u=B.ice; } }
    else if(b===2){ t=B.sand; u=B.sand; du=3; deep=y>30?B.sandstone:B.stone; if(fl&F_MESA){ t=B.redsand; u=0; du=0; } else if(fl&F_WET&&y<=SEA+2&&Math.hypot(x-L.OASIS.x,z-L.OASIS.z)<18) t=y>SEA?B.grass:B.sand; else if(sl>=3) t=u=B.sandstone; }
    else if(b===3){ const m=N.n2(x/8+3,z/8); t=y<=SEA?B.mud:m>.05?B.grass:m>-.25?B.mud:B.grass; u=y<=SEA+1?B.mud:B.dirt; if(sl>=3) t=B.mosscobble; }
    else{ t=B.ash; u=B.basalt; deep=B.basalt; const cr=Math.abs(N.n2(x/17+5,z/17)); if(sl>=2||N.n2(x/10,z/10)>.35) t=B.basalt; if(cr<.035&&!(fl&F_WET)) t=B.magma;
      if(fl&F_VOLC){ const vd=Math.hypot(x-L.VOLCANO.x,z-L.VOLCANO.z); t=y>62?(r<.3?B.magma:B.obsidian):r<.12?B.ash:B.basalt; } if(y<=SEA){ t=u=B.ash; } }
    if(fl&F_ROAD){ t=r<.55?B.gravel:r<.8?B.path:b===2?B.sandstone:b===3?B.mosscobble:b===4?B.basalt:B.cobble; if(b===0||b===1) u=B.dirt; }
    let k=i; a[k]=B.bedrock; k+=256;
    const uy=y-du; for(let j=1;j<=y;j++,k+=256) a[k]=j===y?t:j>=uy&&u?u:fl&F_MESA&&j>30?STRATA[(j+Math.floor(N.n2(x/50,z/50)*2+2))%11]:j===1&&r<.5?B.bedrock:j<14?B.stone:deep;
    if(fl&F_LAVA){ for(let j=y+1;j<=LAVA_Y;j++) a[j*256+i]=B.lava; a[y*256+i]=B.magma; }
    else{ for(let j=y+1;j<=SEA;j++) a[j*256+i]=B.water; if(y<SEA&&C.b[i]===1&&b===1&&(T.base(x,z).e<.5||N.n2(x/9,z/9)>.12)&&N.n2(x/13,z/13+50)>-.35) a[SEA*256+i]=B.ice; }
  }
  // --- Vulkan: Kratersee und Lavastroeme
  const vx=X+8-L.VOLCANO.x, vz=Z+8-L.VOLCANO.z;
  if(Math.hypot(vx,vz)<L.VOLCANO.r+30) for(let i=0;i<256;i++){ if(!(f[i]&F_VOLC)) continue; const x=X+(i&15)-L.VOLCANO.x, z=Z+(i>>4)-L.VOLCANO.z, d=Math.hypot(x,z), y=h[i]; if(d<9.5){ for(let j=y+1;j<=72;j++) a[j*256+i]=B.lava; continue; }
    const an=Math.atan2(z,x)+N.n2(d/9,3.3)*.32, w=Math.min(...[.55,2.5,-1.7].map(q=>Math.abs(Math.atan2(Math.sin(an-q),Math.cos(an-q)))*d)); if(w<1.6+d*.02&&d<50) a[y*256+i]=B.lava; else if(w<3.2+d*.02&&d<52) a[y*256+i]=B.magma; }
  // --- Hoehlen: zwei Rauschfelder schneiden sich zu Gaengen, grob gerechnet und geglaettet
  const ny=Math.min(25,(top>>2)+2);
  for(let j=0;j<ny;j++) for(let q=0;q<5;q++) for(let p=0;p<5;p++){ const i=(j*5+q)*5+p, x=X+p*4,y=j*4,z=Z+q*4; na[i]=N.n3(x/21,y/13,z/21); nb[i]=N.n3(x/21+61,y/13+7,z/21-33); nc[i]=N.n3(x/34-90,y/15,z/34+12); }
  for(let i=0;i<256;i++){
    const lx=i&15,lz=i>>4,x=X+lx,z=Z+lz; if(f[i]&(F_NOCAVE|F_VOLC|F_LAVA)) continue; const y1=N.n2(x/30+4,z/30)>.12&&!(f[i]&F_WET)&&s[i]!==3?h[i]:h[i]-5;
    const p=lx>>2,q=lz>>2,u=(lx&3)/4,v=(lz&3)/4, c00=(1-u)*(1-v),c10=u*(1-v),c01=(1-u)*v,c11=u*v, o=q*5+p;
    for(let y=3;y<=y1;y++){ const j=y>>2,w=(y&3)/4,i0=j*25+o,i1=i0+25, g=F=>(F[i0]*c00+F[i0+1]*c10+F[i0+5]*c01+F[i0+6]*c11)*(1-w)+(F[i1]*c00+F[i1+1]*c10+F[i1+5]*c01+F[i1+6]*c11)*w;
      const A=g(na); if(A>.17||A<-.17){ if(y>20||g(nc)<.42) continue; } else{ const D=g(nb), t=y<24?.027:.017; if(A*A+D*D>t&&(y>20||g(nc)<.42)) continue; }
      const k=y*256+i; if(a[k]===B.water||a[k+256]===B.water) continue; a[k]=y<=5?B.lava:0; }
  }
  // --- Erze: Adern bleiben im Chunk
  const R=rng(Math.imul(cx+99,0x1f1f1f1f)^Math.imul(cz+99,0x5f356495)^S), biome=C.b[136], ROCK=n=>n===B.stone||n===B.basalt||n===B.sandstone;
  const vein=(id,n,lo,hi,len)=>{ for(;n>0;n--){ if(n<1&&R()>n) break; let x=2+R()*12|0,z=2+R()*12|0,y=lo+R()*(hi-lo)|0; for(let k=0;k<len;k++){ const i=y*256+z*16+x; if(y>1&&y<H1&&ROCK(a[i])) a[i]=id; const d=R()*6|0; if(d<2) x=Math.max(0,Math.min(15,x+(d?1:-1))); else if(d<4) z=Math.max(0,Math.min(15,z+(d&1?1:-1))); else y+=d&1?1:-1; } } }, H1=94;
  vein(B.coalore,9,8,Math.max(30,top),9); vein(B.saltore,5,12,Math.max(28,Math.min(top,44)),7); vein(B.ironore,biome===1?7:5,5,biome===1?Math.max(34,top-4):30,6); vein(B.goldore,biome===2?4:2.4,3,biome===2?26:15,5);
  if(biome===4){ vein(B.domore,5,6,Math.max(30,Math.min(top+1,46)),4); } else vein(B.domore,.5,3,8,3);
  // --- Bewuchs
  for(let i=0;i<256;i++){
    const x=X+(i&15), z=Z+(i>>4), y=h[i], b=s[i], fl=f[i], k=y*256+i, g=a[k]; if(y>92||fl&(F_ROAD|F_LAVA)) continue; const above=a[k+256], r=hash(x,z,S+21), q=hash(x,z,S+22);
    if(above===B.water){ if(y===SEA-1&&b===3&&r<.1) a[k+512]=q<.62?B.lilypad:B.c_lotus; else if(y>=SEA-2&&b===0&&r<.03) a[SEA*256+i+256]=B.lilypad; continue; }
    if(above) continue; let p=0;
    if(b===0){
      if(g===B.sand&&y===SEA+1&&fl&F_WET){ if(r<.24&&N.n2(x/7,z/7)>0) p=B.reed; }
      else if(g===B.grass){ const m=N.n2(x/18+9,z/18), w=N.n2(x/11-40,z/11+8), fo=N.n2(x/46+77,z/46), keep=fl&F_KEEP;
        if(!keep&&fo>.12&&r<.014) p=B.shroom; else if(fo>.15&&r<.1) p=B.fern; else if(w>.34&&r<.34) p=[B.redflower,B.blueflower,B.tulip,B.flower][Math.floor((N.n2(x/60,z/60+20)+1)*3.9)&3]; else if(r<.012) p=q<.5?B.flower:B.blueflower; else if(r<.16+Math.max(0,m)*.5) p=B.tallgrass; if(keep&&p===B.tallgrass&&r>.1) p=0; }
    }else if(b===1){ if(g===B.snow&&y<62){ if(r<.0085) p=B.c_berry; else if(r<.016) p=B.deadbush; } }
    else if(b===2){ if(g===B.sand||g===B.redsand){ if(r<.0075) p=B.c_chili; else if(r<.02) p=B.deadbush; else if(r<.03) p=B.drygrass; } else if(g===B.grass) p=r<.3?B.tallgrass:r<.36?B.redflower:0; }
    else if(b===3){ if(g===B.mud&&r<.02) p=B.c_lotus; else if(r<.05&&y<=SEA+2) p=B.reed; else if(g===B.grass) p=r<.3?B.drygrass:r<.37?B.fern:r<.385?B.glowshroom:r<.4?B.shroom:0; else if(g===B.mud&&r<.035) p=B.glowshroom; }
    else if(g===B.ash&&r<.015) p=B.deadbush;
    if(p) a[k+256]=p;
  }
  // Wilde Feldfruechte in Flecken
  for(let gz=Math.floor((Z-26)/22);gz*22<=Z+20;gz++) for(let gx=Math.floor((X-26)/22);gx*22<=X+20;gx++) patch(T,a,gx,gz,X,Z,h,s,f);
  // Leuchtpilze und Kristalle in Hoehlen
  for(let n=0;n<26;n++){ const i=R()*256|0; let y=4+R()*26|0; if(y>=h[i]-3) continue; for(let k=0;k<4&&y>3&&!a[(y-1)*256+i];k++) y--; const k=y*256+i; if(!a[k]&&ROCK(a[k-256])&&y>6) a[k]=biome===1&&n&1?B.crystal:B.glowshroom; }
  // --- Findlinge mit Erz
  for(let gz=Math.floor((Z-4)/19);gz*19<Z+20;gz++) for(let gx=Math.floor((X-4)/19);gx*19<X+20;gx++){ const o=hash(gx,gz,S+31); if(o>.42&&!(gx===1&&gz===-1)) continue; const bx=gx*19+(hash(gx,gz,S+32)*14|0)+2,bz=gz*19+(hash(gx,gz,S+33)*14|0)+2, c=T.at(bx,bz); if(c.f&~F_NOCAVE||c.b===2&&c.f&F_MESA||Math.hypot(bx,bz)<32||c.h<=SEA) continue; if(bz<0&&Math.abs(bx)<11&&bz>-70) continue;
    const r=1.4+hash(gx,gz,S+34)*1.7, sk=c.b===1?B.stone:c.b===2?B.sandstone:c.b===4?B.basalt:B.stone, ore=hash(gx,gz,S+35)<.55?B.coalore:hash(gx,gz,S+36)<.6?B.saltore:c.b===4?B.domore:B.ironore;
    for(let y=-2;y<=3;y++) for(let q=-3;q<=3;q++) for(let p=-3;p<=3;p++){ const x=bx+p-X,z=bz+q-Z; if(x<0||x>15||z<0||z>15) continue; const d=p*p+q*q+(y-.3)*(y-.3)*1.5, k=(c.h+y)*256+z*16+x, e=hash(bx+p*7+y,bz+q*5-y,S+37); if(d>r*r+e*.8||a[k]===B.water) continue; a[k]=e<.17?ore:e>.7&&c.b===0?B.mosscobble:sk; } }
  // --- Baeume (feste Reihenfolge, damit Nachbarn dasselbe sehen)
  const put=(x,y,z,id)=>{ x-=X; z-=Z; if(x<0||x>15||z<0||z>15||y<1||y>94) return; const k=y*256+z*16+x, o=a[k]; if(SOFT[o]||WOOD[id]&&(LEAFY[o]||o===B.fruit||o===B.water)||(id===B.basalt||id===B.obsidian)&&o===B.ash) a[k]=id; };
  for(let gz=Math.floor((Z-MARGIN)/CELL);gz*CELL<Z+16+MARGIN;gz++) for(let gx=Math.floor((X-MARGIN)/CELL);gx*CELL<X+16+MARGIN;gx++){ const t=treeAt(T,gx,gz); if(t) grow(t,put); }
  // --- Bruecken
  for(let i=0;i<256;i++) if(f[i]&F_BRIDGE){ const x=X+(i&15),z=Z+(i>>4),y=C.ry[i]; for(let j=1;j<5;j++) if(y+j>SEA) a[(y+j)*256+i]=0; a[y*256+i]=B.plank; const e=[[1,0],[-1,0],[0,1],[0,-1]].some(([p,q])=>{ const c=T.at(x+p,z+q); return !(c.f&(F_BRIDGE|F_ROAD))&&c.h<y; }); if(e){ a[(y+1)*256+i]=B.fence; if((x*3+z*5)%11===0){ a[(y+2)*256+i]=B.fence; a[(y+3)*256+i]=B.lantern; } if((x+z)%4===0) for(let j=y-1;j>h[i];j--) a[j*256+i]=B.log; } }
  // --- Bauwerke zuletzt
  const m=plan.m.get(cx+64<<8|cz+64); if(m){ for(const [k,id] of m) a[k]=id;
    for(const [k,id] of m) if(!m.has(k+256)&&SOFT[a[k+256]]&&id!==B.grass) a[k+256]=0; }                    // kein Gras auf Pflaster und Dach
  return a;
}
function patch(T,a,gx,gz,X,Z,h,s,f){
  const S=T.seed, o=hash(gx,gz,S+41); if(o>.62) return; const px=gx*22+4+(hash(gx,gz,S+42)*14|0), pz=gz*22+4+(hash(gx,gz,S+43)*14|0), R=Math.hypot(px,pz), t=hash(gx,gz,S+44), id=PATCH[t<.27?0:t<.52?1:t<.72?2:t<.88?(R>55?3:1):4], r=2+hash(gx,gz,S+45)*1.8;
  for(let z=Math.max(0,Math.floor(pz-r-Z));z<=Math.min(15,pz+r-Z);z++) for(let x=Math.max(0,Math.floor(px-r-X));x<=Math.min(15,px+r-X);x++){ const i=z*16+x; if(s[i]!==0||f[i]&(F_KEEP|F_ROAD|F_BRIDGE)||Math.hypot(x+X-px,z+Z-pz)>r||hash(x+X,z+Z,S+46)>.55) continue; const k=h[i]*256+i; if(a[k]===B.grass&&SOFT[a[k+256]]) a[k+256]=id; }
}
