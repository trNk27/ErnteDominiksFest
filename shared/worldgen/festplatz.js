/* Der Festplatz: der bescheidene Anfang (base) und was jede Ruf-Stufe dazustellt (upgrade).
   G ist der Bodenblock, gestanden wird auf Y=G+1. Frei bleiben immer: der Kundenweg im Norden
   (|x|<=3, z<=-5), die Kueche (|x|<=5, z -3..2), Mannis Stand, das Feld, die Startwiese im Sueden. */
import {B} from '../data/blocks.js';
import {PLAZA} from './layout.js';
import {hash} from './noise.js';
import {disc,lamp,garland} from './build.js';
import {stone} from './structures.js';
import {F_ROAD} from './terrain.js';
const G=PLAZA.y, Y=G+1;
const c=(x,y,z)=>({x:x+.5,y,z:z+.5});
export function base(P,T,poi){
  // Pflaster: Kreis mit Muster, nach aussen brockt es in die Wiese aus
  disc(19,(x,z,d)=>{ const n=hash(x,z,41); if(d>13.5+n*2.2) return; P.put(x,G,z,Math.abs(d-9)<.5||Math.abs(d-13)<.45?B.stonebrick:n<.1?B.cobble:n<.16?B.mosscobble:B.path); });
  // Die Bude: Theke im Norden, Kueche im Sueden, gestreiftes Dach
  for(let x=-5;x<=5;x++) for(let z=-3;z<=1;z++) P.put(x,G,z,B.plank);
  for(let x=-4;x<=4;x++) P.put(x,Y,-4,B.counter);
  for(const [x,z] of [[-5,-4],[5,-4],[-5,1],[5,1]]) for(let k=0;k<4;k++) P.put(x,Y+k,z,B.log);
  for(let x=-6;x<=6;x++){ for(let z=-5;z<=2;z++) P.put(x,Y+(z===-5||z===2?3:4),z,B.awning); }
  for(let x=-4;x<=4;x++) P.put(x,Y+3,-4,x%4?B.bunting:B.lantern); P.put(-3,Y+3,1,B.lantern); P.put(3,Y+3,1,B.lantern);
  P.put(4,Y,-1,B.pot); P.put(4,Y,0,B.crate); P.put(-4,Y,-1,B.barrel); P.put(-4,Y,0,B.crate); P.put(-4,Y+1,0,B.lantern);
  P.put(-5,Y,-2,B.crate); P.put(5,Y,-2,B.barrel); P.put(5,Y,2,B.hay); P.put(6,Y,1,B.hay); P.put(6,Y+1,1,B.hay);
  // Klappstuhl-Ecke: ein Tisch, zwei Hocker
  P.put(-8,Y,-7,B.table); P.put(-9,Y,-7,B.stool); P.put(-7,Y,-7,B.stool);
  // Mannis Marktstand im Westen, offen nach Osten
  const mx=-17,mz=2; for(let x=-3;x<=2;x++) for(let z=-2;z<=2;z++) P.put(mx+x,G,mz+z,B.plank);
  for(const [x,z] of [[-3,-2],[2,-2],[-3,2],[2,2]]) for(let k=0;k<4;k++) P.put(mx+x,Y+k,mz+z,B.log);
  for(let z=-2;z<=2;z++) for(let k=0;k<4;k++) P.put(mx-3,Y+k,mz+z,Math.abs(z)===2?B.log:B.plank);
  for(let x=-4;x<=3;x++) for(let z=-3;z<=3;z++) P.put(mx+x,Y+(x===3?3:4),mz+z,z&1?B.clothg:B.clothw);
  for(const z of [-2,-1,2]) if(Math.abs(z)<2) P.put(mx+2,Y,mz+z,B.crate); P.put(mx+2,Y,mz+1,B.crate); P.put(mx-2,Y,mz-1,B.barrel); P.put(mx-2,Y+1,mz-1,B.barrel); P.put(mx-2,Y,mz+1,B.crate); P.put(mx-2,Y+1,mz+1,B.crate); P.put(mx,Y+3,mz-1,B.lantern);
  for(const z of [-4,4]) P.put(mx+1,Y,mz+z,B.barrel);
  // Feld im Osten mit Wasserrinne, ein paar Pflanzen stehen schon
  for(let x=0;x<=8;x++) for(let z=0;z<=8;z++){ const X=12+x,Z=4+z, e=x===0||x===8||z===0||z===8; if(e){ if(!(x===0&&(z===4||z===3))) P.put(X,Y,Z,B.fence); P.put(X,G,Z,B.path); continue; }
    if(x===4){ P.put(X,G,Z,B.water); P.put(X,G-1,Z,B.dirt); continue; } P.put(X,G,Z,B.farm);
    const v=x<4?(z<4?'dominik':'tomato'):(z<4?'wheat':null), h=hash(x,z,55); if(v&&h<.8) P.put(X,Y,Z,B['c_'+v+(h<.42?'':h<.6?'1':'0')]); }
  P.put(17,Y,10,B.scare); P.put(12,Y,7,B.flag); P.put(12,Y,8,0);
  stone(P,-8,G,8);
  // Wegweiser-Laternen am Nordweg
  for(const z of [-13,-20,-27]){ lamp(P,-5,G,z); lamp(P,5,G,z); }
  for(const [x,z] of [[-8,12],[8,12],[-13,-9],[13,-8]]) lamp(P,x,G,z);
  // Blumenbeete
  for(let i=0;i<150;i++){ const a=hash(i,1,61)*6.283,r=16+hash(i,2,61)*11,x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r); if(Math.abs(x)<4||Math.abs(z+3)<4||P.get(x,G,z)!==undefined||P.get(x,Y,z)!==undefined||T.at(x,z).f&F_ROAD) continue; P.put(x,Y,z,[B.redflower,B.blueflower,B.tulip,B.flower][(Math.floor(a*2.6))&3]); }
  Object.assign(poi,{
    spawn:{x:2.5,y:Y,z:14.5}, fest:{x:0,z:0,r:26}, counter:c(0,Y,-3),
    queue:[-4,-2,0,2,4].map(x=>c(x,Y,-6)),
    manni:c(mx+.5-.5,Y,mz), farm:{x0:13,z0:5,x1:19,z1:11,y:Y}, pot:{x:4,y:Y,z:-1},
  });
  poi.waystones.push({id:'fest',nm:'Festplatz',...c(-8,Y,8)});
  // Kunden kommen den Nordweg herunter
  const line=T.roadLines[0].filter(p=>p[1]<-10&&p[1]>-62).reverse(); poi.customerPath=[...line.filter((_,i)=>i%2===0).map(p=>({x:Math.round(p[0])+.5,y:T.h(Math.round(p[0]),Math.round(p[1]))+1,z:Math.round(p[1])+.5})),{x:.5,y:Y,z:-9.5}];
}
const pave=(p,r0,r1,skip)=>disc(r1,(x,z,d)=>{ if(d<r0||skip&&skip(x,z)) return; p(x,G,z,hash(x,z,41)<.12?B.cobble:B.path); });
const beer=(p,x,z)=>{ for(let i=0;i<4;i++){ p(x+i,Y,z,B.table); p(x+i,Y,z-1,B.stool); p(x+i,Y,z+1,B.stool); } };
const arch=(p,z,w,h,ids)=>{ for(const s of [-1,1]) for(let k=0;k<h;k++) for(let a=0;a<2;a++) p(s*(w+a),Y+k,z,k===0?B.stonebrick:ids[k%ids.length]); for(let x=-w-1;x<=w+1;x++){ const y=Y+h+Math.round(Math.cos(x/(w+1)*1.5)*2); p(x,y,z,ids[Math.abs(x)%ids.length]); p(x,y+1,z,B.fairy); } };
const mast=(p,x,z,h,top=B.lantern)=>{ for(let k=0;k<h;k++) p(x,Y+k,z,B.fence); p(x,Y+h,z,top); };
const line=(p,x0,z0,x1,z1,h,id)=>garland({put:p},x0,Y+h,z0,x1,Y+h,z1,id,1.6);
const STEP={
  2(p){ // Imbiss: Wimpel rund um die Bude, erste Tische
    for(const [x,z] of [[-9,-9],[9,-9],[-9,5],[9,5]]) mast(p,x,z,5); line(p,-9,-9,9,-9,5,B.bunting); line(p,-9,5,-5,1,4,B.bunting); line(p,9,5,5,1,4,B.bunting); line(p,-9,-9,-9,5,5,B.bunting); line(p,9,-9,9,5,5,B.bunting);
    p(8,Y,-7,B.table); p(7,Y,-7,B.stool); p(9,Y,-7,B.stool); p(-12,Y,-6,B.barrel); },
  3(p){ // Geheimtipp: Biergarten im Nordosten
    pave(p,13,20,(x,z)=>!(x>4&&z<-6)); for(const [x,z] of [[8,-12],[14,-12],[8,-16]]) beer(p,x,z); mast(p,13,-14,5); mast(p,7,-19,5); mast(p,19,-10,5); line(p,13,-14,7,-19,5,B.fairy); line(p,13,-14,19,-10,5,B.fairy); p(19,Y,-13,B.barrel); p(19,Y+1,-13,B.barrel); p(19,Y,-14,B.barrel); },
  4(p){ // Stammlokal: Getraenkestand, Laternenreihe, Fahnen am Weg
    for(let x=17;x<=23;x++) for(let z=-5;z<=-1;z++) p(x,G,z,B.stage); for(const [x,z] of [[17,-5],[23,-5],[17,-1],[23,-1]]) for(let k=0;k<3;k++) p(x,Y+k,z,B.birchlog); for(let x=16;x<=24;x++) for(let z=-6;z<=0;z++) p(x,Y+3+(z>-6&&z<0?1:0),z,x&1?B.clothb:B.clothw); for(let z=-4;z<=-2;z++) p(17,Y,z,B.barrel); for(let x=19;x<=22;x+=1){ p(x,Y,-5,B.barrel); p(x,Y+1,-5,B.barrel); } p(20,Y+3,-3,B.lantern);
    for(const z of [-10,-17,-24]) for(const s of [-1,1]){ for(let k=0;k<4;k++) p(s*6,Y+k,z,B.fence); p(s*6,Y+4,z,s>0?B.clothr:B.clothy); p(s*7,Y+4,z,s>0?B.clothr:B.clothy); p(s*7,Y+3,z,B.banner); } },
  5(p){ // Gasthaus: Torbogen am Eingang, zweite Buehnenlampe, gepflasterter Westen
    arch(p,-29,6,7,[B.redwood,B.clothw]); for(const s of [-1,1]) p(s*8,Y,-29,B.firebowl); pave(p,13,21,(x,z)=>!(x<-4&&z>7)); pave(p,13,21,(x,z)=>!(x<-6&&z<-5));
    beer(p,-14,-13); beer(p,-12,-17); mast(p,-15,-11,5); mast(p,-9,-19,5); mast(p,-17,-16,5); line(p,-15,-11,-9,-19,5,B.fairy); line(p,-15,-11,-17,-16,5,B.fairy); },
  6(p){ // Feinschmecker: die Buehne im Suedwesten
    for(let x=-27;x<=-18;x++) for(let z=10;z<=20;z++){ p(x,Y,z,x===-18||z===10||z===20?B.redwood:B.stage); if(x===-27) for(let k=1;k<=6;k++) p(x,Y+k,z,(z+k)&1?B.clothr:k>4?B.clothy:B.clothr); } for(const z of [10,20]){ for(let k=1;k<=6;k++) p(-19,Y+k,z,B.fence); for(let k=1;k<=3;k++){ p(-20,Y+k,z,B.speaker); } }
    for(let x=-27;x<=-18;x++) for(let z=10;z<=20;z++) if((x+z)%2===0||x===-18) p(x,Y+7,z,x===-18?B.clothy:B.clothr); for(let z=11;z<=19;z++) p(-19,Y+6,z,B.fairy); for(const z of [13,17]) p(-17,Y,z,B.stage); },
  7(p){ // Dorfgespraech: Tanzboden vor der Buehne
    for(let x=-15;x<=-9;x++) for(let z=12;z<=18;z++) p(x,G,z,x===-15||x===-9||z===12||z===18?B.stonebrick:B.dance); for(const [x,z] of [[-16,11],[-8,19],[-16,19]]) mast(p,x,z,6); line(p,-16,11,-8,19,6,B.fairy); line(p,-16,19,-16,11,6,B.bunting); line(p,-16,19,-8,19,6,B.bunting); },
  8(p){ // Sternekueche: Glockenturm im Suedosten
    const X=20,Z=20; for(let k=0;k<=17;k++) for(let x=-3;x<=3;x++) for(let z=-3;z<=3;z++){ const m=Math.max(Math.abs(x),Math.abs(z)), e=Math.abs(x)===3&&Math.abs(z)===3; if(k===0) p(X+x,G,Z+z,B.stonebrick); if(m===3) p(X+x,Y+k,Z+z,e?B.stonebrick:k<1?B.cobble:k>13?(k===17?B.log:0):k%5===2&&(x===0||z===0)?B.glass:k%5===4?B.log:(x+z+k)%4===0?B.timberx:B.timber); }
    for(let k=0;k<3;k++) p(X-3,Y+k,Z,k<2?0:B.log); const rg=[[-2,-2],[-1,-2],[0,-2],[1,-2],[2,-2],[2,-1],[2,0],[2,1],[2,2],[1,2],[0,2],[-1,2],[-2,2],[-2,1],[-2,0],[-2,-1]]; for(let i=0;i<14;i++){ const [a,b]=rg[(i+1)%16]; p(X+a,Y+i,Z+b,B.plank); } for(let x=-2;x<=2;x++) for(let z=-2;z<=2;z++) if(!(rg.slice(5,15).some(([a,b])=>a===x&&b===z))) p(X+x,Y+13,Z+z,B.plank); p(X,Y+16,Z,B.goldblock); p(X,Y+17,Z,B.log);
    for(let i=0;i<5;i++) for(let x=-4+i;x<=4-i;x++) for(let z=-4+i;z<=4-i;z++) if(Math.max(Math.abs(x),Math.abs(z))>=3-i) p(X+x,Y+18+i,Z+z,B.roof); p(X,Y+23,Z,B.goldblock); p(X,Y+24,Z,B.banner); for(const [a,b] of [[-4,0],[4,0],[0,-4],[0,4]]) p(X+a,Y+17,Z+b,B.lantern); },
  9(p){ // Legende: Riesenrad im Nordosten
    const X=22,Z=-23,R=9,cy=Y+11; for(const s of [-2,2]){ for(let k=0;k<=11;k++) for(const a of [-1,1]) p(X+a*Math.round((11-k)*.45),Y+k,Z+s,B.redwood); } for(let z=-2;z<=2;z++) p(X,cy,Z+z,B.goldblock);
    for(let i=0;i<72;i++){ const w=i/72*6.283,x=Math.round(Math.cos(w)*R),y=Math.round(Math.sin(w)*R); p(X+x,cy+y,Z,i%6<3?B.clothr:B.clothw); } for(let i=0;i<8;i++){ const w=i/8*6.283; for(let r=1;r<R;r++) p(X+Math.round(Math.cos(w)*r),cy+Math.round(Math.sin(w)*r),Z,r%2?B.fence:B.fairy); }
    const col=[B.clothr,B.clothy,B.clothg,B.clothb]; for(let i=0;i<8;i++){ const w=(i+.5)/8*6.283,x=X+Math.round(Math.cos(w)*(R+1)),y=cy+Math.round(Math.sin(w)*(R+1)); if(y<Y+2) continue; for(const s of [-1,1]){ p(x,y-1,Z+s,col[i&3]); p(x,y,Z+s,B.lantern); p(x,y+1,Z+s,col[i&3]); } } for(let x=-4;x<=4;x++) for(let z=-4;z<=4;z++) p(X+x,G,Z+z,B.stonebrick); },
  10(p){ // Das Fest: goldener Dominik, Ballone, Lichterbahnen
    const X=0,Z=24; for(let k=0;k<3;k++) disc(3.6-k,(x,z)=>p(X+x-0,Y+k,Z+z,k===2?B.goldblock:B.stonebrick)); for(let x=-3;x<=3;x++) for(let y=-3;y<=3;y++) for(let z=-3;z<=3;z++){ const d=x*x+y*y+z*z; if(d<=10.5) p(X+x,Y+7+y,Z+z,z===-3&&y===1&&Math.abs(x)===1?B.obsidian:z===-3&&y===-1&&Math.abs(x)<2?B.obsidian:B.goldblock); } p(X,Y+11,Z,B.log); for(const s of [-1,1]) for(let k=1;k<4;k++) p(X+s*k,Y+11+(k===2?1:0),Z,B.leaf);
    for(const [bx,bz,by,c1] of [[-24,-22,22,B.clothr],[26,4,27,B.clothb],[-8,30,25,B.clothy]]){ for(let y=-5;y<=5;y++){ const r=y<-1?4.6+(y+1)*.75:Math.sqrt(Math.max(0,22-y*y*.8)); disc(r,(x,z,d)=>{ if(d>r-1.4||y===5) p(bx+x,Y+by+y,bz+z,Math.floor((Math.atan2(z,x)+3.15)/.786)&1?c1:B.clothw); }); } for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) for(let k=6;k<=8;k++) p(bx+a,Y+by-k,bz+b,B.fence); for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ p(bx+a,Y+by-10,bz+b,B.hay); if(a||b) p(bx+a,Y+by-9,bz+b,B.hay); } p(bx,Y+by-8,bz,B.firebowl); }
    for(const z of [-12,-19,-26]) arch(p,z,8,7,[B.goldblock,B.clothr,B.clothy]); for(let i=0;i<16;i++){ const w=i/16*6.283,x=Math.round(Math.cos(w)*27),z=Math.round(Math.sin(w)*27); if(Math.abs(x)<9&&z<0||Math.abs(z)<6||(x>8&&z<0)) continue; p(x,Y,z,B.firebowl); } },
};
export function upgrade(world,level){
  const out=[], seen=new Map(), f=STEP[level]; if(!f) return out;
  const keep=(x,y,z)=>{ if(y<=G) return x>=12&&x<=20&&z>=4&&z<=12; if(y>Y+2) return false;                  // unterhalb Kopfhoehe bleiben Wege und Plaetze frei
    return Math.abs(x)<=3&&z<=-5||Math.abs(x)<=5&&z>=-7&&z<=2||Math.abs(x)<=3&&z>2&&z<19||x>=-20&&x<=-12&&z>=-1&&z<=5||x>=12&&x<=20&&z>=4&&z<=12||Math.abs(z+3)<=2&&x>20&&level!==4||x<=-9&&Math.abs(z+8)<=1&&z>-10||Math.abs(x+8)<=1&&Math.abs(z-8)<=1; };
  f((x,y,z,id)=>{ if(y<1||y>94||keep(x,y,z)) return; seen.set(x+','+y+','+z,[x,y,z,id]); });
  for(const e of seen.values()){ const n=world.get(e[0],e[1],e[2]); if(n!==e[3]&&!BLOCKUSE(n)) out.push(e); }
  return out;
}
import {BLOCKS} from '../data/blocks.js';
const BLOCKUSE=n=>!!BLOCKS[n].use;                              // Stationen und Truhen der Spieler nie ueberbauen
