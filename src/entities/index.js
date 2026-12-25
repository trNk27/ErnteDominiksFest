/* Figuren im Bild: Gegner, Tiere, Mitspieler, Gaeste, Drops, Geschosse, Ankuendigungen, Fahrzeuge.
   G.people.set(id,{x,y,z,yaw,look,anim:'idle'|'walk'|'wave'|'cheer'|'angry'|'talk'|'eat',label,bubble,held}) legt an oder bewegt (weich) ·
   G.people.remove(id). look: 'manni'|'jannes'|'kunde1'..'kunde10'|'spieler0'..'spieler9'; bubble {icon|icons[],frac,text,hot} schwebt ueber dem Kopf.
   G.ents {mobs,shots,drops,vehicles: Map · pick(auge,max,rand) · fire(k,x,y,z,vx,vy,vz,opt) · flash(m) · tele(o) · ghost(ziel) · bob(o) · wet:Set
           avatar(look) -> {root,update(dt,o),dispose} fuer Vorschaubilder · mobModel(kind) ebenso } */
import * as mobs from './mobs.js'; import * as people from './people.js'; import * as drops from './drops.js'; import * as shots from './shots.js';
import * as tele from './tele.js'; import * as vehicles from './vehicles.js'; import * as nums from './nums.js'; import {MOBS} from '../../shared/data/mobs.js';
const M=[nums,tele,mobs,people,drops,shots,vehicles];
export function init(G){ G.MOBS=MOBS; G.ents={}; for(const m of M) m.init(G); }
export function update(G,dt){ if(!G.world) return; for(const m of M) m.update(G,dt); }
