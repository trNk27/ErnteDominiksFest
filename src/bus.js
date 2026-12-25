/* Winziger Ereignis-Bus im Browser. Wer etwas tut, ruft emit(); Aufgaben,
   Ruf und Anzeige hoeren zu, ohne dass die Teile einander kennen muessen.
   Ereignisse: siehe docs/ARCHITEKTUR.md. */
const L=new Map();
export function listen(ev,fn){ (L.get(ev)||L.set(ev,new Set()).get(ev)).add(fn); return ()=>L.get(ev).delete(fn); }
export function emit(ev,data={}){ for(const fn of L.get(ev)||[]){ try{ fn(data); }catch(e){ console.error(e); } } }
