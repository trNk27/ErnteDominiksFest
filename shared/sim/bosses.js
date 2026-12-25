/* Bosskaempfe. Jeder Angriff kuendigt sich am Boden an (tele) und ist ein Generator (yield Sekunden).
   Ablauf: Angriff -> kurzes Nachsetzen -> naechster. Nach grossen Folgen ist der Boss muede (mehr Schaden). */
import {MOBS,ST} from '../data/mobs.js'; import {groundNear,clamp,unstick} from './phys.js'; import {lob} from './combat.js';
import {face} from './ai.js';
const R=(a,b)=>a+Math.random()*(b-a), H=Math.hypot, dist=(a,b)=>H(a.x-b.x,a.z-b.z), TAU=Math.PI*2;
const foes=(S,b)=>[...S.sim.players.values()].filter(p=>S.alive(p)&&H(p.x-b.home.x,p.z-b.home.z)<b.home.r+12);
const any=(S,b)=>{ const l=foes(S,b); return l[Math.floor(Math.random()*l.length)]||null; };
const gy=(S,x,z,y)=>groundNear(S.w,x,z,y,5,9)??y;
const inside=(b,x,z,m=1)=>{ const dx=x-b.home.x,dz=z-b.home.z,d=H(dx,dz),r=b.home.r-m; return d<=r?[x,z]:[b.home.x+dx/d*r,b.home.z+dz/d*r]; };

// ---- Bausteine
function* tired(S,b,t){ b.st=ST.tired; yield t; b.st=ST.idle; }
function* swipe(S,b,p){ b.st=ST.wind; face(b,p); const yaw=b.fy,r=b.hw+3.6; S.tele({k:'cone',x:b.x,y:b.y,z:b.z,r,yaw,w:.95,dur:.6}); yield .6; b.st=ST.strike; S.cone(b,yaw,r,.95,S.dmg(b),{kb:8,up:4}); S.fx('swipe',b.x,b.y+1.4,b.z,r,yaw); yield .35; }
function* slam(S,b,{r=6,wind=1.1,dmg=1.3,up=8,ring=0,c}={}){ b.st=ST.wind; S.tele({k:'circle',x:b.x,y:b.y,z:b.z,r,dur:wind,c}); yield wind; b.st=ST.strike; S.area(b.x,b.y,b.z,r,S.dmg(b)*dmg,b,{kb:9,up}); S.fx('slam',b.x,b.y,b.z,r); if(ring) S.wave({x:b.x,y:b.y,z:b.z,sp:9,max:b.home.r+3,dmg:S.dmg(b)*.8,kind:b.kind,c}); yield .4; }
function* waves(S,b,{n=2,gap=.9,slow,burn,c}={}){ b.st=ST.wind2; yield .7; for(let i=0;i<n;i++){ b.st=ST.strike; b.vy=6; S.fx('slam',b.x,b.y,b.z,3); S.wave({x:b.x,y:b.y,z:b.z,sp:8.5,max:b.home.r+3,dmg:S.dmg(b)*.9,kind:b.kind,slow,burn,c}); yield gap; } }
// Rammt in gerader Linie. Prallt am Arenarand ab und ist dann benommen.
function* charge(S,b,p,{w=2.6,wind=.95,sp=19,trail=null,stun=2.6,c}={}){
  b.st=ST.wind; face(b,p); const dx=p.x-b.x,dz=p.z-b.z,d=H(dx,dz)||1,ux=dx/d,uz=dz/d; let len=0; while(len<34&&H(b.x+ux*len-b.home.x,b.z+uz*len-b.home.z)<b.home.r-.5) len+=.5; len=Math.max(4,len);
  S.tele({k:'line',x:b.x,y:b.y,z:b.z,yaw:Math.atan2(-ux,-uz),len,w,dur:wind,c}); yield wind; b.st=ST.strike; const hit=new Set(); let gone=0,crash=false,last=0;
  while(gone<len){ b.fx=ux*sp; b.fz=uz*sp; const x=b.x,z=b.z; yield 0; const m=H(b.x-x,b.z-z); gone+=m; if(b.hitX||b.hitZ||m<sp*S.dt*.25){ crash=true; break; }
    for(const q of foes(S,b)) if(!hit.has(q)&&H(q.x-b.x,q.z-b.z)<b.hw+.9&&Math.abs(q.y-b.y)<b.h){ hit.add(q); S.hurt(q,S.dmg(b)*1.3,b,{kb:12,up:7}); }
    if(trail&&gone-last>2){ last=gone; S.zone({...trail,x:b.x,y:b.y,z:b.z,by:b.kind}); } }
  b.fx=b.fz=0; if(crash||gone>=len-1){ S.fx('crash',b.x,b.y+1,b.z,2); b.st=ST.stun; yield stun; } b.st=ST.idle; }
function* rain(S,b,{n=3,waves:k=3,gap=.7,r=2.2,delay=1.1,shot='icicle',dmg=1,c='ice',zone}={}){ b.st=ST.wind2; yield .4; b.st=ST.cheer;
  for(let i=0;i<k;i++){ const l=foes(S,b), spots=[]; for(const p of l) spots.push([p.x+(p.v?.[0]||0)*.4,p.z+(p.v?.[1]||0)*.4]); while(spots.length<l.length+n){ const a=Math.random()*TAU,q=Math.sqrt(Math.random())*(b.home.r-1); spots.push([b.home.x+Math.cos(a)*q,b.home.z+Math.sin(a)*q]); }
    for(const [x,z] of spots){ const y=gy(S,x,z,b.home.y); S.tele({k:'circle',x,y,z,r,dur:delay,c,drop:shot}); b.jobs.push({t:delay,f:()=>{ S.area(x,y,z,r,S.dmg(b)*dmg,b,{kb:3,slow:c==='ice'?2:0,burn:c==='fire'?3:0}); S.fx(c==='ice'?'ice':c==='fire'?'fire':'splat',x,y,z,r); if(zone) S.zone({...zone,x,y,z,by:b.kind}); }}); } yield gap; }
  yield delay*.6; }
function* fan(S,b,p,{k='snow',n=7,arc=1.1,sp=11,dmg=.7,vol=1,gap=.5,o={}}={}){ for(let v=0;v<vol;v++){ b.st=ST.wind2; face(b,p); S.tele({k:'cone',x:b.x,y:b.y,z:b.z,r:11,yaw:b.fy,w:arc/2+.08,dur:v?gap:.7,c:k==='fire'?'fire':k==='snow'?'ice':k==='spit'?'slime':'gold',soft:1}); yield v?gap:.7; b.st=ST.strike; const y=b.y+Math.min(1.5,b.h*.4),off=v%2?arc/n/2:0;
    for(let i=0;i<n;i++){ const a=b.fy+off+(i/(n-1)-.5)*arc,dx=-Math.sin(a),dz=-Math.cos(a); S.shoot(k,b.x+dx*(b.hw+.4),y,b.z+dz*(b.hw+.4),dx*sp,k==='snow'||k==='spit'?2.6:0,dz*sp,{m:b.id,dmg:S.dmg(b)*dmg,by:b.kind,...o}); } } yield .4; }
function* lobs(S,b,{k='meteor',n=5,gap=.35,dmg=.9,zone,c='fire',r=2.6,t=1.25}={}){ b.st=ST.wind2; yield .5; for(let i=0;i<n;i++){ const p=any(S,b); if(!p) break; face(b,p); b.st=i%2?ST.strike:ST.wind2; const e=i%3===2?3:0, [x,z]=inside(b,p.x+(p.v?.[0]||0)*t*.6+R(-e,e),p.z+(p.v?.[1]||0)*t*.6+R(-e,e),0),y=gy(S,x,z,p.y), sx=b.x,sy=b.y+b.h+.4,sz=b.z,[vx,vy,vz]=lob(k,x-sx,y+.2-sy,z-sz,t);
    S.tele({k:'circle',x,y,z,r,dur:t,c}); S.shoot(k,sx,sy,sz,vx,vy,vz,{m:b.id,dmg:S.dmg(b)*dmg,by:b.kind,zone}); yield gap; } yield .6; }
function* leap(S,b,p,{r=4.5,air=1.05,dmg=1.4,ring=0,c,wind=.55,zone}={}){ b.st=ST.wind; face(b,p); yield wind; const [x,z]=inside(b,p.x+(p.v?.[0]||0)*.35,p.z+(p.v?.[1]||0)*.35,b.hw), y=gy(S,x,z,p.y); S.tele({k:'circle',x,y,z,r,dur:air,c}); b.st=ST.air; b.vy=(y-b.y)/air+24*air/2; b.onGround=false; const vx=(x-b.x)/air,vz=(z-b.z)/air;
  for(let t=0;t<air;t+=S.dt){ b.fx=vx; b.fz=vz; yield 0; if(b.onGround&&t>.3) break; } b.fx=b.fz=0; b.st=ST.strike; S.area(b.x,b.y,b.z,r,S.dmg(b)*dmg,b,{kb:9,up:8}); S.fx('slam',b.x,b.y,b.z,r); if(ring) S.wave({x:b.x,y:b.y,z:b.z,sp:9,max:b.home.r+3,dmg:S.dmg(b)*.8,kind:b.kind,c}); if(zone) S.zone({...zone,x:b.x,y:b.y,z:b.z,by:b.kind}); yield .45; b.fx=b.fz=null; }
function* call(S,b,l,say='whistle'){ b.st=ST.wind2; yield .5; b.st=ST.cheer; S.say(b,say); const have=[...S.m.values()].filter(m=>m.owner===b.id).length, np=Math.max(1,foes(S,b).length); let n=0; for(let i=0;i<l.length+np-1&&have+n<5+np*2;i++){ const a=Math.random()*TAU,x=b.home.x+Math.cos(a)*(b.home.r-2.5),z=b.home.z+Math.sin(a)*(b.home.r-2.5); if(S.spawn(l[i%l.length],x,z,{y:gy(S,x,z,b.home.y),owner:b.id,angry:99,force:1})){ n++; S.fx('rise',x,gy(S,x,z,b.home.y),z,1); } } yield .8; }
// Sichere Mitte oder sicherer Rand, abwechselnd.
function* donut(S,b,{n=3,dur=1.5,c='fire'}={}){ b.st=ST.wind2; for(let i=0;i<n;i++){ const inn=i%2===0, r=inn?6.2:b.home.r+3, r2=inn?0:6.2; S.tele({k:'donut',x:b.home.x,y:b.home.y,z:b.home.z,r,r2,dur,c}); yield dur; b.st=ST.strike; S.area(b.home.x,b.home.y,b.home.z,r,S.dmg(b)*1.1,b,{r2,kb:4,up:5,burn:c==='fire'?3:0,h:4}); S.fx('ringfire',b.home.x,b.home.y,b.home.z,r); yield .35; b.st=ST.wind2; } }
function* beam(S,b,{t=3.6,sp=1,c='gold',arms=1}={}){ b.st=ST.wind2; const p=any(S,b); if(!p) return; face(b,p); const dir=Math.random()<.5?1:-1,a0=b.fy-dir*.9,len=b.home.r+4; S.tele({k:'beam',id:b.id,x:b.x,y:b.y+1,z:b.z,yaw:a0,len,sp:dir*sp,wait:1,dur:t+1,arms,c}); yield 1; b.st=ST.cheer; const cd=new Map(); b.hold=0;
  for(let e=0;e<t;e+=S.dt){ const a=a0+dir*sp*e; b.fy=a; for(const q of foes(S,b)){ if((cd.get(q.pid)||0)>S.now||q.y-b.y>1.3) continue; for(let k=0;k<arms;k++){ const g=a+k*TAU/arms,ux=-Math.sin(g),uz=-Math.cos(g),dx=q.x-b.x,dz=q.z-b.z,al=dx*ux+dz*uz,of=Math.abs(dx*uz-dz*ux); if(al>0&&al<len&&of<.75){ cd.set(q.pid,S.now+.7); S.hurt(q,S.dmg(b)*.8,b,{kb:3,up:4}); } } } yield 0; } b.st=ST.idle; }
function* burrow(S,b,{n=2,c='sand',r=3.4}={}){ for(let i=0;i<n;i++){ b.st=ST.burrow; b.under=true; S.fx('dig',b.x,b.y,b.z,2.5); yield .7; const p=any(S,b); if(!p) break; const [x,z]=inside(b,p.x,p.z,b.hw), y=gy(S,x,z,p.y), w=i?.9:1.15; S.tele({k:'circle',x,y,z,r,dur:w,c:'dirt'}); for(let t=0;t<w;t+=S.dt){ b.fx=(x-b.x)/Math.max(.1,w-t); b.fz=(z-b.z)/Math.max(.1,w-t); yield 0; } Object.assign(b,{x,y,z,fx:0,fz:0,under:false,vy:7,onGround:false,st:ST.air}); unstick(S.w,b); S.area(x,y,z,r,S.dmg(b)*1.3,b,{kb:7,up:10}); S.fx('dig',x,y,z,r); yield .8; } b.under=false; b.fx=b.fz=null; }
function* star(S,b,{n=8,c='sand',w=1.5,dur=1}={}){ b.st=ST.wind; const a0=R(0,TAU/n); for(let i=0;i<n;i++) S.tele({k:'line',x:b.x,y:b.y,z:b.z,yaw:a0+i*TAU/n,len:b.home.r+2,w,dur,c}); yield dur; b.st=ST.strike; for(const q of foes(S,b)) for(let i=0;i<n;i++){ const g=a0+i*TAU/n,ux=-Math.sin(g),uz=-Math.cos(g),dx=q.x-b.x,dz=q.z-b.z; if(dx*ux+dz*uz>0&&Math.abs(dx*uz-dz*ux)<w/2+.3&&Math.abs(q.y-b.y)<2.4){ S.hurt(q,S.dmg(b),b,{kb:4,up:9}); break; } } S.fx('star',b.x,b.y,b.z,b.home.r,a0); yield .4; }
function* pull(S,b,{t=2,c='slime'}={}){ b.st=ST.wind2; S.tele({k:'pull',id:b.id,x:b.x,y:b.y,z:b.z,r:b.home.r+2,dur:t,c}); S.say(b,'slurp'); for(let e=0;e<t;e+=.1){ for(const q of foes(S,b)){ const d=dist(q,b); if(d>b.hw+1) S.sim.send(q.pid,{t:'push',x:(b.x-q.x)/d*5.5,z:(b.z-q.z)/d*5.5}); } yield .1; } yield* slam(S,b,{r:b.hw+3.2,wind:.7,dmg:1.4,c}); }
function* jars(S,b){ b.st=ST.cheer; b.immune=true; S.say(b,'shield'); const n=2+Math.min(3,foes(S,b).length); for(let i=0;i<n;i++){ const a=i*TAU/n+.4,x=b.home.x+Math.cos(a)*(b.home.r-4),z=b.home.z+Math.sin(a)*(b.home.r-4),y=gy(S,x,z,b.home.y); S.spawn('jar',x,z,{y,owner:b.id,force:1}); S.fx('rise',x,y,z,1); } b.jarT=S.now+32; yield 1; }

const POISON={k:'slime',r:2.3,t:7,dps:4,slow:1.2}, FIRE={k:'fire',r:1.7,t:5,dps:5,burn:2}, FROST={k:'ice',r:2,t:5,dps:2,slow:1.6}, SAND={k:'sand',r:2.4,t:6,dps:3,slow:1.4};
/* je Boss: hp-Faktor, ph Phasengrenzen, enter Phasenwechsel, moves [Gewicht, ab Phase, Folge] */
export const BOSS={
 boss_ice:{hp:1.3,ph:[.66,.33],enter:(S,b)=>call(S,b,b.phase===2?['frosty','frosty']:['frosty','benni','frosty']),moves:[
   [3,1,(S,b,p)=>charge(S,b,p,{c:'ice'})],[3,1,(S,b,p)=>fan(S,b,p,{k:'snow',n:7,vol:b.phase,gap:.55,sp:12})],[3,1,(S,b)=>rain(S,b,{waves:2+b.phase,n:2+b.phase,zone:b.phase>2?FROST:undefined})],
   [2,2,(S,b)=>waves(S,b,{n:b.phase,slow:2,c:'ice'})],[2,3,function*(S,b,p){ for(let i=0;i<3;i++){ const q=any(S,b)||p; yield* charge(S,b,q,{c:'ice',wind:.6,stun:i===2?3:.15}); } }]]},
 boss_sand:{hp:1.35,ph:[.7,.35],enter:(S,b)=>jars(S,b),moves:[
   [3,1,(S,b)=>burrow(S,b,{n:b.phase})],[3,1,(S,b)=>star(S,b,{n:6+b.phase*2})],[2,1,(S,b)=>beam(S,b,{arms:b.phase>2?2:1,sp:.75+b.phase*.12})],[1.5,1,(S,b)=>call(S,b,['mummy','mummy'])],
   [2.5,2,function*(S,b){ yield* star(S,b,{n:8,dur:.9}); yield* star(S,b,{n:8,dur:.7}); yield* star(S,b,{n:10,dur:.7}); }],[2,2,(S,b,p)=>fan(S,b,p,{k:'sand',n:9,arc:1.7,sp:10,vol:2,gap:.6,o:{zone:SAND}})]]},
 boss_swamp:{hp:1.3,ph:[.7,.4],enter:function*(S,b){ b.scale=b.phase===2?.82:.64; b.hw=b.cfg.w/2*b.scale; b.h=b.cfg.h*b.scale; b.sp*=1.18; S.fx('splat',b.x,b.y+1,b.z,4); yield* call(S,b,b.phase===2?['slime','mini','mini']:['slime','slime','mini','mini'],'split'); },moves:[
   [3.5,1,function*(S,b,p){ for(let i=0;i<b.phase;i++) yield* leap(S,b,any(S,b)||p,{r:5-b.phase*.5,c:'slime',ring:i===b.phase-1,wind:i?.15:.55,air:1.1-b.phase*.1}); yield* tired(S,b,1.3); }],
   [3,1,(S,b)=>lobs(S,b,{k:'spit',n:3+b.phase*2,zone:POISON,c:'slime',r:1.6,dmg:.6})],[2,1,(S,b)=>pull(S,b)],[2,2,(S,b,p)=>fan(S,b,p,{k:'spit',n:6,arc:1.5,sp:9,dmg:.6,vol:2,o:{zone:POISON}})],[1.5,2,(S,b)=>rain(S,b,{c:'slime',shot:'spit',waves:3,n:4,zone:POISON,r:2})]]},
 boss_ash:{hp:1.4,ph:[.66,.33],enter:(S,b)=>call(S,b,b.phase===2?['blaze','dribbler','ref']:['blaze','blaze','boomer','ref']),moves:[
   [3,1,(S,b)=>lobs(S,b,{n:4+b.phase*2,gap:.42-b.phase*.05})],[3,1,function*(S,b,p){ for(let i=0;i<b.phase;i++) yield* leap(S,b,any(S,b)||p,{r:4.6,c:'fire',ring:b.phase>1&&i===b.phase-1,wind:i?.2:.5,air:.95}); yield* tired(S,b,1.4); }],
   [2.5,1,(S,b,p)=>charge(S,b,p,{trail:FIRE,c:'fire',stun:1.8,sp:17})],[1.2,1,(S,b)=>call(S,b,['dribbler','blaze'])],[2.5,2,(S,b)=>donut(S,b,{n:b.phase+1})],[2,2,(S,b,p)=>fan(S,b,p,{k:'fire',n:9,arc:2,vol:b.phase,gap:.55,sp:10,dmg:.6,o:{burn:3}})]]},
 king:{hp:1.5,ph:[.75,.5,.25],enter:(S,b)=>b.phase===3?jars(S,b):call(S,b,b.phase===2?['center','benni','benni','dribbler']:['shielder','boomer','cursed','ref']),moves:[
   [3,1,function*(S,b,p){ yield* swipe(S,b,p); yield* swipe(S,b,any(S,b)||p); yield* slam(S,b,{r:6.5,wind:.8,ring:1,c:'gold'}); yield* tired(S,b,1.2); }],[3,1,(S,b)=>lobs(S,b,{n:6+b.phase,gap:.28,c:'gold'})],[2.5,1,(S,b,p)=>charge(S,b,p,{c:'gold',stun:2})],
   [2,2,(S,b)=>rain(S,b,{waves:4,n:4+b.phase})],[2,2,(S,b)=>beam(S,b,{arms:b.phase,sp:.6,t:4})],[2,2,(S,b)=>waves(S,b,{n:b.phase,gap:.75,c:'gold'})],[2.5,3,function*(S,b,p){ for(let i=0;i<3;i++) yield* leap(S,b,any(S,b)||p,{r:5,c:'gold',ring:i===2,wind:.25}); yield* tired(S,b,1.6); }],
   [2.5,3,(S,b)=>donut(S,b,{n:4,dur:1.25,c:'gold'})],[2,4,function*(S,b,p){ yield* star(S,b,{n:10,dur:.8,c:'gold'}); yield* star(S,b,{n:12,dur:.7,c:'gold'}); yield* burrow(S,b,{n:2}); }]]},
};

export function startBoss(S,kind,x,z,poi){
  const cfg=MOBS[kind], def=BOSS[kind]; if(!cfg||!def) return null; for(const m of S.m.values()) if(m.boss&&m.kind===kind) return null;
  const np=Math.max(1,[...S.sim.players.values()].filter(p=>p.ready&&H(p.x-x,p.z-z)<70).length), y=groundNear(S.w,x,z,poi?.y??S.w.surfaceY(x,z),12,20,5)??groundNear(S.w,x,z,poi?.y??S.w.surfaceY(x,z),12,20,2); if(y==null) return null;
  const b=S.spawn(kind,x,z,{y,boss:1,hp:cfg.hp*def.hp*(1+.65*(np-1)),phase:1,jobs:[],scale:1,force:1,angry:1e9}); if(!b) return null;
  b.home={x,y,z,r:poi?.r||18}; b.born=S.now; b.rest=1.2; b.last=-1; b.act=intro(S,b); b.wait=0; S.sim.emit('bossStart',{kind}); return b;
}
function* intro(S,b){ b.immune=true; b.st=ST.cheer; S.fx('rise',b.x,b.y,b.z,4); S.say(b,'roar'); S.tele({k:'pulse',x:b.x,y:b.y,z:b.z,r:b.home.r,dur:1.2,c:'gold'}); yield 2; b.immune=false; b.st=ST.idle; }
function* change(S,b){ b.immune=true; b.st=ST.cheer; b.fx=b.fz=0; S.zones.length=0; S.say(b,'roar'); S.tele({k:'pulse',x:b.x,y:b.y,z:b.z,r:12,dur:.8,c:'gold'}); yield .6; S.area(b.x,b.y,b.z,7,2,b,{kb:14,up:6}); yield .6; b.immune=false; b.fx=b.fz=null; yield* BOSS[b.kind].enter(S,b); }
// Laeuft nur, wenn gerade keine Folge aktiv ist; jobs (verzoegerte Einschlaege) laufen immer, siehe mobs.js.
export function tickBoss(S,b,dt){
  const def=BOSS[b.kind], l=foes(S,b);
  if(!l.length){ b.idle=(b.idle||0)+dt; if(b.idle>14){ S.sim.broadcast({t:'boss',id:b.id,kind:b.kind,nm:b.cfg.nm,hp:Math.ceil(b.hp),max:b.max,phase:b.phase,gone:1}); for(const a of [...S.m.values()]) if(a.owner===b.id) S.kill(a,{quiet:true}); S.kill(b,{quiet:true}); S.sim.emit('bossLost',{kind:b.kind}); } else S.wander(b,dt); return; } b.idle=0;
  if(b.immune&&(S.now>b.jarT||![...S.m.values()].some(m=>m.kind==='jar'&&m.owner===b.id))){ b.immune=false; b.act=tired(S,b,3); b.wait=0; S.say(b,'break'); return; }
  const next=def.ph[b.phase-1]; if(next&&b.hp/b.max<=next){ b.phase++; b.act=change(S,b); b.wait=0; return; }
  if(!b.enraged&&S.now-b.born>240){ b.enraged=true; b.rage=1e9; S.say(b,'enrage'); }
  let p=b.tgt; if(!p||!l.includes(p)||Math.random()<dt*.15) p=b.tgt=l.reduce((a,q)=>dist(q,b)<dist(a,b)?q:a); b.rest-=dt; const d=dist(b,p);
  if(b.rest>0){ if(H(b.x-b.home.x,b.z-b.home.z)>b.home.r) S.steer(b,b.home.x,b.home.y,b.home.z,b.sp*1.4); else if(d>b.hw+2) S.steer(b,p.x,p.y,p.z,b.sp); else if(b.rest<1&&!b.swiped){ b.swiped=true; b.act=swipe(S,b,p); b.wait=0; } else { b.st=ST.idle; face(b,p); } return; }
  b.swiped=false; const o=def.moves.map((m,i)=>[i,m]).filter(([i,m])=>m[1]<=b.phase&&i!==b.last); let t=o.reduce((a,[,m])=>a+m[0],0)*Math.random(),i=o[0][0]; for(const [k,m] of o) if((t-=m[0])<=0){ i=k; break; }
  b.last=i; b.rest=clamp(R(1.6,2.6)-.35*b.phase,.7,3)*(b.enraged?.5:1); b.act=def.moves[i][2](S,b,p); b.wait=0;
}
