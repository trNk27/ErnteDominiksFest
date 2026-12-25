/* GERUEST: Gegner, Tiere, Bosse, Tempelwachen
   API: spawn(kind,x,z) spawnBoss(kind,x,z) festWave(n,{x,z}) clearFest() · S->C mobs{l:[...]} mobDead hurt{dmg,by} */
export default ()=>({name:"mobs",init(sim){this.sim=sim;},on:{}});
