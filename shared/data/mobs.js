/* Gegner und Tiere. Verhalten steht in shared/sim/mobs.js, Aussehen in
   src/entities/mobs.js. ai: chase|dash|leap|fly|thief|boom|ranged|tank|split|peaceful|boss */
export const MOBS={
 benni   :{nm:'Benni',         ai:'chase', hp:12,speed:2.6,dmg:3,w:.7,h:1.9,xp:2,loot:[['ball',.4,1,1],['string',.4,1,2]]},
 dribbler:{nm:'Dribbel-Benni', ai:'dash',  hp:9, speed:3.6,dmg:2,w:.6,h:1.7,xp:3,loot:[['ball',1,1,2]]},
 spider  :{nm:'Spinnen-Benni', ai:'leap',  hp:14,speed:3,  dmg:4,w:1.2,h:1,xp:4,loot:[['string',1,1,3],['fang',.3,1,1]]},
 thief   :{nm:'Klau-Benni',    ai:'thief', hp:8, speed:4,  dmg:0,w:.6,h:1.5,xp:4,loot:[['s_tomato',.5,1,3]]},
 boomer  :{nm:'Knall-Benni',   ai:'boom',  hp:10,speed:2.8,dmg:9,w:.7,h:1.7,xp:4,loot:[['coal',1,1,3]]},
 center  :{nm:'Center-Benni',  ai:'tank',  hp:45,speed:1.7,dmg:7,w:1.2,h:2.9,xp:10,loot:[['iron',1,1,3]]},
 cursed  :{nm:'Fluch-Benni',   ai:'fly',   hp:9, speed:3.4,dmg:3,w:.7,h:1.4,xp:5,loot:[['string',1,1,2]]},
 frosty  :{nm:'Frost-Benni',   ai:'ranged',hp:18,speed:2.2,dmg:4,w:.8,h:1.9,xp:6,biome:'schnee',loot:[['frost',1,1,2]]},
 mummy   :{nm:'Mumien-Benni',  ai:'chase', hp:26,speed:2,  dmg:6,w:.8,h:2,xp:6,biome:'wueste',loot:[['string',1,2,4],['goldraw',.3,1,1]]},
 slime   :{nm:'Glibber-Benni', ai:'split', hp:22,speed:2.4,dmg:4,w:1.3,h:1.2,xp:6,biome:'sumpf',loot:[['gel',1,1,3]]},
 blaze   :{nm:'Glut-Benni',    ai:'ranged',hp:20,speed:2.6,dmg:6,w:.8,h:1.9,xp:7,biome:'glut',loot:[['ember',1,1,2]]},
 boss_ice  :{nm:'Schnee-Benni, der Eisige', ai:'boss',hp:320,speed:2.4,dmg:8, w:2.4,h:4.5,xp:150,loot:[['tr_ice',1,1,1],['frost',1,6,10],['domin',1,2,4]]},
 boss_sand :{nm:'Pharao Benni',             ai:'boss',hp:360,speed:2.6,dmg:9, w:2.2,h:4.5,xp:180,loot:[['tr_sand',1,1,1],['goldraw',1,6,10],['domin',1,2,4]]},
 boss_swamp:{nm:'Königin Glibber',          ai:'boss',hp:400,speed:2.2,dmg:9, w:3.2,h:3.4,xp:200,loot:[['tr_swamp',1,1,1],['gel',1,8,14],['domin',1,3,5]]},
 boss_ash  :{nm:'Glut-Coach Benni',         ai:'boss',hp:460,speed:2.8,dmg:11,w:2.4,h:4.8,xp:240,loot:[['tr_ash',1,1,1],['ember',1,8,12],['domin',1,4,7]]},
 king      :{nm:'Der Benni-König',          ai:'boss',hp:900,speed:2.8,dmg:12,w:2.8,h:5.5,xp:800,loot:[['crown',1,1,1]]},
 chicken :{nm:'Huhn',ai:'peaceful',hp:4,speed:1,dmg:0,w:.5,h:.7,xp:0,peaceful:1,loot:[['meat',1,1,2]]},
};
