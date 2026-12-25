/* Gaeste und Bestellungen an der Theke.
   Ein Gast kommt den Weg herauf ('in'), wartet am Platz ('wait'), geht zufrieden oder
   verstimmt ('out'). Wo er gerade steht, rechnet guestPos() auf beiden Seiten aus der
   Startzeit aus — es werden keine Positionen gefunkt.
   S->C orders{l:[Gast],combo,menu:[Gericht],off:[Gericht],open}
          Gast {id,k,look,nm,slot,st,t0,pat,max,want:[[Gericht,erledigt]],q,happy}  k: siehe KINDS
        served{oid,pid,id,q,sum,tip,xp,combo,done}   fuer alle, zum Anzeigen
        guestLeft{oid,nm}                            verstimmt gegangen
   C->S serve{oid,item,q,rid} -> re{sum,tip,xp,done,give?}   menu{id,on}  Gericht auf/von der Karte
   API fuer fest.js: party(null | {gap,patience})  Akkord unabhaengig von der Tageszeit */
import {PRICES,QUAL,ORDER_MUL,TEAMXP,dishXp,can} from '../data/economy.js';
import {RECIPES,recipeOf} from '../data/recipes.js';
import {ITEMS} from '../data/items.js';
import {ask,near} from './ask.js';
import {int} from './sim.js';
export const OPEN=[.03,.55], RUSH=[.26,.36], WALK=2.6;
// q  Mindestguete · pay/xp Faktor · pat Geduld-Faktor
export const KINDS={
 normal:{nm:'Gast',pay:1,xp:1,pat:1},
 neu   :{nm:'Neugieriger Gast',pay:1.5,xp:1.5,pat:2.2,txt:'möchte etwas Neues probieren und zahlt mehr'},
 family:{nm:'Familie',pay:1.15,xp:1.1,pat:1.7,txt:'bestellt gleich mehrere Gerichte'},
 picky :{nm:'Feinschmecker',pay:1.5,xp:1.4,pat:1,q:2,txt:'nimmt nur Gerichte ab zwei Sternen'},
 critic:{nm:'Kritiker',pay:2,xp:3,pat:1.2,q:2,txt:'bringt dreifachen Ruf, will aber mindestens zwei Sterne'},
 vip   :{nm:'Gast von weit her',pay:2,xp:2,pat:1.6,txt:'zahlt doppelt und bringt ein Geschenk mit'},
};
const NAMES=['Rosi','Hannes','Lore','Toni','Vroni','Sepp','Gitti','Franz','Resi','Karl','Burgi','Alois','Traudl','Xaver','Zenzi','Poldi','Mizzi','Ferdl','Hedi','Schorsch','Leni','Wastl','Annerl','Korbinian'];
const VIPDISH=['sundae','chilicon','sushi','pizza','soup','burger'], GIFTS=[['domin',1],['gold',2],['frost',3],['ember',3],['gel',3],['s_berry',3],['s_chili',3],['s_lotus',3]];
export const pathOf=(poi,slot)=>[...poi.customerPath,poi.queue[slot]||poi.queue[0]];
const seg=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
export const walkTime=(poi,slot)=>{ const p=pathOf(poi,slot); let d=0; for(let i=1;i<p.length;i++) d+=seg(p[i-1],p[i]); return d/WALK; };
export function guestPos(poi,g,time){                                     // -> {x,y,z,yaw,walk}
  const p=pathOf(poi,g.slot), end=p[p.length-1], c=poi.counter;
  const face={x:end.x,y:end.y,z:end.z,yaw:Math.atan2(end.x-c.x,end.z-c.z),walk:false};
  if(Math.abs(end.z-c.z)>Math.abs(end.x-c.x)) face.yaw=end.z>c.z?0:Math.PI; else face.yaw=end.x>c.x?Math.PI/2:-Math.PI/2;
  if(g.st==='wait') return face;
  if(g.st==='out') p.reverse();
  let d=(time-g.t0)*WALK*(g.st==='out'?1.25:1); if(d<0) d=0;
  for(let i=1;i<p.length;i++){ const a=p[i-1],b=p[i],l=seg(a,b); if(d<l){ const f=d/l; return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f,yaw:Math.atan2(a.x-b.x,a.z-b.z),walk:true}; } d-=l; }
  return g.st==='out'?{...p[p.length-1],yaw:0,walk:false}:face;
}
export const comboBonus=c=>Math.min(.4,Math.max(0,c-1)*.04);
export default ()=>({name:'orders',l:[],seq:1,next:6,combo:0,menu:new Set(),off:new Set(),served:0,fest:null,touched:false,syncT:0,
  init(sim){ this.sim=sim; sim.listen('cooked',({id})=>{ if(ITEMS[id]?.dish&&id!=='feast'&&!this.menu.has(id)){ this.menu.add(id); this.touch(); } }); },
  touch(){ this.touched=true; },
  get open(){ const t=this.sim.dayT; return !!this.fest||t>=OPEN[0]&&t<OPEN[1]; },
  party(o){ this.fest=o; this.next=1; for(const g of this.l) if(g.st!=='out') this.go(g,true); this.touch(); },
  // Mittlerer Abstand zweier Gaeste in Sekunden
  gap(){ const e=this.sim.sys.economy, n=Math.max(1,this.sim.players.size), t=this.sim.dayT; if(this.fest) return this.fest.gap/(1+.4*(n-1));
    const base=34-2*Math.min(9,e.level-1); return base/((1+.5*(n-1))*(1+.15*e.up('schild'))*(t>=RUSH[0]&&t<RUSH[1]?2:1)); },
  patience(k){ const e=this.sim.sys.economy; return Math.round((this.fest?this.fest.patience:Math.max(85,170-10*e.level))*(1+.15*e.up('bank'))*KINDS[k].pat); },
  pick(pool){ const w=pool.map(id=>Math.sqrt(PRICES[id])+2); let r=Math.random()*w.reduce((a,b)=>a+b,0); for(let i=0;i<pool.length;i++) if((r-=w[i])<=0) return pool[i]; return pool[pool.length-1]; },
  carte(){ const e=this.sim.sys.economy, a=[...this.menu].filter(id=>!this.off.has(id)&&can(recipeOf(id),e)); return a.length?a:['compote']; },
  spawn(){ const {poi}=this.sim.world, e=this.sim.sys.economy, used=new Set(this.l.filter(g=>g.st!=='out').map(g=>g.slot));
    const free=poi.queue.map((_,i)=>i).filter(i=>!used.has(i)); if(!free.length) return false;
    // Am Anfang hoechstens zwei Gaeste zugleich, spaeter die ganze Theke.
    if(!this.fest&&used.size>=Math.min(poi.queue.length,1+e.level)) return false;
    const pool=this.carte(), r=Math.random(), lvl=e.level; let k='normal', want;
    const fresh=RECIPES.filter(x=>ITEMS[x.id].dish&&x.id!=='feast'&&can(x,e)&&!this.menu.has(x.id)).map(x=>x.id);
    if(this.served>=4&&!this.fest){
      if(fresh.length&&r<.12) k='neu'; else if(lvl>=6&&r<.19&&VIPDISH.some(d=>pool.includes(d))) k='vip';
      else if(lvl>=4&&r<.26) k='critic'; else if(lvl>=3&&r<.35) k='picky'; else if(lvl>=2&&r<.47) k='family';
    }else if(this.fest&&r<.2) k='family';
    if(k==='neu') want=[this.pick(fresh)]; else if(k==='vip') want=[this.pick(VIPDISH.filter(d=>pool.includes(d)))];
    else if(k==='family'){ want=[]; const n=lvl>=5&&Math.random()<.4?4:lvl>=3?3:2; for(let i=0;i<n;i++) want.push(this.pick(pool)); want.sort(); }
    else want=[this.pick(pool)];
    const max=this.served<2?600:this.patience(k), used2=new Set(this.l.map(g=>g.nm)), nms=NAMES.filter(n=>!used2.has(n));
    this.l.push({id:this.seq++,k,look:'kunde'+(1+Math.floor(Math.random()*8)),nm:nms[Math.floor(Math.random()*nms.length)],slot:free[0],st:'in',t0:this.sim.time,pat:max,max,want:want.map(d=>[d,0]),q:KINDS[k].q||1});
    this.touch(); return true;
  },
  go(g,happy){ g.st='out'; g.t0=this.sim.time; g.happy=happy; this.touch(); },
  tick(dt){
    const now=this.sim.time, {poi}=this.sim.world;
    if(this.open&&(this.next-=dt)<=0) this.next=this.spawn()?this.gap()*(.7+Math.random()*.6):3;
    for(const g of this.l){
      if(g.st==='in'&&now-g.t0>=walkTime(poi,g.slot)){ g.st='wait'; g.t0=now; this.touch(); }
      else if(g.st==='wait'&&(g.pat-=dt)<=0){ this.combo=Math.floor(this.combo/2); this.go(g,false); this.sim.broadcast({t:'guestLeft',oid:g.id,nm:g.nm}); this.sim.emit('guestLeft',{id:g.id}); }
      else if(g.st==='out'&&now-g.t0>walkTime(poi,g.slot)/1.25+1) g.gone=true;
    }
    if(!this.fest&&this.sim.night) for(const g of this.l) if(g.st!=='out') this.go(g,true);          // Feierabend, niemand ist boese
    if(this.l.some(g=>g.gone)){ this.l=this.l.filter(g=>!g.gone); this.touch(); }
    if((this.syncT+=dt)>5){ this.syncT=0; if(this.l.length) this.touch(); }
    if(this.touched){ this.touched=false; this.sim.broadcast({t:'orders',...this.state()}); }
  },
  state(){ return {l:this.l,combo:this.combo,menu:[...this.menu],off:[...this.off],open:this.open}; },
  snapshot(){ return this.state(); },
  save(){ return {combo:this.combo,menu:[...this.menu],off:[...this.off],served:this.served}; },
  load(d){ const ok=a=>(Array.isArray(a)?a:[]).filter(id=>ITEMS[id]?.dish&&recipeOf(id)); this.menu=new Set(ok(d.menu)); this.off=new Set(ok(d.off)); this.combo=d.combo|0; this.served=d.served|0; },
  on:{
    serve:ask(function(p,{oid,item,q}){
      const g=this.l.find(g=>g.id===oid), e=this.sim.sys.economy; if(!g||g.st==='out') return 'Der Gast ist schon weg';
      if(!int(q,1,3)||!ITEMS[item]?.dish) return 'Das ist kein Gericht'; if(!near(p,this.sim.world.poi.counter,16)) return 'Geh näher zur Theke';
      const w=g.want.find(w=>w[0]===item&&!w[1]); if(!w) return `${g.nm} möchte ${ITEMS[g.want.find(w=>!w[1])[0]].nm}`;
      if(q<g.q) return `${g.nm} nimmt nur Gerichte ab ${g.q} Sternen`;
      w[1]=1; const done=g.want.every(w=>w[1]), k=KINDS[g.k], frac=g.pat/g.max;
      if(done){ this.combo++; this.served++; }
      const speed=.3*Math.max(0,(frac-.3)/.7), base=PRICES[item]*QUAL[q]*ORDER_MUL*(item===e.dish?2:1)*k.pay;
      const sum=Math.round(base*(1+speed+comboBonus(this.combo))), tip=done?Math.round(base*g.want.length*(q-1)*.12*(1+.25*e.up('glas'))):0;
      const xp=Math.round(dishXp(item)*k.xp*(.7+.3*q)*TEAMXP[Math.min(4,this.sim.players.size)]); let give;
      e.earn(sum+tip,p.pid); e.addXp(xp);
      if(done){ this.go(g,true); if(g.k==='vip') give=[GIFTS[Math.floor(Math.random()*GIFTS.length)]]; }
      const m={oid,pid:p.pid,id:item,q,sum,tip,xp,combo:this.combo,done,k:g.k};
      this.sim.broadcast({t:'served',...m}); this.sim.emit('order',m); this.touch();
      return {...m,...(give?{give}:{})};
    }),
    menu(p,{id,on}){
      if(!this.menu.has(id)) return; if(on) this.off.delete(id); else if(this.carte().length>1) this.off.add(id); this.touch();
    },
  }});
