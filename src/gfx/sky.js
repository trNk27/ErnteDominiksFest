/* Himmel, Wolken und das Wetter der Gegend (Schnee, Funken, Staub, Gluehwuermchen, Pollen, Blueten). */
import * as THREE from '../../vendor/three.module.min.js';
import {U,SKY,HASH,OUT} from './glsl.js';
import {env} from './env.js';
import {tn} from './px.js';
const S={uMoon:{value:new THREE.Vector3(0,-1,0)},uPhase:{value:0},uAur:{value:0},uBlood:{value:0},uStars:{value:0}};
const SV=`varying vec3 vD; void main(){ vec4 p=inverse(projectionMatrix)*vec4(position.xy,1.,1.); vD=transpose(mat3(viewMatrix))*(p.xyz/p.w); gl_Position=vec4(position.xy,1.,1.); }`;
const SF=`varying vec3 vD; uniform vec3 uMoon; uniform float uPhase,uAur,uBlood,uStars;`+SKY+HASH+`
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.1+3.)*.28+vn(p*4.3+9.)*.22; }
void main(){ vec3 d=normalize(vD); vec3 c=skyCol(d); float up=smoothstep(-.02,.12,d.y);
  // Federwolken, ganz duenn
  if(d.y>.03){ vec2 q=d.xz/(d.y+.22); float f=fbm(q*vec2(1.1,2.6)+uTime*.006); c=mix(c,uHor*1.25+uGlow*.5,smoothstep(.55,.92,f)*.34*smoothstep(.03,.3,d.y)); }
  if(uStars>.01){ vec3 a=abs(d); vec2 g=a.x>a.y&&a.x>a.z?d.yz/a.x:a.y>a.z?d.xz/a.y:d.xy/a.z; float face=a.x>a.y&&a.x>a.z?sign(d.x):a.y>a.z?sign(d.y)*2.:sign(d.z)*3.;
    float band=exp(-pow(dot(d,normalize(vec3(.45,.42,-.79)))*3.4,2.)); c+=vec3(.20,.17,.34)*band*(.25+fbm(d.xz*5.+d.y*3.)*.9)*uStars*.35*up;
    for(int k=0;k<2;k++){ float n=k==0?38.:74.; vec2 p=g*n+face*17.; vec2 i=floor(p),f=fract(p); float h=h12(i+float(k)*31.); if(h>(k==0?.90:.86-band*.14)){ vec2 o=vec2(h12(i+4.),h12(i+8.))*.6+.2; float r=length(f-o); float tw=.65+.35*sin(uTime*(1.+h*3.)+h*90.); vec3 sc=mix(vec3(.7,.82,1.),vec3(1.,.86,.66),h12(i+2.)); c+=sc*smoothstep(k==0?.10:.12,0.,r)*tw*uStars*up*(k==0?1.7:.75); } }
    float sl=floor(uTime/7.),sf=fract(uTime/7.)*7.; if(sf<.7){ vec3 sd=normalize(vec3(h12(vec2(sl,1.))-.5,.35+.3*h12(vec2(sl,2.)),h12(vec2(sl,3.))-.5)), dr=normalize(cross(sd,vec3(h12(vec2(sl,4.))-.5,1.,.3))); vec3 hp=normalize(sd+dr*sf*.55); vec3 rel=d-hp; float al=dot(rel,-dr), ac=length(rel+dr*al); c+=vec3(.9,.95,1.)*smoothstep(.0022,0.,ac)*step(0.,al)*smoothstep(.12,0.,al)*uStars*2.; } }
  // Nordlicht ueber dem Frostkamm
  if(uAur>.01&&d.y>.04){ vec2 q=d.xz/(d.y+.12); float a=0.; for(int i=0;i<5;i++){ float h=float(i)*.12; vec2 p=q*(1.+h*.5); float w=vn(vec2(p.x*.9+uTime*.05,p.y*.35+uTime*.02)); a+=smoothstep(.10,0.,abs(w-.5))*(1.-h)*.36; } c+=mix(vec3(.08,.95,.55),vec3(.45,.25,1.),clamp(d.y*1.5,0.,1.))*a*uAur*smoothstep(.04,.25,d.y)*(1.-smoothstep(.65,.95,d.y))*.75; }
  float sd=dot(d,uSun); c+=(uGlow*2.+uSunCol*2.6)*smoothstep(.99885,.99925,sd)*(1.-uNight)*2.2*smoothstep(-.03,.01,d.y);
  // Mond: 16 Pixel breit gezeichnet, nimmt ab und zu
  float md=dot(d,uMoon), R=.052*(1.+uBlood*.5); if(md>.99&&uNight>.02){ vec3 x=normalize(cross(vec3(0,1,0),uMoon)),y=cross(uMoon,x); vec2 m=vec2(dot(d,x),dot(d,y))/R; vec2 p=(floor(m*8.)+.5)/8.; float r=length(p); if(r<1.){ float cr=vn(p*2.6+5.)*.6+vn(p*6.)*.4; vec3 mc=mix(vec3(.72,.76,.86),vec3(1.,.98,.92),smoothstep(.3,.62,cr)); mc=mix(mc,mc*vec3(1.2,.22,.16),uBlood); float ph=smoothstep(.0,.12,length(p-vec2(uPhase,0.))-.92); c=mix(c,mc*1.55,max(ph,uBlood)*uNight*smoothstep(-.02,.05,d.y)); } }
  c+=mix(vec3(.24,.32,.55),vec3(.9,.08,.05),uBlood)*(pow(max(md,0.),90.)*.5+pow(max(md,0.),12.)*.10)*uNight;
  if(d.y<0.) c=skyCol(normalize(vec3(d.x,.02,d.z)));
  gl_FragColor=vec4(c,1.);`+OUT+`}`;
// ---- Wolken
const CV=`attribute vec4 aS; varying vec3 vW; varying float vL; void main(){ vW=position+modelMatrix[3].xyz; vL=aS.x; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const CF=`varying vec3 vW; varying float vL;`+SKY+`
void main(){ if(vW.y<uClip) discard; vec3 V=vW-uCam; float d=length(V.xz); float a=.86*(1.-smoothstep(330.,640.,d))*smoothstep(4.,26.,length(V)); if(a<.01) discard; vec3 l=mix(uAmbA*.55+uHor*.80,uAmbA*.7+uSunCol*.44+uHor*.34,vL); l+=uGlow*pow(max(dot(normalize(V),uSun),0.),6.)*.7*(1.-uNight); gl_FragColor=vec4(mix(l,skyCol(normalize(vec3(V.x,max(V.y,8.),V.z))),smoothstep(140.,560.,d)*.72),a);`+OUT+`}`;
// ---- Wetter: Teilchen in einem Wuerfel um die Kamera, reine Shaderbewegung
const PV=`attribute vec4 aR; uniform vec3 uCam,uVel; uniform float uTime,uBox,uSize,uSwirl,uH; uniform vec4 uW; varying float vA; varying float vR; varying float vK;
void main(){ vec3 b=vec3(uBox,uBox*.62,uBox); vec3 p=aR.xyz*b+uVel*(uTime+aR.w*9.)+vec3(sin(uTime*(.5+aR.w)+aR.x*40.),sin(uTime*(.4+aR.x)+aR.z*30.)*.6,cos(uTime*(.45+aR.z)+aR.y*50.))*uSwirl; p=mod(p-uCam,b)-b*.5; vec3 w=p+uCam; vec4 mv=viewMatrix*vec4(w,1.); float d=length(mv.xyz); vA=smoothstep(uBox*.5,uBox*.3,d)*smoothstep(.3,1.3,d)*step(aR.w,uW.x); vR=aR.w; vK=uTime*(1.+aR.x*2.)+aR.y*40.; gl_PointSize=min(uSize*(.6+aR.w*.8)*uH/d,64.); gl_Position=projectionMatrix*mv; }`;
const PF=`varying float vA; varying float vR; varying float vK; uniform vec3 uCa,uCb; uniform float uKind; uniform vec3 uAmbA,uSunCol;
void main(){ vec2 q=gl_PointCoord*2.-1.; float a=vA; vec3 c=mix(uCa,uCb,fract(vR*7.)); if(uKind<.5){ a*=smoothstep(1.,.3,length(q))*.9; c*=uAmbA*1.3+uSunCol*.35+.06; } else if(uKind<1.5){ float r=length(q); a*=(smoothstep(.35,.1,r)+smoothstep(1.,.0,r)*.35)*(.55+.45*sin(vK*3.)); } else if(uKind<2.5){ float b=smoothstep(.0,.6,sin(vK*1.1)); float r=length(q); a*=b*(smoothstep(.3,.05,r)+smoothstep(1.,0.,r)*.4); } else { float s=sin(vK*2.),co=cos(vK*2.); vec2 r=vec2(q.x*co-q.y*s,(q.x*s+q.y*co)*(1.5+sin(vK*3.))); if(max(abs(r.x),abs(r.y))>.62) discard; c*=uAmbA*1.1+uSunCol*.6+.05; } if(a<.02) discard; gl_FragColor=vec4(c,a);`+OUT+`}`;
const KIND={ // Farben, Tempo, Groesse, Art (0 weich beleuchtet, 1 Glut, 2 Gluehwurm, 3 Blatt), Wuerfel, Menge, Wirbel
  schnee:{a:[1,1,1],b:[.85,.93,1],v:[1.4,-2.3,.5],s:.075,k:0,box:44,n:1,w:.7}, funken:{a:[4,1.3,.25],b:[3,.55,.12],v:[.7,1.1,.3],s:.075,k:1,box:44,n:.42,w:1.2}, staub:{a:[1,.82,.55],b:[.95,.72,.46],v:[4.5,.12,1.2],s:.05,k:0,box:40,n:.5,w:.8},
  gluehwurm:{a:[1.7,2.6,.5],b:[2.4,2.2,.6],v:[.1,.05,.1],s:.13,k:2,box:46,n:.16,w:2.4}, pollen:{a:[1.2,1.15,.8],b:[1.1,1.2,.95],v:[.35,.06,.2],s:.028,k:0,box:26,n:.28,w:.9}, bluete:{a:[1,.62,.78],b:[1,.80,.88],v:[1,-.8,.45],s:.085,k:3,box:40,n:.26,w:1.4}, sporen:{a:[.5,1.8,1.3],b:[.7,2.,.8],v:[.12,.22,.08],s:.07,k:2,box:40,n:.3,w:1.6}, blutasche:{a:[2.2,.22,.12],b:[1.4,.12,.1],v:[.3,-.5,.4],s:.06,k:1,box:44,n:.4,w:.9}};
let dome,clouds=[],pts,pm,kind='',amt=0,G,span=0;
export function init(g){ G=g; const quad=new THREE.BufferGeometry(); quad.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
  dome=new THREE.Mesh(quad,new THREE.ShaderMaterial({uniforms:{...U,...S},vertexShader:SV,fragmentShader:SF,depthWrite:false,depthFunc:THREE.LessEqualDepth})); dome.frustumCulled=false; dome.renderOrder=2.5; G.scene.add(dome);   // nach dem Land: nur sichtbarer Himmel wird gerechnet
  const N=64,C=14,P=[],A=[],I=[]; const on=(i,j)=>{ i=(i+N)%N; j=(j+N)%N; const v=tn(i,j,8,5,N)*.62+tn(i,j,20,9,N)*.38; return v>.73?2:v>.635?1:0; };
  const f=(q,l)=>{ const b=P.length/3; P.push(...q.flat()); for(let i=0;i<4;i++) A.push(l,0,0,0); I.push(b,b+1,b+2,b,b+2,b+3); };
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const h=on(i,j); if(!h) continue; const x=i*C,z=j*C,X=x+C,Z=z+C,t=h*5; f([[x,t,Z],[X,t,Z],[X,t,z],[x,t,z]],1); f([[x,0,z],[X,0,z],[X,0,Z],[x,0,Z]],.05);
    for(const [a,b,q] of [[1,0,(y0,y1)=>[[X,y0,Z],[X,y0,z],[X,y1,z],[X,y1,Z]]],[-1,0,(y0,y1)=>[[x,y0,z],[x,y0,Z],[x,y1,Z],[x,y1,z]]],[0,1,(y0,y1)=>[[x,y0,Z],[X,y0,Z],[X,y1,Z],[x,y1,Z]]],[0,-1,(y0,y1)=>[[X,y0,z],[x,y0,z],[x,y1,z],[X,y1,z]]]]){ const o=on(i+a,j+b); if(o<h) f(q(o*5,t),a?.55:.68); } }
  const g2=new THREE.BufferGeometry(); g2.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g2.setAttribute('aS',new THREE.Float32BufferAttribute(A,4)); g2.setIndex(I); g2.boundingSphere=new THREE.Sphere(new THREE.Vector3(N*C/2,5,N*C/2),N*C);
  const m=new THREE.ShaderMaterial({uniforms:{...U},vertexShader:CV,fragmentShader:CF,transparent:true}); for(let i=0;i<4;i++){ const c=new THREE.Mesh(g2,m); c.renderOrder=5; c.userData.i=i; clouds.push(c); G.scene.add(c); }
  span=N*C; const n=1400,r=new Float32Array(n*4); for(let i=0;i<n*4;i++) r[i]=Math.random(); const pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3)); pg.setAttribute('aR',new THREE.BufferAttribute(r,4));
  pm=new THREE.ShaderMaterial({uniforms:{...U,uVel:{value:new THREE.Vector3()},uBox:{value:40},uSize:{value:.06},uSwirl:{value:1},uH:{value:500},uW:{value:new THREE.Vector4()},uCa:{value:new THREE.Color()},uCb:{value:new THREE.Color()},uKind:{value:0}},vertexShader:PV,fragmentShader:PF,transparent:true,depthWrite:false}); pts=new THREE.Points(pg,pm); pts.frustumCulled=false; pts.renderOrder=7; pts.layers.set(1); G.scene.add(pts); }
const setc=(u,c)=>u.value.setRGB(...c,THREE.LinearSRGBColorSpace);
export function update(g,dt){ if(!G.world) return; const c=G.camera.position, n=env.night, bio=env.biome;
  const m=S.uMoon.value.copy(U.uSun.value).multiplyScalar(-1); m.z=-Math.abs(m.z)-.25; m.normalize();
  S.uPhase.value=[2.2,1.3,.9,.55,.35,2.2,1.6][G.day%7]; S.uStars.value=n; S.uBlood.value=env.blood; S.uAur.value+=((bio==='schnee'?n*(1-env.blood):n*.12)-S.uAur.value)*Math.min(1,dt*.5);
  const drift=U.uTime.value*1.6, bx=Math.floor((c.x-drift)/span-.5), bz=Math.floor(c.z/span-.5); for(const m of clouds){ m.position.set((bx+(m.userData.i&1))*span+drift,138,(bz+(m.userData.i>>1))*span); m.visible=G.gfx.clouds!==false&&!env.under; }
  let k=bio==='schnee'?'schnee':bio==='glut'?'funken':bio==='wueste'?'staub':bio==='sumpf'?(n>.4?'gluehwurm':'sporen'):n>.45?'gluehwurm':nearCherry(c)?'bluete':'pollen'; if(env.blood>.4&&bio!=='schnee') k='blutasche'; if(env.under||c.y<14&&bio!=='glut') k='';
  if(k!==kind){ amt-=dt*1.6; if(amt<=0){ kind=k; amt=0; const q=KIND[k], u=pm.uniforms; if(q){ setc(u.uCa,q.a); setc(u.uCb,q.b); u.uVel.value.set(...q.v); u.uSize.value=q.s; u.uKind.value=q.k; u.uBox.value=q.box; u.uSwirl.value=q.w; pm.blending=q.k===1||q.k===2?THREE.AdditiveBlending:THREE.NormalBlending; } } } else amt=Math.min(1,amt+dt*.7);
  const q=KIND[kind]; pts.visible=!!q&&amt>0; if(q) pm.uniforms.uW.value.x=q.n*amt*(G.TOUCH?.5:1); pm.uniforms.uH.value=G.renderer.domElement.height/(2*Math.tan(G.camera.fov*Math.PI/360)); }
function nearCherry(c){ return Math.hypot(c.x+88,c.z-80)<52||Math.hypot(c.x-44,c.z+58)<40; }
