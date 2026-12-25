/* Die Simulation: die EINE Wahrheit fuer alles Gemeinsame. Laeuft im Durable Object
   (online) und im Browser (allein) mit demselben Code und denselben Nachrichten.
   Kein DOM, kein three.js, keine Timer — wer sie betreibt, ruft tick(dt). */
import {World} from '../world.js';
import {B,BLOCKS} from '../data/blocks.js';
import blocks from './blocks.js'; import drops from './drops.js'; import crops from './crops.js'; import chests from './chests.js';
import vehicles from './vehicles.js'; import mobs from './mobs.js'; import stations from './stations.js'; import economy from './economy.js';
import players from './players.js'; import quests from './quests.js'; import orders from './orders.js'; import fest from './fest.js'; import social from './social.js';
export const DAYLEN=420, NIGHT=[.62,.95], MAX_PLAYERS=4, SAVE_VERSION=1;
export const num=(v,lo=-1e6,hi=1e6)=>typeof v==='number'&&v>=lo&&v<=hi;       // NaN faellt durch
export const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
/* Ein System: {name, init(sim), on:{nachrichtentyp(p,msg)}, tick(dt), join(p), leave(p),
   snapshot(p) -> kommt als welcome.sys[name] an, save() -> JSON, load(json)}.
   Jedes ist eine Fabrik ()=>System; erreichbar als sim.sys.<name>. */
const FACTORIES=[blocks,players,drops,crops,chests,vehicles,mobs,stations,economy,quests,orders,fest,social];
export class Sim{
  constructor({send,save=null,seed=20261225,strict=false}){
    this.strict=strict;
    this.world=new World(seed); this.world.seed=seed; this._send=send;
    this.players=new Map(); this.time=.08*DAYLEN; this.sys={}; this.handlers=new Map(); this._ev=new Map(); this.changed=false;
    for(const f of FACTORIES){ const s=f(); this.sys[s.name]=s; }
    for(const s of Object.values(this.sys)){ s.init?.(this); for(const t in s.on||{}) this.handlers.set(t,s.on[t].bind(s)); }
    if(save&&save.v===SAVE_VERSION){ this.time=save.time; this.world.importEdits(save.edits); for(const n in this.sys) if(save.sys?.[n]!=null) this.sys[n].load?.(save.sys[n]); }
  }
  get day(){ return 1+Math.floor(this.time/DAYLEN); }
  get dayT(){ return (this.time%DAYLEN)/DAYLEN; }
  get night(){ return this.dayT>=NIGHT[0]&&this.dayT<NIGHT[1]; }
  get blood(){ const d=this.day; return d>3&&d%6===0; }                       // Blutmond: jede 6. Nacht
  // Interne Ereignisse: 'mobKilled'{kind,pid,x,y,z} 'sold'{id,n,sum,pid} 'order'{...} 'level'{level} 'day'{day} 'nightfall'{} 'block'{x,y,z,n,old,pid} 'quest'{id}
  emit(ev,d){ for(const f of this._ev.get(ev)||[]) f(d); }
  listen(ev,f){ (this._ev.get(ev)||this._ev.set(ev,[]).get(ev)).push(f); }
  dirty(){ this.changed=true; }
  send(pid,msg){ if(this.players.has(pid)) this._send(pid,msg); }
  broadcast(msg,except=null){ for(const pid of this.players.keys()) if(pid!==except) this._send(pid,msg); }
  setBlock(x,y,z,n,pid=null){                                                   // Server-Aenderung, geht an ALLE
    const old=this.world.get(x,y,z); if(!this.world.set(x,y,z,n)) return false;
    this.dirty(); this.broadcast({t:'block',x,y,z,n}); this.emit('block',{x,y,z,n,old,pid}); return true;
  }
  setBlocks(list,pid=null){                                                     // viele auf einmal: eine Nachricht (net.js macht einzelne daraus)
    const l=[]; for(const [x,y,z,n] of list){ const old=this.world.get(x,y,z); if(!this.world.set(x,y,z,n)) continue; l.push(x,y,z,n); this.emit('block',{x,y,z,n,old,pid}); }
    if(l.length){ this.dirty(); this.broadcast({t:'blocks',l}); }
  }
  join(pid,{name,skin}={}){
    const p={pid,name:String(name||'Spieler '+pid).slice(0,16),skin:int(skin,0,9)?skin:0,...this.world.poi.spawn,yaw:0,pitch:0,hp:20,maxhp:20,food:20,held:null,armor:null,ready:false,state:''};
    this.players.set(pid,p);
    for(const s of Object.values(this.sys)) s.join?.(p);
    const sys={}; for(const n in this.sys){ const v=this.sys[n].snapshot?.(p); if(v!==undefined) sys[n]=v; }
    this.send(pid,{t:'welcome',pid,seed:this.world.seed,time:this.time,edits:this.world.exportEdits(),players:[...this.players.values()],sys});
    this.broadcast({t:'join',p},pid);
    return p;
  }
  leave(pid){ const p=this.players.get(pid); if(!p) return; this.players.delete(pid); for(const s of Object.values(this.sys)) s.leave?.(p); this.broadcast({t:'leave',pid}); }
  message(pid,msg){
    const p=this.players.get(pid); if(!p||!msg||typeof msg.t!=='string') return;
    if(msg.t==='pos'){
      if(![msg.x,msg.y,msg.z,msg.yaw,msg.pitch,msg.hp].every(v=>num(v))) return;
      const {x,y,z,yaw,pitch,hp}=msg; Object.assign(p,{x,y,z,yaw,pitch,hp,food:num(msg.food,0,20)?msg.food:20,held:typeof msg.held==='string'?msg.held.slice(0,16):null,
        armor:typeof msg.armor==='string'?msg.armor.slice(0,16):null,skin:int(msg.skin,0,9)?msg.skin:0,str:!!(msg.fl&1),luck:!!(msg.fl&2),state:typeof msg.state==='string'?msg.state.slice(0,12):'',ready:true});
      return this.broadcast({t:'pos',pid,x,y,z,yaw,pitch,hp,food:p.food,held:p.held,armor:p.armor,skin:p.skin,state:p.state},pid);
    }
    if(msg.t==='relay'){ // rein kosmetisch: Geraeusch, Geste, Ping, Zuruf, Geschoss-Anblick
      if(typeof msg.k!=='string'||JSON.stringify(msg).length>400) return;
      return this.broadcast({...msg,pid},pid);
    }
    const h=this.handlers.get(msg.t); if(h) h(p,msg);
  }
  tick(dt){
    if(!this.players.size) return;                                              // ohne Spieler steht die Zeit
    const d=this.day, n=this.night; this.time+=dt;
    if(this.day!==d) this.emit('day',{day:this.day});
    if(this.night&&!n) this.emit('nightfall',{day:this.day,blood:this.blood});
    if(!this.night&&n) this.emit('dawn',{});
    this._syncT=(this._syncT||0)+dt; if(this._syncT>5){ this._syncT=0; this.syncTime(); }
    // Ein Fehler in einem Teil darf die anderen nicht anhalten (Tests setzen strict und wollen ihn sehen)
    for(const s of Object.values(this.sys)) try{ s.tick?.(dt); }catch(e){ if(this.strict) throw e; if((this.errs=(this.errs||0)+1)<20) console.error(s.name,e); }
  }
  syncTime(){ this.broadcast({t:'time',time:this.time}); }
  save(){ const sys={}; for(const n in this.sys){ const v=this.sys[n].save?.(); if(v!==undefined) sys[n]=v; } return {v:SAVE_VERSION,time:this.time,edits:this.world.exportEdits(),sys}; }
}
export {B,BLOCKS};
