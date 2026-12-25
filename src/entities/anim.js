/* Bewegung der Figuren: aus Zustand, Tempo und Zeit werden Knochenwinkel. Reine Formeln, damit
   beliebig viele Figuren ohne gespeicherte Animationen auskommen. */
import {ST} from '../../shared/data/mobs.js';
const S=Math.sin,C=Math.cos,A=Math.abs, cl=(v,a,b)=>v<a?a:v>b?b:v;
const set=(b,x=0,y=0,z=0)=>{ if(b){ b.rotation.x=x; b.rotation.y=y; b.rotation.z=z; } };
const off=(b,x=0,y=0,z=0)=>{ if(b){ const o=b.userData.o; b.position.set(o.x+x,o.y+y,o.z+z); } };
/* v: {b Knochen, kind, st, stT (s im Zustand), g Gangphase, mv 0..1, t Zeit, pitch, seed, h, spawnT, root, body(Gruppe)} */
function walker(v,{arms=1,bouncy=0,stoop=0}={}){
  const {b,g,mv,t,seed}=v, sw=S(g)*mv, br=S(t*1.8+seed)*.03; set(b.legR,sw*.95); set(b.legL,-sw*.95); off(b.root||b.body); set(b.body,stoop+mv*.08+br,S(g)*.06*mv,0); off(b.body,0,A(C(g))*.06*mv*(1+bouncy)); set(b.head,-(stoop+br)*.8+(v.pitch||0),(v.look||0),S(t*.9+seed)*.04+S(g)*.05*mv);
  set(b.armR,-sw*.8*arms+br,0,.06+br); set(b.armL,sw*.8*arms-br,0,-.06-br); }
const ease=k=>k<0?0:k>1?1:k*k*(3-2*k);
export function poseMob(v){
  const {b,st,t,kind,seed}=v, k=v.stT, w=v.cfg.wind||.5, P=v.pose; P.y=0; P.rx=0; P.rz=0; P.sx=P.sy=P.sz=1;
  switch(v.cfg.ai==='boss'?'boss':kind){
    case 'spider': { set(b.body,0,0,0); off(b.body,0,S(t*2+seed)*.02+(st===ST.wind?-.22*ease(k/w):0)); set(b.abd,-.1+S(t*3)*.05+(st===ST.wind?.35:0)); set(b.head,(v.pitch||0)+(st===ST.strike?.4:0),S(t*1.3+seed)*.12); for(let i=0;i<4;i++) for(const s of ['L','R']){ const m=s==='R'?1:-1, ph=v.g*1.5+i*1.7+(s==='R'?0:3.1), l=Math.max(0,S(ph))*.35*v.mv, air=st===ST.air?1:0; set(b['l'+i+s],0,C(ph)*.35*v.mv*m-(i-1.5)*.35*m,m*(l+air*.5-(st===ST.wind?.35:0))); set(b['l'+i+s+'k'],0,0,-m*(l*.6-air*.4)); } if(st===ST.air) P.rx=.25; break; }
    case 'boomer': { walker(v,{arms:.7,bouncy:1}); const f=st===ST.fuse?ease(k/w):0; if(f){ const s=1+f*.35+S(k*(14+f*30))*.05*f; P.sx=P.sy=P.sz=s; set(b.armR,-2.4,0,.5); set(b.armL,-2.4,0,-.5); P.rz=S(k*40)*.05*f; } set(b.fuse,S(t*7)*.1,0,C(t*6)*.1); break; }
    case 'cursed': { off(b.body,0,S(t*2.2+seed)*.12); const d=st===ST.strike?1:0,u=st===ST.wind?ease(k/w):0; P.rx=d*1.05-u*.35+v.mv*.22; set(b.body); set(b.head,(v.pitch||0)*.6-d*.6+u*.3,S(t*7)*.06*u,S(t*1.4+seed)*.1); set(b.tail,.25+v.mv*.35+S(t*3+seed)*.15,0,S(t*2.3)*.12); set(b.tail2,.3+v.mv*.3+S(t*3-1+seed)*.25); const a=-.5-u*2.1-d*1.9; set(b.armR,a+S(t*2.6)*.12,0,.15+u*.5); set(b.armL,a+C(t*2.4)*.12,0,-.15-u*.5); break; }
    case 'slime': case 'mini': { const h=v.vyS||0, sq=st===ST.air?1+cl(h*.035,-.25,.3):st===ST.wind?1-.35*ease(k/w):1+S(t*3+seed)*.045-(v.land||0)*.35; P.sy=sq; P.sx=P.sz=1/Math.sqrt(sq); set(b.core,(v.pitch||0)*.4+S(t*1.7+seed)*.06,S(t*1.1+seed)*.08,S(t*1.9)*.05); off(b.core,0,(sq-1)*-.1); break; }
    case 'mole': { walker(v,{arms:.8}); const u=st===ST.burrow; b.mound.scale.setScalar(u?1:.001); off(b.mound,0,u?S(v.g*2)*.05:0); b.mound.rotation.y=t*2*(u?1:0); for(const n of ['body','legL','legR']) b[n].visible=!u; b.body.scale.setScalar(u?.001:1); b.legL.scale.setScalar(u?.001:1); b.legR.scale.setScalar(u?.001:1); if(st===ST.air){ set(b.armR,-2.8,0,.4); set(b.armL,-2.8,0,-.4); P.rx=-.3; } break; }
    case 'guard': { set(b.legR); set(b.legL); set(b.body,0,0,0); set(b.head,v.pitch||0,0,0); set(b.armL,0,0,-.05); const u=st===ST.wind?ease(k/w):0; set(b.armR,-u*1.4-(st===ST.strike?1.55:0),0,.05); P.rz=u*S(t*50)*.012; break; }
    case 'jar': P.rz=S(t*8+seed)*.03*(v.hurtT>0?4:1); break;
    case 'chicken': { set(b.body); set(b.head,(v.peck>0?.9*S(v.peck*9):0),0,0); off(b.head,0,0,S(v.g*2)*.05*v.mv); const sw=S(v.g*2)*v.mv; set(b.legR,sw); set(b.legL,-sw); const f=v.flap?A(S(t*26))*1.3:S(t*2+seed)*.04; set(b.wingR,0,0,f); set(b.wingL,0,0,-f); break; }
    case 'sheep': case 'pig': { set(b.body); set(b.head,v.peck>0?.55:S(t*.8+seed)*.05,S(t*.5+seed)*.15); if(b.tail) set(b.tail,0,0,S(t*6)*.3); if(b.wool) b.wool.scale.setScalar(v.sheared?.62:1); const sw=S(v.g*1.6)*v.mv*.8; set(b.q0,sw); set(b.q1,-sw); set(b.q2,-sw); set(b.q3,sw); off(b.body,0,A(S(v.g*1.6))*.03*v.mv); break; }
    case 'boss': boss(v,P); break;
    default: gang(v,P);
  }
  if(st===ST.stun&&v.cfg.ai!=='boss'){ P.rz=S(t*9)*.09; P.rx=.12; set(b.head,.25,0,S(t*6)*.4); set(b.armR,.2,0,.2); set(b.armL,.2,0,-.2); }
  // Aus dem Boden steigen
  if(v.age<.7&&!v.cfg.peaceful&&kind!=='cursed'){ const q=1-ease(v.age/.7); P.y-=q*v.h; P.rz+=S(v.age*30)*.06*q; } else if(v.age<.4){ const q=.2+.8*ease(v.age/.4); P.sx*=q; P.sy*=q; P.sz*=q; }
  if(v.hurtT>0){ const q=v.hurtT/.22; P.rx-=q*.22; P.sy*=1-q*.1; P.sx*=1+q*.07; P.sz*=1+q*.07; }
}
// Zweibeiner und ihre Angriffe
function gang(v,P){
  const {b,st,t,kind,seed}=v,k=v.stT,w=v.cfg.wind||.5; walker(v,{stoop:kind==='thief'?.22:kind==='center'?.14:kind==='mummy'?.12:kind==='shielder'?.12:0,bouncy:kind==='dribbler'||kind==='golden'?1:0,arms:kind==='center'?.6:1});
  if(b.ball&&kind==='benni') set(b.ball,0,t*.7*(v.angry?3:.4)+seed,S(v.g)*.12*v.mv);
  // Bennis greifen beim Laufen nach vorn: so liest man, wen sie meinen
  if((kind==='benni'||kind==='mummy')&&v.night!==false&&v.mv>.1){ set(b.armR,-1.35+S(v.g*2)*.12,0,.08); set(b.armL,-1.35-S(v.g*2)*.12,0,-.08); }
  if(kind==='mummy'){ set(b.strip,.3+S(t*3)*.2+v.mv*.6); set(b.strip2,S(t*2.4)*.3+.8); }
  if(kind==='blaze'){ off(b.body,0,.12+S(t*3+seed)*.06); b.orbit.rotation.y=t*(st===ST.wind3?9:2.2); b.orbit.position.y=b.orbit.userData.o.y+S(t*2)*.12; b.flame.scale.set(1,1+S(t*13)*.18+S(t*7.7)*.12,1); set(b.flame,.12*v.mv+S(t*9)*.06,t*.8); }
  if(kind==='dribbler'&&b.ball){ const h=st===ST.wind2?1:0,ph=A(S(t*7+seed)); b.ball.visible=true; if(st===ST.strike&&k<.3) b.ball.scale.setScalar(.001); else b.ball.scale.setScalar(1); off(b.ball,h?-.4:0,h?1.05:ph*.55-.25,h?.2:0); b.ball.rotation.x=t*6; if(!h) set(b.armR,-.65-ph*.35,0,.1); }
  if(kind==='thief'){ b.sack.scale.setScalar(v.carry?1.25:.55); if(v.carry){ set(b.armR,-2.2,0,-.5); } else if(v.mv<.3) set(b.head,-.16,S(t*2.2)*.7); }
  if(kind==='golden') P.rz=S(v.g)*.1*v.mv;
  if(kind==='shielder'){ set(b.armL,-.9,.0,-.1); set(b.shield,.9,0,.1); if(st===ST.wind){ const e=ease(k/w); set(b.armL,-.9+.7*e,0,-.1); set(b.shield,.9-.7*e); P.rx=-.15*e; } if(st===ST.strike){ set(b.armL,-1.5,0,-.1); set(b.shield,1.5); P.rx=.25; } if(st===ST.stun){ set(b.armL,.3,0,-.7); set(b.shield,-.3,0,.7); } }
  if(st===ST.wind&&kind!=='shielder'){ const e=ease(k/w), q=S(t*45)*.03*e; if(kind==='center'){ set(b.armR,-2.95*e,0,-.25*e+q); set(b.armL,-2.95*e,0,.25*e+q); P.rx=-.16*e; P.y=.05*e; } else if(kind==='dribbler'||kind==='golden'){ P.rx=.45*e; P.y=-.14*e; set(b.armR,.9*e); set(b.armL,.9*e); } else if(kind==='ref'){ set(b.armR,-2.4*e,0,-.2); set(b.armL,-1.6*e,0,.5*e); set(b.head,-.3*e); } else{ set(b.armR,-2.6*e,0,.2*e+q); set(b.armL,-2.6*e,0,-.2*e+q); P.rx=-.2*e; set(b.head,-.25*e,0,q*2); } }
  if(st===ST.wind2){ const e=ease(k/(kind==='center'?.55:w)); if(kind==='center'&&!v.throwing){ set(b.armR,.9*e,0,1.2*e); P.rx=-.1*e; set(b.body,0,-.5*e,0); } else{ set(b.armR,-3+.2*S(t*30)*e,0,-.1); set(b.armL,-1.3*e,0,-.2); P.rx=-.18*e; } }
  if(st===ST.wind3){ set(b.armR,-1.2,0,.9); set(b.armL,-1.2,0,-.9); P.rx=-.12; set(b.head,-.2,0,S(t*30)*.05); }
  if(st===ST.strike&&kind!=='shielder'){ const e=ease(k/.12); if(kind==='dribbler'){ P.rx=.5; } else if(kind==='center'){ set(b.armR,-2.9+2.6*e,0,0); set(b.armL,-2.9+2.6*e,0,0); P.rx=.35*e; P.y=-.1*e; } else{ set(b.armR,-2.6+1.7*e,0,-.2); set(b.armL,-2.6+1.7*e,0,.2); P.rx=.28*e; } }
  if(st===ST.tired){ P.rx=.3+S(t*7)*.04; set(b.armR,.1,0,.15); set(b.armL,.1,0,-.15); set(b.head,.45,0,S(t*5)*.1); }
  if(st===ST.cheer){ P.y=A(S(t*9))*.12; set(b.armR,-2.8+S(t*18)*.3,0,.3); set(b.armL,kind==='ref'?-1.9:-2.8-S(t*18)*.3,0,-.3); }
  if(st===ST.down){ const q=ease(k/.35), r=k>3.4?S(t*40)*.06:0; P.rx=-1.5*q; P.y=.18*q; P.rz=r; set(b.armR,-.3,0,1.2*q); set(b.armL,-.3,0,-1.2*q); set(b.head,0,1*q,0); }
}
function boss(v,P){
  const {b,st,t,kind,g,mv}=v,k=v.stT, e=ease(k/.6), sway=S(t*1.4)*.035;
  if(kind==='boss_swamp'){ const h=v.vyS||0,sq=st===ST.air?1+cl(h*.02,-.2,.3):st===ST.wind?1-.32*e:st===ST.strike?1-.3*(1-ease(k/.35)):st===ST.tired?.8+S(t*5)*.03:1+S(t*2.4)*.045+S(g)*.05*mv; P.sy=sq*(v.scale||1); P.sx=P.sz=(v.scale||1)/Math.sqrt(sq); set(b.core,S(t*1.2)*.05,S(t*.8)*.07,S(t*1.6)*.03); set(b.head,0,0,S(t*1.9)*.05); const a=st===ST.wind2||st===ST.cheer?1:0; set(b.armR,-a*2.2+S(t*2)*.1,0,.1+a*.3+(st===ST.wind?.6*e:0)); set(b.armL,-a*2.2-S(t*2)*.1,0,-.1-a*.3-(st===ST.wind?.6*e:0)); return; }
  if(kind==='boss_ice'){ set(b.body,0,0,S(g)*.05*mv); off(b.body,0,A(S(g))*.12*mv); set(b.mid,sway+(st===ST.stun?S(t*4)*.12:0),0,-S(g)*.07*mv); set(b.head,(v.pitch||0)*.5,S(t*.7)*.15,S(t*1.1)*.05); set(b.armR,0,.1,-.5+S(t*1.6)*.06); set(b.armL,0,-.1,.5-S(t*1.6)*.06); set(b.handR,0,0,.5);
    if(st===ST.wind){ P.rx=-.22*e; set(b.armR,-.4*e,0,.9*e-.5); set(b.armL,-.4*e,0,-.9*e+.5); } if(st===ST.strike){ P.rx=.3; set(b.armR,.5,.5,-.4); set(b.armL,.5,-.5,.4); } if(st===ST.wind2){ set(b.armR,0,-.2,1.1*e-.5); set(b.handR,0,0,-.5*e); set(b.armL,0,.2,.5-.2*e); } if(st===ST.cheer){ set(b.armR,0,0,1.05+S(t*12)*.12); set(b.handR,0,0,-.9); set(b.armL,0,0,-1.05-S(t*12)*.12); P.y=A(S(t*6))*.15; } if(st===ST.stun||st===ST.tired){ set(b.head,.35,0,S(t*5)*.3); set(b.armR,0,0,-1); set(b.armL,0,0,1); P.rz=S(t*3)*.06; } return; }
  walker(v,{arms:.6,stoop:.06}); if(b.cape) set(b.cape,.1+mv*.35+S(t*2.1)*.06+(st===ST.strike?.5:0)); if(b.crown){ off(b.crown,0,S(t*2)*.03+(st===ST.stun?.2:0)); set(b.crown,0,t*.4,st===ST.tired?.25:0); } if(b.flame) { b.flame.scale.set(1,1+S(t*12)*.14+S(t*7.3)*.1+(v.rage?.5:0),1); } if(b.flail) set(b.flail,S(t*3)*.4+mv*.4,0,S(t*2.2)*.2); set(b.armR,-.25+S(g)*.25*mv,0,.12); 
  if(st===ST.wind){ set(b.armR,-2.7*e,0,.1); set(b.armL,-2*e,0,-.35*e); P.rx=-.16*e; set(b.head,-.15*e,0,S(t*40)*.02); } if(st===ST.strike){ const q=ease(k/.13); set(b.armR,-2.7+2.2*q,0,-.15); set(b.armL,-2+1.4*q,0,0); P.rx=.26*q; P.y=-.08*q; }
  if(st===ST.wind2){ set(b.armR,-1.5*e+S(t*4)*.08,0,.25); set(b.armL,-2.6*e,0,-.4); P.rx=-.08*e; } if(st===ST.cheer){ set(b.armR,-2.9+S(t*10)*.12,0,.35); set(b.armL,-2.9-S(t*10)*.12,0,-.35); set(b.head,-.35,0,S(t*22)*.05); P.y=A(S(t*5))*.1; }
  if(st===ST.tired||st===ST.stun){ P.rx=.32+S(t*3.4)*.04; set(b.head,.4,0,S(t*4)*.18); set(b.armR,-.2,0,.1); set(b.armL,.05,0,-.1); } if(st===ST.air){ P.rx=cl(-(v.vyS||0)*.03,-.4,.5); set(b.armR,-2.8,0,.3); set(b.armL,-2.8,0,-.3); set(b.legR,.9); set(b.legL,-.3); } if(st===ST.burrow) P.y=-v.h*1.2; }
/* Menschen: v {b,g,mv,t,anim,pitch,look,swing 0..1, state, seat} */
export function posePerson(v){
  const {b,t,g,mv,seed}=v, P=v.pose; P.y=0; P.rx=P.rz=0; P.sx=P.sy=P.sz=1; walker(v,{arms:.75}); if(!b.legR) return; set(b.head,(v.pitch||0)*.85,v.look||0,S(t*.8+seed)*.03);
  if(b.balloon) set(b.balloon,S(t*1.3)*.1-mv*.2,0,S(t*1.7)*.12);
  const s=v.anim; if(s==='wave'){ set(b.armR,0,0,2.35+S(t*7)*.28); set(b.armL,0,0,-.55); set(b.head,(v.pitch||0)*.85,v.look||0,S(t*3.5)*.08); } else if(s==='cheer'){ P.y=A(S(t*8+seed))*.22; set(b.armR,-2.8,0,.3+S(t*16)*.2); set(b.armL,-2.8,0,-.3-S(t*16)*.2); set(b.head,-.25); } else if(s==='angry'){ set(b.armR,-.6,0,.9); set(b.armL,-.6,0,-.9); set(b.body,.05,0,0); set(b.legR,A(S(t*9))*-.3); set(b.head,.15,S(t*14)*.18,0); } else if(s==='eat'){ set(b.armR,-1.9+S(t*18)*.12,-.4,0); set(b.head,.1+S(t*18)*.04); } else if(s==='talk'){ set(b.armR,-.6+S(t*3)*.25,0,.2); set(b.head,S(t*5)*.05); }
  const w=v.state; if(v.held&&!s) set(b.armR,-.45-S(g)*.3*mv,0,.05);
  if(w==='sneak'){ set(b.body,.42); off(b.body,0,-.12,.0); set(b.head,(v.pitch||0)*.85-.35); P.y=-.06; } if(w==='block'){ set(b.armR,-1.35,-.75,0); set(b.armL,-1.1,.6,0); } if(w==='eat'){ set(b.armR,-1.9+S(t*18)*.12,-.4,0); }
  if(w==='swim'){ P.rx=1.1; P.y=.5; set(b.head,-.9); set(b.armR,-2.4+S(t*5)*.8,0,.4); set(b.armL,-2.4-S(t*5)*.8,0,-.4); set(b.legR,S(t*9)*.5); set(b.legL,-S(t*9)*.5); }
  if(w==='trip'||w==='glide'){ P.rx=.9; P.y=.45; set(b.head,-.7,0,0); set(b.armR,-.4,0,1.3+S(t*3)*.15); set(b.armL,-.4,0,-1.3-S(t*3)*.15); set(b.legR,.15+S(t*2)*.1); set(b.legL,.15-S(t*2)*.1); }
  if(w==='down'){ P.rx=-1.5; P.y=.22; set(b.armR,-.4,0,1.1+S(t*2)*.1); set(b.armL,-.4,0,-1.1); set(b.legR,.15,0,.15); set(b.legL,-.1,0,-.15); } if(w==='sleep'){ P.rx=-1.57; P.y=.12; set(b.armR,-.2); set(b.armL,-.2); set(b.legR); set(b.legL); } if(w==='dead') P.sx=P.sy=P.sz=.001;
  if(w==='ride'){ if(v.sit){ set(b.legR,-1.45,0,.15); set(b.legL,-1.45,0,-.15); P.y=-.42; set(b.armR,-1.1,-.25,0); set(b.armL,-1.1,.25,0); } else if(v.veh==='glider'){ P.y=-.1; set(b.armR,-3,0,.25); set(b.armL,-3,0,-.25); set(b.legR,.25+S(t*2)*.1); set(b.legL,.1-S(t*2)*.1); } else{ set(b.legR,.35,0,.12); set(b.legL,-.35,0,-.12); set(b.body,.15,0,0); P.y=-.05; set(b.armR,-.4,0,.7); set(b.armL,-.3,0,-.7); } }
  if(v.swing>0){ const q=1-v.swing, a=q<.3?q/.3:1-(q-.3)/.7; set(b.armR,-.6-a*1.7,-.5*a,-.2*a); set(b.body,b.body.rotation.x,.25*a,0); }
}
