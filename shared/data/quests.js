/* Gefuehrte Aufgaben. Fortschritt zaehlt das ganze Team ueber die gesamte Spielzeit, darum
   ist etwas, das schon getan wurde, sofort erledigt.
   key  Zaehler (siehe shared/sim/quests.js) · n Ziel · to Wegweiser im Client:
        fruit tree stone coal iron guest pot oven bench manni jannes village shrine stage water field region:<b> boss:<kind>
   how  {m: Maus, t: Finger} oder ein Text fuer beide · money xp give Belohnung */
export const CHAPTERS=[
 {nm:'Der Klappstuhl',steps:[
  {id:'a1',key:'harvest:dominik',n:2,txt:'Pflücke 2 Dominiks',how:{m:'Geh zu einem Strauch mit orangen Früchten und klick ihn mit der linken Maustaste an.',t:'Geh zu einem Strauch mit orangen Früchten und tippe auf den Knopf mit der Faust.'},to:'fruit',xp:3},
  {id:'a2',key:'cook:compote',n:1,txt:'Koche Dominik-Kompott',how:{m:'Schau den Kochtopf an und drück die rechte Maustaste.',t:'Schau den Kochtopf an und tippe auf „Kochen“.'},to:'pot',xp:5},
  {id:'a3',key:'serve:*',n:1,txt:'Serviere dem Gast sein Kompott',how:{m:'Der Gast steht an der Theke. Schau ihn an und drück die rechte Maustaste.',t:'Der Gast steht an der Theke. Schau ihn an und tippe auf „Servieren“.'},to:'guest',xp:7,money:10},
  {id:'a4',key:'serve:*',n:3,txt:'Bediene 3 Gäste',how:'Über jedem Gast steht, was er möchte. Je schneller du bist, desto mehr zahlt er.',to:'guest',xp:10},
  {id:'a5',key:'sell:*',n:3,txt:'Verkaufe 3 Sachen an Manni',how:'Manni kauft alles, was übrig ist. Er verkauft auch Saatgut.',to:'manni',xp:5,give:[['s_dominik',4]]},
  {id:'a6',key:'mine:log',n:5,txt:'Fälle 5 Holzstämme',how:{m:'Halte die linke Maustaste auf einem Baumstamm gedrückt.',t:'Halte den Faust-Knopf gedrückt, während du einen Baumstamm ansiehst.'},to:'tree',xp:5},
  {id:'a7',key:'craft:bench',n:1,txt:'Stelle eine Werkbank her',how:{m:'Drück E und wähle „Herstellen“. Mach zuerst aus Holz Bretter, dann aus 4 Brettern eine Werkbank.',t:'Öffne den Rucksack und wähle „Herstellen“. Mach zuerst aus Holz Bretter, dann aus 4 Brettern eine Werkbank.'},xp:5},
  {id:'a8',key:'place:bench',n:1,txt:'Stelle die Werkbank auf',how:{m:'Nimm sie in die Hand (Tasten 1–9 oder Mausrad) und drück die rechte Maustaste auf den Boden.',t:'Tippe sie unten in der Leiste an und dann auf „Setzen“.'},xp:5},
  {id:'a9',key:'craft:pick',n:1,txt:'Stelle eine Steinspitzhacke her',how:'Du brauchst 3 Steine und 2 Stöcke. In der Nähe der Werkbank kannst du viel mehr herstellen.',to:'stone',xp:8},
  {id:'a10',key:'mine:coal',n:3,txt:'Baue 3 Kohle ab',how:'Schwarze Punkte im Stein sind Kohle. Dafür brauchst du die Spitzhacke.',to:'coal',xp:6},
  {id:'a11',key:'place:torch',n:4,txt:'Stelle 4 Fackeln um den Stand',how:'Eine Fackel machst du aus einem Stock und Kohle. Bennis meiden Licht: Stell sie rund um Topf und Theke.',to:'counter',xp:8},
  {id:'a12',key:'craft:sword',n:1,txt:'Stelle ein Steinschwert her',how:'Nachts kommen die Bennis und wollen an Felder und Vorräte.',to:'bench',xp:6},
  {id:'a13',key:'night:*',n:1,txt:'Übersteht eine Nacht',how:'Bleib im Licht und schlag zurück. Gegner mit rotem Blick greifen gleich an.',to:'counter',xp:15,money:30}]},
 {nm:'Der Imbiss',steps:[
  {id:'b1',key:'level',n:2,txt:'Erreicht Stufe 2',how:'Ruf bekommt ihr für jeden bedienten Gast und jede erledigte Aufgabe.',to:'guest',xp:0,money:20},
  {id:'b2',key:'craft:hoe',n:1,txt:'Stelle eine Hacke her',how:'2 Steine und 2 Stöcke an der Werkbank.',to:'bench',xp:6},
  {id:'b3',key:'place:farm',n:4,txt:'Hacke 4 Felder Ackerboden',how:{m:'Nimm die Hacke in die Hand und drück die rechte Maustaste auf Gras. In der Nähe von Wasser wächst alles schneller.',t:'Nimm die Hacke in die Hand, schau auf Gras und tippe auf „Hacken“.'},to:'field',xp:8},
  {id:'b4',key:'plant:*',n:4,txt:'Säe 4 Samen aus',how:'Samen gibt es bei Manni. Nimm sie in die Hand und benutze sie auf dem Ackerboden.',to:'manni',xp:8,give:[['s_wheat',4]]},
  {id:'b5',key:'craft:oven',n:1,txt:'Baue einen Backofen',how:'8 Steine und 2 Kohle an der Werkbank. Stell ihn neben den Kochtopf.',to:'bench',xp:10},
  {id:'b6',key:'cook:*',n:8,txt:'Koche 8 Gerichte',how:'Triff im richtigen Moment: Drei Sterne zahlen fast das Doppelte.',to:'pot',xp:10},
  {id:'b7',key:'cook:bread',n:1,txt:'Backe ein Brot',how:'3 Weizen im Backofen.',to:'oven',xp:10},
  {id:'b8',key:'craft:bed',n:1,txt:'Baue ein Bett',how:'3 Bretter und 3 Schnüre. Schnur gibt es von Schilf am Wasser und von Bennis. Liegen alle im Bett, ist sofort Morgen.',to:'bench',xp:10},
  {id:'b9',key:'serve:*',n:15,txt:'Bediene insgesamt 15 Gäste',how:'An der Theke stellst du ein, welche Gerichte auf der Karte stehen.',to:'guest',xp:20,money:40}]},
 {nm:'Der Geheimtipp',steps:[
  {id:'c1',key:'level',n:3,txt:'Erreicht Stufe 3',how:'Bediene Gäste und erledige die Tagesaufgaben.',to:'guest',money:40},
  {id:'c2',key:'up:*',n:1,txt:'Kauf bei Manni einen Ausbau',how:'Im Reiter „Ausbau“ gibt es Verbesserungen, die für immer bleiben.',to:'manni',xp:15},
  {id:'c3',key:'village:*',n:1,txt:'Besucht ein Dorf',how:'Folge dem Zeichen. Auf der Karte (M) siehst du, wo du warst.',to:'village',xp:25},
  {id:'c4',key:'learn:*',n:1,txt:'Lerne ein Rezept von Jannes',how:'Bring ihm, was er haben möchte. Er zeigt dir dafür ein Rezept.',to:'jannes',xp:30},
  {id:'c5',key:'mine:ironraw',n:5,txt:'Baue 5 Roheisen ab',how:'Eisen sitzt im Stein, meist tiefer als Kohle. Nimm Fackeln mit.',to:'iron',xp:20},
  {id:'c6',key:'craft:iron',n:4,txt:'Schmilz 4 Eisenbarren',how:'Öffne den Backofen und wähle „Schmelzen“. Je Barren brauchst du 1 Kohle.',to:'oven',xp:20},
  {id:'c7',key:'craft:sword_i',n:1,txt:'Schmiede ein Eisenschwert',how:'2 Eisenbarren und 1 Stock an der Werkbank.',to:'bench',xp:20},
  {id:'c8',key:'fish:*',n:2,txt:'Angle 2 Fische',how:'Wirf die Angel aus und zieh, wenn der Schwimmer untertaucht.',to:'water',xp:20,money:60},
  {id:'c9',key:'place:spikes',n:4,txt:'Stelle 4 Stachelfallen auf',how:'4 Stöcke und 2 Steine geben 2 Fallen. Stell sie dorthin, wo die Bennis zur Theke laufen.',to:'counter',xp:20}]},
 {nm:'Das Stammlokal',steps:[
  {id:'d1',key:'level',n:4,txt:'Erreicht Stufe 4',how:'Kritiker bringen dreifachen Ruf, wenn das Gericht gut genug ist.',to:'guest',money:80},
  {id:'d2',key:'cook3:*',n:6,txt:'Koche 6 Gerichte mit drei Sternen',how:'Mitspieler können am Topf helfen: Einfach dieselbe Station öffnen.',to:'pot',xp:35},
  {id:'d3',key:'way:*',n:3,txt:'Entdeckt 3 Wegsteine',how:'Zwischen entdeckten Wegsteinen könnt ihr sofort reisen.',to:'way',xp:40},
  {id:'d4',key:'learn:*',n:3,txt:'Lernt 3 Rezepte',how:'In jedem der vier Dörfer wohnt ein anderer Jannes.',to:'jannes',xp:50},
  {id:'d5',key:'craft:mail_i',n:1,txt:'Schmiede einen Eisenpanzer',how:'7 Eisenbarren. Zieh ihn im Rucksack an.',to:'bench',xp:40},
  {id:'d6',key:'night:*',n:6,txt:'Übersteht 6 Nächte',how:'In jeder sechsten Nacht ist Blutmond. Dann kommen mehr Bennis.',to:'counter',xp:50,money:150}]},
 {nm:'Weite Welt',steps:[
  {id:'e1',key:'level',n:5,txt:'Erreicht Stufe 5',how:'Teurere Gerichte bringen auch mehr Ruf.',to:'guest',money:150},
  {id:'e2',key:'biome:schnee',n:1,txt:'Reist zum Frostkamm',how:'Dort ist es kalt. Warmes Essen und Fackeln helfen.',to:'region:schnee',xp:50},
  {id:'e3',key:'harvest:berry',n:6,txt:'Pflückt 6 Eisbeeren',how:'Aus Eisbeeren wird ab Stufe 6 ein Eisbecher.',to:'region:schnee',xp:50},
  {id:'e4',key:'biome:wueste',n:1,txt:'Reist in die Dominikwüste',how:'Tagsüber ist es dort heiß.',to:'region:wueste',xp:50},
  {id:'e5',key:'harvest:chili',n:6,txt:'Pflückt 6 Wüstenchili',how:'Für Chili con Dominik, ab Stufe 6.',to:'region:wueste',xp:50},
  {id:'e6',key:'biome:sumpf',n:1,txt:'Reist in den Glibbersumpf',how:'Der Schlamm macht langsam.',to:'region:sumpf',xp:50},
  {id:'e7',key:'harvest:lotus',n:6,txt:'Pflückt 6 Sumpflotus',how:'Für Lotus-Sushi und Heiltee.',to:'region:sumpf',xp:50,money:250}]},
 {nm:'Die großen Bennis',steps:[
  {id:'f1',key:'level',n:6,txt:'Erreicht Stufe 6',how:'Gäste von weit her zahlen doppelt.',to:'guest',money:300},
  {id:'f1b',key:'place:turret',n:1,txt:'Stelle eine Ballmaschine auf',how:'5 Eisenbarren, 4 Bretter und 2 Schnüre an der Werkbank. Sie wirft nachts von selbst Bälle auf Bennis.',to:'counter',xp:60},
  {id:'f2',key:'kill:boss_ice',n:1,txt:'Besiegt Schnee-Benni, den Eisigen',how:'Legt in seiner Eisarena 3 Frostkristalle auf den Altar. Nehmt Heiltee und gute Waffen mit.',to:'boss:boss_ice',xp:80},
  {id:'f3',key:'kill:boss_sand',n:1,txt:'Besiegt Pharao Benni',how:'Legt auf dem Pharaonenplatz 3 Rohgold auf den Altar.',to:'boss:boss_sand',xp:80},
  {id:'f4',key:'cook:sushi',n:3,txt:'Kocht 3 Lotus-Sushi',how:'2 Fische und 2 Sumpflotus im Kochtopf.',to:'pot',xp:60},
  {id:'f5',key:'kill:boss_swamp',n:1,txt:'Besiegt Königin Glibber',how:'Legt am Glibberthron 3 Glibber auf den Altar. Sie wird mit jedem Treffer kleiner, aber schneller.',to:'boss:boss_swamp',xp:100},
  {id:'f6',key:'biome:glut',n:1,txt:'Reist in die Glutlande',how:'Ein Eisbecher schützt vor der Hitze.',to:'region:glut',xp:80},
  {id:'f7',key:'kill:boss_ash',n:1,txt:'Besiegt den Glut-Coach',how:'Legt am Glut-Court 3 Glutkerne auf den Altar.',to:'boss:boss_ash',xp:120,money:600}]},
 {nm:'Der Pagodengarten',steps:[
  {id:'g1',key:'level',n:7,txt:'Erreicht Stufe 7',how:'Volle Serien bringen bis zu 40 % mehr.',to:'guest',money:400},
  {id:'g2',key:'mine:domin',n:3,txt:'Baue 3 Dominit ab',how:'Nur eine Eisenspitzhacke bekommt es aus dem Fels.',to:'region:glut',xp:80},
  {id:'g3',key:'learn:lsd',n:1,txt:'Findet den Schrein der Pagode',how:'Ganz oben in der Pagode wartet ein geheimes Rezept.',to:'shrine',xp:150},
  {id:'g4',key:'craft:sword_d',n:1,txt:'Schmiede eine Dominit-Klinge',how:'3 Dominit und 1 Goldbarren an der Werkbank.',to:'bench',xp:100},
  {id:'g5',key:'serve:*',n:120,txt:'Bediene insgesamt 120 Gäste',how:'Mehr Portionen auf einmal kochen spart Zeit. Den großen Topf hat Manni.',to:'guest',xp:200,money:800}]},
 {nm:'Das Fest',steps:[
  {id:'h1',key:'level',n:9,txt:'Erreicht Stufe 9',how:'Ab Stufe 9 könnt ihr das Festmahl kochen.',to:'guest',money:1000},
  {id:'h2',key:'cook:feast',n:1,txt:'Kocht das Festmahl',how:'Suppe, Pizza, Eisbecher, Chili und Sushi: alles in einem Topf.',to:'pot',xp:300},
  {id:'h3',key:'level',n:10,txt:'Erreicht Stufe 10',how:'Dann darf das Fest steigen.',to:'guest',money:1500},
  {id:'h4',key:'fest:won',n:1,txt:'Feiert das ErnteDominiksFest',how:'Sprecht am Vormittag mit Manni. Wenn alle zustimmen, geht es los.',to:'manni',xp:1000,money:5000}]},
];
export const STEPS=CHAPTERS.flatMap((c,ci)=>c.steps.map((s,i)=>({...s,ch:ci,i})));
/* Tagesaufgaben: drei je Tag, passend zur Stufe. n(l) Ziel, w Lohnfaktor */
export const DAILY=[
 {id:'serve',key:'serve:*',lvl:1,n:l=>4+l,txt:n=>`Bediene ${n} Gäste`,ic:'compote',w:1.2},
 {id:'stars',key:'cook3:*',lvl:1,n:l=>2+Math.floor(l/2),txt:n=>`Koche ${n} Gerichte mit drei Sternen`,ic:'pot',w:1.2},
 {id:'pluck',key:'harvest:*',lvl:1,n:l=>12+2*l,txt:n=>`Ernte ${n} Früchte oder Pflanzen`,ic:'dominik',w:.8},
 {id:'wood',key:'mine:log',lvl:1,n:l=>8+l,txt:n=>`Fälle ${n} Holzstämme`,ic:'log',w:.7},
 {id:'bennis',key:'kill:*',lvl:1,n:l=>3+l,txt:n=>`Besiege ${n} Bennis`,ic:'sword',w:1},
 {id:'sell',key:'sell:*',lvl:1,n:l=>10+3*l,txt:n=>`Verkaufe ${n} Sachen an Manni`,ic:'chest',w:.7},
 {id:'combo',key:'combo5',lvl:2,n:()=>1,txt:()=>'Bediene 5 Gäste in Folge, ohne dass einer geht',ic:'crown',w:1.2},
 {id:'coal',key:'mine:coal',lvl:2,n:l=>5+l,txt:n=>`Baue ${n} Kohle ab`,ic:'coal',w:.8},
 {id:'plant',key:'plant:*',lvl:2,n:l=>6+l,txt:n=>`Säe ${n} Samen aus`,ic:'s_wheat',w:.8},
 {id:'fish',key:'fish:*',lvl:3,n:l=>2+Math.floor(l/3),txt:n=>`Angle ${n} Fische`,ic:'fish',w:1.1},
 {id:'iron',key:'mine:ironraw',lvl:3,n:l=>4+l,txt:n=>`Baue ${n} Roheisen ab`,ic:'ironraw',w:1},
 {id:'special',key:'special:*',lvl:4,n:()=>2,txt:n=>`Bediene ${n} besondere Gäste`,ic:'cake',w:1.2},
 {id:'loot',key:'loot:*',lvl:3,n:()=>1,txt:()=>'Öffne eine neue Fundtruhe',ic:'chest',w:1.2},
];
export const dailyPay=(d,l)=>({money:Math.round((12+14*l*l**.35)*d.w),xp:Math.round((10+7*l*l**.25)*d.w)});
