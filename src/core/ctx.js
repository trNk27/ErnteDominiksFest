/* G: der gemeinsame Kontext. Jedes Modul bekommt ihn in init(G) und haengt seinen Teil daran.
   Ereignisse: docs/ARCHITEKTUR.md. */
const L=new Map();
export const G={
  THREE:null, scene:null, camera:null, renderer:null, world:null, net:null,
  TOUCH:matchMedia('(pointer:coarse)').matches, running:false,
  time:0, pid:0, players:new Map(),               // andere Spieler: pid -> letzter Stand
  listen(ev,f){ (L.get(ev)||L.set(ev,new Set()).get(ev)).add(f); return ()=>L.get(ev).delete(f); },
  emit(ev,d={}){ for(const f of L.get(ev)||[]) try{ f(d); }catch(e){ console.error(ev,e); } },
};
