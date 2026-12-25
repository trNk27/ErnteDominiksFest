// node --test test/     reine Logik, ohne Browser
import test from 'node:test'; import assert from 'node:assert/strict';
import {Sim} from '../shared/sim/sim.js';
export function rig(save){ const out=[]; const sim=new Sim({strict:true,save,send:(pid,m)=>out.push([pid,m])}); return {sim,out}; }
test('Beitritt, Block, Speichern, Laden',()=>{
  const {sim,out}=rig(); sim.join(1,{name:'A'}); sim.join(2,{name:'B'});
  assert.equal(out[0][1].t,'welcome');
  sim.message(1,{t:'block',x:3,y:50,z:3,n:4}); assert.equal(sim.world.get(3,50,3),4);
  assert.ok(out.some(([p,m])=>p===2&&m.t==='block'));
  for(const m of [null,{t:'block',x:NaN},{t:'pos'},{t:'nix'}]) sim.message(1,m);
  for(let i=0;i<200;i++) sim.tick(.05);
  const s=JSON.parse(JSON.stringify(sim.save())), b=rig(s).sim;
  assert.equal(b.world.get(3,50,3),4); assert.ok(Math.abs(b.time-sim.time)<1e-6);
});
