/* Das Fest: Abstimmung bei Manni, Anzeige waehrenddessen, Ergebnis, Feuerwerk. */
import {h,fill,btn,icon,gl,euro,mmss,esc} from './dom.js';
import {portrait} from './portraits.js';
import {ACTS,MEDALS,stageOf} from '../../shared/sim/fest.js';
let G,box,wasst='off',boom=0,act=-1;
export function festTab(G,w){ const f=G.team.fest, e=G.team.eco, me=f.votes?.includes(G.pid), n=1+G.players.size;
  fill(w.body,h('div.festtab',h('div.wimpel'),h('h3',f.won?'Noch ein Fest?':'Das ErnteDominiksFest'),h('p',e.level<10?`Ab Stufe 10 könnt ihr das Fest feiern. Ihr seid auf Stufe ${e.level}.`:'Acht Minuten lang kommen Gäste ohne Pause, dazwischen die Bennis und am Ende der Benni-König. Kocht vorher Gerichte vor und legt sie in Truhen neben die Theke.'),
    h('ul.acts',ACTS.map(a=>h('li',h('b',a.nm.replace(/^Akt \d: /,'')),h('span',mmss(a.t))))),h('p.note','Die Stimmung steigt mit jedem Gast und sinkt, wenn jemand zu lange wartet oder zu Boden geht. Fällt sie auf null, endet das Fest. Ihr könnt es am nächsten Tag wieder versuchen.'),
    f.best?h('p',`Bestes Ergebnis: ${f.best.toLocaleString('de-DE')} Punkte`):null,f.why?h('p.sperre',gl('lock','#8a6f63'),f.why):h('div.foot',btn(me?'Doch noch warten':n>1?'Ich bin bereit':'Fest beginnen',()=>G.net.send({t:'festVote',on:!me}),me?'plain':'big'),n>1?h('span.note',`${f.votes?.length||0} von ${n} sind bereit`):null))); }
export function init(g){ G=g; box=h('div.festbar'); G.hud.tc.insertBefore(box,G.hud.tc.children[1]);
  G.listen('fest',draw); G.listen('stop',()=>{ wasst='off'; box.classList.remove('on'); });
  G.ui.define('festend',{titel:'Das ErnteDominiksFest',cls:'wide ende',fest:true,build(w){ const f=w.data, won=f.st==='won', md=[...MEDALS].reverse().find(m=>f.score>=m.s), rows=Object.entries(f.stats||{}).sort((a,b)=>b[1].money-a[1].money), best=(k,min)=>Math.max(...rows.map(r=>r[1][k]))||-1;
    fill(w.body,h('div.fertig',{class:won?'q3':''},won?h('div.strahl'):null,portrait('dominik',{art:'bust',cls:'riesig'}),h('h3',won?'Was für ein Fest!':'Das Fest ist vorbei'),h('p',won?`${f.score.toLocaleString('de-DE')} Punkte, ${md.nm}`:`Die Stimmung war dahin. ${f.score.toLocaleString('de-DE')} Punkte. Morgen könnt ihr es wieder versuchen.`),
      h('table.werte',h('tr',['','Gäste','Bennis','Einnahmen','Zu Boden'].map(t=>h('th',t))),rows.map(([pid,s])=>h('tr',h('td',esc(s.nm,16)),h('td',{class:s.served===best('served')?'top':''},s.served),h('td',{class:s.kills===best('kills')?'top':''},s.kills),h('td',{class:s.money===best('money')?'top':''},euro(s.money)),h('td',s.downs)))),
      won?h('p.note','Ab jetzt geht es ohne Ende weiter: Baut den Platz aus, bekocht Gäste und feiert noch größere Feste.'):h('p.note','Tipp: Vorgekochte Gerichte in Truhen, Fackeln und Stachelfallen rund um die Bühne.'),h('div.foot',btn(won?'Weiterspielen':'Weiter',()=>G.ui.close(),'big',{'data-focus':''})))); }}); }
function draw(){ const f=G.team.fest, run=f.st==='run'; box.classList.toggle('on',run);
  if(run){ if(act!==f.act){ act=f.act; G.hud.big(ACTS[act].nm,[],['Bedient so viele Gäste wie möglich','Beschützt den Festplatz und kocht weiter','Besiegt ihn, bevor die Stimmung kippt'][act]); G.sfx?.('stufe',{vol:.8}); }
    fill(box,h('b',ACTS[f.act].nm),h('div.bar',{class:f.mood<25?'rot':''},h('i',{style:{width:f.mood+'%'}})),h('span',`Stimmung ${f.mood} · ${f.score.toLocaleString('de-DE')} Punkte · ${mmss(f.time)}`)); }
  if((f.st==='won'||f.st==='lost')&&wasst==='run'){ act=-1; const snap={...f}; setTimeout(()=>{ if(G.running) G.ui.open('festend',snap); },f.st==='won'?4200:1200); if(f.st==='won'){ boom=26; G.sfx?.('jubel',{vol:1}); } }
  wasst=f.st; }
export function update(g,dt){ if(boom<=0||!G.running) return; const n=Math.floor(boom/.45); boom-=dt; if(Math.floor(boom/.45)===n) return; const s=stageOf(G.world.poi), y=(s.y||G.player.y)+12+Math.random()*9, x=s.x+(Math.random()-.5)*34, z=s.z+(Math.random()-.5)*34; G.gfx.fx?.('firework',x,y,z,{col:['#ffd257','#ff6b4a','#7fd36a','#6fc3ff','#ff9ad5'][Math.random()*5|0]}); G.sfx?.('knall',{x,y,z,vol:.8}); }
