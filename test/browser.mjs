// Bildschirm-Hilfe: const {p,errors,close}=await open({port,server,w,h,device,query}); danach window.game (=G) in p.evaluate.
import {createRequire} from 'node:module';
const {chromium,devices}=createRequire(import.meta.url)('playwright');
export async function open({port=8000,server=null,w=1280,h=720,device=null,start=true,name='Test',pw='test'}={}){
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const c=await b.newContext(device?devices[device]:{viewport:{width:w,height:h}}), p=await c.newPage(), errors=[];
  p.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
  p.on('console',m=>{ const t=m.text(); if(m.type()==='error'&&!/WebSocket|ERR_/.test(t)) errors.push(t); });
  await p.goto(`http://localhost:${port}/`+(server?`?server=${encodeURIComponent(server)}`:''));
  await p.waitForFunction(()=>window.game,null,{timeout:30000});
  if(start) await p.evaluate(async o=>{ if(!game.running) await game.start(o); },server?{mode:'online',name,pw}:{mode:'solo',name});
  await p.waitForTimeout(500);
  return {b,p,errors,close:()=>b.close()};
}
