/* Bloecke. Die Nummer (Position in der Liste) ist Speicherformat: neue Bloecke nur
   HINTEN anfuegen.  hard  Abbauzeit s · drop  Item · tool pick|axe|shovel ·
   tier  noetige Werkzeugstufe (sonst faellt nichts) · cross gekreuzte Flaechen ·
   pass  begehbar · glass durchsichtig · light 0..15 · use  Bedienung (G.blockUse) ·
   fixed unzerstoerbar · fluid Wasser/Lava · crop Setzling->Reife · form Sondergestalt */
const D=[
 ['air',{nm:'Luft',pass:1}],
 ['bedrock',{nm:'Grundgestein',fixed:1}],
 ['grass',{nm:'Gras',hard:.6,drop:'dirt',tool:'shovel'}],['dirt',{nm:'Erde',hard:.5,drop:'dirt',tool:'shovel'}],
 ['stone',{nm:'Stein',hard:2,drop:'stone',tool:'pick'}],['sand',{nm:'Sand',hard:.5,drop:'sand',tool:'shovel'}],
 ['snow',{nm:'Schnee',hard:.4,drop:'snow',tool:'shovel'}],['gravel',{nm:'Kies',hard:.6,drop:'gravel',tool:'shovel'}],
 ['mud',{nm:'Schlamm',hard:.7,drop:'dirt',tool:'shovel'}],['ice',{nm:'Eis',hard:.7,drop:'snow',tool:'pick',glass:1}],
 ['ash',{nm:'Asche',hard:.5,drop:'gravel',tool:'shovel'}],['basalt',{nm:'Basalt',hard:3,drop:'stone',tool:'pick'}],
 ['magma',{nm:'Magmagestein',hard:3.4,drop:'stone',tool:'pick',light:9}],['sandstone',{nm:'Sandstein',hard:1.6,drop:'sand',tool:'pick'}],
 ['water',{nm:'Wasser',pass:1,fluid:1}],['lava',{nm:'Lava',pass:1,fluid:1,light:15}],
 ['coalore',{nm:'Kohleader',hard:2.2,drop:'coal',tool:'pick',tier:1}],['saltore',{nm:'Salzader',hard:2,drop:'salt',tool:'pick',tier:1}],
 ['ironore',{nm:'Eisenader',hard:3,drop:'ironraw',tool:'pick',tier:1}],['goldore',{nm:'Goldader',hard:3.6,drop:'goldraw',tool:'pick',tier:2}],
 ['domore',{nm:'Dominitader',hard:5,drop:'domin',tool:'pick',tier:2,light:7}],
 ['log',{nm:'Holzstamm',hard:1.4,drop:'log',tool:'axe'}],['leaf',{nm:'Laub',hard:.25,glass:1}],
 ['pinelog',{nm:'Fichtenstamm',hard:1.4,drop:'log',tool:'axe'}],['needle',{nm:'Nadeln',hard:.25,glass:1}],
 ['cherrylog',{nm:'Kirschstamm',hard:1.4,drop:'log',tool:'axe'}],['blossom',{nm:'Kirschblüte',hard:.25,glass:1}],
 ['deadlog',{nm:'Totes Holz',hard:1.2,drop:'log',tool:'axe'}],['cactus',{nm:'Kaktus',hard:.6,trap:1}],
 ['plank',{nm:'Bretter',hard:1.1,drop:'plank',tool:'axe'}],['brick',{nm:'Ziegel',hard:2,drop:'brick',tool:'pick'}],
 ['roof',{nm:'Dachziegel',hard:1.8,drop:'roof',tool:'pick'}],['glass',{nm:'Glas',hard:.3,drop:'glass',glass:1}],
 ['redwood',{nm:'Zinnoberholz',hard:1.3,drop:'redwood',tool:'axe'}],['paper',{nm:'Reispapierwand',hard:.4,drop:'paper'}],
 ['awning',{nm:'Markise',hard:.5,drop:'awning'}],['path',{nm:'Pflaster',hard:1.4,drop:'stone',tool:'pick'}],
 ['bench',{nm:'Werkbank',hard:1.3,drop:'bench',tool:'axe',use:'bench'}],['pot',{nm:'Kochtopf',hard:1.6,drop:'pot',tool:'pick',use:'pot'}],
 ['oven',{nm:'Backofen',hard:2,drop:'oven',tool:'pick',use:'oven',light:6}],['alchemy',{nm:'Trankkessel',hard:1.8,drop:'alchemy',tool:'pick',use:'alchemy',light:5}],
 ['chest',{nm:'Truhe',hard:1.4,drop:'chest',tool:'axe',use:'chest'}],['bed',{nm:'Bett',hard:.7,drop:'bed',tool:'axe',use:'bed'}],
 ['counter',{nm:'Theke',fixed:1,use:'counter'}],['waystone',{nm:'Wegstein',fixed:1,use:'way',light:8}],
 ['shrine',{nm:'Schrein',fixed:1,use:'shrine',light:8}],['altar',{nm:'Beschwörungsaltar',fixed:1,use:'altar',light:6}],
 ['torch',{nm:'Fackel',hard:.1,drop:'torch',cross:1,pass:1,light:13}],['lantern',{nm:'Laterne',hard:.4,drop:'lantern',light:15}],
 ['spikes',{nm:'Stachelfalle',hard:.8,drop:'spikes',cross:1,pass:1,trap:3}],['scare',{nm:'Vogelscheuche',hard:.6,drop:'scare',cross:1,pass:1}],
 ['farm',{nm:'Ackerboden',hard:.5,drop:'dirt',tool:'shovel'}],
 ['tallgrass',{nm:'Hohes Gras',hard:0,cross:1,pass:1}],['flower',{nm:'Blume',hard:0,cross:1,pass:1}],
 ['reed',{nm:'Schilf',hard:0,drop:'string',cross:1,pass:1}],['deadbush',{nm:'Dürrer Busch',hard:0,drop:'stick',cross:1,pass:1}],
 ['fruit',{nm:'Dominik',hard:0,drop:'dominik',cross:1,pass:1,ripe:'s_dominik'}],['shroom',{nm:'Pilz',hard:0,drop:'mushroom',cross:1,pass:1,ripe:'s_shroom'}],
];
// Feldfruechte: wild und auf dem Acker derselbe reife Block, davor ein Setzling.
for(const [id,nm,drop] of [['dominik','Dominikstrauch','dominik'],['mushroom','Pilzbeet','mushroom'],['tomato','Tomatenstaude','tomato'],['wheat','Weizen','wheat'],
  ['corn','Maispflanze','corn'],['pepper','Pfefferstrauch','pepper'],['berry','Eisbeerstrauch','berry'],['chili','Chilistrauch','chili'],['lotus','Sumpflotus','lotus']]){
  const seed='s_'+(id==='mushroom'?'shroom':id);
  D.push(['c_'+id+'0',{nm:nm+' (jung)',hard:0,drop:seed,cross:1,pass:1,crop:'c_'+id+'1'}]);
  D.push(['c_'+id+'1',{nm:nm+' (wächst)',hard:0,drop:seed,cross:1,pass:1,crop:'c_'+id}]);
  D.push(['c_'+id,{nm,hard:0,drop,cross:1,pass:1,ripe:seed}]);
}
// Landschaft und Festschmuck (Welt). form: Gestalt fuer die Grafik, sonst voller Wuerfel.
D.push(
 ['birchlog',{nm:'Birkenstamm',hard:1.4,drop:'log',tool:'axe'}],['birchleaf',{nm:'Birkenlaub',hard:.25,glass:1}],['goldleaf',{nm:'Herbstlaub',hard:.25,glass:1}],
 ['swampleaf',{nm:'Sumpflaub',hard:.25,glass:1}],['palmleaf',{nm:'Palmwedel',hard:.25,glass:1}],['palmlog',{nm:'Palmstamm',hard:1.2,drop:'log',tool:'axe'}],
 ['cobble',{nm:'Feldstein',hard:1.8,drop:'stone',tool:'pick'}],['mosscobble',{nm:'Bemooster Feldstein',hard:1.8,drop:'stone',tool:'pick'}],['stonebrick',{nm:'Mauerstein',hard:2,drop:'stone',tool:'pick'}],
 ['redsand',{nm:'Roter Sand',hard:.5,drop:'sand',tool:'shovel'}],['terracotta',{nm:'Roter Fels',hard:1.8,drop:'sand',tool:'pick'}],['terrapale',{nm:'Heller Fels',hard:1.8,drop:'sand',tool:'pick'}],
 ['obsidian',{nm:'Glutglas',hard:5,drop:'stone',tool:'pick',tier:2}],['crystal',{nm:'Frostkristall',hard:1.6,drop:'frost',tool:'pick',tier:1,light:8,glass:1}],
 ['bone',{nm:'Riesenknochen',hard:1.4}],['mushstem',{nm:'Riesenpilzstiel',hard:.6}],['mushcap',{nm:'Riesenpilzhut',hard:.4,drop:'mushroom'}],
 ['timber',{nm:'Fachwerk',hard:1.2,drop:'plank',tool:'axe'}],['timberx',{nm:'Fachwerk mit Strebe',hard:1.2,drop:'plank',tool:'axe'}],['plaster',{nm:'Putz',hard:1.2,drop:'plank',tool:'axe'}],
 ['roofb',{nm:'Schieferdach',hard:1.8,drop:'roof',tool:'pick'}],['roofj',{nm:'Jadeziegel',hard:1.8,drop:'roof',tool:'pick'}],['hay',{nm:'Strohballen',hard:.5,drop:'wheat'}],
 ['clothr',{nm:'Rotes Tuch',hard:.4}],['clothw',{nm:'Weißes Tuch',hard:.4}],['clothy',{nm:'Gelbes Tuch',hard:.4}],['clothg',{nm:'Grünes Tuch',hard:.4}],['clothb',{nm:'Blaues Tuch',hard:.4}],
 ['stage',{nm:'Bühnenbretter',hard:1.2,drop:'plank',tool:'axe'}],['dance',{nm:'Tanzboden',hard:1,light:9}],['speaker',{nm:'Lautsprecher',hard:1.2}],['goldblock',{nm:'Festgold',fixed:1}],
 ['crate',{nm:'Obstkiste',hard:.8,drop:'plank',tool:'axe'}],['barrel',{nm:'Fass',hard:1,drop:'plank',tool:'axe',glass:1,form:'barrel'}],['fence',{nm:'Zaun',hard:.7,drop:'stick',tool:'axe',glass:1,form:'fence'}],
 ['table',{nm:'Tisch',hard:.7,drop:'plank',tool:'axe',glass:1,form:'table'}],['stool',{nm:'Hocker',hard:.5,drop:'stick',tool:'axe',glass:1,form:'stool'}],['firebowl',{nm:'Feuerschale',hard:1.4,light:15,glass:1,form:'firebowl'}],
 ['bunting',{nm:'Wimpelkette',hard:0,pass:1,form:'bunting'}],['fairy',{nm:'Lichterkette',hard:0,pass:1,light:11,form:'fairy'}],['banner',{nm:'Festfahne',hard:0,pass:1,form:'banner'}],
 ['lilypad',{nm:'Seerosenblatt',hard:0,pass:1,form:'flat'}],['redflower',{nm:'Mohnblume',hard:0,cross:1,pass:1}],['blueflower',{nm:'Kornblume',hard:0,cross:1,pass:1}],['tulip',{nm:'Tulpe',hard:0,cross:1,pass:1}],
 ['fern',{nm:'Farn',hard:0,cross:1,pass:1}],['glowshroom',{nm:'Leuchtpilz',hard:0,drop:'mushroom',cross:1,pass:1,light:9}],['drygrass',{nm:'Trockenes Gras',hard:0,cross:1,pass:1}],
 ['flag',{nm:'Wegweiser',hard:.5,drop:'stick',cross:1,pass:1}],['cork',{nm:'Rinde',hard:1.2,drop:'log',tool:'axe'}],
);
// Kampf
D.push(['turret',{nm:'Ballmaschine',hard:1,drop:'turret',tool:'axe'}]);
export const BLOCKS=D.map(([id,o],n)=>({id,n,...o}));
export const B=Object.fromEntries(BLOCKS.map(b=>[b.id,b.n]));      // B.grass -> 2
export const isSolid=n=>!BLOCKS[n].pass;                           // stoppt Koerper
export const isOpaque=n=>!BLOCKS[n].pass&&!BLOCKS[n].glass;        // verdeckt Nachbarn
