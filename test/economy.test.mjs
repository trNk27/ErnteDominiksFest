import test from 'node:test'; import assert from 'node:assert/strict';
import {Sim,DAYLEN} from '../shared/sim/sim.js';
import {B} from '../shared/data/blocks.js';
import {RECIPES} from '../shared/data/recipes.js';
import {ITEMS} from '../shared/data/items.js';
import {PRICES,SHOP,UPGRADES,TRADES,LEVELS} from '../shared/data/economy.js';
import {STEPS} from '../shared/data/quests.js';
let R=0; const rid=()=>'test'+(++R).toString().padStart(6,'0');
export function rig(save,players=1){ const out=[]; const sim=new Sim({save,send:(pid,m)=>out.push([pid,JSON.parse(JSON.stringify(m))])}); for(let i=1;i<=players;i++) sim.join(i,{name:'P'+i});
  const last=(t,pid)=>out.filter(([p,m])=>m.t===t&&(pid==null||p===pid)).at(-1)?.[1];
  const ask=(pid,m)=>{ const r=rid(); sim.message(pid,{...m,rid:r}); return out.filter(([p,x])=>p===pid&&x.rid===r).at(-1)?.[1]; };
  const at=(pid,o)=>Object.assign(sim.players.get(pid),{x:o.x,y:o.y,z:o.z,ready:true});
  const run=(s,d=.1)=>{ for(let t=0;t<s;t+=d) sim.tick(d); };
  return {sim,out,last,ask,at,run}; }
const guest=(r,item='compote',o={})=>{ const s=r.sim.sys.orders; s.l=[{id:99,k:'normal',look:'kunde1',nm:'Rosi',slot:0,st:'wait',t0:r.sim.time,pat:100,max:100,want:[[item,0]],q:1,...o}]; return 99; };

test('Tabellen passen zusammen',()=>{
  for(const r of RECIPES){ assert.ok(ITEMS[r.id],r.id); for(const i in r.in) assert.ok(ITEMS[i],i); }
  for(const s of SHOP) assert.ok(ITEMS[s.id]); for(const id in PRICES) assert.ok(ITEMS[id],id);
  for(const id in TRADES){ assert.equal(RECIPES.find(r=>r.id===id).from,'jannes'); for(const i in TRADES[id]) assert.ok(ITEMS[i]); }
  assert.equal(new Set(STEPS.map(s=>s.id)).size,STEPS.length);
  // Nichts, was man bei Manni kauft (auch verarbeitet), darf mehr einbringen als es kostet.
  const cost={}; for(const s of SHOP) cost[s.id]=s.price/s.n;
  for(let k=0;k<5;k++) for(const r of RECIPES){ const c=Object.entries(r.in).reduce((a,[i,n])=>a+(cost[i]??Infinity)*n,0)/r.n; if(c<(cost[r.id]??Infinity)) cost[r.id]=c; }
  for(const id in cost) if(PRICES[id]) assert.ok(PRICES[id]*(ITEMS[id].dish?4:1)<=cost[id]+1e-9,`${id}: ${cost[id]} -> ${PRICES[id]}`);
});
test('Kauf: Geld nur einmal, rid wirkt einmal, zu weit weg',()=>{
  const r=rig(); r.at(1,r.sim.world.poi.manni); const e=r.sim.sys.economy; e.earn(12);
  const m={t:'buy',id:'s_dominik',k:1,rid:'gleichbleibt'}; r.sim.message(1,m); r.sim.message(1,m);
  assert.equal(e.money,7); assert.equal(r.out.filter(([,x])=>x.rid==='gleichbleibt'&&x.ok).length,2);
  assert.deepEqual(r.ask(1,{t:'buy',id:'s_dominik',k:1}).give,[['s_dominik',4]]); assert.equal(e.money,2);
  assert.equal(r.ask(1,{t:'buy',id:'s_dominik',k:1}).ok,false); assert.equal(r.ask(1,{t:'buy',id:'truck',k:1}).ok,false);
  assert.equal(r.ask(1,{t:'buy',id:'s_dominik',k:-3}).ok,false); assert.equal(e.money,2);
  r.at(1,{x:200,y:30,z:200}); e.earn(100); assert.equal(r.ask(1,{t:'buy',id:'s_dominik',k:1}).ok,false);
});
test('Verkauf: nur Bekanntes, Güte zählt, Tagesgericht doppelt',()=>{
  const r=rig(); r.at(1,r.sim.world.poi.manni); const e=r.sim.sys.economy; e.dish='salad';
  assert.equal(r.ask(1,{t:'sell',l:[['compote',2,3]]}).sum,28); assert.equal(r.ask(1,{t:'sell',l:[['salad',1,1]]}).sum,18);
  for(const l of [[['domin',-1]],[['dirt',1]],[['compote',1,9]],[['compote',1.5,1]],[['toString',1]],[null],'x',[]]) assert.equal(r.ask(1,{t:'sell',l}).ok,false,JSON.stringify(l));
  assert.equal(e.money,46);
});
test('Nachfragen nach Abbruch: beantwortet oder endgültig verworfen',()=>{
  const r=rig(); r.at(1,r.sim.world.poi.manni); r.sim.sys.economy.earn(50);
  r.sim.message(1,{t:'buy',id:'s_dominik',k:1,rid:'angekommen'}); r.out.length=0;
  r.sim.message(1,{t:'rids',l:['angekommen','verloren00']});
  assert.equal(r.out.find(([,m])=>m.rid==='angekommen')[1].ok,true); assert.equal(r.out.find(([,m])=>m.rid==='verloren00')[1].ok,false);
  const g=r.sim.sys.economy.money; r.sim.message(1,{t:'buy',id:'s_dominik',k:1,rid:'verloren00'}); assert.equal(r.sim.sys.economy.money,g);
});
test('Stufe, Rezept, Ausbau, Speichern',()=>{
  const r=rig(); const e=r.sim.sys.economy; assert.equal(e.can('compote'),true); assert.equal(e.can('bread'),false); assert.equal(e.can('pancake'),false);
  e.addXp(LEVELS[4].xp); assert.equal(e.level,4); assert.equal(r.out.filter(([,m])=>m.t==='level').length,3); assert.ok(e.can('bread'));
  const j=r.sim.world.poi.jannes[0]; r.at(1,j); const t=r.ask(1,{t:'trade',give:j.give}); assert.equal(t.learn,j.give); assert.ok(e.can(j.give)); assert.equal(r.ask(1,{t:'trade',give:j.give}).ok,false);
  r.at(1,r.sim.world.poi.manni); e.earn(1000); const m=e.money; assert.equal(r.ask(1,{t:'up',id:'topf'}).ok,true); assert.equal(m-e.money,UPGRADES.topf.steps[0][0]);
  const b=rig(JSON.parse(JSON.stringify(r.sim.save()))).sim.sys.economy; assert.deepEqual([b.money,b.level,b.can(j.give),b.up('topf')],[e.money,4,true,1]);
  const kaputt=rig({v:1,time:NaN>0?1:50,edits:[],sys:{economy:{money:'viel',xp:null,known:7,ups:{topf:99}},orders:{menu:3},quests:{c:null,cur:'xx',daily:[null]},chests:{l:null},fest:{}}}).sim; kaputt.tick(.1); assert.equal(kaputt.sys.economy.money,0);
});
test('Gast: kommt, wird bedient, zahlt einmal; falsches Gericht wird abgelehnt',()=>{
  const r=rig(null,2), o=r.sim.sys.orders; r.run(40); assert.ok(o.l.length>=1); assert.equal(o.l[0].want[0][0],'compote'); assert.equal(o.l[0].st,'wait');
  const c=r.sim.world.poi.counter; r.at(1,c); r.at(2,c); const oid=o.l[0].id, a=r.ask(1,{t:'serve',oid,item:'salad',q:2}); assert.equal(a.ok,false);
  const b=r.ask(1,{t:'serve',oid,item:'compote',q:2}); assert.ok(b.ok&&b.sum>=17); assert.equal(r.ask(2,{t:'serve',oid,item:'compote',q:2}).ok,false);
  assert.equal(r.sim.sys.economy.money,b.sum+b.tip); r.run(60); assert.ok(!o.l.some(g=>g.id===oid));
});
test('Besondere Gäste: Mindestgüte, Familie, Ungeduld halbiert die Serie',()=>{
  const r=rig(), o=r.sim.sys.orders; r.at(1,r.sim.world.poi.counter); o.next=1e9;
  let id=guest(r,'compote',{k:'critic',q:2}); assert.equal(r.ask(1,{t:'serve',oid:id,item:'compote',q:1}).ok,false); assert.ok(r.ask(1,{t:'serve',oid:id,item:'compote',q:3}).ok);
  id=guest(r,'compote',{k:'family',want:[['compote',0],['salad',0]]}); assert.equal(r.ask(1,{t:'serve',oid:id,item:'compote',q:1}).done,false); assert.equal(r.ask(1,{t:'serve',oid:id,item:'compote',q:1}).ok,false); assert.equal(r.ask(1,{t:'serve',oid:id,item:'salad',q:1}).done,true);
  o.combo=6; guest(r,'compote',{pat:.05}); r.run(.3); assert.equal(o.combo,3); assert.equal(o.l[0].happy,false);
});
test('Abends ist Schluss, ohne Strafe',()=>{
  const r=rig(), o=r.sim.sys.orders; r.run(30); o.combo=4; r.sim.time=.619*DAYLEN; r.run(2); assert.ok(o.l.every(g=>g.st==='out'&&g.happy)); assert.equal(o.combo,4); r.run(60); assert.equal(o.l.length,0);
});
const kitchen=r=>{ const c={x:3,y:26,z:3}; r.sim.world.set(c.x,c.y,c.z,B.pot); for(const p of r.sim.players.values()) r.at(p.pid,{x:4,y:26,z:4}); return c; };
test('Kochen: belegt, Güte aus dem Minispiel, Hilfe, Abbruch gibt zurück',()=>{
  const r=rig(null,2), c=kitchen(r);
  assert.equal(r.ask(1,{t:'cook',...c,id:'compote',n:2}).ok,true); assert.equal(r.ask(2,{t:'cook',...c,id:'compote',n:1}).ok,false);
  r.run(3); for(let i=0;i<5;i++){ r.sim.message(2,{t:'cookHelp',...c}); r.run(.5); }
  const e=r.ask(1,{t:'cookEnd',...c,score:.6}); assert.deepEqual(e.give,[['compote',2,3]]); assert.equal(r.ask(1,{t:'cookEnd',...c,score:1}).ok,false);
  r.ask(1,{t:'cook',...c,id:'compote',n:1}); assert.equal(r.ask(1,{t:'cookEnd',...c,score:1}).q,1,'zu schnell');
  r.ask(1,{t:'cook',...c,id:'compote',n:2}); r.sim.message(1,{t:'cookStop',...c}); assert.deepEqual(r.last('gift',1).l,[['dominik',4]]);
  r.ask(1,{t:'cook',...c,id:'compote',n:1}); r.sim.setBlock(c.x,c.y,c.z,0); assert.deepEqual(r.last('gift',1).l,[['dominik',2]]);
  r.sim.world.set(c.x,c.y,c.z,B.pot); r.ask(1,{t:'cook',...c,id:'compote',n:2,quick:true}); r.run(5); assert.deepEqual([r.last('dish').id,r.last('dish').n,r.last('dish').q],['compote',2,1]);
  for(const bad of [{id:'bread',n:1},{id:'compote',n:3},{id:'compote',n:0},{id:'plank',n:1},{id:'nix',n:1}]) assert.equal(r.ask(1,{t:'cook',...c,...bad}).ok,false,bad.id);
});
test('Truhe: nichts doppelt, Rest kommt zurück',()=>{
  const r=rig(null,2), c={x:3,y:26,z:3}; r.sim.world.set(3,26,3,B.chest); r.at(1,{x:4,y:26,z:4}); r.at(2,{x:4,y:26,z:4});
  r.sim.message(1,{t:'chestOpen',...c}); r.sim.message(2,{t:'chestOpen',...c}); assert.equal(r.ask(1,{t:'chestPut',...c,slot:5,id:'dominik',n:40}).ok,true); assert.equal(r.last('chest',2).slots[5].n,40);
  assert.deepEqual(r.ask(2,{t:'chestTake',...c,slot:5,n:64}).give,[['dominik',40,null]]); assert.equal(r.ask(1,{t:'chestTake',...c,slot:5,n:64}).ok,false);
  for(let i=0;i<24;i++) assert.ok(r.ask(1,{t:'chestPut',...c,slot:-1,id:'sword',n:1}).ok); assert.equal(r.ask(1,{t:'chestPut',...c,slot:-1,id:'sword',n:1}).ok,false);
  const s=rig(JSON.parse(JSON.stringify(r.sim.save()))).sim; assert.equal(s.sys.chests.at(3,26,3).filter(Boolean).length,24);
});
test('Aufgaben: Fortschritt, Belohnung, Tagesaufgaben',()=>{
  const r=rig(), q=r.sim.sys.quests, w=r.sim.world; for(let i=0;i<2;i++){ w.set(5+i,26,5,B.fruit); r.sim.message(1,{t:'block',x:5+i,y:26,z:5,n:0}); } r.run(1); assert.equal(STEPS[q.cur].id,'a2');
  r.sim.emit('cooked',{id:'compote',n:1,q:3,pid:1}); r.run(3); assert.equal(STEPS[q.cur].id,'a3'); assert.equal(q.daily.length,3);
  for(let i=0;i<9;i++) r.sim.emit('order',{id:'compote',done:true,k:'normal',combo:0}); r.run(8); assert.ok(r.out.some(([,m])=>m.t==='questDone'&&m.daily==='serve')); assert.equal(STEPS[q.cur].id,'a5');
  r.sim.message(1,{t:'did',k:'craft',id:'bench',n:1}); r.sim.message(1,{t:'did',k:'__proto__',id:'bench',n:1}); r.sim.message(1,{t:'did',k:'craft',id:'constructor',n:1}); assert.equal(q.get('craft:bench'),1);
  const b=rig(JSON.parse(JSON.stringify(r.sim.save()))).sim.sys.quests; assert.equal(b.cur,q.cur);
});
test('Schlafen nur gemeinsam und nur abends',()=>{
  const r=rig(null,2); r.sim.message(1,{t:'bed',on:true}); assert.equal(r.sim.sys.social.beds.size,0); r.sim.time=.7*DAYLEN; r.run(.2); r.sim.message(1,{t:'bed',on:true}); assert.equal(r.sim.day,1); r.sim.message(2,{t:'bed',on:true}); assert.equal(r.sim.day,2); assert.equal(r.sim.night,false);
});
test('Fest: Abstimmung, Verlauf, Sieg, Niederlage mit neuem Versuch',()=>{
  const r=rig(null,2), f=r.sim.sys.fest, e=r.sim.sys.economy; r.sim.message(1,{t:'festVote',on:true}); assert.equal(f.votes.size,0);
  e.addXp(LEVELS[10].xp); r.sim.message(1,{t:'festVote',on:true}); assert.equal(f.running,false); r.sim.message(2,{t:'festVote',on:true}); assert.equal(f.running,true);
  let king=0; r.sim.sys.mobs.spawnBoss=()=>king++; r.sim.sys.mobs.festWave=()=>0; r.sim.sys.orders.patience=()=>9999; r.run(310); assert.equal(king,1); assert.equal(f.act,2); assert.ok(r.sim.sys.orders.l.length>1); assert.ok(r.sim.dayT<.94);
  r.sim.emit('mobKilled',{kind:'king',pid:1}); assert.equal(f.st,'won'); assert.equal(f.won,1);
  r.sim.time=5*DAYLEN+20; r.sim.message(1,{t:'festVote',on:true}); r.sim.message(2,{t:'festVote',on:true}); assert.equal(f.running,true);
  for(const p of r.sim.players.values()) p.hp=0; r.run(1); assert.equal(f.st,'lost'); assert.ok(f.why()); r.sim.time=6*DAYLEN+20; assert.equal(f.why(),'');
});
test('Unsinn vom Client wirft nichts um',()=>{
  const r=rig(); const types=[...r.sim.handlers.keys()]; const junk=[undefined,null,NaN,-1,1e99,'x',[],{},true];
  for(const t of types) for(const v of junk) r.sim.message(1,{t,x:v,y:v,z:v,id:v,n:v,k:v,l:v,q:v,oid:v,item:v,slot:v,on:v,give:v,score:v,rid:v});
  r.run(5); assert.ok(Number.isFinite(r.sim.sys.economy.money)); JSON.stringify(r.sim.save());
});
