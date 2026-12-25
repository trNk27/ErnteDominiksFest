// Zwei Spieler aendern dieselbe Zelle, die Nachrichten kreuzen sich: Am Ende sehen alle dasselbe.
import test from 'node:test'; import assert from 'node:assert/strict'; import {Sim} from '../shared/sim/sim.js';
test('gleichzeitige Aenderungen laufen zusammen',()=>{
  for(let run=0;run<60;run++){
    const out={1:[],2:[]}, up=[], sim=new Sim({strict:true,send:(pid,m)=>{ if(m.t==='block') out[pid].push(m); }});
    const C=[1,2].map(pid=>({pid,v:0,open:0})); for(const c of C) sim.join(c.pid,{name:'x'});
    const recv=c=>{ const m=out[c.pid].shift(); if(!m) return; if(c.open){ if(m.p===c.pid) c.open--; if(c.open) return; } c.v=m.n; };
    for(let i=0;i<40;i++){ const c=C[Math.random()*2|0], a=Math.random();
      if(a<.35&&i<30){ const n=[0,4,5,6][Math.random()*4|0]; if(n!==c.v){ c.v=n; c.open++; up.push([c.pid,n]); } }
      else if(a<.65){ const u=up.shift(); if(u) sim.message(u[0],{t:'block',x:3,y:60,z:3,n:u[1]}); } else recv(c); }
    for(const [p,n] of up) sim.message(p,{t:'block',x:3,y:60,z:3,n}); for(const c of C) while(out[c.pid].length) recv(c);
    const w=sim.world.get(3,60,3); assert.deepEqual([C[0].v,C[1].v,C[0].open,C[1].open],[w,w,0,0]);
  }
});
