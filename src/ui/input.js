/* GERUEST Eingabe: Tastatur, Maus, Finger -> G.input. Alle anderen lesen nur das hier.
   move{x,z} -1..1 · look{x,y} aufgelaufenes Umsehen in Bogenmass (Leser setzt auf 0) · jump sneak sprint (gehalten)
   primary secondary (gehalten) · pressed: Set einmaliger Druecke dieses Bildes ('primary','secondary','drop','dropAll','exit','view','dog') */
const K={}; let G;
export function init(g){ G=g; G.input={move:{x:0,z:0},look:{x:0,y:0},jump:false,sneak:false,sprint:false,primary:false,secondary:false,pressed:new Set(),locked:false};
  addEventListener('keydown',e=>{K[e.code]=1;}); addEventListener('keyup',e=>{K[e.code]=0;});
  const c=G.renderer.domElement; c.addEventListener('mousedown',e=>{ if(document.pointerLockElement!==c) return c.requestPointerLock?.(); G.input[e.button?'secondary':'primary']=true; G.input.pressed.add(e.button?'secondary':'primary'); });
  addEventListener('mouseup',e=>{ G.input[e.button?'secondary':'primary']=false; }); addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('mousemove',e=>{ if(document.pointerLockElement===c){ G.input.look.x+=e.movementX*.0023; G.input.look.y+=e.movementY*.0023; } }); }
export function update(){ const i=G.input; i.move.x=(K.KeyD||0)-(K.KeyA||0); i.move.z=(K.KeyW||0)-(K.KeyS||0); i.jump=!!K.Space; i.sprint=!!K.ShiftLeft; i.sneak=!!K.ControlLeft; }
