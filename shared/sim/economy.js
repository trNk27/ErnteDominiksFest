/* Kasse, Laden, Ruf und Stufe, gelernte Rezepte, Ausbau. Alles gehoert dem Team.
   C->S (alle mit rid, siehe ask.js)
     buy{id,k}          k Packungen aus dem Laden       -> re{give,sum}
     sell{l:[[id,n,q]]} an Manni                        -> re{sum}
     up{id}             naechste Ausbaustufe             -> re{}
     trade{give}        Zutaten gegen Rezept bei Jannes  -> re{learn}
     shrine{}           Rezept am Schrein                -> re{learn}
   S->C eco{money,xp,level,known,ups,dish,day}  bei jeder Aenderung (hoechstens einmal je Takt)
        level{level} · learned{id,pid} · upped{id,n,pid}
   API: money xp level known ups · earn(sum,pid) spend(sum) addXp(n) can(id) learn(id,pid) up(id) */
import {PRICES,SHOP,LEVELS,MAXLVL,UPGRADES,TRADES,QUAL,levelOf,dishOfDay,sellPrice,can} from '../data/economy.js';
import {RECIPES,recipeOf} from '../data/recipes.js';
import {ITEMS} from '../data/items.js';
import {festUpgrade} from '../world.js';
import {ask,near} from './ask.js';
import {int,num} from './sim.js';
export default ()=>({name:'economy',money:0,xp:0,level:1,known:new Set(),ups:{},dish:null,dishDay:0,begun:false,touched:false,
  init(sim){ this.sim=sim;
    sim.listen('day',()=>this.newDish());
    sim.listen('mobKilled',({kind,xp})=>{ if(num(xp,0,2000)) this.addXp(xp); });
  },
  // -- fuer andere Systeme
  earn(sum,pid){ sum=Math.round(sum); if(!(sum>0)) return; this.money=Math.min(9999999,this.money+sum); this.touch(); },
  spend(sum){ if(!(sum>=0)||this.money<sum) return false; this.money-=sum; this.touch(); return true; },
  addXp(n){ n=Math.round(n); if(!(n>0)) return; this.xp=Math.min(9999999,this.xp+n); this.touch();
    while(this.level<levelOf(this.xp)) this.levelUp(); },
  levelUp(){ this.level++;
    for(const [x,y,z,n] of festUpgrade(this.sim.world,this.level)||[]) this.sim.setBlock(x,y,z,n);
    this.sim.broadcast({t:'level',level:this.level}); this.sim.emit('level',{level:this.level}); },
  can(id){ const r=recipeOf(id); return !!r&&can(r,this); },
  learn(id,pid){ if(this.known.has(id)) return false; this.known.add(id); this.touch();
    this.sim.broadcast({t:'learned',id,pid}); this.sim.emit('learned',{id,pid}); return true; },
  up(id){ return this.ups[id]||0; },
  dishes(){ return RECIPES.filter(r=>ITEMS[r.id].dish&&r.id!=='feast'&&can(r,this)).map(r=>r.id); },
  newDish(){ this.dishDay=this.sim.day; this.dish=dishOfDay(this.sim.day,this.dishes()); this.touch(); },
  touch(){ this.touched=true; this.sim.dirty(); },
  state(){ return {money:this.money,xp:this.xp,level:this.level,known:[...this.known],ups:this.ups,dish:this.dish,day:this.dishDay}; },
  // -- Ablauf
  join(){ if(!this.begun){ this.begun=true; for(const [x,y,z,n] of festUpgrade(this.sim.world,1)||[]) this.sim.world.set(x,y,z,n); } if(this.dishDay!==this.sim.day) this.newDish(); },
  tick(){ if(this.touched){ this.touched=false; this.sim.broadcast({t:'eco',...this.state()}); } },
  snapshot(){ return this.state(); },
  save(){ return {...this.state(),begun:this.begun}; },
  load(d){ this.money=num(d.money,0,1e7)?Math.floor(d.money):0; this.xp=num(d.xp,0,1e7)?Math.floor(d.xp):0; this.level=levelOf(this.xp); this.begun=!!d.begun;
    this.known=new Set((Array.isArray(d.known)?d.known:[]).filter(recipeOf)); this.dish=ITEMS[d.dish]?d.dish:null; this.dishDay=d.day|0;
    this.ups={}; for(const id in UPGRADES) if(int(d.ups?.[id],1,UPGRADES[id].steps.length)) this.ups[id]=d.ups[id]; },
  on:{
    buy:ask(function(p,{id,k=1}){
      const s=SHOP.find(s=>s.id===id); if(!s||!int(k,1,20)) return 'Gibt es hier nicht';
      if(!near(p,this.sim.world.poi.manni,14)) return 'Geh näher zu Manni';
      if(this.level<s.lvl) return `Erst ab Stufe ${s.lvl}`;
      if(!this.spend(s.price*k)) return `Dir fehlen ${s.price*k-this.money} €`;
      this.sim.emit('bought',{id,n:s.n*k,pid:p.pid}); return {give:[[id,s.n*k]],sum:s.price*k};
    }),
    sell:ask(function(p,{l}){
      if(!Array.isArray(l)||!l.length||l.length>40) return 'Nichts zu verkaufen';
      if(!near(p,this.sim.world.poi.manni,14)) return 'Geh näher zu Manni';
      let sum=0; for(const e of l){ if(!Array.isArray(e)) return 'Das kauft Manni nicht'; const [id,n,q]=e;
        if(!Object.hasOwn(PRICES,id)||!int(n,1,999)||(ITEMS[id].dish?!int(q??1,1,3):q!=null)) return 'Das kauft Manni nicht'; sum+=sellPrice(id,q,this.dish)*n; }
      this.earn(sum,p.pid); this.addXp(sum*.03); for(const [id,n] of l) this.sim.emit('sold',{id,n,sum,pid:p.pid});
      return {sum,l};
    }),
    up:ask(function(p,{id}){
      const u=Object.hasOwn(UPGRADES,id)&&UPGRADES[id], n=this.up(id), s=u&&u.steps[n]; if(!s) return 'Mehr geht nicht';
      if(!near(p,this.sim.world.poi.manni,14)) return 'Geh näher zu Manni';
      if(this.level<s[1]) return `Erst ab Stufe ${s[1]}`; if(!this.spend(s[0])) return `Dir fehlen ${s[0]-this.money} €`;
      this.ups[id]=n+1; this.touch(); this.sim.broadcast({t:'upped',id,n:n+1,pid:p.pid}); this.sim.emit('upped',{id,n:n+1,pid:p.pid}); return {up:id};
    }),
    trade:ask(function(p,{give}){
      const w=Object.hasOwn(TRADES,give)&&TRADES[give], j=(this.sim.world.poi.jannes||[]).find(j=>j.give===give&&near(p,j,14));
      if(!w||!j) return 'Geh näher zu Jannes'; if(this.known.has(give)) return 'Das Rezept kennt ihr schon';
      this.learn(give,p.pid); return {learn:give};                    // Zutaten nahm der Client beim Fragen heraus
    }),
    shrine:ask(function(p){
      if(!near(p,this.sim.world.poi.shrine,10)) return 'Geh näher zum Schrein'; if(this.known.has('lsd')) return 'Das Rezept kennt ihr schon';
      this.learn('lsd',p.pid); return {learn:'lsd'};
    }),
  }});
export {LEVELS,MAXLVL,QUAL};
