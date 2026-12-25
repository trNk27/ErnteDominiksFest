/* Rauschen fuer die Welt: schnell, ohne Speicher pro Punkt, aus dem Samen. */
export const smooth=(a,b,v)=>{ const t=v<=a?0:v>=b?1:(v-a)/(b-a); return t*t*(3-2*t); };
export const lerp=(a,b,t)=>a+(b-a)*t;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export function hash(x,z,s){                                   // 0..1, ganze Zahlen
  let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(s|0,1274126177)|0;
  h=Math.imul(h^h>>>13,1274126177); h=Math.imul(h^h>>>16,2246822519);
  return ((h^h>>>15)>>>0)/4294967296;
}
export function rng(s){ return ()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const GX=[1,-1,1,-1,1.414,-1.414,0,0], GZ=[1,1,-1,-1,0,0,1.414,-1.414];
export class Noise{
  constructor(seed){ const r=rng(seed^0x5bd1e995), p=new Uint8Array(512); for(let i=0;i<256;i++) p[i]=i;
    for(let i=255;i>0;i--){ const j=r()*(i+1)|0, t=p[i]; p[i]=p[j]; p[j]=t; } p.copyWithin(256,0,256); this.p=p; }
  n2(x,z){                                                     // etwa -1..1
    const p=this.p, X=Math.floor(x), Z=Math.floor(z), fx=x-X, fz=z-Z, a=p[X&255]+(Z&255), b=p[X+1&255]+(Z&255);
    const u=fx*fx*fx*(fx*(fx*6-15)+10), v=fz*fz*fz*(fz*(fz*6-15)+10);
    const g00=p[a&255]&7, g01=p[a+1&255]&7, g10=p[b&255]&7, g11=p[b+1&255]&7;
    const n00=GX[g00]*fx+GZ[g00]*fz, n10=GX[g10]*(fx-1)+GZ[g10]*fz, n01=GX[g01]*fx+GZ[g01]*(fz-1), n11=GX[g11]*(fx-1)+GZ[g11]*(fz-1);
    const x0=n00+(n10-n00)*u, x1=n01+(n11-n01)*u; return (x0+(x1-x0)*v)*1.25;
  }
  fbm(x,z,o=3){ let s=0,a=1,t=0; for(;o--;){ s+=this.n2(x,z)*a; t+=a; a*=.5; x=x*2.03+17.1; z=z*2.03-9.7; } return s/t; }
  n3(x,y,z){                                                   // Wertrauschen, reicht fuer Hoehlen
    const p=this.p, X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z); let u=x-X,v=y-Y,w=z-Z; u=u*u*(3-2*u); v=v*v*(3-2*v); w=w*w*(3-2*w);
    const q=(i,j,k)=>p[p[p[X+i&255]+(Y+j&255)&255]+(Z+k&255)&255]/127.5-1;
    const a=lerp(lerp(q(0,0,0),q(1,0,0),u),lerp(q(0,1,0),q(1,1,0),u),v), b=lerp(lerp(q(0,0,1),q(1,0,1),u),lerp(q(0,1,1),q(1,1,1),u),v);
    return lerp(a,b,w);
  }
}
