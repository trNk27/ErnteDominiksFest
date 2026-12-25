/* Abbauen und Setzen. Der Client zeigt es sofort und meldet es; hier wird geprueft und verteilt.
   C->S {t:'block',x,y,z,n}   S->C {t:'block',x,y,z,n} */
import {BLOCKS} from '../data/blocks.js';
import {H,HALF} from '../world.js';
import {int} from './sim.js';
export default ()=>({name:'blocks',init(sim){this.sim=sim;},on:{
  block(p,{x,y,z,n}){
    const {sim}=this;
    if(!int(x,-HALF,HALF-1)||!int(z,-HALF,HALF-1)||!int(y,1,H-1)||!int(n,0,BLOCKS.length-1)) return;
    const old=sim.world.get(x,y,z);
    if(BLOCKS[old].fixed||BLOCKS[n].fixed) return sim.send(p.pid,{t:'block',x,y,z,n:old});
    if(!sim.world.set(x,y,z,n)) return;
    sim.dirty(); sim.broadcast({t:'block',x,y,z,n},p.pid); sim.emit('block',{x,y,z,n,old,pid:p.pid});
  }}});
