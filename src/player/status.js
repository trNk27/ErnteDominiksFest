/* Befinden: Leben, Hunger, Wirkungen, Gefahren, Ohnmacht, Tod, Schlaf. Gehoert ganz dem Spieler. */
import {ITEMS,BUFFS} from '../../shared/data/items.js'; import {B,BLOCKS} from '../../shared/data/blocks.js'; import {Lights} from '../../shared/sim/phys.js';
const DOWN=30, SOLO=3.6;
let G,p,iT=0,iD=0,regT=0,hunT=0,buT=0,lavT=0,burT=0,cacT=0,colT=0,starT=0,biT=0,airT=0,give=0,bio='',haz={};
const signal=(kind,on,level=on?1:0)=>{ const k=on?Math.ceil(level*4):0; if((haz[kind]||0)===k) return; haz[kind]=k; G.emit('hazard',{kind,on,level}); };
const bedKey=()=>'df_bed_'+(G.net.online()?'online':'solo');
export function init(g){ G=g; p=G.player;
  p.hurt=(dmg,by='',o={})=>{
    if(p.dead||p.downT>0||p.safeT>0||!(dmg>0)) return 0; if(p.trip>0) dmg*=.3;
    if(!o.pure){
      if(iT>0&&dmg<=iD+.01) return 0;
      const back=o.kx||o.kz?(Math.sin(p.yaw)*o.kx+Math.cos(p.yaw)*o.kz)/(Math.hypot(o.kx,o.kz)||1):0;    // >0: von vorn
      if(p.blocking&&back>.1){ const perfect=G.now-p.blockAt<.24; G.emit('blocked',{perfect,by,m:o.m}); G.gfx.fx('spark',p.x-Math.sin(p.yaw)*.7,p.y+1.3,p.z-Math.cos(p.yaw)*.7,{n:perfect?16:7}); G.sfx(perfect?'parry':'block',{vol:.8,net:true}); G.gfx.shake(.12); if(perfect){ iT=.4; iD=99; return 0; } dmg*=.4; o={...o,kx:(o.kx||0)*.4,ky:0,kz:(o.kz||0)*.4,burn:0}; }
      dmg*=1-(ITEMS[p.armor]?.armor||0); if(p.has('resist')) dmg*=.7; iT=.42; iD=dmg;
    }
    dmg=Math.max(.5,Math.round(dmg*2)/2); p.hp=Math.max(0,p.hp-dmg); regT=-2.5;
    if(o.kx||o.kz||o.ky){ p.kx+=(o.kx||0)*1.15; p.kz+=(o.kz||0)*1.15; if(o.ky){ p.vy=Math.max(p.vy,o.ky*1.05); p.onGround=false; p.launched=true; } p.hook=null; }
    if(o.burn) p.burn=Math.max(p.burn||0,o.burn); if(o.slow) p.slow=Math.max(p.slow||0,o.slow); if(p.sleep) wake();
    G.emit('playerHurt',{dmg,by,dir:o.kx||o.kz?Math.atan2(-o.kx,-o.kz):null}); if(!o.quiet){ G.gfx.shake(Math.min(.5,.1+dmg*.04)); G.sfx('hurt',{vol:.7}); p.kick=.05; }
    if(p.hp<=0) fallen(by); return dmg; };
  p.eat=i=>{ const s=G.inv.slots[i], it=ITEMS[s?.id]; if(!it||!(it.food||it.drink)) return false; if(p.dead||p.downT>0) return false; if(it.food&&!it.buff&&p.food>=p.maxfood-.5&&!(it.heal)){ p.say('Du bist satt.'); return false; }
    if(it.trip&&p.trip>5){ p.say('Mehr davon ist keine gute Idee.'); return false; }
    const {id,q=1}=G.inv.takeSlot(i,1), m=1+.2*(q-1); if(it.food) p.food=Math.min(p.maxfood,p.food+it.food*m); if(it.dish) p.heal(1+q); if(it.heal) p.heal(it.heal);
    if(it.buff){ p.buffs[it.buff.k]=Math.max(p.buffs[it.buff.k]||0,it.buff.t*(1+.25*(q-1))); p.say(`${BUFFS[it.buff.k].ic} ${BUFFS[it.buff.k].nm}: ${BUFFS[it.buff.k].txt}`,'gut'); }
    if(it.trip){ p.trip=it.trip; G.net.send({t:'trip'}); }
    G.sfx(it.drink?'drink':'eat',{vol:.6,net:true}); G.gfx.fx('crumbs',p.x-Math.sin(p.yaw)*.4,p.y+1.4,p.z-Math.cos(p.yaw)*.4,{n:8,item:id}); G.emit('ate',{id,q}); return true; };
  p.equip=i=>{ const s=G.inv.slots[i]; if(!ITEMS[s?.id]?.armor) return false; G.inv.takeSlot(i,1); const old=p.armor; p.armor=s.id; if(old) G.inv.give(old,1); G.sfx('equip',{vol:.6}); G.inv.changed(); return true; };
  // Das Fenster dazu kommt aus src/ui; hier nur, was den Koerper angeht. aim.js ruft es vor dem Fenster.
  const evening=()=>G.dayT>=.58&&G.dayT<.95;
  p.bedHint=()=>evening()?'Schlafen':'Hier wieder aufwachen';
  p.bed=(c,open)=>{ localStorage.setItem(bedKey(),JSON.stringify([c.x,c.y,c.z]));
    if(!evening()) return p.say('Dein Schlafplatz ist gemerkt. Schlafen geht ab dem Abend.'); if(near(9)) return p.say('Zu nah lauern Bennis. So schläft niemand.','schlecht');
    p.sleep={...c,from:[p.x,p.y,p.z]}; p.x=c.x+.5; p.z=c.z+.5; p.y=c.y+1; p.vx=p.vy=p.vz=0; if(open) open(c); else G.net.send({t:'bed',on:true}); };
  G.net.on('beds',m=>{ if(p.sleep){ if(m.l.includes(G.pid)) p.sleep.in=true; else if(p.sleep.in) wake(true); } });
  G.net.on('slept',()=>{ if(p.sleep) wake(true); p.hp=Math.min(p.maxhp,p.hp+10); });
  G.net.on('hurt',m=>{ if(m.zone&&!p.onGround&&!p.inWater) return; p.hurt(m.dmg,m.by,{kx:m.kx,ky:m.ky,kz:m.kz,burn:m.burn,slow:m.slow,m:m.m,pure:m.zone,quiet:m.zone&&Math.random()<.5}); });
  G.net.on('push',m=>{ if(p.dead||p.downT>0) return; const f=.32; p.kx+=(m.x-p.kx)*f; p.kz+=(m.z-p.kz)*f; });
  G.net.on('revived',m=>{ if(!(p.downT>0)) return; p.downT=0; p.hp=Math.max(8,p.hp); p.safeT=2.5; G.emit('revived',{by:m.by}); p.say(`${m.by} hat dir aufgeholfen.`,'gut'); });
  G.listen('world',({again})=>{ G.lights=new Lights(G.world); bio=''; for(const k in haz) signal(k,false); if(!again){ Object.assign(p,{hp:p.maxhp,food:p.maxfood,dead:false,downT:0,deadT:0,trip:0,burn:0,slow:0,sleep:null,cold:0,heat:0,air:1,safeT:3}); for(const k in p.buffs) delete p.buffs[k]; } else if(p.sleep) wake(); });
}
const near=r=>{ for(const m of G.ents.mobs.values()) if(!m.cfg.peaceful&&!m.dead&&Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z)<r) return m; return null; };
export function wake(slept){ const s=p.sleep; if(!s) return; p.sleep=null; [p.x,p.y,p.z]=s.from; p.fall=p.viewY=p.y; if(!slept) G.net.send({t:'bed',on:false}); }
function fallen(by){ p.hp=0; p.hook=null; p.burn=p.slow=0; p.trip=0; if(p.sleep) wake(); if(p.ride) G.leaveRide(); G.sfx('down',{vol:.8,net:true});
  const mates=G.net.online()&&[...G.players.values()].some(q=>q.state!=='down'&&q.state!=='dead'&&Math.hypot(q.x-p.x,q.z-p.z)<160);
  if(mates){ p.downT=DOWN; give=0; G.emit('downed',{t:DOWN,by}); } else die(by); }
function die(by){ p.downT=0; p.dead=true; p.deadT=SOLO; G.gfx.fx('poof',p.x,p.y+.8,p.z,{n:24}); G.emit('playerDied',{by}); }
function respawn(){ let s=G.world.poi.spawn; try{ const b=JSON.parse(localStorage.getItem(bedKey())); if(b&&G.world.get(...b)===B.bed) for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){ const y=a||c?b[1]:b[1]+1; if(G.world.solid(b[0]+a,y-1,b[2]+c)&&!G.world.solid(b[0]+a,y,b[2]+c)&&!G.world.solid(b[0]+a,y+1,b[2]+c)){ s={x:b[0]+a+.5,y,z:b[2]+c+.5}; break; } } }catch(e){}
  p.dead=false; p.hp=Math.ceil(p.maxhp*.7); p.food=Math.max(9,p.food); p.burn=p.slow=0; p.cold=p.heat=0; p.air=1; p.teleport(s.x,s.y,s.z); p.safeT=5; G.emit('respawn',{}); }
export function update(dt,i){
  iT-=dt; if(p.safeT>0) p.safeT-=dt; for(const k of ['slow']) if(p[k]>0) p[k]-=dt;
  if(p.dead){ p.deadT-=dt; if(p.deadT<=0) respawn(); return; }
  if(p.downT>0){ p.downT-=dt; give=i.jump?give+dt:0; p.giveUp=Math.min(1,give/1.4); if(p.downT<=0||give>1.4) die('aufgegeben'); return; }
  for(const k in p.buffs) if((p.buffs[k]-=dt)<=0){ delete p.buffs[k]; G.emit('buffEnd',{k}); }
  // Hunger laeuft gemaechlich, Rennen und Heilen kosten etwas
  hunT+=dt*(p.sleep?.3:p.sprinting?2.1:Math.hypot(p.vx,p.vz)>1?1:.6); if(hunT>42){ hunT=0; p.food=Math.max(0,p.food-1); if(p.food===5) p.say('Dein Magen knurrt. Iss etwas.','schlecht'); }
  regT+=dt; const full=p.food>=14, need=p.has('regen')?1.1:full?3.2:p.food>=6?7:1e9; if(regT>need&&p.hp<p.maxhp){ regT=0; p.heal(1); if(!p.has('regen')) p.food=Math.max(0,p.food-.25); }
  if(p.food<=0){ starT+=dt; if(starT>5){ starT=0; if(p.hp>3) p.hurt(1,'hunger',{pure:1,quiet:1}); } }
  const w=G.world, b0=w.get(p.x,p.y+.1,p.z), b1=w.get(p.x,p.y+1,p.z);
  lavT-=dt; if(b0===B.lava||b1===B.lava){ p.burn=4; if(lavT<=0){ lavT=.6; p.hurt(4,'lava',{pure:1}); p.vy=Math.max(p.vy,5); } signal('lava',true); } else signal('lava',false);
  if(p.inWater) p.burn=0; if(p.burn>0){ p.burn-=dt; burT-=dt; if(burT<=0){ burT=.8; p.hurt(1,'feuer',{pure:1}); G.gfx.fx('flame',p.x,p.y+1,p.z,{n:5}); } signal('fire',true); } else signal('fire',false);
  cacT-=dt; if(cacT<=0){ let t=0; for(const [a,c,y] of [[.36,0,.4],[-.36,0,.4],[0,.36,.4],[0,-.36,.4],[0,0,-.1]]) t=t||BLOCKS[w.get(p.x+a,p.y+y,p.z+c)].id==='cactus'; if(t){ cacT=.6; p.hurt(1,'kaktus',{pure:1}); } else if(b0===B.spikes&&!p.sneaking&&Math.hypot(p.vx,p.vz)>1){ cacT=.7; p.hurt(1,'stacheln',{pure:1}); } }
  if(p.headWet){ p.air=Math.max(0,p.air-dt/(p.has('swim')?40:16)); if(p.air<=0&&(airT-=dt)<=0){ airT=1.1; p.hurt(2,'ertrunken',{pure:1}); } } else p.air=Math.min(1,p.air+dt/2); signal('air',p.air<.99&&p.headWet,1-p.air);
  if(p.trip>0){ p.trip-=dt; G.gfx.trip(Math.min(1,p.trip/6,(75-p.trip)/2+.1)); if(p.trip<=0){ p.trip=0; p.safeT=4; G.gfx.trip(0); G.emit('tripEnd',{}); } }
  if((biT-=dt)<=0){ const e=.5; biT=e; const id=w.biomeAt(p.x,p.z); if(id!==bio){ bio=id; G.biome=id; G.emit('biome',{id}); }
    const lit=G.lights.at(p.x,p.y+1,p.z), roof=!!roofed(); const cold=id==='schnee'&&!p.has('heat'), heat=id==='glut'&&!p.has('cool');
    p.cold=Math.max(0,Math.min(1,(p.cold||0)+(cold?(lit>5?-e/6:e/(p.inWater?18:roof?160:85)):-e/6))); p.heat=Math.max(0,Math.min(1,(p.heat||0)+(heat?(p.inWater?-e/5:e/(roof?160:85)):-e/6)));
    signal('cold',p.cold>.35,p.cold); signal('heat',p.heat>.35,p.heat); if((p.cold>=1||p.heat>=1)&&(colT+=e)>4){ colT=0; if(p.hp>2) p.hurt(1,p.cold>=1?'kälte':'hitze',{pure:1}); } }
}
const roofed=()=>{ for(let y=2;y<14;y++) if(G.world.solid(p.x,p.y+y,p.z)) return true; return false; };
