/* Kleine Zeichen der Oberflaeche als Pixelbilder (Herzen, Muenze, Sterne ...). Einfarbige Zeichen
   (glyph(name,farbe)) werden mit der gewuenschten Farbe gefuellt. '.' leer, 'a' Farbe, 'b' Schatten, 'w' Licht. */
const M={
 heart:['..bb.bb..','.baabaab.','bawaaaaab','baaaaaaab','.baaaaab.','..baaab..','...bab...','....b....'],
 drum:['.....bbb.','....baaab','...bawaab','...baaaab','...baaab.','..bbbbb..','.bwb.....','bwwb.....','.bb......'],
 shield:['bbbbbbbbb','baaaabaab','bawaaabab','bawaaaaab','baaaaaaab','.baaaaab.','..baaab..','...bbb...'],
 coin:['..bbbb..','.baaaab.','bawwaaab','bawaaaab','baaaaaab','baaaaaab','.baaaab.','..bbbb..'],
 star:['....b....','...bab...','...bab...','bbbbabbbb','baawaaaab','.baaaaab.','..baaab..','.baababab','.bab.bab.','.bb...bb.'],
 st:['...a...','...a...','aaaaaaa','.aaaaa.','..aaa..','.aa.aa.','.a...a.'],
 lock:['..bbbb..','.b....b.','.b....b.','bbbbbbbb','baaaaaab','baabbaab','baaaaaab','bbbbbbbb'],
 sun:['a...a...a','.a..a..a.','...aaa...','..aawaa..','aaaaaaaaa','..aaaaa..','...aaa...','.a..a..a.','a...a...a'],
 moon:['...aaa..','.aaa....','.aa.....','aaa.....','aaa.....','aaaa...a','.aaaaaa.','..aaaa..'],
 arrow:['...a...','..aaa..','.aaaaa.','aaaaaaa','..aaa..','..aaa..','..aaa..'],
 up:['....a....','...aaa...','..aaaaa..','.aaaaaaa.','aaaaaaaaa'],
 check:['.......a','......aa','a....aa.','aa..aa..','.aaaa...','..aa....'],
 cross:['aa...aa','aaa.aaa','.aaaaa.','..aaa..','.aaaaa.','aaa.aaa','aa...aa'],
 pin:['..aaa..','.aaaaa.','.aa.aa.','.aaaaa.','..aaa..','...a...','...a...'],
 flag:['bw......','baaaa...','baaaaaa.','baaaa...','b.......','b.......','b.......'],
 skull:['.aaaaa.','aaaaaaa','a..a..a','aaaaaaa','.aa.aa.','.aaaaa.','.a.a.a.'],
 clock:['..aaaa..','.a....a.','a..a...a','a..a...a','a..aaa.a','a......a','.a....a.','..aaaa..'],
 bag:['..aaaa..','.a....a.','aaaaaaaa','aaaaaaaa','aaawwaaa','aaaaaaaa','aaaaaaaa','.aaaaaa.'],
 fist:['.........','.aa.aa.aa','aaaaaaaaa','a.a.a.aaa','aaaaaaaaa','aaaaaaaaa','.aaaaaaa.','..aaaaa..'],
 jump:['...aa...','..aaaa..','.aa..aa.','aa....aa','...aa...','..aaaa..','.aa..aa.','aa....aa'],
 hand:['...a.a..','.a.a.a.a','.a.a.a.a','.aaaaaaa','aaaaaaaa','.aaaaaaa','..aaaaa.','..aaaa..'],
 map:['aa....aa','awaaaawa','aawaaaaa','aaawwaaa','aaaaawaa','aaaaaawa','awaaaaaa','aa....aa'],
 chat:['aaaaaaaa','awwwwwwa','aaaaaaaa','awwwwaaa','aaaaaaaa','..aa....','.aa.....'],
 menu:['aaaaaaaa','........','aaaaaaaa','........','aaaaaaaa'],
 down:['...aa...','...aa...','...aa...','aaaaaaaa','.aaaaaa.','..aaaa..','...aa...'],
 door:['.aaaaaa.','.a....aa','.a....aa','.a...waa','.a....aa','.a....aa','aaaaaaaa'],
 face:['..aaaa..','.aaaaaa.','aa.aa.aa','aaaaaaaa','a.aaaa.a','aa....aa','.aaaaaa.','..aaaa..'],
 people:['..aa....','..aa.bb.','.aaaabb.','.aaaabbb','.aaaabbb','..aa.bb.','..aa.bb.'],
 bolt:['....aa','...aa.','..aa..','.aaaaa','...aa.','..aa..','.aa...'],
 note:['..aaaaa','..a...a','..a...a','..a...a','aaa.aaa','aaa.aaa'],
};
const cache=new Map();
export function glyph(name,color='#fff',shade='#2a1820',light='#ffffff'){
  const k=name+color+shade; let u=cache.get(k); if(u) return u;
  const m=M[name]||M.cross, w=Math.max(...m.map(r=>r.length)), h=m.length, s=Math.max(w,h), c=document.createElement('canvas'); c.width=c.height=s;
  const x=c.getContext('2d'), ox=(s-w)>>1, oy=(s-h)>>1;
  m.forEach((r,j)=>[...r].forEach((ch,i)=>{ if(ch==='.') return; x.fillStyle=ch==='a'?color:ch==='w'?light:shade; x.fillRect(ox+i,oy+j,1,1); }));
  u=c.toDataURL(); cache.set(k,u); return u;
}
