/* Oberflaeche. Bietet G.ui.toast(text,art) · open(name,data) · close() · isOpen() · name().
   Offenes Fenster heisst: der Spieler nimmt keine Eingaben an, die Welt laeuft weiter.
   Fenster melden sich mit G.ui.define(name,{titel,cls,build(w)}) an; w: {body,data,on(ereignisse,f),tick(f),key(f),done(f),title(t)}. */
import {h,setG,setIcon,fill,btn,gl,hideTip,reduced} from './dom.js'; import * as portraits from './portraits.js';
import * as settings from './settings.js'; import {initTip} from './info.js'; import * as hud from './hud.js'; import * as marks from './marks.js'; import * as input from './input.js';
import * as bag from './bag.js'; import * as chest from './chest.js'; import * as cook from './cook.js'; import * as shop from './shop.js'; import * as orders from './orders.js';
import * as map from './map.js'; import * as quests from './quests.js'; import * as social from './social.js'; import * as npcs from './npcs.js'; import * as fest from './fest.js'; import * as title from './title.js';
const PARTS=[hud,marks,bag,chest,cook,shop,orders,map,quests,social,npcs,fest,title], WIN={};
let cur=null, G;
export function init(g){ G=g; setG(G); settings.init(G);
  const root=document.getElementById('ui'), wins=h('div#wins'), hudEl=h('div#hud'); root.append(hudEl,wins); G.uiRoot=root; G.hudRoot=hudEl;
  document.documentElement.classList.toggle('touch',G.TOUCH);
  const calm=()=>document.documentElement.classList.toggle('ruhig',!!reduced()); G.listen('settings',calm); calm();
  G.ui={toast:(t,a)=>hud.toast(t,a),define:(n,d)=>{ WIN[n]=d; },isOpen:()=>!!cur||title.visible(),name:()=>cur?.name||null,data:()=>cur?.w.data,
    open(name,data={}){ const d=WIN[name]; if(!d) return; shut(true); const off=[],ticks=[],keys=[],dones=[];
      const body=h('div.body'), ttl=h('h2',d.titel||''), x=h('button.x',{type:'button','aria-label':'Schließen',title:'Schließen (Esc)',onclick:()=>G.ui.close()},gl('cross','#fff3d9'));
      const el=h('section.win',{role:'dialog','aria-modal':'true','aria-label':d.titel||name,class:d.cls||''},h('div.awn'),h('header',ttl,h('div.tabs')),x,body), back=h('div.back',{onpointerdown:e=>{ if(e.target===back&&!d.fest) G.ui.close(); }},el);
      const w={name,data,body,el,tabs:el.querySelector('.tabs'),on:(evs,f)=>evs.split(' ').forEach(e=>off.push(G.listen(e,f))),tick:f=>ticks.push(f),key:f=>keys.push(f),done:f=>dones.push(f),title:t=>{ ttl.textContent=t; },
        // Reiter: [[id,Name]], gemerkt je Fenster
        tab(list,draw){ let on=data.tab||d.last||list[0][0]; if(!list.some(l=>l[0]===on)) on=list[0][0]; const go=id=>{ on=d.last=id; fill(w.tabs,list.map(([i,t])=>btn(t,()=>go(i),i===on?'tab on':'tab',{'aria-pressed':i===on}))); draw(id); }; w.go=go; w.cur=()=>on; go(on); }};
      cur={name,w,back,off,ticks,keys,dones}; wins.append(back); d.build(w); input.release(); document.body.classList.add('open'); hideTip();
      const f=el.querySelector('[data-focus]')||el; el.tabIndex=-1; if(!G.TOUCH) f.focus({preventScroll:true}); G.sfx?.('auf',{vol:.5}); G.emit('ui',{open:name}); },
    close(quiet){ if(!cur) return; shut(); if(!quiet){ G.sfx?.('zu',{vol:.4}); input.lock(); } } };
  const shut=(swap)=>{ if(!cur) return; const c=cur; cur=null; for(const f of c.off) f(); for(const f of c.dones) f(); c.back.remove(); hideTip(); if(!swap) document.body.classList.remove('open'); G.emit('ui',{open:null}); };
  initTip(G,root);
  // Tasten im Fenster: Esc schliesst, E auch (ausser im Textfeld), Rest bekommt das Fenster.
  // Der Rahmen um den aktiven Knopf erscheint erst, wenn jemand wirklich mit Tasten springt.
  addEventListener('keydown',e=>{ if(/^(Tab|Arrow)/.test(e.key)) document.documentElement.classList.add('tasten'); },true); addEventListener('pointerdown',()=>document.documentElement.classList.remove('tasten'),true);
  addEventListener('keydown',e=>{ if(!cur) return; const typing=/^(INPUT|TEXTAREA)$/.test(e.target.tagName)&&!/^(range|checkbox)$/.test(e.target.type);
    if(e.code==='Escape'||!typing&&e.code==='KeyE'&&!cur.keys.length){ e.preventDefault(); e.stopImmediatePropagation(); return G.ui.close(); }
    for(const f of cur.keys) if(!typing&&f(e)){ e.preventDefault(); e.stopImmediatePropagation(); return; } },true);
  G.ui.define('pause',{titel:'Pause',cls:'small',build(w){ G.paused=!G.net.online(); w.done(()=>G.paused=false); const leave=()=>{ G.ui.close(true); G.stop(); };
    const main=()=>{ w.title('Pause'); fill(w.body,h('div.menu',btn('Weiterspielen',()=>G.ui.close(),'big',{'data-focus':''}),btn('Einstellungen',()=>sub('Einstellungen',settings.form(G)),'plain'),btn(G.TOUCH?'Bedienung':'Tasten',()=>sub(G.TOUCH?'Bedienung':'Tasten',settings.keyHelp(G)),'plain'),btn('Speichern und zum Startbild',leave,'plain')),
      h('p.note',G.net.online()?'Die Welt läuft weiter, während du hier bist.':'Das Spiel ist angehalten.')); w.body.querySelector('button').focus(); };
    const sub=(t,...k)=>{ w.title(t); fill(w.body,k,h('div.foot',btn('Zurück',main,'plain'))); }; main(); }});
  for(const p of PARTS) p.init?.(G);
  G.listen('faces',()=>{ setIcon('dominik',portraits.fruitUrl()); hud.redraw(); if(G.running) G.emit('quests',G.team.quests); }); portraits.init(G);
  G.listen('stop',()=>{ G.ui.close(true); });
}
export function update(g,dt){ for(const p of PARTS) p.update?.(G,dt); if(cur) for(const f of cur.ticks) f(dt); input.flush(); }
