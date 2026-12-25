// Waechter: die alte Welt (|x|,|z| <= 144) darf sich nicht veraendern.
// Gebaute und abgebaute Bloecke der Spieler liegen auf dem Server als Differenz
// zu genau dieser Landschaft. Erlaubt sind nur Wegsteine (kommen hinzu) und neue
// Erzadern im Fels (rock -> *ore, siehe terrainType).
//   node test/core-world.test.mjs            pruefen
//   node test/core-world.test.mjs --write    Abdruck neu schreiben (nur bewusst!)
import {createWorld,terrainH} from '../shared/world.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const C=144, F=new URL('./core-world.golden.json',import.meta.url);
const w=createWorld();
const cols=new Map();
for(const [k,t] of w.scenery){
  const [x,y,z]=k.split(',').map(Number);
  if(Math.abs(x)>C||Math.abs(z)>C||t==='waystone') continue;
  const cx=Math.floor(x/24), cz=Math.floor(z/24), id=cx+','+cz;
  if(!cols.has(id)) cols.set(id,[]);
  cols.get(id).push(k+t);
}
const h=a=>createHash('sha1').update(a.sort().join('|')).digest('hex').slice(0,12);
const now={scenery:Object.fromEntries([...cols].sort().map(([k,v])=>[k,h(v)]))};
const hs=[]; for(let x=-C;x<=C;x++) for(let z=-C;z<=C;z++) hs.push(terrainH(x,z));
now.terrain=createHash('sha1').update(hs.join()).digest('hex').slice(0,12);
const inC=s=>Math.abs(s.x)<=C&&Math.abs(s.z)<=C;
now.chests=w.chestSpots.filter(inC).map(c=>[c.x,c.y,c.z]);
now.chestItems=h(now.chests.map(c=>JSON.stringify(w.chests.get(c.join())?.items)));
now.traders=w.traderSpots.slice(0,11).map(t=>[t.x,t.z]);       // Reihenfolge = Angebot!
now.guards=h(w.guardSpots.map(g=>JSON.stringify(g)));
now.edits=h([...w.edits].map(([k,t])=>k+t));
if(process.argv.includes('--write')){ writeFileSync(F,JSON.stringify(now)); console.log('geschrieben'); process.exit(0); }
const old=JSON.parse(readFileSync(F)); let bad=0;
for(const k in old){
  if(JSON.stringify(old[k])===JSON.stringify(now[k])) continue;
  bad++;
  const d=k==='scenery'?Object.keys({...old[k],...now[k]}).filter(c=>old[k][c]!==now[k][c]).join(' '):'';
  console.log('FAIL',k,d);
}
console.log(bad?'Alte Welt veraendert!':'ok — alte Welt unveraendert'); process.exit(bad?1:0);
