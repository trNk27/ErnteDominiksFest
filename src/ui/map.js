/* Karte (M) und Reisen zwischen Wegsteinen. Gemalt wird nur, wo jemand schon war: je Bild
   hoechstens ein Chunk, ein Bildpunkt je Block-Paar. Bild und Merker liegen im Browser. */
import {h,fill,btn,gl,iconUrl,esc,nm} from './dom.js';
import {HALF,CS,SEA,BIOMES} from '../../shared/world.js';
import {BLOCKS} from '../../shared/data/blocks.js';
import {MOBS} from '../../shared/data/mobs.js';
import {read,write} from '../core/save.js';
const N=HALF, S=2;                              // Kantenlaenge in Bildpunkten (2 Bloecke je Punkt)
const COL={grass:'#6fae45',dirt:'#8a6440',stone:'#8f8d8a',sand:'#e6d392',snow:'#eef4f7',gravel:'#a29b93',mud:'#5d5238',ice:'#b3daf0',ash:'#5a5352',basalt:'#45414a',magma:'#c9512a',sandstone:'#d9bd7c',water:'#3f86c9',lava:'#f0711f',log:'#6b4a2c',leaf:'#4b8a35',pinelog:'#5a3f2a',needle:'#3a6b45',cherrylog:'#6b4038',blossom:'#efa7c2',deadlog:'#7a6a58',cactus:'#4f8f3c',plank:'#c39555',brick:'#a85b45',roof:'#b8432f',path:'#b9ab94',farm:'#6d4a2e',redwood:'#c23b28',paper:'#f3ead6',awning:'#e0452f',counter:'#c98f4e',glass:'#cfe8f0'};
let G,cv,cx,done,q=[],t=0,pins=[],dirty=false;
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const RGB=BLOCKS.map(b=>COL[b.id]?rgb(COL[b.id]):null);
function top(x,z){ const w=G.world; let y=w.surfaceY(x,z), n=0; for(let k=y+1;k>=y-1;k--){ n=w.get(x,k,z); if(n&&RGB[n]) break; } if(y<=SEA+1&&BLOCKS[w.get(x,SEA,z)].id==='water'||BLOCKS[w.get(x,y,z)].id==='water') return [rgb(COL.water),SEA]; for(let k=y-1;(!n||!RGB[n])&&k>y-5;k--) n=w.get(x,k,z); return [RGB[n]||[111,174,69],y]; }
function paint(cxk,czk){ const im=cx.createImageData(CS/S,CS/S); for(let j=0;j<CS/S;j++) for(let i=0;i<CS/S;i++){ const X=cxk*CS+i*S,Z=czk*CS+j*S,[c,y]=top(X,Z), y2=G.world.surfaceY(X,Math.max(-HALF,Z-S)), f=c===RGB[14]?1:Math.max(.72,Math.min(1.25,1+(y-SEA)*.006+(y>y2?.09:y<y2?-.12:0))), o=(j*CS/S+i)*4; im.data[o]=c[0]*f; im.data[o+1]=c[1]*f; im.data[o+2]=c[2]*f; im.data[o+3]=255; } cx.putImageData(im,(cxk*CS+HALF)/S,(czk*CS+HALF)/S); dirty=true; }
const mk=()=>'df_map_'+G.modeKey;
function save(){ if(!dirty||!G.modeKey||!G.running) return; dirty=false; write(mk(),{img:cv.toDataURL(),done:[...done],pins}); }
export function init(g){ G=g; cv=h('canvas',{width:N,height:N}); cx=cv.getContext('2d'); done=new Set();
  G.listen('start',()=>{ cx.clearRect(0,0,N,N); q=[]; done=new Set(); const d=read(mk(),{}); pins=(Array.isArray(d.pins)?d.pins:[]).filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)).slice(0,20); if(typeof d.img==='string'&&d.img.startsWith('data:image/png')&&Array.isArray(d.done)){ const i=new Image(); i.onload=()=>{ cx.globalCompositeOperation='destination-over'; cx.drawImage(i,0,0); cx.globalCompositeOperation='source-over'; }; i.src=d.img; done=new Set(d.done); } showPins(); });
  G.listen('save',save); G.listen('stop',save); setInterval(()=>save(),30000);
  G.listen('ways',({id})=>{ const w=id&&G.world?.poi.waystones.find(w=>w.id===id); if(w&&id!=='fest') G.hud.big(w.nm,[],'Wegstein entdeckt. Ihr könnt jetzt hierher reisen.'); });
  G.blockUse.way={hint:'Reisen',open:()=>G.ui.open('map',{reise:true})};
  G.ui.define('map',{titel:'Karte',cls:'wide karte',build(w){ const reise=!!w.data.reise; if(reise) w.title('Wohin reisen?'); const out=h('canvas'), box=h('div.kfeld',out), info=h('p.note'); let z=reise?1:2, ox=reise?0:G.player.x, oz=reise?0:G.player.z, drag=null, hot=[];
    fill(w.body,box,h('div.leiste',btn('+',()=>{ z=Math.min(5,z*1.4); },'sq',{'aria-label':'Größer'}),btn('−',()=>{ z=Math.max(.8,z/1.4); },'sq',{'aria-label':'Kleiner'}),btn('Zu mir',()=>{ ox=G.player.x; oz=G.player.z; z=Math.max(z,2); },'plain'),info));
    info.textContent=reise?'Wähle einen entdeckten Wegstein.':G.TOUCH?'Ziehen verschiebt. Tippen setzt oder löscht eine Markierung.':'Ziehen verschiebt, Mausrad vergrößert, Klick setzt oder löscht eine Markierung.';
    const go=o=>{ G.ui.close(); G.player.teleport(o.x+.5,o.y+.1,o.z+1.8); G.hud.big(o.nm,[],''); G.sfx?.('reise',{vol:.7}); G.emit('reise',{id:o.id}); };
    if(reise) w.body.append(h('div.wahl',(G.world.poi.waystones||[]).filter(o=>G.team.ways.has(o.id)).map(o=>btn(o.nm,()=>go(o),'plain'))));
    const at=e=>{ const r=out.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
    out.onpointerdown=e=>{ drag={x:e.clientX,y:e.clientY,ox,oz,m:0}; out.setPointerCapture(e.pointerId); }; out.onpointermove=e=>{ if(!drag) return; const k=z*out.clientHeight/(HALF*2); drag.m=Math.max(drag.m,Math.hypot(e.clientX-drag.x,e.clientY-drag.y)); if(drag.m>5){ ox=drag.ox-(e.clientX-drag.x)/k; oz=drag.oz-(e.clientY-drag.y)/k; } };
    out.onpointerup=e=>{ const d=drag; drag=null; if(!d||d.m>5) return; const [mx,my]=at(e), h0=hot.filter(o=>Math.hypot(o.sx-mx,o.sy-my)<20)[0]; if(reise) return h0?.way&&go(h0.way); if(h0?.pin){ pins.splice(pins.indexOf(h0.pin),1); } else if(pins.length<20){ const k=z*out.clientHeight/(HALF*2); pins.push({x:Math.round(ox+(mx-out.clientWidth/2)/k),z:Math.round(oz+(my-out.clientHeight/2)/k)}); } dirty=true; showPins(); };
    out.onwheel=e=>{ e.preventDefault(); z=Math.max(.8,Math.min(5,z*(e.deltaY<0?1.15:.87))); };
    const im={}; const ic=k=>{ if(!im[k]){ im[k]=new Image(); im[k].src=k; } return im[k]; };
    w.tick(()=>{ const W=out.clientWidth,H=out.clientHeight,r=Math.min(2,devicePixelRatio||1); if(!W) return; if(out.width!==Math.round(W*r)||out.height!==Math.round(H*r)){ out.width=Math.round(W*r); out.height=Math.round(H*r); } const x=out.getContext('2d'); x.setTransform(r,0,0,r,0,0); x.imageSmoothingEnabled=false; const k=z*H/(HALF*2); ox=Math.max(-HALF,Math.min(HALF,ox)); oz=Math.max(-HALF,Math.min(HALF,oz)); const X=v=>W/2+(v-ox)*k, Y=v=>H/2+(v-oz)*k;
      x.fillStyle='#e9d3a4'; x.fillRect(0,0,W,H); x.strokeStyle='#dcc08a'; x.lineWidth=1; for(let i=-HALF;i<=HALF;i+=64){ x.beginPath(); x.moveTo(X(i),Y(-HALF)); x.lineTo(X(i),Y(HALF)); x.moveTo(X(-HALF),Y(i)); x.lineTo(X(HALF),Y(i)); x.stroke(); }
      x.drawImage(cv,X(-HALF),Y(-HALF),HALF*2*k,HALF*2*k); x.strokeStyle='#8a5a34'; x.lineWidth=3; x.strokeRect(X(-HALF),Y(-HALF),HALF*2*k,HALF*2*k); hot=[]; x.textAlign='center'; const seen=(a,b)=>done.has(ckey(Math.floor(a)>>4,Math.floor(b)>>4));
      const label=(t,a,b,c='#2a1820',sz=13)=>{ x.font=`700 ${sz}px system-ui,sans-serif`; x.lineWidth=4; x.strokeStyle='rgba(255,243,217,.92)'; x.lineJoin='round'; x.strokeText(t,X(a),Y(b)); x.fillStyle=c; x.fillText(t,X(a),Y(b)); };
      const dot=(a,b,c,R=7,sh)=>{ x.fillStyle='#2a1820'; x.beginPath(); if(sh){ x.moveTo(X(a),Y(b)-R-3); x.lineTo(X(a)+R+3,Y(b)); x.lineTo(X(a),Y(b)+R+3); x.lineTo(X(a)-R-3,Y(b)); } else x.arc(X(a),Y(b),R+2,0,7); x.fill(); x.fillStyle=c; x.beginPath(); if(sh){ x.moveTo(X(a),Y(b)-R); x.lineTo(X(a)+R,Y(b)); x.lineTo(X(a),Y(b)+R); x.lineTo(X(a)-R,Y(b)); } else x.arc(X(a),Y(b),R,0,7); x.fill(); };
      for(const [b,a,c] of [['schnee',0,-190],['wueste',190,0],['sumpf',0,190],['glut',-190,0]]) if(!seen(a,c)) label(BIOMES[b].nm,a,c-10,'#8a5a34',14);
      const P=G.world.poi; for(const v of P.villages||[]) if(seen(v.x,v.z)||z<0){ dot(v.x,v.z,'#f3c26b',6); label(v.nm||'Dorf',v.x,v.z-14/k); } for(const b of P.bosses||[]) if(seen(b.x,b.z)){ dot(b.x,b.z,'#e0452f',8,1); label(MOBS[b.kind]?.nm||'Boss',b.x,b.z-16/k,'#a52c1c'); } if(P.shrine&&seen(P.shrine.x,P.shrine.z)) { dot(P.shrine.x,P.shrine.z,'#c06be0',7,1); label('Pagode',P.shrine.x,P.shrine.z-14/k); }
      dot(P.manni.x,P.manni.z,'#ff9b36',5); for(const o of P.waystones||[]) if(G.team.ways.has(o.id)){ dot(o.x,o.z,'#6fd6e8',7,1); if(!(P.villages||[]).some(v=>v.nm===o.nm&&(seen(v.x,v.z)||z<0))) label(o.nm,o.x,o.z+24/k); hot.push({sx:X(o.x),sy:Y(o.z),way:o}); }
      for(const p of pins){ x.drawImage(ic(glUrl('pin','#e0452f')),X(p.x)-10,Y(p.z)-20,20,20); hot.push({sx:X(p.x),sy:Y(p.z)-10,pin:p}); } const tq=G.marks.all().get('quest'); if(tq){ dot(tq.x,tq.z,'#ffd257',6,1); }
      for(const o of G.players.values()){ dot(o.x,o.z,'#7fd0ff',6); label(esc(o.name,16),o.x,o.z-12/k,'#1f5a7a'); } x.save(); x.translate(X(G.player.x),Y(G.player.z)); x.rotate(-G.player.yaw); x.fillStyle='#2a1820'; x.beginPath(); x.moveTo(0,-15); x.lineTo(11,11); x.lineTo(0,5); x.lineTo(-11,11); x.fill(); x.fillStyle='#ffffff'; x.beginPath(); x.moveTo(0,-10); x.lineTo(7,7); x.lineTo(0,3); x.lineTo(-7,7); x.fill(); x.restore(); }); }});
}
import {glyph as glUrl} from './glyphs.js';
const ckey=(a,b)=>(a+64)*1024+(b+64);
function showPins(){ for(const id of [...G.marks.all().keys()]) if(id.startsWith('pin')) G.marks.del(id); pins.forEach((p,i)=>G.marks.set('pin'+i,{x:p.x+.5,y:(G.world?.surfaceY(p.x,p.z)||SEA)+2,z:p.z+.5,gl:'flag',col:'#e0452f',near:4})); }
let li=-1; export function update(g,dt){ if(!G.running||!G.world) return; const p=G.player,a=Math.floor(p.x)>>4,b=Math.floor(p.z)>>4,k=ckey(a,b); if(k!==li){ li=k; q=[]; for(let r=0;r<=3;r++) for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++) if(Math.max(Math.abs(i),Math.abs(j))===r&&i*i+j*j<=12&&Math.abs((a+i)*CS+8)<HALF&&Math.abs((b+j)*CS+8)<HALF&&(r<2||!done.has(ckey(a+i,b+j)))) q.push([a+i,b+j]); }
  if((t+=dt)>.12&&q.length){ t=0; const c=q.shift(); if(!G.world.chunks||G.world.chunks.has(ckey(...c))||q.length<6){ paint(...c); done.add(ckey(...c)); } else q.push(c); } }
