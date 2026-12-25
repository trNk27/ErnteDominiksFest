/* Felder: Wachstum in drei Stufen, Giessen, Ernten mit Nachpflanzen, Vogelscheuchen.
   C->S plant{x,y,z,item} harvest{x,y,z} water{x,y,z} · S->C wet{l:[[x,y,z]…]} · plantNo{item}
   Ereignisse: 'harvest'{item,n,pid,x,y,z} 'plant'{item,pid}
   API: ripeNear(x,y,z,r) · scareNear(x,z) · steal(cell) */
import {BLOCKS,B} from '../data/blocks.js'; import {ITEMS} from '../data/items.js'; import {int} from './sim.js';
const GROW={dominik:100,mushroom:90,tomato:130,wheat:90,corn:140,pepper:170,berry:170,chili:180,lotus:180};   // s bis reif, trocken
const REGROW=[500,900], SCARE_R=8;
const key=(x,y,z)=>x+','+y+','+z;
export const cropOf=n=>{ const m=/^c_([a-z]+)[01]?$/.exec(BLOCKS[n]?.id); return m&&m[1]; };
const near=(p,x,y,z,r=7)=>Math.hypot(p.x-x-.5,p.y+1-y,p.z-z-.5)<=r;
const cell=m=>int(m.x,-256,255)&&int(m.y,1,95)&&int(m.z,-256,255);
export default ()=>({name:'crops',
  init(sim){ this.sim=sim; this.c=new Map(); this.wild=[]; this.scares=new Map(); this.t=0;
    sim.listen('block',e=>this.block(e)); },
  block({x,y,z,n,old}){ const k=key(x,y,z);
    if(cropOf(n)) this.c.set(k,{x,y,z,t:0,w:cropOf(old)?this.c.get(k)?.w||0:0}); else if(cropOf(old)) this.c.delete(k);
    if(n===B.scare) this.scares.set(k,[x,y,z]); else if(old===B.scare) this.scares.delete(k); },
  ripeNear(x,y,z,r){ let b=null,bd=r; for(const c of this.c.values()){ if(!BLOCKS[this.sim.world.get(c.x,c.y,c.z)].ripe) continue; const d=Math.hypot(c.x+.5-x,c.y-y,c.z+.5-z); if(d<bd&&!this.scareNear(c.x,c.z)){ bd=d; b=c; } } return b; },
  scareNear(x,z,r=SCARE_R){ for(const s of this.scares.values()) if(Math.hypot(s[0]-x,s[2]-z)<r) return s; return null; },
  // Der Klau-Benni nimmt die Frucht, die Pflanze faengt von vorn an.
  steal(c){ const n=this.sim.world.get(c.x,c.y,c.z), b=BLOCKS[n]; if(!b.ripe) return null; this.sim.setBlock(c.x,c.y,c.z,B[b.id+'0']||0); return b.drop; },
  harvest(p,x,y,z){
    const {sim}=this,w=sim.world,n=w.get(x,y,z),b=BLOCKS[n]; if(!b.ripe) return 0;
    const own=w.get(x,y-1,z)===B.farm&&B[b.id+'0'], luck=p?.luck?1:0;
    const c=(own?2:1)+(Math.random()<.45+luck*.4?1:0)+luck; sim.sys.drops.mute=true; sim.setBlock(x,y,z,own||0,p?.pid??null); sim.sys.drops.mute=false;
    if(!own&&this.wild.length<500) this.wild.push([x,y,z,n,sim.time+REGROW[0]+Math.random()*(REGROW[1]-REGROW[0])]);
    sim.sys.drops.spawn(b.drop,c,x+.5,y+.35,z+.5); if(Math.random()<(own?.35:.75)) sim.sys.drops.spawn(b.ripe,1,x+.5,y+.35,z+.5);
    sim.emit('harvest',{item:b.drop,n:c,pid:p?.pid,x,y,z}); return c;
  },
  on:{
    plant(p,m){ const b=ITEMS[m.item]?.seed, w=this.sim.world; if(!cell(m)||!b) return;
      if(!near(p,m.x,m.y,m.z,8)||w.get(m.x,m.y,m.z)!==0||w.get(m.x,m.y-1,m.z)!==B.farm) return this.sim.send(p.pid,{t:'plantNo',item:m.item});
      this.sim.setBlock(m.x,m.y,m.z,B[b],p.pid); this.sim.emit('plant',{item:m.item,pid:p.pid}); },
    harvest(p,m){ if(!cell(m)||!near(p,m.x,m.y,m.z)) return; const r=ITEMS[p.held]?.sickle||0;
      for(let a=-r;a<=r;a++) for(let c=-r;c<=r;c++) for(let h=r?-1:0;h<=(r?1:0);h++) this.harvest(p,m.x+a,m.y+h,m.z+c); },
    water(p,m){ if(!cell(m)||!near(p,m.x,m.y,m.z,8)||!ITEMS[p.held]?.water) return; const r=ITEMS[p.held].water, l=[];
      for(const c of this.c.values()) if(Math.abs(c.x-m.x)<=r&&Math.abs(c.z-m.z)<=r&&Math.abs(c.y-m.y)<=2){ c.w=240; l.push([c.x,c.y,c.z]); }
      if(l.length) this.sim.broadcast({t:'wet',l}); }
  },
  tick(dt){ this.t+=dt; if(this.t<1) return; const e=this.t, {sim}=this,w=sim.world; this.t=0;
    for(const c of [...this.c.values()]){ const n=w.get(c.x,c.y,c.z), b=BLOCKS[n], id=cropOf(n); if(!b.crop) continue;
      c.t+=e*(c.w>0?2:1); c.w=Math.max(0,c.w-e); if(c.t>=GROW[id]/2) sim.setBlock(c.x,c.y,c.z,B[b.crop]); }
    for(let i=this.wild.length-1;i>=0;i--){ const [x,y,z,n,t]=this.wild[i]; if(sim.time<t) continue;
      if([...sim.players.values()].some(p=>Math.hypot(p.x-x,p.z-z)<14)) continue;
      this.wild.splice(i,1); if(w.get(x,y,z)===0&&w.solid(x,y-1,z)&&w.get(x,y-1,z)!==B.farm) sim.setBlock(x,y,z,n); } },
  snapshot(){ return {wet:[...this.c.values()].filter(c=>c.w>0).map(c=>[c.x,c.y,c.z])}; },
  save(){ return {c:[...this.c.values()].map(c=>[c.x,c.y,c.z,Math.round(c.t),Math.round(c.w)]),w:this.wild.map(e=>[...e.slice(0,4),Math.round(e[4])]),s:[...this.scares.values()]}; },
  load(d){ for(const [x,y,z,t,w] of d.c||[]) this.c.set(key(x,y,z),{x,y,z,t,w}); this.wild=d.w||[]; for(const s of d.s||[]) this.scares.set(key(...s),s); },
});
