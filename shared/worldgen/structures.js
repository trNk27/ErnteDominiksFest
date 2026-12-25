/* Alles Gebaute ausser dem Festplatz: Doerfer, Pagode, Arenen, Sehenswuerdigkeiten.
   Jede Funktion bekommt (P Plan, T Gelaende, poi) und legt Bloecke und Orte ab. */
import {B} from '../data/blocks.js';
import {rng,hash} from './noise.js';
import * as L from './layout.js';
import {house,lamp,disc,garland} from './build.js';
import {F_ROAD,F_BRIDGE,SEA} from './terrain.js';
import {grow} from './trees.js';
const SQ=[[-2,-2],[-1,-2],[0,-2],[1,-2],[2,-2],[2,-1],[2,0],[2,1],[2,2],[1,2],[0,2],[-1,2],[-2,2],[-2,1],[-2,0],[-2,-1]];   // Wendeltreppe
const at=(x,y,z)=>({x:x+.5,y,z:z+.5});
export function villages(P,T,poi){
  for(const v of L.VILLAGES){
    const y=T.flat('v_'+v.id).y, R=rng(v.x*31+v.z*17+T.seed), st=v.style, {x:vx,z:vz}=v;
    // Platz mit Muster
    disc(6.4,(x,z,d)=>P.put(vx+x,y,vz+z,d>5.4?B.cobble:(x+z)&1?B.path:B.stonebrick));
    // Mitte: Brunnen, Maibaum, Riesenpilz, Muehlstein
    if(st==='stein'||st==='fach'){ disc(2.3,(x,z,d)=>{ P.put(vx+x,y+1,vz+z,d>1.5?B.stonebrick:B.water); P.put(vx+x,y,vz+z,B.stonebrick); }); }
    if(st==='fach'){ for(let k=1;k<=11;k++) P.put(vx,y+k,vz,k%2?B.clothb:B.clothw); disc(1.6,(x,z,d)=>{ if(d>.9) P.put(vx+x,y+9,vz+z,B.leaf); }); disc(1.1,(x,z,d)=>{ if(d>.5) P.put(vx+x,y+7,vz+z,B.goldleaf); }); P.put(vx,y+12,vz,B.goldleaf); }
    if(st==='stein'){ for(const [a,b] of [[-2,0],[2,0]]) for(let k=2;k<=4;k++) P.put(vx+a,y+k,vz+b,B.fence); for(let a=-3;a<=3;a++) for(let b=-1;b<=1;b++) P.put(vx+a,y+5,vz+b,B.roofb); for(let a=-2;a<=2;a++) P.put(vx+a,y+6,vz,B.roofb); P.put(vx,y+4,vz,B.lantern); }
    if(st==='reet'){ grow({x:vx,y,z:vz,kind:'mush'},(x,yy,z,id)=>P.put(x,yy,z,id)); for(let k=1;k<5;k++) P.put(vx,y+k,vz,B.mushstem); }
    if(st==='block'){ disc(1.5,(x,z)=>P.put(vx+x,y,vz+z,B.stonebrick)); P.put(vx,y+1,vz,B.firebowl); for(const [a,b] of [[-3,0],[3,0],[0,3],[0,-3]]) P.put(vx+a,y+1,vz+b,B.stool); }
    // Haeuser rundum; der Weg laeuft durch den Ort, darum bleiben seine Zellen frei
    const spots=[[-11,-9],[11,-9],[-11,10],[11,10],[0,-14],[0,14],[-15,1],[15,1]], houses=[];
    for(const [dx,dz] of spots){
      if(houses.length>=6) break;
      const w=[7,7,9,5][R()*4|0], d=[7,6,8][R()*3|0], up=R()<.4&&w>5?3:0, r2=Math.abs(dx)>13?(dx<0?3:1):dz<0?2:0;
      // Tuer zum Platz: Grundriss liegt hinter der Tuer
      const fwd=[[0,1],[1,0],[0,-1],[-1,0]][r2], ox=vx+dx-fwd[0]*(d>>1), oz=vz+dz-fwd[1]*(d>>1);
      const cells=[]; const s=[1,0,1,0][r2]; const hw=(w>>1)+1;
      let ok=true; for(let u=-hw-1;u<=hw+1&&ok;u++) for(let q=-2;q<=d+1&&ok;q++){ const x=ox+fwd[0]*q+(s?u:0), z=oz+fwd[1]*q+(s?0:u); cells.push(x+','+z); const c=T.at(x,z); if(c.f&(F_ROAD|F_BRIDGE)||Math.abs(c.h-y)>1||houses.some(h=>h.cells.has(x+','+z))) ok=false; }
      if(!ok) continue;
      house(P,ox,y,oz,ROT[r2],{w,d,h:4,style:st,upper:up,seed:hash(ox,oz,3)*1e9|0,inside:houses.length===1?'laden':'stube',chimney:st!=='reet'||R()<.5});
      houses.push({ox,oz,fwd,d,w,cells:new Set(cells)});
      // Weg von der Tuer zum Platz
      let px=ox-fwd[0],pz=oz-fwd[1]; for(let k=0;k<24&&Math.hypot(px-vx,pz-vz)>5.5;k++){ P.put(px,y,pz,B.path); if(Math.abs(px-vx)>Math.abs(pz-vz)) px+=Math.sign(vx-px); else pz+=Math.sign(vz-pz); }
    }
    // Truhe im ersten, Jannes vor dem Marktstand am Platz
    houses.forEach((h,i)=>{ if(i>1) return; const x=h.ox+h.fwd[0]*(h.d-2),z=h.oz+h.fwd[1]*(h.d-2), y1=y+1; P.put(x,y1,z,B.chest); poi.chests.push({x,y:y1,z,loot:i?[['s_corn',2,4],['s_pepper',1,3],['salt',2,5],['iron',1,2]]:[['bread',1,2],['coal',3,8],['string',2,5],['s_'+(st==='reet'?'shroom':'tomato'),2,4],['torch',4,8]]}); });
    const jx=vx-4,jz=vz+(st==='reet'?-5:5); jannesStall(P,jx,y,jz,st);
    poi.jannes.push({id:'j_'+v.id,...at(jx,y+1,jz),give:v.give,nm:v.nm});
    for(const [a,b] of [[-6,-6],[6,-6],[-6,6],[7,7]]) if(!(T.at(vx+a,vz+b).f&F_ROAD)) lamp(P,vx+a,y,vz+b);
    // Gaerten: kleine Felder mit Zaun
    for(let i=0,n=0;i<14&&n<3;i++){ const gx=vx+(R()*30-15|0),gz=vz+(R()*30-15|0); let ok=true; for(let a=-3;a<=3&&ok;a++) for(let b=-3;b<=3&&ok;b++){ const c=T.at(gx+a,gz+b); if(c.f&(F_ROAD|F_BRIDGE)||c.h!==y||Math.hypot(gx+a-vx,gz+b-vz)<8||houses.some(h=>h.cells.has((gx+a)+','+(gz+b)))||P.get(gx+a,y,gz+b)!==undefined) ok=false; }
      if(!ok) continue; n++; const crop=[B.c_wheat,B.c_tomato,B.c_corn,B.c_pepper][R()*4|0]; for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++){ const e=Math.abs(a)===2||Math.abs(b)===2; if(e){ if(!(a===0&&b===-2)) P.put(gx+a,y+1,gz+b,B.fence); } else { P.put(gx+a,y,gz+b,a||b?B.farm:B.water); if(a||b) P.put(gx+a,y+1,gz+b,R()<.7?crop:crop-1); } } if(R()<.5) P.put(gx+3,y+1,gz,B.hay); }
    poi.villages.push({id:v.id,nm:v.nm,x:vx+.5,y:y+1,z:vz+.5,r:20});
  }
}
const ROT=[0,3,2,1];                                          // Blickrichtung -> Drehung in Plan.frame
function jannesStall(P,x,y,z,st){ const c=[B.clothy,B.clothw]; for(const [a,b] of [[-2,-1],[2,-1],[-2,1],[2,1]]) for(let k=1;k<=3;k++) P.put(x+a,y+k,z+b,B.fence);
  for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) P.put(x+a,y+4,z+b,c[a&1]); P.put(x-1,y+1,z+1,B.crate); P.put(x+1,y+1,z+1,B.barrel); P.put(x,y+3,z+1,B.lantern); }

export function pagoda(P,T,poi){
  const {x:X,z:Z}=L.PAGODA, G=T.flat('pagode').y, R=[7,6,5,4,3], FH=6, FY=R.map((_,s)=>G+1+s*FH);   // FY: Bodenbloecke der Stockwerke
  // Garten: geharkter Kies mit Rasen am Rand, Mauer, Torii im Norden
  disc(22.5,(x,z,d)=>{ const n=T.N.n2(x/6+9,z/6)*3; if(d<18+n) P.put(X+x,G,Z+z,B.gravel); if(d>21.6&&!(z<0&&Math.abs(x)<=2)){ P.put(X+x,G+1,Z+z,B.plaster); P.put(X+x,G+2,Z+z,B.plaster); P.put(X+x,G+3,Z+z,B.roofj); } });
  for(let z=-26;z<=-8;z++) for(let x=-1;x<=1;x++) P.put(X+x,G,Z+z,x?B.path:B.stonebrick);
  torii(P,X,G,Z-24,4,7); torii(P,X,G,Z-13,3,6);
  for(const [a,b] of [[-3,-19],[3,-19],[-3,-10],[3,-10]]){ P.put(X+a,G+1,Z+b,B.stonebrick); P.put(X+a,G+2,Z+b,B.lantern); P.put(X+a,G+3,Z+b,B.roofj); }
  // Teich mit Bruecke
  disc(5.4,(x,z,d)=>{ const wx=X+14+x*1.1|0,wz=Z+5+z; P.put(wx,G,wz,d>4.6?B.mosscobble:B.water); P.put(wx,G-1,wz,d>4.6?B.dirt:d>3?B.sand:B.water); P.put(wx,G-2,wz,B.sand); if(d<=4.6&&hash(x,z,71)<.2) P.put(wx,G+1,wz,hash(x,z,72)<.4?B.c_lotus:B.lilypad); });
  for(let k=-6;k<=6;k++){ const yy=G+1+(Math.abs(k)<3?1:0); for(let a=-1;a<=1;a++) P.put(X+14+a,yy,Z+5+k,B.redwood); if(Math.abs(k)<3) continue; }
  for(const [a,b] of [[-15,-9],[-16,3],[-12,13],[2,17],[11,-12],[17,-5],[9,15],[-6,-17]]) grow({x:X+a,y:G,z:Z+b,kind:'cherry'},(x,y,z,id)=>P.put(x,y,z,id));
  for(const [a,b] of [[-11,-4],[-13,8],[10,-7],[5,13]]){ disc(1.6,(x,z,d)=>{ if(d<1.3) P.put(X+a+x,G+1,Z+b+z,B.mosscobble); }); P.put(X+a,G+2,Z+b,B.mosscobble); }
  // Sockel mit umlaufender Stufe
  for(let x=-9;x<=9;x++) for(let z=-9;z<=9;z++) P.put(X+x,G+1,Z+z,Math.max(Math.abs(x),Math.abs(z))===9?B.stonebrick:B.cobble);
  for(let x=-2;x<=2;x++) P.put(X+x,G+1,Z-9,B.stonebrick);
  const ring=r=>{ const p=[]; for(let i=-r;i<=r;i++) p.push([i,-r]); for(let i=-r+1;i<=r;i++) p.push([r,i]); for(let i=r-1;i>=-r;i--) p.push([i,r]); for(let i=r-1;i>=-r+1;i--) p.push([-r,i]); return p; };
  const stairs=[]; for(let s=0;s<4;s++){ const r=R[s+1]-1, q=ring(r), off=(s%4)*2*r; stairs.push(Array.from({length:FH},(_,i)=>q[(off+i)%q.length])); }
  for(let s=0;s<5;s++){
    const r=R[s], y=FY[s], hole=new Set(s?stairs[s-1].map(String):[]);
    for(let x=-r;x<=r;x++) for(let z=-r;z<=r;z++){
      const m=Math.max(Math.abs(x),Math.abs(z)), corner=Math.abs(x)===r&&Math.abs(z)===r;
      for(let k=1;k<FH;k++) P.put(X+x,y+k,Z+z,0);
      if(!hole.has(x+','+z)) P.put(X+x,y,Z+z,m===r?B.redwood:B.plank); else P.put(X+x,y,Z+z,0);
      if(m===r&&s<4) for(let k=1;k<=4;k++){ const beam=corner||k===4||(Math.abs(x)===r?z:x)%3===0; P.put(X+x,y+k,Z+z,beam?B.redwood:B.paper); }
      if(s===4&&corner) for(let k=1;k<=4;k++) P.put(X+x,y+k,Z+z,B.redwood);
      if(s===4&&m===r&&!corner) P.put(X+x,y+1,Z+z,B.fence);
      if(s&&s<4&&m===r+1) P.put(X+x,y,Z+z,B.redwood);
    }
    if(!s) for(let k=1;k<=3;k++) for(let x=-1;x<=1;x++) P.put(X+x,y+k,Z-r,0);
    // Traufe: weit ausladend, Ecken hochgezogen
    const e=r+3, yt=y+5; for(let x=-e;x<=e;x++) for(let z=-e;z<=e;z++){ const m=Math.max(Math.abs(x),Math.abs(z)), n=Math.min(Math.abs(x),Math.abs(z)); if(m<r-(s===4?9:0)) continue; if(m<r) continue;
      const lift=n>=e-1&&m===e?1:0; P.put(X+x,yt-(m-r)+(m>r+1?1:0)+lift+(m===r?1:0),Z+z,B.roofj); if(m===r+1) P.put(X+x,yt,Z+z,B.roofj); if(m===r) P.put(X+x,yt,Z+z,B.redwood); }
    for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ P.put(X+a*e,yt,Z+b*e,B.redwood); P.put(X+a*(e-1),yt-3,Z+b*(e-1),B.lantern); P.put(X+a*(e-1),yt-2,Z+b*(e-1),B.fence); }
    // Licht innen, wo keine Treppe haengt
    if(s<4) for(const [a,b] of [[-1,0],[1,0]]) P.put(X+a*(r-1),y+3,Z+(r-1)*(s&1?1:-1)*0+b,B.lantern);
  }
  for(let s=0;s<4;s++) stairs[s].forEach(([a,b],i)=>{ const y=FY[s]+1+i; P.put(X+a,y,Z+b,B.plank); for(let k=1;k<=3;k++) if(P.get(X+a,y+k,Z+b)!==B.plank||y+k===FY[s+1]) P.put(X+a,y+k,Z+b,0); });
  // Dachspitze
  const top=FY[4]+6; for(let i=0;i<=3;i++) for(let x=-3+i;x<=3-i;x++) for(let z=-3+i;z<=3-i;z++) P.put(X+x,top+i,Z+z,B.roofj);
  for(let k=4;k<=9;k++) P.put(X,top+k,Z,k%2?B.goldblock:B.redwood); P.put(X,top+10,Z,B.goldblock);
  P.put(X,FY[4]+4,Z,B.lantern); P.put(X,FY[4]+1,Z,B.shrine);
  poi.shrine={...at(X,FY[4]+1,Z),floors:5}; poi.pagoda={nm:'Pagodengarten',x:X+.5,y:G+1,z:Z+.5,r:24};
  for(let s=0;s<5;s++){ // Wachen: frei stehen, nicht auf der Treppe
    const no=new Set([...(s?stairs[s-1]:[]),...(s<4?stairs[s]:[])].map(String)), c=[]; const r=R[s]-1;
    for(let x=-r;x<=r;x++) for(let z=-r;z<=r;z++) if(!no.has(x+','+z)&&(x||z)&&!(s===0&&z<-3&&Math.abs(x)<3)&&!P.get(X+x,FY[s]+1,Z+z)&&!P.get(X+x,FY[s]+2,Z+z)) c.push([x,z,hash(x+s*50,z,T.seed+9)]);
    c.sort((a,b)=>a[2]-b[2]); const got=[]; for(const q of c){ if(got.length>=[4,3,3,2,2][s]) break; if(got.every(g=>Math.hypot(g[0]-q[0],g[1]-q[1])>=(s<3?4:2.5))) got.push(q); }
    for(const [x,z] of got) poi.guards.push({...at(X+x,FY[s]+1,Z+z),floor:s+1});
  }
  const cx=X-R[2]+1,cz=Z-3; P.put(cx,FY[2]+1,cz,B.chest); poi.chests.push({x:cx,y:FY[2]+1,z:cz,loot:[['gold',1,3],['arrow',8,16],['mushroom',4,8],['s_lotus',1,2]]});
}
function torii(P,x,G,z,w,h){ for(const a of [-w,w]) for(let k=0;k<=h;k++) P.put(x+a,G+k,z,k?B.redwood:B.stonebrick); for(let a=-w-1;a<=w+1;a++) P.put(x+a,G+h-1,z,B.redwood); for(let a=-w-2;a<=w+2;a++) P.put(x+a,G+h+1,z,B.roofb); for(const a of [-w-2,w+2]) P.put(x+a,G+h+2,z,B.roofb); for(const a of [-w,0,w]) P.put(x+a,G+h,z,B.redwood); P.put(x,G+h-2,z,B.lantern); }

export function arenas(P,T,poi){
  for(const a of L.ARENAS){
    const y=a.y,{x:X,z:Z}=a, ring=(r,f)=>{ const n=Math.round(r*6.283); for(let i=0;i<n;i++){ const w=i/n*6.283; f(Math.round(X+Math.cos(w)*r),Math.round(Z+Math.sin(w)*r),w,i); } };
    const open=(x,z)=>Math.min(Math.abs(x-X),Math.abs(z-Z))<4;                                      // Zugaenge
    if(a.biome==='schnee'){
      disc(17,(x,z,d)=>{ P.put(X+x,y,Z+z,d<14.5?(d>12.8||Math.abs(d-7)<.6?B.crystal:B.ice):B.snow); if(d<14.5) P.put(X+x,y-1,Z+z,B.stone); });
      for(let i=0;i<14;i++){ const w=i/14*6.283,x=Math.round(X+Math.cos(w)*17),z=Math.round(Z+Math.sin(w)*17); if(open(x,z)) continue; const h=5+hash(i,3,1)*9|0; for(let j=0;j<=h;j++){ const r=(1-j/h)*2; disc(r,(p,q)=>P.put(x+p+(j*Math.cos(w)*-.12|0),y+j,z+q,(i+j)%5?B.ice:B.crystal)); } }
    }else if(a.biome==='wueste'){
      disc(17,(x,z,d)=>P.put(X+x,y,Z+z,d>15?B.redsand:(Math.abs(x)===Math.abs(z)||d>13.4)?B.terracotta:(x+z)&1?B.sandstone:B.terrapale));
      for(let i=0;i<8;i++){ const w=(i+.5)/8*6.283,x=Math.round(X+Math.cos(w)*16),z=Math.round(Z+Math.sin(w)*16); for(let j=1;j<=9;j++) for(let p=0;p<2;p++) for(let q=0;q<2;q++) if(j<9||(p===q)) P.put(x+p,y+j,z+q,j===1||j===8?B.terracotta:B.sandstone); P.put(x,y+10,z,B.firebowl); }
    }else if(a.biome==='sumpf'){
      disc(18,(x,z,d)=>{ const o=open(X+x,Z+z); if(d>15.2&&!o){ P.put(X+x,y,Z+z,B.water); P.put(X+x,y-1,Z+z,d>16?B.water:B.mud); P.put(X+x,y-2,Z+z,B.mud); if(hash(x,z,5)<.18) P.put(X+x,y+1,Z+z,B.lilypad); } else P.put(X+x,y,Z+z,d>13?B.mosscobble:hash(x,z,8)<.25?B.grass:hash(x,z,9)<.4?B.mud:B.mosscobble); });
      for(let i=0;i<10;i++){ const w=(i+.3)/10*6.283,x=Math.round(X+Math.cos(w)*14.8),z=Math.round(Z+Math.sin(w)*14.8); if(open(x,z)) continue; const h=3+hash(i,7,2)*5|0; for(let j=1;j<=h;j++) P.put(x,y+j,z,B.mosscobble); P.put(x,y+h+1,z,i&1?B.glowshroom:B.firebowl); if(i%3===0) for(let j=1;j<4;j++) P.put(x,y+h-j+1,z+1,B.swampleaf); }
      for(const [p,q] of [[-13,-13],[13,13],[13,-13],[-13,13]]) grow({x:X+p,y,z:Z+q,kind:'mush'},(x,yy,z,id)=>P.put(x,yy,z,id));
    }else{ // Glut-Court: ein Basketballfeld auf Basalt
      disc(17,(x,z,d)=>{ let id=B.basalt; if(d<14.6){ id=(x*7+z*3&15)===0?B.magma:B.obsidian; if(Math.abs(d-14)<.6||Math.abs(d-4)<.45||z===0&&d<14||Math.abs(Math.hypot(x,z+13)-7)<.45||Math.abs(Math.hypot(x,z-13)-7)<.45) id=B.clothw; } P.put(X+x,y,Z+z,id); });
      for(const s of [-1,1]){ const z=Z+s*16; for(let j=1;j<=6;j++) P.put(X,y+j,z,B.basalt); for(let p=-2;p<=2;p++) for(let j=6;j<=9;j++) P.put(X+p,y+j,z-s,j===6||j===9||Math.abs(p)===2?B.clothr:B.clothw); for(const [p,q] of [[-1,1],[1,1],[-1,2],[1,2],[0,3]]) P.put(X+p,y+6,z-s*(1+q),B.magma); }
      for(let i=0;i<8;i++){ const w=(i+.5)/8*6.283,x=Math.round(X+Math.cos(w)*17),z=Math.round(Z+Math.sin(w)*17); const h=4+(i%3)*2; for(let j=1;j<=h;j++) P.put(x,y+j,z,B.basalt); P.put(x,y+h+1,z,B.firebowl); }
    }
    for(let x=-1;x<=1;x++) for(let z=-1;z<=1;z++) P.put(X+x,y,Z+z,B.stonebrick);
    P.put(X,y+1,Z,B.altar); poi.bosses.push({kind:a.kind,nm:a.nm,...at(X,y+1,Z),r:14});
  }
}

export function landmarks(P,T,poi){
  const lm=(id,nm,x,y,z)=>poi.landmarks.push({id,nm,x:x+.5,y,z:z+.5});
  const chest=(x,y,z,loot)=>{ P.put(x,y,z,B.chest); poi.chests.push({x,y,z,loot}); };
  { // Windmuehle: runder Turm, Fluegel nach Sueden zum Festplatz
    const {x:X,z:Z}=L.WINDMILL, y=T.flat('muehle').y;
    disc(5.4,(x,z,d)=>P.put(X+x,y,Z+z,d>4.4?B.path:B.cobble));
    for(let k=1;k<=13;k++){ const r=4.3-k*.13; disc(r,(x,z,d)=>P.put(X+x,y+k,Z+z,d>r-1.05?(k<3?B.cobble:k%5===0?B.log:B.plaster):k%5===0&&!(k===5&&x===1&&z>-3&&z<2)?B.plank:0)); }
    for(let i=0;i<4;i++) disc(3.6-i,(x,z)=>P.put(X+x,y+14+i,Z+z,B.roof)); P.put(X,y+18,Z,B.roof);
    for(let k=1;k<=2;k++) P.put(X+4,y+k,Z,0),P.put(X+3,y+k,Z,0); P.put(X+5,y+3,Z,B.lantern); for(let i=0;i<5;i++) P.put(X+1,y+1+i,Z-2+i,B.plank);
    const hz=Z+5, hy=y+12; P.put(X,hy,Z+3,B.log); P.put(X,hy,Z+4,B.log); P.put(X,hy,hz,B.log);
    for(let i=1;i<=8;i++) for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]]){ P.put(X+a*i,hy+b*i,hz,B.log); if(i>2) for(const q of [1,2]) P.put(X+a*i-b*q,hy+b*i+a*q,hz,q===2&&i%3===2?B.fence:B.clothw); }
    chest(X-1,y+1,Z+1,[['wheat',6,12],['s_wheat',3,6],['stick',4,8]]); lm('muehle','Windmühle',X,y+1,Z+6);
  }
  { // Pyramide mit Kammer
    const {x:X,z:Z}=L.PYRAMID, y=T.flat('pyramide').y, S=16;
    for(let i=0;i<=S;i++) for(let x=-S+i;x<=S-i;x++) for(let z=-S+i;z<=S-i;z++) if(Math.max(Math.abs(x),Math.abs(z))>=S-i-2) P.put(X+x,y+1+i,Z+z,i>S-3?B.goldblock:i%5===4?B.terracotta:B.sandstone);
    for(let x=-5;x<=5;x++) for(let z=-5;z<=5;z++){ P.put(X+x,y,Z+z,(x+z)&1?B.sandstone:B.terracotta); }
    for(let z=5;z<=S;z++) for(let x=-1;x<=1;x++){ for(let k=1;k<=3;k++) P.put(X+x,y+k,Z+z,0); P.put(X+x,y,Z+z,B.sandstone); if(z<S-3) P.put(X+x,y+4,Z+z,B.sandstone); }
    for(let z=6;z<=S-3;z++) for(let k=1;k<=3;k++) for(const a of [-2,2]) P.put(X+a,y+k,Z+z,B.sandstone);
    for(const [a,b] of [[-4,-4],[4,-4],[-4,4],[4,4]]){ for(let k=1;k<=5;k++) P.put(X+a,y+k,Z+b,B.terracotta); P.put(X+a,y+6,Z+b,B.firebowl); }
    for(const a of [-3,3]){ for(let k=1;k<=6;k++) P.put(X+a,y+k,Z+S+1,B.sandstone); P.put(X+a,y+7,Z+S+1,B.firebowl); } for(const [a,b] of [[-1,9],[1,11]]) P.put(X+a,y+1,Z+b,B.spikes);
    for(let x=-1;x<=1;x++) P.put(X+x,y+1,Z-3,B.goldblock); chest(X,y+2,Z-3,[['goldraw',3,7],['gold',1,3],['s_chili',2,4],['string',3,6]]); lm('pyramide','Pyramide',X,y+1,Z+18);
  }
  { // Leuchtturm im Suedosten
    const {x:X,z:Z}=L.LIGHT, y=T.flat('leucht').y;
    disc(6,(x,z)=>P.put(X+x,y,Z+z,B.cobble)); for(let k=1;k<=20;k++){ const r=3.6; disc(r,(x,z,d)=>P.put(X+x,y+k,Z+z,d>r-1?((k>>2)&1?B.clothw:B.clothr):0)); }
    const rg=[[2,0],[2,1],[1,1],[1,2],[0,2],[-1,2],[-1,1],[-2,1],[-2,0],[-2,-1],[-1,-1],[-1,-2],[0,-2],[1,-2],[1,-1],[2,-1]]; for(let i=0;i<20;i++){ const [a,b]=rg[(i+9)%16]; P.put(X+a,y+1+i,Z+b,B.plank); }
    disc(4.4,(x,z,d)=>{ if(d>=2.4) P.put(X+x,y+20,Z+z,B.stonebrick); if(d>3.6) P.put(X+x,y+21,Z+z,B.fence); }); for(const [a,b] of [[-2,-2],[2,-2],[-2,2],[2,2]]) for(let k=21;k<=24;k++) P.put(X+a,y+k,Z+b,B.stonebrick);
    P.put(X,y+20,Z,B.stonebrick); for(let k=21;k<=23;k++) P.put(X,y+k,Z,B.firebowl); disc(3.4,(x,z)=>P.put(X+x,y+25,Z+z,B.roof)); disc(2,(x,z)=>P.put(X+x,y+26,Z+z,B.roof)); P.put(X,y+27,Z,B.roof);
    for(let k=1;k<=2;k++) for(const c of [-4,-3]) P.put(X+c,y+k,Z,0); chest(X+1,y+1,Z,[['fish',2,5],['lotus',1,3],['arrow',6,12]]); lm('leucht','Leuchtturm',X-6,y+1,Z);
  }
  { // Riesenschneemann
    const {x:X,z:Z}=L.SNOWMAN, y=T.flat('schneemann').y; const ball=(cy,r,id=B.snow)=>{ const a=Math.ceil(r); for(let i=-a;i<=a;i++) for(let j=-a;j<=a;j++) for(let k=-a;k<=a;k++) if(i*i+j*j+k*k<=r*r) P.put(X+i,cy+j,Z+k,id); };
    ball(y+4,5.2); ball(y+11,4.1); ball(y+17,3.2); for(const a of [-1,1]) P.put(X+a,y+18,Z+3,B.basalt); for(let k=3;k<=6;k++) P.put(X,y+17,Z+k,B.clothr); for(const a of [-2,-1,0,1,2]) P.put(X+a,y+15+(Math.abs(a)===2?1:0),Z+3,B.basalt);
    for(const a of [10,12]) P.put(X,y+a,Z+4,B.basalt); disc(3.6,(x,z,d)=>{ P.put(X+x,y+20,Z+z,B.basalt); if(d<2.6) for(let k=21;k<=23;k++) P.put(X+x,y+k,Z+z,k===21?B.clothr:B.basalt); }); for(const s of [-1,1]) for(let k=4;k<=8;k++) P.put(X+s*k,y+11+(k>>1)-1,Z,B.pinelog); disc(4,(x,z,d)=>{ if(d>2.9) P.put(X+x,y+14,Z+z,B.clothr); });
    chest(X+7,y+1,Z+2,[['snow',6,12],['frost',1,3],['s_berry',2,4]]); lm('schneemann','Riesenschneemann',X,y+1,Z+8);
  }
  { // Eisburg, halb verfallen
    const {x:X,z:Z}=L.ICECASTLE, y=T.flat('burg').y;
    for(let x=-10;x<=10;x++) for(let z=-10;z<=10;z++){ const e=Math.max(Math.abs(x),Math.abs(z)); P.put(X+x,y,Z+z,e<9?((x^z)&1?B.ice:B.stonebrick):B.stonebrick); if(e===10&&!(x===10&&Math.abs(z)<2)){ const h=5+hash(x>>1,z>>1,4)*3-(hash(x>>2,z>>2,6)<.25?4:0)|0; for(let k=1;k<=h;k++) P.put(X+x,y+k,Z+z,(x+z+k)%6===0?B.crystal:k<3?B.stonebrick:B.ice); if((x+z)&1) P.put(X+x,y+h+1,Z+z,B.stonebrick); } }
    for(const [a,b,h] of [[-10,-10,15],[10,-10,11],[-10,10,12],[10,10,17]]){ for(let k=1;k<=h;k++) disc(2.5,(x,z,d)=>P.put(X+a+x,y+k,Z+b+z,d>1.4?(k%4?B.ice:B.stonebrick):0)); for(let i=0;i<5;i++) disc(2.9-i*.65,(x,z)=>P.put(X+a+x,y+h+1+i,Z+b+z,B.roofb)); P.put(X+a,y+h+6,Z+b,B.banner); }
    for(let i=0;i<3;i++) P.put(X-7+i,y+1,Z,B.stonebrick); for(const b of [-4,4]) P.put(X-5,y+1,Z+b,B.firebowl); chest(X-7,y+2,Z,[['frost',3,6],['iron',2,5],['goldraw',1,3],['snowball',4,8]]); lm('burg','Eisburg',X+12,y+1,Z);
  }
  { // Hexenhuette auf Stelzen
    const {x:X,z:Z}=L.WITCH, y=T.flat('hexe').y, h=4; for(const [a,b] of [[-3,-3],[3,-3],[-3,3],[3,3]]) for(let k=-3;k<=h;k++) P.put(X+a,y+k,Z+b,B.deadlog);
    for(let x=-4;x<=4;x++) for(let z=-4;z<=4;z++){ const e=Math.max(Math.abs(x),Math.abs(z)); P.put(X+x,y+h,Z+z,B.plank); if(e===3) for(let k=1;k<=3;k++) P.put(X+x,y+h+k,Z+z,Math.abs(x)===3&&Math.abs(z)===3?B.deadlog:x===-3&&z===0&&k<3?0:k===2&&(x===0||z===0)?B.glass:B.plank); if(e===4&&!(x===-4&&z===0)) P.put(X+x,y+h+1,Z+z,B.fence); }
    for(let i=0;i<7;i++){ const r=5-i*.8; for(let x=-5;x<=5;x++) for(let z=-5;z<=5;z++) if(Math.max(Math.abs(x-(i>4?1:0)),Math.abs(z))<=r&&Math.max(Math.abs(x),Math.abs(z))>r-2.2) P.put(X+x,y+h+4+i,Z+z,B.mushcap); }
    for(let i=0;i<4;i++) for(let q=-1;q<=1;q++) P.put(X-5-(3-i),y+1+i-(0),Z+q,B.plank); for(let q=-1;q<=1;q++) P.put(X-4,y+h,Z+q,B.plank); P.put(X-4,y+h+1,Z-1,0);P.put(X-4,y+h+1,Z+1,0);
    P.put(X,y+h+3,Z,B.lantern); P.put(X+1,y+h+1,Z+2,B.barrel); P.put(X+2,y+h+1,Z-2,B.table); chest(X+2,y+h+1,Z+1,[['lotus',2,4],['s_lotus',2,3],['mushroom',4,8],['gel',2,4]]); lm('hexe','Hexenhütte',X-10,y+1,Z);
  }
  { // Versunkener Tempel
    const {x:X,z:Z}=L.RUIN, y=T.flat('ruine').y; for(let x=-8;x<=8;x++) for(let z=-6;z<=6;z++){ if(hash(x,z,12)<.86) P.put(X+x,y,Z+z,hash(x,z,13)<.5?B.mosscobble:B.stonebrick); if((Math.abs(x)===8||Math.abs(z)===6)&&x%4===0&&z%3===0||Math.abs(x)===8&&Math.abs(z)===6){ const h=2+hash(x,z,14)*7|0; for(let k=1;k<=h;k++) P.put(X+x,y+k,Z+z,k%3?B.stonebrick:B.mosscobble); } }
    for(let x=-8;x<=8;x++) if(hash(x,1,15)<.7) P.put(X+x,y+8,Z-6,B.mosscobble); for(let k=1;k<=7;k++) for(const a of [-8,-4,4,8]) P.put(X+a,y+k,Z-6,B.stonebrick); for(let k=0;k<3;k++) for(let a=-2+k;a<=2-k;a++) P.put(X+a,y+1+k,Z-3,B.mosscobble); P.put(X,y+4,Z-3,B.glowshroom);
    chest(X,y+1,Z-1,[['gel',3,6],['goldraw',2,4],['lotus',2,5],['fang',1,2]]); lm('ruine','Versunkener Tempel',X+8,y+1,Z+3);
  }
  { // Alte Esse
    const {x:X,z:Z}=L.FORGE, y=T.flat('esse').y; for(let x=-7;x<=7;x++) for(let z=-6;z<=6;z++){ const e=Math.abs(x)===7||Math.abs(z)===6; P.put(X+x,y,Z+z,e?B.obsidian:B.basalt); if(e&&!(z===-6&&Math.abs(x)<2)){ const h=3+hash(x>>1,z>>1,21)*4|0; for(let k=1;k<=h;k++) P.put(X+x,y+k,Z+z,k===2&&(x+z)%4===0?B.magma:B.basalt); } }
    for(let x=-2;x<=2;x++) for(let z=2;z<=5;z++){ for(let k=1;k<=12;k++) if(Math.abs(x)===2||z===2||z===5) P.put(X+x,y+k,Z+z,k===2&&z===2&&Math.abs(x)<2?B.lava:B.brick); else P.put(X+x,y+k,Z+z,k<3?B.lava:0); } for(const a of [-5,5]) P.put(X+a,y+1,Z-3,B.firebowl); P.put(X+4,y+1,Z+1,B.barrel);
    chest(X-5,y+1,Z+3,[['coal',8,16],['iron',3,7],['ember',1,4],['cracker',2,5]]); lm('esse','Alte Esse',X,y+1,Z-8);
  }
  { // Wachturm-Ruine
    const {x:X,z:Z}=L.TOWER, y=T.flat('wachturm').y; for(let k=1;k<=14;k++) disc(4,(x,z,d)=>{ if(d>3&&(k<11||hash(x,z,31)*6>k-10)) P.put(X+x,y+k,Z+z,hash(x*3+k,z,32)<.3?B.mosscobble:B.stonebrick); else if(d<=3) P.put(X+x,y+k,Z+z,0); }); disc(4,(x,z)=>P.put(X+x,y,Z+z,B.cobble));
    disc(3,(x,z)=>{ if(!SQ.slice(5,10).some(([a,b])=>a===x&&b===z)) P.put(X+x,y+10,Z+z,B.plank); }); for(let i=0;i<10;i++){ const [a,b]=SQ[i+1]; P.put(X+a,y+1+i,Z+b,B.plank); }
    for(let k=1;k<=2;k++){ P.put(X-4,y+k,Z,0); P.put(X-3,y+k,Z,0); } P.put(X,y+11,Z,B.firebowl); chest(X+1,y+11,Z,[['arrow',8,20],['iron',2,4],['string',2,5]]); lm('wachturm','Alter Wachturm',X-6,y+1,Z);
  }
  { // Riesengerippe in der Wueste
    const {x:X,z:Z}=L.RIBS; for(let i=0;i<9;i++){ const x=X+i*3, r=6-Math.abs(i-4)*.7, g=T.h(x,Z); for(let a=0;a<=12;a++){ const w=a/12*Math.PI, z=Math.round(Z+Math.cos(w)*r), y=Math.round(g-1+Math.sin(w)*r*1.25); P.put(x,y,z,B.bone); P.put(x,y-1,z,B.bone); } }
    for(let i=-2;i<28;i++){ const x=X+i-1; P.put(x,T.h(X+12,Z)+7,Z,B.bone); } const hx=X-6,g=T.h(hx,Z); for(let x=-3;x<=2;x++) for(let y=1;y<=5;y++) for(let z=-2;z<=2;z++) if(!(y===3&&Math.abs(z)===1&&x===-3)) P.put(hx+x,g+y,Z+z,y===1&&x>0?0:B.bone); lm('gerippe','Riesengerippe',X+12,T.h(X+12,Z+9)+1,Z+9);
  }
  { const V=L.VOLCANO; lm('vulkan','Vulkan',-160,T.h(-160,-40)+1,-40); }
}
// Wegsteine und Laternen am Weg
export function roadside(P,T,poi){
  for(const w of L.WAYSTONES){ const y=T.h(w.x,w.z); if(w.id==='fest') continue; stone(P,w.x,y,w.z); poi.waystones.push({id:w.id,nm:w.nm,...at(w.x,y+1,w.z)}); }
  T.roadLines.forEach((c,ri)=>{ for(let i=10;i<c.length-4;i+=ri<4?6:9){ const a=c[i-1],b=c[i], l=Math.hypot(b[0]-a[0],b[1]-a[1])||1, s=i%12<6?1:-1, x=Math.round(b[0]-(b[1]-a[1])/l*s*3.6), z=Math.round(b[1]+(b[0]-a[0])/l*s*3.6), q=T.at(x,z); if(Math.hypot(x,z)<30||q.f&~32||Math.abs(q.h-b[2])>2.2||P.get(x,q.h+1,z)!==undefined) continue; lamp(P,x,q.h,z); } });
}
export function stone(P,x,y,z){ for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) P.put(x+a,y,z+b,B.stonebrick); for(let k=1;k<=4;k++) P.put(x,y+k,z,0); P.put(x,y+1,z,B.waystone); }
