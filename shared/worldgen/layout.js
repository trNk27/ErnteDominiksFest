/* Der grosse Plan der Insel, von Hand gezeichnet (x nach Osten, z nach Sueden, Norden = -z).
   Das Rauschen macht daraus Landschaft; Orte, Wege und Fluesse liegen fest. */
export const PLAZA={x:0,z:0,r:29,y:27};                         // y: Bodenblock, gestanden wird auf y+1
export const VILLAGES=[
  {id:'nord',nm:'Tannenrast',  x:-6, z:-104,style:'block',  give:'cake'},
  {id:'ost', nm:'Sonnenhof',   x:97, z:8,   style:'fach',   give:'burger'},
  {id:'sued',nm:'Pilzgrund',   x:16, z:98,  style:'reet',   give:'soup'},
  {id:'west',nm:'Müllershang', x:-98,z:-8,  style:'stein',  give:'pancake'},
];
export const PAGODA={x:-88,z:80,r:24,y:31};
export const ARENAS=[
  {kind:'boss_ice',  nm:'Eisarena',       biome:'schnee',x:0,   z:-198,y:42},
  {kind:'boss_sand', nm:'Pharaonenplatz', biome:'wueste',x:198, z:0,   y:29},
  {kind:'boss_swamp',nm:'Glibberthron',   biome:'sumpf', x:0,   z:198, y:26},
  {kind:'boss_ash',  nm:'Glut-Court',     biome:'glut',  x:-198,z:0,   y:31},
];
export const WINDMILL={x:-25,z:-52}, PYRAMID={x:176,z:-56,y:29}, OASIS={x:166,z:62}, VOLCANO={x:-184,z:-78,r:52};
export const SNOWMAN={x:46,z:-158}, ICECASTLE={x:-62,z:-176}, WITCH={x:58,z:166}, RUIN={x:-58,z:158}, FORGE={x:-168,z:62}, LIGHT={x:158,z:164}, TOWER={x:62,z:-104}, RIBS={x:146,z:-104};
const V=Object.fromEntries(VILLAGES.map(v=>[v.id,[v.x,v.z]]));
// Wege: Kontrollpunkte, werden zu Kurven. w halbe Breite.
export const ROADS=[
  {w:2.4,p:[[0,-8],[0,-27],[-5,-44],[3,-66],[-5,-86],V.nord,[2,-126],[7,-148],[-6,-168],[0,-188]]},
  {w:2.4,p:[[17,-2],[30,-3],[48,5],[72,-2],V.ost,[122,3],[148,8],[170,-5],[188,0]]},
  {w:2.4,p:[[0,17],[2,30],[-6,50],[7,73],V.sued,[7,124],[-6,148],[5,170],[0,188]]},
  {w:2.4,p:[[-10,-9],[-22,-7],[-32,0],[-50,2],[-68,-7],V.west,[-122,3],[-148,-6],[-171,5],[-188,0]]},
  {w:1.7,p:[V.west,[-107,20],[-98,42],[-88,53],[-88,58]]},                    // zur Pagode
  {w:1.7,p:[[-6,50],[-28,55],[-52,49],[-74,50],[-88,53]]},
  {w:1.6,p:[[-5,-44],[-17,-46],[-25,-47]]},                                   // zur Muehle
  {w:1.6,p:[[148,8],[152,34],[166,52]]},{w:1.6,p:[[170,-5],[174,-22],[176,-38]]}, // Oase, Pyramide
  {w:1.6,p:[[7,-148],[28,-150],[46,-146]]},{w:1.6,p:[[-6,-168],[-34,-172],[-50,-170]]},
  {w:1.6,p:[[-6,148],[20,156],[48,160]]},{w:1.6,p:[[-6,148],[-30,152],[-52,154]]},
  {w:1.6,p:[[-148,-6],[-152,26],[-164,52]]},{w:1.6,p:[[-171,5],[-170,-22],[-160,-40]]}, // Esse, Vulkan
  {w:1.6,p:[[3,-66],[30,-90],[56,-96]]},                                      // Wachturm
];
// Fluesse und Seen: w halbe Breite, dep groesste Tiefe.
export const RIVERS=[
  {w:4.2,dep:4,p:[[-34,-214],[-40,-170],[-54,-128],[-40,-88],[-46,-48],[-39,-4],[-50,36],[-34,74],[-20,112],[-26,150],[-16,216]]},
  {w:3.2,dep:3,p:[[30,-62],[12,-72],[-14,-78],[-40,-84]]},
  {w:3.6,dep:4,p:[[66,72],[92,96],[124,120],[150,150],[204,196]]},
];
export const LAKES=[{x:44,z:-60,rx:25,rz:17,dep:7},{x:62,z:66,rx:19,rz:15,dep:7},{x:-64,z:-52,rx:9,rz:7,dep:4},{x:OASIS.x,z:OASIS.z,rx:9,rz:7,dep:4},{x:30,z:36,rx:7,rz:5,dep:4}];
export const WAYSTONES=[
  {id:'fest',nm:'Festplatz',x:-8,z:8},
  ...VILLAGES.map(v=>({id:v.id,nm:v.nm,x:v.x+5,z:v.z+5})),
  {id:'pagode',nm:'Pagodengarten',x:PAGODA.x+5,z:PAGODA.z-22},
  {id:'schnee',nm:'Frostkamm',x:12,z:-149},{id:'wueste',nm:'Dominikwüste',x:148,z:13},
  {id:'sumpf',nm:'Glibbersumpf',x:-11,z:149},{id:'glut',nm:'Glutlande',x:-148,z:-11},
];
