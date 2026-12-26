/** Serves the built game and runs its live matches. `bun server/main.ts [--port 8101] [--root dist] [--db data/accounts.db]` */
import { statSync } from "node:fs";
import { join, resolve } from "node:path";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import { cleanLevel } from "../src/game/level";
import { Nav } from "../src/game/nav";
import { TICKS, cleanCode, cleanName, isDifficulty, isKind, readUp, type Down, type Kind } from "../src/net/protocol";
import { MAPS, buildKit } from "../src/world/build";
import { openAccounts } from "./accounts";
import { Room, type Ground, type Guest } from "./room";

const arg = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1]! : or; };
const root = resolve(arg("root", "dist")), port = +arg("port", "8101"), hostname = arg("bind", "127.0.0.1");
/** Enough for friends and strangers, not enough to melt the machine. */
const ROOMS: Record<Kind, number> = { live: 8, duel: 16 }, SOCKETS = 80, TALK = 150;

const soldier = (await new GLTFLoader().parseAsync(await Bun.file(join(root, "models/soldier.glb")).arrayBuffer(), "")).scene;
const grounds = new Map<string, Ground>(MAPS.map((def) => { const collision = new Collision(buildKit(def).soup); return [def.id, { def, collision, nav: new Nav(collision, def), soldier }]; }));
const rooms = new Map<string, Room>(), accounts = openAccounts(arg("db", join(root, "../data/accounts.db")));
accounts.tidy(); setInterval(() => accounts.tidy(), 86_400_000);

/** Open games spill into another when one fills up. A private one is either there for you or full. A private live one is a lobby: its map is whatever its owner has picked, so the code is all that finds it. */
function seat(kind: Kind, map: string, code: string, bots: string | null): Room | null {
  const ground = grounds.get(map), priv = kind === "live" && code !== "open", at = priv ? `${kind}:private:${code}` : `${kind}:${map}:${code}`; if (!ground && !(priv && rooms.has(at))) return null;
  if (priv) { const room = rooms.get(at); if (room) return room.full ? null : room; if ([...rooms.values()].filter((r) => r.kind === kind).length >= ROOMS[kind]) return null; const made = new Room(at, ground!, isDifficulty(bots) ? bots : "normal", kind, (id) => grounds.get(id)); rooms.set(at, made); return made; }
  // somebody already there comes before an empty room
  if (code === "open") for (const r of rooms.values()) if (r.key.startsWith(`${at}:`) && !r.full) return r;
  for (let i = 1; i <= ROOMS[kind]; i++) {
    const key = code === "open" ? `${at}:${i}` : at, room = rooms.get(key);
    if (room && !room.full) return room;
    if (!room) { if ([...rooms.values()].filter((r) => r.kind === kind).length >= ROOMS[kind]) return null; const made = new Room(key, ground!, code !== "open" && isDifficulty(bots) ? bots : "normal", kind); rooms.set(key, made); return made; }
    if (code !== "open") return null;
  }
  return null;
}

interface Talk { kind: Kind; map: string; code: string; name: string; level: number; bots: string | null; room: Room | null; guest: Guest | null; said: number; since: number }
const TYPES: Record<string, string> = { js: "text/javascript", glb: "model/gltf-binary", wav: "audio/wav", webm: "audio/webm", webp: "image/webp", woff2: "font/woff2", json: "application/json", css: "text/css", html: "text/html; charset=utf-8", bin: "application/octet-stream", svg: "image/svg+xml", png: "image/png" };
/** Static files with byte ranges, which browsers need to loop and seek streamed music. */
function file(req: Request, path: string): Response {
  let at: string; try { at = resolve(root, `.${decodeURIComponent(path)}`); } catch { return new Response("Bad path", { status: 400 }); }
  if (at !== root && !at.startsWith(`${root}/`)) return new Response("Not found", { status: 404 }); if (path.endsWith("/")) at = join(at, "index.html");
  const stat = statSync(at, { throwIfNoEntry: false }); if (!stat?.isFile()) return new Response("Not found", { status: 404 });
  // Baked light has to match the geometry in the script, so it is always revalidated.
  const tag = `"${stat.size.toString(36)}-${Math.floor(stat.mtimeMs).toString(36)}"`, cache = path.startsWith("/assets/") || new URL(req.url).searchParams.has("v") ? "public, max-age=31536000, immutable" : /^\/(audio|tex|models|ui)\//.test(path) ? "public, max-age=3600" : "no-cache";
  const headers: Record<string, string> = { "Content-Type": TYPES[at.split(".").at(-1)!] ?? "application/octet-stream", "Cache-Control": cache, "Accept-Ranges": "bytes", "X-Content-Type-Options": "nosniff", ETag: tag };
  if (req.headers.get("if-none-match") === tag) return new Response(null, { status: 304, headers });
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? ""), body = Bun.file(at);
  if (!m || (!m[1] && !m[2])) return new Response(body, { headers });
  const start = m[1] ? +m[1] : Math.max(0, stat.size - +m[2]!), end = m[1] && m[2] ? Math.min(+m[2], stat.size - 1) : stat.size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${stat.size}` } });
  return new Response(body.slice(start, end + 1), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${stat.size}` } });
}

const server = Bun.serve<Talk>({
  port, hostname, maxRequestBodySize: 1 << 16,
  fetch(req, srv) {
    const url = new URL(req.url), q = url.searchParams;
    if (url.pathname === "/live/status") { const out: Record<string, number> = Object.fromEntries(MAPS.map((m) => [m.id, 0])), waiting: string[] = []; for (const r of rooms.values()) if (r.key.includes(":open:")) { if (r.kind === "live") out[r.ground.def.id]! += r.people.length; else if (!r.full) waiting.push(r.ground.def.id); } return Response.json({ ...out, waiting }, { headers: { "Cache-Control": "no-store" } }); }
    if (url.pathname === "/live") {
      const host = URL.parse(req.headers.get("origin") ?? "")?.host ?? ""; if (host !== req.headers.get("host") && !/^(localhost|127\.0\.0\.1)(:|$)/.test(host)) return new Response("Wrong site", { status: 403 });
      if (srv.pendingWebSockets >= SOCKETS) return new Response("Full", { status: 503 });
      const kind = q.get("kind"), data: Talk = { kind: isKind(kind) ? kind : "live", map: q.get("map") ?? "", code: cleanCode(q.get("room")) || "open", name: cleanName(q.get("name")), level: cleanLevel(q.get("lv")), bots: q.get("bots"), room: null, guest: null, said: 0, since: 0 };
      return srv.upgrade(req, { data }) ? undefined : new Response("Expected a WebSocket", { status: 426 });
    }
    // everyone arrives through the tunnel, which says where from
    const api = accounts.handle(req, req.headers.get("cf-connecting-ip") ?? srv.requestIP(req)?.address ?? ""); if (api) return api;
    return req.method === "GET" || req.method === "HEAD" ? file(req, url.pathname) : new Response("No", { status: 405 });
  },
  websocket: {
    maxPayloadLength: 8192, idleTimeout: 60, perMessageDeflate: true, backpressureLimit: 1 << 20, closeOnBackpressureLimit: true,
    open(ws) { const d = ws.data, send = (m: Down) => void ws.send(JSON.stringify(m), true); d.room = seat(d.kind, d.map, d.code, d.bots); if (!d.room) { send({ t: "full" }); ws.close(); return; } d.guest = d.room.join(d.name, send, undefined, d.level); },
    message(ws, raw) {
      const d = ws.data, now = performance.now(); if (now - d.since > 1000) { d.since = now; d.said = 0; } if (++d.said > TALK) { ws.close(1008, "Too much"); return; }
      const m = typeof raw === "string" ? readUp(raw) : null; if (m && d.room && d.guest) d.room.hear(d.guest, m);
    },
    close(ws) { const { room, guest } = ws.data; if (!room || !guest) return; room.leave(guest); if (!room.people.length) rooms.delete(room.key); },
  },
});

let last = performance.now();
setInterval(() => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; for (const [key, r] of rooms) try { r.tick(dt); } catch (e) { console.error(key, e); } }, 1000 / TICKS);
console.log(`Sniper Pro Max on http://${hostname}:${server.port}`);
