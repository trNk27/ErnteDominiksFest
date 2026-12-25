/* Was Spieler miteinander teilen: Aufhelfen und LSDominik-Hunde.
   C->S revive{pid} · trip{} · dog{x,y,z,vx,vy,vz}
   S->C revived{by} */
import {num} from './sim.js'; import {ITEMS} from '../data/items.js';
export default ()=>({name:'players',
  init(sim){ this.sim=sim; },
  on:{
    revive(p,{pid}){ const q=this.sim.players.get(pid); if(!q||q===p||q.state!=='down'||p.state==='down'||Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)>4.5) return;
      q.state=''; this.sim.send(pid,{t:'revived',by:p.name}); this.sim.broadcast({t:'relay',k:'fx',f:'heal',x:q.x,y:q.y+1,z:q.z,pid:0}); },
    trip(p){ if(p.tripCd>this.sim.time) return; p.trip=this.sim.time+ITEMS.lsd.trip+2; p.tripCd=this.sim.time+20; p.dogs=70; },
    dog(p,m){ const {sim}=this; if(!(p.trip>sim.time)||p.dogs<=0||sim.time<(p.dogT||0)||![m.x,m.y,m.z].every(v=>num(v))||![m.vx,m.vy,m.vz].every(v=>num(v,-30,30))) return;
      if(Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z)>6) return; p.dogT=sim.time+.35; p.dogs--;
      sim.sys.mobs.shoot('dog',m.x,m.y,m.z,m.vx,m.vy,m.vz,{pid:p.pid}); }
  },
});
