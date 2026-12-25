/* Gefuehrte Aufgaben und Tagesaufgaben. Zaehlt mit, was in der Simulation geschieht; was nur
   der Client weiss (Herstellen, Essen, Angeln), meldet er mit did.
   C->S did{k:'craft'|'eat'|'fish',id,n}
   S->C quests{cur,have,daily:[{id,n,have,done,dish}],day} · questDone{id,daily,money,xp}
   Zaehler: harvest mine place plant craft cook cook3 serve sell learn up kill biome village way loot fish eat (je :<id> und :*),
            night:* special:* combo5 fest:won, dazu 'level' als Stand */
import {STEPS,DAILY,dailyPay} from '../data/quests.js';
import {BLOCKS} from '../data/blocks.js';
import {ITEMS} from '../data/items.js';
import {MOBS} from '../data/mobs.js';
import {gift} from './ask.js';
import {int} from './sim.js';
const DID={craft:1,eat:1,fish:1};
export default ()=>({name:'quests',c:{},cur:0,day:0,daily:[],touched:false,t:0,wait:0,
  init(sim){ this.sim=sim; const on=(e,f)=>sim.listen(e,f);
    on('block',({n,old,pid})=>{ if(pid==null) return; const o=BLOCKS[old], b=BLOCKS[n];
      if(!n&&o.ripe&&!this.sim.sys.drops.mute) this.add('harvest',o.drop); else if(!n&&o.drop&&!o.crop&&!o.ripe) this.add('mine',o.drop); if(n&&!b.crop&&!b.ripe) this.add('place',b.id); });
    on('harvest',({item,n,pid})=>{ if(pid==null) return; this.add('harvest',item,n); }); on('plant',({item})=>this.add('plant',item));
    on('cooked',({id,n,q})=>{ this.add('cook',id,n); if(q>=3) this.add('cook3',id,n); });
    on('order',({id,done,k,combo})=>{ if(!done) return; this.add('serve',id); if(k!=='normal') this.add('special',k); if(combo&&combo%5===0) this.raw('combo5'); });
    on('sold',({id,n})=>this.add('sell',id,n)); on('learned',({id})=>this.add('learn',id)); on('upped',({id})=>this.add('up',id));
    on('mobKilled',({kind})=>{ if(MOBS[kind]?.xp) this.add('kill',kind); }); on('way',({id})=>this.add('way',id)); on('loot',()=>this.raw('loot:*'));
    on('dawn',()=>this.raw('night:*')); on('level',()=>this.touch()); on('fest',({won})=>{ if(won) this.raw('fest:won'); }); on('day',()=>this.newDay()); },
  raw(k,n=1){ this.c[k]=(this.c[k]||0)+n; this.touch(); },
  add(k,id,n=1){ this.raw(k+':'+id,n); this.raw(k+':*',n); },
  touch(){ this.touched=true; this.sim.dirty(); },
  get(key){ return key==='level'?this.sim.sys.economy.level:this.c[key]||0; },
  newDay(){ const {day}=this.sim, l=this.sim.sys.economy.level; if(this.day===day) return; this.day=day;
    const pool=DAILY.filter(d=>d.lvl<=l), out=[]; let h=(day*48271+11)%2147483647;
    if(day===1){ out.push(pool.find(d=>d.id==='serve'),pool.find(d=>d.id==='pluck'),pool.find(d=>d.id==='wood')); }
    else while(out.length<3&&pool.length){ h=(h*48271)%2147483647; out.push(pool.splice(h%pool.length,1)[0]); }
    this.daily=out.map(d=>({id:d.id,n:d.n(l),l,base:this.get(d.key),done:false})); this.touch(); },
  join(){ this.newDay(); },
  reward(o){ const e=this.sim.sys.economy; if(o.money) e.earn(o.money); if(o.xp) e.addXp(o.xp); if(o.give) for(const pid of this.sim.players.keys()) gift(this.sim,pid,o.give,'Belohnung'); },
  tick(dt){
    if((this.t+=dt)>1){ this.t=0; const {world}=this.sim; for(const p of this.sim.players.values()) if(p.ready){
      const b=world.biomeAt(p.x,p.z); if(!this.c['biome:'+b]) this.raw('biome:'+b);
      for(const [i,v] of (world.poi.villages||[]).entries()){ const k='village:'+(v.id??i); if(!this.c[k]&&(p.x-v.x)**2+(p.z-v.z)**2<(v.r||18)**2) this.add('village',v.id??i); } } }
    if(!this.touched&&!(this.wait>0)) return;
    if((this.wait-=dt)<=0){ const s=STEPS[this.cur];                    // hoechstens eine Aufgabe je 1,2 s, sonst liest niemand mit
      if(s&&this.get(s.key)>=s.n){ this.cur++; this.wait=1.2; this.touched=true; this.reward(s); this.sim.broadcast({t:'questDone',id:s.id,money:s.money||0,xp:s.xp||0}); this.sim.emit('quest',{id:s.id}); }
      for(const d of this.daily){ const D=DAILY.find(x=>x.id===d.id); if(D&&!d.done&&this.get(D.key)-d.base>=d.n){ d.done=true; const r=dailyPay(D,d.l); this.reward(r); this.touched=true; this.sim.broadcast({t:'questDone',daily:d.id,n:d.n,...r}); } } }
    if(this.touched){ this.touched=false; this.sim.broadcast({t:'quests',...this.state()}); }
  },
  state(){ const s=STEPS[this.cur]; return {cur:this.cur,have:s?Math.min(s.n,this.get(s.key)):0,day:this.day,
    daily:this.daily.map(d=>({id:d.id,n:d.n,l:d.l,done:d.done,have:d.done?d.n:Math.min(d.n,Math.max(0,this.get(DAILY.find(x=>x.id===d.id).key)-d.base))}))}; },
  snapshot(){ return this.state(); },
  save(){ return {c:this.c,cur:STEPS[this.cur]?.id||'end',day:this.day,daily:this.daily}; },
  load(d){ this.c={}; for(const k in d.c||{}) if(int(d.c[k],0,1e9)) this.c[k]=d.c[k]; const i=STEPS.findIndex(s=>s.id===d.cur); this.cur=d.cur==='end'?STEPS.length:Math.max(0,i); this.day=d.day|0;
    this.daily=(Array.isArray(d.daily)?d.daily:[]).filter(x=>DAILY.some(D=>D.id===x?.id)); },
  on:{ did(p,{k,id,n=1}){ if(!Object.hasOwn(DID,k)||!Object.hasOwn(ITEMS,id)||!int(n,1,640)) return; this.add(k,id,n); } }});
