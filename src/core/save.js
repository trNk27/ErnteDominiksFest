/* Spielerstand (Rucksack, Leben, Ort) im Browser, getrennt fuer allein und online.
   Beschaedigte Daten werden Stueck fuer Stueck geprueft statt ganz verworfen. */
import {ITEMS} from '../../shared/data/items.js';
import {HALF,H} from '../../shared/world.js';
import {pend} from './ask.js';
const num=(v,a,b,d)=>typeof v==='number'&&v>=a&&v<=b?v:d;
const item=s=>s&&typeof s==='object'&&Object.hasOwn(ITEMS,s.id)&&Number.isInteger(s.n)&&s.n>0?{id:s.id,n:Math.min(s.n,64),...(ITEMS[s.id].dish?{q:[1,2,3].includes(s.q)?s.q:1}:{})}:null;
export const read=(k,d=null)=>{ try{ return JSON.parse(localStorage.getItem(k))??d; }catch(e){ return d; } };
export const write=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } };
export const wipeSolo=()=>{ for(const k of ['df_world','df_me_solo','df_map_solo']) localStorage.removeItem(k); };
export function init(G){
  let key=null, t=0;
  for(let i=localStorage.length-1;i>=0;i--){ const k=localStorage.key(i); if(k?.startsWith('edf_')) localStorage.removeItem(k); }      // Staende des alten Spiels
  const save=()=>{ if(!key||!G.running) return; const p=G.player, dead=p.dead||!(p.hp>0);
    write(key,{v:1,slots:G.inv.slots,sel:G.inv.sel,armor:p.armor,hp:dead?p.maxhp:p.hp,food:p.food,buffs:p.buffs,at:dead?null:[p.x,p.y,p.z,p.yaw],pend:[...pend].map(([rid,o])=>[rid,o.take])}); };
  G.listen('start',o=>{ key='df_me_'+(G.net.online()?'online':'solo'); G.modeKey=G.net.online()?'online':'solo'; const d=read(key,{}), p=G.player;
    // Ohne gespeicherte Welt gehoert auch kein alter Rucksack dazu.
    const s=Array.isArray(d.slots)?d.slots:[]; for(let i=0;i<G.inv.slots.length;i++) G.inv.slots[i]=item(s[i]); G.inv.sel=num(d.sel,0,8,0)|0;
    p.armor=ITEMS[d.armor]?.armor?d.armor:null; p.hp=num(d.hp,1,p.maxhp,p.maxhp); p.food=num(d.food,0,p.maxfood,p.maxfood);
    for(const k in p.buffs) delete p.buffs[k]; for(const k in d.buffs||{}) if(num(d.buffs[k],0,3600,0)) p.buffs[k]=d.buffs[k];
    const a=d.at; if(Array.isArray(a)&&a.every(v=>typeof v==='number'&&Number.isFinite(v))&&Math.abs(a[0])<HALF&&Math.abs(a[2])<HALF&&a[1]>0&&a[1]<H+20){ p.teleport(a[0],a[1],a[2]); p.yaw=a[3]||0; }
    pend.clear(); for(const e of Array.isArray(d.pend)?d.pend:[]) if(typeof e?.[0]==='string'&&Array.isArray(e[1])) pend.set(e[0],{take:e[1].filter(x=>Array.isArray(x)&&Object.hasOwn(ITEMS,x[0])&&x[1]>0),t:0});
    if(o?.skin!=null) p.skin=o.skin; G.inv.changed(); G.isNew=!Array.isArray(d.slots); });
  G.listen('save',save); G.listen('stop',save); addEventListener('visibilitychange',()=>{ if(document.hidden) save(); });
  setInterval(save,10000);
}
