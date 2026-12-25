/* Verbindung zur Simulation. Zwei Wege, eine Form: WebSocket zum Server oder dieselbe
   Simulation hier im Browser (allein spielen). Der Rest merkt den Unterschied nicht.
     connect({mode:'online'|'solo',name,skin,pw}) -> Promise (rejects {reason:'bad-password'|'full'|'offline'})
     send(msg) · on(typ,fn) · online() · close() · Ereignisse '_lost' '_back' */
import {Sim} from '../shared/sim/sim.js';
const DEV=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?new URLSearchParams(location.search).get('server'):null;  // nur lokal umlenkbar
export const SERVER=DEV||'wss://erntedominik.manigames.xyz';
const L=new Map(); let ws=null, sim=null, solo=null, opts=null, closing=false;
export const on=(t,f)=>{ (L.get(t)||L.set(t,new Set()).get(t)).add(f); };
const dispatch=m=>{ if(m.t==='blocks'){ for(let i=0,l=m.l;i<l.length;i+=4) dispatch({t:'block',x:l[i],y:l[i+1],z:l[i+2],n:l[i+3]}); return; } for(const f of L.get(m.t)||[]) try{ f(m); }catch(e){ console.error(m.t,e); } };
export const online=()=>!!ws, localSim=()=>sim;
export function send(m){ if(ws){ if(ws.readyState===1) ws.send(JSON.stringify(m)); } else if(sim) sim.message(1,JSON.parse(JSON.stringify(m))); }
export function saveSolo(){ if(sim) try{ localStorage.setItem('df_world',JSON.stringify(sim.save())); }catch(e){ console.warn('Speichern fehlgeschlagen',e); } }
export function tickSolo(dt){ sim?.tick(dt); }                       // ruft main.js jedes Bild
export function connect(o){
  opts=o; closing=false;
  if(o.mode==='solo'){
    let save=null; try{ save=JSON.parse(localStorage.getItem('df_world')); }catch(e){}
    const q=[]; let run=false;                                       // Zustellung erst nach der Verarbeitung, wie im Netz
    sim=new Sim({save,send:(pid,m)=>{ q.push(JSON.parse(JSON.stringify(m))); if(!run){ run=true; queueMicrotask(()=>{ run=false; while(q.length) dispatch(q.shift()); }); } }});
    sim.join(1,o); clearInterval(solo); solo=setInterval(saveSolo,20000);
    return Promise.resolve();
  }
  return dial(o);
}
function dial(o){ return new Promise((res,rej)=>{
  let ok=false; let seen=Date.now(),beat=0; const s=new WebSocket(`${SERVER}/?pw=${encodeURIComponent(o.pw||'')}&name=${encodeURIComponent(o.name||'')}&skin=${o.skin||0}`);
  const to=setTimeout(()=>{ s.close(); rej({reason:'offline'}); },12000);
  s.onmessage=e=>{ seen=Date.now(); let m; try{ m=JSON.parse(e.data); }catch(x){ return; } if(m.t==='pong') return;
    // Lebenszeichen auch aus einem Fenster im Hintergrund; schweigt der Server, gilt die Leitung als tot
    if(m.t==='welcome'){ ok=true; clearTimeout(to); ws=s; beat=setInterval(()=>{ if(Date.now()-seen>15000){ s.close(); s.onclose({code:1006}); } else if(s.readyState===1) s.send('{"t":"ping"}'); },4000); res(); } dispatch(m); };
  s.onclose=e=>{ s.onclose=s.onmessage=null; clearInterval(beat); clearTimeout(to); const was=ws===s; if(was) ws=null;
    if(!ok) return rej({reason:e.code===4001?'bad-password':e.code===4002?'full':'offline'});
    if(was&&!closing){ dispatch({t:'_lost'}); let n=0; const again=()=>{ if(closing) return; dial(opts).then(()=>dispatch({t:'_back'})).catch(()=>setTimeout(again,Math.min(10000,1500*++n))); }; setTimeout(again,1000); } };
}); }
export function close(){ closing=true; saveSolo(); clearInterval(solo); ws?.close(); ws=null; sim=null; }
