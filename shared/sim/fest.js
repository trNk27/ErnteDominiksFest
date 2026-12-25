/* Das Finale. Ab Stufe 10 stimmt das Team bei Manni ab, dann laufen drei Akte:
   Bestellungen im Akkord, Benni-Wellen, am Ende der Benni-Koenig. Verloren ist es, wenn die
   Stimmung auf 0 faellt oder alle am Boden liegen — am naechsten Tag geht es noch einmal.
   C->S festVote{on}
   S->C fest{st:'off'|'run'|'won'|'lost',votes:[pid],why,time,act,mood,score,king,stats:{pid:{nm,served,kills,money,downs}},won,best,retry}
        waehrend des Festes jede Sekunde */
import {DAYLEN,int,num} from './sim.js';
export const ACTS=[{t:0,nm:'Akt 1: Die Gäste kommen'},{t:140,nm:'Akt 2: Die Bennis kommen'},{t:300,nm:'Akt 3: Der Benni-König'}];
export const MEDALS=[{s:0,nm:'Bronze'},{s:9000,nm:'Silber'},{s:16000,nm:'Gold'}];
// Der Koenig erscheint auf dem Tanzboden vor der Buehne, da ist Platz fuer ihn.
export const stageOf=poi=>poi.stage||{x:-12.5,y:poi.spawn.y,z:15.5};
const FROM=.47, TO=.93, LEN=480;
export default ()=>({name:'fest',st:'off',votes:new Set(),t:0,act:0,mood:60,score:0,king:false,stats:{},won:0,best:0,retry:0,sec:0,wave:0,
  init(sim){ this.sim=sim;
    sim.listen('order',({pid,sum,q,done})=>{ if(!this.running) return; const s=this.stat(pid); if(done) s.served++; s.money+=sum; this.score+=sum; this.feel(done?2+q:1); });
    sim.listen('guestLeft',()=>this.running&&this.feel(-8));
    sim.listen('mobKilled',({kind,pid})=>{ if(!this.running) return; if(this.stats[pid]) this.stats[pid].kills++; this.score+=kind==='king'?3000:25; this.feel(1); if(kind==='king') this.end(true); }); },
  get running(){ return this.st==='run'; },
  stat(pid){ return this.stats[pid]||(this.stats[pid]={nm:this.sim.players.get(pid)?.name||'?',served:0,kills:0,money:0,downs:0}); },
  feel(d){ this.mood=Math.max(0,Math.min(100,this.mood+d)); },
  why(){ const {sim}=this; return sim.sys.economy.level<10?'Das Fest gibt es ab Stufe 10':sim.day<this.retry?'Morgen könnt ihr es wieder versuchen':sim.dayT>=.5?'Das Fest beginnt am Vormittag. Kommt morgen wieder':''; },
  pub(){ this.sim.broadcast({t:'fest',...this.state()}); },
  begin(){ const {sim}=this; this.st='run'; this.votes.clear(); this.t=0; this.act=0; this.wave=30; this.waves=0; this.score=0; this.king=false; this.stats={}; this.lying=new Set(); this.mood=60+10*sim.sys.economy.up('musik');
    for(const pid of sim.players.keys()) this.stat(pid); this.day0=(sim.day-1)*DAYLEN; sim.time=this.day0+FROM*DAYLEN; sim.syncTime();
    sim.sys.orders.party({gap:9,patience:75}); this.pub(); sim.emit('fest',{start:true}); },
  end(won){ const {sim}=this; this.st=won?'won':'lost'; sim.sys.orders.party(null); sim.sys.mobs.clearFest?.(); this.score=Math.round(this.score+(won?this.mood*20:0));
    if(won){ this.won++; this.best=Math.max(this.best,this.score); sim.sys.economy.earn(this.won===1?3000:1000); } else this.retry=sim.day+1;
    sim.time=this.day0+.94*DAYLEN; sim.syncTime(); sim.dirty(); this.pub(); sim.emit('fest',{won}); },
  leave(p){ if(this.votes.delete(p.pid)) this.pub(); if(this.running&&!this.sim.players.size){ this.st='off'; this.sim.sys.orders.party(null); this.sim.sys.mobs.clearFest?.(); } },
  join(p){ if(this.running) this.stat(p.pid); },
  tick(dt){ const w=this.why(); if(w!==this.last){ this.last=w; if(!this.running) this.pub(); } if(!this.running) return; const {sim}=this, n=sim.players.size, at=stageOf(sim.world.poi); this.t+=dt;
    // Der Abend dehnt sich: acht Minuten Fest zwischen Nachmittag und Morgengrauen.
    sim.time=this.day0+DAYLEN*(FROM+(TO-FROM)*Math.min(1,this.t/LEN));
    while(ACTS[this.act+1]&&this.t>=ACTS[this.act+1].t){ this.act++; sim.sys.orders.fest={gap:9-this.act*1.5,patience:75-this.act*5};
      if(this.act===2){ this.king=true; sim.sys.mobs.spawnBoss?.('king',at.x,at.z); } this.pub(); }
    if((this.wave-=dt)<=0){ this.wave=[48,34,55][this.act]; sim.sys.mobs.festWave?.(++this.waves,{x:0,z:0}); }
    let down=0; for(const p of sim.players.values()){ const d=p.hp<=0||p.state==='down'; if(d) down++; if(d&&!this.lying.has(p.pid)){ this.lying.add(p.pid); this.stat(p.pid).downs++; this.feel(-6); } if(!d) this.lying.delete(p.pid); }
    if(this.t>LEN+60) this.feel(-dt);                                   // irgendwann wird auch das Publikum muede
    if((this.sec+=dt)>=1){ this.sec=0; if(this.act===2) this.feel(-.12); sim.syncTime(); this.pub(); }
    if(this.mood<=0||down&&down===n) this.end(false); },
  state(){ return {st:this.st,votes:[...this.votes],need:this.sim.players.size,why:this.why(),time:Math.round(this.t),act:this.act,mood:Math.round(this.mood),score:Math.round(this.score),king:this.king,stats:this.stats,won:this.won,best:this.best,retry:this.retry}; },
  snapshot(){ return {...this.state(),st:this.running?'run':'off'}; },
  save(){ return {won:this.won,best:this.best,retry:this.retry}; },
  load(d){ this.won=int(d.won,0,1e6)?d.won:0; this.best=num(d.best,0,1e9)?d.best:0; this.retry=int(d.retry,0,1e6)?d.retry:0; },
  on:{ festVote(p,{on}){ if(this.running||this.why()) return this.pub(); if(on) this.votes.add(p.pid); else this.votes.delete(p.pid);
    if([...this.sim.players.keys()].every(q=>this.votes.has(q))) this.begin(); else this.pub(); } }});
