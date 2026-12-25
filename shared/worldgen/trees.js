/* Baeume und grosse Gewaechse. Raster aus 5er-Zellen, je Zelle hoechstens eines; ein Chunk
   schaut MARGIN weit in die Nachbarschaft, darum passt an den Grenzen alles zusammen. */
import {B} from '../data/blocks.js';
import {hash,rng,smooth} from './noise.js';
import {SEA,F_KEEP,F_ROAD,F_WET,F_LAVA,F_BRIDGE,F_MESA,F_VOLC} from './terrain.js';
import * as L from './layout.js';
export const CELL=5, MARGIN=8;
const BAD=F_KEEP|F_ROAD|F_BRIDGE|F_LAVA;
// -> {kind,x,z,y,r} oder null; y ist der Boden unter dem Stamm
export function treeAt(T,gx,gz){
  const s=T.seed, x=gx*CELL+(hash(gx,gz,s+1)*3.99|0), z=gz*CELL+(hash(gx,gz,s+2)*3.99|0), p=hash(gx,gz,s+3), q=hash(gx,gz,s+4);
  if(x<-250||x>249||z<-250||z>249) return null;
  const c=T.at(x,z); if(c.f&BAD||c.b!==c.s) return null;
  const N=T.N, y=c.h, fm=N.n2(x/46+77,z/46), R=Math.hypot(x,z);
  if(R<34) return null;
  const slope=Math.max(Math.abs(T.h(x+1,z)-y),Math.abs(T.h(x-1,z)-y),Math.abs(T.h(x,z+1)-y),Math.abs(T.h(x,z-1)-y));
  let kind=null;
  if(c.b===0){
    if(y<SEA+2||y>56||slope>2||c.f&F_WET) return null;
    if(z<0&&Math.abs(x)<13+ -z*.12&&z>-84) return null;                        // Blick vom Festplatz auf Weg und Berge frei halten
    const dp=Math.hypot(x-L.PAGODA.x,z-L.PAGODA.z), dl=Math.hypot(x-44,z+60);
    if(dp<46) return p<.3?{kind:'cherry',x,z,y,r:q}:null;
    if(p>.06+smooth(-.22,.34,fm)*.62) return null;
    if(dl<36&&q<.5) return {kind:'cherry',x,z,y,r:q};
    const tn=N.n2(x/64-33,z/64)+(z<-85?.45:0)+(q-.5)*.3;
    kind=tn>.34?'fir':tn<-.36?(q<.6?'birch':'gold'):x>96&&q<.6?'gold':q>.965?'cherry':q>.8?'bigoak':'oak';
  }else if(c.b===1){
    if(y<SEA+2||y>66||slope>2||p>.05+smooth(-.05,.4,fm)*.45) return null; kind=q<.03?'spike':q<.92?'fir':'tallfir';
  }else if(c.b===2){
    if(y<SEA+1||slope>1) return null; const o=Math.hypot(x-L.OASIS.x,z-L.OASIS.z);
    if(o<17) kind=p<.5?'palm':null; else if(c.f&F_MESA) kind=p<.03?'cactus':null; else kind=p<.055?'cactus':p<.063?'palm':p<.07?'arch':null;
  }else if(c.b===3){
    if(y<SEA-1||slope>2||p>.1+smooth(-.3,.5,fm)*.42) return null; kind=q<.52?'swamp':q<.7?'dead':q<.9?'mush':'bigswamp';
  }else{
    if(y<SEA+2||slope>2||c.f&F_VOLC||p>.075) return null; kind=q<.5?'dead':q<.93?'pillar':'glass';
  }
  return kind?{kind,x,z,y,r:hash(gx,gz,s+5)}:null;
}
const blob=(put,x,y,z,rx,ry,id,R,ragged=.35)=>{ const a=Math.ceil(rx),b=Math.ceil(ry); for(let j=-b;j<=b;j++) for(let i=-a;i<=a;i++) for(let k=-a;k<=a;k++){ const d=(i*i+k*k)/(rx*rx)+j*j/(ry*ry); if(d<=1&&(d<1-ragged||R()<.72)) put(x+i,y+j,z+k,id); } };
// put(x,y,z,id): legt nur in Luft/Gewaechs, Holz auch in Laub
export function grow(t,put){
  const {x,y,z,kind}=t, R=rng(Math.imul(x+999,73856093)^Math.imul(z+999,19349663));
  const trunk=(id,h,w=1)=>{ for(let i=1;i<=h;i++) for(let a=0;a<w;a++) for(let b=0;b<w;b++) put(x+a,y+i,z+b,id); };
  const fruits=(r,yy,n)=>{ for(;n-->0;){ const a=R()*6.283,d=1.3+R()*(r-1.3); put(Math.round(x+Math.cos(a)*d),yy,Math.round(z+Math.sin(a)*d),B.fruit); } };
  if(kind==='oak'){ const h=4+(R()*3|0), r=2.3+R()*.7; trunk(B.log,h); blob(put,x,y+h+1,z,r,1.9,B.leaf,R); blob(put,x+(R()*3-1.5|0),y+h+2,z+(R()*3-1.5|0),r*.75,1.5,B.leaf,R); fruits(r,y+h-1,2+R()*3|0); }
  else if(kind==='bigoak'){ const h=6+(R()*3|0); trunk(B.log,h+2,1); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) put(x+a,y+1,z+b,B.log);
    blob(put,x,y+h+2,z,3.6,2.3,B.leaf,R); blob(put,x,y+h+4,z,2.6,1.7,B.leaf,R);
    for(let i=0;i<3;i++){ const a=R()*2+i*2.1, dx=Math.cos(a), dz=Math.sin(a), hh=h-1-(R()*2|0); for(let k=1;k<=3;k++) put(Math.round(x+dx*k),y+hh+(k>>1),Math.round(z+dz*k),B.log); blob(put,Math.round(x+dx*4),y+hh+2,Math.round(z+dz*4),2.2,1.6,B.leaf,R); fruitsAt(put,Math.round(x+dx*4),y+hh,Math.round(z+dz*4),R); } fruits(3.2,y+h-1,3); }
  else if(kind==='birch'||kind==='gold'){ const h=6+(R()*4|0), id=kind==='gold'?B.goldleaf:B.birchleaf; trunk(B.birchlog,h); blob(put,x,y+h,z,2.1,2.7,id,R); blob(put,x,y+h+2,z,1.5,1.9,id,R,.6); }
  else if(kind==='cherry'){ const h=4+(R()*2|0), lean=R()<.5?1:-1, ax=R()<.5; trunk(B.cherrylog,h); const bx=x+(ax?lean:0)*2,bz=z+(ax?0:lean)*2; put(x+(ax?lean:0),y+h,z+(ax?0:lean),B.cherrylog); put(bx,y+h+1,bz,B.cherrylog);
    blob(put,x,y+h+2,z,3.3,1.6,B.blossom,R,.45); blob(put,bx,y+h+3,bz,2.6,1.4,B.blossom,R,.45); blob(put,x-(ax?lean:0)*2,y+h+1,z-(ax?0:lean)*2,2,1.2,B.blossom,R,.5);
    for(let i=0;i<9;i++){ const a=R()*6.283,d=2+R()*1.6, fx=Math.round(x+Math.cos(a)*d), fz=Math.round(z+Math.sin(a)*d), n=1+R()*2|0; for(let k=0;k<n;k++) put(fx,y+h-k,fz,B.blossom); } }
  else if(kind==='fir'||kind==='tallfir'){ const h=kind==='fir'?7+(R()*5|0):13+(R()*5|0), top=y+h; trunk(B.pinelog,h-1);
    const n=h-2; for(let i=0;i<n;i++){ const t=i/n, r=i===0?0:((i%3)*.62+.55)*(1+t*(kind==='fir'?1.05:1.3)); const a=Math.ceil(r); for(let p=-a;p<=a;p++) for(let q=-a;q<=a;q++) if(p*p+q*q<=r*r+.3) put(x+p,top-i,z+q,B.needle); } put(x,top+1,z,B.needle); }
  else if(kind==='palm'){ const h=6+(R()*4|0), dx=(R()*3|0)-1, dz=dx?0:R()<.5?1:-1; let px=x,pz=z; for(let i=1;i<=h;i++){ if(i===(h>>1)||i===h-1){ px+=dx; pz+=dz; } put(px,y+i,pz,B.palmlog); }
    const ty=y+h+1; put(px,ty,pz,B.palmleaf); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){ const l=a&&b?3:4; for(let k=1;k<=l;k++) put(px+a*k,ty+(k===1?1:k<l?0:-1)-(k===3&&!(a&&b)?0:0),pz+b*k,B.palmleaf); } }
  else if(kind==='cactus'){ const h=2+(R()*3|0); trunk(B.cactus,h); if(h>2&&R()<.8){ const d=R()<.5?1:-1, ax=R()<.5; put(x+(ax?d:0),y+2,z+(ax?0:d),B.cactus); put(x+(ax?d:0),y+3,z+(ax?0:d),B.cactus); if(R()<.5) put(x-(ax?d:0),y+h-1,z-(ax?0:d),B.cactus); } }
  else if(kind==='arch'){ const h=5+(R()*3|0),w=3+(R()*2|0),ax=R()<.5; for(let i=-w;i<=w;i++){ const yy=Math.round(Math.sqrt(1-(i*i)/((w+.6)*(w+.6)))*h); for(let j=Math.abs(i)>=w-1?-1:Math.max(1,yy-1);j<=yy;j++) for(let k=0;k<2;k++) put(x+(ax?i:k),y+j,z+(ax?k:i),j%3===0?B.terrapale:B.terracotta); } }
  else if(kind==='swamp'||kind==='bigswamp'){ const big=kind==='bigswamp', h=big?9:5+(R()*3|0), r=big?4:2.8; trunk(B.log,h,big?2:1); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) if(big||R()<.5){ put(x+a*(big&&a>0?2:1),y+1,z+b*(big&&b>0?2:1),B.log); }
    blob(put,x,y+h+1,z,r,1.7,B.swampleaf,R,.5); for(let i=0;i<(big?22:11);i++){ const a=R()*6.283,d=r*(.6+R()*.45), fx=Math.round(x+Math.cos(a)*d), fz=Math.round(z+Math.sin(a)*d), n=2+R()*(big?5:3)|0; for(let k=0;k<n;k++) put(fx,y+h-k,fz,B.swampleaf); } }
  else if(kind==='dead'){ const h=4+(R()*4|0); trunk(B.deadlog,h); for(let i=0;i<3;i++){ const a=R()*6.283, dx=Math.cos(a),dz=Math.sin(a), yy=y+h-1-i; for(let k=1;k<=2+(R()*2|0);k++) put(Math.round(x+dx*k),yy+(k>1?1:0),Math.round(z+dz*k),B.deadlog); } }
  else if(kind==='mush'){ const h=4+(R()*5|0), flat=R()<.5; trunk(B.mushstem,h); if(flat){ for(let a=-3;a<=3;a++) for(let b=-3;b<=3;b++) if(a*a+b*b<=10) put(x+a,y+h+1,z+b,B.mushcap); }
    else for(let j=0;j<4;j++){ const r=[2.9,2.6,2,1][j]; for(let a=-3;a<=3;a++) for(let b=-3;b<=3;b++){ const d=a*a+b*b; if(d<=r*r&&(j===3||d>(r-1.3)*(r-1.3))) put(x+a,y+h-1+j,z+b,B.mushcap); } } if(R()<.7) put(x+1,y+1,z,B.glowshroom); }
  else if(kind==='spike'){ const h=5+(R()*6|0); for(let j=0;j<=h;j++){ const r=(1-j/h)*1.7; for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) if(a*a+b*b<=r*r+.1) put(x+a,y+j,z+b,(a+b+j&3)===0?B.crystal:B.ice); } }
  else if(kind==='pillar'){ const n=3+(R()*5|0); for(let i=0;i<n;i++){ const a=R()*6.283,d=R()*3, px=Math.round(x+Math.cos(a)*d),pz=Math.round(z+Math.sin(a)*d),h=2+R()*(9-d*2)|0; for(let j=-2;j<=h;j++) put(px,y+j,pz,B.basalt); if(R()<.25) put(px,y+h,pz,B.magma); } }
  else if(kind==='glass'){ for(let i=0;i<4;i++){ const px=x+(R()*4-2|0),pz=z+(R()*4-2|0),h=2+R()*5|0; for(let j=-1;j<=h;j++) put(px,y+j,pz,B.obsidian); } }
}
function fruitsAt(put,x,y,z,R){ if(R()<.8) put(x+(R()<.5?1:-1),y,z,B.fruit); if(R()<.5) put(x,y,z+(R()<.5?1:-1),B.fruit); }
