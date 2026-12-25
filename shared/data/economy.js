/* Geld, Laden, Ruf. Alles Team-Eigentum, der Server (shared/sim) entscheidet. */
// Grundpreis; Guete 1/2/3 zahlt mal QUAL[q]. Bestellungen zahlen darueber.
export const PRICES={dominik:1,mushroom:1,tomato:2,wheat:1,corn:2,fish:4,goldfish:45,egg:2,meat:3,
 compote:8,salad:9,bread:10,popcorn:7,tomsoup:16,panfry:20,omelett:24,grillfish:28,roast:32,pancake:26,cake:45,
 pizza:60,soup:100,burger:85,sundae:140,chilicon:150,sushi:145,feast:900};
export const QUAL=[0,1,1.4,2];
export const SHOP=[ // {id,price,n,lvl,cat}
 {id:'s_dominik',price:5,n:4,lvl:1,cat:'saat'},{id:'s_tomato',price:10,n:4,lvl:1,cat:'saat'},{id:'s_wheat',price:8,n:4,lvl:2,cat:'saat'},
 {id:'s_corn',price:12,n:4,lvl:2,cat:'saat'},{id:'s_pepper',price:20,n:3,lvl:3,cat:'saat'},{id:'salt',price:6,n:4,lvl:2,cat:'zutat'},
 {id:'apron',price:120,n:1,lvl:2,cat:'zeug'},{id:'ball',price:15,n:3,lvl:2,cat:'zeug'},{id:'awning',price:20,n:8,lvl:2,cat:'bau'},
 {id:'board',price:250,n:1,lvl:3,cat:'fahrzeug'},{id:'boat',price:500,n:1,lvl:4,cat:'fahrzeug'},{id:'glider',price:1200,n:1,lvl:5,cat:'fahrzeug'},{id:'truck',price:3000,n:1,lvl:7,cat:'fahrzeug'},
];
// Ruf (xp) aus Bestellungen, Verkauf, Aufgaben, Bossen. Stufe schaltet frei.
export const LEVELS=[null,
 {xp:0,nm:'Klappstuhl'},{xp:60,nm:'Imbiss'},{xp:180,nm:'Geheimtipp'},{xp:400,nm:'Stammlokal'},{xp:800,nm:'Gasthaus'},
 {xp:1500,nm:'Feinschmecker'},{xp:2600,nm:'Dorfgespräch'},{xp:4200,nm:'Sterneküche'},{xp:6500,nm:'Legende'},{xp:9500,nm:'Das Fest'}];
