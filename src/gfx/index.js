/* Grafik. Haengt an G: scene, camera, renderer, gfx. */
import * as THREE from '../../vendor/three.module.min.js';
import {U} from './glsl.js';
import * as env from './env.js';
import * as terrain from './terrain.js';
import {ITEMS} from '../../shared/data/items.js';
let G;
export function init(g){ G=g; const T=THREE; const R=G.renderer=new T.WebGLRenderer({antialias:!G.TOUCH,powerPreference:'high-performance'}); document.body.prepend(R.domElement); R.toneMapping=T.NeutralToneMapping; R.toneMappingExposure=1.05;
  G.scene=new T.Scene(); G.camera=new T.PerspectiveCamera(74,1,.09,1100); G.scene.add(G.camera);
  const rs=()=>{ R.setSize(innerWidth,innerHeight); G.camera.aspect=innerWidth/innerHeight; G.camera.updateProjectionMatrix(); }; addEventListener('resize',rs); rs();
  const nop=()=>{}; G.gfx={icon:id=>{ const c=document.createElement('canvas'); c.width=c.height=32; const x=c.getContext('2d'); x.font='24px serif'; x.fillText(ITEMS[id]?.ic||'?',2,25); return c.toDataURL(); },itemMesh:()=>new T.Mesh(new T.BoxGeometry(.6,.6,.6),new T.MeshLambertMaterial({color:0xffaa55})),tile:()=>null,fx:nop,shake:nop,crack:nop,outline:nop,trip:nop,hand:{swing:nop,use:nop},quality:'hoch',fancy:2,radius:12,view:1,stats:terrain.stats};
  env.init(G); terrain.init(G); }
export function update(g,dt){ env.update(G,dt); U.uCam.value.copy(G.camera.position); terrain.update(G,dt); }
export function render(){ G.renderer.setClearColor(U.uHor.value); G.renderer.render(G.scene,G.camera); }
