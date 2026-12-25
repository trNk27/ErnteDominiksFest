/* Einstieg: baut G zusammen, verbindet, treibt die Schleife. Reihenfolge zaehlt. */
import * as THREE from '../vendor/three.module.min.js';
import {G} from './core/ctx.js';
import * as net from './net.js';
import {World} from '../shared/world.js';
import {DAYLEN,NIGHT} from '../shared/sim/sim.js';
import * as inventory from './core/inventory.js';
import * as gfx from './gfx/index.js';
import * as audio from './audio.js';
import * as player from './player/index.js';
import * as entities from './entities/index.js';
import * as input from './ui/input.js';
import * as ui from './ui/index.js';
Object.assign(G,{THREE,net});
const MODS=[inventory,audio,gfx,entities,player,input,ui];
Object.defineProperties(G,{day:{get:()=>1+Math.floor(G.time/DAYLEN)},dayT:{get:()=>(G.time%DAYLEN)/DAYLEN},
  night:{get:()=>G.dayT>=NIGHT[0]&&G.dayT<NIGHT[1]},blood:{get:()=>G.day>3&&G.day%6===0}});
let ready; const booted=new Promise(r=>ready=r);
net.on('welcome',m=>{
  const again=!!G.world&&G.running;
  open.clear(); G.pid=m.pid; G.time=m.time; G.world=new World(m.seed); G.world.importEdits(m.edits);
  G.players.clear(); for(const p of m.players) if(p.pid!==m.pid) G.players.set(p.pid,p);
  G.emit('world',{again,sys:m.sys});                       // alle bauen neu auf G.world auf
  for(const n in m.sys) G.emit('sys:'+n,m.sys[n]);         // je System der Anfangsstand
});
net.on('time',m=>{ if(Math.abs(m.time-G.time)>.5) G.time=m.time; });
// Eigene Aenderungen, die der Server noch nicht bestaetigt hat: solange zaehlt fuer diese
// Zelle nichts Fremdes, die Bestaetigung bringt am Ende den gueltigen Stand.
const open=new Map(), cell=(x,y,z)=>x+','+y+','+z;
net.on('block',m=>{ const k=cell(m.x,m.y,m.z), o=open.get(k);
  if(o){ if(m.p===G.pid) o.n--; if(o.n>0&&performance.now()-o.t<5000) return; open.delete(k); }
  G.world.set(m.x,m.y,m.z,m.n); });
net.on('join',m=>{ G.players.set(m.p.pid,m.p); G.emit('join',m.p); });
net.on('leave',m=>{ const p=G.players.get(m.pid); G.players.delete(m.pid); if(p) G.emit('leave',p); });
net.on('pos',m=>{ const p=G.players.get(m.pid); if(p) Object.assign(p,m); });
// Block aendern, wie es der Spieler tut: sofort hier, dann melden.
G.setBlock=(x,y,z,n)=>{ if(!G.world.set(x,y,z,n)) return; const k=cell(x,y,z), o=open.get(k)||{n:0}; o.n++; o.t=performance.now(); open.set(k,o); net.send({t:'block',x,y,z,n}); };
G.start=async o=>{ await net.connect(o); G.running=true; G.emit('start',o); };
G.stop=()=>{ G.emit('stop'); G.running=false; net.close(); };
let last=performance.now(), errs=0;
function step(dt){
  if(G.running&&!G.paused){ G.time+=dt; net.tickSolo(dt); }
  for(const m of MODS) m.update?.(G,dt);
}
function frame(now){ requestAnimationFrame(frame); const dt=Math.min((now-last)/1000,.1); last=now; try{ step(dt); gfx.render(G); }catch(e){ if(++errs<6) console.error(e); } }
for(const m of MODS) await m.init(G);
addEventListener('pagehide',()=>{ G.emit('save'); net.saveSolo(); });
// Fuer Tests und Konsole: game.step(sek) rechnet ohne Bild voraus.
window.game=Object.assign(G,{step:(s,d=.05)=>{ for(let t=0;t<s;t+=d) step(d); },sim:()=>net.localSim()});
document.getElementById('boot')?.remove(); G.emit('booted'); requestAnimationFrame(frame);
