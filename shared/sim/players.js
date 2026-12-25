/* Was Spieler miteinander teilen: Schlafen, Aufhelfen, LSDominik-Hunde.
   C->S sleep{on} · revive{pid} · trip{} · dog{x,y,z,vx,vy,vz}
   S->C sleep{l:[pid],need} · morning{} · revived{by} */
import {num,DAYLEN} from './sim.js'; import {ITEMS} from '../data/items.js';
export default ()=>({name:'players',
  init(sim){ this.sim=sim; this.zz=new Set(); this.t=0; },
  tell(){ const need=[...this.sim.players.values()].filter(p=>p.ready&&p.state!=='down').length; this.sim.broadcast({t:'sleep',l:[...this.zz],need}); },
  on:{
    sleep(p,m){ const was=this.zz.has(p.pid); if(m.on&&this.sim.night&&!was) this.zz.add(p.pid); else if(!m.on&&was) this.zz.delete(p.pid); else if(!m.on) return; this.tell(); this.t=0; },
    revive(p,{pid}){ const q=this.sim.players.get(pid); if(!q||q===p||q.state!=='down'||p.state==='down'||Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)>4.5) return;
      q.state=''; this.sim.send(pid,{t:'revived',by:p.name}); this.sim.broadcast({t:'relay',k:'fx',f:'heal',x:q.x,y:q.y+1,z:q.z,pid:0}); },
    trip(p){ if(p.tripCd>this.sim.time) return; p.trip=this.sim.time+ITEMS.lsd.trip+2; p.tripCd=this.sim.time+20; p.dogs=70; },
    dog(p,m){ const {sim}=this; if(!(p.trip>sim.time)||p.dogs<=0||sim.time<(p.dogT||0)||![m.x,m.y,m.z].every(v=>num(v))||![m.vx,m.vy,m.vz].every(v=>num(v,-30,30))) return;
      if(Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z)>6) return; p.dogT=sim.time+.35; p.dogs--;
      sim.sys.mobs.shoot('dog',m.x,m.y,m.z,m.vx,m.vy,m.vz,{pid:p.pid}); }
  },
  leave(p){ if(this.zz.delete(p.pid)) this.tell(); },
  tick(dt){ const {sim}=this; if(!this.zz.size) return;
    if(!sim.night){ this.zz.clear(); return this.tell(); }
    const all=[...sim.players.values()].filter(p=>p.ready&&p.state!=='down'); this.t+=dt;
    if(all.length&&all.every(p=>this.zz.has(p.pid))&&this.t>2.2&&!sim.sys.mobs.bossAlive()){
      const d=sim.day; sim.time=d*DAYLEN+.02*DAYLEN; this.zz.clear();
      sim.sys.mobs.morning(); sim.syncTime(); sim.emit('dawn',{slept:true}); sim.emit('day',{day:sim.day}); sim.broadcast({t:'morning'}); this.tell(); } },
});
