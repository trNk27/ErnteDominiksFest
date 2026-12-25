# ErnteDominiksFest — Entwurf und Architektur

## Das Spiel

Koop-Klötzchenspiel in Ich-Sicht für 1–4 Spieler: **tags ernten, kochen und Gäste
bedienen, nachts die Bude gegen die Bennis halten.** Aus einem Klappstuhl am
leeren Festplatz wird über zehn Ruf-Stufen das ErnteDominiksFest.

**Ein Tag (7 min).** Morgens Felder ernten, Zutaten sammeln. Kunden kommen den Weg
herauf, stellen sich an die **Theke** und wünschen ein Gericht (Bild über dem Kopf,
Geduldsbalken). Passendes Gericht geben → Geld + Ruf, je nach Güte (★1–3) und
Tempo mehr. Überschuss kauft **Manni** zum Grundpreis; ein Tagesgericht zahlt doppelt.
Abends wird abgeschlossen, dann kommen die Bennis: Licht hält sie fern, Fallen und
Waffen auch, Klau-Bennis wollen an die Felder. Wer schlafen will, braucht Betten —
liegen alle, ist Morgen. Jede 6. Nacht Blutmond.

**Der Bogen.** Stufe 1–2 Tal, Steinzeug, Topf · 3–4 Dörfer, Eisen, Tiere, Angel ·
5–8 die vier Regionen mit eigenen Zutaten, Gegnern und je einem Boss, Pagode mit
Schrein (LSDominik) · 7–9 Dominit, Festmahl · 10 **Das Fest**: Bestellungen im
Akkord, Benni-Wellen, am Ende der Benni-König. Danach geht es endlos weiter.
Mit jeder Stufe wird der Festplatz sichtbar größer (`festUpgrade`).

**Immer klar, was als Nächstes kommt.** Eine geführte Aufgabe oben im Bild mit
Wegpfeil, ein Hinweis am Fadenkreuz („Rechtsklick: Kochen“), Herstellen per Klick.

## Regeln

1. **Eine Simulation.** Alles Gemeinsame steht in `shared/sim/` und läuft online im
   Durable Object, allein im Browser. Nie Logik doppelt. Der Client zeigt und fragt an.
2. Dem Spieler (Browser) gehören Rucksack, Leben, Hunger, Position. Alles Umkämpfte
   (Truhen, Drops, Stationen, Kasse, Bestellungen, Gegner) entscheidet die Simulation.
3. Client-Nachrichten sind unzuverlässig: mit `num`/`int` prüfen, Mengen deckeln.
4. Ids und die Reihenfolge in `blocks.js` sind Speicherformat; Neues hinten anfügen.
5. Kein Build, keine CDNs, relative Importe, ES-Module. three.js liegt in `vendor/`.
6. Handy läuft mit (`G.TOUCH`): Fingerbedienung, sparsame Grafik.
7. Oberfläche deutsch, kurz, wörtlich. Kommentare deutsch und sparsam: nur das Warum.
8. **Die Fotos der Freunde gehören ins Spiel und müssen sofort erkennbar sein.**
   Klötzchenfiguren tragen das echte Gesicht (nur Ausschnitt und Größe, die Bildpunkte
   bleiben unverändert) und die Kleidung vom Foto; Kostüm, Körper und Requisiten
   machen die Spielarten. Tierhafte Gegner bekommen eine gezeichnete Karikatur.
   Liebevoll und albern, nie herabsetzend.

## Aufteilung

| Teil | Dateien (nur dieser Teil ändert sie) |
|---|---|
| **Welt & Grafik** | `shared/world.js`, `shared/worldgen/*`, `src/gfx/*`, `src/audio.js` |
| **Kampf & Bewegung** | `shared/sim/{mobs,drops,crops,vehicles}.js`, `shared/data/mobs.js`, `src/player/*`, `src/entities/*`, `party/*` |
| **Wirtschaft & Oberfläche** | `shared/sim/{economy,orders,quests,stations,chests,fest}.js`, `shared/data/{recipes,economy}.js`, `src/ui/*`, `src/core/*`, `index.html` |
| Gemeinsam (klein halten) | `shared/data/{blocks,items}.js`, `shared/sim/{sim,blocks}.js`, `src/{main,net}.js`, `test/*` |

Die Köpfe der Gerüstdateien beschreiben, was jedes Modul anbieten muss.

## Ereignisse im Client (`G.emit` / `G.listen`)

`world{again}` · `sys:<name>` Anfangsstand je System · `start` `stop` `save` · `inv` `sel{sel}` ·
`join` `leave` · `blockBroken{x,y,z,n}` `blockPlaced{x,y,z,n}` · `playerHurt{dmg,by}` `playerDied` ·
`crafted{id,n}` `cooked{id,q,n}` `sold{id,n,sum}` `served{id,q,sum}` · `picked{id,n}` ·
`harvested{id}` `planted{id}` `ate{id}` `fished{id}` · `mobDied{kind,x,y,z,mine}` · `biome{id}` ·
`level{level}` · `settings{…}`

## Nachrichten

Grundstock in `sim.js`/`net.js`: `welcome time block join leave pos relay`. Jedes System
dokumentiert seine eigenen im Dateikopf. `relay{k,…}` ist rein kosmetisch
(`sfx`, `emote`, `ping`, `shot`, `fx`).

## Prüfen

```bash
node --test test/                        # Logik
python3 -m http.server 8000 &            # Spiel: http://localhost:8000
node test/boot.test.mjs 8000 bild.png    # Browser, allein
cd party && npx wrangler dev             # Server (party/.dev.vars: ROOM_PASSWORD=test)
node test/smoke-test.mjs                 # Server-Grundlagen
# zu zweit lokal: http://localhost:8000/?server=ws://127.0.0.1:8787
```
