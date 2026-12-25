/* Baukasten fuer Klötzchenfiguren. Eine Figur = ein SkinnedMesh (ein Zeichenaufruf), Glieder sind Knochen,
   die Haut wird Pixel fuer Pixel gemalt. Masse in 1/16 Block, Blick nach -z, Boden y=0. */
import {atlas,slot} from './faces.js';
const hash=(a,b,c)=>{ let h=(a*374761393+b*668265263+c*2147483647)|0; h=Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296; };
export const shade=(c,f)=>{ const n=parseInt(c.slice(1),16), g=s=>Math.max(0,Math.min(255,Math.round((n>>s&255)*f))); return '#'+((1<<24)|(g(16)<<16)|(g(8)<<8)|g(0)).toString(16).slice(1); };
const DIR={f:[0,0,-1],b:[0,0,1],l:[-1,0,0],r:[1,0,0],t:[0,1,0],u:[0,-1,0]};
export class Builder{
  constructor(){ this.bones=[{n:'root',p:-1,at:[0,0,0]}]; this.ix={root:0}; this.q=[]; this.seed=1; this.tag=0; }
  bone(n,p,x,y,z){ this.ix[n]=this.bones.length; this.bones.push({n,p:this.ix[p],at:[x,y,z]}); return this; }
  /* Quader: Mitte x/z, Unterkante y. o: Farbe oder {c, f,b,l,r,t,u: Maler(P)|Farbe, rot:[x,y,z], glow, flat, skip:'tu'} */
  box(b,x,y,z,w,h,d,o='#ffffff'){ if(typeof o==='string') o={c:o};
    const H=[w/2,h/2,d/2], C=[x,y+h/2,z], rot=o.rot; let R=v=>v;
    if(rot){ const [a,e,c]=rot,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(e),sb=Math.sin(e),cc=Math.cos(c),sc=Math.sin(c); R=([X,Y,Z])=>{ let y1=Y*ca-Z*sa,z1=Y*sa+Z*ca; let x2=X*cb+z1*sb,z2=-X*sb+z1*cb; return [x2*cc-y1*sc,x2*sc+y1*cc,z2]; }; }
    for(const k in DIR){ if(o.skip?.includes(k)) continue; const n=DIR[k], [ux,uy,uz,vx,vy,vz,fw,fh]=k==='f'?[-1,0,0,0,1,0,w,h]:k==='b'?[1,0,0,0,1,0,w,h]:k==='l'?[0,0,1,0,1,0,d,h]:k==='r'?[0,0,-1,0,1,0,d,h]:k==='t'?[-1,0,0,0,0,1,w,d]:[-1,0,0,0,0,-1,w,d];
      const P=[]; for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ const v=R([n[0]*H[0]+ux*s*fw/2+vx*t*fh/2,n[1]*H[1]+uy*s*fw/2+vy*t*fh/2,n[2]*H[2]+uz*s*fw/2+vz*t*fh/2]); P.push([C[0]+v[0],C[1]+v[1],C[2]+v[2]]); }
      this.q.push({b:this.ix[b],P,N:R(n),w:Math.max(1,Math.round(fw*(o.res||1))),h:Math.max(1,Math.round(fh*(o.res||1))),o,k,seed:this.seed++}); }
    return this; }
  // Gesicht vom Foto: eine Flaeche nach vorn aus der gemeinsamen Gesichtertextur (faces.js)
  face(b,who,x,y,z,w,h){ this.q.push({b:this.ix[b],P:[[x+w/2,y,z],[x-w/2,y,z],[x-w/2,y+h,z],[x+w/2,y+h,z]],N:[0,0,-1],who}); return this; }
  mirror(f){ f(1); f(-1); return this; }
  build(T){
    const W=256; let x=0,y=0,row=0; const l=this.q.filter(q=>!q.who).sort((a,b)=>b.h-a.h||b.w-a.w); for(const q of l){ if(x+q.w+1>W){ x=0; y+=row+1; row=0; } q.x=x; q.y=y; x+=q.w+1; row=Math.max(row,q.h); }
    let H=32; while(H<y+row+1) H*=2; const mk=()=>{ const c=document.createElement('canvas'); c.width=W; c.height=H; return c.getContext('2d'); }, c=mk(), g=mk(); g.fillStyle='#000'; g.fillRect(0,0,W,H);
    for(const q of l) this.paint(c,g,q);
    const pos=[],nor=[],uv=[],si=[],sw=[],id=[],fa=[]; let n=0,R=0; const S=1/16;
    for(const q of this.q){ const {u0,u1,v0,v1}=q.who?slot(q.who):{u0:(q.x+.02)/W,u1:(q.x+q.w-.02)/W,v0:1-(q.y+q.h-.02)/H,v1:1-(q.y+.02)/H}; for(const [i,[u,v]] of [[u0,v0],[u1,v0],[u1,v1],[u0,v1]].entries()){ const p=q.P[i]; pos.push(p[0]*S,p[1]*S,p[2]*S); nor.push(...q.N); uv.push(u,v); si.push(q.b,0,0,0); sw.push(1,0,0,0); fa.push(q.who?1:0); R=Math.max(R,Math.hypot(...p)*S); } id.push(n,n+1,n+2,n,n+2,n+3); n+=4; }
    const G=new T.BufferGeometry(); G.setIndex(id); for(const [a,v,s] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['skinWeight',sw,4],['aFace',fa,1]]) G.setAttribute(a,new T.Float32BufferAttribute(v,s)); G.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));
    const tex=x=>{ const t=new T.CanvasTexture(x.canvas); t.magFilter=T.NearestFilter; t.minFilter=T.NearestFilter; t.generateMipmaps=false; t.colorSpace=T.SRGBColorSpace; return t; };
    G.boundingSphere=new T.Sphere(new T.Vector3(0,R*.4,0),R*1.25+.4);
    return {geo:G,map:tex(c),glow:tex(g),bones:this.bones,R,face:this.q.some(q=>q.who)?atlas(T):null};
  }
  paint(c,g,q){ const {x,y,w,h,o,k,seed}=q, side=o[k], base=typeof side==='string'?side:o.c||'#ffffff', nz=o.n??.07, n=parseInt(base.slice(1),16), img=c.createImageData(w,h);
    const dark=k==='u'?.72:k==='t'?1.05:k==='l'||k==='r'?.94:1;
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const f=dark*(1+(hash(i,j,seed)-.5)*2*nz)*(o.flat?1:1-(j/h)*.1)*((!o.flat&&w>3&&h>3&&(i===0||i===w-1||j===h-1))?.93:1), a=(j*w+i)*4; img.data[a]=Math.min(255,(n>>16&255)*f); img.data[a+1]=Math.min(255,(n>>8&255)*f); img.data[a+2]=Math.min(255,(n&255)*f); img.data[a+3]=255; }
    c.putImageData(img,x,y); if(o.glow){ g.fillStyle=o.glow===true?base:o.glow; g.fillRect(x,y,w,h); }
    const P={w,h,k,c:base,r:(a,b,e,f,col)=>{ const X=Math.max(0,a),Y=Math.max(0,b),A=Math.min(w,a+e),B=Math.min(h,b+f); if(A>X&&B>Y){ c.fillStyle=col; c.fillRect(x+X,y+Y,A-X,B-Y); } return P; },
      g:(a,b,e,f,col,gl=col)=>{ P.r(a,b,e,f,col); const X=Math.max(0,a),Y=Math.max(0,b),A=Math.min(w,a+e),B=Math.min(h,b+f); if(A>X&&B>Y){ g.fillStyle=gl; g.fillRect(x+X,y+Y,A-X,B-Y); } return P; },
      no:(a,b,e,f)=>{ c.clearRect(x+a,y+b,e,f); return P; },
      dots:(col,p,s=1)=>{ for(let j=0;j<h;j++) for(let i=0;i<w;i++) if(hash(i,j,seed+99*s)<p) P.r(i,j,1,1,col); return P; },
      art:(ax,ay,rows,pal)=>{ rows.forEach((r,j)=>[...r].forEach((ch,i)=>{ const v=pal[ch]; if(!v) return; if(v[0]==='*') P.g(ax+i,ay+j,1,1,v.slice(1)); else P.r(ax+i,ay+j,1,1,v); })); return P; }};
    if(typeof side==='function') side(P); if(o.all) o.all(P);
  }
}
/* Material mit drei Reglern: uLit (Fackelschein), uFlash (Treffer), Glut ueber emissiveMap.
   Fotogesichter kommen aus einer eigenen Textur, blitzen nicht mit und bleiben im Schatten lesbar. */
let blank;
export function skinMat(T,a,{alpha=1}={}){
  const m=new T.MeshLambertMaterial({map:a.map,emissiveMap:a.glow,emissive:0xffffff,emissiveIntensity:.35,transparent:alpha<1,opacity:alpha,alphaTest:alpha<1?0:.5});
  const u=m.userData={uLit:{value:new T.Color(0,0,0)},uFlash:{value:new T.Vector4(1,.25,.2,0)},uFace:{value:a.face||(blank||=new T.DataTexture(new Uint8Array(4),1,1))}};
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uLit:u.uLit,uFlash:u.uFlash,uFace:u.uFace}); s.vertexShader='attribute float aFace; varying float vFace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFace=aFace;');
    s.fragmentShader='uniform vec3 uLit; uniform vec4 uFlash; uniform sampler2D uFace; varying float vFace;\n'+s.fragmentShader.replace('#include <map_fragment>','vec4 foto=texture2D(uFace,vMapUv); vec4 haut=texture2D(map,vMapUv); diffuseColor*=vFace>.5?foto:haut;')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=vFace>.5?vec3(0.):texture2D(emissiveMap,vEmissiveMapUv).rgb; totalEmissiveRadiance+=diffuseColor.rgb*(vFace>.5?vec3(max(uLit.r,.3)):uLit);').replace('#include <opaque_fragment>','if(vFace<.5) outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey=()=>'fest-skin2'; return m;
}
export function instance(T,a,opt){
  const mat=skinMat(T,a,opt), bones=a.bones.map(()=>new T.Bone()), b={}; a.bones.forEach((d,i)=>{ const p=d.p>=0?a.bones[d.p].at:[0,0,0]; bones[i].position.set((d.at[0]-p[0])/16,(d.at[1]-p[1])/16,(d.at[2]-p[2])/16); bones[i].userData.o=bones[i].position.clone(); if(d.p>=0) bones[d.p].add(bones[i]); b[d.n]=bones[i]; });
  const inv=a.bones.map(d=>new T.Matrix4().makeTranslation(-d.at[0]/16,-d.at[1]/16,-d.at[2]/16)), mesh=new T.SkinnedMesh(a.geo,mat), root=new T.Group(); mesh.add(bones[0]); mesh.bind(new T.Skeleton(bones,inv),new T.Matrix4()); mesh.boundingSphere=a.geo.boundingSphere; mesh.castShadow=true; root.add(mesh);
  return {root,mesh,b,mat,u:mat.userData,R:a.R,dispose(){ mesh.skeleton.dispose(); mat.dispose(); root.removeFromParent(); }};
}
