/* Zusammen spielen: Zeigen (Z oder mittlere Maustaste), Gesten (G halten), Chat (Eingabe), Schlafen.
   Geht als relay{k:'ping'|'emote'|'chat'} an die anderen; Empfangenes wird hier geprueft und gekuerzt. */
import {h,fill,btn,esc,gl,nm,iconUrl} from './dom.js';
import {ITEMS} from '../../shared/data/items.js';
export const EMOTES=[['wave','Winken'],['cheer','Jubeln'],['komm','Komm her!'],['danke','Danke!'],['hilfe','Hilfe!'],['koche','Ich koche'],['ernte','Ich ernte'],['nein','Nein']];
const ANIM={wave:'wave',cheer:'cheer',komm:'wave',danke:'cheer',hilfe:'wave'};
const PCOL=['#ffb14d','#7fd0ff','#a6e36a','#ff9ad5','#ffd257']; const col=pid=>PCOL[pid%PCOL.length];
let G,log,inp,whl,bedEl,open=false,lastPing=0,lastSay=0,lastEm=0; const recent=new Map();
export function init(g){ G=g; log=h('div.chat',{role:'log'}); inp=h('input.chatin',{maxLength:120,placeholder:'Nachricht, Eingabe schickt ab','aria-label':'Chat',autocomplete:'off'}); whl=h('div.rad'); bedEl=h('div.betten'); G.hud.bl.append(log); G.uiRoot.append(inp,whl,bedEl);
  const line=(pid,n,t)=>{ if(G.settings.chat===false) return; const e=h('p',h('b',{style:{color:col(pid)}},n+': '),t); log.append(e); while(log.children.length>6) log.firstChild.remove(); setTimeout(()=>e.classList.add('alt'),9000); };
  const nameOf=pid=>pid===G.pid?'Du':esc(G.players.get(pid)?.name||'?',16);
  const shut=()=>{ inp.classList.remove('on'); inp.blur(); inp.value=''; open=false; import('./input.js').then(m=>m.lock()); };
  inp.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Escape') return shut(); if(e.key!=='Enter') return; const t=esc(inp.value.trim(),120); shut(); if(!t||performance.now()-lastSay<500) return; lastSay=performance.now(); line(G.pid,'Du',t); G.net.send({t:'relay',k:'chat',m:t}); }); inp.addEventListener('blur',()=>{ if(open){ open=false; inp.classList.remove('on'); } });
  const spot=()=>{ const t=G.target; if(t){ if(t.cell) return [t.cell.x+.5,t.cell.y+1.2,t.cell.z+.5]; if(typeof t.x==='number') return [t.x,t.y+1,t.z]; } const p=G.player, d=new G.THREE.Vector3(0,0,-1).applyQuaternion(G.camera.quaternion); let x=p.x,y=p.y+1.62,z=p.z; for(let i=0;i<160;i++){ x+=d.x*.5; y+=d.y*.5; z+=d.z*.5; if(G.world.solid(x,y,z)) return [x,y+1,z]; } return null; };
  const pingAt=(pid,p)=>{ G.marks.set('ping'+pid,{x:p[0],y:p[1],z:p[2],gl:'pin',label:nameOf(pid),col:col(pid),until:performance.now()+9000}); G.sfx?.('ping',{vol:.6}); };
  G.social={busy:()=>open||whl.classList.contains('on'),
    ping(){ if(performance.now()-lastPing<700) return; lastPing=performance.now(); const s=spot(); if(!s) return; pingAt(G.pid,s); G.net.send({t:'relay',k:'ping',p:s.map(v=>Math.round(v*10)/10)}); },
    chat(){ if(!G.running) return; open=true; inp.classList.add('on'); if(document.pointerLockElement) document.exitPointerLock(); inp.focus(); },
    emote(id){ if(!EMOTES.some(e=>e[0]===id)||performance.now()-lastEm<600) return; lastEm=performance.now(); G.net.send({t:'relay',k:'emote',e:id}); show(G.pid,id); G.emit('emote',{pid:G.pid,id,anim:ANIM[id]}); },
    // Am Rechner: G halten, Maus bewegen, loslassen. Am Handy: Fenster zum Tippen.
    wheel(on){ if(G.TOUCH) return on&&G.ui.open('gesten'); if(on===whl.classList.contains('on')||on&&!G.running) return; if(on){ sel=-1; mx=my=0; whl.classList.add('on'); draw(); addEventListener('mousemove',mm); } else { whl.classList.remove('on'); removeEventListener('mousemove',mm); if(sel>=0) G.social.emote(EMOTES[sel][0]); } }};
  let sel=-1,mx=0,my=0; const draw=()=>fill(whl,h('div.kreis',EMOTES.map(([id,t],i)=>{ const a=i/EMOTES.length*Math.PI*2-Math.PI/2; return h('span',{class:i===sel?'on':'',style:{left:50+Math.cos(a)*38+'%',top:50+Math.sin(a)*38+'%'}},t); }),h('small','Maus bewegen,\nG loslassen')));
  const mm=e=>{ mx+=e.movementX; my+=e.movementY; const l=Math.hypot(mx,my); if(l>90){ mx*=90/l; my*=90/l; } const s=l<22?-1:((Math.round((Math.atan2(my,mx)+Math.PI/2)/(Math.PI*2)*EMOTES.length)%EMOTES.length)+EMOTES.length)%EMOTES.length; if(s!==sel){ sel=s; draw(); } G.input.look.x=G.input.look.y=0; };
  const show=(pid,id)=>{ const t=EMOTES.find(e=>e[0]===id); if(t&&!ANIM[id]||/^(komm|danke|hilfe)$/.test(id)) line(pid,nameOf(pid),t[1]); if(id==='hilfe'&&pid!==G.pid){ const p=G.players.get(pid); if(p) pingAt(pid,[p.x,p.y+2,p.z]); } };
  G.net.on('relay',m=>{ const now=performance.now(); if(!['ping','emote','chat'].includes(m.k)||!G.players.has(m.pid)||now-(recent.get(m.pid+m.k)||-1e9)<350) return; recent.set(m.pid+m.k,now);
    if(m.k==='chat'&&typeof m.m==='string'){ const t=esc(m.m.trim(),120); if(t){ line(m.pid,nameOf(m.pid),t); G.sfx?.('chat',{vol:.4}); } }
    else if(m.k==='ping'&&Array.isArray(m.p)&&m.p.length===3&&m.p.every(v=>typeof v==='number'&&Math.abs(v)<2000)) pingAt(m.pid,m.p); else if(m.k==='emote'&&EMOTES.some(e=>e[0]===m.e)){ show(m.pid,m.e); G.emit('emote',{pid:m.pid,id:m.e,anim:ANIM[m.e]}); } });
  G.ui.define('gesten',{titel:'Gesten und Chat',cls:'small',build(w){ fill(w.body,h('div.wahl',EMOTES.map(([id,t])=>btn(t,()=>{ G.ui.close(); G.social.emote(id); },'plain'))),h('div.foot',btn('Nachricht schreiben',()=>{ G.ui.close(); G.social.chat(); },'big'),btn('Stelle markieren',()=>{ G.ui.close(); G.social.ping(); },'plain'))); }});
  // Schlafen
  G.blockUse.bed={hint:'Schlafen',open(){ if(G.dayT<.58||G.dayT>=.95) return G.ui.toast('Schlafen geht erst, wenn es dunkel wird','warn'); G.ui.open('schlaf'); }};
  G.ui.define('schlaf',{titel:'Schlafen',cls:'small',build(w){ const dr=()=>{ const b=G.team.beds, n=1+G.players.size; fill(w.body,h('div.fertig',h('div.mond',gl('moon','#ffe9a8')),h('p',n>1?`${b.l.length} von ${n} liegen im Bett. Sind alle da, ist sofort Morgen.`:'Gleich ist Morgen …'),h('div.foot',btn('Aufstehen',()=>G.ui.close(),'plain')))); }; dr(); w.on('beds join leave',dr); w.on('slept',()=>G.ui.close()); G.net.send({t:'bed',on:true}); w.done(()=>G.net.send({t:'bed',on:false})); }});
  G.listen('slept',()=>{ G.player.heal?.(6); G.hud.big('Guten Morgen',[],`Tag ${G.day}`); });
  G.listen('beds',()=>{ const b=G.team.beds, o=b.l.filter(p=>p!==G.pid); bedEl.textContent=o.length&&!b.l.includes(G.pid)?`${o.map(nameOf).join(', ')} ${o.length>1?'möchten':'möchte'} schlafen. Leg dich auch in ein Bett, dann ist Morgen.`:''; bedEl.classList.toggle('on',!!bedEl.textContent); });
  G.listen('stop',()=>{ log.replaceChildren(); open=false; inp.classList.remove('on'); whl.classList.remove('on'); bedEl.classList.remove('on'); }); }
