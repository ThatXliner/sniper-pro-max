import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Grounds } from "../server/grounds";
import type { Down } from "../src/net/protocol";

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
  const knock = (map: string) => new WebSocket(`ws://${at}/live?${new URLSearchParams({ kind: "live", map, room: "open", name: "Ann" })}`, { headers: { origin: `http://${at}` } } as never);
  const seat = (map: string) => new Promise<{ ws: WebSocket; m: Down }>((ok, no) => { const ws = knock(map); ws.onmessage = (e) => ok({ ws, m: JSON.parse(e.data as string) as Down }); ws.onclose = () => no(new Error("hung up")); });
  const people = async () => (await (await fetch(`http://${at}/live/status`)).json()) as Record<string, number>;
  test("two people who come at once sit down in the same game, and somebody else can play another map", async () => {
    const [a, b, c] = await Promise.all([seat("souk"), seat("souk"), seat("annex")]); for (const { m } of [a, b, c]) expect(m.t).toBe("welcome"); const ids = [a, b].map(({ m }) => (m.t === "welcome" ? m.id : 0)); expect(ids[0]).not.toBe(ids[1]);
    expect(await people()).toMatchObject({ souk: 2, annex: 1, dunes: 0 }); for (const { ws } of [a, b, c]) ws.close();
  });
  test("whoever talks or leaves before the map is ready does no harm, and doesn't hold a seat", async () => {
    const ws = knock("quarry"); await new Promise((r) => (ws.onopen = r)); ws.send("{}"); ws.close(); const { ws: other, m } = await seat("quarry"); expect(m.t).toBe("welcome"); expect((await people()).quarry).toBe(1); other.close();
  });
  test("a map that doesn't exist has no room", async () => { const { m } = await seat("atlantis"); expect(m.t).toBe("full"); });
});
