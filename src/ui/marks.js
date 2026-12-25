/* Zeichen in der Welt, als Bildschirmpunkt mit Entfernung; ausserhalb des Bildes am Rand mit Pfeil.
   G.marks.set(id,{x,y,z,el|ic|gl,label,col,near}) · del(id) · all()   near: ab dieser Naehe ausblenden */
import {h,icon,gl,fill} from './dom.js';
const L=new Map(); let root,V;
export function init(G){ root=h('div#marks',{'aria-hidden':'true'}); G.hudRoot.append(root);
  G.marks={all:()=>L,del(id){ const m=L.get(id); if(m){ m.e.remove(); L.delete(id); } },set(id,o){ let m=L.get(id); const sig=(o.ic||'')+(o.gl||'')+(o.label||'')+(o.col||'');
    if(!m){ m={e:h('div.mark')}; L.set(id,m); root.append(m.e); } if(m.sig!==sig){ m.sig=sig; fill(m.e,h('i.ptr'),h('span.dot',o.ic?icon(o.ic):gl(o.gl||'pin','#2a1820')),h('span.mtxt',o.label?h('b',o.label):null,h('small'))); m.e.style.setProperty('--c',o.col||'#ffb14d'); m.d=m.e.querySelector('small'); m.ptr=m.e.firstChild; } Object.assign(m,o); return m; }};
  G.listen('stop',()=>{ for(const id of [...L.keys()]) G.marks.del(id); }); }
export function update(G){ if(!G.running||!G.camera||!L.size) return; V||(V=new G.THREE.Vector3()); const W=innerWidth,H=innerHeight,p=G.player, pad=G.TOUCH?30:38;
  for(const m of L.values()){ const dist=Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z); if(m.until&&performance.now()>m.until){ G.marks.del([...L].find(e=>e[1]===m)[0]); continue; }
    if(m.near&&dist<m.near||G.ui.isOpen()){ m.e.style.display='none'; continue; } m.e.style.display='';
    V.set(m.x,m.y,m.z).applyMatrix4(G.camera.matrixWorldInverse); const back=V.z>0; V.applyMatrix4(G.camera.projectionMatrix); let x=V.x,y=V.y; if(back){ x=-x; y=-y; if(Math.abs(y)<.6) y=-.9; }
    let out=back||Math.abs(x)>.94||Math.abs(y)>.86; if(out){ const k=1/Math.max(Math.abs(x)/.94,Math.abs(y)/.72,.001); x*=k; y*=k; }
    let sx=(x*.5+.5)*W, sy=(-y*.5+.5)*H; sx=Math.max(pad,Math.min(W-pad,sx)); sy=Math.max(64,Math.min(H-120,sy));
    m.e.style.transform=`translate(${sx|0}px,${sy|0}px)`; m.e.classList.toggle('out',out); if(out) m.ptr.style.transform=`rotate(${Math.atan2(x*W,y*H)}rad)`;
    const t=dist<1000?Math.round(dist)+' m':''; if(m._t!==t){ m._t=t; m.d.textContent=t; } } }
