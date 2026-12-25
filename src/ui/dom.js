/* Kleine Helfer fuer die Oberflaeche. Text kommt immer ueber textContent hinein: Namen und
   Chat von Mitspielern koennen so nie zu HTML werden. */
import {ITEMS} from '../../shared/data/items.js';
import {glyph} from './glyphs.js';
let G; export const setG=g=>{ G=g; };
// h('button.btn#id',{onclick,title,style:{…}}, kinder…)
export function h(sel,props,...kids){
  const m=sel.match(/^([a-z0-9]*)(.*)$/i), e=document.createElement(m[1]||'div');
  for(const p of m[2].match(/[.#][^.#]+/g)||[]) p[0]==='.'?e.classList.add(p.slice(1)):e.id=p.slice(1);
  if(props!=null&&(typeof props!=='object'||props.nodeType||Array.isArray(props))){ kids.unshift(props); props=null; }
  for(const k in props||{}){ const v=props[k]; if(v==null||v===false) continue;
    if(k==='style') for(const s in v) s.startsWith('--')?e.style.setProperty(s,v[s]):e.style[s]=v[s];
    else if(k.startsWith('on')) e.addEventListener(k.slice(2),v); else if(k==='class') e.className+=' '+v; else if(k in e&&k!=='list') e[k]=v; else e.setAttribute(k,v===true?'':v); }
  add(e,kids); return e;
}
export function add(e,kids){ for(const k of [kids].flat(9)) if(k!=null&&k!==false&&k!=='') e.append(k.nodeType?k:String(k)); return e; }
export const fill=(e,...k)=>{ e.replaceChildren(); return add(e,k); };
const icons=new Map();
// Einzelne Dinge bekommen ein eigenes Bild statt des gezeichneten, zum Beispiel der Dominik sein Gesicht.
export const setIcon=(id,u)=>{ if(u) icons.set(id,u); };
export const plainIcon=id=>{ try{ return G.gfx.icon(id)||spareUrl(id); }catch(e){ return spareUrl(id); } };
// Ersatz, falls die Grafik (noch) kein Bild liefert
const spare=new Map(), spareUrl=id=>{ let u=spare.get(id); if(!u){ const c=document.createElement('canvas'); c.width=c.height=40; const x=c.getContext('2d'); x.font='30px serif'; x.textAlign='center'; x.fillText(ITEMS[id]?.ic||'?',20,31); spare.set(id,u=c.toDataURL()); } return u; };
export const iconUrl=id=>{ let u=icons.get(id); if(!u){ try{ u=G.gfx.icon(id); }catch(e){ u=''; } if(u) icons.set(id,u); } return u||spareUrl(id); };
export const icon=(id,cls='')=>h('img.ic',{src:iconUrl(id),alt:'',draggable:false,class:cls});
export const gl=(name,color,cls='')=>h('img.gl',{src:glyph(name,color),alt:'',draggable:false,class:cls});
export const euro=n=>Math.round(n).toLocaleString('de-DE')+' €';
export const nm=id=>ITEMS[id]?.nm||id;
export const mmss=s=>{ s=Math.max(0,Math.ceil(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
export function stars(q,max=3){ const e=h('span.stars',{role:'img','aria-label':q+' von '+max+' Sternen'}); for(let i=1;i<=max;i++) e.append(gl('st',i<=q?'#e58a00':'#d8c29a')); return e; }
export const btn=(txt,onclick,cls='',o={})=>h('button.btn',{type:'button',class:cls,...o,onclick:e=>{ G.sfx?.('klick',{vol:.4}); onclick?.(e); }},txt);
export const chip=(ic,txt,cls='')=>h('span.chip',{class:cls},ic,txt);
// Ein Fach. s: {id,n,q}|null
export function slotEl(s,o={}){ const e=h('div.slot',o.attr||{}); if(o.cls) e.classList.add(...o.cls.split(' ')); if(s){ e.append(icon(s.id)); if(s.n>1) e.append(h('b.n',s.n)); if(s.q) e.append(h('i.q',{class:'q'+s.q},Array.from({length:s.q},()=>gl('st','#ffd257')))); tip(e,()=>o.tip?.(s)||null,s.id,s.q); } return e; }
// Erklaerung beim Darueberfahren oder langen Antippen; Inhalt kommt aus info.js
let T,cur; export const setTip=f=>{ T=f; };
export function tip(e,extra,id,q){ e.addEventListener('pointerenter',ev=>{ if(ev.pointerType==='touch') return; cur=e; T?.show(ev,id,q,extra?.()); }); e.addEventListener('pointermove',ev=>{ if(cur===e) T?.move(ev); }); e.addEventListener('pointerleave',()=>{ if(cur===e){ cur=null; T?.hide(); } }); return e; }
export const hideTip=()=>{ cur=null; T?.hide(); };
export const esc=(s,n=80)=>String(s??'').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,n);
export const reduced=()=>G.settings?.ruhig||matchMedia('(prefers-reduced-motion:reduce)').matches;
