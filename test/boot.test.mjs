// Startet das Spiel offline, laesst es laufen und verlangt eine saubere Konsole.
import {open} from './browser.mjs';
const {p,errors,close}=await open({port:+(process.argv[2]||8000)});
const r=await p.evaluate(()=>{ game.tick(5); game.give('pick',1); game.tp(0,30,0); game.tick(2);
  return {hp:game.player.hp,chunks:game.chunks.size??game.chunks.length}; });
await p.waitForTimeout(1500); await close();
console.log(JSON.stringify(r)); errors.forEach(e=>console.log('FEHLER',e));
console.log(errors.length?'FAIL':'ok'); process.exit(errors.length?1:0);
