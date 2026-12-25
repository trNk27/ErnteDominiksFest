/* Waffenwerte und Geschosse. Spieler (Vorhersage) und Simulation (Entscheidung) rechnen damit gleich. */
import {ITEMS} from '../data/items.js';
import {solidN} from './phys.js';
// cd Schlagpause · range Reichweite · arc Bogen (cos, wie weit seitlich mitgetroffen wird) · max Ziele je Schlag
const CLS={sword:{cd:.4,range:3.7,arc:.55,max:4,block:.6},axe:{cd:.62,range:3.5,arc:.75,max:2},pick:{cd:.55,range:3.4,arc:.85,max:1},shovel:{cd:.5,range:3.4,arc:.85,max:1},
  pan:{cd:.72,range:3.5,arc:.6,max:3,block:.6},hammer:{cd:1.05,range:3.6,arc:.4,max:6,smash:1},fist:{cd:.34,range:3.2,arc:.85,max:1}};
export function weapon(id){
  const it=ITEMS[id], c=!it||!it.dmg||it.throw||it.ranged?'fist':it.tool||(/^sword/.test(id)?'sword':id==='pan'?'pan':id==='hammer'?'hammer':'pick');
  return {id:c==='fist'?null:id,cls:c,dmg:c==='fist'?2:it.dmg,kb:c==='fist'?2.5:it.kb||2,stun:it?.stun||0,...CLS[c]};
}
/* Geschosse. g Schwerkraft · r Trefferradius · bounce Abpraller · blast Radius · slow/burn Sekunden */
export const SHOTS={
  // Spieler
  dominik:{g:14,r:.22,life:3}, arrow:{g:11,r:.2,life:4}, ball:{g:17,r:.3,life:5,bounce:4}, cracker:{g:17,r:.2,life:1.7,bounce:3,blast:3.6}, snowball:{g:13,r:.25,life:4},
  bait:{g:17,r:.2,life:4,bounce:1}, dog:{g:9,r:.45,life:5,blast:3.1},
  // Gegner
  hoop:{g:15,r:.32,life:4,bounce:2}, snow:{g:9,r:.28,life:4,slow:2.5}, fire:{g:0,r:.3,life:4,burn:3}, bolt:{g:0,r:.22,life:4}, icicle:{g:26,r:.4,life:3,slow:2},
  spit:{g:15,r:.35,life:4}, meteor:{g:16,r:.5,life:5,blast:2.6,burn:3}, sand:{g:0,r:.4,life:3}, turret:{g:9,r:.3,life:3},
};
// Rechnet ein Geschoss einen Schritt weiter. true: an Block zerschellt (oder abgelaufen).
export function stepShot(w,s,dt){
  const c=SHOTS[s.k]; s.life-=dt; if(s.life<=0) return true;
  s.vy-=c.g*dt; s.px=s.x; s.py=s.y; s.pz=s.z;
  const n=Math.max(1,Math.ceil(Math.hypot(s.vx,s.vy,s.vz)*dt/.35)), h=dt/n;
  for(let i=0;i<n;i++) for(const [a,v] of [['x','vx'],['y','vy'],['z','vz']]){
    const o=s[a]; s[a]+=s[v]*h;
    if(!solidN(w.get(s.x,s.y,s.z))) continue;
    s[a]=o; if(!(s.bounce>0)) return true;
    if(a!=='y'||Math.abs(s.vy)>2.5) s.bounce-=a==='y'?1:.5;
    s[v]*=-.62; if(a==='y'){ s.vx*=.82; s.vz*=.82; s.hop=(s.hop||0)+1; }
  }
  return false;
}
export const makeShot=(k,x,y,z,vx,vy,vz,o={})=>({k,x,y,z,px:x,py:y,pz:z,vx,vy,vz,life:SHOTS[k].life,bounce:SHOTS[k].bounce||0,...o});
// Anfangsgeschwindigkeit eines Wurfs, der nach t Sekunden bei (dx,dy,dz) ankommt.
export const lob=(k,dx,dy,dz,t)=>[dx/t,dy/t+SHOTS[k].g*t/2,dz/t];
// Trifft die zuletzt geflogene Strecke den Koerper b? (grosszuegig um r erweitert)
export function shotHits(s,b,r=SHOTS[s.k].r){
  const n=Math.max(1,Math.ceil(Math.hypot(s.x-s.px,s.y-s.py,s.z-s.pz)/.3));
  for(let i=1;i<=n;i++){ const f=i/n,x=s.px+(s.x-s.px)*f,y=s.py+(s.y-s.py)*f,z=s.pz+(s.z-s.pz)*f;
    if(Math.abs(x-b.x)<b.hw+r&&Math.abs(z-b.z)<b.hw+r&&y>b.y-r&&y<b.y+b.h+r) return true; }
  return false;
}
