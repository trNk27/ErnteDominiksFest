/* Topf, Backofen, Trankkessel: wer gerade was kocht. Zutaten nimmt der Client beim
   Anfragen heraus; am Ende bekommt er das Gericht mit der Guete, die die Simulation festlegt.
   C->S cook{x,y,z,id,n,quick,rid}  -> re{}            Station belegt
        cookEnd{x,y,z,score,rid}    -> re{give,q}      score 0..1 aus dem Minispiel
        cookStop{x,y,z}                                 abgebrochen: Zutaten zurueck (gift)
        cookHelp{x,y,z}                                 Mitspieler helfen: Guete steigt
   S->C station{x,y,z,s:null|{id,n,pid,nm,mode,left,help}} · dish{id,n,q}  ("Schnell kochen" ist fertig)
   Ereignis im Sim: 'cooked'{id,n,q,pid} */
import {recipeOf} from '../data/recipes.js';
import {PORTIONS} from '../data/economy.js';
import {ITEMS} from '../data/items.js';
import {ask,near,gift} from './ask.js';
import {BLOCKS} from '../data/blocks.js';
import {num,int} from './sim.js';
export const STATIONS=['pot','oven','alchemy'], QUICK=2.5, HOLD=60;
export const starsFor=s=>s>=.8?3:s>=.42?2:1;
const key=(x,y,z)=>x+','+y+','+z;
export default ()=>({name:'stations',m:new Map(),
  init(sim){ this.sim=sim; sim.listen('block',({x,y,z})=>{ if(this.m.has(key(x,y,z))) this.abort(key(x,y,z)); }); },
  pub(k){ const s=this.m.get(k), [x,y,z]=k.split(',').map(Number); this.sim.broadcast({t:'station',x,y,z,s:s?this.view(s):null}); },
  view:s=>({id:s.id,n:s.n,pid:s.pid,nm:s.nm,mode:s.mode,left:Math.max(0,s.left),help:s.help}),
  back:s=>Object.entries(recipeOf(s.id).in).map(([id,n])=>[id,n*s.n]),
  abort(k){ const s=this.m.get(k); if(!s) return; this.m.delete(k); this.pub(k); gift(this.sim,s.pid,this.back(s),'Zutaten zurück'); },
  leave(p){ for(const [k,s] of this.m) if(s.pid===p.pid){ this.m.delete(k); this.pub(k); const [x,y,z]=k.split(',').map(Number); for(const [id,n] of this.back(s)) this.sim.sys.drops.spawn?.(id,n,x+.5,y+1.2,z+.5,{}); } },
  finish(k,q){ const s=this.m.get(k); this.m.delete(k); this.pub(k); const out=recipeOf(s.id).n*s.n; this.sim.emit('cooked',{id:s.id,n:out,q,pid:s.pid}); return [s.id,out,...(ITEMS[s.id].dish?[q]:[])]; },
  tick(dt){ for(const [k,s] of this.m){ s.left-=dt; s.age+=dt; if(s.left>0) continue;
    const pid=s.pid,[id,n,q]=this.finish(k,1); this.sim.send(pid,{t:'dish',id,n,q}); } },          // auch wer das Minispiel vergisst, verliert nichts
  snapshot(){ return [...this.m].map(([k,s])=>[k,this.view(s)]); },
  on:{
    cook:ask(function(p,{x,y,z,id,n,quick}){
      if(!int(x,-1e4,1e4)||!int(y,0,200)||!int(z,-1e4,1e4)||!int(n,1,PORTIONS[3])||typeof id!=='string') return 'Das geht hier nicht';
      const r=recipeOf(id), k=key(x,y,z), eco=this.sim.sys.economy, b=BLOCKS[this.sim.world.get(x,y,z)];
      if(!r||!r.mini||b.id!==r.at) return 'Das geht hier nicht'; if(!near(p,{x,y,z},9)) return 'Geh näher heran';
      if(!eco.can(id)) return 'Dieses Rezept kennt ihr noch nicht'; if(n>PORTIONS[eco.up('topf')]) return 'So viel passt nicht in den Topf';
      const busy=this.m.get(k); if(busy) return `${busy.nm} kocht hier gerade`;
      for(const [k2,s] of this.m) if(s.pid===p.pid) this.abort(k2);
      this.m.set(k,{id,n,pid:p.pid,nm:p.name,mode:quick?'quick':'mini',left:quick?QUICK+.5*n:HOLD,age:0,help:0}); this.pub(k); return {};
    }),
    cookEnd:ask(function(p,{x,y,z,score}){
      const k=key(x,y,z), s=this.m.get(k); if(!s||s.pid!==p.pid||s.mode!=='mini') return 'Hier kocht gerade nichts';
      const q=s.age<2||!num(score,0,1)?1:starsFor(Math.min(1,score+s.help)); return {give:[this.finish(k,q)],q,help:s.help};
    }),
    cookStop(p,{x,y,z}){ const k=key(x,y,z), s=this.m.get(k); if(s&&s.pid===p.pid&&s.mode==='mini') this.abort(k); },
    cookHelp(p,{x,y,z}){ const k=key(x,y,z), s=this.m.get(k); if(!s||s.pid===p.pid||s.mode!=='mini'||!near(p,{x,y,z},9)||s.age-(s.hT||-9)<.4) return; s.hT=s.age; s.help=Math.min(.3,s.help+.05); this.pub(k); },
  }});
