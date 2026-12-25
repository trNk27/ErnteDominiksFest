/* GERUEST: liegende Gegenstaende
   S->C drop{id,item,n,q,x,y,z,vx,vy,vz} dropGone{id,pid} · C->S dropNew{item,n,q,x,y,z,vx,vy,vz} dropTake{id}. API: spawn(item,n,x,y,z,opt) */
export default ()=>({name:"drops",init(sim){this.sim=sim;},on:{}});
