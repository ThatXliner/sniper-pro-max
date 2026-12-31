import { expect, test } from "bun:test";
import { openAccounts } from "../server/accounts";
import { Career } from "../src/game/career";
import { apart, KNIVES, NADES, readPrefs, RIFLES, SIDEARMS, stockPrefs, type Settings } from "../src/game/config";
import { TOGETHER, type Saved } from "../src/game/runs";
import { none, readTotals, type Totals } from "../src/game/totals";
import { Account, excuse } from "../src/net/account";

const HOST = "guns.test", ORIGIN = `https://${HOST}`;
type Server = ReturnType<typeof openAccounts>;
/** A browser, which keeps its cookie between calls. */
function browser(server: Server, ip = "1.2.3.4") {
  let cookie = "";
  const fetch = async (path: string, init: RequestInit = {}) => { const res = (await server.handle(new Request(`http://${HOST}${path}`, { ...init, headers: { host: HOST, origin: ORIGIN, cookie, ...init.headers as object } }), ip))!, set = res.headers.get("set-cookie"); if (set) cookie = set.split(";")[0]!; return res; };
  const call = async (path: string, body?: unknown) => { const res = await fetch(path, body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); return { status: res.status, set: res.headers.get("set-cookie"), body: await res.json() as any }; };
  return { fetch, call };
}

// a passkey in software: what a phone or laptop does when the browser asks it to make or use one. From ThatXliner/jets.
const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64url"), cat = (...parts: Uint8Array[]) => Uint8Array.from(Buffer.concat(parts)), sha = async (b: Uint8Array) => new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(b)));
/** Just enough CBOR for a new passkey: maps, small numbers, text, bytes. */
function cbor(v: unknown): Uint8Array {
  const head = (major: number, n: number) => new Uint8Array(n < 24 ? [(major << 5) | n] : n < 256 ? [(major << 5) | 24, n] : [(major << 5) | 25, n >> 8, n & 255]);
  if (typeof v === "number") return v >= 0 ? head(0, v) : head(1, -1 - v); if (typeof v === "string") { const t = new TextEncoder().encode(v); return cat(head(3, t.length), t); } if (v instanceof Uint8Array) return cat(head(2, v.length), v);
  const all = v instanceof Map ? [...v.entries()] : Object.entries(v as object); return cat(head(5, all.length), ...all.flatMap(([k, x]) => [cbor(k), cbor(x)]));
}
/** A raw ECDSA signature in the DER that WebAuthn carries. */
function der(raw: Uint8Array) { const int = (b: Uint8Array) => { let i = 0; while (i < b.length - 1 && !b[i]) i++; b = b.slice(i); if (b[0]! & 0x80) b = cat(new Uint8Array([0]), b); return cat(new Uint8Array([2, b.length]), b); }, body = cat(int(raw.slice(0, 32)), int(raw.slice(32))); return cat(new Uint8Array([0x30, body.length]), body); }
async function passkey(origin = ORIGIN) {
  const keys = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]) as CryptoKeyPair, jwk = await crypto.subtle.exportKey("jwk", keys.publicKey), id = crypto.getRandomValues(new Uint8Array(16)), site = await sha(new TextEncoder().encode(HOST)); let uses = 0, userHandle = "";
  const said = (type: string, challenge: string) => new TextEncoder().encode(JSON.stringify({ type, challenge, origin })), count = () => new Uint8Array([0, 0, 0, ++uses]), wrap = (response: object) => ({ id: b64(id), rawId: b64(id), type: "public-key", clientExtensionResults: {}, response });
  return {
    async make(o: any) { userHandle = o.user.id; const cose = cbor(new Map<number, unknown>([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x!, "base64url")], [-3, Buffer.from(jwk.y!, "base64url")]])), authData = cat(site, new Uint8Array([0x45]), count(), new Uint8Array(16), new Uint8Array([0, id.length]), id, cose); return wrap({ clientDataJSON: b64(said("webauthn.create", o.challenge)), attestationObject: b64(cbor({ fmt: "none", attStmt: {}, authData })), transports: ["internal"] }); },
    async use(o: any) { const authenticatorData = cat(site, new Uint8Array([0x05]), count()), cd = said("webauthn.get", o.challenge), sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, keys.privateKey, cat(authenticatorData, await sha(cd)))); return wrap({ clientDataJSON: b64(cd), authenticatorData: b64(authenticatorData), signature: b64(der(sig)), userHandle }); },
  };
}
type Key = Awaited<ReturnType<typeof passkey>>;
const join = async (b: ReturnType<typeof browser>, name: string, key: Key) => { const s = await b.call("/api/passkey/add", { name }); return s.status === 200 ? b.call("/api/passkey/added", { prompt: s.body.prompt, response: await key.make(s.body.options) }) : s; };
const enter = async (b: ReturnType<typeof browser>, key: Key) => { const s = await b.call("/api/passkey/enter", {}); return b.call("/api/passkey/entered", { prompt: s.body.prompt, response: await key.use(s.body.options) }); };
const open = () => openAccounts(":memory:"), some = (t: Partial<Totals>): Totals => ({ ...none(), ...t });

test("make an account with a passkey, use it on another computer, sign out", async () => {
  const server = open(), a = browser(server), b = browser(server), key = await passkey(); expect((await a.call("/api/me")).body).toEqual({ user: null });
  const up = await join(a, "Maverick", key); expect(up.status).toBe(200); expect(up.body).toEqual({ runs: [null, null, null, null], user: { name: "Maverick", passkeys: 1 }, totals: none(), prefs: null, rating: null }); for (const word of ["HttpOnly", "Secure", "SameSite=Lax"]) expect(up.set).toContain(word);
  expect((await enter(b, key)).body.user.name).toBe("Maverick"); await b.call("/api/leave", {}); expect((await b.call("/api/me")).body.user).toBeNull(); expect((await a.call("/api/me")).body.user.name).toBe("Maverick");
});
test("names are checked, and belong to one person whatever the capitals", async () => {
  const server = open(); for (const name of ["no", "has space", "<b>hey</b>", "x".repeat(17), 7]) expect((await browser(server).call("/api/passkey/add", { name })).status).toBe(400);
  expect((await join(browser(server), "Goose", await passkey())).status).toBe(200); expect((await join(browser(server), "GOOSE", await passkey())).status).toBe(409);
  // two people after one name at once: whoever finishes first has it
  const a = browser(server), b = browser(server), ka = await passkey(), kb = await passkey(), pa = await a.call("/api/passkey/add", { name: "Viper" }), pb = await b.call("/api/passkey/add", { name: "viper" }); expect((await b.call("/api/passkey/added", { prompt: pb.body.prompt, response: await kb.make(pb.body.options) })).status).toBe(200); expect((await a.call("/api/passkey/added", { prompt: pa.body.prompt, response: await ka.make(pa.body.options) })).status).toBe(409); expect((await a.call("/api/me")).body.user).toBeNull();
});
test("replayed, forged, foreign, late and unknown passkeys are turned away", async () => {
  let now = Date.now(); const server = openAccounts(":memory:", () => now), a = browser(server), key = await passkey(); await join(a, "Fanboy", key); const x = browser(server), ask = async () => (await x.call("/api/passkey/enter", {})).body, answer = (prompt: string, response: unknown) => x.call("/api/passkey/entered", { prompt, response });
  let p = await ask(), r = await key.use(p.options); expect((await answer(p.prompt, r)).status).toBe(200); expect((await answer(p.prompt, r)).status).toBe(400); const next = await ask(); expect((await answer(next.prompt, r)).status).toBe(401); await x.call("/api/leave", {});
  p = await ask(); const forged = await key.use(p.options) as any; forged.response.signature = `${forged.response.signature.slice(0, -4)}AAAA`; expect((await answer(p.prompt, forged)).status).toBe(401);
  p = await ask(); expect((await answer(p.prompt, await (await passkey()).use(p.options))).status).toBe(401); p = await ask(); expect((await answer(p.prompt, undefined)).status).toBe(401);
  p = await ask(); r = await key.use(p.options); now += 6 * 60_000; expect((await answer(p.prompt, r)).status).toBe(400);
  expect((await join(x, "Phisher", await passkey("https://evil.test"))).status).toBe(400); expect((await x.call("/api/me")).body.user).toBeNull();
});
test("a second passkey opens the same account, and only from inside it", async () => {
  const server = open(), a = browser(server), one = await passkey(), two = await passkey(); await join(a, "Warlock", one); expect((await join(a, "ignored", two)).body.user).toEqual({ name: "Warlock", passkeys: 2 }); expect((await enter(browser(server), two)).body.user.name).toBe("Warlock");
  const p = (await a.call("/api/passkey/add", {})).body, late = await passkey(); await a.call("/api/leave", {}); expect((await a.call("/api/passkey/added", { prompt: p.prompt, response: await late.make(p.options) })).status).toBe(401);
});
test("one address can't keep asking for prompts", async () => { const server = open(), x = browser(server, "9.9.9.9"); for (let i = 0; i < 40; i++) expect((await x.call("/api/passkey/enter", {})).status).toBe(200); expect((await x.call("/api/passkey/enter", {})).status).toBe(429); expect((await browser(server).call("/api/passkey/enter", {})).status).toBe(200); });
test("stats from two computers add up, each batch once, and junk counts as nothing", async () => {
  const server = open(), a = browser(server), b = browser(server), key = await passkey(); await join(a, "Rooster", key); await enter(b, key);
  const one = { id: "batch-one", gain: some({ kills: 5, longest: 90, guns: { "AK-47": { kills: 5, heads: 2, shots: 9, hits: 6, longest: 0 } } }) }; await a.call("/api/stats", one); await a.call("/api/stats", one);
  const t = (await b.call("/api/stats", { id: "batch-two", gain: some({ kills: 3, longest: 40, guns: { "AK-47": { kills: 1, heads: 1, shots: 4, hits: 1, longest: 0 } } }) })).body.totals; expect([t.kills, t.longest, t.guns["AK-47"]]).toEqual([8, 90, { kills: 6, heads: 3, shots: 13, hits: 7, longest: 0 }]);
  const junk = (await b.call("/api/stats", { id: "batch-bad", gain: { kills: -5, heads: "x", shots: null, deaths: 2, guns: { "<img onerror=x>": { kills: 9 }, __proto__: 1 } } })).body.totals; expect([junk.kills, junk.deaths, Object.keys(junk.guns)]).toEqual([8, 2, ["AK-47"]]);
});
test("signed out, not JSON, or too big: nothing is kept", async () => {
  const server = open(), a = browser(server); expect((await a.call("/api/stats", { id: "batch-anon", gain: some({ kills: 1 }) })).status).toBe(401); expect((await a.call("/api/prefs", { prefs: {} })).status).toBe(401);
  await join(a, "Payload", await passkey()); expect((await a.call("/api/prefs", { prefs: { junk: "x".repeat(17000) } })).status).toBe(400); expect((await a.call("/api/prefs", { prefs: "hey" })).status).toBe(400);
  expect((await a.fetch("/api/stats", { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" })).status).toBe(415); expect((await a.call("/api/nope")).status).toBe(404); expect(server.handle(new Request(`http://${HOST}/index.html`), "")).toBeNull();
});
test("every weapon's name survives the trip", () => { const names = [...RIFLES, ...SIDEARMS, ...KNIVES, ...Object.values(NADES)].map((w) => w.name); expect(Object.keys(readTotals({ guns: Object.fromEntries(names.map((n) => [n, { kills: 1, heads: 0 }])) }).guns)).toEqual(names); });
test("a setup reads back the same, and a broken one can't break the game", () => {
  const p = stockPrefs(); p.sens = 3; p.loadouts[2]!.nade = "stun" as never; expect(JSON.stringify(readPrefs(JSON.parse(JSON.stringify(p))))).toBe(JSON.stringify(p)); expect(apart(p, stockPrefs())).toEqual(["loadouts", "sensitivity"]);
  // the second gun goes along, and like the first it's never worth asking about
  const q = { ...stockPrefs(), second: "r870" }; expect(readPrefs(q).second).toBe("r870"); expect(apart(q, stockPrefs())).toEqual([]); const { second: _, ...old } = q; expect(readPrefs(old).second).toBe("pistol"); for (const second of ["nope", "intervention", 7, null, ["awp"]]) expect(readPrefs({ ...q, second }).second).toBe("pistol");
  for (const bad of [null, 5, [], { sens: "fast", loadouts: null, keys: [] }, { loadouts: [null, 3] }, { tunes: 4, difficulty: "god" }]) expect(apart(readPrefs(bad), stockPrefs())).toEqual([]);
});

/** One computer: its storage, its settings, its tally, and a page open on it. */
function computer(server: Server, key: Key, sens = stockPrefs().sens) {
  const kept = new Map<string, string>(), store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) }, s = { ...stockPrefs(), sens } as Settings, b = browser(server), net = { down: false, deaf: "" };
  const reach = { ...key, fetch: async (path: string, init?: RequestInit) => { if (net.down) throw new TypeError("offline"); const r = await b.fetch(path, init); if (net.deaf === path) throw new TypeError("lost the reply"); return r; } };
  const page = () => new Account(new Career(store), s, (p) => Object.assign(s, p), store, reach);
  const play = (kills: number, longest = 10) => { const t = new Career(store).totals; store.setItem("sniper-pro-max-career", JSON.stringify({ ...t, kills: t.kills + kills, shots: t.shots + kills, longest: Math.max(t.longest, longest) })); };
  return { page, play, s, net, call: b.call };
}
const kills = async (c: { call: ReturnType<typeof browser>["call"] }) => (await c.call("/api/me")).body.totals.kills;

test("a new account starts with what this browser has", async () => { const c = computer(open(), await passkey(), 4), a = c.page(); c.play(12); expect(a.totals.kills).toBe(12); await a.create("Rooster"); expect(a.offer).toBeNull(); expect(a.totals.kills).toBe(12); const me = (await c.call("/api/me")).body; expect([me.totals.kills, me.prefs.sens, me.prefs.name]).toEqual([12, 4, "Rooster"]); c.play(3); expect(a.totals.kills).toBe(15); await a.sync(); await a.sync(); expect(a.totals.kills).toBe(15); expect(await kills(c)).toBe(15); });
test("signing in elsewhere asks about old stats, and adds them once", async () => {
  const server = open(), key = await passkey(), home = computer(server, key), away = computer(server, key); home.play(10); await home.page().create("Phoenix"); away.play(7);
  const a = away.page(); let shown: number | undefined; a.onChange = () => { shown = a.offer?.kills; }; await a.enter(); expect([a.offer?.kills, shown, a.totals.kills]).toEqual([7, 7, 10]); expect(await kills(home)).toBe(10);
  const reloaded = away.page(); await reloaded.refresh(); expect(reloaded.offer?.kills).toBe(7); await reloaded.answer(true); expect(reloaded.totals.kills).toBe(17); expect(await kills(home)).toBe(17);
  await reloaded.leave(); expect(reloaded.totals.kills).toBe(7); await reloaded.enter(); expect([reloaded.offer, reloaded.totals.kills]).toEqual([null, 17]);
});
test("stats left out stay out, records too, and what you do next counts", async () => { const server = open(), key = await passkey(), home = computer(server, key), away = computer(server, key); home.play(10, 50); await home.page().create("Hangman"); away.play(100, 300); const a = away.page(); await a.enter(); await a.answer(false); expect(a.totals.kills).toBe(10); away.play(2); await a.sync(); expect([a.totals.kills, a.totals.longest]).toEqual([12, 50]); const later = away.page(); await later.refresh(); expect([later.offer, later.totals.kills]).toEqual([null, 12]); });
test("a lost reply, a dropped connection or a second tab never counts a kill twice", async () => {
  const c = computer(open(), await passkey()), a = c.page(); await a.create("Iceman"); c.play(5); c.net.deaf = "/api/stats"; await a.sync(); expect(a.totals.kills).toBe(5); c.play(1); c.net.deaf = ""; const b = c.page(); await Promise.all([a.sync(), b.refresh()]); await b.sync(); expect(await kills(c)).toBe(6); expect(b.totals.kills).toBe(6);
  c.net.down = true; c.play(4); await b.sync(); expect(b.totals.kills).toBe(10); const cold = c.page(); await cold.refresh(); expect([cold.user, cold.totals.kills]).toEqual([null, 10]); c.net.down = false; await cold.refresh(); expect(await kills(c)).toBe(10);
  // the reply is lost, then you sign out and back in
  c.play(2); c.net.deaf = "/api/stats"; await cold.sync(); c.net.deaf = ""; await c.call("/api/leave", {}); const back = c.page(); await back.enter(); expect([back.offer, back.totals.kills, await kills(c)]).toEqual([null, 12, 12]);
});
test("another account on the same computer isn't handed the first one's stats", async () => { const keys = [await passkey(), await passkey()], c = computer(open(), { make: (o) => keys.shift()!.make(o), use: (o) => keys[0]!.use(o) }), a = c.page(); c.play(9); await a.create("Alice"); await a.leave(); c.play(1); await a.create("Bobby"); expect([a.totals.kills, await kills(c)]).toEqual([1, 1]); });
test("your setup follows you, and a computer with its own asks which to keep", async () => {
  const server = open(), key = await passkey(), home = computer(server, key, 5), a = home.page(); await a.create("Merlin");
  const fresh = computer(server, key), f = fresh.page(); await f.enter(); expect([f.setup, fresh.s.sens]).toEqual([null, 5]);
  const own = computer(server, key, 2), o = own.page(); await o.enter(); expect([o.differs.includes("sensitivity"), own.s.sens]).toEqual([true, 2]); const again = own.page(); await again.refresh(); expect(again.setup?.sens).toBe(5); await again.settle(false); await f.refresh(); expect(fresh.s.sens).toBe(2);
  fresh.net.down = true; fresh.s.sens = 7; f.changed(); f.flush(); await Bun.sleep(5); fresh.net.down = false; const g = fresh.page(); await g.refresh(); expect(fresh.s.sens).toBe(7); await a.refresh(); expect(home.s.sens).toBe(7);
  const third = computer(server, key, 3), t = third.page(); await t.enter(); await t.settle(true); expect(third.s.sens).toBe(7);
});
test("closing the passkey prompt isn't an error", async () => { const c = computer(open(), { ...await passkey(), use: async () => { throw Object.assign(new Error("no"), { name: "NotAllowedError" }); } }), a = c.page(), e = await a.enter().catch((x) => x); expect([excuse(e), a.user]).toEqual(["", null]); expect(excuse(new Error("Somebody has that name."))).toBe("Somebody has that name."); });

const zed = (wave: number, at = wave): Saved => ({ site: "drawbridge-camp", wave, clock: 60, killed: 9, works: { money: 250, built: [["gate", 1, 0.5]], gear: [] }, score: { kills: 9, heads: 9, shots: 9, hits: 9, longest: 50 }, at });
const waves = (a: Account) => [...a.runs.all, a.runs.together].map((r) => r?.wave ?? 0);
test("runs of zombies follow the account, the one with friends too", async () => {
  const server = open(), key = await passkey(), home = computer(server, key), away = computer(server, key), a = home.page(); a.runs.put(1, zed(3)); a.runs.put(TOGETHER, zed(8)); await a.create("Slider"); expect(waves(a)).toEqual([0, 3, 0, 8]);
  const b = away.page(); await b.enter(); expect(waves(b)).toEqual([0, 3, 0, 8]); b.runs.put(1, zed(4)); b.runs.put(TOGETHER, null); await b.pull(); await a.pull(); expect(waves(a)).toEqual([0, 4, 0, 0]);
  // a page left open with an old copy doesn't bring back a run that ended
  a.runs.put(1, null); await a.pull(); expect(waves(b)).toEqual([0, 4, 0, 0]); await b.pull(); expect(waves(b)).toEqual([0, 0, 0, 0]); await home.page().refresh(); expect(waves(home.page())).toEqual([0, 0, 0, 0]);
});
test("a run played with no connection is sent later", async () => { const c = computer(open(), await passkey()), a = c.page(); await a.create("Jester"); c.net.down = true; a.runs.put(0, zed(6)); await a.pull(); const later = c.page(); c.net.down = false; await later.refresh(); expect((await c.call("/api/me")).body.runs[0].wave).toBe(6); });
test("signing in moves this browser's runs to free places and loses none", async () => {
  const server = open(), key = await passkey(), home = computer(server, key), away = computer(server, key), a = home.page(); for (const i of [0, 1]) a.runs.put(i, zed(10 + i)); await a.create("Cougar");
  const b = away.page(); for (const i of [0, 1]) b.runs.put(i, zed(20 + i)); await b.enter(); expect(waves(b)).toEqual([10, 11, 20, 0]); await b.leave(); expect(waves(b)).toEqual([0, 21, 0, 0]);
});
test("a browser whose stats are left out keeps its runs too", async () => { const server = open(), key = await passkey(), home = computer(server, key), away = computer(server, key); await home.page().create("Stinger"); away.play(5); const b = away.page(); b.runs.put(0, zed(9)); await b.enter(); expect(waves(b)[0]).toBe(0); await b.answer(false); await away.page().refresh(); expect(waves(b)[0]).toBe(0); await b.leave(); expect(waves(b)[0]).toBe(9); });
test("runs need an account and make sense, and a clock far ahead can't hold a place", async () => {
  const now = 1e6, server = openAccounts(":memory:", () => now), a = browser(server); expect((await a.call("/api/runs", { runs: [zed(1)] })).status).toBe(401); await join(a, "Sundown", await passkey()); expect((await a.call("/api/runs", { runs: "x" })).status).toBe(400);
  expect((await a.call("/api/runs", { runs: [zed(1, 9e15), { ...zed(1), site: "souk" }, 7, null, zed(2)] })).body.runs).toEqual([zed(1, now + 60_000), null, null, null]);
});
