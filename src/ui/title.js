/* Startbild ueber der lebenden Welt. Verschwindet beim Ereignis 'start', egal wer es ausloest. */
import {h,fill,btn,gl,esc,euro} from './dom.js';
import {read,write,wipeSolo} from '../core/save.js';
import {SKINS,figure} from './figure.js'; import * as settings from './settings.js'; import {LEVELS,levelOf} from '../../shared/data/economy.js'; import {DAYLEN} from '../../shared/sim/sim.js'; import {World} from '../../shared/world.js';
let G,el,panel,me,busy=false,on=false; export const visible=()=>on;
const WHY={'bad-password':'Das Passwort stimmt nicht.',full:'Es spielen schon vier. Versuch es später noch einmal.',offline:'Der Server antwortet nicht. Prüf deine Internetverbindung oder spiel so lange allein.'};
export function init(g){ G=g; me={name:'',skin:0,pw:'',...read('df_ich',{})}; if(typeof me.name!=='string') me.name=''; if(!Number.isInteger(me.skin)||!SKINS[me.skin]) me.skin=0;
  panel=h('div.tafel'); el=h('div#title',h('div.logo',h('div.awn'),h('h1',h('span','Ernte'),h('span','Dominiks'),h('span','Fest')),h('p','Tagsüber ernten, kochen und Gäste bewirten. Nachts den Festplatz gegen die Bennis halten.')),panel); G.uiRoot.append(el); show(); home();
  G.listen('start',()=>{ on=false; el.classList.remove('on'); document.body.classList.remove('titel'); }); G.listen('stop',()=>{ show(); home(); }); G.listen('booted',preview); }
const show=()=>{ on=true; el.classList.add('on'); document.body.classList.add('titel'); };
const keep=()=>write('df_ich',{name:me.name,skin:me.skin,pw:me.pw});
async function go(o,err){ if(busy) return; busy=true; keep(); panel.classList.add('wartet'); try{ await G.start({name:me.name.trim()||'Koch',skin:me.skin,...o}); }catch(e){ err(WHY[e?.reason]||'Das hat nicht geklappt. Versuch es noch einmal.'); if(!e?.reason) console.error(e); } busy=false; panel.classList.remove('wartet'); }
function home(){ const s=read('df_world'), e=s?.sys?.economy, has=!!s&&Number.isFinite(s.time), fig=h('div.fig'), dots=h('div.farben',{role:'radiogroup','aria-label':'Figur'}); const ds=()=>{ fill(fig,figure(me.skin)); fill(dots,SKINS.map((k,i)=>h('button.farbe',{type:'button',role:'radio','aria-checked':i===me.skin,'aria-label':k.nm,title:k.nm,class:i===me.skin?'on':'',style:{background:k.shirt},onclick:()=>{ me.skin=i; keep(); ds(); }}))); }; ds();
  const err=h('p.fehler',{role:'alert'});
  fill(panel,h('div.ich',fig,h('div',h('label',h('span','Dein Name'),h('input',{type:'text',maxLength:16,value:me.name,placeholder:'Koch',autocomplete:'nickname',spellcheck:false,oninput:e=>{ me.name=esc(e.target.value,16); keep(); }})),dots)),
    btn(has?[h('span','Weiterspielen'),h('small',`Tag ${1+Math.floor(s.time/DAYLEN)} · Stufe ${levelOf(e?.xp||0)}, ${LEVELS[levelOf(e?.xp||0)].nm} · ${euro(e?.money||0)}`)]:[h('span','Allein spielen'),h('small','Du kannst jederzeit aufhören und später weitermachen')],()=>go({mode:'solo'},t=>err.textContent=t),'big'),
    btn([h('span','Mit Freunden'),h('small','Bis zu vier zusammen, mit Passwort')],online,'big gruen'),err,
    h('div.klein',btn('Einstellungen',()=>sub('Einstellungen',settings.form(G)),'link'),btn(G.TOUCH?'Bedienung':'Tasten',()=>sub(G.TOUCH?'Bedienung':'Tasten',settings.keyHelp(G)),'link'),has?btn('Neu anfangen',fresh,'link'):null)); }
const sub=(t,...k)=>fill(panel,h('h2',t),h('div.scroll',k),h('div.foot',btn('Zurück',home,'plain')));
function online(){ const err=h('p.fehler',{role:'alert'}), pw=h('input',{type:'password',value:me.pw||'',maxLength:64,autocomplete:'current-password',placeholder:'Passwort'}), send=()=>{ me.pw=pw.value; if(!me.pw){ err.textContent='Gib das Passwort ein.'; return pw.focus(); } err.textContent=''; go({mode:'online',pw:me.pw},t=>{ err.textContent=t; pw.select(); }); };
  fill(panel,h('h2','Mit Freunden'),h('form',{onsubmit:e=>{ e.preventDefault(); send(); }},h('p.note','Alle mit demselben Passwort spielen in derselben Welt. Sie bleibt erhalten, auch wenn niemand da ist.'),h('label',h('span','Passwort'),pw),err,h('div.foot',btn('Beitreten',()=>{},'big',{type:'submit'}),btn('Zurück',home,'plain')))); if(!G.TOUCH) pw.focus(); }
function fresh(){ fill(panel,h('h2','Neu anfangen?'),h('p.note','Deine Welt, dein Rucksack und dein Geld aus dem Spiel allein werden gelöscht. Das Spiel mit Freunden bleibt.'),h('div.foot',btn('Löschen und neu anfangen',()=>{ wipeSolo(); go({mode:'solo'},()=>home()); },'big rot'),btn('Zurück',home,'plain'))); }
// Kamerafahrt um den Festplatz, solange das Startbild steht
let a=.6; export function update(G,dt){ if(!on||G.running||!G.world||!G.camera) return; a+=dt*(G.settings.ruhig?0:.025); const f=G.world.poi.fest, y=G.world.poi.spawn.y; G.camera.position.set(Math.cos(a)*27+f.x,y+11,Math.sin(a)*27+f.z); G.camera.lookAt(f.x,y+2,f.z); G.camera.updateMatrixWorld(); }
// Hinter dem Startbild steht schon die eigene Welt, so wie man sie verlassen hat.
function preview(){ if(G.running) return; const s=read('df_world'); G.time=.2*DAYLEN; G.world=new World(Number.isInteger(s?.seed)?s.seed:20261225); try{ G.world.importEdits(s?.edits); }catch(e){ G.world=new World(20261225); } G.emit('world',{again:false,sys:{}}); }
