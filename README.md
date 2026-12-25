# ErnteDominiksFest

Ein Koop-Klötzchenspiel für ein bis vier Leute, direkt im Browser. Tagsüber ernten,
kochen und Gäste bewirten, nachts den Festplatz gegen die Bennis halten. Aus einem
Klappstuhl auf einem leeren Platz wird über zehn Stufen das ErnteDominiksFest.

Mit den echten Gesichtern von **Dominik**, **Manni**, **Jannes** und **Benni**.

## Spielen

Allein geht es sofort los, der Spielstand liegt im Browser. **Mit Freunden** teilen sich
bis zu vier Leute eine dauerhafte Welt hinter einem Passwort. Geld, Ruf, Rezepte, Truhen
und Aufgaben gehören dem Team. Rucksack, Leben und Hunger liegen im eigenen Browser.

Die Aufgabe oben links sagt immer, was als Nächstes kommt, und ein Pfeil zeigt den Weg.

| Taste | |
|---|---|
| `W A S D`, `Leertaste`, `Umschalt`, `C` | Laufen, springen, rennen, schleichen |
| Linke Maustaste | Pflücken, abbauen, schlagen |
| Rechte Maustaste | Benutzen, kochen, servieren, setzen, essen |
| `1`–`9`, Mausrad | Gegenstand in die Hand nehmen |
| `E` · `R` · `M` · `J` | Rucksack und Herstellen · Rezepte · Karte · Aufgaben |
| `Q` | Wegwerfen |
| `Z` · `G` · `Eingabe` | Stelle markieren · Gesten · Chat |
| `V` · `F` · `Esc` | Ansicht wechseln · aussteigen · Pause |

Am Handy gibt es Fingerbedienung, am besten im Querformat.

## Wie ein Tag läuft

- **Morgens** Felder ernten und Zutaten sammeln. Gäste kommen zur Theke und wollen ein
  bestimmtes Gericht. Wer schnell und gut kocht (★ bis ★★★), bekommt mehr Geld und Ruf.
- **Kochen** ist ein kleines Geschicklichkeitsspiel: rühren, schneiden, backen. Andere
  können an derselben Station mithelfen. Was übrig bleibt, kauft Manni. Das Gericht des
  Tages zahlt doppelt.
- **Nachts** kommen die Bennis. Licht hält sie fern, Stachelfallen, Ballmaschine und
  Waffen helfen auch. Liegen alle im Bett, ist Morgen. Jede sechste Nacht ist Blutmond.
- Wer am Boden liegt, dem kann ein Mitspieler aufhelfen.

## Was es zu entdecken gibt

- **Eine Insel mit 512 × 512 Blöcken:** das Tal, dazu Schnee, Wüste, Sumpf und Glutlande,
  vier Dörfer, ein Pagodengarten mit Schrein und Wegsteine zum schnellen Reisen.
- **Bennis in 15 Sorten**, vom Dribbel-Benni bis zum Wühl-Benni, vier Bosse in ihren
  Arenen und am Ende der Benni-König. Einen Boss ruft man mit drei Fundstücken am Altar.
- **Jannes** verrät in den Dörfern Rezepte, wenn man ihm die gewünschten Zutaten bringt.
- **Werkzeug und Fahrzeuge:** Angel, Bogen, Fleischklopfer, Enterhaken, Magnet,
  Skateboard, Boot, Gleiter und ein Laster für zwei.
- **Stufe 10: Das Fest.** Das Team stimmt ab, dann kommen Bestellungen im Akkord,
  Benni-Wellen und der König. Wer verliert, darf es am nächsten Tag wieder versuchen.
  Danach geht es endlos weiter.

## Selbst starten

Kein Build, keine Abhängigkeiten. Ein Webserver genügt:

```bash
python3 -m http.server 8000      # dann http://localhost:8000
```

Mit Server zum Testen zu mehreren:

```bash
cd party && npm ci
echo "ROOM_PASSWORD=test" > .dev.vars      # nicht eingecheckt
npx wrangler dev                           # ws://127.0.0.1:8787
# Spiel: http://localhost:8000/?server=ws://127.0.0.1:8787   (gilt nur auf localhost)
```

Tests:

```bash
node --test test/*.test.mjs                               # Regeln und Welt
node test/boot.test.mjs 8000                              # startet im Browser (Playwright)
cd party && PK_HOST=127.0.0.1:8787 node test/smoke-test.mjs   # gegen laufendes wrangler dev
```

## Veröffentlichen

Es gibt zwei Hälften, beide werden aus `main` aktuell gehalten:

- **Das Spiel** (`index.html`, `src/`, `shared/`, Bilder, Töne) sind statische Dateien für
  GitHub Pages.
- **Der Server** (`party/`) ist ein Cloudflare Worker mit Durable Object.
  [`deploy-party.yml`](.github/workflows/deploy-party.yml) lädt ihn hoch, sobald sich auf
  `main` etwas in `party/` oder `shared/` ändert. Nötig ist das Repository-Secret
  `CLOUDFLARE_API_TOKEN` (Berechtigung *Workers Scripts: Edit*). Von Hand:
  `cd party && npx wrangler deploy`.

Das Passwort legt `npx wrangler secret put ROOM_PASSWORD` fest, die Adresse steht in
[`src/net.js`](src/net.js).

> **Neuanfang:** Diese Fassung ist ein neues Spiel mit neuer Welt. Beim ersten Start
> löscht der Server die gespeicherte Welt des alten Spiels endgültig.

## Aufbau

`shared/` ist die Simulation und läuft online auf dem Server, allein im Browser, mit
demselben Code. `src/` zeigt sie an und nimmt Eingaben entgegen. Alles Weitere steht in
[`docs/ARCHITEKTUR.md`](docs/ARCHITEKTUR.md).
