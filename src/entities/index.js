/* GERUEST Figuren: Mitspieler, Gegner, Tiere, Kunden, Haendler, Drops, Geschosse, Fahrzeuge.
   G.people.set(id,{x,y,z,yaw,look,anim:'idle'|'walk'|'wave'|'cheer'|'angry',label,bubble}) legt an oder bewegt (weich) ·
   G.people.remove(id). look: 'manni'|'jannes'|'kunde1'..'kunde8'|'spieler0'..; bubble {icon,frac,text} schwebt ueber dem Kopf. */
export function init(G){ const m=new Map(); G.people={set(id,o){ m.set(id,Object.assign(m.get(id)||{},o)); },remove(id){ m.delete(id); },map:m}; }
export function update(){}
