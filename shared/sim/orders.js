/* GERUEST: Kunden und Bestellungen an der Theke
   S->C orders{l:[...]} · C->S serve{oid,item,q} */
export default ()=>({name:"orders",init(sim){this.sim=sim;},on:{}});
