/* Eigener Faden fuers Vernetzen: haelt eine eigene Welt (gleicher Samen, gleiche Aenderungen). */
import {World} from '../../shared/world.js';
import {meshChunk} from './mesher.js';
import {farMesh,tintMap} from './farmesh.js';
let w=null;
onmessage=({data:m})=>{
  if(m.t==='world'){ w=new World(m.seed); w.importEdits(m.edits); }
  else if(m.t==='set') w.set(m.x,m.y,m.z,m.n);
  else if(m.t==='mesh'){ const r=meshChunk(w,m.cx,m.cz,m.fancy); postMessage({t:'mesh',gen:m.gen,cx:m.cx,cz:m.cz,v:m.v,...r},[r.solid.buffer,r.cut.buffer,r.water.buffer]); if(w.chunks.size>900) w.chunks.clear(); }
  else if(m.t==='far'){ const tint=tintMap(w); postMessage({t:'tint',gen:m.gen,tint},[tint.buffer]); const r=farMesh(w,m.step); postMessage({t:'far',gen:m.gen,...r},[r.pos.buffer,r.col.buffer]); }
};
