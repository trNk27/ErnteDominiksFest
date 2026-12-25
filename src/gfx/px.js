/* Kleiner Pixelmaler: zeichnet Kacheln (16er) und Bildchen (32er) direkt in Bytes, ohne Canvas,
   damit Texturen ueberall gleich aussehen und nichts nachgeladen werden muss. */
export const hex=c=>typeof c==='string'?c.length===4?[1,2,3].map(i=>parseInt(c[i]+c[i],16)).concat(255):[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16),c.length>7?parseInt(c.slice(7,9),16):255]:c;
const cl=v=>v<0?0:v>255?255:v;
// Farbreihe dunkel -> hell; Schatten kippen ins Kuehle, Lichter ins Warme
export function ramp(c,n=5,s=.5){ c=hex(c); const o=[]; for(let i=0;i<n;i++){ const t=n<2?0:(i/(n-1)-.5)*2*s, k=1+t*(t<0?.75:.55), w=t*14; o.push([cl(c[0]*k+w),cl(c[1]*k+w*.35),cl(c[2]*k-w*.9),255]); } return o; }
export const mix=(a,b,t)=>{ a=hex(a); b=hex(b); return [0,1,2,3].map(i=>a[i]+(b[i]-a[i])*t); };
export function rnd(s){ return ()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const h2=(x,y,s)=>{ let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0; h=Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296; };
// Kachelbares Rauschen: Gitter mit n Zellen je Kante
export function tn(x,y,n,s,w=16){ const f=w/n, X=x/f,Y=y/f,a=Math.floor(X),b=Math.floor(Y); let u=X-a,v=Y-b; u=u*u*(3-2*u); v=v*v*(3-2*v); const q=(i,j)=>h2(((a+i)%n+n)%n,((b+j)%n+n)%n,s);
  return (q(0,0)*(1-u)+q(1,0)*u)*(1-v)+(q(0,1)*(1-u)+q(1,1)*u)*v; }
export class Px{
  constructor(w=16,h=w){ this.w=w; this.h=h; this.d=new Uint8ClampedArray(w*h*4); }
  set(x,y,c,a){ x|=0;y|=0; if(x<0||y<0||x>=this.w||y>=this.h) return this; c=hex(c); const i=(y*this.w+x)*4, t=(a??1)*c[3]/255; if(t>=1||!this.d[i+3]){ this.d[i]=c[0];this.d[i+1]=c[1];this.d[i+2]=c[2];this.d[i+3]=t>=1?255:t*255; } else for(let k=0;k<3;k++) this.d[i+k]+=(c[k]-this.d[i+k])*t; return this; }
  get(x,y){ const i=((y|0)*this.w+(x|0))*4; return x<0||y<0||x>=this.w||y>=this.h?[0,0,0,0]:[...this.d.slice(i,i+4)]; }
  clr(x,y,w=1,h=1){ for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) if(i>=0&&j>=0&&i<this.w&&j<this.h) this.d.fill(0,(j*this.w+i)*4,(j*this.w+i)*4+4); return this; }
  rect(x,y,w,h,c,a){ for(let j=0;j<h;j++) for(let i=0;i<w;i++) this.set(x+i,y+j,c,a); return this; }
  // Rechteck mit Lichtkante oben/links und Schatten unten/rechts
  bev(x,y,w,h,c,s=.35){ const r=ramp(c,3,s*2); this.rect(x,y,w,h,r[1]); this.rect(x,y,w,1,r[2]); this.rect(x,y,1,h,r[2]); this.rect(x,y+h-1,w,1,r[0]); this.rect(x+w-1,y,1,h,r[0]); return this; }
  line(x0,y0,x1,y1,c,t=1){ const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1); for(let i=0;i<=n;i++){ const x=Math.round(x0+(x1-x0)*i/n),y=Math.round(y0+(y1-y0)*i/n); for(let a=0;a<t;a++) for(let b=0;b<t;b++) this.set(x+a,y+b,c); } return this; }
  each(f){ for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++){ const c=f(x,y); if(c) this.set(x,y,c); } return this; }
  // Ellipse; c Farbe oder Reihe (dann Kugelschatten mit Licht von links oben)
  ell(cx,cy,rx,ry,c,o={}){ const R=Array.isArray(c)&&Array.isArray(c[0])?c:null; for(let y=Math.floor(cy-ry);y<=cy+ry;y++) for(let x=Math.floor(cx-rx);x<=cx+rx;x++){ const u=(x+.5-cx)/rx,v=(y+.5-cy)/ry,d=u*u+v*v; if(d>1) continue; if(o.clip&&!o.clip(x,y)) continue;
      if(R){ let l=.5-(u*.45+v*.62)*.62+(1-d)*.18-(d>.8?.12:0); if(o.dither&&(x+y&1)) l+=.05; this.set(x,y,R[Math.max(0,Math.min(R.length-1,Math.floor(l*R.length)))]); } else this.set(x,y,c); } return this; }
  poly(p,c){ const ys=p.map(q=>q[1]); for(let y=Math.floor(Math.min(...ys));y<=Math.max(...ys);y++){ const X=[]; for(let i=0;i<p.length;i++){ const a=p[i],b=p[(i+1)%p.length]; if((a[1]<=y+.5)!==(b[1]<=y+.5)) X.push(a[0]+(y+.5-a[1])/(b[1]-a[1])*(b[0]-a[0])); } X.sort((a,b)=>a-b); for(let i=0;i+1<X.length;i+=2) for(let x=Math.round(X[i]);x<X[i+1]-.01;x++) this.set(x,y,typeof c==='function'?c(x,y):c); } return this; }
  // Dunkler Umriss um alles Gemalte
  outline(k=.35,c=null){ const s=this.d.slice(), W=this.w, al=(x,y)=>x<0||y<0||x>=W||y>=this.h?0:s[(y*W+x)*4+3]; for(let y=0;y<this.h;y++) for(let x=0;x<W;x++){ if(al(x,y)>90) continue; let r=0,g=0,b=0,n=0; for(const [a,e] of [[1,0],[-1,0],[0,1],[0,-1]]) if(al(x+a,y+e)>90){ const i=((y+e)*W+x+a)*4; r+=s[i];g+=s[i+1];b+=s[i+2];n++; } if(n){ const i=(y*W+x)*4; if(c){ const q=hex(c); this.d.set(q,i); } else { this.d[i]=r/n*k;this.d[i+1]=g/n*k*.9;this.d[i+2]=b/n*k+10;this.d[i+3]=255; } } } return this; }
  noise(pal,seed,o={}){ const {n=4,m=8,g=.3,b=0}=o; const w=this.w; return this.each((x,y)=>{ const v=tn(x,y,n,seed,w)*(.62-g*.4)+tn(x,y,m,seed+7,w)*.38+(h2(x,y,seed+3)-.5)*g+b; return pal[Math.max(0,Math.min(pal.length-1,Math.floor(((v-.5)*1.45+.5)*pal.length)))]; }); }
  blit(q,dx=0,dy=0,k=1){ for(let y=0;y<q.h*k;y++) for(let x=0;x<q.w*k;x++){ const c=q.get(x/k,y/k); if(c[3]>20) this.set(x+dx,y+dy,c); } return this; }
  flip(){ const q=new Px(this.w,this.h); for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++) q.d.set(this.d.subarray((y*this.w+x)*4,(y*this.w+x)*4+4),(y*this.w+this.w-1-x)*4); return q; }
  shade(f){ for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++){ const i=(y*this.w+x)*4,k=f(x,y); this.d[i]*=k;this.d[i+1]*=k;this.d[i+2]*=k; } return this; }
}
