/* Schwebende Zahlen und Woerter (Schaden, Heilung, "Geblockt!"), Lebensbalken, Namensschilder. */
let G,T; const pool=[],live=[],cache=new Map();
const FONT='"Fest","Trebuchet MS",system-ui,sans-serif';
export function textTex(txt,{size=44,color='#fff',edge='#1a120a',bg=null,pad=10}={}){
  const c=document.createElement('canvas'),x=c.getContext('2d'); x.font=`900 ${size}px ${FONT}`; const w=Math.ceil(x.measureText(txt).width)+pad*2; c.width=w; c.height=size+pad*2; x.font=`900 ${size}px ${FONT}`; x.textBaseline='middle'; x.lineJoin='round';
  if(bg){ x.fillStyle=bg; x.beginPath(); x.roundRect(0,0,w,c.height,12); x.fill(); } x.lineWidth=size*.2; x.strokeStyle=edge; x.strokeText(txt,pad,c.height/2+2); x.fillStyle=color; x.fillText(txt,pad,c.height/2+2);
  const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.userData={a:w/c.height}; return t; }
export function init(g){ G=g; T=G.THREE; G.ents.num=num;
  const solid=(c,o)=>new T.SpriteMaterial({color:c,depthTest:false,transparent:true,opacity:o,fog:false}); M.bg=solid(0x14100c,.72); M.hp=solid(0x5fd04a,1); M.mid=solid(0xf0b52a,1); M.low=solid(0xe8443a,1); M.gold=solid(0xffd24a,1); M.lag=solid(0xffffff,.85); }
const M={};
export function num(x,y,z,txt,{color='#fff',size=1}={}){
  const key=txt+color; let t=cache.get(key); if(!t){ if(cache.size>160){ for(const [k,v] of cache){ if(!live.some(s=>s.material.map===v)){ v.dispose(); cache.delete(k); } if(cache.size<100) break; } } t=textTex(txt,{color}); cache.set(key,t); }
  const s=pool.pop()||new T.Sprite(new T.SpriteMaterial({depthTest:false,transparent:true,fog:false})); s.material.map=t; s.material.needsUpdate=true; s.renderOrder=20; s.position.set(x+(Math.random()-.5)*.5,y,z+(Math.random()-.5)*.5); s.userData={t:0,size,vy:2.6,vx:(Math.random()-.5)*1.4,a:t.userData.a}; G.scene.add(s); live.push(s); }
export function update(g,dt){ for(let i=live.length-1;i>=0;i--){ const s=live[i],u=s.userData; u.t+=dt; u.vy-=5*dt; s.position.y+=u.vy*dt; s.position.x+=u.vx*dt; const k=u.t<.12?.5+u.t/.12*.8:u.t<.2?1.3-(u.t-.12)*3.7:1, d=G.camera.position.distanceTo(s.position), z=u.size*k*Math.max(.32,d*.052); s.scale.set(z*u.a,z,1); s.material.opacity=Math.min(1,(1-u.t)*3); if(u.t>=1){ G.scene.remove(s); live.splice(i,1); pool.push(s); } } }
// Balken aus drei Schildchen, die sich zur Kamera drehen; der weisse zeigt, was gerade verloren ging
export class Bar{
  constructor(root,w=1.1,gold){ this.w=w; this.f=1; this.l=1; this.g=gold; this.s=['bg','lag','hp'].map((k,i)=>{ const s=new T.Sprite(M[k]); s.renderOrder=10+i; s.scale.set(k==='bg'?w+.08:w,k==='bg'?.17:.1,1); root.add(s); return s; }); this.show(false); }
  show(v){ this.on=v; for(const s of this.s) s.visible=v; }
  set(y,f,dt){ this.f=Math.max(.001,f); this.l=this.l<this.f?this.f:this.l+(this.f-this.l)*Math.min(1,dt*4); const [b,l,h]=this.s; b.position.y=l.position.y=h.position.y=y; h.material=this.g?M.gold:this.f>.55?M.hp:this.f>.25?M.mid:M.low; for(const [s,v] of [[l,this.l],[h,this.f]]){ s.scale.x=this.w*v; s.center.x=.5/v; } }
}
