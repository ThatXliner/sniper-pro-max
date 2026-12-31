import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Grounds } from "../server/grounds";
import type { Down } from "../src/net/protocol";
import type { Hail } from "../src/net/queue";

setDefaultTimeout(60_000);
describe("which maps are kept ready", () => {
  const make = (on: string[] = []) => { const built: string[] = []; return { built, grounds: new Grounds(async (id) => { built.push(id); await Bun.sleep(1); if (id === "bad") throw new Error("no such map"); return { id }; }, (id) => on.includes(id), 2) }; };
  test("nothing is built until somebody asks, and two people asking at once share it", async () => { const { built, grounds } = make(); expect(built).toEqual([]); const [a, b] = await Promise.all([grounds.get("souk"), grounds.get("souk")]); expect(a).toBe(b); expect(built).toEqual(["souk"]); });
  test("the ones unused for longest go, and never one with people on it", async () => {
    const on = ["a"], { built, grounds } = make(on); for (const id of ["a", "b", "c", "d"]) await grounds.get(id); expect(["a", "b", "c", "d"].filter((id) => grounds.has(id))).toEqual(["a", "c", "d"]);
    await grounds.get("c"); await grounds.get("e"); expect(["a", "c", "d", "e"].filter((id) => grounds.has(id))).toEqual(["a", "c", "e"]); on.length = 0; grounds.tidy(); expect(grounds.has("a")).toBe(false); expect(built).toEqual(["a", "b", "c", "d", "e"]);
  });
  test("one that couldn't be built is tried again next time", async () => { const { built, grounds } = make(); for (let i = 0; i < 2; i++) await expect(grounds.get("bad")).rejects.toThrow("no such map"); expect(built.length).toBe(2); });
});

// bundled the way it's deployed, because that changes the order modules run in and how a map's thread finds its code
describe("the server that gets deployed", () => {
  const dir = mkdtempSync(join(tmpdir(), "sniper-server-")); let server: Bun.Subprocess<"ignore", "pipe", "inherit">, at = "";
  beforeAll(async () => {
    const made = Bun.spawnSync(["bun", "build", "server/main.ts", "--target", "bun", "--outfile", join(dir, "server.js")]); expect(made.exitCode).toBe(0);
    server = Bun.spawn(["bun", join(dir, "server.js"), "--port", "0", "--root", "public", "--db", join(dir, "a.db"), "--stats-db", join(dir, "s.db")], { stdout: "pipe" });
    const read = server.stdout.getReader(); at = /127\.0\.0\.1:\d+/.exec(new TextDecoder().decode((await read.read()).value))![0];
  });
  afterAll(() => { server?.kill(); rmSync(dir, { recursive: true, force: true }); });
  const knock = (map: string, room = "") => new WebSocket(`ws://${at}/live?${new URLSearchParams({ kind: "live", map, room: "open", at: room, name: "Ann" })}`, { headers: { origin: `http://${at}` } } as never);
  const seat = (map: string, room = "") => new Promise<{ ws: WebSocket; m: Down }>((ok, no) => { const ws = knock(map, room); ws.onmessage = (e) => ok({ ws, m: JSON.parse(e.data as string) as Down }); ws.onclose = () => no(new Error("hung up")); });
  const rooms = async () => ((await (await fetch(`http://${at}/live/status`)).json()) as { rooms: { id: string; map: string; people: number; seats: number }[] }).rooms;
  const welcome = (m: Down) => { if (m.t !== "welcome") throw new Error(`got ${m.t}`); return m; };
  test("people who come at once all sit down in the one public room, whatever map they had picked", async () => {
    const [a, b, c] = await Promise.all([seat("souk"), seat("souk"), seat("annex")]), w = [a, b, c].map(({ m }) => welcome(m)); expect(new Set(w.map((m) => m.id)).size).toBe(3); expect(new Set(w.map((m) => m.room))).toEqual(new Set(["1"]));
    const list = await rooms(); expect(list).toEqual([{ id: "1", map: w[0]!.map, people: 3, seats: 16 }]); expect(["souk", "annex"]).toContain(list[0]!.map); for (const { ws } of [a, b, c]) ws.close();
  });
  test("a room can be joined by its number, and a number that has gone finds the fullest", async () => {
    const a = await seat("souk"), b = await seat("", "1"), c = await seat("", "9"); for (const p of [b, c]) expect(welcome(p.m).room).toBe(welcome(a.m).room); expect((await rooms())[0]!.people).toBe(3); for (const { ws } of [a, b, c]) ws.close();
  });
  test("whoever talks or leaves before the map is ready does no harm, and doesn't hold a seat", async () => {
    await Bun.sleep(50); expect(await rooms()).toEqual([]);
    const ws = knock("quarry"); await new Promise((r) => (ws.onopen = r)); ws.send("{}"); ws.close(); const { ws: other, m } = await seat("quarry"); expect(welcome(m).map).toBe("quarry"); expect((await rooms()).map((r) => r.people)).toEqual([1]); other.close();
  });
  test("a map that doesn't exist still finds a game, on one that does", async () => { const { ws, m } = await seat("atlantis"); expect(m.t).toBe("welcome"); expect(welcome(m).map).not.toBe("atlantis"); ws.close(); });

  /** A socket that keeps what it hears, and waits for the next thing like this. */
  const talk = <M extends { t: string }>(path: string, q: Record<string, string>, cookie = "") => {
    const ws = new WebSocket(`ws://${at}${path}?${new URLSearchParams(q)}`, { headers: { origin: `http://${at}`, cookie } } as never), got: M[] = []; ws.onmessage = (e) => { const m = JSON.parse(e.data as string) as M; if (m.t !== "snap") got.push(m); };
    return { ws, got, say: (m: unknown) => ws.send(JSON.stringify(m)), next: async <T extends M["t"]>(t: T, fits: (m: Extract<M, { t: T }>) => boolean = () => true) => { for (;;) { const i = got.findIndex((m) => m.t === t && fits(m as Extract<M, { t: T }>)); if (i >= 0) return got.splice(0, i + 1)[i] as Extract<M, { t: T }>; await Bun.sleep(10); } } };
  };
  test("the owner of a private room changes its map, and everyone plays on the new one", async () => {
    const q = { kind: "live", map: "souk", room: "abc23" }, a = talk<Down>("/live", { ...q, name: "Ann" }), first = await a.next("welcome"); expect(first.priv).toMatchObject({ rules: { map: "souk" }, lobby: true, ready: false });
    expect((await a.next("rules")).ready).toBe(true);
    // whoever comes later needn't say which map it's on by now
    const b = talk<Down>("/live", { ...q, map: "", name: "Bea" }); expect((await b.next("welcome")).priv).toMatchObject({ owner: first.id, rules: { map: "souk" } });
    a.say({ t: "rules", p: { map: "freighter" } }); a.say({ t: "start" }); expect((await b.next("rules")).ready).toBe(false); expect((await b.next("rules", (m) => m.ready)).rules.map).toBe("freighter");
    a.say({ t: "start" }); for (const p of [a, b]) expect((await p.next("welcome")).priv).toMatchObject({ lobby: false, rules: { map: "freighter" } });
    // a deploy waits for these two, though their room isn't listed
    const now = await (await fetch(`http://${at}/live/status`)).json() as { rooms: unknown[]; playing: number }; expect(now.playing).toBeGreaterThanOrEqual(2); a.ws.close(); b.ws.close(); for (let i = 0; i < 50 && (await (await fetch(`http://${at}/live/status`)).json() as { playing: number }).playing; i++) await Bun.sleep(20); expect((await (await fetch(`http://${at}/live/status`)).json() as { playing: number }).playing).toBe(0);
  });
  test("two people in the ranked queue are matched on a map that's ready, and both sit down", async () => {
    const db = new Database(join(dir, "a.db")), until = Date.now() + 1e8; for (const id of [1, 2]) { db.run("INSERT INTO users (id, name, name_key, handle, created) VALUES (?, ?, ?, ?, 0)", [id, `p${id}`, `p${id}`, `h${id}`]); db.run("INSERT INTO sessions (token_hash, user_id, until) VALUES (?, ?, ?)", [new Bun.CryptoHasher("sha256").update(`s${id}`).digest("hex"), id, until]); } db.close();
    const queue = [1, 2].map((id) => talk<Hail>("/ranked", {}, `guns_sid=s${id}`)), found = await Promise.all(queue.map((s) => s.next("found"))); expect(found[0]!.room).toBe(found[1]!.room); expect(found.map((f) => f.foe.name)).toEqual(["p2", "p1"]);
    const seats = found.map((f, i) => talk<Down>("/live", { kind: "ranked", map: f.map, room: f.room }, `guns_sid=s${i + 1}`)), sat = await Promise.all(seats.map((s) => s.next("welcome"))); expect(sat.map((m) => m.team).sort()).toEqual([0, 1]); await seats[0]!.next("round");
    // nobody else gets in, and somebody who goes back to the queue is sent to the match they're in
    expect((await talk<Down>("/live", { kind: "ranked", map: found[0]!.map, room: "nothere" }, "guns_sid=s1").next("full")).t).toBe("full"); expect((await talk<Hail>("/ranked", {}, "guns_sid=s1").next("found")).room).toBe(found[0]!.room); for (const s of [...queue, ...seats]) s.ws.close();
  });
});
