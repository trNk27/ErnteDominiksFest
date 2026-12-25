/* G.team: der letzte Stand alles Gemeinsamen, wie ihn die Simulation meldet. Nur lesen.
   eco{money,xp,level,known,ups,dish} orders{l,combo,menu,off,open} quests fest stations(Map 'x,y,z') ways(Set) beds
   Ereignisse: 'eco' 'orders' 'quests' 'fest' 'ways' 'stations' 'level'{level} 'served'{...} 'questDone'{...} 'learned'{id,pid} */
import {can} from '../../shared/data/economy.js';
import {recipeOf} from '../../shared/data/recipes.js';
export function init(G){
  const T=G.team={eco:{money:0,xp:0,level:1,known:[],ups:{},dish:null},orders:{l:[],combo:0,menu:[],off:[],open:false},quests:{cur:0,have:0,daily:[]},fest:{st:'off',votes:[],stats:{}},
    stations:new Map(),ways:new Set(),beds:{l:[],need:1},boss:new Map(),
    can:id=>{ const r=recipeOf(id); return !!r&&can(r,T.eco); }};
  const put=(k,f=x=>x)=>m=>{ T[k]=f(m); G.emit(k); };
  const orders=m=>({...m,at:performance.now()});
  G.listen('sys:economy',put('eco')); G.net.on('eco',put('eco')); G.listen('sys:orders',put('orders',orders)); G.net.on('orders',put('orders',orders));
  G.listen('sys:quests',put('quests')); G.net.on('quests',put('quests')); G.listen('sys:fest',put('fest')); G.net.on('fest',put('fest'));
  G.listen('sys:stations',l=>{ T.stations=new Map(l); G.emit('stations'); }); G.net.on('station',m=>{ const k=m.x+','+m.y+','+m.z; m.s?T.stations.set(k,m.s):T.stations.delete(k); G.emit('stations'); });
  G.listen('sys:social',m=>{ T.ways=new Set(m.ways); G.emit('ways',{}); }); G.net.on('way',m=>{ T.ways=new Set(m.l); G.emit('ways',{id:m.id,pid:m.pid}); });
  G.net.on('beds',put('beds')); G.net.on('slept',()=>G.emit('slept'));
  G.net.on('boss',m=>{ if(m.hp>0&&m.x!=null&&Math.hypot(m.x-G.player.x,m.z-G.player.z)>80){ if(!T.boss.has(m.id)) return; m={...m,hp:0}; } /* der Kampf ist anderswo */ m.hp>0?T.boss.set(m.id,m):T.boss.delete(m.id); G.emit('boss',m); }); G.listen('world',()=>T.boss.clear());
  for(const t of ['level','served','guestLeft','questDone','learned','upped']) G.net.on(t,m=>G.emit(t,m));
  G.net.on('dish',m=>{ G.inv.giveOrDrop(m.id,m.n,m.q??undefined); G.emit('cooked',m); });
  // Was nur der Browser weiss, zaehlt fuer die Aufgaben.
  for(const [ev,k] of [['crafted','craft'],['ate','eat'],['fished','fish']]) G.listen(ev,d=>{ if(d.id) G.net.send({t:'did',k,id:d.id,n:d.n||1}); });
}
