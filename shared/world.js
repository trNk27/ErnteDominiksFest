/* Welt: deterministisch aus dem Samen, chunkweise erst bei Bedarf erzeugt. Laeuft im
   Browser und auf dem Server gleich. Zelle = floor(x),floor(y),floor(z).
   *** GERUEST — gehoert dem Welt-Auftrag. Die oeffentliche Form unten bleibt. *** */
import {B,BLOCKS,isSolid,isOpaque} from './data/blocks.js';
export const CS=16, H=96, SEA=24, HALF=256;           // Welt: -256..255 in x und z
const ck=(cx,cz)=>(cx+64)*1024+(cz+64);
export class World{
  constructor(seed=1){
    this.seed=seed; this.chunks=new Map(); this.edits=new Map(); this.listeners=new Set();
    const Y=SEA+2;
    // Feste Orte. {x,y,z}: y ist die Standhoehe.
    this.poi={
      spawn:{x:.5,y:Y,z:8.5}, fest:{x:0,z:0,r:26},
      manni:{x:-6.5,y:Y,z:0.5}, counter:{x:.5,y:Y,z:-2.5},
      queue:[0,1,2,3].map(i=>({x:-2.5+i*2,y:Y,z:-5.5})),      // Kundenplaetze an der Theke
      customerPath:[{x:0,y:Y,z:-24}],                         // von hier kommen sie
      jannes:[{id:'j1',x:14.5,y:Y,z:4.5,give:'pancake'}],
      waystones:[{id:'fest',nm:'Festplatz',x:6,y:Y,z:6}],
      bosses:[{kind:'boss_ice',x:0,y:Y,z:-200,r:14},{kind:'boss_sand',x:200,y:Y,z:0,r:14},{kind:'boss_swamp',x:0,y:Y,z:200,r:14},{kind:'boss_ash',x:-200,y:Y,z:0,r:14}],
      shrine:null, chests:[], villages:[], guards:[],         // guards: Tempelwachen {x,y,z,floor}
    };
  }
  gen(cx,cz){                                                // -> Uint8Array [y*256+z*16+x]
    const a=new Uint8Array(CS*CS*H);
    for(let y=0;y<=SEA+1;y++) a.fill(y===0?B.bedrock:y<SEA-1?B.stone:y<=SEA?B.dirt:B.grass,y*256,y*256+256);
    return a;
  }
  chunk(cx,cz){
    const k=ck(cx,cz); let c=this.chunks.get(k);
    if(!c){ c=this.gen(cx,cz); const e=this.edits.get(k); if(e) for(const [i,n] of e) c[i]=n; this.chunks.set(k,c); }
    return c;
  }
  get(x,y,z){
    x=Math.floor(x);y=Math.floor(y);z=Math.floor(z);
    if(y<0) return B.bedrock; if(y>=H) return 0;
    if(x<-HALF||x>=HALF||z<-HALF||z>=HALF) return B.bedrock;
    return this.chunk(x>>4,z>>4)[y*256+(z&15)*16+(x&15)];
  }
  block(x,y,z){ return BLOCKS[this.get(x,y,z)]; }
  set(x,y,z,n){
    x=Math.floor(x);y=Math.floor(y);z=Math.floor(z);
    if(y<1||y>=H||x<-HALF||x>=HALF||z<-HALF||z>=HALF) return false;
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
  biomeAt(x,z){ return Math.max(Math.abs(x),Math.abs(z))<130?'tal':Math.abs(z)>=Math.abs(x)?(z<0?'schnee':'sumpf'):x>0?'wueste':'glut'; }
  exportEdits(){ return [...this.edits].map(([k,m])=>[k,[...m].flat()]); }
  importEdits(d){ for(const [k,f] of d||[]){ const m=new Map(); for(let i=0;i<f.length;i+=2) m.set(f[i],f[i+1]); this.edits.set(k,m); this.chunks.delete(k); } }
}
export const BIOMES={tal:{nm:'Grünes Tal'},schnee:{nm:'Frostkamm'},wueste:{nm:'Dominikwüste'},sumpf:{nm:'Glibbersumpf'},glut:{nm:'Glutlande'}};
// Mit jeder Ruf-Stufe waechst der Festplatz: Liste [x,y,z,blockId], die die Simulation setzt.
export function festUpgrade(world,level){ return []; }
