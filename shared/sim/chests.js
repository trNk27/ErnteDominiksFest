/* Truhen: 24 Faecher, gehoeren allen. Wer etwas herausnimmt, bekommt es erst mit der Antwort.
   C->S chestOpen{x,y,z} chestShut{}  · mit rid: chestPut{x,y,z,slot,id,n,q} -> re{give:[Rest]}
        chestTake{x,y,z,slot,n} -> re{give}
   S->C chest{x,y,z,slots}  an alle, die gerade hineinsehen
   Fundtruhen der Welt (poi.chests [{x,y,z,loot:[[id,von,bis]]}]) fuellen sich beim ersten Oeffnen. */
import {ITEMS} from '../data/items.js';
import {BLOCKS} from '../data/blocks.js';
import {ask,near} from './ask.js';
import {int} from './sim.js';
export const CSIZE=24;
const key=(x,y,z)=>x+','+y+','+z, single=i=>!!(i.tool||i.dmg&&!i.throw||i.armor||i.vehicle||i.hoe||i.water||i.rod||i.ranged);
const max=id=>single(ITEMS[id])?1:64;
const LOOT={ // [Item, Wahrscheinlichkeit, min, max]
 tal   :[['bread',.7,1,3],['coal',.8,2,6],['s_tomato',.6,2,4],['s_wheat',.6,2,5],['torch',.6,3,8],['salt',.7,2,5],['iron',.35,1,3],['string',.5,1,4],['egg',.4,1,3]],
 schnee:[['s_berry',.9,2,5],['frost',.6,1,3],['iron',.8,2,5],['goldraw',.4,1,3],['p_heal',.4,1,1],['berry',.7,2,6]],
 wueste:[['s_chili',.9,2,5],['goldraw',.7,2,4],['iron',.6,2,5],['arrow',.6,6,14],['p_speed',.4,1,1],['chili',.7,2,6]],
 sumpf :[['s_lotus',.9,2,5],['gel',.7,2,4],['iron',.6,2,5],['string',.7,2,6],['p_heal',.4,1,1],['lotus',.7,2,6]],
 glut  :[['ember',.8,2,4],['domin',.5,1,2],['goldraw',.7,2,5],['cracker',.6,2,5],['p_str',.5,1,1],['iron',.8,3,6]]};
export default ()=>({name:"chests",m:new Map(),eyes:new Map(),opened:new Set(),
  init(sim){ this.sim=sim; sim.listen('block',({x,y,z,old})=>{ if(BLOCKS[old].id==='chest') this.spill(x,y,z); }); },
  is(x,y,z){ return int(x,-1e4,1e4)&&int(y,0,200)&&int(z,-1e4,1e4)&&BLOCKS[this.sim.world.get(x,y,z)].id==='chest'; },
  at(x,y,z){ const k=key(x,y,z); let s=this.m.get(k); if(s) return s; s=Array(CSIZE).fill(null); this.m.set(k,s);
    const c=(this.sim.world.poi.chests||[]).find(c=>c.x===x&&c.y===y&&c.z===z);
    if(c&&!this.opened.has(k)){ this.opened.add(k); let i=0;
      const l=Array.isArray(c.loot)?c.loot.map(([id,a,b])=>[id,1,a,b]):LOOT[this.sim.world.biomeAt(x,z)]||LOOT.tal;
      for(const [id,ch,a,b] of l) if(ITEMS[id]&&Math.random()<ch&&i<CSIZE){ s[i]={id,n:a+Math.floor(Math.random()*(b-a+1)),...(ITEMS[id].dish?{q:2}:{})}; i+=2; }
      this.sim.emit('loot',{x,y,z}); }
    this.sim.dirty(); return s; },

  spill(x,y,z){ const k=key(x,y,z), s=this.m.get(k)||((this.sim.world.poi.chests||[]).some(c=>c.x===x&&c.y===y&&c.z===z)&&!this.opened.has(k)?this.at(x,y,z):null); this.m.delete(k);
    if(s) for(const i of s) if(i) this.sim.sys.drops.spawn?.(i.id,i.n,x+.5,y+.6,z+.5,{q:i.q}); this.show(k,x,y,z); },
  show(k,x,y,z){ for(const [pid,o] of this.eyes) if(o===k) this.sim.send(pid,{t:'chest',x,y,z,slots:this.m.get(k)||null}); },
  put(s,id,n,q,slot=-1){ const m=max(id), fit=i=>s[i]&&s[i].id===id&&s[i].q===q&&s[i].n<m;
    const into=i=>{ const t=Math.min(n,m-(s[i]?.n||0)); if(t<=0) return; if(s[i]) s[i].n+=t; else s[i]={id,n:t,...(q?{q}:{})}; n-=t; };
    if(slot>=0&&(fit(slot)||!s[slot])) into(slot);
    for(let i=0;i<CSIZE&&n;i++) if(fit(i)) into(i); for(let i=0;i<CSIZE&&n;i++) if(!s[i]) into(i); return n; },
  leave(p){ this.eyes.delete(p.pid); },
  save(){ return {l:[...this.m].map(([k,s])=>[k,s]),o:[...this.opened]}; },
  load(d){ this.opened=new Set(Array.isArray(d.o)?d.o:[]); this.m=new Map(); for(const [k,s] of d.l||[]) if(Array.isArray(s)) this.m.set(k,Array.from({length:CSIZE},(_,i)=>s[i]&&ITEMS[s[i].id]&&s[i].n>0?s[i]:null)); },
  on:{
    chestOpen(p,{x,y,z}){ if(!this.is(x,y,z)||!near(p,{x,y,z},9)) return; const s=this.at(x,y,z); this.eyes.set(p.pid,key(x,y,z)); this.sim.send(p.pid,{t:'chest',x,y,z,slots:s}); },
    chestShut(p){ this.eyes.delete(p.pid); },
    chestPut:ask(function(p,{x,y,z,slot,id,n,q}){
      if(!this.is(x,y,z)||!near(p,{x,y,z},9)) return 'Die Truhe ist weg'; if(!Object.hasOwn(ITEMS,id)||!int(n,1,64)||q!=null&&!int(q,1,3)) return 'Das passt nicht hinein';
      const rest=this.put(this.at(x,y,z),id,n,q??undefined,int(slot,0,CSIZE-1)?slot:-1); this.sim.dirty(); this.show(key(x,y,z),x,y,z);
      return rest===n?'Die Truhe ist voll':rest?{give:[[id,rest,q]]}:{};
    }),
    chestTake:ask(function(p,{x,y,z,slot,n}){
      if(!this.is(x,y,z)||!near(p,{x,y,z},9)) return 'Die Truhe ist weg'; const s=this.at(x,y,z), i=int(slot,0,CSIZE-1)?s[slot]:null; if(!i||!int(n,1,64)) return 'Das hat schon jemand genommen';
      const t=Math.min(n,i.n); i.n-=t; if(!i.n) s[slot]=null; this.sim.dirty(); this.show(key(x,y,z),x,y,z); return {give:[[i.id,t,i.q]]};
    }),
  }});
