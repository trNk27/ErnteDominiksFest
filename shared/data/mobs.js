/* Gegner und Tiere. Verhalten steht in shared/sim/ai.js und bosses.js, Aussehen in
   src/entities/looks.js. Die Reihenfolge ist Netzformat (Index statt Name) — Neues hinten anfuegen.
   w/h Breite/Hoehe · day ab welchem Tag nachts im Tal · wt Haeufigkeit · wind Ausholzeit s ·
   biome Heimat (dort auch tags) · bold: Licht schreckt nicht · txt fuers Gegnerbuch */
export const MOBS={
 benni   :{nm:'Benni',         ai:'chase', hp:12,speed:2.9,dmg:3,w:.7,h:1.9,xp:2,day:1,wt:10,wind:.45,loot:[['ball',.25,1,1],['string',.4,1,2]],txt:'Ein Basketball steckt auf seinem Kopf. Er sucht den Korb. Er hält dich für den Korb.'},
 dribbler:{nm:'Dribbel-Benni', ai:'dash',  hp:9, speed:3.9,dmg:2,w:.6,h:1.6,xp:3,day:1,wt:4,wind:.5,loot:[['ball',1,1,2]],txt:'Kommt im Zickzack, wirft Bälle und duckt sich kurz, bevor er durchzieht.'},
 spider  :{nm:'Spinnen-Benni', ai:'leap',  hp:14,speed:3.2,dmg:4,w:1.2,h:1,xp:4,day:2,wt:5,wind:.55,loot:[['string',1,1,3],['fang',.3,1,1]],txt:'Duckt sich, dann springt er. Klettert über Mauern.'},
 thief   :{nm:'Klau-Benni',    ai:'thief', hp:8, speed:4.1,dmg:0,w:.6,h:1.5,xp:4,day:2,wt:3,bold:1,loot:[['s_tomato',.5,1,3]],txt:'Will an dein Feld. Erwisch ihn, bevor er weg ist — Vogelscheuchen halten ihn fern.'},
 boomer  :{nm:'Knall-Benni',   ai:'boom',  hp:10,speed:3,  dmg:11,w:.7,h:1.7,xp:4,day:3,wt:3,wind:1.35,loot:[['coal',1,1,3]],txt:'Blinkt er, lauf. Oder schubs ihn zu seinen Freunden.'},
 center  :{nm:'Center-Benni',  ai:'tank',  hp:48,speed:1.9,dmg:7,w:1.1,h:2.9,xp:10,day:5,wt:1.5,wind:1.05,bold:1,loot:[['iron',1,1,3]],txt:'Hebt er die Arme, bebt gleich der Boden im roten Kreis.'},
 cursed  :{nm:'Fluch-Benni',   ai:'fly',   hp:9, speed:3.8,dmg:3,w:.7,h:1.4,xp:5,day:4,wt:3,wind:.6,loot:[['string',1,1,2]],txt:'Schwebt über Mauern, kreischt und stürzt sich herab.'},
 frosty  :{nm:'Frost-Benni',   ai:'ranged',hp:18,speed:2.5,dmg:4,w:.8,h:1.9,xp:6,biome:'schnee',wind:.6,loot:[['frost',1,1,2]],txt:'Seine Schneebälle machen langsam. Zurückschlagen geht!'},
 mummy   :{nm:'Mumien-Benni',  ai:'chase', hp:26,speed:2.3,dmg:6,w:.8,h:2,xp:6,biome:'wueste',wind:.6,loot:[['string',1,2,4],['goldraw',.3,1,1]],txt:'Zerfällt zu einem Haufen und steht wieder auf. Hau auf den Haufen.'},
 slime   :{nm:'Glibber-Benni', ai:'split', hp:22,speed:2.8,dmg:4,w:1.3,h:1.2,xp:6,biome:'sumpf',wind:.35,loot:[['gel',1,1,3]],txt:'Einer zu wenig? Er teilt sich gern.'},
 blaze   :{nm:'Glut-Benni',    ai:'ranged',hp:20,speed:2.8,dmg:5,w:.8,h:1.9,xp:7,biome:'glut',wind:.7,loot:[['ember',1,1,2]],txt:'Drei Feuerbälle am Stück. Wasser löscht dich.'},
 boss_ice  :{nm:'Schnee-Benni, der Eisige', ai:'boss',hp:320,speed:2.6,dmg:7, w:2.2,h:4.4,xp:150,loot:[['tr_ice',1,1,1],['frost',1,6,10],['domin',1,2,4]],need:'frost',txt:'Rast er gegen den Rand seiner Arena, sieht er Sterne.'},
 boss_sand :{nm:'Pharao Benni',             ai:'boss',hp:360,speed:2.7,dmg:8, w:2,h:4.4,xp:180,loot:[['tr_sand',1,1,1],['goldraw',1,6,10],['domin',1,2,4]],need:'goldraw',txt:'Solange seine Krüge stehen, ist er unverwundbar.'},
 boss_swamp:{nm:'Königin Glibber',          ai:'boss',hp:400,speed:2.4,dmg:8, w:3,h:3.4,xp:200,loot:[['tr_swamp',1,1,1],['gel',1,8,14],['domin',1,3,5]],need:'gel',txt:'Wird mit jedem Treffer kleiner — und schneller.'},
 boss_ash  :{nm:'Glut-Coach Benni',         ai:'boss',hp:460,speed:2.9,dmg:9,w:2.2,h:4.6,xp:240,loot:[['tr_ash',1,1,1],['ember',1,8,12],['domin',1,4,7]],need:'ember',txt:'Wechselt ein, was die Bank hergibt.'},
 king      :{nm:'Der Benni-König',          ai:'boss',hp:900,speed:3,dmg:10,w:2.6,h:5.2,xp:800,loot:[['crown',1,1,1]],txt:'Er kann alles, was die anderen können.'},
 chicken :{nm:'Huhn',ai:'peaceful',hp:4,speed:1.1,dmg:0,w:.5,h:.7,xp:0,peaceful:1,loot:[['meat',1,1,2]],txt:'Dominiks bringen es zum Eierlegen.'},
 // --- neu
 shielder:{nm:'Block-Benni',   ai:'chase', hp:20,speed:2.3,dmg:4,w:.9,h:1.9,xp:6,day:4,wt:2.5,wind:.65,shield:1,loot:[['plank',1,2,4],['iron',.4,1,1]],txt:'Versteckt sich hinter einem Korbbrett. Von hinten oder mit der Pfanne.'},
 ref     :{nm:'Schiri-Benni',  ai:'support',hp:12,speed:3.4,dmg:0,w:.7,h:1.8,xp:7,day:4,wt:1.5,wind:.8,loot:[['salt',1,2,4],['string',.5,1,2]],txt:'Pfeift, und alle werden schneller. Zuerst erledigen!'},
 mole    :{nm:'Wühl-Benni',    ai:'burrow',hp:16,speed:4.4,dmg:5,w:.8,h:1.5,xp:6,day:5,wt:2.5,wind:.85,loot:[['coal',1,1,2],['ironraw',.6,1,2]],txt:'Achte auf den Erdhügel. Er kommt genau unter dir heraus.'},
 mini    :{nm:'Glibberchen',   ai:'split', hp:6, speed:3.4,dmg:2,w:.6,h:.6,xp:1,wind:.3,loot:[['gel',.4,1,1]],txt:'Klein, schnell, klebrig.'},
 golden  :{nm:'Gold-Benni',    ai:'flee',  hp:16,speed:4.6,dmg:0,w:.6,h:1.6,xp:15,day:2,wt:.35,bold:1,loot:[['gold',1,2,4],['goldfish',.2,1,1],['domin',.5,1,1]],txt:'Selten. Reich. Feige.'},
 guard   :{nm:'Tempelwache',   ai:'turret',hp:26,speed:0,dmg:4,w:.9,h:2.3,xp:5,wind:.7,bold:1,loot:[['coal',.6,1,2],['salt',.6,1,2],['redwood',.6,1,3]],txt:'Aus Stein, bis du hinsiehst. Ihr Blick glüht, bevor sie schießt.'},
 jar     :{nm:'Pharaonenkrug', ai:'still', hp:16,speed:0,dmg:0,w:.9,h:1.2,xp:0,loot:[],txt:'Zerschlagen!'},
 sheep   :{nm:'Schnurschaf',   ai:'peaceful',hp:8,speed:1,dmg:0,w:.9,h:1.2,xp:0,peaceful:1,loot:[['string',1,2,3],['meat',1,1,2]],txt:'Mit bloßer Hand kannst du Schnur zupfen.'},
 pig     :{nm:'Trüffelschwein',ai:'peaceful',hp:8,speed:1.1,dmg:0,w:.8,h:.9,xp:0,peaceful:1,loot:[['meat',1,2,3]],txt:'Wühlt ab und zu Pilze aus der Wiese.'},
};
export const MOBK=Object.keys(MOBS);                        // Netzformat: Index <-> Name
// Zustaende fuers Bild (mobs-Nachricht).
export const ST={idle:0,walk:1,wind:2,strike:3,stun:4,fuse:5,down:6,burrow:7,air:8,cheer:9,tired:10,wind2:11,wind3:12};
export const FL={rage:1,elite:2,carry:4,burn:8,slow:16,blood:32,immune:64,sheared:128};
