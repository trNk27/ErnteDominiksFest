/* Fahrzeuge. Der Fahrer rechnet die Fahrt selbst und meldet sie, die Simulation prueft Sitz, Tempo, Bruch.
   C->S vehPlace{item,x,y,z,yaw} vehEnter{id} vehLeave{} vehMove{id,x,y,z,yaw,pitch} vehTake{id} vehSmash{l:[[x,y,z]…]}
   S->C veh{id,kind,x,y,z,yaw,r:[pid|0,…]} vehPos{id,x,y,z,yaw,pitch} vehGone{id} vehNo{item} */
import {ITEMS} from '../data/items.js'; import {BLOCKS} from '../data/blocks.js'; import {num,int} from './sim.js';
// hw/h Koerper · land/water Tempo · seats · seat Sitzhoehe
export const VEH={board:{hw:.35,h:.5,land:10.5,water:2,seats:1,seat:.22},boat:{hw:.65,h:.6,land:1.4,water:9.5,seats:2,seat:-.15},glider:{hw:.4,h:.6,land:3,water:1.5,seats:1,seat:.1},truck:{hw:1.05,h:2,land:14,water:2.5,seats:2,seat:.95}};
const r2=v=>Math.round(v*100)/100;
export default ()=>({name:'vehicles',
  init(sim){ this.sim=sim; this.m=new Map(); this.next=1; },
  pub(v){ return {id:v.id,kind:v.kind,x:r2(v.x),y:r2(v.y),z:r2(v.z),yaw:r2(v.yaw),r:v.r}; },
  tell(v){ this.sim.broadcast({t:'veh',...this.pub(v)}); this.sim.dirty(); },
  of(pid){ for(const v of this.m.values()) if(v.r.includes(pid)) return v; return null; },
  out(pid){ const v=this.of(pid); if(!v) return; v.r[v.r.indexOf(pid)]=0; if(v.r[1]&&!v.r[0]) v.r=[v.r[1],0]; this.tell(v); },
  leave(p){ this.out(p.pid); },
  on:{
    vehPlace(p,m){ const k=ITEMS[m.item]?.vehicle; if(!k) return; if(this.m.size>=24||![m.x,m.y,m.z,m.yaw].every(v=>num(v))||Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z)>9) return this.sim.send(p.pid,{t:'vehNo',item:m.item});
      const v={id:this.next++,kind:k,item:m.item,x:m.x,y:m.y,z:m.z,yaw:m.yaw,r:Array(VEH[k].seats).fill(0),v:0}; this.m.set(v.id,v); this.tell(v); },
    vehEnter(p,{id}){ const v=this.m.get(id); if(!v||p.state==='down'||Math.hypot(v.x-p.x,v.y-p.y,v.z-p.z)>7) return; const i=v.r.indexOf(0); if(i<0||v.r.includes(p.pid)) return; this.out(p.pid); v.r[i]=p.pid; this.tell(v); },
    vehLeave(p){ this.out(p.pid); },
    vehMove(p,m){ const v=this.m.get(m.id); if(!v||v.r[0]!==p.pid||![m.x,m.y,m.z,m.yaw].every(q=>num(q))) return; const t=this.sim.time,dt=Math.max(.05,t-(v.t||t-1)), d=Math.hypot(m.x-v.x,m.z-v.z); if(d>30*dt+6) return this.tell(v);
      v.v=d/dt; v.t=t; v.dx=(m.x-v.x)/(d||1); v.dz=(m.z-v.z)/(d||1); Object.assign(v,{x:m.x,y:m.y,z:m.z,yaw:m.yaw}); this.sim.broadcast({t:'vehPos',id:v.id,x:r2(v.x),y:r2(v.y),z:r2(v.z),yaw:r2(v.yaw),pitch:num(m.pitch,-2,2)?r2(m.pitch):0},p.pid); },
    vehTake(p,{id}){ const v=this.m.get(id); if(!v||v.r.some(r=>r)||Math.hypot(v.x-p.x,v.y-p.y,v.z-p.z)>7) return; this.m.delete(id); this.sim.dirty(); this.sim.broadcast({t:'vehGone',id}); this.sim.sys.drops.spawn(v.item,1,v.x,v.y+.5,v.z); },
    // Monstertruck: faehrt Bloecke um, aber keine Stationen, Truhen und nichts Festes
    vehSmash(p,m){ const v=this.of(p.pid); if(v?.kind!=='truck'||v.r[0]!==p.pid||!Array.isArray(m.l)||m.l.length>24||this.sim.time<(v.sm||0)) return; v.sm=this.sim.time+.08; const l=[], f=this.sim.world.poi.fest;
      for(const c of m.l){ if(!Array.isArray(c)||!int(c[0],-256,255)||!int(c[1],1,95)||!int(c[2],-256,255)) continue; const [x,y,z]=c, b=BLOCKS[this.sim.world.get(x,y,z)]; if(!b.n||b.fixed||b.use||b.fluid||Math.hypot(x-v.x,y-v.y,z-v.z)>6||Math.hypot(x-f.x,z-f.z)<(f.r||26)) continue; l.push([x,y,z,0]); if(b.drop&&!b.crop&&Math.random()<.35) this.sim.sys.drops.spawn(b.drop,1,x+.5,y+.4,z+.5); }
      this.sim.setBlocks(l); }
  },
  tick(){ for(const v of this.m.values()) if(v.kind==='truck'&&v.r[0]&&v.v>4){ const M=this.sim.sys.mobs, T=this.sim.time; if(T-(v.t||0)>.4){ v.v=0; continue; }
      for(const m of [...M.m.values()]) if(!m.under&&(m.ram||0)<T&&Math.abs(m.y-v.y)<2.5&&Math.hypot(m.x-v.x,m.z-v.z)<2+m.hw){ m.ram=T+.6; M.damage(m,6+v.v,{pid:v.r[0],kx:v.dx*12,kz:v.dz*12,ky:7,smash:1}); } } },
  snapshot(){ return [...this.m.values()].map(v=>this.pub(v)); },
  save(){ return [...this.m.values()].map(v=>[v.item,r2(v.x),r2(v.y),r2(v.z),r2(v.yaw)]); },
  load(l){ if(Array.isArray(l)) for(const [item,x,y,z,yaw] of l){ const k=ITEMS[item]?.vehicle; if(k&&[x,y,z,yaw].every(v=>num(v))) this.m.set(this.next,{id:this.next++,kind:k,item,x,y,z,yaw,r:Array(VEH[k].seats).fill(0),v:0}); } },
});
