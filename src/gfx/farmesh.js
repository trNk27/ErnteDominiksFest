/* Fernsicht: die ganze Insel als grobes Kloetzchenrelief aus Gelaendehoehe, Bewuchs und
   Bauplan — ohne einen einzigen Chunk zu erzeugen. Dazu die Grasfarben-Karte. */
import {B,BLOCKS} from '../../shared/data/blocks.js';
import {F_ROAD,F_LAVA,F_VOLC,F_MESA,F_BRIDGE,LAVA_Y,SEA} from '../../shared/worldgen/terrain.js';
import {treeAt,CELL} from '../../shared/worldgen/trees.js';
import {VOLCANO} from '../../shared/worldgen/layout.js';
import {paintAtlas,TILE,FACE} from './tiles.js';
const GRASS={0:[104,168,58],1:[150,176,120],2:[160,164,84],3:[98,124,52],4:[120,116,70]};
export function grassAt(T,x,z){ const N=T.N,c=T.at(x,z); let g=GRASS[c.b]; if(c.b===0){ const n=N.n2(x/52+9,z/52), m=N.n2(x/19,z/19-30); g=[g[0]+n*26+m*9,g[1]+n*7+m*8,g[2]-n*14+m*3]; } return g; }
export function tintMap(w){ const T=w.terrain, o=new Uint8Array(128*128*4); for(let z=0;z<128;z++) for(let x=0;x<128;x++){ let r=0,g=0,b=0; for(const [a,c] of [[1,1],[3,1],[1,3],[3,3]]){ const q=grassAt(T,x*4-256+a,z*4-256+c); r+=q[0];g+=q[1];b+=q[2]; } const i=(z*128+x)*4; o[i]=Math.max(0,r/4);o[i+1]=Math.max(0,g/4);o[i+2]=Math.max(0,b/4);o[i+3]=255; } return o; }
const AVG={}; const avg=n=>{ if(AVG[n]) return AVG[n]; const t=TILE[FACE[n][0]].i, a=paintAtlas(); let r=0,g=0,b=0,k=0; for(let i=t*1024;i<t*1024+1024;i+=4) if(a[i+3]>9){ r+=a[i];g+=a[i+1];b+=a[i+2];k++; } return AVG[n]=[r/k,g/k,b/k]; };
export function farMesh(w,step=4){
  const T=w.terrain, n=512/step, hg=new Float32Array(n*n), col=new Uint8Array(n*n*4), S=B;
  const at=(x,z)=>(Math.floor((z+256)/step))*n+Math.floor((x+256)/step);
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const x=i*step-256+(step>>1),z=j*step-256+(step>>1),c=T.at(x,z),k=j*n+i; let y=c.h,id,f=c.f,glow=0,q=null; const sl=Math.max(Math.abs(T.at(Math.min(255,x+2),z).h-y),Math.abs(T.at(x,Math.min(255,z+2)).h-y));
    if(f&F_LAVA){ id=S.lava; y=LAVA_Y; glow=255; } else if(y<SEA){ id=S.water; y=SEA-.1; glow=128; } else if(f&F_ROAD) id=S.gravel;
    else if(c.s===0){ if(sl>=5) id=S.stone; else q=grassAt(T,x,z); if(y<=SEA+1&&f&4) id=S.sand,q=null; } else if(c.s===1) id=sl>=6?S.stone:S.snow; else if(c.s===2) id=f&F_MESA?(sl>4?S.terracotta:S.redsand):S.sand; else if(c.s===3){ id=S.mud; if(T.N.n2(x/8+3,z/8)>-.1) q=grassAt(T,x,z); } else { id=sl>=4?S.basalt:S.ash; if(f&F_VOLC&&y>66){ id=S.magma; glow=200; } if(f&F_VOLC&&Math.hypot(x-VOLCANO.x,z-VOLCANO.z)<9){ id=S.lava; y=71; glow=255; } }
    q=q?q.map(v=>v*.86):avg(id); hg[k]=y+(glow===128?.0:1); const v=.94+((x*7+z*13)%5)*.03; col.set([q[0]*v,q[1]*v,q[2]*v,glow].map(v=>v>255?255:v),k*4); }
  const HT={oak:[7,S.leaf],bigoak:[11,S.leaf],birch:[10,S.birchleaf],gold:[10,S.goldleaf],cherry:[8,S.blossom],fir:[10,S.needle],tallfir:[16,S.needle],swamp:[8,S.swampleaf],bigswamp:[12,S.swampleaf],mush:[8,S.mushcap],palm:[9,S.palmleaf],pillar:[6,S.basalt],spike:[7,S.ice],dead:[4,S.deadlog]};
  for(let gz=-51;gz<51;gz++) for(let gx=-51;gx<51;gx++){ const t=treeAt(T,gx,gz); if(!t||!HT[t.kind]) continue; const [h,id]=HT[t.kind], c=avg(id), r=t.kind==='bigoak'||t.kind==='cherry'?4:t.kind==='dead'||t.kind==='spike'?1:2.4; for(let z=t.z-r;z<=t.z+r;z+=step) for(let x=t.x-r;x<=t.x+r;x+=step){ if(x<-256||x>255||z<-256||z>255) continue; const k=at(x,z), y=t.y+h-(Math.hypot(x-t.x,z-t.z)>r*.7?2:0); if(y>hg[k]){ hg[k]=y; col.set([c[0]*.74,c[1]*.78,c[2]*.74,0],k*4); } } }
  // Bauwerke: hoechster Block je Feld
  for(const [ck,m] of w.plan.m){ const X=((ck>>8)-64)*16,Z=((ck&255)-64)*16; for(const [i,id] of m){ if(!id||BLOCKS[id].pass&&id!==S.water) continue; const y=i>>8,k=at(X+(i&15),Z+(i>>4&15)); if(y+1>hg[k]){ hg[k]=y+1; const c=avg(id); col.set([c[0],c[1],c[2],BLOCKS[id].light>8?160:0],k*4); } } }
  // Deckel und Waende
  let q=0; const P=[],C=[]; const face=(p,nI,c,s)=>{ for(const v of p) P.push(...v,nI); for(let i=0;i<4;i++) C.push(c[0]*s,c[1]*s,c[2]*s,c[3]); q++; };
  for(let j=0;j<n;j++){ for(let i=0;i<n;i++){ const k=j*n+i,y=hg[k],x0=i*step-256,z0=j*step-256,x1=x0+step,z1=z0+step,c=col.subarray(k*4,k*4+4);
    let r=1; while(i+r<n&&hg[k+r]===y&&col[(k+r)*4]===c[0]&&col[(k+r)*4+1]===c[1]&&col[(k+r)*4+3]===c[3]) r++;          // gleiche Felder zusammenfassen
    face([[x0,y,z1],[x0+r*step,y,z1],[x0+r*step,y,z0],[x0,y,z0]],2,c,1);
    for(let e=0;e<r;e++){ const xe=x0+e*step; const N=j?hg[k+e-n]:0,Sx=j<n-1?hg[k+e+n]:0; if(N<y) face([[xe+step,N,z0],[xe,N,z0],[xe,y,z0],[xe+step,y,z0]],5,c,.86); if(Sx<y) face([[xe,Sx,z1],[xe+step,Sx,z1],[xe+step,y,z1],[xe,y,z1]],4,c,.86); }
    const Wt=i?hg[k-1]:0,E=i+r<n?hg[k+r]:0; if(Wt<y) face([[x0,Wt,z0],[x0,Wt,z1],[x0,y,z1],[x0,y,z0]],1,c,.86); const xr=x0+r*step; if(E<y) face([[xr,E,z1],[xr,E,z0],[xr,y,z0],[xr,y,z1]],0,c,.86); i+=r-1; } }
  const pos=new Int16Array(P.length); for(let i=0;i<P.length;i++) pos[i]=i%4===3?P[i]:Math.round(P[i]*8); return {pos,col:new Uint8Array(C),quads:q};
}
