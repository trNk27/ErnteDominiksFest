/* Verhalten der Gegner und Tiere. Jede Angriffsfolge ist ein Generator: yield s = so lange warten.
   Wer betaeubt wird, verliert seine Folge. S ist das mobs-System. */
import {B} from '../data/blocks.js'; import {ST} from '../data/mobs.js';
import {los} from './phys.js';
const R=(a,b)=>a+Math.random()*(b-a), H=Math.hypot;
const dist=(m,p)=>H(p.x-m.x,p.z-m.z);
export const face=(m,p)=>{ m.fy=Math.atan2(-(p.x-m.x),-(p.z-m.z)); };
const sees=(S,m,p)=>los(S.w,m.x,m.y+m.h*.75,m.z,p.x,p.y+1.2,p.z);
const start=(m,g)=>{ m.act=g; m.wait=0; m.path=null; };

// --- Angriffsfolgen
function* strike(S,m,p,o={}){ m.st=ST.wind; face(m,p); const w=m.cfg.wind||.45; yield w*.6; face(m,p); yield w*.4;
  m.st=ST.strike; if(S.reach(m,p,o.r||1.75)) S.hurt(p,S.dmg(m),m,{kb:o.kb||5}); yield .28; m.st=ST.idle; m.cd=o.cd||R(.9,1.6); }
function* toss(S,m,p,k,o={}){ m.st=o.st||ST.wind2; for(let i=0;i<(o.n||1);i++){ face(m,p); if(o.tele) S.tele({k:'aim',id:m.id,pid:p.pid,dur:o.wind}); yield i?o.gap||.3:o.wind||.5; m.st=ST.strike; S.throwAt(m,p,k,o); if(i<(o.n||1)-1) m.st=o.st||ST.wind2; }
  yield .3; m.st=ST.idle; m.cd=o.cd||2; }
function* dash(S,m,p){ m.st=ST.wind; face(m,p); yield .42; face(m,p); const d=dist(m,p)||1,vx=(p.x-m.x)/d*11,vz=(p.z-m.z)/d*11; m.st=ST.strike; let hit=false;
  for(let t=0;t<.5;t+=S.dt){ m.fx=vx; m.fz=vz; if(!hit&&S.reach(m,p,.9)){ hit=true; S.hurt(p,S.dmg(m)+1,m,{kb:7}); } if(m.hitX||m.hitZ){ m.fx=m.fz=0; S.stun(m,.8); return; } yield 0; }
  m.fx=m.fz=null; m.st=ST.tired; yield .5; m.st=ST.idle; m.cd=R(2,3); }
function* leap(S,m,p){ m.st=ST.wind; face(m,p); yield m.cfg.wind; const t=.55,[vx,vy,vz]=[(p.x-m.x)/t,0,(p.z-m.z)/t],f=Math.min(1,13/(H(vx,vz)||1)); m.vy=Math.min(11,(p.y-m.y)/t+24*t/2+1); m.onGround=false; m.st=ST.air; let hit=false;
  for(let a=0;a<1.4;a+=S.dt){ m.fx=vx*f; m.fz=vz*f; yield 0; if(!hit&&S.reach(m,p,.8)){ hit=true; S.hurt(p,S.dmg(m),m,{kb:6}); m.fx=m.fz=0; } if(m.onGround&&a>.1) break; }
  m.fx=m.fz=null; m.st=ST.tired; yield .55; m.st=ST.idle; m.cd=R(1.2,2.2); }
function* fuse(S,m){ m.st=ST.fuse; const w=m.cfg.wind,r=3.7; S.tele({k:'circle',id:m.id,x:m.x,y:m.y,z:m.z,r,dur:w,c:'fire'}); m.vy=2;
  for(let t=0;t<w;t+=S.dt) yield 0;
  S.kill(m,{self:true}); S.boom(m.x,m.y+.6,m.z,r,{mob:S.dmg(m)*1.4,pl:S.dmg(m),by:m}); }
function* slam(S,m,p){ m.st=ST.wind; face(m,p); const r=4.3; S.tele({k:'circle',x:m.x,y:m.y,z:m.z,r,dur:m.cfg.wind}); yield m.cfg.wind; m.st=ST.strike; S.area(m.x,m.y,m.z,r,S.dmg(m),m,{kb:9,up:7,h:1.6}); S.fx('slam',m.x,m.y,m.z,r); yield .35; m.st=ST.tired; yield 1; m.st=ST.idle; m.cd=R(1.6,2.6); }
function* stomp(S,m,p){ m.st=ST.wind2; face(m,p); yield .55; m.st=ST.strike; if(S.reach(m,p,2.2)) S.hurt(p,S.dmg(m)-1,m,{kb:11,up:4}); yield .4; m.st=ST.idle; m.cd=1.2; }
function* dive(S,m,p){ m.st=ST.wind; m.fx=m.fz=0; m.wvy=.6; for(let t=0;t<m.cfg.wind;t+=S.dt){ face(m,p); yield 0; }
  const d=H(p.x-m.x,p.y+.7-m.y,p.z-m.z)||1,v=13,vx=(p.x-m.x)/d*v,vy=(p.y+.7-m.y)/d*v,vz=(p.z-m.z)/d*v; m.st=ST.strike; let hit=false;
  for(let t=0;t<d/v+.3;t+=S.dt){ m.fx=vx; m.fz=vz; m.wvy=vy; yield 0; if(!hit&&S.reach(m,p,.7)){ hit=true; S.hurt(p,S.dmg(m),m,{kb:5}); break; } if(m.hitX||m.hitZ||m.hitY) break; }
  m.fx=m.fz=null; m.wvy=null; m.st=ST.idle; m.cd=R(2,3.4); }
function* breath(S,m,p){ m.st=ST.wind3; face(m,p); const yaw=m.fy; S.tele({k:'cone',x:m.x,y:m.y,z:m.z,r:5,yaw,w:.6,dur:.75,c:'ice'}); yield .75; m.st=ST.strike; S.cone(m,yaw,5,.6,S.dmg(m),{slow:3,kb:2}); S.fx('frost',m.x,m.y+1,m.z,5,yaw); yield .4; m.st=ST.idle; m.cd=1.5; }
function* whistle(S,m){ m.st=ST.wind; yield m.cfg.wind; m.st=ST.cheer; S.tele({k:'pulse',x:m.x,y:m.y,z:m.z,r:12,dur:.5,c:'gold'}); S.say(m,'whistle');
  for(const o of S.m.values()) if(o!==m&&!o.cfg.peaceful&&!o.boss&&dist(o,m)<12){ o.rage=6; o.hp=Math.min(o.max,o.hp+4); } yield .7; m.st=ST.idle; m.cd=R(6,8); }
function* erupt(S,m,p){ m.st=ST.burrow; const x=p.x+R(-.4,.4),z=p.z+R(-.4,.4),r=1.8; S.tele({k:'circle',x,y:p.y,z,r,dur:m.cfg.wind,c:'dirt'}); m.fx=(x-m.x)/m.cfg.wind; m.fz=(z-m.z)/m.cfg.wind; yield m.cfg.wind; m.fx=m.fz=null;
  m.under=false; m.st=ST.air; m.vy=8; m.onGround=false; S.fx('dig',m.x,m.y,m.z,r); S.area(m.x,m.y,m.z,r,S.dmg(m),m,{kb:4,up:9,h:2}); yield .6; m.st=ST.tired; yield .8; m.st=ST.idle; m.up=R(4,6); m.cd=.6; }

// --- Verhalten je Art; p kann null sein (niemand in der Naehe)
function chase(S,m,p,dt){
  if(!p) return S.wander(m,dt); const d=dist(m,p),dy=p.y-m.y;
  if(d<m.hw+1.7&&Math.abs(dy)<2&&m.cd<=0&&sees(S,m,p)) return start(m,strike(S,m,p,m.cfg.shield?{kb:9,r:2}:undefined));
  // Unerreichbar oben? Dann fliegt eben der Ball.
  if(dy>2.1&&d<9){ m.high=(m.high||0)+dt; if(m.high>2.5&&m.cd<=0&&sees(S,m,p)) return start(m,toss(S,m,p,'hoop',{wind:.7,dmg:2,cd:R(2.2,3.5)})); } else m.high=0;
  if(S.shy(m,p,dt)) return;
  S.steer(m,p.x,p.y,p.z,m.sp*(d<m.hw+1.3?0:1));
}
export const AI={
  chase,
  dash(S,m,p,dt){ if(!p) return S.wander(m,dt); const d=dist(m,p); m.zig=(m.zig||R(0,6))+dt*3.2;
    if(m.cd<=0&&sees(S,m,p)&&Math.abs(p.y-m.y)<6){ if(d<5&&Math.abs(p.y-m.y)<1.6) return start(m,dash(S,m,p)); if(d<13) return start(m,toss(S,m,p,'hoop',{wind:.5,dmg:3,cd:R(2.4,3.6)})); }
    if(S.shy(m,p,dt)) return; const k=Math.sin(m.zig)*Math.min(4,d*.5),nx=-(p.z-m.z)/(d||1),nz=(p.x-m.x)/(d||1), back=m.cd>0&&d<3.5?-1:1;
    S.steer(m,back<0?m.x-(p.x-m.x):p.x+nx*k,p.y,back<0?m.z-(p.z-m.z):p.z+nz*k,m.sp); },
  leap(S,m,p,dt){ if(!p) return S.wander(m,dt); const d=dist(m,p);
    if(m.cd<=0&&m.onGround&&d<8.5&&d>2.2&&Math.abs(p.y-m.y)<4&&sees(S,m,p)) return start(m,leap(S,m,p));
    if(m.cd<=0&&d<2.2&&Math.abs(p.y-m.y)<1.6&&sees(S,m,p)) return start(m,strike(S,m,p));
    if(S.shy(m,p,dt)) return; S.steer(m,p.x,p.y,p.z,m.sp); if((m.hitX||m.hitZ)&&!m.path){ m.vy=Math.max(m.vy,3.6); m.st=ST.air; } },
  boom(S,m,p,dt){ if(!p) return S.wander(m,dt); const d=dist(m,p); if(d<2.6&&Math.abs(p.y-m.y)<2.4&&sees(S,m,p)) return start(m,fuse(S,m)); if(S.shy(m,p,dt)) return; S.steer(m,p.x,p.y,p.z,m.sp); },
  tank(S,m,p,dt){ if(!p) return S.wander(m,dt); const d=dist(m,p); if(m.cd<=0&&Math.abs(p.y-m.y)<2.5&&sees(S,m,p)){ if(d<3.4) return start(m,Math.random()<.62?slam(S,m,p):stomp(S,m,p)); }
    if(p.y-m.y>2&&d<12&&m.cd<=0&&sees(S,m,p)) return start(m,toss(S,m,p,'hoop',{wind:.8,dmg:5,cd:3})); S.steer(m,p.x,p.y,p.z,d<m.hw+1.5?0:m.sp); },
  fly(S,m,p,dt){ if(!p) return S.wander(m,dt); const d=dist(m,p); m.zig=(m.zig||R(0,6))+dt*.9; if(m.cd<=0&&d<10&&sees(S,m,p)) return start(m,dive(S,m,p));
    if(S.shy(m,p,dt)) return; const r=5.5,tx=p.x+Math.cos(m.zig)*r,tz=p.z+Math.sin(m.zig)*r; S.steer(m,tx,p.y,tz,m.sp); m.wvy=Math.max(-3,Math.min(3,(p.y+3.4-m.y)*2)); if(m.hitX||m.hitZ) m.wvy=3; },
  ranged(S,m,p,dt){ if(!p) return S.wander(m,dt); const d=dist(m,p),ice=m.kind==='frosty';
    if(m.cd<=0&&sees(S,m,p)){ if(ice&&d<4.2&&Math.abs(p.y-m.y)<2) return start(m,breath(S,m,p)); if(d<17) return start(m,ice?toss(S,m,p,'snow',{wind:.6,cd:R(1.8,2.6),slow:2.5}):toss(S,m,p,'fire',{wind:.7,n:3,gap:.28,cd:R(2.6,3.4),st:ST.wind3})); }
    if(S.shy(m,p,dt)) return; m.side=m.side||(Math.random()<.5?1:-1); if(m.hitX||m.hitZ) m.side*=-1; const nx=-(p.z-m.z)/(d||1)*m.side,nz=(p.x-m.x)/(d||1)*m.side;
    if(d>12||!sees(S,m,p)) S.steer(m,p.x,p.y,p.z,m.sp); else if(d<6) S.steer(m,m.x*2-p.x+nx*2,m.y,m.z*2-p.z+nz*2,m.sp); else { S.steer(m,m.x+nx*3,m.y,m.z+nz*3,m.sp*.6); face(m,p); } },
  split(S,m,p,dt){ if(!p) return S.wander(m,dt); const d=dist(m,p); if(d<m.hw+.9&&Math.abs(p.y-m.y)<1.6&&m.cd<=0&&sees(S,m,p)) return start(m,strike(S,m,p,{r:1.1}));
    if(S.shy(m,p,dt)) return; m.hop=(m.hop||0)-dt; if(m.onGround){ if(m.hop<=0){ m.hop=R(.35,.8); m.vy=m.kind==='mini'?6:7; S.steer(m,p.x,p.y,p.z,m.sp*1.5); m.hx=m.wx; m.hz=m.wz; m.st=ST.air; } } else { m.wx=m.hx||0; m.wz=m.hz||0; m.st=ST.air; } },
  support(S,m,p,dt){ if(!p) return S.wander(m,dt); const d=dist(m,p); if(m.cd<=0&&d<20){ let n=0; for(const o of S.m.values()) if(o!==m&&!o.cfg.peaceful&&dist(o,m)<12) n++; if(n) return start(m,whistle(S,m)); m.cd=1; }
    if(d<8) S.flee(m,p,m.sp); else if(d>13) S.steer(m,p.x,p.y,p.z,m.sp*.8); else { m.st=ST.idle; face(m,p); } },
  burrow(S,m,p,dt){ if(m.up>0){ m.up-=dt; if(p&&m.up>0) return chase(S,m,p,dt); if(m.up<=0){ m.under=true; S.fx('dig',m.x,m.y,m.z,1); } return; }
    m.under=true; if(!p) return S.wander(m,dt); m.st=ST.burrow; const d=dist(m,p); if(d<2.2&&m.cd<=0&&Math.abs(p.y-m.y)<1.5) return start(m,erupt(S,m,p)); S.steer(m,p.x,p.y,p.z,m.sp); m.st=ST.burrow; },
  thief(S,m,p,dt){ const cr=S.sim.sys.crops, dr=S.sim.sys.drops;
    if(m.bag){ m.run=(m.run||0)+dt; if(p) S.flee(m,p,m.sp*1.05); else S.wander(m,dt,m.sp); if((!p||dist(m,p)>34)&&m.run>5||m.run>40) S.kill(m,{quiet:true}); return; }
    m.look=(m.look||0)-dt; if(m.look<=0){ m.look=1; const c=cr.ripeNear(m.x,m.y,m.z,46), d=dr.near(m.x,m.y,m.z,18,o=>!o.by&&o.rest&&!cr.scareNear(o.x,o.z)); m.goal=c&&(!d||Math.random()<.7)?{c,x:c.x+.5,y:c.y,z:c.z+.5}:d?{d,x:d.x,y:d.y,z:d.z}:null; }
    const g=m.goal; if(!g){ if(p&&dist(m,p)<7) S.flee(m,p,m.sp); else S.wander(m,dt); return; }
    if(p&&dist(m,p)<3.2&&H(g.x-m.x,g.z-m.z)>2) return S.flee(m,p,m.sp);
    if(H(g.x-m.x,g.z-m.z)<1&&Math.abs(g.y-m.y)<1.6){ m.st=ST.strike; let it=null,n=1; if(g.c) it=cr.steal(g.c); else if(dr.m.has(g.d.id)){ it=g.d.item; n=g.d.n; dr.remove(g.d.id); } m.goal=null; m.look=.3; if(it){ m.bag={it,n,q:g.d?.q}; S.say(m,'steal'); S.sim.broadcast({t:'stolen',item:it,n,id:m.id}); } return; }
    S.steer(m,g.x,g.y,g.z,m.sp); },
  flee(S,m,p,dt){ m.age=(m.age||0)+dt; if(m.age>75&&(!p||dist(m,p)>20)) return S.kill(m,{quiet:true}); if(p&&dist(m,p)<11) S.flee(m,p,m.sp*(dist(m,p)<5?1.1:.95)); else S.wander(m,dt); },
  turret(S,m,p){ m.wx=m.wz=0; m.st=ST.idle; if(!p||dist(m,p)>17||Math.abs(p.y-m.y)>5||!sees(S,m,p)) return; face(m,p); if(m.cd<=0) start(m,toss(S,m,p,'bolt',{wind:.7,cd:R(1.7,2.7),tele:1,st:ST.wind})); },
  still(){},
  peaceful(S,m,p,dt){ if(m.scared>0){ m.scared-=dt; const q=m.from||p; if(q) return S.flee(m,q,m.sp*3.2); }
    const lure=m.kind==='sheep'?'wheat':m.kind==='pig'?'mushroom':'dominik', dr=S.sim.sys.drops;
    m.egg=(m.egg??R(60,160))-dt; if(m.egg<=0){ m.egg=R(120,220); if(m.kind==='chicken') dr.spawn('egg',1,m.x,m.y+.3,m.z); else if(m.kind==='pig'&&S.w.get(m.x,m.y-1,m.z)===B.grass){ dr.spawn('mushroom',1,m.x,m.y+.3,m.z); m.st=ST.cheer; } else if(m.kind==='sheep') m.shorn=false; }
    m.look=(m.look||0)-dt; if(m.look<=0){ m.look=.8; m.goal=dr.near(m.x,m.y,m.z,9,o=>o.item===lure&&o.rest)||null; }
    if(m.goal&&dr.m.has(m.goal.id)){ if(H(m.goal.x-m.x,m.goal.z-m.z)<.8){ const g=m.goal; m.goal=null; if(--g.n<=0) dr.remove(g.id); else S.sim.broadcast({t:'dropN',id:g.id,n:g.n}); m.love=20; m.egg=Math.min(m.egg,m.kind==='sheep'?1:3); S.say(m,'love'); m.st=ST.cheer; } else S.steer(m,m.goal.x,m.goal.y,m.goal.z,m.sp*1.7); return; }
    if(p&&p.held===lure&&dist(m,p)<8){ if(dist(m,p)>2) S.steer(m,p.x,p.y,p.z,m.sp*1.7); else{ m.st=ST.idle; face(m,p); } return; }
    S.wander(m,dt); },
};
