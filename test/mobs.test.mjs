import test from 'node:test'; import assert from 'node:assert/strict';
import {Sim,DAYLEN} from '../shared/sim/sim.js'; import {MOBS,MOBK} from '../shared/data/mobs.js'; import {B} from '../shared/data/blocks.js';
import {move,hits,ray,findPath,Lights} from '../shared/sim/phys.js'; import {World} from '../shared/world.js';
const rig=(n=1,save)=>{ const out=[]; const sim=new Sim({save,send:(pid,m)=>out.push([pid,m])}); for(let i=1;i<=n;i++){ sim.join(i,{name:'P'+i}); pos(sim,i,i*2,26,8); } return {sim,out,M:sim.sys.mobs}; };
const pos=(sim,pid,x,y,z,o={})=>sim.message(pid,{t:'pos',x,y,z,yaw:0,pitch:0,hp:20,food:20,...o});
const run=(sim,s,f)=>{ for(let t=0;t<s;t+=.05){ sim.tick(.05); f?.(); } };
const flat=(sim,x0,z0,r)=>{ const y=26; for(let x=x0-r;x<=x0+r;x++) for(let z=z0-r;z<=z0+r;z++){ if(sim.world.get(x,y-1,z)!==B.grass) sim.world.set(x,y-1,z,B.grass); for(let j=0;j<7;j++) if(sim.world.get(x,y+j,z)) sim.world.set(x,y+j,z,0); } return y; };
const sane=M=>{ for(const m of M.m.values()){ assert.ok(Number.isFinite(m.x+m.y+m.z+m.hp+m.yaw),m.kind+' NaN'); assert.ok(!hits(M.w,m.x,m.y+.05,m.z,m.hw*.8,m.h*.8)||m.under||m.boss,m.kind+' steckt fest '+[m.x,m.y,m.z]); } };

test('Koerper: Wand, Stufe, Kante, Strahl, Weg',()=>{
  const w=new World(1); for(let x=-10;x<10;x++) for(let z=-10;z<10;z++) for(let y=20;y<40;y++) w.set(x,y,z,y<26?B.stone:0);
  const b={x:.5,y:26,z:.5,hw:.3,h:1.8,onGround:true}; w.set(3,26,0,B.stone); w.set(3,27,0,B.stone);
  move(w,b,8,0,0,{step:1.01}); assert.ok(b.x<2.71&&b.hitX); w.set(3,27,0,0); move(w,b,.6,-.1,0,{step:1.01}); assert.equal(Math.round(b.y),27); assert.ok(!hits(w,b.x,b.y,b.z,b.hw,b.h));
  const c={x:.5,y:27,z:5.5,hw:.3,h:1.8,onGround:true}; w.set(0,26,5,B.stone); for(let i=0;i<40;i++) move(w,c,.1,-.05,0,{sneak:true}); assert.ok(c.y>26.9&&c.x<1.31);
  const h=ray(w,.5,27.5,.5,0,-1,0,9); assert.deepEqual([h.x,h.y,h.z,...h.face],[0,25,0,0,1,0]);
  for(let z=-3;z<=3;z++) for(let y=26;y<30;y++) w.set(5,y,z,B.stone); const p=findPath(w,3.5,26,.5,8.5,26,.5); assert.ok(p.length>8&&p.at(-1)[0]>7.4);
  w.set(0,26,-5,B.torch); assert.ok(new Lights(w).at(.5,26.5,-4.5)>12);
});
for(const n of [1,4]) test(`Nacht mit ${n}: Gegner kommen, bleiben gedeckelt, treffen, verschwinden morgens`,()=>{
  const {sim,out,M}=rig(n); sim.time=3*DAYLEN+DAYLEN*.63; let max=0;
  run(sim,120,()=>{ max=Math.max(max,M.m.size); for(let i=1;i<=n;i++) pos(sim,i,i*2,26,8); }); sane(M); assert.ok(max>5&&max<=64,'max '+max); assert.ok(out.some(([,m])=>m.t==='hurt'));
  const big=Math.max(...out.filter(([,m])=>m.t==='mobs').map(([,m])=>JSON.stringify(m).length)); assert.ok(big<4200,'Paket '+big);
  sim.time=4*DAYLEN+5; sim.emit('dawn',{}); run(sim,30); assert.equal([...M.m.values()].filter(m=>!m.cfg.peaceful).length,0);
});
test('jede Art lebt 25 s neben einem Spieler, ohne zu kippen; Schaden kommt an',()=>{
  for(const k of MOBK){ if(MOBS[k].ai==='boss') continue; const {sim,out,M}=rig(); const y=flat(sim,0,0,14); pos(sim,1,.5,y,.5); const m=M.spawn(k,6,0,{y,angry:99}); assert.ok(m,k); let t=0;
    run(sim,25,()=>{ t+=.05; pos(sim,1,.5+Math.sin(t)*2,y,.5); }); sane(M); if(MOBS[k].dmg) assert.ok(out.some(([,m])=>m.t==='hurt'),k+' trifft nie'); }
});
test('keiner schlaegt durch die Wand',()=>{
  for(const k of ['benni','center','dribbler','spider','boomer','frosty','slime','blaze','guard']){ const {sim,out,M}=rig(); const y=flat(sim,0,0,9); for(let x=-3;x<=3;x++) for(let z=-3;z<=3;z++) for(let j=0;j<5;j++) if(Math.abs(x)===3||Math.abs(z)===3||j===4) sim.world.set(x,y+j,z,B.stone);
    pos(sim,1,.5,y,.5); M.spawn(k,4,0,{y,angry:99}); M.spawn(k,5,2,{y,angry:99}); run(sim,20,()=>pos(sim,1,1.9,y,.5)); assert.ok(!out.some(([,m])=>m.t==='hurt'),k+' trifft durch die Wand'); }
});
test('Treffer: Reichweite, Takt, Deckel, Beute, Mumie, Glibber, Schild',()=>{
  const {sim,out,M}=rig(); const y=flat(sim,0,0,14); pos(sim,1,.5,y,.5,{held:'sword_i'}); const far=M.spawn('benni',10,0,{y}); const hp=far.hp; run(sim,.05); sim.message(1,{t:'hit',ids:[far.id],w:'sword_i',dx:1,dz:0}); assert.equal(far.hp,hp);
  const a=M.spawn('center',2,0,{y}); for(let i=0;i<30;i++) sim.message(1,{t:'hit',ids:[a.id],w:'sword_i',dx:1,dz:0}); assert.ok(a.hp>=a.max-15);
  for(const bad of [{ids:'x'},{ids:[a.id],w:'__proto__'},{ids:[a.id],w:'log',ch:NaN,dx:1e9},{}]) sim.message(1,{t:'hit',...bad});
  const mu=M.spawn('mummy',2,2,{y}); M.damage(mu,999,{pid:1}); assert.ok(M.m.has(mu.id)&&mu.st===6); run(sim,5); assert.ok(mu.hp>5); M.damage(mu,999,{pid:1}); assert.ok(!M.m.has(mu.id));
  const m2=M.spawn('mummy',2,2,{y}); M.damage(m2,999,{pid:1,fire:1}); assert.ok(!M.m.has(m2.id));
  const s=M.spawn('slime',3,3,{y}); M.damage(s,999,{pid:1}); assert.equal([...M.m.values()].filter(m=>m.kind==='mini').length,3); assert.ok(out.some(([,m])=>m.t==='drop'&&m.item==='gel'));
  const sh=M.spawn('shielder',0,-3,{y}); sh.yaw=Math.PI; M.damage(sh,5,{pid:1,kx:0,kz:-3}); assert.equal(sh.hp,sh.max); M.damage(sh,5,{pid:1,kx:0,kz:3}); assert.ok(sh.hp<sh.max);
});
test('Klau-Benni holt reife Frucht, Scheuche schuetzt',()=>{
  for(const scare of [0,1]){ const {sim,out,M}=rig(); const y=flat(sim,0,0,16); sim.setBlock(6,y-1,0,B.farm); sim.setBlock(6,y,0,B.c_tomato); if(scare) sim.setBlock(8,y,0,B.scare); pos(sim,1,-12,y,0); M.spawn('thief',12,0,{y}); run(sim,15); assert.equal(sim.world.get(6,y,0),scare?B.c_tomato:B.c_tomato0); assert.equal(out.some(([,m])=>m.t==='stolen'),!scare); }
});
test('Bosse: alle Phasen, Sieg, Beute, Rueckzug',()=>{
  for(const k of ['boss_ice','boss_sand','boss_swamp','boss_ash','king']) for(const n of [1,3]){
    const {sim,out,M}=rig(n); sim.time=60; flat(sim,0,0,22); for(let i=1;i<=n;i++) pos(sim,i,3+i,26,4); assert.ok(M.spawnBoss(k,0,0)); const b=M.bossAlive(), hp0=b.max; assert.ok(n===1||hp0>MOBS[k].hp*2); const tele=new Set(); let t=0;
    run(sim,150,()=>{ t+=.05; for(let i=1;i<=n;i++) pos(sim,i,Math.sin(t*.7+i*2)*8,26+(Math.sin(t*3)>.9?1:0),Math.cos(t*.7+i*2)*8); if(M.m.has(b.id)) M.damage(b,hp0/2600*(t<140?1:9),{pid:1}); for(const m of M.m.values()) if(m.kind==='jar'&&Math.random()<.02) M.damage(m,99,{pid:1}); assert.ok(M.m.size<60&&M.zones.length<=24&&M.shots.size<=90); assert.ok(Math.hypot(b.x,b.z)<34,k+' entlaufen'); });
    sane(M); for(const [,m] of out) if(m.t==='tele') tele.add(m.k+(m.c||'')); assert.ok(tele.size>=4,k+' '+[...tele]); if(M.m.has(b.id)) { b.immune=false; b.under=false; M.damage(b,1e6,{pid:1}); }
    assert.ok(out.some(([,m])=>m.t==='boss'&&m.won)); assert.ok(M.defeated.has(k)); const tr=MOBS[k].loot[0][0]; assert.ok([...sim.sys.drops.m.values()].some(d=>d.item===tr&&d.n===n),k+' Trophaee'); assert.ok(b.phase>=2,k+' Phase '+b.phase);
    const hurts=out.filter(([,m])=>m.t==='hurt'); assert.ok(hurts.length>3,k+' trifft nie'); assert.ok(hurts.every(([,m])=>m.dmg<40&&m.dmg>0));
  }
  const {sim,out,M}=rig(); M.spawnBoss('boss_ice',0,0); pos(sim,1,120,26,0); run(sim,20,()=>pos(sim,1,120,26,0)); assert.ok(!M.bossAlive()&&out.some(([,m])=>m.t==='boss'&&m.gone&&!m.won));
});
test('Festwellen',()=>{ const {sim,M}=rig(2); for(let n=1;n<9;n++){ const c=M.festWave(n,{x:0,z:0}); assert.ok(c>3&&c<=24); run(sim,4); assert.ok(M.m.size<=84); M.clearFest(); assert.equal(M.festLeft(),0); } });
test('Hunde sprengen nur im Rausch und nur Erlaubtes; Schlafen, Aufhelfen',()=>{
  const {sim,out,M}=rig(2); const y=flat(sim,0,0,12); sim.world.set(1,y-2,1,B.counter); sim.world.set(0,y-1,1,B.chest); pos(sim,1,.5,y,.5); const D={t:'dog',x:.5,y:y+1,z:.5,vx:0,vy:-9,vz:0}; sim.message(1,D); run(sim,1); assert.equal(sim.world.get(0,y-1,0),B.grass);
  sim.message(1,{t:'trip'}); sim.message(1,D); run(sim,1); assert.equal(sim.world.get(0,y-1,0),0); assert.equal(sim.world.get(1,y-2,1),B.counter); assert.equal(sim.world.get(0,y-1,1),B.chest); assert.ok(out.some(([,m])=>m.t==='blocks'));
  pos(sim,2,2,y,.5,{state:'down'}); sim.message(1,{t:'revive',pid:2}); assert.ok(out.some(([p,m])=>p===2&&m.t==='revived'));
  sim.time=2*DAYLEN+DAYLEN*.7; for(const i of [1,2]) sim.message(i,{t:'sleep',on:true}); run(sim,3); assert.equal(sim.day,4); assert.ok(!sim.night); void M;
});
test('Felder und Drops: saeen, wachsen, giessen, ernten, speichern',()=>{
  const {sim,out}=rig(); const y=flat(sim,0,0,6), C=sim.sys.crops, D=sim.sys.drops; sim.time=30; pos(sim,1,.5,y,.5,{held:'can'}); sim.message(1,{t:'plant',item:'s_tomato',x:2,y,z:0}); assert.equal(sim.world.get(2,y,0),0);
  for(const x of [2,3]){ sim.message(1,{t:'block',x,y:y-1,z:0,n:B.farm}); sim.message(1,{t:'plant',item:'s_tomato',x,y,z:0}); } sim.message(1,{t:'water',x:3,y,z:0}); C.c.get(`2,${y},0`).w=0; run(sim,80); assert.equal(sim.world.get(3,y,0),B.c_tomato); assert.equal(sim.world.get(2,y,0),B.c_tomato1);
  const b=rig(1,JSON.parse(JSON.stringify(sim.save()))).sim; run(b,70); assert.equal(b.world.get(2,y,0),B.c_tomato);
  sim.message(1,{t:'harvest',x:3,y,z:0}); assert.equal(sim.world.get(3,y,0),B.c_tomato0); const d=[...D.m.values()].find(d=>d.item==='tomato'); assert.ok(d.n>=2); run(sim,2); sim.message(1,{t:'dropTake',id:d.id}); sim.message(1,{t:'dropTake',id:d.id}); assert.equal(out.filter(([,m])=>m.t==='dropGone'&&m.id===d.id).length,1);
  sim.message(1,{t:'block',x:2,y:y-1,z:0,n:0}); assert.equal(sim.world.get(2,y,0),0); for(const m of [{t:'dropNew',item:'stone',n:1e9,x:0,y,z:0,vx:0,vy:0,vz:0},{t:'dropNew',item:'nix',n:1},{t:'dropTake'},{t:'plant'},{t:'water',x:'a'}]) sim.message(1,m);
  for(let i=0;i<900;i++) D.spawn('dirt',1,Math.random()*200-100,40,Math.random()*200-100); assert.ok(D.m.size<=260);
});
