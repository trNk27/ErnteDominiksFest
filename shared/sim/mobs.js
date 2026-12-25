/* Gegner, Tiere, Wachen, Bosse, Geschosse, Fallen. Verhalten: ai.js, Bosse: bosses.js.
   S->C (10/s, nur was nah ist)
     mobs{l:[id,art,x,y,z,yaw,hp%,zustand,flags, …]}   art = Index in MOBK
     mobHurt{id,dmg,crit,pid,blk,stun} · mobDead{id,k,x,y,z,pid,how} · hurt{dmg,by,m,kx,ky,kz,burn,slow,zone}
     shot{id,k,x,y,z,vx,vy,vz,o,m} shotEnd{id,x,y,z,hit} · tele{k,x,y,z,r,dur,…} Ankuendigung am Boden · zone{id,k,x,y,z,r,t}
     boom{x,y,z,r,k} · fx{k,x,y,z,r,yaw} · say{id,k} · stolen{item,n} · boss{id,kind,nm,hp,max,phase|gone,won} · altarOk{item,n} altarNo{txt}
   C->S hit{ids,w,crit,ch,dx,dz,r} · blast{x,y,z} · bait{x,y,z} · parry{id} (Geschoss zurueckschlagen) · guard{id} (perfekt geblockt) · shear{id} · altar{x,y,z}
   API fuer andere Systeme
     spawn(kind,x,z,opt) · spawnBoss(kind,x,z) · bossAlive() · defeated Set
     festWave(n,{x,z}) -> Anzahl · festLeft() · clearFest() · morning() */
import {MOBS,MOBK,ST,FL} from '../data/mobs.js'; import {ITEMS} from '../data/items.js'; import {B,BLOCKS} from '../data/blocks.js';
import {num,int} from './sim.js';
import {move,los,groundNear,findPath,Lights,angDiff,clamp,unstick,solidN} from './phys.js';
import {weapon,SHOTS,stepShot,makeShot,shotHits,lob} from './combat.js';
import {AI,face} from './ai.js'; import {startBoss,tickBoss} from './bosses.js';
const R=(a,b)=>a+Math.random()*(b-a), H=Math.hypot, r2=v=>Math.round(v*100)/100, NEAR=84, CAP=64;
const KI=Object.fromEntries(MOBK.map((k,i)=>[k,i]));
const pick=l=>{ let t=0; for(const [,w] of l) t+=w; t*=Math.random(); for(const [k,w] of l) if((t-=w)<=0) return k; return l[0]?.[0]; };
export default ()=>({name:'mobs',
  init(sim){ this.sim=sim; this.w=sim.world; this.m=new Map(); this.next=1; this.shots=new Map(); this.zones=[]; this.waves=[]; this.baits=[]; this.turrets=new Map(); this.guardT=new Map(); this.defeated=new Set();
    this.lights=new Lights(this.w); this.netT=0; this.spT=2; this.bossT=0; this.now=0; this.dt=.05;
    sim.listen('block',({x,y,z,n,old})=>{ const k=x+','+y+','+z; if(BLOCKS[n].id==='turret') this.turrets.set(k,{x,y,z,cd:1}); else if(BLOCKS[old].id==='turret') this.turrets.delete(k);
      if(solidN(n)) for(const m of this.m.values()) if(!m.under&&Math.abs(x+.5-m.x)<.5+m.hw&&Math.abs(z+.5-m.z)<.5+m.hw&&y+1>m.y+.02&&y<m.y+m.h) unstick(this.w,m); });   // eingebaut: nach oben heraus
    sim.listen('slept',()=>this.morning());
    sim.listen('dawn',()=>{ for(const m of this.m.values()) if(!m.fest&&!m.boss&&!m.cfg.peaceful&&!m.cfg.biome&&!m.guard&&!m.owner&&!this.regional(m)) m.dawn=true; }); },
  // ---- Bestand
  get level(){ return this.sim.sys.economy?.level||1; },
  regional(m){ return m.wild&&this.w.biomeAt(m.home.x,m.home.z)!=='tal'; },
  alive(p){ return p.ready&&p.state!=='down'&&p.state!=='dead'; },
  spawn(kind,x,z,o={}){
    const cfg=MOBS[kind]; if(!cfg||this.m.size>=CAP+(o.boss||o.force?20:0)) return null; x+=.5*(Number.isInteger(x)?1:0); z+=.5*(Number.isInteger(z)?1:0);
    const y=o.y??groundNear(this.w,x,z,this.w.surfaceY(x,z),6,40,Math.min(3,Math.ceil(cfg.h))); if(y==null) return null;
    const d=this.sim.day, wild=!cfg.peaceful&&!o.boss, hp=Math.round((o.hp||cfg.hp)*(wild?1+.045*Math.min(d-1,16):1)*(o.elite?2.2:1)*(this.sim.blood&&wild?1.2:1));
    const m={id:this.next++,k:KI[kind],kind,cfg,x,y,z,hw:cfg.w/2,h:cfg.h,vx:0,vy:0,vz:0,kx:0,kz:0,wx:0,wz:0,yaw:Math.random()*6,fy:0,hp,max:hp,st:ST.idle,cd:R(.3,1),stun0:0,onGround:true,sp:cfg.speed*R(.92,1.08),
      brave:this.courage(),block:0,pathCd:0,think:0,home:{x,y,z},...o}; m.fy=m.yaw; unstick(this.w,m); this.m.set(m.id,m); return m;
  },
  spawnBoss(kind,x,z){ return startBoss(this,kind,x,z)?.id||0; },
  bossAlive(){ for(const m of this.m.values()) if(m.boss) return m; return null; },
  // Eine Welle fuers Fest: von Welle zu Welle mehr und gemischter. Rueckgabe: wie viele kamen.
  festWave(n,{x,z}){ const np=Math.max(1,[...this.sim.players.values()].filter(p=>p.ready).length), c=Math.min(24,Math.round((4+n*1.8)*(1+.45*(np-1))));
    const pool=[['benni',8],['dribbler',4],n>1&&['spider',4],n>1&&['boomer',2.5],n>2&&['shielder',3],n>2&&['cursed',2.5],n>3&&['frosty',2.5],n>3&&['mole',2],n>4&&['blaze',2.5],n>4&&['ref',1.5],n>4&&['slime',2],n>5&&['mummy',3],n>3&&['center',1+n*.2]].filter(Boolean);
    let k=0; for(let i=0;i<c;i++){ const a=Math.random()*6.283,r=R(24,34); if(this.spawn(i===0&&n%3===0?'center':pick(pool),x+Math.cos(a)*r,z+Math.sin(a)*r,{fest:1,angry:99,force:1,elite:Math.random()<.04*n})) k++; } return k; },
  festLeft(){ let n=0; for(const m of this.m.values()) if(m.fest) n++; return n; },
  clearFest(){ for(const m of [...this.m.values()]) if(m.kind==='king') this.lose(m); else if(m.fest) this.kill(m,{quiet:true}); },
  // Boss zieht ab, ohne besiegt zu sein.
  lose(b){ for(const a of [...this.m.values()]) if(a.owner===b.id) this.kill(a,{quiet:true}); this.zones.length=this.waves.length=0; this.kill(b,{quiet:true}); this.sim.broadcast({t:'boss',id:b.id,kind:b.kind,nm:b.cfg.nm,hp:0,max:b.max,phase:b.phase,gone:1}); },
  morning(){ for(const m of [...this.m.values()]) if(!m.cfg.peaceful&&!m.boss&&!m.guard&&!m.fest) this.kill(m,{quiet:true}); this.zones.length=0; },
  // ---- Werkzeuge fuer Verhalten
  dmg(m){ return m.cfg.dmg*(1+.03*Math.min(this.sim.day-1,12))*(m.elite?1.4:1)*(m.rage>0?1.2:1)*(m.enraged?1.5:1); },
  reach(m,p,r){ return this.alive(p)&&H(p.x-m.x,p.z-m.z)<m.hw+r+.3&&p.y<m.y+m.h+.4&&p.y+1.8>m.y-.4&&los(this.w,m.x,m.y+Math.min(1.2,m.h*.7),m.z,p.x,p.y+1,p.z); },
  steer(m,x,y,z,sp){
    if(m.path){ const w=m.path[0]; if(!w||this.now>m.pathEnd) m.path=null; else if(H(w[0]-m.x,w[2]-m.z)<.4+m.hw*.3) m.path.shift(); else{ x=w[0]; z=w[2]; } }
    const dx=x-m.x,dz=z-m.z,d=H(dx,dz); if(d<.05){ m.wx=m.wz=0; return; }
    m.wx=dx/d*sp; m.wz=dz/d*sp; m.fy=Math.atan2(-dx,-dz); m.st=ST.walk; m.tx=x; m.ty=y; m.tz=z;
    if(!m.path&&m.block>.3&&this.budget>0&&this.now>m.pathCd&&!m.cfg.fly&&m.cfg.ai!=='fly'){ this.budget--; m.pathCd=this.now+R(1.3,2.2); m.pathEnd=this.now+6; m.path=findPath(this.w,m.x,m.y,m.z,x,y,z,Math.min(3,Math.ceil(m.h))); m.block=0; if(!m.path.length) m.path=null; }
  },
  flee(m,p,sp){ let dx=m.x-p.x,dz=m.z-p.z; const d=H(dx,dz)||1; if(m.block>.25){ m.turn=this.now+R(.8,1.6); m.side=Math.random()<.5?1:-1; m.block=0; } if(m.turn>this.now){ const t=dx; dx=dx*.2-dz*m.side; dz=dz*.2+t*m.side; } m.path=null; this.steer(m,m.x+dx/d*6,m.y,m.z+dz/d*6,sp); },
  wander(m,dt,sp){ m.wt=(m.wt||0)-dt; if(m.wt<=0){ m.wt=R(1.5,4.5); const a=Math.random()*6.283, far=H(m.x-m.home.x,m.z-m.home.z)>16; m.wa=Math.random()<.4&&!sp?null:far?Math.atan2(m.home.z-m.z,m.home.x-m.x):a; if(m.block>.2) m.block=0; }
    if(m.wa==null){ m.wx=m.wz=0; m.st=ST.idle; return; } this.steer(m,m.x+Math.cos(m.wa)*4,m.y,m.z+Math.sin(m.wa)*4,sp||m.sp*(m.cfg.peaceful?1:.4)); if(!m.cfg.peaceful&&m.path) m.path=null; },
  // Licht: Bennis bleiben an der Kante stehen und lauern, bis der Mut (oder die Wut) reicht.
  // Wie lange einer am Lichtrand zoegert: anfangs lange, spaeter werden sie frech
  courage(){ return R(16,40)*Math.max(.4,1.35-.1*this.sim.day); },
  // Anstellen beim Angriff: nur wenige zugleich, die anderen lauern. So bleibt jeder Schlag lesbar.
  crowded(m,p){ const max=1+(this.sim.day>=3)+(this.sim.day>=7)+(m.fest||this.sim.blood?1:0); let n=0; for(const o of this.m.values()) if(o!==m&&o.act&&o.tgt===p&&!o.boss&&++n>=max) return true; return false; },
  shy(m,p,dt){ if(m.cfg.bold||m.angry>0||m.fest||m.owner||this.sim.blood&&this.sim.night) return false;
    m.lt=(m.lt||0)-dt; if(m.lt<=0){ m.lt=.25; const d=H(p.x-m.x,p.z-m.z)||1; m.lit=this.lights.at(m.x+(p.x-m.x)/d*1.4,m.y+1,m.z+(p.z-m.z)/d*1.4)>7.5; m.lit2=m.lit&&this.lights.at(m.x,m.y+1,m.z)>8.5; }
    if(!m.lit) return false; m.brave-=dt; if(m.brave<=0){ m.angry=7; m.brave=this.courage(); return false; }
    if(m.lit2) this.flee(m,p,m.sp*.7); else{ m.side=m.side||(Math.random()<.5?1:-1); const d=H(p.x-m.x,p.z-m.z)||1; if(m.block>.2){ m.side*=-1; m.block=0; } this.steer(m,m.x-(p.z-m.z)/d*m.side*3,m.y,m.z+(p.x-m.x)/d*m.side*3,m.sp*.35); face(m,p); } return true; },
  tele(o){ for(const k in o) if(typeof o[k]==='number') o[k]=r2(o[k]); this.sim.broadcast({t:'tele',...o}); },
  fx(k,x,y,z,r,yaw){ this.sim.broadcast({t:'fx',k,x:r2(x),y:r2(y),z:r2(z),r,yaw}); },
  say(m,k){ this.sim.broadcast({t:'say',id:m.id,k}); },
  hurt(p,dmg,m,o={}){ if(!this.alive(p)) return; const dx=p.x-m.x,dz=p.z-m.z,d=H(dx,dz)||1,kb=o.kb??4; this.sim.send(p.pid,{t:'hurt',dmg:r2(dmg),by:m.kind||o.by||'',m:m.cfg?m.id:0,kx:r2(dx/d*kb),ky:o.up||(kb?2.5:0),kz:r2(dz/d*kb),...(o.burn?{burn:o.burn}:{}),...(o.slow?{slow:o.slow}:{}),...(o.zone?{zone:1}:{})}); },
  // Flaeche: wer drinsteht und nicht hoch genug ist, bekommt es ab (o.h: ab dieser Hoehe verschont).
  area(x,y,z,r,dmg,m,o={}){ let n=0; for(const p of this.sim.players.values()) if(this.alive(p)&&H(p.x-x,p.z-z)<r+.25&&H(p.x-x,p.z-z)>=(o.r2||0)&&p.y-y<(o.h||2.2)&&p.y-y>-3&&los(this.w,x,y+1.2,z,p.x,p.y+1.2,p.z)){ this.hurt(p,dmg,m,o); n++; } return n; },
  cone(m,yaw,r,w,dmg,o={}){ for(const p of this.sim.players.values()) if(this.alive(p)&&H(p.x-m.x,p.z-m.z)<r&&Math.abs(p.y-m.y)<2.4&&Math.abs(angDiff(Math.atan2(-(p.x-m.x),-(p.z-m.z)),yaw))<w&&los(this.w,m.x,m.y+1,m.z,p.x,p.y+1,p.z)) this.hurt(p,dmg,m,o); },
  shoot(k,x,y,z,vx,vy,vz,o={}){ if(this.shots.size>90) return null; const s=makeShot(k,r2(x),r2(y),r2(z),r2(vx),r2(vy),r2(vz),o); s.id=this.next++; this.shots.set(s.id,s); this.sendShot(s); return s; },
  sendShot(s){ this.sim.broadcast({t:'shot',id:s.id,k:s.k,x:r2(s.x),y:r2(s.y),z:r2(s.z),vx:r2(s.vx),vy:r2(s.vy),vz:r2(s.vz),o:s.pid||0,m:s.m||0}); },
  throwAt(m,p,k,o={}){ const x=m.x-Math.sin(m.fy)*(m.hw+.3),z=m.z-Math.cos(m.fy)*(m.hw+.3),y=m.y+m.h*.8, a=o.lead??.5, v=p.v||[0,0], c=SHOTS[k], base=o.sp||(k==='bolt'?14:k==='fire'?12:15);
    const d=H(p.x-x,p.z-z), t=c.g?clamp(d/11,.45,1.5):d/base, ox=(o.off||0), tx=p.x+v[0]*t*a+ox*R(-1,1),tz=p.z+v[1]*t*a+ox*R(-1,1),ty=p.y+1.1; let vx,vy,vz;
    if(c.g)[vx,vy,vz]=lob(k,tx-x,ty-y,tz-z,t); else{ const l=H(tx-x,ty-y,tz-z)||1; vx=(tx-x)/l*base; vy=(ty-y)/l*base; vz=(tz-z)/l*base; }
    return this.shoot(k,x,y,z,vx,vy,vz,{m:m.id,dmg:o.dmg||this.dmg(m),by:m.kind,...(o.o||{})}); },
  zone(o){ const z={id:this.next++,...o,t0:0}; this.zones.push(z); if(this.zones.length>24) this.zones.shift(); this.sim.broadcast({t:'zone',id:z.id,k:z.k,x:r2(z.x),y:r2(z.y),z:r2(z.z),r:z.r,t:r2(z.t)}); return z; },
  stun(m,t){ if(m.immune) return; if(m.boss) t=Math.min(t,m.stunRes>0?0:.35); if(m.boss) m.stunRes=6; if(t<=0) return; m.act=null; m.fx=m.fz=m.wvy=null; m.stun0=Math.max(m.stun0,t); m.st=ST.stun; },
  // Sprengung. dig: reisst Bloecke weg (nur LSDominik-Hunde). mob/pl: Schaden an Gegnern/Spielern.
  boom(x,y,z,r,o={}){
    this.sim.broadcast({t:'boom',x:r2(x),y:r2(y),z:r2(z),r,k:o.k||''});
    for(const m of [...this.m.values()]){ const d=H(m.x-x,m.y+m.h/2-y,m.z-z); if(d>r+m.hw+.4||m.under||!o.mob) continue; if(!los(this.w,x,y+.3,z,m.x,m.y+m.h*.7,m.z)&&!o.dig) continue; const f=1-.55*d/(r+1); this.damage(m,o.mob*f,{pid:o.pid||0,kx:(m.x-x)/(d||1)*9*f,kz:(m.z-z)/(d||1)*9*f,ky:5*f,fire:1,boom:1}); }
    if(o.pl) for(const p of this.sim.players.values()){ const d=H(p.x-x,p.y+.9-y,p.z-z); if(d<r+.3&&los(this.w,x,y+.2,z,p.x,p.y+1.1,p.z)) this.hurt(p,o.pl*(1-.6*d/(r+.3)),{x,z,kind:o.by?.kind||o.by||'boom'},{kb:9,up:6}); }
    if(o.dig){ const l=[], c=Math.ceil(r); for(let a=-c;a<=c;a++) for(let b=-c;b<=c;b++) for(let e=-c;e<=c;e++){ if(H(a,b,e)>r) continue; const i=Math.floor(x)+a,j=Math.floor(y)+b,k=Math.floor(z)+e,q=BLOCKS[this.w.get(i,j,k)]; if(!q.n||q.fixed||q.use||q.fluid||j<2) continue; l.push([i,j,k,0]); if(q.drop&&!q.crop&&Math.random()<.14) this.sim.sys.drops.spawn(q.drop,1,i+.5,j+.5,k+.5); } this.sim.setBlocks(l); }
  },
  damage(m,dmg,o={}){
    if(!this.m.has(m.id)||m.under||m.hp<=0) return 0; const say=(d,x={})=>this.sim.broadcast({t:'mobHurt',id:m.id,dmg:Math.round(d*10)/10,...(o.crit?{crit:1}:{}),pid:o.pid||0,...x});
    if(m.immune){ say(0,{blk:1}); return 0; }
    if(m.cfg.shield&&m.stun0<=0&&!o.boom&&!o.fire&&!o.smash&&(o.kx||o.kz)){ const l=H(o.kx,o.kz); if((Math.sin(m.yaw)*o.kx+Math.cos(m.yaw)*o.kz)/l>.3){ if(o.stun){ this.stun(m,2.2); } else { say(0,{blk:1}); m.kx+=o.kx*.25; m.kz+=o.kz*.25; m.angry=20; return 0; } } }
    if(m.st===ST.tired||m.stun0>0) dmg*=m.boss?1.5:1.25; m.hp-=dmg; m.angry=25; m.lastPid=o.pid||m.lastPid; if(o.fire) m.onfire=this.now+3;
    const w=m.boss?.08:Math.min(1.2,.9/Math.max(.45,m.cfg.w*m.cfg.h/1.33)); if(!m.guard&&m.cfg.speed){ m.kx+=(o.kx||0)*w; m.kz+=(o.kz||0)*w; if(!m.boss&&(o.ky||o.kx||o.kz)) m.vy=Math.max(m.vy,(o.ky||2.6)*w); }
    if(o.stun) this.stun(m,o.stun*1.3); if(o.slow) m.slow=Math.max(m.slow||0,o.slow); if(m.cfg.peaceful){ m.scared=5; m.from=this.sim.players.get(o.pid)||null; }
    say(dmg); if(m.boss) this.bossT=0; if(m.hp<=0) this.kill(m,o); return dmg;
  },
  kill(m,o={}){
    if(!this.m.has(m.id)) return; const {sim}=this;
    // Die Mumie faellt nur um — ausser man legt nach oder nimmt Feuer.
    if(m.kind==='mummy'&&!o.quiet&&!o.fire&&!(m.onfire>this.now)&&!m.fell){ m.fell=true; m.act=null; m.hp=Math.max(3,m.max*.12); m.st=ST.down; m.downT=4.5; m.stun0=0; m.fx=m.fz=null; m.wx=m.wz=0; this.fx('bones',m.x,m.y,m.z,1); return; }
    this.m.delete(m.id); m.hp=0; const how=o.quiet?'weg':o.self?'boom':m.dawn&&!o.pid?'sonne':o.fire?'feuer':'';
    sim.broadcast({t:'mobDead',id:m.id,k:m.k,x:r2(m.x),y:r2(m.y),z:r2(m.z),pid:o.pid||0,how}); if(o.quiet) return;
    const pid=o.pid||0, p=sim.players.get(pid), dr=sim.sys.drops, put=(i,n,q)=>n>0&&dr.spawn(i,n,m.x,m.y+.5,m.z,q?{q}:undefined);
    if(m.bag) put(m.bag.it,m.bag.n+1,m.bag.q);
    if(m.kind==='slime') for(let i=0;i<(m.elite?4:3);i++){ const a=i*2.1; this.spawn('mini',m.x+Math.cos(a)*.6,m.z+Math.sin(a)*.6,{y:m.y,wild:m.wild,fest:m.fest,owner:m.owner,kx:Math.cos(a)*6,kz:Math.sin(a)*6,angry:20,vy:4,force:1}); }
    if(m.guard) this.guardT.set(m.guard,this.now+95);
    if(!(m.dawn&&!pid)&&!(m.owner&&!pid)) for(const [id,ch,a,b] of m.cfg.loot){ const tr=ITEMS[id]?.trophy; if(m.cfg.peaceful&&m.shorn&&id==='string') continue; if(Math.random()<ch*(p?.luck?1.6:1)) put(id,tr?Math.max(1,sim.players.size):(a+Math.floor(Math.random()*(b-a+1)))*(m.elite?2:1)*(m.boss?1+.5*(sim.players.size-1):1)|0); }
    if(m.boss){ this.defeated.add(m.kind); sim.dirty(); sim.broadcast({t:'boss',id:m.id,kind:m.kind,nm:m.cfg.nm,hp:0,max:m.max,phase:m.phase,gone:1,won:1}); for(const a of [...this.m.values()]) if(a.owner===m.id) this.kill(a,{quiet:true}); this.zones.length=0; this.waves.length=0; }
    if(pid||m.boss||o.trap) sim.emit('mobKilled',{kind:m.kind,pid,x:m.x,y:m.y,z:m.z,elite:!!m.elite,xp:m.cfg.xp*(m.elite?2:1)});
  },
  on:{
    hit(p,m){
      if(!Array.isArray(m.ids)||m.ids.length>8||p.state==='down') return; const rg=!!m.r, id=typeof m.w==='string'&&ITEMS[m.w]?m.w:null, wp=weapon(rg?null:id), it=ITEMS[id]||{}, t=this.now;
      if(rg&&(!it.dmg||!(it.throw||it.ranged))) return; if(t<(rg?p.rgT||0:p.hitT||0)) return; if(rg) p.rgT=t+.12; else p.hitT=t+wp.cd*.72;
      const ch=num(m.ch,0,1)?m.ch:1, dx=num(m.dx,-1,1)?m.dx:0, dz=num(m.dz,-1,1)?m.dz:0, l=H(dx,dz)||1; let n=0;
      for(const i of m.ids){ const e=this.m.get(i); if(!e||n++>=(rg?1:wp.max)) continue; const d=H(e.x-p.x,e.y+e.h/2-p.y-1,e.z-p.z);
        if(d>(rg?90:wp.range+e.hw+e.h*.4+2.2)) continue; if(!rg&&!los(this.w,p.x,p.y+1.5,p.z,e.x,e.y+e.h*.7,e.z)&&!los(this.w,p.x,p.y+1.5,p.z,e.x,e.y+.4,e.z)) continue;
        let q=rg?it.dmg*(it.charge?.35+.65*ch:1):wp.dmg*(n>1?.75:1)*(wp.smash?.6+.7*ch:1); if(p.str) q*=1.4; if(m.crit) q*=1.5; const kb=(rg?it.kb||2:wp.kb)*(m.crit?1.25:1)*(m.sp?1.35:1);
        this.damage(e,q,{pid:p.pid,crit:!!m.crit,kx:dx/l*kb*1.5,kz:dz/l*kb*1.5,stun:rg?0:wp.stun,slow:it.slow,smash:wp.smash}); } },
    blast(p,m){ if(![m.x,m.y,m.z].every(v=>num(v))||this.now<(p.blT||0)||H(m.x-p.x,m.z-p.z)>45) return; p.blT=this.now+.35; this.boom(m.x,m.y,m.z,SHOTS.cracker.blast,{mob:ITEMS.cracker.dmg*(p.str?1.4:1),pid:p.pid}); },
    bait(p,m){ if(![m.x,m.y,m.z].every(v=>num(v))||this.now<(p.baT||0)||H(m.x-p.x,m.z-p.z)>45) return; p.baT=this.now+1; this.baits.push({x:m.x,y:m.y,z:m.z,t:11}); if(this.baits.length>6) this.baits.shift(); this.zone({k:'bait',x:m.x,y:m.y,z:m.z,r:1.2,t:11}); },
    parry(p,{id}){ const s=this.shots.get(id); if(!s||s.pid||H(s.x-p.x,s.y-p.y-1,s.z-p.z)>6.5) return; const e=this.m.get(s.m), v=Math.max(14,H(s.vx,s.vy,s.vz)*1.3); let dx=-Math.sin(p.yaw),dy=.12,dz=-Math.cos(p.yaw);
      if(e){ dx=e.x-s.x; dy=e.y+e.h*.6-s.y; dz=e.z-s.z; const t=H(dx,dy,dz)/v; dy+=SHOTS[s.k].g*t*t/2; const l=H(dx,dy,dz)||1; dx/=l; dy/=l; dz/=l; } s.vx=dx*v; s.vy=dy*v; s.vz=dz*v; s.pid=p.pid; s.dmg=(s.dmg||3)*2.2; s.life=3; s.bounce=0; this.sendShot(s); },
    guard(p,{id}){ const m=this.m.get(id); if(!m||H(m.x-p.x,m.z-p.z)>6||this.now<(p.gdT||0)) return; p.gdT=this.now+.4; m.kx+=(m.x-p.x)*2; m.kz+=(m.z-p.z)*2; this.stun(m,1.6); this.sim.broadcast({t:'mobHurt',id,dmg:0,pid:p.pid,stun:1}); },
    shear(p,{id}){ const m=this.m.get(id); if(!m||m.kind!=='sheep'||m.shorn||H(m.x-p.x,m.z-p.z)>6) return; m.shorn=true; m.egg=R(140,200); this.sim.sys.drops.spawn('string',2+(p.luck?1:0),m.x,m.y+.9,m.z); this.say(m,'shear'); },
    altar(p,m){ const no=txt=>this.sim.send(p.pid,{t:'altarNo',txt}); if(!int(m.x,-256,255)||!int(m.y,1,95)||!int(m.z,-256,255)||this.w.get(m.x,m.y,m.z)!==B.altar||H(m.x-p.x,m.z-p.z)>8) return;
      const a=this.arena(m.x,m.z); if(!a) return no('Dieser Altar schweigt.'); if(this.bossAlive()) return no('Ein Boss tobt schon.'); const b=startBoss(this,a.kind,a.x,a.z,a); if(!b) return no('Hier ist kein Platz.'); this.sim.send(p.pid,{t:'altarOk',item:MOBS[a.kind].need,n:3}); }
  },
  arena(x,z){ return this.w.poi.bosses.find(b=>H(b.x-x,b.z-z)<(b.r||14)+8)||null; },
  // ---- Takt
  tick(dt){
    const {sim,w}=this, ps=[...sim.players.values()].filter(p=>p.ready); this.now+=dt; this.dt=dt; this.budget=2;
    for(const p of ps){ p.lt=(p.lt||0)+dt; if(p.lx===undefined){ p.lx=p.x; p.lz=p.z; p.v=[0,0]; } if(p.x!==p.lx||p.z!==p.lz){ const vx=(p.x-p.lx)/p.lt,vz=(p.z-p.lz)/p.lt; p.v=H(vx,vz)<16?[vx,vz]:[0,0]; p.lx=p.x; p.lz=p.z; p.lt=0; } else if(p.lt>.3) p.v=[0,0]; }
    for(const b of this.baits) b.t-=dt; this.baits=this.baits.filter(b=>b.t>0);
    this.spawner(dt,ps);
    for(const m of [...this.m.values()]) if(this.m.has(m.id)) try{ this.step(m,dt,ps); }catch(e){ if(sim.strict) throw e; console.error('Gegner entfernt',m.kind,e); this.m.delete(m.id); }
    this.push(ps); this.stepShots(dt,ps); this.stepZones(dt,ps); this.stepTurrets(dt);
    if((this.netT+=dt)>=.1){ this.netT%=.1; this.net(ps); }
    if((this.bossT-=dt)<=0){ this.bossT=.25; for(const m of this.m.values()) if(m.boss) sim.broadcast({t:'boss',id:m.id,kind:m.kind,nm:m.cfg.nm,hp:Math.ceil(m.hp),max:m.max,phase:m.phase,x:Math.round(m.x),z:Math.round(m.z)}); }
  },
  net(ps){ const pack=m=>[m.id,m.k,r2(m.x),r2(m.y),r2(m.z),Math.round(m.yaw*50)/50,Math.max(1,Math.round(m.hp/m.max*100)),m.st,(m.rage>0?FL.rage:0)|(m.elite?FL.elite:0)|(m.bag?FL.carry:0)|(m.dawn||m.onfire>this.now?FL.burn:0)|(m.slow>0?FL.slow:0)|(this.sim.blood&&this.sim.night&&m.wild?FL.blood:0)|(m.immune?FL.immune:0)|(m.shorn?FL.sheared:0)];
    const a=[...this.m.values()].map(m=>[m,null]);
    for(const p of ps){ const l=[]; for(const e of a) if(H(e[0].x-p.x,e[0].z-p.z)<NEAR||e[0].boss) l.push(...(e[1]||=pack(e[0]))); if(l.length||p.hadMobs) this.sim.send(p.pid,{t:'mobs',l}); p.hadMobs=l.length>0; } },
  target(m,ps){ let b=null,bd=m.boss?70:m.guard?20:m.cfg.peaceful?10:m.angry>0||m.fest||this.sim.night?44:18; for(const p of ps) if(this.alive(p)){ const d=H(p.x-m.x,(p.y-m.y)*1.2,p.z-m.z)*(p===m.tgt?.8:1); if(d<bd){ bd=d; b=p; } } return b; },
  step(m,dt,ps){
    const {w}=this, wet=w.get(m.x,m.y+.4,m.z)===B.water, fly=m.cfg.ai==='fly';
    for(const k of ['cd','rage','slow','angry','stunRes']) if(m[k]>0) m[k]-=dt;
    m.think-=dt; if(m.think<=0){ m.think=.35; m.tgt=this.target(m,ps); this.hazard(m); if(!this.m.has(m.id)) return; }
    m.wx=m.wz=0;
    if(m.jobs?.length){ const l=m.jobs; m.jobs=l.filter(j=>(j.t-=dt)>0); for(const j of l) if(j.t<=0) j.f(); }
    if(m.downT>0){ m.downT-=dt; m.st=ST.down; if(m.downT<=0){ m.hp=m.max*.55; m.st=ST.idle; m.cd=.8; this.fx('rise',m.x,m.y,m.z,1); } }
    else if(m.stun0>0){ m.stun0-=dt; m.st=ST.stun; if(m.stun0<=0) m.st=ST.idle; }
    else if(m.act){ m.wait-=dt; if(m.wait<=0){ const r=m.act.next(); if(!this.m.has(m.id)) return; if(m.act){ if(r.done){ m.act=null; m.fx=m.fz=null; } else m.wait=r.value; } } }
    else{
      let p=m.tgt; if(p&&!this.alive(p)) p=m.tgt=null;
      if(m.boss) tickBoss(this,m,dt,ps);
      else if(m.dawn&&!m.fest){ m.hp-=dt*m.max*.09; if(m.hp<=0) return this.kill(m); if(p&&H(p.x-m.x,p.z-m.z)<1.4&&m.cd<=0) AI.chase(this,m,p,dt); else if(p) this.flee(m,p,m.sp*1.15); else this.wander(m,dt,m.sp); }
      else{ const b=!m.cfg.peaceful&&!m.cfg.bold&&!m.guard&&this.baits.find(b=>H(b.x-m.x,b.z-m.z)<15); if(b){ if(H(b.x-m.x,b.z-m.z)>1.4) this.steer(m,b.x,b.y,b.z,m.sp); else m.st=ST.cheer; } else{ if(p&&m.cd<=0&&!m.cfg.peaceful&&this.crowded(m,p)) m.cd=R(.15,.5); AI[m.cfg.ai](this,m,p,dt); } }
      if(!this.m.has(m.id)) return;
    }
    // Bewegung: Wunschtempo, erzwungenes Tempo (Sprung, Sturm), Rueckstoss
    const sl=(m.slow>0?.5:1)*(wet&&!fly?.6:1)*(m.rage>0?1.35:1), a=1-Math.exp(-dt*(m.onGround||fly?11:3));
    if(m.fx!=null){ m.vx=m.fx; m.vz=m.fz; } else{ m.vx+=(m.wx*sl-m.vx)*a; m.vz+=(m.wz*sl-m.vz)*a; }
    if(fly){ m.vy+=((m.wvy??Math.sin(this.now*2+m.id)*.4)-m.vy)*Math.min(1,dt*6); if(!m.tgt&&m.wvy==null) m.vy=(groundNear(w,m.x,m.z,m.y)??m.y)+2-m.y>0?1:-.6; }
    else if(m.hold) m.vy=0; else if(wet) m.vy=Math.min(m.vy+30*dt,2.6); else m.vy=Math.max(-30,m.vy-24*dt);
    if(!m.cfg.speed&&!m.boss){ if(m.guard) m.vy=0; m.vx=m.vz=0; }
    const ox=m.x,oz=m.z; m.vup=move(w,m,(m.vx+m.kx)*dt,m.vy*dt,(m.vz+m.kz)*dt,{step:m.boss?2:1.01}); if(m.hitY) m.vy=0;
    const f=Math.exp(-dt*6); m.kx*=f; m.kz*=f; if(Math.abs(m.kx)+Math.abs(m.kz)<.05) m.kx=m.kz=0;
    const want=H(m.wx,m.wz)*dt*sl; if(want>.01&&H(m.x-ox,m.z-oz)<want*.35) m.block+=dt; else m.block=Math.max(0,m.block-dt*2);
    m.yaw+=angDiff(m.fy,m.yaw)*Math.min(1,dt*(m.cfg.shield?2.6:m.boss?6:10)); m.yaw=(m.yaw+31.4159265)%6.2831853;
    if(!(m.y>-6)||!Number.isFinite(m.x+m.y+m.z)) return this.kill(m,{quiet:true});
    // Zu weit weg oder verkeilt: verschwinden, der Nachschub kommt woanders neu.
    if((m.chk=(m.chk||0)-dt)<=0){ m.chk=2.5; let d=1e9; for(const p of ps) d=Math.min(d,H(p.x-m.x,p.z-m.z)); if(m.wild||m.cfg.peaceful){ if(d>(m.cfg.peaceful?95:74)) return this.kill(m,{quiet:true}); } if(m.guard&&d>70) this.m.delete(m.id);
      const mv=H(m.x-(m.cx||0),m.z-(m.cz||0)); m.cx=m.x; m.cz=m.z; m.stuck=mv<.5&&m.st===ST.walk&&m.tgt&&!(m.lit)?(m.stuck||0)+1:0; if(m.stuck>3&&!m.boss){ if(m.fest){ m.stuck=0; const p=m.tgt,g=Math.random()*6.283,x=p.x+Math.cos(g)*16,z=p.z+Math.sin(g)*16,y=groundNear(w,x,z,p.y); if(y!=null) Object.assign(m,{x,y,z,path:null}); } else if(m.wild&&d>16) this.kill(m,{quiet:true}); } }
  },
  hazard(m){ if(m.guard||m.boss) return; const n=this.w.get(m.x,m.y+.2,m.z), b=BLOCKS[n];
    if(b.trap&&!m.under&&!m.cfg.peaceful&&m.cfg.ai!=='fly'&&this.now>(m.trT||0)){ m.trT=this.now+.7; m.slow=1; this.damage(m,b.trap,{trap:1}); }
    else if(b.id==='lava'&&m.kind!=='blaze') this.damage(m,4,{fire:1,trap:1});
    else if(m.y%1<.2&&this.w.get(m.x,m.y-.5,m.z)===B.cactus&&!m.cfg.peaceful) this.damage(m,1,{trap:1}); },
  push(ps=[]){ // Luft zum Zielen: niemand klebt dem Spieler an der Nase
    for(const p of ps) if(this.alive(p)) for(const m of this.m.values()){ if(m.under||m.boss||!m.cfg.speed||Math.abs(m.y-p.y)>1.9) continue; const r=m.hw+(m.cfg.ai==='split'?.8:1.25),dx=m.x-p.x,dz=m.z-p.z,d=H(dx,dz)||.01; if(d<r){ const f=(r-d)*5; m.kx+=dx/d*f; m.kz+=dz/d*f; } }
    const l=[...this.m.values()].filter(m=>!m.under&&!m.guard); for(let i=0;i<l.length;i++) for(let j=i+1;j<l.length;j++){ const a=l[i],b=l[j],r=(a.hw+b.hw)*.9, dx=b.x-a.x,dz=b.z-a.z; if(Math.abs(dx)>r||Math.abs(dz)>r||Math.abs(a.y-b.y)>Math.max(a.h,b.h)*.8) continue; const d=H(dx,dz)||.01; if(d>=r) continue; const f=(r-d)*2.5; if(!b.boss&&b.cfg.speed){ b.kx+=dx/d*f; b.kz+=dz/d*f; } if(!a.boss&&a.cfg.speed){ a.kx-=dx/d*f; a.kz-=dz/d*f; } } },
  stepShots(dt,ps){
    for(const s of [...this.shots.values()]){ const c=SHOTS[s.k], end=(hit)=>{ this.shots.delete(s.id); this.sim.broadcast({t:'shotEnd',id:s.id,x:r2(s.x),y:r2(s.y),z:r2(s.z),...(hit?{hit}:{})});
        if(s.k==='dog') this.boom(s.x,s.y,s.z,c.blast,{mob:18,pid:s.pid,dig:1,k:'dog'}); else if(c.blast&&s.k==='meteor') this.boom(s.x,s.y,s.z,c.blast,s.pid?{mob:s.dmg,pid:s.pid,k:'fire'}:{pl:s.dmg,by:s.by,k:'fire'});
        if(s.zone) this.zone({...s.zone,x:s.x,y:groundNear(this.w,s.x,s.z,s.y+.5,1,6,1)??s.y,z:s.z}); };
      if(stepShot(this.w,s,dt)){ end(); continue; }
      if(!s.pid){ const p=ps.find(p=>this.alive(p)&&shotHits(s,{x:p.x,y:p.y,z:p.z,hw:.3,h:1.8})); if(p){ if(!c.blast) this.hurt(p,s.dmg,{x:s.x-s.vx,z:s.z-s.vz,kind:s.by},{kb:4,slow:c.slow,burn:c.burn}); end(p.pid); continue; } }
      else{ for(const m of this.m.values()) if(!m.under&&!(m.cfg.peaceful&&s.k==='turret')&&shotHits(s,m,c.r+.15)){ if(!c.blast) this.damage(m,s.dmg||4,{pid:s.pid>0?s.pid:0,kx:s.vx*.25,kz:s.vz*.25,slow:c.slow,fire:c.burn?1:0,trap:1}); end(-m.id); break; } }
    } },
  stepZones(dt,ps){
    for(const z of this.zones){ z.t-=dt; z.t0-=dt; if(!z.dps||z.t0>0||z.wait>0&&(z.wait-=dt)>0) continue; z.t0=.5; for(const p of ps) if(this.alive(p)&&H(p.x-z.x,p.z-z.z)<z.r&&p.y-z.y<1.2&&p.y-z.y>-1.5) this.hurt(p,z.dps/2,{x:z.x,z:z.z,kind:z.by},{kb:0,slow:z.slow,burn:z.burn,zone:1}); }
    this.zones=this.zones.filter(z=>z.t>0);
    // Ringwellen laufen nach aussen; wer springt, dem passiert nichts.
    for(const v of this.waves){ if(v.wait>0){ v.wait-=dt; continue; } const r0=v.r; v.r+=v.sp*dt; for(const p of ps){ if(v.done.has(p.pid)||!this.alive(p)) continue; const d=H(p.x-v.x,p.z-v.z); if(d>=r0-.5&&d<v.r+.1){ v.done.add(p.pid); if(p.y-v.y<.7&&p.y-v.y>-2) this.hurt(p,v.dmg,v,{kb:6,up:6,slow:v.slow,burn:v.burn}); } } } this.waves=this.waves.filter(v=>v.r<v.max);
  },
  wave(o){ const v={r:.5,done:new Set(),wait:0,...o}; this.waves.push(v); this.tele({k:'wave',x:v.x,y:v.y,z:v.z,r:v.max,sp:v.sp,wait:v.wait,dur:v.max/v.sp,c:v.c}); },
  stepTurrets(dt){ for(const t of this.turrets.values()){ t.cd-=dt; if(t.cd>0) continue; t.cd=.4; let b=null,bd=13; for(const m of this.m.values()){ if(m.cfg.peaceful||m.under) continue; const d=H(m.x-t.x-.5,m.z-t.z-.5); if(d<bd&&d>1&&los(this.w,t.x+.5,t.y+1.4,t.z+.5,m.x,m.y+m.h*.7,m.z)){ bd=d; b=m; } }
      if(!b) continue; t.cd=1.5; const T=clamp(bd/15,.15,.9),[vx,vy,vz]=lob('turret',b.x+b.vx*T-t.x-.5,b.y+b.h*.6-t.y-1.4,b.z+b.vz*T-t.z-.5,T); this.shoot('turret',t.x+.5,t.y+1.4,t.z+.5,vx,vy,vz,{pid:-1,dmg:4}); } },
  // ---- Nachschub
  spawner(dt,ps){
    if((this.spT-=dt)>0) return; this.spT=1; if(this.sim.sys.fest?.running) return; const {sim,w}=this, night=sim.night, d=sim.day, lv=this.level, blood=sim.blood&&night, busy=this.bossAlive();
    for(const g of w.poi.guards){ const id=g.x+','+g.y+','+g.z; if((this.guardT.get(id)||0)>this.now) continue; const p=ps.find(p=>H(p.x-g.x,p.z-g.z)<46); if(!p) continue; let has=false; for(const m of this.m.values()) if(m.guard===id) has=true; if(has||ps.some(p=>H(p.x-g.x,p.y-g.y,p.z-g.z)<5&&this.guardT.has(id))) continue; this.spawn('guard',g.x,g.z,{y:g.y,guard:id,force:1}); }
    for(const p of ps){ if(p.state==='dead') continue; let foes=0,beasts=0; const mates=ps.filter(q=>q!==p&&H(q.x-p.x,q.z-p.z)<50).length;
      for(const m of this.m.values()) if(H(m.x-p.x,m.z-p.z)<62){ if(m.cfg.peaceful) beasts++; else if(m.wild) foes++; }
      const bio=w.biomeAt(p.x,p.z), reg=MOBK.filter(k=>MOBS[k].biome===bio);
      if(beasts<6&&!night&&Math.random()<.5&&(bio==='tal'||bio==='schnee'&&beasts<2||!reg.length)){ const s=this.spot(p,16,40,1,true); if(s){ const k=pick([['chicken',5],['sheep',3],['pig',2.5]]); const n=Math.random()<.4?2:1; for(let i=0;i<n;i++) this.spawn(k,s.x+i,s.z,{y:s.y}); } }
      if(busy&&H(busy.x-p.x,busy.z-p.z)<60) continue;
      let cap,list; if(reg.length&&!night){ cap=3+mates; list=reg.map(k=>[k,1]); }
      else if(night){ cap=Math.min(1.4+d+lv*.6,14)*(blood?1.6:1)+mates*1.5; list=reg.length?[...reg.map(k=>[k,6]),['benni',3],['cursed',2]]:MOBK.filter(k=>MOBS[k].wt&&(blood||MOBS[k].day<=Math.max(d,lv))).map(k=>[k,MOBS[k].wt*(k==='benni'?1:Math.min(1.6,.6+.12*d))]); }
      else continue;
      if(foes>=cap||Math.random()>(night?Math.min(.42,.1+.06*d):.14)*(blood?1.8:1)) continue; const s=this.spot(p,22,42,2); if(!s) continue; const k=pick(list), n=k==='benni'&&d>2&&Math.random()<.35?2:1;
      for(let i=0;i<n;i++) this.spawn(k,s.x+i*1.2,s.z,{y:s.y,wild:1,elite:Math.random()<Math.min(.16,.012*d+(blood?.06:0))&&k!=='golden'}); }
  },
  // Dunkle, freie Stelle auf aehnlicher Hoehe wie der Spieler, niemandem direkt vor der Nase.
  spot(p,a,b,h,grass){ for(let i=0;i<7;i++){ const g=Math.random()*6.283,r=R(a,b),x=Math.floor(p.x+Math.cos(g)*r)+.5,z=Math.floor(p.z+Math.sin(g)*r)+.5; if(Math.abs(x)>248||Math.abs(z)>248) continue;
      const y=grass?this.w.surfaceY(x,z):groundNear(this.w,x,z,p.y,12,20,2); if(y==null||this.w.get(x,y,z)!==0&&BLOCKS[this.w.get(x,y,z)].fluid||this.w.get(x,y-1,z)===B.water) continue; const u=BLOCKS[this.w.get(x,y-1,z)].id;
      if(grass?u!=='grass'&&u!=='snow':u==='leaf'||u==='needle'||u==='blossom'||this.lights.at(x,y+1,z)>3) continue; if([...this.sim.players.values()].some(q=>H(q.x-x,q.z-z)<a*.85)) continue; return {x,y,z}; } return null; },
  snapshot(){ return {zones:this.zones.map(z=>({id:z.id,k:z.k,x:z.x,y:z.y,z:z.z,r:z.r,t:z.t})),defeated:[...this.defeated]}; },
  save(){ return {d:[...this.defeated],t:[...this.turrets.values()].map(t=>[t.x,t.y,t.z])}; },
  load(s){ this.defeated=new Set(s.d||[]); for(const [x,y,z] of s.t||[]) this.turrets.set(x+','+y+','+z,{x,y,z,cd:1}); },
});
