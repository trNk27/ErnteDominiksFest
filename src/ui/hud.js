/* Anzeige waehrend des Spiels. Andere Teile haengen ihre Stuecke in G.hud.{tl,tc,tr,bl}. */
import {h,fill,add,icon,gl,euro,nm,mmss,stars,esc,iconUrl} from './dom.js';
import {glyph} from './glyphs.js';
import {ITEMS,BUFFS} from '../../shared/data/items.js';
import {LEVELS,MAXLVL,unlocksAt,UPGRADES} from '../../shared/data/economy.js';
import {DAYLEN,NIGHT} from '../../shared/sim/sim.js';
import {MOBS} from '../../shared/data/mobs.js';
import {BIOMES} from '../../shared/world.js';
import {lockText} from './info.js'; import {portrait} from './portraits.js'; import {SKINS} from './figure.js';
let G,E={},toasts=[],nameT=0,feed=new Map(),bigQ=[],bigOn=null;
const DIRS=[['N',0],['O',90],['S',180],['W',270]];
const pips=(n,cls)=>Array.from({length:n},()=>h('i.pip',{class:cls},h('u')));
export function init(g){ G=g; const R=G.hudRoot;
  const tl=h('div.tl'), tc=h('div.tc'), tr=h('div.tr'), bl=h('div.bl'), bc=h('div.bc'); G.hud={tl,tc,tr,bl,bc,big};
  // Kompass
  E.comp=h('div.compass',{'aria-hidden':'true'},E.strip=h('div.strip')); E.dirs=DIRS.map(([t,a])=>{ const e=h('b',t); E.strip.append(e); return [e,a]; }); E.cm=new Map();
  E.boss=h('div.bosses'); E.toast=h('div.toasts',{role:'status','aria-live':'polite'}); E.warn=h('div.mahn'); add(tc,[E.comp,E.boss,E.warn,E.toast]);
  // Kasse, Ruf, Uhr
  E.money=h('b.money','0 €'); E.lvl=h('b.lvl','1'); E.lnm=h('span'); E.xp=h('i'); E.xpt=h('small'); E.dial=h('div.dial',h('i')); E.day=h('b'); E.left=h('small'); E.dish=h('div.dish');
  add(tr,[h('div.purse',h('div.cash',gl('coin','#ffc93c'),E.money),h('div.ruf',E.lvl,h('div',E.lnm,h('div.bar',E.xp),E.xpt)),h('div.clock',E.dial,h('div',E.day,E.left)),E.dish)]);
  // Leben, Leiste
  E.hearts=h('div.hearts',{role:'img'},pips(10,'heart')); E.food=h('div.food',{role:'img'},pips(10,'drum')); E.arm=h('div.ruest'); E.buffs=h('div.buffs'); E.name=h('div.iname');
  E.bar=h('div.hotbar',{role:'toolbar'},Array.from({length:9},(_,i)=>h('button.hs',{type:'button',tabIndex:-1,onpointerdown:e=>{ e.preventDefault(); if(!G.ui.isOpen()) G.inv.sel=i; }})));
  add(bc,[E.buffs,E.name,h('div.vit',E.hearts,E.arm,E.food),E.bar]);
  E.team=h('div.team'); E.feed=h('div.feed',{'aria-hidden':'true'}); add(bl,[E.team,E.feed]);
  E.cross=h('div.cross',h('i'),E.prompt=h('div.prompt')); E.hurt=h('div.hurt'); E.vig=h('div.vig'); E.down=h('div.downed'); E.big=h('div.gross',{role:'status','aria-live':'assertive'}); E.float=h('div.floats',{'aria-hidden':'true'});
  add(R,[E.vig,E.hurt,tl,tc,tr,bl,bc,E.cross,E.float,E.big,E.down]);
  document.documentElement.style.setProperty('--heart',`url(${glyph('heart','#ff4d4d')})`); document.documentElement.style.setProperty('--heart0',`url(${glyph('heart','#6b4550','#2a1820','#6b4550')})`);
  document.documentElement.style.setProperty('--drum',`url(${glyph('drum','#f0993c')})`); document.documentElement.style.setProperty('--drum0',`url(${glyph('drum','#6b4550','#2a1820','#6b4550')})`);
  G.listen('inv',bar); G.listen('sel',()=>{ bar(); name(); }); G.listen('eco',eco); G.listen('start',()=>{ R.classList.add('on'); nachts=null; bar(); eco(); }); G.listen('stop',()=>{ R.classList.remove('on'); E.toast.replaceChildren(); E.feed.replaceChildren(); feed.clear(); E.big.classList.remove('on'); bigQ=[]; bigOn=null; });
  G.listen('gain',gain); G.listen('sold',d=>float('+'+euro(d.sum),'#ffd257')); G.listen('served',m=>{ if(m.pid===G.pid) float('+'+euro(m.sum+m.tip),'#ffd257'); }); G.listen('playerHurt',hurt); G.listen('boss',boss); G.listen('world',()=>E.boss.replaceChildren());
  G.listen('level',({level})=>{ const u=unlocksAt(level), l=LEVELS[level]; big(`Stufe ${level}: ${l.nm}`,[...u.rec.map(r=>r.id),...u.shop.map(s=>s.id)],[u.rec.length?'Neue Rezepte':'',u.shop.length?'Neues bei Manni':'',u.ups.length?'Neuer Ausbau':'','Der Festplatz ist gewachsen'].filter(Boolean).join(' · ')); G.sfx?.('stufe',{vol:.9}); });
  G.listen('learned',({id})=>{ big(ITEMS[id].nm,[id],'Neues Rezept gelernt'); G.sfx?.('stufe',{vol:.7}); }); G.listen('upped',({id,n})=>toast(`${UPGRADES[id].nm} ausgebaut: ${UPGRADES[id].txt(n)}`,'gut'));
  G.listen('join',p=>toast(`${esc(p.name,16)} ist da`,'gut')); G.listen('leave',p=>toast(`${esc(p.name,16)} ist gegangen`)); G.net.on('_lost',()=>{ E.warn.dataset.net='Verbindung unterbrochen. Wird neu aufgebaut …'; }); G.net.on('_back',()=>{ delete E.warn.dataset.net; toast('Verbindung steht wieder','gut'); });
  G.listen('biome',({id})=>{ if(BIOMES[id]) place(BIOMES[id].nm); });
}
let placeT; function place(t){ clearTimeout(placeT); let e=E.place; if(!e){ e=E.place=h('div.place'); G.hudRoot.append(e); } e.textContent=t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); placeT=setTimeout(()=>e.classList.remove('on'),3200); }
export function toast(t,art=''){ if(!t) return; const last=toasts.at(-1); if(last&&last.t===t&&last.e.isConnected){ last.n++; last.e.dataset.n=last.n+'×'; clearTimeout(last.k); last.k=setTimeout(last.off,2600); return; }
  const e=h('div.toast',{class:art},t), o={t,n:1,e,off(){ e.classList.add('weg'); setTimeout(()=>e.remove(),250); toasts=toasts.filter(x=>x!==o); }}; o.k=setTimeout(o.off,art==='warn'?4200:3400); toasts.push(o); E.toast.append(e); while(E.toast.children.length>3) E.toast.firstChild.remove(); }
// Grosses Band fuer Stufen, Rezepte, Kapitel: eins nach dem anderen
export function big(t,ids=[],sub='',who=null){ bigQ.push([t,ids,sub,who]); if(!bigOn) nextBig(); }
export const busy=()=>!!bigOn;
function nextBig(){ const b=bigQ.shift(); bigOn=b; if(!b){ E.big.classList.remove('on'); return; } fill(E.big,b[3]?portrait(b[3],{art:'bust',cls:'gast'}):null,h('div.ribbon',h('strong',b[0]),b[2]?h('span',b[2]):null,b[1].length?h('div.ics',[...new Set(b[1])].slice(0,G.TOUCH?6:10).map(i=>h('span',icon(i),h('small',nm(i))))):null)); E.big.classList.remove('on'); void E.big.offsetWidth; E.big.classList.add('on'); setTimeout(()=>{ E.big.classList.remove('on'); setTimeout(nextBig,280); },b[1].length?4600:b[3]?3900:3200); }
function gain({id,n,q}){ let f=feed.get(id+q); if(f&&f.e.isConnected){ f.n+=n; f.e.querySelector('b').textContent='+'+f.n; clearTimeout(f.k); f.e.classList.remove('pop'); void f.e.offsetWidth; f.e.classList.add('pop'); } else { f={n,e:h('div.got.pop',icon(id),h('b','+'+n),h('span',nm(id)),q?stars(q):null)}; feed.set(id+q,f); E.feed.append(f.e); while(E.feed.children.length>5) E.feed.firstChild.remove(); } f.k=setTimeout(()=>{ f.e.remove(); feed.delete(id+q); },3200); }
function float(t,c){ const e=h('div.fl',{style:{color:c}},t); E.float.append(e); setTimeout(()=>e.remove(),1500); }
function hurt({dmg,by}){ E.vig.classList.remove('hit'); void E.vig.offsetWidth; E.vig.classList.add('hit'); const m=by&&typeof by==='object'&&typeof by.x==='number'?by:null; if(m){ const p=G.player,a=Math.atan2(m.x-p.x,-(m.z-p.z))+p.yaw, e=h('i',{style:{transform:`rotate(${a}rad)`}}); E.hurt.append(e); setTimeout(()=>e.remove(),900); }
  if(G.ui.isOpen()&&G.ui.name()) toast('Du wirst angegriffen! Esc schließt das Fenster.','bad'); }
function boss(m){ let e=E.boss.querySelector(`[data-id="${CSS.escape(String(m.id))}"]`); if(!(m.hp>0)) return e?.remove(); const M=MOBS[m.kind]||{}, who=m.kind==='boss_swamp'?null:'benni'; if(!e){ big(esc(m.nm||M.nm,40),[],M.txt||'',who); e=h('div.boss',{'data-id':String(m.id),class:who?'mit':''},who?portrait(who):null,h('b',esc(m.nm||M.nm,40)),h('div.bar',h('i'))); E.boss.append(e); } e.querySelector('i').style.width=100*m.hp/m.max+'%'; e.classList.toggle('wut',(m.phase||0)>1); }
let shown=0; function eco(){ const e=G.team.eco, a=LEVELS[e.level], b=LEVELS[Math.min(MAXLVL,e.level+1)]; E.lvl.textContent=e.level; E.lnm.textContent=a.nm; const f=e.level>=MAXLVL?1:(e.xp-a.xp)/(b.xp-a.xp); E.xp.style.width=100*f+'%'; E.xpt.textContent=e.level>=MAXLVL?'Höchste Stufe':`noch ${(b.xp-e.xp).toLocaleString('de-DE')} Ruf`; E.xp.parentNode.title='Ruf bis zur nächsten Stufe';
  fill(E.dish,e.dish?[icon(e.dish),h('span',h('small','Heute doppelt'),nm(e.dish))]:null); }
export const redraw=()=>{ for(const e of E.bar.children) e._s=undefined; if(G.running) bar(); };
function bar(){ const s=G.inv.slots; [...E.bar.children].forEach((e,i)=>{ const it=s[i], sig=it?it.id+it.n+(it.q||''):'', on=i===G.inv.sel; if(e._s!==sig){ const grew=e._s!==undefined&&it; e._s=sig; fill(e,it?[icon(it.id),it.n>1?h('b.n',it.n):null,it.q?h('i.q',Array.from({length:it.q},()=>gl('st','#ffd257'))):null]:null,h('small',i+1)); e.setAttribute('aria-label',it?`${nm(it.id)}, ${it.n}`:`Fach ${i+1}, leer`); if(grew){ e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } } e.classList.toggle('on',on); }); if(E.last!==G.inv.heldId()){ E.last=G.inv.heldId(); name(); } }
function name(){ const s=G.inv.held(); E.name.textContent=s?nm(s.id)+(s.q?' '+'★'.repeat(s.q):''):''; E.name.classList.remove('on'); void E.name.offsetWidth; if(s) E.name.classList.add('on'); }
const pip=(box,v)=>{ if(box._v===v) return; box._v=v; [...box.children].forEach((e,i)=>{ const f=Math.max(0,Math.min(1,(v-i*2)/2)); e.firstChild.style.width=f>=1?'100%':f>0?'50%':'0'; }); };
let slow=0, nachts=null;
export function update(g,dt){ if(!G.running) return; const p=G.player;
  pip(E.hearts,Math.ceil(p.hp*20/p.maxhp)); pip(E.food,Math.ceil(p.food*20/p.maxfood)); E.vig.classList.toggle('low',p.hp>0&&p.hp<=5);
  // Geld laeuft sichtbar hoch
  const m=G.team.eco.money; if(shown!==m){ const d=m-shown; shown=Math.abs(d)<1?m:shown+d*Math.min(1,dt*7); if(Math.abs(m-shown)<.6) shown=m; E.money.textContent=euro(shown); E.money.classList.toggle('up',d>0); }
  const t=G.target, hint=t?.hint&&!G.ui.isOpen()?String(t.hint):'', m1=/^(Rechtsklick|Linksklick|Klick|Halten)( halten)?: /.exec(hint), act=m1?.[1], halt=act==='Halten'||m1?.[2]; if(E.prompt._t!==hint){ E.prompt._t=hint; const L=act==='Linksklick'||act==='Halten'; fill(E.prompt,hint?[act&&!G.TOUCH?h('i.mouse',{class:L?'l':'r'}):null,m1?hint.slice(m1[0].length)+(halt?' (halten)':''):hint]:null); E.prompt.classList.toggle('on',!!hint); }
  E.cross.classList.toggle('hot',!!t?.use||t?.kind==='mob');
  if(nachts!==G.night){ if(nachts===false) G.blood?big('Blutmond',[],'Heute kommen viel mehr Bennis als sonst','benni'):big(`Nacht ${G.day}`,[],'Die Bennis kommen. Bleib im Licht.','benni'); nachts=G.night; }
  compass(p); if((slow-=dt)>0) return; slow=.25;
  // Uhr
  const d=G.dayT, nacht=G.night, bis=nacht?(NIGHT[1]-d)*DAYLEN:((d<NIGHT[0]?NIGHT[0]:1+NIGHT[0])-d)*DAYLEN; E.dial.firstChild.style.transform=`rotate(${d*360}deg)`; E.day.textContent='Tag '+G.day; E.left.textContent=G.team.fest.st==='run'?'Das Fest läuft':nacht?`Morgen in ${mmss(bis)}`:`Nacht in ${mmss(bis)}`; E.dial.classList.toggle('nacht',nacht); E.left.classList.toggle('eng',!nacht&&bis<45);
  fill(E.arm,p.armor?[gl('shield','#9fc3d9'),h('b',Math.round((ITEMS[p.armor]?.armor||0)*100)+' %')]:null);
  const bs=Object.entries(p.buffs||{}).filter(([k,v])=>v>0&&BUFFS[k]); fill(E.buffs,bs.map(([k,v])=>h('span.buff',{title:BUFFS[k].nm+': '+BUFFS[k].txt},h('b',BUFFS[k].nm),h('small',mmss(v)))));
  const w=[]; if(E.warn.dataset.net) w.push(E.warn.dataset.net); if(typeof p.hazard==='string'&&p.hazard) w.push(p.hazard); if(p.food<=0) w.push('Du hast Hunger und verlierst Leben. Iss etwas.'); else if(p.food<=4) w.push('Du wirst hungrig. Iss etwas.'); if(p.hp<=5&&p.hp>0&&p.food>4) w.push('Wenig Leben!'); const ws=w.slice(0,2).join('|'); if(E.warn._t!==ws){ E.warn._t=ws; fill(E.warn,w.slice(0,2).map(t=>h('span',t))); }
  const ds=p.dead||p.downT>0||p.hp<=0; const dt2=ds?(p.downT>0?(G.players.size?'Mitspieler können dir aufhelfen. ':'')+`Du stehst in ${Math.ceil(p.downT)} s am Festplatz wieder auf`:'Gleich geht es am Festplatz weiter'):''; if(E.down._t!==dt2){ E.down._t=dt2; fill(E.down,ds?[h('strong','Du liegst am Boden'),h('span',dt2)]:null); E.down.classList.toggle('on',!!ds); }
  const sig=[...G.players.values()].map(q=>[q.pid,q.name,q.skin,Math.ceil(q.hp),q.state].join()).join(';'); if(E.team._s!==sig){ E.team._s=sig; fill(E.team,[...G.players.values()].map(q=>{ const dn=q.hp<=0||q.state==='down'; return h('div.mate',{class:dn?'dn':''},portrait((SKINS[q.skin]||SKINS[0]).who),h('b',esc(q.name,16)),dn?h('small','liegt am Boden'):h('div.bar',h('i',{style:{width:100*Math.max(0,q.hp)/(q.maxhp||20)+'%'}}))); })); }
}
function compass(p){ const yaw=((-p.yaw*180/Math.PI)%360+360)%360, W=E.comp.clientWidth||320, span=150, pos=a=>{ let d=((a-yaw)%360+540)%360-180; return Math.abs(d)>span/2?null:W/2+d/span*W; };
  for(const [e,a] of E.dirs){ const x=pos(a); e.style.display=x==null?'none':''; if(x!=null) e.style.transform=`translateX(${x}px) translateX(-50%)`; }
  const seen=new Set(); const put=(id,x,z,c,g)=>{ seen.add(id); let e=E.cm.get(id); if(!e){ e=h('i',{class:g||''}); e.style.background=c; E.cm.set(id,e); E.strip.append(e); } const a=Math.atan2(x-p.x,-(z-p.z))*180/Math.PI, q=pos(a); e.style.display=q==null?'none':''; if(q!=null) e.style.transform=`translateX(${q}px) translateX(-50%) rotate(45deg)`; };
  for(const [id,m] of G.marks.all()) put(id,m.x,m.z,m.col||'#ffb14d',id==='quest'?'main':''); for(const q of G.players.values()) put('p'+q.pid,q.x,q.z,'#7fd0ff');
  for(const [id,e] of E.cm) if(!seen.has(id)){ e.remove(); E.cm.delete(id); } }
