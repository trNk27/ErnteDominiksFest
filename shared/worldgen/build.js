/* Bauhelfer: ein Bauwerk legt Bloecke in Weltkoordinaten ab; gemerkt wird je Chunk eine
   flache Liste (Platz<<8|Block), die der Generator zuletzt einsetzt. */
import {B} from '../data/blocks.js';
import {rng} from './noise.js';
export class Plan{
  constructor(){ this.m=new Map(); this.at=new Map(); }
  put(x,y,z,id){
    if(y<1||y>95||id===undefined) return; const k=(x>>4)+64<<8|(z>>4)+64; let a=this.m.get(k); if(!a) this.m.set(k,a=new Map());
    a.set(y*256+(z&15)*16+(x&15),id);
  }
  get(x,y,z){ return this.m.get((x>>4)+64<<8|(z>>4)+64)?.get(y*256+(z&15)*16+(x&15)); }
  // Entwurf in eigener Drehung: rot 0..3, u nach rechts, v nach hinten (Tuer bei v=0)
  frame(ox,oz,rot=0){ const p=this, c=[[1,0,0,1],[0,-1,1,0],[-1,0,0,-1],[0,1,-1,0]][rot&3];
    const at=(u,v)=>[ox+c[0]*u+c[1]*v,oz+c[2]*u+c[3]*v];
    return {at,put:(u,y,v,id)=>{ const [x,z]=at(u,v); p.put(x,y,z,id); }}; }
  box(x0,y0,z0,x1,y1,z1,id){ for(let y=y0;y<=y1;y++) for(let z=Math.min(z0,z1);z<=Math.max(z0,z1);z++) for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++) this.put(x,y,z,id); }
}
const STYLE={
  fach :{base:'cobble', wall:'timber',x:'timberx',post:'log',    floor:'plank',roof:'roof'},
  block:{base:'cobble', wall:'pinelog',x:'pinelog',post:'log',   floor:'plank',roof:'roofb'},
  reet :{base:'mosscobble',wall:'plaster',x:'timberx',post:'deadlog',floor:'plank',roof:'hay'},
  stein:{base:'stonebrick',wall:'cobble',x:'stonebrick',post:'stonebrick',floor:'plank',roof:'roofb'},
};
/* Haus: w breit (u -w/2..), d tief, h Wandhoehe, st Stil. y = Bodenblock. Tuer vorn in der Mitte.
   Oben Giebeldach, First laeuft in v-Richtung (Giebel zeigt zum Platz) oder quer. */
export function house(P,ox,y,oz,rot,o){
  const {w=7,d=7,h=4,style='fach',upper=0,chimney=true,seed=1,inside='stube'}=o, S=STYLE[style], f=P.frame(ox,oz,rot), R=rng(seed), a=-(w>>1), b=a+w-1, H=h+upper;
  for(let u=a-1;u<=b+1;u++) for(let v=-1;v<=d;v++){ for(let k=1;k<=H+6;k++) f.put(u,y+k,v,0); }
  for(let u=a;u<=b;u++) for(let v=0;v<d;v++){ f.put(u,y,v,B[S.floor]); f.put(u,y-1,v,B[S.base]);
    const eu=u===a||u===b, ev=v===0||v===d-1; if(!(eu||ev)){ if(upper&&!(u===b-1&&v>=d-1-h)) f.put(u,y+h,v,B.plank); continue; }
    const corner=eu&&ev; f.put(u,y,v,B[S.base]);
    for(let k=1;k<=H;k++){ let id=corner?B[S.post]:k===1?B[S.base]:B[S.wall];
      if(!corner&&(k===h&&upper)) id=B[S.post];
      else if(!corner&&k===2||!corner&&upper&&k===h+2){ const c=ev?u-a:v, L=ev?w:d; if(c>1&&c<L-2&&(c%3===((L-1)%3?2:0)||L<=6&&c===(L>>1))) id=B.glass; }
      else if(!corner&&k===3&&S.x!==S.wall&&(ev?u-a:v)%3===1) id=B[S.x];
      f.put(u,y+k,v,id); } }
  f.put(0,y+1,0,0); f.put(0,y+2,0,0); f.put(0,y+3,0,B[S.post]);                   // Tuer
  f.put(-1,y+2,-1,B.lantern);
  if(upper) for(let i=0;i<h;i++) f.put(b-1,y+1+i,d-1-h+i,B.plank);     // Treppe
  // Satteldach, zwei Lagen dick, damit an den Stufen kein Licht durchfaellt
  let top=0; for(let i=0;;i++){ const l=a-1+i,r=b+1-i; if(l>r) break; top=i;
    for(let v=-1;v<=d;v++){ for(const u of [l,r]){ f.put(u,y+H+i,v,B[S.roof]); if(i>1) f.put(u,y+H+i-1,v,B[S.roof]); }
      if(i&&(v===0||v===d-1)) for(let u=l+1;u<r;u++) f.put(u,y+H+i,v,i===2&&u===0&&r-l>3?B.glass:B[S.x]); } }
  if(chimney){ for(let k=H;k<=H+top+1;k++) f.put(b-1,y+k,d-2,B.brick); }
  // Einrichtung
  f.put(a+1,y+3,1,B.lantern);
  if(inside==='stube'){ f.put(a+1,y+1,d-2,B.table); f.put(a+2,y+1,d-2,B.stool); f.put(b-1,y+1,d-2,R()<.5?B.barrel:B.crate); }
  if(inside==='laden'){ for(let u=a+1;u<b;u++) if(u!==b-1) f.put(u,y+1,d-3,B.crate); f.put(a+1,y+1,d-2,B.barrel); }
  return f;
}
// Laterne auf Zaunpfahl
export function lamp(P,x,y,z,h=2){ for(let k=1;k<=h;k++) P.put(x,y+k,z,B.fence); P.put(x,y+h+1,z,B.lantern); }
export function disc(r,f){ const a=Math.ceil(r); for(let x=-a;x<=a;x++) for(let z=-a;z<=a;z++){ const d=Math.hypot(x,z); if(d<=r) f(x,z,d); } }
// Wimpelschnur zwischen zwei Masten, haengt in der Mitte durch
export function garland(P,x0,y0,z0,x1,y1,z1,id=B.bunting,sag=1.4){ const n=Math.max(Math.abs(x1-x0),Math.abs(z1-z0)); for(let i=1;i<n;i++){ const t=i/n; P.put(Math.round(x0+(x1-x0)*t),Math.round(y0+(y1-y0)*t-Math.sin(t*Math.PI)*sag),Math.round(z0+(z1-z0)*t),id); } }
