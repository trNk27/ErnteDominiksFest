// Durable Object: haelt die Verbindungen und die Ablage, sonst nichts. Das Spiel selbst
// steckt in shared/sim — derselbe Code laeuft im Browser, wenn man allein spielt.
import { DurableObject } from "cloudflare:workers";
import { Sim, MAX_PLAYERS } from "../../shared/sim/sim.js";
const TICK_MS = 50, SAVE_MS = 15000, PART = 500000;     // ein Wert darf hoechstens 2 MB haben
const DEAD_MS = 100000, GHOST_MS = 12000;               // Browser drosseln Fenster im Hintergrund auf einen Takt pro Minute
const OLD_KEYS = ["world", "world2", "world3"];         // Staende des alten Spiels: ausdruecklich verworfen
export class GameServer extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.socks = new Map(); this.timer = null; this.saveT = 0;
    ctx.blockConcurrencyWhile(async () => {
      await ctx.storage.delete(OLD_KEYS);
      const parts = await ctx.storage.list({ prefix: "fest:" }); let save = null;
      try { if (parts.size) save = JSON.parse([...parts.values()].join("")); } catch (e) { console.error("Spielstand unlesbar", e); await ctx.storage.put(Object.fromEntries([...parts].map(([k, v]) => ["kaputt:" + k, v]))); }
      this.sim = new Sim({ save, send: (pid, m) => { try { this.socks.get(pid)?.send(JSON.stringify(m)); } catch (e) {} } });
    });
  }
  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("ErnteDominiksFest", { status: 200 });
    const { 0: client, 1: ws } = new WebSocketPair(); ws.accept();
    const q = new URL(req.url).searchParams, pw = this.env.ROOM_PASSWORD;
    const res = new Response(null, { status: 101, webSocket: client });
    if (!pw || q.get("pw") !== pw) { ws.close(4001, "wrong password"); return res; }
    // Voll, aber einer ist nur noch ein Geist (WLAN weg, Laptop zu): Der Platz wird frei
    if (this.socks.size >= MAX_PLAYERS) { const g = [...this.socks.values()].sort((a, b) => a.seen - b.seen)[0]; if (Date.now() - g.seen > GHOST_MS) g.gone(); }
    let pid = 1; while (this.socks.has(pid)) pid++;
    if (pid > MAX_PLAYERS) { ws.close(4002, "room full"); return res; }
    ws.seen = Date.now(); this.socks.set(pid, ws);
    let rate = 0, since = Date.now();
    ws.addEventListener("message", (e) => {
      const now = ws.seen = Date.now(); if (now - since > 1000) { since = now; rate = 0; }
      if (++rate > 200 || typeof e.data !== "string" || e.data.length > 20000) return;
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m?.t === "ping") return void ws.send('{"t":"pong"}');
      if (this.socks.get(pid) !== ws || !m || typeof m !== "object") return;
      try { this.sim.message(pid, m); } catch (x) { console.error(m?.t, x); }
    });
    const gone = ws.gone = () => { if (this.socks.get(pid) !== ws) return; this.socks.delete(pid); try { ws.close(4003, "timeout"); } catch (e) {} this.sim.leave(pid); if (!this.socks.size) { this.stop(); this.ctx.waitUntil(this.save()); } };
    ws.addEventListener("close", gone); ws.addEventListener("error", gone);
    this.sim.join(pid, { name: q.get("name") || "", skin: Number(q.get("skin")) || 0 });
    this.start();
    return res;
  }
  start() {
    if (this.timer) return; let last = Date.now();
    this.timer = setInterval(() => {
      const now = Date.now(), dt = Math.min((now - last) / 1000, 0.25); last = now;
      try { this.sim.tick(dt); } catch (e) { console.error("tick", e); }
      if ((this.saveT += dt * 1000) > SAVE_MS) { this.saveT = 0; for (const w of [...this.socks.values()]) if (now - w.seen > DEAD_MS) w.gone(); if (this.timer) this.ctx.waitUntil(this.save()); }
    }, TICK_MS);
  }
  stop() { clearInterval(this.timer); this.timer = null; }
  async save() { try { await this.write(); } catch (e) { console.error("Speichern fehlgeschlagen", e); } }
  async write() {
    const s = JSON.stringify(this.sim.save()), put = {}; let n = 0;
    for (let i = 0; i < s.length; i += PART) put["fest:" + String(n++).padStart(3, "0")] = s.slice(i, i + PART);
    await this.ctx.storage.transaction(async (tx) => {
      const old = await tx.list({ prefix: "fest:" }); const dead = [...old.keys()].filter((k) => !(k in put));
      if (dead.length) await tx.delete(dead); await tx.put(put);
    });
  }
}
