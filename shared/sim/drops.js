/* Liegende Gegenstaende. Die Simulation weiss, wo etwas liegt und wer es zuerst nimmt.
   S->C drop{id,item,n,q,x,y,z,vx,vy,vz,by} · dropN{id,n} · dropGone{id,pid,item,n,q}
   C->S dropNew{item,n,q,x,y,z,vx,vy,vz} · dropTake{id,n}
   API: spawn(item,n,x,y,z,{vx,vy,vz,q,by}) -> id · near(x,y,z,r,filter) · remove(id,pid) */
import {BLOCKS,B} from '../data/blocks.js'; import {ITEMS} from '../data/items.js';
import {num,int} from './sim.js'; import {solidN} from './phys.js';
const CAP=260, LIFE=420, r2=v=>Math.round(v*100)/100;
// Fuer Browser und Server gleich: faellt, rutscht aus, bleibt liegen, schwimmt auf Wasser.
export function stepDrop(w,d,dt){
  if(d.rest) return; const wet=w.get(d.x,d.y,d.z)===B.water;
  d.vy=wet?Math.min(1.2,d.vy+14*dt):Math.max(-18,d.vy-20*dt);
  if(wet&&w.get(d.x,d.y+.3,d.z)!==B.water) d.vy=Math.min(d.vy,0);
  for(const [a,v] of [['x','vx'],['z','vz'],['y','vy']]){ const o=d[a]; d[a]+=d[v]*dt; if(solidN(w.get(d.x,d.y,d.z))){ d[a]=o;
    if(a==='y'){ if(d.vy<-5) d.vy*=-.3; else if(d.vy<=0){ d.vy=0; d.y=Math.floor(d.y+.001)+.02; if(Math.hypot(d.vx,d.vz)<.3) d.rest=true; } else d.vy=0; d.vx*=.5; d.vz*=.5; } else d[v]*=-.3; } }
  const f=Math.exp(-dt*(wet?3:1.2)); d.vx*=f; d.vz*=f;
}
export default ()=>({name:'drops',
  init(sim){ this.sim=sim; this.m=new Map(); this.next=1; this.wake=0;
    sim.listen('block',e=>this.dug(e)); },
  spawn(item,n,x,y,z,{vx=(Math.random()-.5)*2.4,vy=3.2,vz=(Math.random()-.5)*2.4,q,by=0}={}){
    if(!ITEMS[item]?.nm||!(n>0)) return 0; n=Math.min(999,Math.floor(n));
    if(!by) for(const d of this.m.values()) if(d.item===item&&d.q===q&&d.n<64&&Math.abs(d.x-x)<1.3&&Math.abs(d.y-y)<1.6&&Math.abs(d.z-z)<1.3){ d.n+=n; d.age=0; this.sim.broadcast({t:'dropN',id:d.id,n:d.n}); return d.id; }
    if(this.m.size>=CAP) this.remove(this.m.keys().next().value);
    const id=this.next++, d={id,item,n,...(q?{q}:{}),x:r2(x),y:r2(y),z:r2(z),vx:r2(vx),vy:r2(vy),vz:r2(vz),by}; this.sim.broadcast({t:'drop',...d}); d.age=0; this.m.set(id,d); this.sim.dirty(); return id;
  },
  remove(id,pid=0){ const d=this.m.get(id); if(!d) return null; this.m.delete(id); this.sim.broadcast({t:'dropGone',id,pid,item:d.item,n:d.n,q:d.q}); return d; },
  near(x,y,z,r,f){ let b=null,bd=r; for(const d of this.m.values()) if(!f||f(d)){ const e=Math.hypot(d.x-x,d.y-y,d.z-z); if(e<bd){ bd=e; b=d; } } return b; },
  // Was faellt, entscheidet nur die Simulation — zwei Graeber am selben Block bekommen es nicht doppelt.
  dug({x,y,z,n,old,pid}){
    const {sim}=this, up=sim.world.get(x,y+1,z);
    if(!solidN(n)&&BLOCKS[up].cross&&BLOCKS[n].id!=='farm'){ sim.setBlock(x,y+1,z,0); this.yield(up,x,y+1,z,sim.players.get(pid)); }
    for(const d of this.m.values()) if(d.rest&&Math.abs(d.x-x-.5)<1&&Math.abs(d.z-z-.5)<1) d.rest=false;
    if(this.mute||pid==null||n!==0||BLOCKS[old].fluid) return;
    this.yield(old,x,y,z,sim.players.get(pid));
  },
  yield(old,x,y,z,p){
    const b=BLOCKS[old], it=ITEMS[p?.held], luck=p?.luck?1:0, put=(i,c)=>c>0&&this.spawn(i,c,x+.5,y+.35,z+.5);
    if(b.tier&&!(it?.tool===b.tool&&it.tier>=b.tier)) return;
    if(b.ripe){ put(b.drop,1+(Math.random()<.45+luck*.5?1:0)); if(Math.random()<.6) put(b.ripe,1); return; }
    if(b.id==='tallgrass'){ const r=Math.random(); if(r<.12) put('s_wheat',1); else if(r<.2) put('s_dominik',1); else if(r<.25) put('s_tomato',1); return; }
    if(b.id==='leaf'||b.id==='blossom'){ if(Math.random()<.1+luck*.1) put('dominik',1); return; }
    if(b.id==='needle'){ if(Math.random()<.12) put('stick',1); return; }
    if(b.drop) put(b.drop,/ore$/.test(b.id)&&Math.random()<.2+luck*.4?2:1);
  },
  on:{
    dropNew(p,m){ if(typeof m.item!=='string'||!ITEMS[m.item]?.nm||!int(m.n,1,64)||![m.x,m.y,m.z].every(v=>num(v))||![m.vx,m.vy,m.vz].every(v=>num(v,-12,12))) return;
      if(Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z)>27) return; this.spawn(m.item,m.n,m.x,m.y,m.z,{vx:m.vx,vy:m.vy,vz:m.vz,q:int(m.q,1,3)?m.q:undefined,by:p.pid}); },
    dropTake(p,{id,n}){ const d=this.m.get(id); if(!d||Math.hypot(d.x-p.x,d.y-p.y-.8,d.z-p.z)>9) return;
      if(int(n,1,d.n-1)){ d.n-=n; this.sim.broadcast({t:'dropN',id,n:d.n}); return this.sim.send(p.pid,{t:'dropGone',id:0,pid:p.pid,item:d.item,n,q:d.q}); }
      this.remove(id,p.pid); }
  },
  tick(dt){ this.wake+=dt; const chk=this.wake>1; if(chk) this.wake=0; const w=this.sim.world;
    for(const d of this.m.values()){ d.age+=dt; stepDrop(w,d,dt);
      if(chk){ if(d.rest&&!solidN(w.get(d.x,d.y-.5,d.z))) d.rest=false; if(d.age>LIFE||w.get(d.x,d.y,d.z)===B.lava||d.y<-4) this.remove(d.id); } } },
  snapshot(){ return [...this.m.values()].map(({id,item,n,q,x,y,z,vx,vy,vz,rest})=>({id,item,n,q,x:r2(x),y:r2(y),z:r2(z),vx:r2(vx),vy:r2(vy),vz:r2(vz),rest})); },
  save(){ return [...this.m.values()].slice(-120).map(d=>[d.item,d.n,d.q||0,r2(d.x),r2(d.y),r2(d.z)]); },
  load(l){ if(Array.isArray(l)) for(const [item,n,q,x,y,z] of l) if(ITEMS[item]) this.m.set(this.next,{id:this.next++,item,n,...(q?{q}:{}),x,y,z,vx:0,vy:0,vz:0,age:0,by:0}); },
});
