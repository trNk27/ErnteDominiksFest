# Architektur — Ausbau „Das Fest“

## Leitidee

Ernten → kochen → verkaufen, und zwar **zusammen und mit einem Ziel vor Augen**.
Wer das Spiel zum ersten Mal öffnet, weiß in jeder Minute, was als Nächstes dran
ist. Am Ende steht das namensgebende Ereignis: das **ErnteDominiksFest** am
Manni-Markt — Bestellungen im Akkord, Benni-Wellen von allen Seiten, zum Schluss
der Benni-König.

Bogen: Tal (Dominiks, Stein) → Dörfer, Pagode, Eisen → vier Regionen mit eigenen
Zutaten, Gegnern und je einem Boss → Dominit-Ausrüstung → Festmahl → Fest.

## Unverrückbar

1. **Die alte Welt bleibt stehen.** Innerhalb ±144 ändert sich kein erzeugter
   Block. `node test/core-world.test.mjs` wacht darüber. Speicherschlüssel
   (`world3`, `edf_player3`, `edf_slots3`) bleiben; neue Felder sind optional und
   bekommen beim Laden Vorgaben. Ids sind Speicherformat.
2. **Ohne Server spielbar.** Jede Mechanik läuft offline wie online. Reine Logik
   gehört nach `shared/`, Client (offline) und Server benutzen denselben Code.
3. Nachrichten eines Clients gelten als unzuverlässig: Typ, Größe, Bereich prüfen.
4. Kein Build-Schritt, keine CDN-Abhängigkeit. Alles relativ importiert.
5. Am Handy spielbar (`TOUCH`): Bedienung per Finger, sparsame Grafik.
6. Oberfläche deutsch, kurz, wörtlich. Fotos von Personen (`benni.png`,
   `manni.png`, …) werden nicht verfremdet; Gegner sind Klötzchenfiguren.

## Dateien

| Bereich | Dateien |
|---|---|
| Daten | `shared/items.js`, `shared/economy.js` (Rezepte, Preise, Laden), `shared/world.js` (Blöcke, Gelände, Regionen) |
| Gemeinsame Logik | `shared/mobs.js` (Gegner), `shared/progress.js` (Ruf, Aufträge, Bestellungen, Fest) |
| Client | `game.js` (Kern, Verdrahtung), `src/bus.js`, `src/gfx/*`, `src/combat/*`, `src/ui/*` |
| Server | `party/src/game-server.js` (Verbindung, Ablage), `party/src/mob-director.js`, `party/src/progress-server.js` |

## Ereignisse (`src/bus.js`, nur Client)

`mobKilled{kind,x,y,z}` · `playerHurt{dmg,by}` · `playerDied{}` · `blockBroken{type,x,y,z}` ·
`blockPlaced{type}` · `pickedUp{id,n}` · `crafted{id,n}` · `cooked{id,n,perfect}` ·
`sold{id,n,sum}` · `bought{id}` · `planted{id}` · `harvested{type}` · `traded{give}` ·
`ate{id}` · `biome{id}` · `fished{id}` · `fx{kind,x,y,z,…}` (Partikel, siehe `src/gfx/particles.js`)

## Schnittstellen zwischen den Teilen

- `player.armor` (Gegenstands-Id oder null), `player.buffs` (`{k:Restsekunden}`) —
  gesetzt vom Kampf-Teil, gezeigt von der Oberfläche, in `savePersist` gesichert.
- `biomeAt`, `BOSS_SPOTS`, `WAYSTONES`, `CORE` aus `shared/world.js`.
- Server: `this.director` (MobDirector) mit `spawnBoss(kind,x,z)`,
  `startFestWave(n,{x,z})`, `clearFest()`; er ruft `server.onMobKilled(kind,pid,x,y,z)`.
  `this.progress` (ProgressServer) mit `handle(msg,pid,connId)`, `tick(dt)`,
  `snapshot()` und `load(data)`.
  Offline stehen dieselben Objekte im Client.
