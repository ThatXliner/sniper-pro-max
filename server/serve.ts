import { statSync } from "node:fs";
import { join, resolve } from "node:path";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { ratingAsLevel } from "../src/game/botrank";
import { cleanLevel } from "../src/game/level";
import { PLACED } from "../src/net/glicko";
import { TICKS, cleanCode, cleanName, isDifficulty, isKind, readUp, type Down, type Kind } from "../src/net/protocol";
import type { Hail } from "../src/net/queue";
import { CATALOGUE, cardOf } from "../src/world/catalogue";
import { openAccounts } from "./accounts";
import { Grounds, survey } from "./grounds";
import { openMapVotes } from "./mapvotes";
import { freeId, placeIn } from "./publics";
import { Rotation, draw } from "./rotation";
import { openTally } from "./tally";
import { Ladder, type Seeker } from "./ladder";
import { Room, type Ground, type Guest } from "./room";

/** Enough for friends and strangers, not enough to melt the machine. */
const ROOMS: Record<Kind, number> = { live: 8, ranked: 64 }, SOCKETS = 80, TALK = 150;
interface Talk { kind: Kind | "queue"; map: string; code: string; /** the public room asked for by its number, or "" for the fullest */ at: string; name: string; level: number; /** the level their rank is worth, or null without one */ rank: number | null; bots: string | null; room: Room | null; guest: Guest | null; said: number; since: number; /** the account, for a ranked match or the queue for one */ user: number; /** what they're known by if they leave a run and come back */ known: string[]; seeker: Seeker | null }
const TYPES: Record<string, string> = { js: "text/javascript", glb: "model/gltf-binary", wav: "audio/wav", webm: "audio/webm", webp: "image/webp", woff2: "font/woff2", json: "application/json", css: "text/css", html: "text/html; charset=utf-8", bin: "application/octet-stream", svg: "image/svg+xml", png: "image/png", webmanifest: "application/manifest+json" };

/** Serves the built game and runs its live matches, until it's stopped. */
export async function serve() {
  const arg = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1]! : or; };
  const root = resolve(arg("root", "dist")), port = +arg("port", "8101"), hostname = arg("bind", "127.0.0.1");

  const soldier = (await new GLTFLoader().parseAsync(await Bun.file(join(root, "models/soldier.glb")).arrayBuffer(), "")).scene;
  const rooms = new Map<string, Room>(), grounds = new Grounds<Ground>(async (id) => ({ ...(await survey(id)), soldier }), (id) => [...rooms.values()].some((r) => r.ground.def.id === id || r.rules.map === id)), accounts = openAccounts(arg("db", join(root, "../data/accounts.db"))), tally = openTally(arg("stats-db", join(root, "../data/stats.db"))), votes = openMapVotes(arg("maps-db", join(root, "../data/maps.db"))), MAPS = CATALOGUE.map((m) => m.id);
  accounts.tidy(); setInterval(() => accounts.tidy(), 86_400_000);

  /** Where a ranked match is, for each account that is in one, so coming back to the queue finds it again. */
  const held = new Map<number, { key: string; room: string; map: string; foe: { name: string; r: number; rd: number } }>();
  /** Puts two people from the queue in a match on this ground. */
  function match(a: Seeker, b: Seeker, ground: Ground) {
    const { def } = ground, id = crypto.randomUUID().slice(0, 8), key = `ranked:${id}`, room = new Room(key, ground, "normal", "ranked");
    room.reserve([a.user, b.user], (w, l) => accounts.ratings.settle(id, w, l)); rooms.set(key, room);
    for (const [me, foe] of [[a, b], [b, a]] as const) { const found = { key, room: id, map: def.id, foe: { name: foe.name, r: foe.r, rd: foe.rd } }; held.set(me.user, found); me.send({ t: "found", room: id, map: def.id, foe: found.foe }); }
  }
  const ladder = new Ladder(() => grounds.get(CATALOGUE[Math.floor(Math.random() * CATALOGUE.length)]!.id), match);
  setInterval(() => ladder.pump(performance.now() / 1000), 1000);

  const crowded = () => [...rooms.values()].filter((r) => r.kind === "live").length >= ROOMS.live;
  /** A private one is either there for you or full. A private live one is a lobby: its map is whatever its owner has picked, so the code is all that finds it. A room that's already there needs no `ground`. */
  function seat(kind: Kind, code: string, bots: string | null, ground?: Ground): Room | null {
    const at = kind === "ranked" ? `ranked:${code}` : `live:private:${code}`;
    // a ranked room is made when two people are matched, and nobody else walks into one
    if (kind === "ranked") return rooms.get(at) ?? null;
    const room = rooms.get(at); if (room) return room.full ? null : room; if (!ground || crowded()) return null;
    const made = new Room(at, ground, isDifficulty(bots) ? bots : "normal", kind, (id) => grounds.get(id)); rooms.set(at, made); return made;
  }
  /** The public rooms, by their numbers. There's one, and another only once it's full of people. */
  const publics = () => [...rooms.values()].filter((r) => r.loop).sort((a, b) => +a.id - +b.id);
  /** A seat in public: the room asked for, else the fullest. A new room starts on `map`, or anywhere if that isn't one. */
  async function open(at: string, map: string, still: () => boolean): Promise<Room | "full" | "gone"> {
    const found = placeIn(publics(), at); if (found) return found; if (crowded()) return "full";
    const first = cardOf(map) ? map : draw(MAPS, [], 1)[0]!, ground = await grounds.get(first); if (!still()) return "gone";
    // somebody else may have opened one while that was being built
    const now = placeIn(publics(), at); if (now) return now; if (crowded()) return "full";
    const id = freeId(publics()), key = `live:open:${id}`, made = new Room(key, ground, "normal", "live", undefined, { id, grounds: (m) => grounds.get(m), rotation: new Rotation(MAPS), save: (c) => votes.save(c) });
    rooms.set(key, made); return made;
  }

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
      if (url.pathname === "/live/status") {
        const ranked = ladder.size + [...rooms.values()].reduce((n, r) => n + (r.ranked ? r.people.length : 0), 0);
        return Response.json({ rooms: publics().map((r) => ({ id: r.id, map: r.ground.def.id, people: r.people.length, seats: r.rules.sides[0].seats + r.rules.sides[1].seats })), ranked, /* everybody a restart would throw out of a match, private ones too. deploy/publish.sh waits for this to be 0 */ playing: [...rooms.values()].reduce((n, r) => n + r.busy, 0) }, { headers: { "Cache-Control": "no-store" } });
      }
      if (url.pathname === "/live" || url.pathname === "/ranked") {
        const host = URL.parse(req.headers.get("origin") ?? "")?.host ?? ""; if (host !== req.headers.get("host") && !/^(localhost|127\.0\.0\.1)(:|$)/.test(host)) return new Response("Wrong site", { status: 403 });
        if (srv.pendingWebSockets >= SOCKETS) return new Response("Full", { status: 503 });
        // ranked is for accounts, and goes by the account's name
        const kind = url.pathname === "/ranked" ? "queue" : q.get("kind"), signed = accounts.userOf(req), me = kind === "queue" || kind === "ranked" ? signed : null, stands = signed && accounts.ratings.standing(signed.id); if ((kind === "queue" || kind === "ranked") && !me) return new Response("Sign in", { status: 401 });
        const data: Talk = { kind: kind === "queue" ? kind : isKind(kind) ? kind : "live", map: q.get("map") ?? "", code: cleanCode(q.get("room")) || "open", at: cleanCode(q.get("at")), name: me?.name ?? cleanName(q.get("name")), level: cleanLevel(q.get("lv")), rank: stands && stands.rd <= PLACED ? ratingAsLevel(stands.r) : null, bots: q.get("bots"), room: null, guest: null, said: 0, since: 0, known: [...(signed ? [`account ${signed.id}`] : []), ...((k) => (k && k.length <= 40 ? [k] : []))(q.get("me"))], user: me?.id ?? 0, seeker: null };
        return srv.upgrade(req, { data }) ? undefined : new Response("Expected a WebSocket", { status: 426 });
      }
      // everyone arrives through the tunnel, which says where from
      const ip = req.headers.get("cf-connecting-ip") ?? srv.requestIP(req)?.address ?? "", api = tally.handle(req, ip) ?? accounts.handle(req, ip); if (api) return api;
      if (url.pathname === "/stats") return new Response(null, { status: 308, headers: { Location: "/stats/" } });
      return req.method === "GET" || req.method === "HEAD" ? file(req, url.pathname) : new Response("No", { status: 405 });
    },
    websocket: {
      maxPayloadLength: 8192, idleTimeout: 60, perMessageDeflate: true, backpressureLimit: 1 << 20, closeOnBackpressureLimit: true,
      async open(ws) {
        const d = ws.data, send = (m: Down | Hail) => void ws.send(JSON.stringify(m), true), full = () => { send({ t: "full" }); ws.close(); };
        if (d.kind === "queue") {
          const mine = held.get(d.user), room = mine && rooms.get(mine.key); if (mine && room && !room.done) { send({ t: "found", room: mine.room, map: mine.map, foe: mine.foe }); ws.close(); return; } held.delete(d.user);
          const { r, rd } = accounts.ratings.seeded(d.user); d.seeker = { user: d.user, name: d.name, r, rd, since: performance.now() / 1000, send }; send({ t: "in", r, rd }); ladder.enter(d.seeker); return;
        }
        // whoever hung up while a map was being built never sits down
        const still = () => ws.readyState === WebSocket.OPEN;
        if (d.kind === "live" && d.code === "open") {
          let r: Awaited<ReturnType<typeof open>>; try { r = await open(d.at, d.map, still); } catch (e) { console.error(d.map, e); return void ws.close(1011, "That map isn't working"); }
          if (r === "gone") return; if (r === "full") return full(); d.room = r;
        } else {
          let ground: Ground | undefined;
          if (d.kind === "live" && !rooms.has(`live:private:${d.code}`)) {
            if (!cardOf(d.map)) return full(); try { ground = await grounds.get(d.map); } catch (e) { console.error(d.map, e); return void ws.close(1011, "That map isn't working"); }
            if (!still()) return;
          }
          d.room = seat(d.kind, d.code, d.bots, ground); if (!d.room) return full();
        } d.guest = d.kind === "ranked" ? d.room.arrive(d.user, d.name, send, d.level) : d.room.join(d.name, send, undefined, d.level, d.rank, d.known); if (!d.guest) { d.room = null; full(); }
      },
      message(ws, raw) {
        const d = ws.data, now = performance.now(); if (now - d.since > 1000) { d.since = now; d.said = 0; } if (++d.said > TALK) { ws.close(1008, "Too much"); return; }
        if (d.kind === "queue") { if (raw === '{"t":"stop"}' && d.seeker) { ladder.leave(d.seeker); ws.close(); } return; }
        const m = typeof raw === "string" ? readUp(raw) : null; if (m && d.room && d.guest) d.room.hear(d.guest, m);
      },
      close(ws) { const { room, guest, seeker } = ws.data; if (seeker) ladder.leave(seeker); if (!room || !guest) return; room.leave(guest); if (!room.ranked && !room.people.length) { rooms.delete(room.key); grounds.tidy(); } },
    },
  });

  let last = performance.now();
  setInterval(() => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; for (const [key, r] of rooms) { try { r.tick(dt); } catch (e) { console.error(key, e); } if (r.dead) { rooms.delete(key); grounds.tidy(); } } }, 1000 / TICKS);
  console.log(`Sniper Pro Max on http://${hostname}:${server.port}`);
}
