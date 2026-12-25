// Hilfe fuer Bildschirm-Tests: startet Chromium, laedt das Spiel offline.
//   import {open} from './browser.mjs';
//   const {p,close,errors}=await open({port:8000});
import {createRequire} from 'node:module';
const {chromium,devices}=createRequire(import.meta.url)('playwright');
export async function open({port=8000,server=null,w=1280,h=720,device=null,seen=true}={}){
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const c=await b.newContext(device?devices[device]:{viewport:{width:w,height:h}});
  if(seen) await c.addInitScript(()=>localStorage.setItem('edf_seen','1'));
  const p=await c.newPage(), errors=[];
  p.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
  p.on('console',m=>{ const t=m.text();
    if(m.type()==='error'&&!/WebSocket|ERR_|Failed to load resource/.test(t)) errors.push(t); });
  await p.goto(`http://localhost:${port}/`+(server?`?server=${encodeURIComponent(server)}`:''));
  await p.waitForFunction(()=>window.game&&!document.getElementById('boot'),null,{timeout:30000});
  await p.waitForTimeout(800);
  return {b,p,errors,close:()=>b.close()};
}
