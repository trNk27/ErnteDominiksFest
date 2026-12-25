/* =====================================================================
   shared/items.js — alle Gegenstaende, ohne three.js und ohne DOM.
   Ausgelagert aus game.js, damit Server, Oberflaeche und Kampf dieselbe
   Tabelle lesen. Ids sind Speicherformat (Rucksack im Browser, Truhen auf
   dem Server) — bestehende niemals umbenennen.
   ===================================================================== */
export const ITEMS={
  dirt    :{ic:'🟫',nm:'Erde',        block:'dirt'},
  stone   :{ic:'🪨',nm:'Stein',       block:'rock'},
  sand    :{ic:'🟨',nm:'Sand',        block:'sand'},
  snow    :{ic:'❄️',nm:'Schnee',      block:'snow'},
  log     :{ic:'🪵',nm:'Holzstamm',   block:'log'},
  plank   :{ic:'🟧',nm:'Bretter',     block:'plank'},
  brick   :{ic:'🧱',nm:'Ziegel',      block:'brick'},
  bench   :{ic:'🛠️',nm:'Werkbank',    block:'bench'},
  chest   :{ic:'🧰',nm:'Truhe',       block:'chest'},
  pot     :{ic:'🍲',nm:'Kochtopf',    block:'pot'},
  torch   :{ic:'🔥',nm:'Fackel',      torch:true},
  sign    :{ic:'🪧',nm:'Schild',      sign:true},
  stick   :{ic:'🥢',nm:'Stock'},
  dominik :{ic:'🍑',nm:'Dominik',     food:4},
  mushroom:{ic:'🍄',nm:'Pilz',        food:2},
  // Vom friedlichen Huhn (siehe MOBS.chicken in shared/world.js): das Ei
  // fällt von selbst ab und zu, das Fleisch nur, wenn es stirbt (loot dort).
  // Kein Sprite unter sprites/items/ nötig — beide bekommen ein gezeichnetes
  // pixTex-Bild wie ball/cracker (siehe TEX unten, ICONS bleibt ohne sie).
  egg     :{ic:'🥚',nm:'Ei',          food:2},
  meat    :{ic:'🍖',nm:'Rohes Hähnchen',food:3},
  salt    :{ic:'🧂',nm:'Salz'},
  pepper  :{ic:'🌶️',nm:'Pfeffer'},
  // Saatgut. seed sagt, was daraus wird: erst der Setzling, dann die Ernte.
  kern    :{ic:'🌰',nm:'Dominikkern', seed:{sprout:'sprout_d',ripe:'bush'}},
  mycel   :{ic:'🧫',nm:'Myzel',       seed:{sprout:'sprout_m',ripe:'shroom'}},
  korn    :{ic:'🌾',nm:'Pfefferkorn', seed:{sprout:'sprout_p',ripe:'pepper'}},
  hoe     :{ic:'🧑‍🌾',nm:'Hacke',       hoe:true},
  sword   :{ic:'⚔️',nm:'Steinschwert',dmg:6, kb:3},
  axe     :{ic:'🪓',nm:'Steinaxt',    dmg:4, axe:true, kb:2.5},
  pick    :{ic:'⛏️',nm:'Spitzhacke',  dmg:3, pick:true, kb:2},
  compote :{ic:'🍯',nm:'Dominik-Kompott',food:8},
  panfry  :{ic:'🍳',nm:'Pilzpfanne',  food:10},
  soup    :{ic:'🍲',nm:'Dominik-Suppe',food:20},
  // Die Gerichte, die mit dem Huhn dazugekommen sind (Rezepte s.
  // shared/economy.js). Sie tragen bewusst KEIN gezeichnetes Bildchen und
  // stehen auch nicht in ICONS: dann liefert iconSrc() nichts, und icon()
  // fällt sauber auf das Emoji zurück (derselbe Weg, den Truhe und Schild
  // schon immer gehen). Ein Teller Essen ist als Emoji sofort zu erkennen —
  // dafür lohnt keine 16×16-Zeichnung.
  salat   :{ic:'🥗',nm:'Pfeffersalat', food:6},
  pfannkuchen:{ic:'🥞',nm:'Pfannkuchen',food:8},
  roast   :{ic:'🍗',nm:'Brathähnchen', food:12},
  omelett :{ic:'🥘',nm:'Bauernomelett',food:10},
  kuchen  :{ic:'🥧',nm:'Dominikkuchen',food:12},
  eintopf :{ic:'🍛',nm:'Hühnereintopf',food:14},
  // Vom Markt, nicht aus dem Raster. Sie wirken, solange man sie in der
  // Hand hält — deshalb steht ihre Wirkung an einem Merkmal und nicht in
  // einem eigenen Ausrüstungsfach.
  boat    :{ic:'🛶',nm:'Boot',        boat:true},
  board   :{ic:'🛹',nm:'Skateboard',  board:true},
  glider  :{ic:'🪂',nm:'Gleitschirm', glide:true},
  truck   :{ic:'🚚',nm:'Monstertruck',monster:true},
  // Was aus dem Topf kommt, wenn die Zutaten nicht zusammenpassen. Essbar
  // ist es gerade noch.
  junk    :{ic:'🤢',nm:'Angebrannte Pampe',food:1},
  // Phase A: neue Rohstoffe, Waffen und ein Fläschchen, das nichts von sich preisgibt.
  string  :{ic:'🧵',nm:'Schnur'},
  coal    :{ic:'⚫',nm:'Kohle'},
  fert    :{ic:'🧪',nm:'Aquariendünger', mystery:true},
  // sp/lift/grav bestimmen die Flugbahn (s. "Wurfgeschosse" unten) — Schleuder
  // schießt schnell und flach (kaum Schwerkraft), Basketball fliegt im hohen
  // Bogen weit, der Knaller bleibt bei seinen alten Werten (Defaults im
  // Abschuss-Code) und damit bewusst eine Nahbereichswaffe. `far` ist nur ein
  // Hinweis für itemNote unten, keine Spielmechanik.
  sling   :{ic:'🏹',nm:'Schleuder',      sling:true, ammo:'dominik', dmg:4, kb:2, sp:34, grav:.45, far:true},
  ball    :{ic:'🏀',nm:'Basketball',     throw:'ball',    dmg:5, kb:4, sp:17, lift:4.5, grav:.75, far:true},
  cracker :{ic:'🧨',nm:'Knaller',        throw:'cracker', dmg:7, kb:7, blast:3.5, fuse:1.1},
  // Der Pagodengarten (siehe BLOCKS in shared/world.js): setzbare Baustoffe
  // wie plank/brick, dazu die Trankstation als Einrichtungsgegenstand. Kein
  // Sprite unter sprites/items/ nötig — block:true-Gegenstände zeigen ihre
  // eigene Blocktextur (siehe drawnSrc: TEX[id] trägt hier zufällig denselben
  // Namen wie der Blocktyp, das Bildchen fällt also von selbst ab).
  redwood :{ic:'🟥',nm:'Zinnoberholz',   block:'redwood'},
  tile    :{ic:'⬛',nm:'Tempelziegel',   block:'tile'},
  paper   :{ic:'📃',nm:'Reispapierwand', block:'paper'},
  gravel  :{ic:'🔘',nm:'Kies',           block:'gravel'},
  alchemy :{ic:'⚗️',nm:'Trankstation',   block:'alchemy'},
  // LSDominik — gebraut an der Trankstation aus vier Pilzen und vier
  // Dominiks (siehe RECIPES). Sättigt kaum: man isst es nicht, weil man
  // Hunger hat. trip markiert, was beim Essen wirklich passiert — siehe den
  // Ess-Zweig in useRight() und startTrip() weiter unten.
  lsd     :{ic:'🌀',nm:'LSDominik',      food:2, trip:true},
  // =====================================================================
  // Ausbau "Das Fest" — Rohstoffe, Zutaten, Gerichte, Werkzeug, Ruestung.
  // tier   1 Stein · 2 Eisen · 3 Dominit (Abbautempo und noetig fuer harte Erze)
  // buff   {k,t}: Wirkung nach dem Essen/Trinken, k aus BUFFS, t in Sekunden
  // armor  Anteil des Schadens, der geschluckt wird (0..1), Slot player.armor
  // =====================================================================
  // --- Rohstoffe
  ironraw :{ic:'🟤',nm:'Roheisen'},
  iron    :{ic:'🔩',nm:'Eisenbarren'},
  goldraw :{ic:'🟡',nm:'Rohgold'},
  gold    :{ic:'🥇',nm:'Goldbarren'},
  domin   :{ic:'💎',nm:'Dominit'},
  gel     :{ic:'🟢',nm:'Glibber'},
  ember   :{ic:'🔥',nm:'Glutkern'},
  frost   :{ic:'❄️',nm:'Frostkristall'},
  fang    :{ic:'🦷',nm:'Reißzahn'},
  // --- Trophäen der Bosse
  tr_sand :{ic:'🏺',nm:'Wüstentrophäe',  trophy:true},
  tr_ice  :{ic:'🧊',nm:'Eistrophäe',     trophy:true},
  tr_swamp:{ic:'🐸',nm:'Sumpftrophäe',   trophy:true},
  tr_ash  :{ic:'🌋',nm:'Gluttrophäe',   trophy:true},
  crown   :{ic:'👑',nm:'Benni-Krone',    trophy:true},
  // --- Zutaten und ihr Saatgut
  tomato  :{ic:'🍅',nm:'Tomate',      food:3},
  corn    :{ic:'🌽',nm:'Mais',        food:3},
  wheat   :{ic:'🌾',nm:'Weizen'},
  berry   :{ic:'🫐',nm:'Eisbeere',    food:3},
  chili   :{ic:'🌶️',nm:'Wüstenchili', food:1},
  lotus   :{ic:'🪷',nm:'Sumpflotus',  food:2},
  fish    :{ic:'🐟',nm:'Fisch',       food:3},
  goldfish:{ic:'🐠',nm:'Goldfisch',   food:4},
  s_tomato:{ic:'🌱',nm:'Tomatensamen',  seed:{sprout:'sprout_t',ripe:'tomatoes'}},
  s_corn  :{ic:'🌱',nm:'Maiskörner',    seed:{sprout:'sprout_c',ripe:'corns'}},
  s_wheat :{ic:'🌱',nm:'Weizensaat',    seed:{sprout:'sprout_w',ripe:'wheats'}},
  s_berry :{ic:'🌱',nm:'Eisbeersaat',   seed:{sprout:'sprout_b',ripe:'berries'}},
  s_chili :{ic:'🌱',nm:'Chilisaat',     seed:{sprout:'sprout_h',ripe:'chilis'}},
  s_lotus :{ic:'🌱',nm:'Lotussaat',     seed:{sprout:'sprout_l',ripe:'lotuses'}},
  // --- Gerichte
  bread   :{ic:'🍞',nm:'Brot',              food:7},
  popcorn :{ic:'🍿',nm:'Popcorn',           food:5,  buff:{k:'speed',t:45}},
  tomsuppe:{ic:'🥣',nm:'Tomatensuppe',      food:9,  buff:{k:'regen',t:30}},
  grillfisch:{ic:'🐟',nm:'Grillfisch',      food:9,  buff:{k:'swim',t:120}},
  pizza   :{ic:'🍕',nm:'Festpizza',         food:14, buff:{k:'strength',t:90}},
  burger  :{ic:'🍔',nm:'Benni-Burger',      food:16, buff:{k:'resist',t:90}},
  chilicon:{ic:'🍲',nm:'Chili con Dominik', food:15, buff:{k:'heat',t:180}},
  eisbecher:{ic:'🍨',nm:'Eisbecher',        food:10, buff:{k:'cool',t:180}},
  sushi   :{ic:'🍣',nm:'Lotus-Sushi',       food:13, buff:{k:'luck',t:120}},
  festmahl:{ic:'🍱',nm:'Das Festmahl',      food:20, buff:{k:'fest',t:180}},
  // --- Tränke (Trankstation)
  p_speed :{ic:'🧃',nm:'Flitzebrause',      food:0, drink:true, buff:{k:'speed',t:120}},
  p_str   :{ic:'🥤',nm:'Kraftbrühe',        food:0, drink:true, buff:{k:'strength',t:120}},
  p_regen :{ic:'🍵',nm:'Heiltee',           food:0, drink:true, heal:10, buff:{k:'regen',t:45}},
  // --- Werkzeug und Waffen
  pick_i  :{ic:'⛏️',nm:'Eisenspitzhacke',   dmg:4, pick:true, kb:2,   tier:2},
  axe_i   :{ic:'🪓',nm:'Eisenaxt',          dmg:6, axe:true,  kb:3,   tier:2},
  sword_i :{ic:'🗡️',nm:'Eisenschwert',      dmg:9, kb:3.5,            tier:2},
  hoe_i   :{ic:'🧑‍🌾',nm:'Eisenhacke',        hoe:true, wide:1,         tier:2},
  pick_d  :{ic:'⛏️',nm:'Dominit-Spitzhacke',dmg:6, pick:true, kb:2.5, tier:3},
  axe_d   :{ic:'🪓',nm:'Dominit-Axt',       dmg:9, axe:true,  kb:3.5, tier:3},
  sword_d :{ic:'🗡️',nm:'Dominit-Klinge',    dmg:14,kb:4.5,            tier:3},
  pan     :{ic:'🍳',nm:'Bratpfanne',        dmg:5, kb:9, stun:1},
  sickle  :{ic:'🌙',nm:'Sichel',            dmg:4, kb:1, sickle:2},
  can     :{ic:'🚿',nm:'Gießkanne',         water:2},
  rod     :{ic:'🎣',nm:'Angel',             rod:true},
  bow     :{ic:'🏹',nm:'Bogen',             bow:true, ammo:'arrow', dmg:8, kb:2.5, sp:44, grav:.5, far:true},
  arrow   :{ic:'➶', nm:'Pfeil'},
  snowball:{ic:'⚪',nm:'Frostkugel',        throw:'snowball', dmg:3, kb:2, slow:3, sp:20, lift:3, grav:.7, far:true},
  // --- Rüstung (ein Slot: player.armor)
  apron   :{ic:'🎽',nm:'Kochschürze',       armor:.15},
  mail_i  :{ic:'🛡️',nm:'Eisenpanzer',       armor:.35},
  mail_d  :{ic:'🛡️',nm:'Dominitpanzer',     armor:.55},
  // --- Setzbares
  oven    :{ic:'🔥',nm:'Backofen',     block:'oven'},
  bed     :{ic:'🛏️',nm:'Bett',         block:'bed'},
  lantern :{ic:'🏮',nm:'Laterne',      block:'lantern'},
  scare   :{ic:'🎃',nm:'Vogelscheuche',block:'scare'},
  spikes  :{ic:'📌',nm:'Stachelfalle', block:'spikes'},
};

// Wirkungen aus Gerichten und Traenken. Laufen rein lokal je Spieler
// (player.buffs[k]=Restsekunden).
export const BUFFS={
  speed   :{ic:'💨',nm:'Flink',        txt:'schneller laufen'},
  strength:{ic:'💪',nm:'Kräftig',      txt:'mehr Schaden'},
  regen   :{ic:'💗',nm:'Erholt',       txt:'heilt laufend'},
  resist  :{ic:'🛡️',nm:'Zäh',          txt:'weniger Schaden'},
  luck    :{ic:'🍀',nm:'Glückspilz',   txt:'mehr Beute und Ernte'},
  swim    :{ic:'🌊',nm:'Wasserratte',  txt:'schneller schwimmen'},
  heat    :{ic:'🔥',nm:'Aufgewärmt',   txt:'schützt vor Kälte'},
  cool    :{ic:'🧊',nm:'Abgekühlt',    txt:'schützt vor Hitze'},
  fest    :{ic:'🎉',nm:'In Feierlaune',txt:'alles auf einmal'},
};
