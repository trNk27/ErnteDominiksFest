/* Gelaendeform: Hoehe, Region und Merkmale je Saeule, chunkweise gerechnet und gemerkt
   (256 Saeulen, ein paar Byte je Saeule). Reine Funktion von Samen und Ort. */
import {Noise,smooth,lerp,clamp} from './noise.js';
import * as L from './layout.js';
export const SEA=24, HMAX=96;
export const BIO=['tal','schnee','wueste','sumpf','glut'];
// Merkmale einer Saeule
export const F_ROAD=1, F_KEEP=2, F_WET=4, F_LAVA=8, F_BRIDGE=16, F_NOCAVE=32, F_MESA=64, F_VOLC=128;
const LAVA_Y=27; export {LAVA_Y};
export class Terrain{
  constructor(seed){
    this.N=new Noise(seed); this.seed=seed; this.cache=new Map();
    const P=L.PLAZA, y0=v=>Math.round(clamp((this.base(v.x,v.z).h+this.base(v.x+9,v.z).h+this.base(v.x-9,v.z+5).h)/3,27,37));
    this.flats=[{x:P.x,z:P.z,r:P.r,f:24,y:P.y,k:'fest'}];
    for(const v of L.VILLAGES) this.flats.push({x:v.x,z:v.z,r:22,f:16,y:y0(v),k:'v_'+v.id});
    this.flats.push({x:L.PAGODA.x,z:L.PAGODA.z,r:26,f:16,y:L.PAGODA.y,k:'pagode'});
    for(const a of L.ARENAS) this.flats.push({x:a.x,z:a.z,r:19,f:14,y:a.y,k:a.kind});
    for(const [k,o,r,f] of [['muehle',L.WINDMILL,6,9],['pyramide',L.PYRAMID,17,12],['schneemann',L.SNOWMAN,9,10],['burg',L.ICECASTLE,12,12],['hexe',L.WITCH,8,8],['ruine',L.RUIN,9,8],['esse',L.FORGE,9,10],['leucht',L.LIGHT,7,8],['wachturm',L.TOWER,7,9]])
      this.flats.push({x:o.x,z:o.z,r,f,y:o.y||clamp(y0(o),SEA+2,46),k});
    for(const w of L.WAYSTONES) if(!this.flats.some(f=>Math.hypot(f.x-w.x,f.z-w.z)<f.r)) this.flats.push({x:w.x,z:w.z,r:2.5,f:5,y:0,k:'w_'+w.id});
    this.rivers=[]; for(const r of L.RIVERS){ const c=curve(r.p,9); for(let i=1;i<c.length;i++) this.rivers.push({a:c[i-1],b:c[i],w:r.w,dep:r.dep}); }
    this.roads=[]; this.roadLines=[];
    for(const r of L.ROADS) this.layRoad(r);
    for(const f of this.flats) if(!f.y){ let b=1e9,y=28; for(const s of this.roads){ const d=segD(f.x,f.z,s); if(d.d<b){ b=d.d; y=lerp(s.a[2],s.b[2],d.t); } } f.y=Math.round(y); }
  }
  flat(k){ return this.flats.find(f=>f.k===k); }
  // Rohes Land ohne Orte, Fluesse, Wege
  base(x,z){
    const N=this.N, R=Math.hypot(x,z), r=R+N.n2(x/61,z/61)*15+N.n2(x/17,z/17)*3.5, wv=1-smooth(116,150,r);
    let h=0, b=0, mesa=false, volc=0;
    if(wv>0){
      const c=smooth(24,84,R); let v=28.2+c*(N.fbm(x/75,z/75,3)*8.5+N.n2(x/21,z/21)*1.7)+c*Math.max(0,N.n2(x/58+31,z/58-12)-.22)*36;
      if(v<26.4) v=26.4-(26.4-v)*.3; h+=wv*v;
    }
    if(wv<1){
      const d=Math.abs(z)-Math.abs(x)+N.n2(x/47+9,z/47)*22, ns=smooth(-20,20,d); let o=0;
      if(ns>0) o+=ns*(z<0?this.snow(x,z,R):this.swamp(x,z));
      if(ns<1){ if(x>0){ const v=this.desert(x,z); mesa=this._mt>.5&&ns<.4; o+=(1-ns)*v; } else { const v=this.glut(x,z); volc=this._vd; o+=(1-ns)*v; } }
      h+=(1-wv)*o; if(wv<.5) b=ns>=.5?(z<0?1:3):x>0?2:4;
      const w=wv+(N.n2(x*.71,z*.71))*.16; this._sb=w>=.5?0:(ns+N.n2(x*.6+40,z*.6)*.2)>=.5?(z<0?1:3):x>0?2:4;       // Oberflaeche gesprenkelt
    } else this._sb=0;
    const X=x/256,Z=z/256,m=Math.sqrt(Math.sqrt(X*X*X*X+Z*Z*Z*Z))*256+N.n2(x/27,z/27)*7, e=smooth(b===1?226:217,246,m);
    if(e>0) h=lerp(h,11+N.n2(x/20,z/20)*2,e);
    return {h,b,s:this._sb,e,mesa:mesa&&wv<.35&&e<.3,volc:volc&&e<.4&&b===4?volc:0};
  }
  snow(x,z,R){
    const N=this.N, g=smooth(118,196,R), a=1-Math.abs(N.n2(x/66+3,z/66)), b=1-Math.abs(N.n2(x/26+5,z/26)), a2=a*a;
    return Math.min(90,30+N.n2(x/14,z/14)*1.6+(a2*a*30+b*b*a2*14)*(.3+.7*g)+a2*a2*a2*13*g);
  }
  desert(x,z){
    const N=this.N, w=N.n2(x/40,z/40)*9, d=1-Math.abs(N.n2((x+w)/27,(z-w)/15)), m=N.n2(x/43+40,z/43-7);
    let h=28+d*d*d*5.5+N.n2(x/60,z/60)*1.8; const t=this._mt=smooth(.24,.29,m)*10+smooth(.36,.40,m)*9+smooth(.5,.53,m)*8; if(t>0) h=lerp(h,29+t+N.n2(x/9,z/9)*.8,Math.min(1,t/6)); return h;
  }
  swamp(x,z){ const N=this.N, v=24.7+N.n2(x/19,z/19)*2.6+N.n2(x/7,z/7)*.9+Math.max(0,N.n2(x/45+8,z/45)-.35)*22; return v<22?22-(22-v)*.4:v; }
  glut(x,z){
    const N=this.N, V=L.VOLCANO, vd=Math.hypot(x-V.x,z-V.z)+N.n2(x/11,z/11)*3.2; this._vd=0;
    let h=30+N.fbm(x/38,z/38,3)*5.5; const c=N.n2(x/30-20,z/30+4); h+=smooth(.3,.36,c)*7+smooth(.47,.52,c)*7; if(h<28.6) h=28.6;
    if(vd<V.r){ this._vd=vd||.01; const q=1-vd/V.r, v=30+Math.pow(q,1.55)*66; h=Math.max(h,Math.min(v,86)); if(vd<8.5) h=70-(8.5-vd)*.7; }
    return h;
  }
  withFlats(x,z,h){ for(const f of this.flats){ if(!f.y) continue; const d=Math.hypot(x-f.x,z-f.z); if(d<f.r+f.f) h=lerp(f.y,h,smooth(f.r,f.r+f.f,d)); } return h; }
  layRoad(r){
    const c=curve(r.p,4), n=c.length, y=c.map(([x,z])=>Math.max(SEA+2.2,this.withFlats(x,z,this.base(x,z).h)));
    const fix=c.map(([x,z])=>{ const f=this.flats.find(f=>f.y&&Math.hypot(x-f.x,z-f.z)<f.r); return f?f.y:0; });
    // Wo ein Weg auf einen schon gelegten trifft, nimmt er dessen Hoehe an.
    for(const i of [0,n-1]) if(!fix[i]) for(const s of this.roads){ const d=segD(c[i][0],c[i][1],s); if(d.d<2.5){ fix[i]=lerp(s.a[2],s.b[2],d.t); break; } }
    for(let k=0;k<14;k++) for(let i=0;i<n;i++) y[i]=fix[i]||((y[Math.max(0,i-1)]+y[i]*2+y[Math.min(n-1,i+1)])/4);
    for(let k=0;k<3;k++){ for(let i=1;i<n;i++) if(!fix[i]) y[i]=clamp(y[i],y[i-1]-2,y[i-1]+2); for(let i=n-2;i>=0;i--) if(!fix[i]) y[i]=clamp(y[i],y[i+1]-2,y[i+1]+2); }
    for(let i=0;i<n;i++) c[i]=[c[i][0],c[i][1],y[i]];
    for(let i=1;i<n;i++) this.roads.push({a:c[i-1],b:c[i],w:r.w});
    this.roadLines.push(c);
  }
  // Saeulen eines Chunks: h Bodenhoehe, b Region, s Oberflaechenregion, f Merkmale, ry Wegehoehe
  columns(cx,cz){
    const k=(cx+64)*256+cz+64; let c=this.cache.get(k); if(c) return c;
    const h=new Uint8Array(256), b=new Uint8Array(256), s=new Uint8Array(256), f=new Uint8Array(256), ry=new Uint8Array(256);
    const X=cx*16,Z=cz*16,mx=X+8,mz=Z+8, near=(g,m)=>{ const x0=Math.min(g.a[0],g.b[0])-m,x1=Math.max(g.a[0],g.b[0])+m,z0=Math.min(g.a[1],g.b[1])-m,z1=Math.max(g.a[1],g.b[1])+m; return x0<X+16&&x1>X&&z0<Z+16&&z1>Z; };
    const riv=this.rivers.filter(g=>near(g,28)), roads=this.roads.filter(g=>near(g,24)), flats=this.flats.filter(g=>Math.hypot(g.x-mx,g.z-mz)<g.r+g.f+12), lakes=L.LAKES.filter(l=>Math.abs(l.x-mx)<l.rx+30&&Math.abs(l.z-mz)<l.rz+30), N=this.N;
    for(let i=0;i<256;i++){
      const x=X+(i&15),z=Z+(i>>4), o=this.base(x,z); let v=o.h, fl=0;
      if(o.e>.02) fl|=F_WET|F_NOCAVE;
      for(const g of flats){ const d=Math.hypot(x-g.x,z-g.z); if(d<g.r+g.f){ v=lerp(g.y,v,smooth(g.r,g.r+g.f,d)); if(d<g.r+3) fl|=F_NOCAVE; if(d<g.r) fl|=F_KEEP; } }
      // Wasserlaeufe: sd<0 ist nass
      let sd=99, dep=4;
      if(riv.length||lakes.length){
        const wx=x+N.n2(z/19,x/19)*4, wz=z+N.n2(x/19+7,z/19)*4;
        for(const g of riv){ const d=segD(wx,wz,g).d-g.w; if(d<sd){ sd=d; dep=g.dep; } }
        for(const l of lakes){ const q=Math.hypot((wx-l.x)/l.rx,(wz-l.z)/l.rz), d=(q-1)*Math.min(l.rx,l.rz); if(d<sd){ sd=d; dep=l.dep; } }
      }
      if(sd<26&&!(fl&F_KEEP)){ if(sd<0) v=Math.min(v,SEA+.4-Math.min(dep,1+-sd*.8)); else v=Math.min(v,lerp(SEA+1.3,v,smooth(-1,o.b===1?20:14,sd))); if(sd<9) fl|=F_NOCAVE; if(sd<3.5) fl|=F_WET; }
      // Lavateiche in den Glutlanden, weit weg vom Meeresspiegel
      if(o.b===4&&o.s===4&&o.e<.02&&!(fl&F_KEEP)&&!o.volc&&N.n2(x/21+60,z/21-9)>.5&&v<31.5) fl|=F_LAVA;
      if(o.mesa) fl|=F_MESA; if(o.volc) fl|=F_VOLC;
      let rd=99,ryv=0,rw=2.4; for(const g of roads){ const d=segD(x,z,g); if(d.d-g.w<rd-rw){ rd=d.d; rw=g.w; ryv=lerp(g.a[2],g.b[2],d.t); } }
      if(rd<24){
        const q=rd-rw;
        if(sd<.8&&!(fl&F_KEEP)){ if(q<.6){ fl|=F_BRIDGE; ry[i]=Math.max(SEA+2,Math.round(ryv)); } }
        else{ const fade=3+Math.min(18,Math.abs(v-ryv)*.75); if(q<fade){ if(!(fl&F_KEEP)||q<0) v=lerp(ryv,v,smooth(0,fade,q)); if(q<3) fl=fl&~F_LAVA|F_NOCAVE; if(q<0){ fl|=F_ROAD; ry[i]=Math.round(ryv); } } }
      }
      if(fl&F_LAVA) v=Math.min(v,LAVA_Y-2);
      h[i]=clamp(Math.round(v),3,90); b[i]=o.b; s[i]=o.s; f[i]=fl;
    }
    c={h,b,s,f,ry}; this.cache.set(k,c); return c;
  }
  at(x,z){ const c=this.columns(x>>4,z>>4), i=(z&15)*16+(x&15); return {h:c.h[i],b:c.b[i],s:c.s[i],f:c.f[i]}; }
  h(x,z){ return this.columns(x>>4,z>>4).h[(z&15)*16+(x&15)]; }
}
export function segD(x,z,g){ const ax=g.a[0],az=g.a[1],dx=g.b[0]-ax,dz=g.b[1]-az,l=dx*dx+dz*dz; let t=l?((x-ax)*dx+(z-az)*dz)/l:0; t=t<0?0:t>1?1:t; const ex=x-ax-dx*t,ez=z-az-dz*t; return {d:Math.sqrt(ex*ex+ez*ez),t}; }
function curve(p,step){                                         // Catmull-Rom durch die Kontrollpunkte
  const o=[]; for(let i=0;i<p.length-1;i++){ const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)], n=Math.max(1,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/step));
    for(let k=0;k<n;k++){ const t=k/n,t2=t*t,t3=t2*t, q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3); o.push([q(0),q(1)]); } }
  o.push(p[p.length-1].slice()); return o;
}
