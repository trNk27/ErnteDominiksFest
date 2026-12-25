// Startet allein, laeuft los, verlangt eine saubere Konsole.   node test/boot.test.mjs [port]
import {open} from './browser.mjs';
const {p,errors,close}=await open({port:+(process.argv[2]||8000)});
const r=await p.evaluate(()=>{ game.step(3); return {hp:game.player.hp,y:game.player.y,time:game.time,spieler:game.sim().players.size}; });
await p.waitForTimeout(1200); if(process.argv[3]) await p.screenshot({path:process.argv[3]}); await close();
console.log(JSON.stringify(r)); errors.forEach(e=>console.log('FEHLER',e)); console.log(errors.length?'FAIL':'ok'); process.exit(errors.length?1:0);
