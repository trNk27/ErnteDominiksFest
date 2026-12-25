// Gegen laufendes `npx wrangler dev`:  PK_HOST=127.0.0.1:8787 ROOM_PASSWORD=test node test/smoke-test.mjs
import WebSocket from "ws";
const U = `ws://${process.env.PK_HOST || "127.0.0.1:8787"}/`, PW = process.env.ROOM_PASSWORD || "test";
let bad = 0; const ok = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) bad++; };
const open = (pw, name = "") => { const ws = new WebSocket(`${U}?pw=${pw}&name=${name}`); ws.log = []; ws.on("message", (d) => ws.log.push(JSON.parse(d))); ws.code = new Promise((r) => ws.on("close", r)); return ws; };
export const wait = async (ws, f, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { const m = ws.log.find(f); if (m) return m; await new Promise((r) => setTimeout(r, 20)); } return null; };
ok("falsches Passwort -> 4001", (await open("nein").code) === 4001);
const a = open(PW, "Anna"), wa = await wait(a, (m) => m.t === "welcome"); ok("welcome", wa?.pid >= 1);
const b = open(PW, "Bert"), wb = await wait(b, (m) => m.t === "welcome"); ok("Mitspieler in welcome", wb?.players.length === 2);
ok("join gemeldet", (await wait(a, (m) => m.t === "join"))?.p.name === "Bert");
const n = 4 + (Date.now() % 3), x = -3; for (const v of [0, n]) a.send(JSON.stringify({ t: "block", x, y: 40, z: 5, n: v })); // erst leeren: die Welt bleibt zwischen den Läufen erhalten
ok("Block kommt an", !!(await wait(b, (m) => m.t === "block" && m.n === n)));
a.send("kaputt{"); a.send(JSON.stringify({ t: "block", x: "1", y: null })); a.send(JSON.stringify({ t: "pos", x: 1 }));
const tx = (w, m) => w.send(JSON.stringify(m)), at = (w, o = {}) => tx(w, { t: "pos", x: 2.5, y: 30, z: 14.5, yaw: 0, pitch: 0, hp: 20, food: 20, ...o });
tx(a, { t: "ping" }); ok("Lebenszeichen", !!(await wait(a, (m) => m.t === "pong")));
at(a); ok("Position kommt an", (await wait(b, (m) => m.t === "pos" && m.pid === wa.pid))?.y === 30); at(b);
tx(a, { t: "dropNew", item: "dominik", n: 2, x: 2.5, y: 31, z: 14.5, vx: 0, vy: 2, vz: 0 }); const dr = await wait(b, (m) => m.t === "drop" && (m.item === "dominik" || m.l)); ok("Drop sichtbar", !!dr);
tx(a, { t: "relay", k: "swing" }); ok("Geste weitergereicht", !!(await wait(b, (m) => m.t === "relay" && m.k === "swing" && m.pid === wa.pid)));
tx(a, { t: "vehPlace", item: "truck", x: 3.5, y: 30, z: 14.5, yaw: 0 }); const ve = await wait(b, (m) => m.t === "veh" && m.kind === "truck"); ok("Fahrzeug steht", !!ve);
if (ve) { tx(a, { t: "vehEnter", id: ve.id }); tx(b, { t: "vehEnter", id: ve.id }); ok("Zwei Sitze", !!(await wait(b, (m) => m.t === "veh" && m.r[0] && m.r[1]))); b.log.length = 0; tx(b, { t: "vehLeave" }); tx(a, { t: "vehLeave" }); await wait(b, (m) => m.t === "veh" && m.id === ve.id && !m.r[0] && !m.r[1]); tx(a, { t: "vehTake", id: ve.id }); ok("Fahrzeug eingepackt", !!(await wait(b, (m) => m.t === "vehGone" && m.id === ve.id))); }
at(b, { hp: 0, state: "down" }); await wait(a, (m) => m.t === "pos" && m.state === "down"); tx(a, { t: "revive", pid: wb.pid }); ok("Aufhelfen", !!(await wait(b, (m) => m.t === "revived")));
const hund = { t: "dog", x: 2.5, y: 31.5, z: 14.5, vx: 3, vy: 5, vz: 0 }; tx(a, hund); ok("Hund nuechtern: nein", !(await wait(b, (m) => m.t === "shot" && m.k === "dog", 700)));
tx(a, { t: "trip" }); tx(a, hund); ok("Hund im Rausch: ja", !!(await wait(b, (m) => m.t === "shot" && m.k === "dog")));
const c = open(PW), d = open(PW); await wait(c, (m) => m.t === "welcome"); await wait(d, (m) => m.t === "welcome");
ok("fuenfter -> 4002", (await open(PW).code) === 4002);
b.close(); ok("leave gemeldet", !!(await wait(a, (m) => m.t === "leave" && m.pid === wb.pid)));
for (const s of [a, c, d]) s.close(); await new Promise((r) => setTimeout(r, 800));
const e = open(PW), we = await wait(e, (m) => m.t === "welcome");
ok("Welt ueberlebt leeren Raum", JSON.stringify(we?.edits || []).length > 4); ok("Zeit laeuft weiter", we?.time >= wa.time); e.close();
console.log(bad ? `${bad} fehlgeschlagen` : "alles gut"); process.exit(bad ? 1 : 0);
