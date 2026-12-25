/* Schlafen, Wegsteine, Nachfragen nach einem Leitungsabbruch.
   C->S bed{on} · rids{l}
   S->C beds{l:[pid],need} · slept{} · way{l:[id]}  entdeckte Wegsteine, fuer alle */
import {DAYLEN} from './sim.js';
import {recheck} from './ask.js';
export default ()=>({name:'social',beds:new Set(),ways:new Set(['fest']),t:0,
  init(sim){ this.sim=sim; },
  canSleep(){ const t=this.sim.dayT; return t>=.58&&t<.95&&!this.sim.sys.fest.running; },
  pub(){ this.sim.broadcast({t:'beds',l:[...this.beds],need:this.sim.players.size}); },
  leave(p){ if(this.beds.delete(p.pid)) this.pub(); this.check(); },
  check(){ const {sim}=this; if(!this.beds.size||!this.canSleep()||![...sim.players.keys()].every(p=>this.beds.has(p))) return;
    this.beds.clear(); sim.time=sim.day*DAYLEN+1; sim.syncTime(); sim.broadcast({t:'slept'}); this.pub(); sim.emit('dawn',{}); sim.emit('day',{day:sim.day}); sim.emit('slept',{}); },
  tick(dt){ if((this.t+=dt)<.5) return; this.t=0; const {sim}=this;
    if(this.beds.size&&!this.canSleep()){ this.beds.clear(); this.pub(); }
    for(const w of sim.world.poi.waystones||[]) if(!this.ways.has(w.id)) for(const p of sim.players.values()) if((p.x-w.x)**2+(p.z-w.z)**2<49&&Math.abs(p.y-w.y)<8){ this.ways.add(w.id); sim.dirty(); sim.broadcast({t:'way',l:[...this.ways],id:w.id,pid:p.pid}); sim.emit('way',{id:w.id,pid:p.pid}); break; } },
  snapshot(){ return {ways:[...this.ways]}; },
  save(){ return {ways:[...this.ways]}; }, load(d){ if(Array.isArray(d.ways)) this.ways=new Set(['fest',...d.ways]); },
  on:{
    bed(p,{on}){ if(on&&!this.canSleep()) return; if(on) this.beds.add(p.pid); else this.beds.delete(p.pid); this.pub(); this.check(); },
    rids(p,{l}){ recheck(this.sim,p,l); },
  }});
