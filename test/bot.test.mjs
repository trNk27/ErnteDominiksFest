/* Ein Bot spielt die ersten Tage nur ueber Nachrichten, wie es der Browser tut: pfluecken,
   aufheben, kochen, bedienen, verkaufen, Holz holen, bauen. Er zaehlt jeden Gegenstand mit. */
import test from 'node:test'; import assert from 'node:assert/strict';
import {rig} from './rig.mjs';
import {STEPS} from '../shared/data/quests.js'; import {B,BLOCKS} from '../shared/data/blocks.js'; import {recipeOf} from '../shared/data/recipes.js'; import {ITEMS} from '../shared/data/items.js';
function bot(r,pid=1){ const {sim}=r, bag=new Map(); let read=0, walked=0; const p=()=>sim.players.get(pid), n=id=>[...bag].reduce((a,[k,v])=>a+(k.split('|')[0]===id?v:0),0);
  const add=(id,k,q)=>{ const s=id+'|'+(q||''); bag.set(s,(bag.get(s)||0)+k); assert.ok(bag.get(s)>=0,'im Minus: '+s); };
  const mail=()=>{ for(;read<r.out.length;read++){ const [to,m]=r.out[read]; if(to!==pid) continue; if(m.t==='gift') for(const [i,k,q] of m.l) add(i,k,q); if(m.t==='dropGone'&&m.pid===pid) add(m.item,m.n,m.q); if(m.t==='dish') add(m.id,m.n,m.q); if(m.t==='plantNo') add(m.item,1); } };
  const ask=(m,take=[])=>{ for(const [i,k,q] of take) add(i,-k,q); const a=r.ask(pid,m); if(a.ok) for(const [i,k,q] of a.give||[]) add(i,k,q); else for(const [i,k,q] of take) add(i,k,q); mail(); return a; };
  const wait=s=>{ r.run(s,.05); mail(); };
  const go=o=>{ const q=p(), d=Math.hypot(o.x-q.x,o.z-q.z); walked+=d; wait(d/5.5); sim.message(pid,{t:'pos',x:o.x,y:o.y,z:o.z,yaw:0,pitch:0,hp:20,food:20,held:null,armor:null,skin:0,state:''}); };
  const find=(ids,rad=40)=>{ const S=new Set(ids.map(i=>B[i])), q=p(); let b=null,bd=1e9; for(let x=-rad;x<=rad;x++) for(let z=-rad;z<=rad;z++) for(let y=-8;y<=8;y++){ const X=Math.floor(q.x)+x,Y=Math.floor(q.y)+y,Z=Math.floor(q.z)+z; if(!S.has(sim.world.get(X,Y,Z))) continue; const d=x*x+z*z+y*y*2; if(d<bd){ bd=d; b={x:X,y:Y,z:Z}; } } return b; };
  const grab=()=>{ for(const d of [...sim.sys.drops.m.values()]) if(Math.hypot(d.x-p().x,d.y-p().y,d.z-p().z)<8) sim.message(pid,{t:'dropTake',id:d.id}); mail(); };
  const break_=ids=>{ const c=find(ids); assert.ok(c,'nichts gefunden: '+ids); go({x:c.x+.5,y:c.y+1,z:c.z+.5}); const b=BLOCKS[sim.world.get(c.x,c.y,c.z)]; if(b.ripe) sim.message(pid,{t:'harvest',...c}); else sim.message(pid,{t:'block',...c,n:0}); wait(.6); grab(); };
  const cook=(id,k=1,score=.9)=>{ const R=recipeOf(id), c=find([R.at],60); go({x:c.x+.5,y:c.y+1,z:c.z+1.5}); const a=ask({t:'cook',...c,id,n:k},Object.entries(R.in).map(([i,m])=>[i,m*k])); assert.ok(a.ok,a.why); wait(9); return ask({t:'cookEnd',...c,score}); };
  const craft=(id,k=1)=>{ const R=recipeOf(id); for(const i in R.in) add(i,-R.in[i]*k); add(id,R.n*k); sim.message(pid,{t:'did',k:'craft',id,n:R.n*k}); };
  const serve=id=>{ go(sim.world.poi.counter); const g=sim.sys.orders.l.find(g=>g.st==='wait'&&g.want.some(w=>!w[1]&&w[0]===id)); if(!g) return null; const k=[...bag].find(([s,v])=>v>0&&s.startsWith(id+'|'))[0], q=+k.split('|')[1]; const a=ask({t:'serve',oid:g.id,item:id,q},[[id,1,q]]); assert.ok(a.ok,a.why); return a; };
  return {bag,n,add,ask,wait,go,find,grab,break_,cook,craft,serve,p,walked:()=>walked}; }
const cur=r=>STEPS[r.sim.sys.quests.cur]?.id;

test('Bot: in den ersten zwei Minuten gekocht und bedient, danach geht es ohne Lücke weiter',t=>{
  const r=rig(), b=bot(r), e=r.sim.sys.economy, T=()=>Math.round(r.sim.time-t0); b.go(r.sim.world.poi.spawn); const t0=r.sim.time, log=[];
  while(b.n('dominik')<2) b.break_(['fruit','c_dominik']); b.wait(1.5); assert.equal(cur(r),'a2');
  b.cook('compote'); b.wait(1.5); assert.equal(cur(r),'a3');
  let w=0; while(!b.serve('compote')){ b.wait(1); assert.ok(++w<60,'kein Gast'); } log.push('erster Gast '+T()+' s'); assert.ok(T()<110,'erster Gast bedient nach '+T()+' s'); assert.ok(e.money>=15);
  while(r.sim.sys.quests.get('serve:*')<3){ while(b.n('dominik')<4) b.break_(['fruit','c_dominik']); b.cook('compote',e.up('topf')?2:1); if(b.n('dominik')>=2) b.cook('compote'); w=0; while(b.n('compote')&&w++<50) if(!b.serve('compote')) b.wait(1); } b.wait(3); log.push('drei Gäste '+T()+' s'); assert.equal(cur(r),'a5');
  while(b.n('dominik')<3) b.break_(['fruit','c_dominik']); b.go(r.sim.world.poi.manni); const m0=e.money, s=b.ask({t:'sell',l:[['dominik',3]]},[['dominik',3,'']]); assert.ok(s.ok); assert.equal(e.money-m0,s.sum); b.wait(2.5); assert.equal(b.n('s_dominik')>=4,true); assert.equal(cur(r),'a6');
  while(b.n('log')<5) b.break_(['log','cherrylog','pinelog']); b.wait(1.5); assert.equal(cur(r),'a7');
  b.craft('plank',4); b.craft('bench'); b.wait(1.5); b.add('bench',-1); const o=r.sim.world.poi.counter; let c={x:Math.floor(o.x)+5,y:0,z:Math.floor(o.z)+5}; c.y=Math.floor(r.sim.world.surfaceY(c.x,c.z)); while(r.sim.world.get(c.x,c.y,c.z)) c.y++; b.go({x:c.x+1.5,y:c.y,z:c.z+.5}); r.sim.message(1,{t:'block',...c,n:B.bench}); b.wait(1.5); assert.equal(cur(r),'a9');
  log.push('Werkbank steht '+T()+' s, Stufe '+e.level); assert.ok(e.level>=2,'Stufe '+e.level); assert.ok(T()<600); t.diagnostic(log.join(' · ')+` · gelaufen ${Math.round(b.walked())} m · ${e.money} €`);
});
test('Zwei Bots bedienen gleichzeitig: jede Bestellung zahlt einmal, kein Gericht verschwindet',()=>{
  const r=rig(null,2), A=bot(r,1), C=bot(r,2), e=r.sim.sys.economy, o=r.sim.sys.orders; for(const x of [A,C]){ x.go(r.sim.world.poi.counter); x.add('compote',30,2); }
  let paid=0, served=0; for(let k=0;k<200&&served<14;k++){ A.wait(1); for(const g of o.l.filter(g=>g.st==='wait')){ const offen=g.want.filter(w=>!w[1]).length, res=[A,C].map(x=>x.ask({t:'serve',oid:g.id,item:'compote',q:2},[['compote',1,2]])).filter(a=>a.ok); assert.ok(res.length<=offen); for(const a of res){ paid+=a.sum+a.tip; served++; } } }
  assert.ok(served>=5,'bedient: '+served); const boni=r.out.filter(([p,m])=>p===1&&m.t==='questDone').reduce((a,[,m])=>a+(m.money||0),0); assert.equal(e.money,paid+boni); assert.equal(A.n('compote')+C.n('compote'),60-served);
});
