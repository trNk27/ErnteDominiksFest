/* Fahrzeuge, Rausch, Aufhelfen, Koeder, Ballmaschine und boesartige Nachrichten. */
import test from 'node:test'; import assert from 'node:assert/strict';
import {rig} from './rig.mjs'; import {Sim,DAYLEN} from '../shared/sim/sim.js'; import {ITEMS} from '../shared/data/items.js'; import {B} from '../shared/data/blocks.js';
const X=120,Z=90,Y=40;                                                        // weit weg vom Festplatz
const go=(r,pid,x,y,z,o={})=>r.sim.message(pid,{t:'pos',x,y,z,yaw:0,pitch:0,hp:20,food:20,...o});
const field=r=>{ const l=[]; for(let x=X-12;x<=X+12;x++) for(let z=Z-12;z<=Z+12;z++) for(let y=Y-3;y<Y+12;y++) l.push([x,y,z,y<Y?B.dirt:0]); r.sim.setBlocks(l); };
const holes=r=>{ let n=0; for(let x=X-12;x<=X+12;x++) for(let z=Z-12;z<=Z+12;z++) for(let y=Y-3;y<Y;y++) if(!r.sim.world.get(x,y,z)) n++; return n; };
test('Truck: zwei Sitze, fahren, Bloecke umfahren, speichern',()=>{
  const r=rig(null,2); field(r); go(r,1,X,Y,Z); go(r,2,X,Y,Z+1); r.sim.message(1,{t:'vehPlace',item:'truck',x:X,y:Y,z:Z,yaw:0}); const v=[...r.sim.sys.vehicles.m.values()][0]; assert.equal(v.kind,'truck');
  r.sim.message(1,{t:'vehEnter',id:v.id}); r.sim.message(2,{t:'vehEnter',id:v.id}); assert.deepEqual(v.r,[1,2]);
  r.sim.message(2,{t:'vehMove',id:v.id,x:X+1,y:Y,z:Z,yaw:0,pitch:0}); assert.equal(v.x,X); r.run(.2); r.sim.message(1,{t:'vehMove',id:v.id,x:X+1,y:Y,z:Z,yaw:0,pitch:0}); assert.equal(v.x,X+1);
  r.sim.message(1,{t:'vehMove',id:v.id,x:X+90,y:Y,z:Z,yaw:0,pitch:0}); assert.equal(v.x,X+1,'Teleport');
  r.sim.setBlock(X+3,Y,Z,B.plank); r.sim.setBlock(X+3,Y+1,Z,B.chest); r.sim.message(1,{t:'vehSmash',l:[[X+3,Y,Z],[X+3,Y+1,Z],[X+11,Y-1,Z],['a'],null]}); assert.equal(r.sim.world.get(X+3,Y,Z),0); assert.equal(r.sim.world.get(X+3,Y+1,Z),B.chest); assert.equal(r.sim.world.get(X+11,Y-1,Z),B.dirt);
  r.sim.leave(1); assert.deepEqual(v.r,[2,0],'Beifahrer rutscht nach'); const s=new Sim({strict:true,save:JSON.parse(JSON.stringify(r.sim.save())),send(){}}); assert.equal([...s.sys.vehicles.m.values()][0].kind,'truck');
});
test('Truck rammt Gegner',()=>{ const r=rig(); field(r); go(r,1,X,Y,Z+8); const M=r.sim.sys.mobs, m=M.spawn('center',X+.5,Z-2,{y:Y}); r.sim.message(1,{t:'vehPlace',item:'truck',x:X,y:Y,z:Z+7,yaw:0}); const v=[...r.sim.sys.vehicles.m.values()][0]; r.sim.message(1,{t:'vehEnter',id:v.id}); const h=m.hp; let z=Z+7; for(let i=0;i<14;i++){ z-=.9; go(r,1,X+.5,Y,z); r.sim.message(1,{t:'vehMove',id:v.id,x:X+.5,y:Y,z,yaw:0,pitch:0}); r.sim.tick(.07); } assert.ok(m.hp<h-8,`${h} -> ${m.hp}`); });
test('Hunde sprengen nur im Rausch und nur begrenzt',()=>{
  const r=rig(); field(r); go(r,1,X,Y,Z); const dog=()=>r.sim.message(1,{t:'dog',x:X,y:Y+1.5,z:Z,vx:4,vy:2,vz:0}); dog(); r.run(4); assert.equal(holes(r),0);
  r.sim.message(1,{t:'trip'}); r.run(.1); dog(); for(let i=0;i<50;i++) dog(); assert.equal([...r.sim.sys.mobs.shots.values()].filter(s=>s.k==='dog').length,1); r.run(5); assert.ok(holes(r)>5); go(r,1,X,Y,Z); r.run(80); const n=holes(r); dog(); r.run(4); assert.equal(holes(r),n,'nach dem Rausch');
});
test('Aufhelfen nur nahe und nur wer liegt',()=>{ const r=rig(null,2); field(r); go(r,1,X,Y,Z); go(r,2,X+9,Y,Z,{state:'down'}); r.sim.message(1,{t:'revive',pid:2}); assert.ok(!r.last('revived',2)); go(r,2,X+2,Y,Z,{state:'down'}); r.sim.message(1,{t:'revive',pid:2}); assert.equal(r.last('revived',2).by,'P1'); });
test('Koeder zieht an, Ballmaschine schiesst',()=>{
  const r=rig(); field(r); r.sim.time=3*DAYLEN+DAYLEN*.7; go(r,1,X+9,Y,Z+9); const M=r.sim.sys.mobs, m=M.spawn('benni',X-9,Z-9,{y:Y,angry:30}); r.sim.message(1,{t:'bait',x:X-9,y:Y,z:Z+5}); for(let i=0;i<80;i++){ go(r,1,X+9,Y,Z+9); r.sim.tick(.1); } assert.ok(Math.hypot(m.x-X+9,m.z-Z-5)<4,`Benni bei ${m.x-X} ${m.z-Z}`);
  const h=m.hp; r.sim.setBlock(X-5,Y,Z+5,B.turret); for(let i=0;i<60&&M.m.has(m.id);i++){ go(r,1,X+9,Y,Z+9); r.sim.tick(.1); } assert.ok(m.hp<h||!M.m.has(m.id),'Ballmaschine trifft');
});
test('Unsinn vom Netz bringt nichts durcheinander',()=>{
  const r=rig(null,2); go(r,1,X,Y,Z); go(r,2,X,Y,Z); const bad=[undefined,null,NaN,Infinity,-1,0,1,1e99,'','x','__proto__','constructor',[],{},[[]],true,'a'.repeat(9999)];
  const types=[...r.sim.handlers.keys()]; assert.ok(types.length>25); const keys=['id','item','n','q','x','y','z','vx','vy','vz','l','ids','w','k','pid','on','oid','kind','dish','slot','to','a','b','yaw','pitch','dx','dz','ch','r','rid','c','i','j','give','text','name','ev'];
  let s=7; const rnd=n=>(s=(s*16807)%2147483647)%n; const items=Object.keys(ITEMS);
  for(let i=0;i<30000;i++){ const m={t:types[rnd(types.length)]}; for(const k of keys) if(rnd(3)) m[k]=rnd(4)?bad[rnd(bad.length)]:rnd(2)?items[rnd(items.length)]:rnd(60)-10; try{ r.sim.message(1+rnd(2),m); }catch(e){ assert.fail(`${m.t}: ${e.stack} ${JSON.stringify(m).slice(0,300)}`); } if(i%200===0) r.sim.tick(.05); if(r.out.length>5000) r.out.length=0; }
  for(const p of r.sim.players.values()) assert.ok(Number.isFinite(p.x+p.y+p.z)); const j=JSON.stringify(r.sim.save()); assert.ok(!Object.prototype.nm&&!Object.prototype.n); const t=new Sim({strict:true,save:JSON.parse(j),send(){}}); t.join(1,{}); for(let i=0;i<40;i++) t.tick(.05);
});
test('Eingebaute Gegner kommen nach oben heraus',()=>{ const r=rig(); field(r); go(r,1,X,Y,Z); const m=r.sim.sys.mobs.spawn('sheep',X+3.5,Z+.5,{y:Y}); const l=[]; for(let a=1;a<6;a++) for(let c=-2;c<4;c++) for(let y=0;y<5;y++) l.push([X+a,Y+y,Z+c,B.plank]); r.sim.setBlocks(l); assert.ok(m.y>=Y+5); });
