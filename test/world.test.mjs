// node --test test/     Welt: gleich in jeder Reihenfolge, alle Orte zu Fuss erreichbar
import test from 'node:test'; import assert from 'node:assert/strict';
import {World,festUpgrade,H,HALF} from '../shared/world.js';
import {B,BLOCKS} from '../shared/data/blocks.js';
import {ITEMS} from '../shared/data/items.js';
import {RECIPES} from '../shared/data/recipes.js';
const SEED=20261225;
const key=(x,y,z)=>((x+256)*512+(z+256))*96+y;
export function reach(w,from){                                 // Fluten in Laufschritten: 1 hoch, 3 runter, kein Wasser
  const seen=new Set(), q=[[Math.floor(from.x),from.y,Math.floor(from.z)]]; seen.add(key(...q[0]));
  const free=(x,y,z)=>{ const b=w.get(x,y,z); return BLOCKS[b].pass&&b!==B.lava&&b!==B.water; }, floor=(x,y,z)=>w.solid(x,y,z)&&w.get(x,y,z)!==B.fence;
  for(let i=0;i<q.length;i++){ const [x,y,z]=q[i]; for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=x+dx,c=z+dz; if(a<-HALF||a>=HALF||c<-HALF||c>=HALF) continue;
    for(let dy=1;dy>=-3;dy--){ const b=y+dy; if(!floor(a,b-1,c)||!free(a,b,c)||!free(a,b+1,c)) continue; if(dy===1&&!free(x,y+2,z)) continue; if(dy<0&&!free(a,y+1,c)) continue; const k=key(a,b,c); if(!seen.has(k)){ seen.add(k); q.push([a,b,c]); } break; } } }
  return (p,r=1)=>{ const X=Math.floor(p.x),Z=Math.floor(p.z); for(let a=-r;a<=r;a++) for(let c=-r;c<=r;c++) for(let b=-1;b<=1;b++) if(seen.has(key(X+a,p.y+b,Z+c))) return true; return false; };
}
test('gleiche Welt in jeder Reihenfolge',()=>{
  const a=new World(SEED), b=new World(SEED), l=[]; for(let x=-32;x<32;x+=3) for(let z=-32;z<32;z+=5) l.push([x,z],[x+1<32?x+1:x,z]);
  const A=new Map(l.map(([x,z])=>[x+','+z,a.gen(x,z)])); for(const [x,z] of l.reverse()) assert.deepEqual(Buffer.from(b.gen(x,z)),Buffer.from(A.get(x+','+z)));
});
test('Baeume brechen an Chunkgrenzen nicht ab',()=>{           // Laub an der Grenze hat drueben Fortsetzung oder Luft, nie Stammstummel ohne Krone
  const w=new World(SEED); let logs=0,bad=0; for(let x=-120;x<120;x+=1) for(let z of [-65,-64,47,48]) for(let y=26;y<60;y++) if(w.get(x,y,z)===B.birchlog){ logs++; if(w.get(x,y+1,z)===0) bad++; } assert.equal(bad,0);
});
test('alle Orte liegen frei und sind zu Fuss erreichbar',()=>{
  const w=new World(SEED), p=w.poi, ok=reach(w,p.spawn);
  const must=[['counter',p.counter],['manni',p.manni],['shrine',p.shrine,2],...p.queue.map((q,i)=>['queue'+i,q]),...p.customerPath.map((q,i)=>['pfad'+i,q]),...p.jannes.map(q=>[q.id,q]),...p.waystones.map(q=>['stein_'+q.id,q,2]),
    ...p.villages.map(q=>[q.id,q,4]),...p.bosses.map(q=>[q.kind,q,2]),...p.guards.map((q,i)=>['wache'+i,q]),...p.landmarks.map(q=>[q.id,q,4]),...p.chests.map((q,i)=>['truhe'+i+' '+q.x+','+q.y+','+q.z,q,2])];
  const L=w.terrain; must.push(['leuchtturm oben',{x:158,y:L.flat('leucht').y+21,z:161}],['muehle oben',{x:-25,y:L.flat('muehle').y+6,z:-53},1]);
  const bad=must.filter(([n,q,r])=>!ok(q,r||0)).map(m=>m[0]+' '+[m[1].x,m[1].y,m[1].z]); assert.deepEqual(bad,[]);
  for(const c of p.chests){ assert.equal(w.get(c.x,c.y,c.z),B.chest); for(const [id,a,b] of c.loot) assert.ok(ITEMS[id]&&a<=b,id); }
  for(const s of p.waystones) assert.equal(w.get(s.x,s.y,s.z),B.waystone); for(const b of p.bosses) assert.equal(w.get(b.x,b.y,b.z),B.altar); assert.equal(w.get(p.shrine.x,p.shrine.y,p.shrine.z),B.shrine);
  assert.deepEqual(p.jannes.map(j=>j.give).sort(),RECIPES.filter(r=>r.from==='jannes').map(r=>r.id).sort());
});
test('Ausbau verbaut nichts und laesst Stationen stehen',()=>{
  const w=new World(SEED), p=w.poi; w.set(8,28,-7,B.oven);
  for(let l=2;l<=10;l++){ const u=festUpgrade(w,l); assert.ok(u.length>30,'Stufe '+l); for(const [x,y,z,n] of u){ assert.ok(BLOCKS[n]&&y>0&&y<H); w.set(x,y,z,n); } }
  assert.equal(w.get(8,28,-7),B.oven); const ok=reach(w,p.spawn);
  for(const q of [p.counter,p.manni,...p.queue,...p.customerPath]) assert.ok(ok(q,0),JSON.stringify(q)); for(let x=-4;x<=4;x++) assert.equal(w.get(x,28,-4),B.counter);
  assert.ok(ok({x:20,y:41,z:20},2),'Glockenturm oben'); assert.ok(ok(p.waystones.find(s=>s.id==='west'),2)&&ok(p.waystones.find(s=>s.id==='ost'),2)&&ok(p.waystones.find(s=>s.id==='sued'),2));
});
test('Zutaten und Erze sind da',()=>{
  const w=new World(SEED), n={}; for(let x=-32;x<32;x++) for(let z=-32;z<32;z++) if((x+z)%2===0) for(const b of w.gen(x,z)) n[b]=(n[b]||0)+1;
  for(const id of ['coalore','saltore','ironore','goldore','domore','fruit','shroom','c_wheat','c_tomato','c_corn','c_pepper','c_berry','c_chili','c_lotus','reed']) assert.ok(n[B[id]]>40,id+' '+n[B[id]]);
});
