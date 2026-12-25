/* Risse am Block, Umriss des angesehenen Blocks. */
import * as THREE from '../../vendor/three.module.min.js';
import {paintTile} from './tiles.js';
import {BLOCKS} from '../../shared/data/blocks.js';
let G,box,cm,tx=[],line;
// Hoehe und Rand der Sondergestalten, damit der Umriss passt
const S={pot:[.94,.06],chest:[.88,.06],bed:[.56,0],stool:[.56,.19],table:[1,0],torch:[.8,.36],lantern:[.88,.25],firebowl:[.6,.06],fence:[1,.3],lilypad:[.08,.03],fruit:[1,.12],barrel:[1,.03],carpet:[.1,0]};
export function init(g){ G=g; for(let i=0;i<8;i++){ const p=paintTile('crack'+i), c=document.createElement('canvas'); c.width=c.height=16; c.getContext('2d').putImageData(new ImageData(p.d,16,16),0,0); const t=new THREE.CanvasTexture(c); t.magFilter=THREE.NearestFilter; t.colorSpace=THREE.SRGBColorSpace; tx.push(t); }
  cm=new THREE.MeshBasicMaterial({map:tx[0],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:false}); box=new THREE.Mesh(new THREE.BoxGeometry(1.004,1.004,1.004),cm); box.visible=false; box.renderOrder=2.2; box.layers.set(1);
  // Umriss aus zwoelf duennen Balken: Linien waeren auf manchen Geraeten nur ein Pixel breit
  const P=[],I=[]; const bar=(a,b)=>{ const o=P.length/3, r=.0085, lo=a.map((v,i)=>Math.min(v,b[i])-r), hi=a.map((v,i)=>Math.max(v,b[i])+r); for(let i=0;i<8;i++) P.push(i&1?hi[0]:lo[0],i&2?hi[1]:lo[1],i&4?hi[2]:lo[2]); for(const q of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]) I.push(o+q[0],o+q[1],o+q[2],o+q[0],o+q[2],o+q[3]); };
  for(const a of [-.5,.5]) for(const b of [-.5,.5]){ bar([-.5,a,b],[.5,a,b]); bar([a,-.5,b],[a,.5,b]); bar([a,b,-.5],[a,b,.5]); } const q=new THREE.BufferGeometry(); q.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); q.setIndex(I);
  line=new THREE.Mesh(q,new THREE.MeshBasicMaterial({color:0x1a120c,transparent:true,opacity:.62,depthWrite:false,fog:false,side:THREE.DoubleSide})); line.visible=false; line.renderOrder=2.3; line.layers.set(1); G.scene.add(box,line); G.listen('world',()=>{ box.visible=line.visible=false; }); }
const fit=(m,c,e)=>{ const n=G.world.get(c.x,c.y,c.z), s=S[BLOCKS[n]?.id]||(BLOCKS[n]?.cross?[.85,.12]:[1,0]), w=1-s[1]*2; m.position.set(Math.floor(c.x)+.5,Math.floor(c.y)+s[0]/2,Math.floor(c.z)+.5); m.scale.set(w+e,s[0]+e,w+e); };
export function crack(c,f=0){ if(!c||f<=0){ if(box) box.visible=false; return; } fit(box,c,0); cm.map=tx[Math.min(7,f*8|0)]; box.visible=true; }
export function outline(c){ if(!c||!G.world){ if(line) line.visible=false; return; } fit(line,c,.004); line.visible=true; }
