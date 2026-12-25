/* Koerper, Strahlen, Licht: gemeinsam fuer Spieler, Gegner, Drops und Geschosse.
   Ein Koerper ist {x,y,z,hw,h}: x/z Mitte, y Fuesse, hw halbe Breite. */
import {BLOCKS,B} from '../data/blocks.js';
import {CS,H} from '../world.js';
const SOL=Uint8Array.from(BLOCKS,b=>b.pass?0:1), LIT=Uint8Array.from(BLOCKS,b=>b.light||0);
const E=1e-4, fl=Math.floor;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const angDiff=(a,b)=>{ let d=(a-b)%(Math.PI*2); if(d>Math.PI) d-=Math.PI*2; if(d<-Math.PI) d+=Math.PI*2; return d; };
export const solidN=n=>SOL[n]===1;

export function hits(w,x,y,z,hw,h){
  const x1=fl(x+hw-E),y1=fl(y+h-E),z1=fl(z+hw-E);
  for(let i=fl(x-hw+E);i<=x1;i++) for(let k=fl(z-hw+E);k<=z1;k++) for(let j=fl(y+E);j<=y1;j++) if(SOL[w.get(i,j,k)]) return true;
  return false;
}
/* Verschiebt b, gleitet an Waenden entlang, steigt Stufen bis step. Setzt b.onGround, b.hitX/hitZ/hitY.
   Rueckgabe: wie weit durch eine Stufe angehoben wurde. */
export function move(w,b,dx,dy,dz,{step=0,sneak=false}={}){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))/.4)); let up=0; const g0=b.onGround;
  b.hitX=b.hitZ=b.hitY=false; dx/=n; dy/=n; dz/=n;
  for(let i=0;i<n;i++){
    for(const a of ['x','z']){
      let d=a==='x'?dx:dz; if(!d) continue;
      const at=v=>a==='x'?hits(w,v,b.y,b.z,b.hw,b.h):hits(w,b.x,b.y,v,b.hw,b.h);
      if(sneak&&g0){ const free=v=>a==='x'?!hits(w,v,b.y-.6,b.z,b.hw,.5):!hits(w,b.x,b.y-.6,v,b.hw,.5); if(free(b[a]+d)) { d=0; continue; } }
      const v=b[a]+d;
      if(!at(v)){ b[a]=v; continue; }
      if(step&&(g0||b.onGround)){
        const y0=b.y,y1=fl(b.y+E)+1; b.y=y1;
        if(y1-y0<=step&&!hits(w,b.x,y1,b.z,b.hw,b.h)&&!at(v)){ b[a]=v; up+=y1-y0; continue; }
        b.y=y0;
      }
      const s=d>0?fl(v+b.hw)-b.hw-E:fl(v-b.hw)+1+b.hw+E;
      if(!at(s)&&Math.abs(s-b[a])<=Math.abs(d)+E) b[a]=s;
      if(a==='x') b.hitX=true; else b.hitZ=true;
    }
    if(dy){
      const y=b.y+dy;
      if(!hits(w,b.x,y,b.z,b.hw,b.h)){ b.y=y; b.onGround=false; }
      else{ b.hitY=true; if(dy<0){ b.y=fl(y+E)+1; b.onGround=true; if(hits(w,b.x,b.y,b.z,b.hw,b.h)) b.y=y-dy; } dy=0; }
    }
  }
  return up;
}
// Steckt der Koerper fest (Block hineingesetzt), nach oben herausheben.
export function unstick(w,b){ for(let i=0;i<12&&hits(w,b.x,b.y,b.z,b.hw,b.h);i++) b.y=fl(b.y)+1; }

/* Strahl durchs Raster (DDA). cross: Pflanzen zaehlen als Ziel, fluid: Fluessiges auch.
   -> {x,y,z,n,dist,face:[x,y,z]} oder null */
export function ray(w,ox,oy,oz,dx,dy,dz,max,{cross=false,fluid=false}={}){
  let x=fl(ox),y=fl(oy),z=fl(oz); const sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz);
  const ax=sx?Math.abs(1/dx):1e9,ay=sy?Math.abs(1/dy):1e9,az=sz?Math.abs(1/dz):1e9;
  let tx=sx?(sx>0?x+1-ox:ox-x)*ax:1e9,ty=sy?(sy>0?y+1-oy:oy-y)*ay:1e9,tz=sz?(sz>0?z+1-oz:oz-z)*az:1e9;
  let t=0,f=[0,0,0];
  for(let i=0;i<400&&t<=max;i++){
    const n=w.get(x,y,z);
    if(n){
      const b=BLOCKS[n];
      if(!b.pass||(fluid&&b.fluid)) { if(i||!b.fluid) return {x,y,z,n,dist:t,face:f}; }
      else if(cross&&b.cross){ const d=boxRay(ox,oy,oz,dx,dy,dz,x+.12,y,z+.12,x+.88,y+.85,z+.88); if(d!=null&&d<=max) return {x,y,z,n,dist:d,face:f}; }
    }
    if(tx<ty&&tx<tz){ t=tx; tx+=ax; x+=sx; f=[-sx,0,0]; }
    else if(ty<tz){ t=ty; ty+=ay; y+=sy; f=[0,-sy,0]; }
    else{ t=tz; tz+=az; z+=sz; f=[0,0,-sz]; }
  }
  return null;
}
// Abstand bis zum Eintritt in einen Quader, null wenn verfehlt.
export function boxRay(ox,oy,oz,dx,dy,dz,x0,y0,z0,x1,y1,z1){
  let a=0,b=1e9;
  for(const [o,d,l,h] of [[ox,dx,x0,x1],[oy,dy,y0,y1],[oz,dz,z0,z1]]){
    if(Math.abs(d)<1e-9){ if(o<l||o>h) return null; continue; }
    let p=(l-o)/d,q=(h-o)/d; if(p>q)[p,q]=[q,p]; if(p>a)a=p; if(q<b)b=q; if(a>b) return null;
  }
  return a;
}
export function los(w,ax,ay,az,bx,by,bz){ const dx=bx-ax,dy=by-ay,dz=bz-az,d=Math.hypot(dx,dy,dz); return d<.01||!ray(w,ax,ay,az,dx/d,dy/d,dz/d,d-.05); }

// Naechste Standhoehe zur Hoehe y (Hoehlen, Tempelstockwerke, Daecher), null wenn keine passt.
export function groundNear(w,x,z,y,up=10,down=24,h=2){
  const free=j=>{ for(let k=0;k<h;k++) if(SOL[w.get(x,j+k,z)]) return false; return true; };
  y=fl(y); for(let d=0;d<=Math.max(up,down);d++) for(const j of d?[y-d,y+d]:[y]) if(j>0&&j<H&&j>=y-down&&j<=y+up&&SOL[w.get(x,j-1,z)]&&free(j)) return j;
  return null;
}

/* Lichtquellen je Chunk, damit die Simulation "ist es hier hell?" beantworten kann,
   ohne ein ganzes Lichtfeld zu fuehren. */
export class Lights{
  constructor(w){ this.w=w; this.m=new Map(); w.listeners.add((x,y,z,n,o)=>{ if(LIT[n]||LIT[o]) this.m.delete((x>>4)+','+(z>>4)); }); }
  list(cx,cz){ const k=cx+','+cz; let l=this.m.get(k); if(l) return l;
    l=[]; if(Math.abs(cx)<=17&&Math.abs(cz)<=17){ const c=this.w.chunk(cx,cz); for(let i=0;i<c.length;i++) if(LIT[c[i]]>5&&c[i]!==B.lava&&c[i]!==B.magma) l.push(cx*CS+(i&15)+.5,(i>>8)+.5,cz*CS+((i>>4)&15)+.5,LIT[c[i]]); }
    this.m.set(k,l); if(this.m.size>900) this.m.clear(); return l; }
  at(x,y,z){ let r=0; const cx=fl(x)>>4,cz=fl(z)>>4; for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const l=this.list(cx+a,cz+b); for(let i=0;i<l.length;i+=4){ const v=l[i+3]-Math.hypot(l[i]-x,(l[i+1]-y)*1.3,l[i+2]-z); if(v>r) r=v; } } return r; }
}

/* Kleine Wegsuche ueber Standzellen: Stufe hoch 1, hinab 3. Liefert Wegpunkte [x,y,z]
   zum Ziel oder zum naechstgelegenen erreichbaren Punkt. */
export function findPath(w,ax,ay,az,bx,by,bz,h=2,limit=420){
  const key=(x,y,z)=>((x+300)*700+(z+300))*100+y, S=(x,y,z)=>SOL[w.get(x,y,z)];
  const free=(x,y,z)=>{ for(let k=0;k<h;k++) if(S(x,y+k,z)) return false; return true; };
  const est=(x,y,z)=>Math.abs(x-bx)+Math.abs(z-bz)+Math.abs(y-by)*.7;
  ax=fl(ax);ay=fl(ay+.1);az=fl(az);bx=fl(bx);by=fl(by+.1);bz=fl(bz);
  const st={x:ax,y:ay,z:az,g:0,f:est(ax,ay,az),p:null}, open=[st], seen=new Map([[key(ax,ay,az),0]]); let best=st,bd=st.f,n=0;
  while(open.length&&n++<limit){
    let bi=0; for(let i=1;i<open.length;i++) if(open[i].f<open[bi].f) bi=i;
    const c=open[bi]; open[bi]=open[open.length-1]; open.pop();
    const e=est(c.x,c.y,c.z); if(e<bd){ bd=e; best=c; } if(e<1.5) break;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=c.x+dx,z=c.z+dz; let y=c.y;
      if(free(x,y,z)){ let d=0; while(!S(x,y-1,z)&&d<4){ y--; d++; } if(d>3) continue; }
      else if(free(x,y+1,z)&&!S(c.x,c.y+h,c.z)) y++; else continue;
      if(w.get(x,y,z)===B.lava) continue;
      const g=c.g+1+(y!==c.y?.4:0)+(w.get(x,y,z)===B.water?1.5:0), k=key(x,y,z); if(seen.get(k)<=g) continue; seen.set(k,g);
      open.push({x,y,z,g,f:g+est(x,y,z),p:c});
    }
  }
  const r=[]; for(let c=best;c&&c.p;c=c.p) r.push([c.x+.5,c.y,c.z+.5]); return r.reverse();
}
