// Spieltempo abschaetzen:  node test/pacing.mjs [spieler] [laeufe]
// Echte Simulation (Gaeste, Kasse, Ruf, Aufgaben); nur das Sammeln und Kochen ist geschaetzt.
import {Sim,DAYLEN} from '../shared/sim/sim.js';
import {recipeOf,RECIPES} from '../shared/data/recipes.js';
import {PRICES,PORTIONS,UPGRADES,TRADES,SHOP} from '../shared/data/economy.js';
import {STEPS,DAILY} from '../shared/data/quests.js';
// Wer das Spiel gerade lernt, schafft etwa zwei Drittel von dem, was die Uhr hergibt
const HUMAN=.65;
const N=+(process.argv[2]||2), RUNS=+(process.argv[3]||3);
// Sekunden Handarbeit je Zutat, Wege eingerechnet
const E={dominik:4,mushroom:5,tomato:5,wheat:4,corn:4,pepper:6,salt:4,egg:9,meat:14,fish:22,berry:9,chili:9,lotus:10,frost:16,gel:14,ember:16};
const effort=(id,port=1)=>{ const r=recipeOf(id); return Object.entries(r.in).reduce((a,[i,n])=>a+(E[i]??effort(i,port))*n,0)/r.n+13/port; };
const STEP={harvest:40,cook:0,serve:0,sell:25,mine:90,craft:45,place:25,night:0,plant:40,up:0,village:150,learn:200,fish:120,way:200,cook3:120,level:0,biome:240,kill:420,fest:0};
function play(seed){
  const sim=new Sim({strict:true,send(){}}); for(let i=1;i<=N;i++) Object.assign(sim.join(i,{name:'P'+i}),{ready:true});
  const e=sim.sys.economy,o=sim.sys.orders,q=sim.sys.quests,at=[]; let bank=0,quest=0,stock={},real=0,lost=0,served=0,income=0,todo=null; const rid=()=>Math.random().toString(36).slice(2,14).padEnd(8,'x');
  sim.listen('level',({level})=>at[level]=real); sim.listen('guestLeft',()=>lost++); sim.listen('order',d=>{ if(d.done) served++; income+=d.sum+d.tip; });
  const xpAt=[],src={}; const ax=e.addXp; e.addXp=function(n){ const w=new Error().stack.split('\n')[2].match(/at (?:Object\.)?(\S+)/)?.[1]||'?'; src[w]=(src[w]||0)+Math.round(n); ax.call(e,n); };
  for(;real<12*3600&&(e.level<10||process.env.XP&&real<5*3600);real+=.5){ if(real%900===0) xpAt.push(e.xp);
    sim.tick(.5); const port=PORTIONS[e.up('topf')];
    const c=sim.world.poi.counter; for(const p of sim.players.values()) Object.assign(p,{x:c.x,y:c.y,z:c.z});
    if(sim.dayT>.62&&sim.dayT<.9&&e.level>=2&&Math.random()<.004) { sim.time=sim.day*DAYLEN+1; sim.emit('dawn',{}); sim.emit('day',{day:sim.day}); }
    // Ein Drittel der Zeit geht in Aufgaben, Bauen, Verteidigen; der Rest in Ernte und Kueche.
    bank+=HUMAN*.5*N*(sim.night?.3:.62); quest+=HUMAN*.5*(sim.night?.15:.4)*Math.sqrt(N);
    const s=STEPS[q.cur]; if(s&&q.get(s.key)<s.n){ const k=s.key.split(':')[0]; if(STEP[k]&&quest>STEP[k]){ quest=0; q.raw(s.key,s.n); if(k==='learn'){ const r=Object.keys(TRADES).find(t=>!e.known.has(t)); if(r&&s.key==='learn:*') e.learn(r,1); } if(k==='kill') e.addXp(150); if(s.key==='cook:x') ; } }
    for(const d of q.daily){ const D=DAILY.find(x=>x.id===d.id); if(!d.done&&!/^(serve|cook3|combo5|special)/.test(D.key)&&Math.random()<.0009*N) q.raw(D.key,d.n); }
    // Neue Gerichte probieren, sobald sie frei sind; Karte auf die besten sechs begrenzen.
    for(const r of RECIPES) if(PRICES[r.id]&&r.mini&&e.can(r.id)&&!o.menu.has(r.id)&&r.id!=='feast'&&bank>effort(r.id)*3+120){ bank-=effort(r.id)*3+60; sim.emit('cooked',{id:r.id,n:1,q:2,pid:1}); stock[r.id]=(stock[r.id]||0)+1; }
    const menu=[...o.menu].sort((a,b)=>PRICES[b]/effort(b,port)-PRICES[a]/effort(a,port)); o.off=new Set(menu.slice(6));
    for(const g of o.l) if(g.st==='wait') for(const [id,d] of g.want) if(!d){ let c=effort(id,port); if(stock[id]) { stock[id]--; } else if(bank>=c) { bank-=c; const extra=port-1; sim.emit('cooked',{id,n:1,q:2,pid:1}); } else continue;
      sim.message(1,{t:'serve',oid:g.id,item:id,q:Math.random()<.45?3:2,rid:rid()}); break; }
    if(bank>300){ const id=menu[0]; bank-=effort(id,port)*4; e.earn(PRICES[id]*1.4*4,1); e.addXp(PRICES[id]*1.4*4*.03); }
    for(const [id,u] of Object.entries(UPGRADES)){ const st=u.steps[e.up(id)]; if(st&&e.level>=st[1]&&e.money>st[0]*1.2){ e.spend(st[0]); e.ups[id]=e.up(id)+1; q.add('up',id); } }
  }
  return {...(process.env.XP?{src,xpAt:xpAt.join(' ')}:{}),at,served,lost,income,money:e.money,ups:JSON.stringify(e.ups),day:sim.day,step:STEPS[q.cur]?.id,cap:o.menu.size};
}
const R=Array.from({length:RUNS},play), h=s=>s==null?'  – ':(s/3600).toFixed(2)+'h';
console.log(`${N} Spieler`); for(let l=2;l<=10;l++) console.log('Stufe',l,R.map(r=>h(r.at[l])).join('  ')); for(const r of R) console.log(JSON.stringify({...r,at:undefined}));
if(process.argv[4]) console.table(RECIPES.filter(r=>PRICES[r.id]&&r.mini).map(r=>({id:r.id,preis:PRICES[r.id],sek:Math.round(effort(r.id)),proMin:Math.round(PRICES[r.id]/effort(r.id)*60)})));
