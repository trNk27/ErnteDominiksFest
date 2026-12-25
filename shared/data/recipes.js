/* Rezepte. Kein Raster mehr: Zutaten nach Menge, ein Klick. at  Station:
   hand | bench | oven | pot | alchemy · lvl  Ruf-Stufe, ab der man es kann ·
   from:'jannes'|'shrine'|'boss' statt lvl: muss gefunden werden ·
   mini  Minispiel der Station (nur Gerichte/Traenke), daraus Guete q 1..3 */
const R=(id,n,at,lvl,inp,o={})=>({id,n,at,lvl,in:inp,...o});
export const RECIPES=[
 R('plank',4,'hand',1,{log:1}), R('stick',4,'hand',1,{plank:2}), R('bench',1,'hand',1,{plank:4}), R('torch',4,'hand',1,{stick:1,coal:1}),
 R('sword',1,'bench',1,{stone:2,stick:1}), R('pick',1,'bench',1,{stone:3,stick:2}), R('axe',1,'bench',1,{stone:3,stick:2}), R('shovel',1,'bench',1,{stone:1,stick:2}),
 R('hoe',1,'bench',1,{stone:2,stick:2}), R('chest',1,'bench',1,{plank:8}), R('pot',1,'bench',1,{stone:7,plank:1}), R('brick',4,'bench',1,{stone:2,sand:2}),
 R('oven',1,'bench',2,{stone:8,coal:2}), R('bed',1,'bench',2,{plank:3,string:3}), R('rod',1,'bench',2,{stick:3,string:2}), R('sling',1,'bench',2,{stick:4,string:1}),
 R('scare',1,'bench',2,{stick:4,dominik:1}), R('spikes',2,'bench',3,{stick:4,stone:2}), R('glass',2,'oven',2,{sand:2}), R('roof',4,'oven',2,{brick:4}),
 R('iron',1,'oven',3,{ironraw:1,coal:1}), R('pick_i',1,'bench',3,{iron:3,stick:2}), R('axe_i',1,'bench',3,{iron:3,stick:2}), R('sword_i',1,'bench',3,{iron:2,stick:1}),
 R('sickle',1,'bench',3,{iron:2,stick:1}), R('can',1,'bench',3,{iron:3}), R('pan',1,'bench',3,{iron:4,stick:1}), R('lantern',2,'bench',3,{iron:1,torch:2}),
 R('bow',1,'bench',4,{stick:3,string:3}), R('arrow',8,'bench',4,{stick:2,stone:1}), R('mail_i',1,'bench',4,{iron:7}), R('alchemy',1,'bench',5,{iron:4,coal:4,log:2}),
 R('cracker',3,'bench',5,{coal:3,string:1}), R('snowball',4,'bench',5,{snow:4,frost:1}), R('gold',1,'oven',5,{goldraw:1,coal:1}),
 R('pick_d',1,'bench',7,{domin:3,gold:2}), R('axe_d',1,'bench',7,{domin:3,gold:2}), R('sword_d',1,'bench',7,{domin:3,gold:1}), R('mail_d',1,'bench',8,{domin:7,gold:2}),
 R('bait',2,'bench',3,{dominik:2,stick:1}), R('hammer',1,'bench',4,{iron:4,stick:2}), R('grapple',1,'bench',5,{iron:3,string:4}), R('magnet',1,'bench',6,{iron:5,gold:1}), R('turret',1,'bench',6,{iron:5,plank:4,string:2}),
 // Gerichte
 R('compote',1,'pot',1,{dominik:2},{mini:'stir'}), R('salad',1,'pot',1,{mushroom:2,dominik:1},{mini:'chop'}), R('bread',1,'oven',2,{wheat:3},{mini:'bake'}),
 R('tomsoup',1,'pot',2,{tomato:2,salt:1},{mini:'stir'}), R('popcorn',2,'oven',2,{corn:1,salt:1},{mini:'bake'}), R('panfry',1,'pot',3,{mushroom:2,pepper:1},{mini:'chop'}),
 R('omelett',1,'pot',3,{egg:2,mushroom:1},{mini:'stir'}), R('grillfish',1,'oven',3,{fish:1,salt:1,pepper:1},{mini:'bake'}), R('roast',1,'oven',3,{meat:2,salt:1},{mini:'bake'}),
 R('pancake',1,'pot',0,{egg:1,dominik:1,wheat:1},{mini:'stir',from:'jannes'}), R('cake',1,'oven',0,{dominik:2,egg:2,wheat:1},{mini:'bake',from:'jannes'}),
 R('pizza',1,'oven',5,{wheat:2,tomato:2,mushroom:1},{mini:'bake'}), R('soup',1,'pot',0,{dominik:3,mushroom:2,salt:1,pepper:2},{mini:'stir',from:'jannes'}),
 R('burger',1,'oven',0,{bread:1,meat:1,tomato:1},{mini:'chop',from:'jannes'}), R('sundae',1,'pot',6,{berry:3,frost:1,egg:1},{mini:'stir'}),
 R('chilicon',1,'pot',6,{chili:2,meat:1,corn:1,tomato:1},{mini:'stir'}), R('sushi',1,'pot',6,{fish:2,lotus:2},{mini:'chop'}),
 R('feast',1,'pot',9,{soup:1,pizza:1,sundae:1,chilicon:1,sushi:1},{mini:'stir'}),
 // Traenke
 R('p_heal',2,'alchemy',5,{lotus:1,dominik:2},{mini:'stir'}), R('p_speed',2,'alchemy',5,{berry:2,gel:1},{mini:'stir'}), R('p_str',2,'alchemy',5,{chili:2,ember:1},{mini:'stir'}),
 R('lsd',1,'alchemy',0,{mushroom:4,dominik:4},{mini:'stir',from:'shrine'}),
];
export const recipeOf=id=>RECIPES.find(r=>r.id===id);
