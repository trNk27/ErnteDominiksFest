/* Eingabe: Tastatur, Maus, Finger, Gamepad -> G.input. Alle anderen lesen nur das hier.
   move{x,z} -1..1 · look{x,y} aufgelaufenes Umsehen in Bogenmass (Leser setzt auf 0) · jump sneak sprint (gehalten)
   primary secondary (gehalten) · pressed: Set einmaliger Druecke dieses Bildes ('primary','secondary','drop','dropAll','exit','view','dog') · locked: Maus gefangen */
import {h,gl,fill} from './dom.js';
const K={}, T={x:0,z:0,jump:false,primary:false,secondary:false,sneak:false,sprint:false}, P={}; let G, cv, wantLock=false, box, M={primary:false,secondary:false};
const can=()=>G.running&&!G.ui.isOpen()&&!chatting(); const chatting=()=>document.activeElement?.tagName==='INPUT';
export function lock(){ if(G.TOUCH||!G.running) return; wantLock=true; try{ const p=cv.requestPointerLock?.(); p?.catch?.(()=>{}); }catch(e){} }
export function release(){ for(const k in K) K[k]=0; M.primary=M.secondary=false; Object.assign(T,{primary:false,secondary:false,jump:false}); if(document.pointerLockElement) document.exitPointerLock(); }
export const flush=()=>G.input.pressed.clear();
// Ein kurzer Klick kann zwischen zwei Bildern beginnen und enden: er gilt trotzdem ein Bild lang als gehalten.
const press=k=>{ G.input.pressed.add(k); if(k==='primary'||k==='secondary') G.input[k]=true; };
const hot={KeyE:()=>G.ui.open('bag'),KeyR:()=>G.player.trip>0?press('dog'):G.ui.open('bag',{tab:'book'}),KeyM:()=>G.ui.open('map'),KeyJ:()=>G.ui.open('quests'),KeyO:()=>G.ui.open('orders'),
  KeyF:()=>press('exit'),KeyV:()=>press('view'),F5:()=>press('view'),KeyZ:()=>G.social.ping(),KeyG:()=>G.social.wheel(true),Enter:()=>G.social.chat(),KeyT:()=>G.social.chat(),KeyP:()=>G.ui.open('pause')};
export function init(g){ G=g; cv=G.renderer.domElement;
  G.input={move:{x:0,z:0},look:{x:0,y:0},jump:false,sneak:false,sprint:false,primary:false,secondary:false,pressed:new Set(),locked:false,press};
  addEventListener('keydown',e=>{ if(!G.running||chatting()) return; if(['Space','Tab','F5','ArrowUp','ArrowDown'].includes(e.code)&&!G.ui.isOpen()) e.preventDefault(); if(!can()) return;
    if(!e.repeat){ if(e.code==='Escape') return G.ui.open('pause'); if(e.code==='KeyQ') press(e.shiftKey?'dropAll':'drop'); const d=/^(?:Digit|Numpad)([1-9])$/.exec(e.code); if(d) G.inv.sel=d[1]-1; if(hot[e.code]&&!e.ctrlKey&&!e.metaKey){ e.preventDefault(); return hot[e.code](); } }
    K[e.code]=1; });
  addEventListener('keyup',e=>{ K[e.code]=0; if(e.code==='KeyG') G.social?.wheel(false); }); addEventListener('blur',()=>{ for(const k in K) K[k]=0; M.primary=M.secondary=false; });
  addEventListener('contextmenu',e=>{ if(e.target.tagName!=='INPUT') e.preventDefault(); });
  cv.addEventListener('mousedown',e=>{ if(G.TOUCH||!can()) return; e.preventDefault(); if(document.pointerLockElement!==cv) return lock();
    if(e.button===1) return G.social.ping(); const k=e.button?'secondary':'primary'; M[k]=true; press(k); });
  addEventListener('mouseup',e=>{ M[e.button?'secondary':'primary']=false; });
  addEventListener('wheel',e=>{ if(can()&&Math.abs(e.deltaY)>2) G.inv.sel+=e.deltaY>0?1:-1; },{passive:true});
  // Grosse Spruenge kommen in Chrome vor, wenn der Zeiger gerade erst gefangen wurde.
  addEventListener('mousemove',e=>{ if(document.pointerLockElement!==cv||Math.abs(e.movementX)>400||Math.abs(e.movementY)>400) return; look(e.movementX*.0023,e.movementY*.0023); });
  document.addEventListener('pointerlockchange',()=>{ const on=document.pointerLockElement===cv; G.input.locked=on; if(on){ wantLock=false; cv.focus?.(); } else { M.primary=M.secondary=false; if(G.running&&!G.ui.isOpen()&&!wantLock&&!G.social?.busy()) G.ui.open('pause'); } resume(); });
  G.listen('start',()=>{ if(!G.TOUCH) lock(); resume(); }); G.listen('ui',()=>setTimeout(resume,0)); G.listen('stop',()=>{ release(); resume(); });
  G.listen('booted',buildTouch);
}
const look=(x,y)=>{ const s=G.settings?.maus??1; G.input.look.x+=x*s; G.input.look.y+=y*s*(G.settings?.inverty?-1:1); };
let note; function resume(){ if(!note){ note=h('button#resume',{type:'button',onclick:lock},'Klicken zum Weiterspielen'); G.uiRoot.append(note); } note.classList.toggle('on',!G.TOUCH&&G.running&&!G.ui.isOpen()&&!G.input.locked&&!G.social?.busy()); }
// ---- Finger: links laufen, rechts umsehen, Knoepfe nur, wenn sie etwas tun
function buildTouch(){ if(!G.TOUCH) return; const stick=h('div.stick',h('i')), knob=stick.firstChild; box=h('div#touch',stick); G.uiRoot.append(box); let sid=null,sx=0,sy=0,lid=null,lx=0,ly=0;
  const R=52, el=G.renderer.domElement;
  el.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse'||!can()) return; e.preventDefault(); if(document.activeElement?.blur) document.activeElement.blur();
    if(e.clientX<innerWidth*.45&&sid===null&&e.clientY>innerHeight*.25){ sid=e.pointerId; sx=e.clientX; sy=e.clientY; stick.style.left=sx+'px'; stick.style.top=sy+'px'; stick.classList.add('on'); }
    else if(lid===null){ lid=e.pointerId; lx=e.clientX; ly=e.clientY; } });
  addEventListener('pointermove',e=>{ if(e.pointerId===sid){ let x=(e.clientX-sx)/R,y=(e.clientY-sy)/R; const m=Math.hypot(x,y); if(m>1){ x/=m; y/=m; } knob.style.transform=`translate(${x*R}px,${y*R}px)`; T.x=Math.abs(x)<.15?0:x; T.z=Math.abs(y)<.15?0:-y; T.sprint=m>1.25; }
    if(e.pointerId===lid){ look((e.clientX-lx)*.0052,(e.clientY-ly)*.0052); lx=e.clientX; ly=e.clientY; } });
  const up=e=>{ if(e.pointerId===sid){ sid=null; T.x=T.z=0; T.sprint=false; stick.classList.remove('on'); knob.style.transform=''; } if(e.pointerId===lid) lid=null; }; addEventListener('pointerup',up); addEventListener('pointercancel',up);
  const b=(id,ic,lbl,down,up,cls='')=>{ const e=h('button.tb#t-'+id,{type:'button','aria-label':lbl,class:cls},gl(ic,'#fff3d9'),h('span')); let on=null,px,py; e.addEventListener('pointerdown',v=>{ v.preventDefault(); on=v.pointerId; px=v.clientX; py=v.clientY; e.setPointerCapture?.(on); e.classList.add('on'); down(); }); 
    e.addEventListener('pointermove',v=>{ if(v.pointerId===on){ look((v.clientX-px)*.0052,(v.clientY-py)*.0052); px=v.clientX; py=v.clientY; } });   // mit dem Daumen auf dem Knopf weiter zielen
    const u=()=>{ if(on===null) return; on=null; e.classList.remove('on'); up?.(); }; e.addEventListener('pointerup',u); e.addEventListener('pointercancel',u); box.append(e); return e; };
  P.hit=b('hit','fist','Pflücken, abbauen, schlagen',()=>{ T.primary=true; press('primary'); },()=>T.primary=false); P.use=b('use','hand','Benutzen',()=>{ T.secondary=true; press('secondary'); },()=>T.secondary=false);
  P.jump=b('jump','jump','Springen',()=>T.jump=true,()=>T.jump=false); P.exit=b('exit','door','Aussteigen',()=>press('exit')); P.drop=b('drop','down','Wegwerfen',()=>press('drop'));
  b('bag','bag','Rucksack',()=>G.ui.open('bag'),null,'top'); b('map','map','Karte',()=>G.ui.open('map'),null,'top'); b('chat','face','Gesten und Chat',()=>G.social.wheel(true),null,'top'); b('menu','menu','Pause',()=>G.ui.open('pause'),null,'top');
}
let gpT={};
function pad(dt){ const g=navigator.getGamepads?.()[0]; if(!g||!g.connected) return null; const d=v=>Math.abs(v)<.18?0:v, B=i=>!!g.buttons[i]?.pressed, once=(i,f)=>{ if(B(i)&&!gpT[i]) f(); gpT[i]=B(i); };
  const open=G.ui.isOpen(); once(9,()=>open?G.ui.close():G.ui.open('pause')); once(3,()=>open?G.ui.close():G.ui.open('bag')); once(1,()=>open&&G.ui.close()); if(open){ once(0,()=>document.activeElement?.click?.()); const f=[...document.querySelectorAll('.win button:not([disabled])')], i=f.indexOf(document.activeElement); once(13,()=>f[(i+1)%f.length]?.focus()); once(12,()=>f[(i-1+f.length)%f.length]?.focus()); once(15,()=>f[(i+1)%f.length]?.focus()); once(14,()=>f[(i-1+f.length)%f.length]?.focus()); return null; }
  once(4,()=>G.inv.sel--); once(5,()=>G.inv.sel++); once(8,()=>G.ui.open('map')); once(7,()=>press('primary')); once(6,()=>press('secondary')); once(2,()=>press('exit')); once(12,()=>G.social.ping()); once(13,()=>press('drop'));
  look(d(g.axes[2]||0)*2.6*dt,d(g.axes[3]||0)*2*dt); return {x:d(g.axes[0]||0),z:-d(g.axes[1]||0),jump:B(0),sprint:B(10),sneak:B(11),primary:B(7),secondary:B(6)}; }
export function update(G,dt){ const i=G.input, g=pad(dt)||{}, on=can(); if(!on){ i.move.x=i.move.z=0; i.jump=i.sneak=i.sprint=i.primary=i.secondary=false; i.look.x=i.look.y=0; if(!G.ui.isOpen()) for(const k of ['primary','secondary']) i.pressed.delete(k); }
  else { const x=(K.KeyD||0)-(K.KeyA||0)+(K.ArrowRight||0)-(K.ArrowLeft||0)+T.x+(g.x||0), z=(K.KeyW||0)-(K.KeyS||0)+(K.ArrowUp||0)-(K.ArrowDown||0)+T.z+(g.z||0), m=Math.max(1,Math.hypot(x,z)); i.move.x=x/m; i.move.z=z/m;
    i.jump=!!K.Space||T.jump||!!g.jump; i.sprint=!!K.ShiftLeft||!!K.ShiftRight||T.sprint||!!g.sprint; i.sneak=!!K.KeyC||T.sneak||!!g.sneak; i.primary=M.primary||T.primary||!!g.primary; i.secondary=M.secondary||T.secondary||!!g.secondary; }
  if(box){ box.classList.toggle('on',on); const t=G.target, lab=t?.verb||/^(?:Antippen|Gedrückt halten)[^:]*: (.*)$/.exec(t?.hint||'')?.[1]||useWord(G); if(P.use._t!==lab){ P.use._t=lab; P.use.lastChild.textContent=lab; P.use.classList.toggle('show',!!lab); }
    P.exit.classList.toggle('show',!!G.player?.riding); P.drop.classList.toggle('show',!!G.inv.held()); } }
import {ITEMS} from '../../shared/data/items.js';
export const useWord=G=>{ const id=G.inv.heldId(), i=ITEMS[id]; if(!i) return ''; if(i.drink) return 'Trinken'; if(i.food) return G.player.food<G.player.maxfood||i.buff?'Essen':''; if(i.block) return 'Setzen'; if(i.seed) return 'Säen'; if(i.hoe) return 'Hacken'; if(i.throw) return 'Werfen'; if(i.ranged) return 'Schießen'; if(i.rod) return 'Angeln'; if(i.water) return 'Gießen'; if(i.vehicle) return 'Aufstellen'; if(i.armor) return 'Anziehen'; return ''; };
