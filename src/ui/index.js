/* GERUEST Oberflaeche: Startbild, HUD, Fenster. Muss anbieten:
   G.ui.toast(text,art) · G.ui.open(name,data) · G.ui.close() · G.ui.isOpen() (dann nimmt der Spieler keine Eingaben an, die Welt laeuft aber weiter) */
export function init(G){ G.ui={toast(){},open(){},close(){},isOpen:()=>false}; G.listen('booted',()=>{ if(!G.running) G.start({mode:'solo',name:'Test'}); }); }
export function update(G){ G.input.pressed.clear(); }
