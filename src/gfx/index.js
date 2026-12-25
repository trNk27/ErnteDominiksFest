/* GERUEST Grafik. Haengt an G: scene, camera, renderer, gfx. Muss anbieten:
   G.gfx.icon(id)      -> data-URL eines Bildchens fuer jeden Gegenstand (auch 'block:<id>')
   G.gfx.itemMesh(id)  -> THREE.Object3D fuer Hand, liegende Gegenstaende (etwa 1 Einheit gross)
   G.gfx.tile(blockId) -> THREE.Texture · G.gfx.fx(kind,x,y,z,opt) Partikel · G.gfx.shake(st) · G.gfx.crack(cell|null,frac) · G.gfx.outline(cell|null)
   G.gfx.hand.swing()/use() · G.gfx.quality 'niedrig'|'mittel'|'hoch' · G.gfx.trip(0..1) */
import {BLOCKS} from '../../shared/data/blocks.js';
import {H,CS} from '../../shared/world.js';
import {ITEMS} from '../../shared/data/items.js';
const COL={grass:0x5da63c,dirt:0x7a5633,stone:0x888888,water:0x3a6fd0,sand:0xe0cf90};
let G,meshes=new Map();
export function init(g){ G=g; const T=G.THREE;
  G.renderer=new T.WebGLRenderer({antialias:true}); document.body.prepend(G.renderer.domElement);
  G.scene=new T.Scene(); G.scene.background=new T.Color(0x9fd0e8); G.scene.fog=new T.Fog(0x9fd0e8,40,110);
  G.camera=new T.PerspectiveCamera(74,1,.08,500); G.scene.add(G.camera,new T.HemisphereLight(0xffffff,0x667755,2.4));
  const rs=()=>{ G.renderer.setSize(innerWidth,innerHeight); G.camera.aspect=innerWidth/innerHeight; G.camera.updateProjectionMatrix(); }; addEventListener('resize',rs); rs();
  const nop=()=>{};
  G.gfx={icon:id=>{ const c=document.createElement('canvas'); c.width=c.height=32; const x=c.getContext('2d'); x.font='24px serif'; x.fillText(ITEMS[id]?.ic||'?',2,25); return c.toDataURL(); },
    itemMesh:()=>new T.Mesh(new T.BoxGeometry(.6,.6,.6),new T.MeshLambertMaterial({color:0xffaa55})),tile:()=>null,fx:nop,shake:nop,crack:nop,outline:nop,trip:nop,hand:{swing:nop,use:nop},quality:'hoch'};
  G.listen('world',()=>{ for(const m of meshes.values()) if(m) G.scene.remove(m); meshes.clear(); G.world.listeners.add((x,y,z)=>{ for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){ const k=((x+a)>>4)+','+((z+b)>>4),m=meshes.get(k); if(m!==undefined){ if(m) G.scene.remove(m); meshes.delete(k); } } }); });
}
function build(cx,cz){ const T=G.THREE,p=[],c=[],n=[],w=G.world,co=new T.Color();
  const F=[[0,1,0,[0,1,0, 0,1,1, 1,1,1, 1,1,0]],[1,0,0,[1,0,0, 1,1,0, 1,1,1, 1,0,1]],[-1,0,0,[0,0,1, 0,1,1, 0,1,0, 0,0,0]],[0,0,1,[1,0,1, 1,1,1, 0,1,1, 0,0,1]],[0,0,-1,[0,0,0, 0,1,0, 1,1,0, 1,0,0]]];
  for(let y=1;y<H;y++) for(let i=0;i<256;i++){ const x=cx*CS+(i&15),z=cz*CS+(i>>4),b=w.get(x,y,z); if(!b) continue; co.set(COL[BLOCKS[b].id]??(b*2654435>>>0&0xffffff));
    for(const [a,d,e,q] of F) if(!w.opaque(x+a,y+d,z+e)) for(const k of [0,1,2,0,2,3]){ p.push(x+q[k*3],y+q[k*3+1],z+q[k*3+2]); n.push(a,d,e); c.push(co.r,co.g,co.b); } }
  if(!p.length) return null; const g=new T.BufferGeometry(); for(const [s,a] of [['position',p],['normal',n],['color',c]]) g.setAttribute(s,new T.Float32BufferAttribute(a,3));
  const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true})); G.scene.add(m); return m; }
export function update(g,dt){ if(!G.world||!G.player) return; const cx=Math.floor(G.player.x)>>4,cz=Math.floor(G.player.z)>>4; let n=0;
  for(let r=0;r<=6&&n<3;r++) for(let a=-r;a<=r&&n<3;a++) for(let b=-r;b<=r&&n<3;b++){ const k=(cx+a)+','+(cz+b); if(!meshes.has(k)){ meshes.set(k,build(cx+a,cz+b)); n++; } } }
export function render(){ G.renderer.render(G.scene,G.camera); }
