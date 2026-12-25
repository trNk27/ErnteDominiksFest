/* Welt: deterministisch aus dem Samen, chunkweise erst bei Bedarf erzeugt. Laeuft im
   Browser und auf dem Server gleich. Zelle = floor(x),floor(y),floor(z).
   Wie das Land entsteht, steht in worldgen/ (layout = der Plan der Insel). */
import {B,BLOCKS,isSolid,isOpaque} from './data/blocks.js';
import {Terrain,BIO} from './worldgen/terrain.js';
import {Plan} from './worldgen/build.js';
import {generate} from './worldgen/gen.js';
import {villages,pagoda,arenas,landmarks,roadside} from './worldgen/structures.js';
import {base,upgrade} from './worldgen/festplatz.js';
export const CS=16, H=96, SEA=24, HALF=256;           // Welt: -256..255 in x und z
const ck=(cx,cz)=>(cx+64)*1024+(cz+64);
// Gelaende und Bauplan haengen nur am Samen; Client-Welt, Simulation und Tests teilen sie sich.
const shared=new Map();
function land(seed){
  let l=shared.get(seed); if(l) return l;
  const T=new Terrain(seed), P=new Plan(), poi={spawn:null,fest:null,manni:null,counter:null,queue:[],customerPath:[],jannes:[],waystones:[],bosses:[],shrine:null,chests:[],villages:[],guards:[],landmarks:[]};
  base(P,T,poi); villages(P,T,poi); pagoda(P,T,poi); arenas(P,T,poi); landmarks(P,T,poi); roadside(P,T,poi);
  if(shared.size>2) shared.delete(shared.keys().next().value);
  shared.set(seed,l={T,P,poi}); return l;
}
export class World{
  constructor(seed=1){
    this.seed=seed; this.chunks=new Map(); this.edits=new Map(); this.listeners=new Set();
    const l=land(seed); this.terrain=l.T; this.plan=l.P;
    /* Feste Orte, {x,y,z}: y ist die Standhoehe, x/z Zellenmitte.
       spawn · fest{x,z,r} · manni · counter (Kueche) · queue[] · customerPath[] in Laufrichtung · farm{x0,z0,x1,z1,y} · pot ·
       jannes[{id,nm,give}] · waystones[{id,nm}] · bosses[{kind,nm,r}] · shrine · guards[{floor}] · villages[{id,nm,r}] ·
       chests[{x,y,z,loot}] (Blockzelle) · pagoda · landmarks[{id,nm}] */
    this.poi=structuredClone(l.poi);
  }
  gen(cx,cz){ return generate(this.terrain,this.plan,cx,cz); }   // -> Uint8Array [y*256+z*16+x]
  chunk(cx,cz){
    const k=ck(cx,cz); let c=this.chunks.get(k);
    if(!c){ c=this.gen(cx,cz); const e=this.edits.get(k); if(e) for(const [i,n] of e) c[i]=n; this.chunks.set(k,c); }
    return c;
  }
  get(x,y,z){
    x=Math.floor(x);y=Math.floor(y);z=Math.floor(z);
    if(y<0) return B.bedrock; if(y>=H) return 0;
    if(!(x>=-HALF&&x<HALF&&z>=-HALF&&z<HALF)) return B.bedrock;
    return this.chunk(x>>4,z>>4)[y*256+(z&15)*16+(x&15)];
  }
  block(x,y,z){ return BLOCKS[this.get(x,y,z)]; }
  set(x,y,z,n){
    x=Math.floor(x);y=Math.floor(y);z=Math.floor(z);
    if(!(y>=1&&y<H&&x>=-HALF&&x<HALF&&z>=-HALF&&z<HALF)) return false;
    const cx=x>>4,cz=z>>4,k=ck(cx,cz),i=y*256+(z&15)*16+(x&15);
    const c=this.chunk(cx,cz), old=c[i]; if(old===n) return false;
    c[i]=n; (this.edits.get(k)||this.edits.set(k,new Map()).get(k)).set(i,n);
    for(const f of this.listeners) f(x,y,z,n,old);
    return true;
  }
  solid(x,y,z){ return isSolid(this.get(x,y,z)); }
  opaque(x,y,z){ return isOpaque(this.get(x,y,z)); }
  water(x,y,z){ return this.get(x,y,z)===B.water; }
  // Standhoehe: erste freie Zelle ueber festem Grund (von oben gesucht).
  surfaceY(x,z){ for(let y=H-1;y>0;y--) if(this.solid(x,y-1,z)) return y; return 1; }
  // Standhoehe auf dem gewachsenen Boden, ohne Baeume, Daecher, Aenderungen; erzeugt keinen Chunk.
  groundY(x,z){ x=Math.floor(x); z=Math.floor(z); return x>=-HALF&&x<HALF&&z>=-HALF&&z<HALF?this.terrain.h(x,z)+1:1; }
  biomeAt(x,z){ x=Math.floor(x); z=Math.floor(z); return x>=-HALF&&x<HALF&&z>=-HALF&&z<HALF?BIO[this.terrain.at(x,z).b]:BIO[this.terrain.base(x,z).b]; }
  exportEdits(){ return [...this.edits].map(([k,m])=>[k,[...m].flat()]); }
  importEdits(d){ for(const [k,f] of d||[]){ const m=new Map(); for(let i=0;i<f.length;i+=2) m.set(f[i],f[i+1]); this.edits.set(k,m); this.chunks.delete(k); } }
}
export const BIOMES={tal:{nm:'Grünes Tal'},schnee:{nm:'Frostkamm'},wueste:{nm:'Dominikwüste'},sumpf:{nm:'Glibbersumpf'},glut:{nm:'Glutlande'}};
// Mit jeder Ruf-Stufe waechst der Festplatz: Liste [x,y,z,blockId], die die Simulation setzt.
export const festUpgrade=(world,level)=>upgrade(world,level);
