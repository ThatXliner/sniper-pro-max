import { expect, test } from "bun:test";
import { existsSync, statSync } from "node:fs";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { CLIP_SHUT, DEAD_RT, IR_NAMES, Probe, SPACES, VERBS, deaden, dress, enclosed, enclosure, hallness, legs, levels, ring, spaceOfBed, surveyed, type Cast, type Rig } from "../src/engine/space";
import { absorbOf, type SurfaceId } from "../src/world/surfaces";
import { buildKit, loadMap } from "../src/world/build";
import { IRS, trim } from "../tools/fetch-irs";

/** A box room on ground at 0 with walls `wall` high and a ceiling at `ceiling`, if any, its walls of `sides`, its roof of `top` and its floor of `floor`. */
const room = (half: number, ceiling: number | null, wall = ceiling ?? 3, sides: SurfaceId = "concrete", top: SurfaceId = sides, floor: SurfaceId = top): Cast => (o, d, far) => {
  const side = [d.x > 0 ? (half - o.x) / d.x : d.x < 0 ? (-half - o.x) / d.x : Infinity, d.z > 0 ? (half - o.z) / d.z : d.z < 0 ? (-half - o.z) / d.z : Infinity].filter((t) => o.y + d.y * t <= wall);
  const w = Math.min(...side), c = ceiling !== null && d.y > 0 ? (ceiling - o.y) / d.y : Infinity, g = d.y < 0 ? -o.y / d.y : Infinity, t = Math.min(w, c, g);
  return t <= far ? { distance: t, surface: t === g ? floor : c < w ? top : sides } : null;
};
const eye = new THREE.Vector3(0, 1.6, 0);

test("open air is not enclosed, a shut room is, and a roof alone is in between", () => {
  const sky = enclosed(room(500, null), eye), shut = enclosed(room(5, 4), eye), awning = enclosed(room(500, 4), eye), yard = enclosed(room(5, null), eye);
  expect(sky).toBe(0); expect(yard).toBe(0);
  expect(shut).toBeGreaterThan(0.9);
  expect(awning).toBeGreaterThan(0.4); expect(awning).toBeLessThan(shut - 0.2);
});
test("a ceiling too high to matter does not count", () => { expect(enclosed(room(500, 40), eye)).toBe(0); });
test("each hit counts for more the closer it is", () => {
  const near = enclosure([2, 2, 2, 2, 2], Array(8).fill(3)), far = enclosure([8, 8, 8, 8, 8], Array(8).fill(10));
  expect(near).toBeGreaterThan(far); expect(far).toBeGreaterThan(0);
  expect(enclosure([null, null, null, null, null], Array(8).fill(1))).toBe(0);
});

test("the world is only asked four times a second", () => {
  const p = new Probe(), cast: Cast = room(5, 4); let asked = 0; const counted: Cast = (o, d, f) => (asked++, cast(o, d, f));
  expect(p.tick(10, eye, counted)).not.toBeNull(); const first = asked; expect(first).toBe(14);
  expect(p.tick(10.1, eye, counted)).toBeNull(); expect(asked).toBe(first);
  expect(p.tick(10.26, eye, counted)).not.toBeNull();
});

test("a hard room rings louder, longer and brighter than a soft one the same size", () => {
  const stone = surveyed(room(4, 3.5, undefined, "concrete"), eye), cloth = surveyed(room(4, 3.5, undefined, "wood", "cloth"), eye), tiled = surveyed(room(4, 3.5, undefined, "whiteTile"), eye);
  expect(stone.k).toBeCloseTo(cloth.k); expect(stone.size).toBeCloseTo(cloth.size);
  expect(stone.hard).toBeGreaterThan(0.8); expect(tiled.hard).toBeGreaterThan(stone.hard); expect(cloth.hard).toBeLessThan(0.4);
  const hard = ring(stone), soft = ring(cloth);
  expect(hard.room + hard.hall + hard.dead).toBeGreaterThan((soft.room + soft.hall + soft.dead) * 1.5);
  expect(long(hard)).toBeGreaterThan(long(soft) + 0.2);
  expect(hard.bright).toBeGreaterThan(soft.bright * 3);
});
test("walls and roof count together: plaster walls under a stone roof sit between a plaster room and a stone one", () => {
  const plaster = surveyed(room(4, 3.5, undefined, "plaster"), eye).hard, stone = surveyed(room(4, 3.5, undefined, "concrete"), eye).hard, mixed = surveyed(room(4, 3.5, undefined, "plaster", "concrete"), eye).hard;
  expect(mixed).toBeGreaterThan(plaster); expect(mixed).toBeLessThan(stone);
});
test("the floor counts: carpet or boards soften a concrete room, and a stone floor hardens a wooden one", () => {
  const at = (sides: SurfaceId, floor: SurfaceId) => surveyed(room(4, 3, undefined, sides, sides, floor), eye);
  const bare = at("concrete", "concrete"), carpeted = at("concrete", "carpet"), boarded = at("concrete", "wood"), shed = at("wood", "wood"), paved = at("wood", "concrete");
  expect(carpeted.hard).toBeLessThan(bare.hard - 0.15); expect(boarded.hard).toBeLessThan(bare.hard - 0.05); expect(boarded.hard).toBeGreaterThan(carpeted.hard);
  expect(paved.hard).toBeGreaterThan(shed.hard + 0.05);
  expect(carpeted.k).toBe(bare.k); expect(carpeted.size).toBe(bare.size);
  expect(long(ring(carpeted))).toBeLessThan(long(ring(bare))); expect(ring(carpeted).bright).toBeLessThan(ring(bare).bright);
});
test("the floor only counts underfoot: high above it, or with none, the room is its walls and roof", () => {
  const near = surveyed(room(4, 6, undefined, "concrete", "concrete", "carpet"), eye), high = surveyed(room(4, 6, undefined, "concrete", "concrete", "carpet"), new THREE.Vector3(0, 4.5, 0)), none = surveyed(room(4, 6, undefined, "concrete"), new THREE.Vector3(0, 4.5, 0));
  expect(high.hard).toBeCloseTo(none.hard); expect(near.hard).toBeLessThan(high.hard - 0.1);
});
test("a big steel hall rings longer than a small steel room", () => {
  const hall = ring(surveyed(room(9, 9, undefined, "plating"), eye)), closet = ring(surveyed(room(1.5, 2.5, undefined, "plating"), eye));
  expect(long(hall)).toBeGreaterThan(long(closet));
});
test("a big hard space rings in the hall, and a small or soft room in the room", () => {
  const hangar = surveyed(room(7, 8, undefined, "plating"), eye), concrete = surveyed(room(7, 6, undefined, "concrete"), eye), closet = surveyed(room(1.5, 2.5, undefined, "plating"), eye), barn = surveyed(room(7, 8, undefined, "wood"), eye), shed = surveyed(room(3, 3, undefined, "wood"), eye);
  for (const big of [hangar, concrete]) { const r = ring(big); expect(hallness(big)).toBeGreaterThan(0.6); expect(r.hall).toBeGreaterThan(r.room); }
  for (const small of [closet, barn, shed]) { const r = ring(small); expect(hallness(small)).toBe(0); expect(r.hall).toBe(0); expect(r.room).toBeGreaterThan(0); }
});
test("of the cut-short room, the room and the hall, no more than two ring at once", () => {
  for (let hard = 0; hard <= 1; hard += 0.02) for (let size = 1; size <= 9; size += 0.1) { const r = ring({ hard, size }); expect([r.dead, r.room, r.hall].filter((x) => x > 1e-4).length).toBeLessThanOrEqual(2); }
});
test("the hall comes in a little at a time as a room grows or hardens", () => {
  for (const hard of [0.8, 0.85, 0.9, 0.95]) { let was = ring({ hard, size: 1 }); for (let size = 1.01; size <= 10; size += 0.01) { const now = ring({ hard, size }); expect(Math.hypot(now.room - was.room, now.hall - was.hall)).toBeLessThan(0.02); expect(Math.hypot(now.room, now.hall)).toBeGreaterThanOrEqual(Math.hypot(was.room, was.hall) - 1e-9); was = now; } }
});
test("the absorption of materials runs from metal and tile through stone and plaster to wood, earth and cloth", () => {
  const order: SurfaceId[] = ["plating", "whiteTile", "concrete", "plaster", "wood", "sand", "cloth"], a = order.map(absorbOf);
  for (let i = 1; i < a.length; i++) expect(a[i]!).toBeGreaterThan(a[i - 1]!);
  expect(absorbOf("glass")).toBeLessThan(absorbOf("concrete")); expect(absorbOf("carpet")).toBeGreaterThan(absorbOf("wood"));
});

/** A rig that writes down what it was told, by convolver and feed, and what buffer each convolver was given. */
const fake = () => {
  type Told = { set: number[]; at: [number, number][]; target: [number, number, number][] }; const said: Record<string, Told> = {}, bufs: Record<string, unknown[]> = {};
  const param = (name: string) => { const s: Told = { set: [], at: [], target: [] }; said[name] = s; return { set value(v: number) { s.set.push(v); }, cancelScheduledValues() {}, setValueAtTime(v: number, t: number) { s.at.push([v, t]); }, setTargetAtTime(v: number, t: number, c: number) { s.target.push([v, t, c]); } }; };
  const verb = (v: string) => { let buffer: unknown = null; bufs[v] = []; return { conv: { get buffer() { return buffer; }, set buffer(b) { buffer = b; bufs[v]!.push(b); } }, open: { gain: param(`${v}.open`) }, shut: { gain: param(`${v}.shut`) } }; };
  return { said, bufs, rig: { send: { context: { createBuffer: (n: number, len: number, rate: number) => ({ numberOfChannels: n, length: len, sampleRate: rate, getChannelData: () => new Float32Array(len) }) } }, out: {}, tone: { frequency: param("tone") }, verbs: Object.fromEntries(VERBS.map((v) => [v, verb(v)])) } as unknown as Rig };
};
const last = (s: Told) => s.target[s.target.length - 1]![0];
type Told = { set: number[]; at: [number, number][]; target: [number, number, number][] };
const shutOf = (said: Record<string, Told>) => VERBS.map((v) => last(said[`${v}.shut`]!));
/** How much of a ring is the long part, rather than the cut-short room. */
const long = (r: ReturnType<typeof ring>) => Math.hypot(r.room, r.hall) / (Math.hypot(r.room, r.hall) + r.dead);
const buffers = () => new Map(IR_NAMES.map((n) => [n, { numberOfChannels: 1, length: 100, sampleRate: 1000, getChannelData: () => new Float32Array(100), n } as unknown as AudioBuffer]));
test("in the open the walls change nothing, and under a roof they glide rather than jump", () => {
  const hard = { hard: 0.95, size: 6 }, soft = { hard: 0.1, size: 6 }, a = fake(), b = fake();
  dress(a.rig, SPACES.souk, 0, new Map(), 3, 0.35, hard); dress(b.rig, SPACES.souk, 0, new Map(), 3, 0.35, soft);
  expect(last(a.said["ir_open.open"]!)).toBeCloseTo(SPACES.souk.open.wet); expect(last(b.said["ir_open.open"]!)).toBeCloseTo(SPACES.souk.open.wet);
  expect(shutOf(a.said)).toEqual([0, 0, 0, 0]); expect(shutOf(b.said)).toEqual([0, 0, 0, 0]);
  const c = fake(); dress(c.rig, SPACES.souk, 1, new Map(), 3, 0.35, soft); dress(c.rig, SPACES.souk, 1, new Map(), 3.25, 0.35, hard);
  for (const s of Object.values(c.said)) { expect(s.set).toEqual([]); for (const [, , tc] of s.target) expect(tc).toBe(0.35); }
});
test("walking from a small soft room into a big hard hall crossfades the recordings, and the one left behind is shut right off once it's faded", () => {
  const c = fake(), shed = { hard: 0.5, size: 3 }, hold = { hard: 0.96, size: 6 }, irs = buffers();
  dress(c.rig, SPACES.souk, 1, irs, 3, 0.35, shed); const [, room0, hall0] = shutOf(c.said);
  expect(room0).toBeGreaterThan(0); expect(hall0).toBe(0);
  dress(c.rig, SPACES.souk, 1, irs, 3.25, 0.35, hold); const [, room1, hall1] = shutOf(c.said);
  expect(hall1).toBeGreaterThan(room1); expect(room1).toBeLessThan(room0);
  expect(c.said["ir_hall.shut"]!.target.at(-1)!.slice(1)).toEqual([3.25, 0.35]); expect(c.said["ir_hall.shut"]!.set).toEqual([]);
  for (const v of VERBS) expect(c.bufs[v]!.length).toBeLessThanOrEqual(1);
  expect(c.bufs.ir_room).toEqual([irs.get("ir_room")]); expect(c.bufs.ir_hall).toEqual([irs.get("ir_hall")]);
  const off = c.said["ir_open.open"]!; expect(last(off)).toBe(0); expect(off.at.at(-1)![0]).toBe(0); expect(off.at.at(-1)![1]).toBeGreaterThan(3 + 0.35 * 5);
});
test("a level that's already on its way isn't asked again, so a still listener schedules nothing", () => {
  const c = fake(), walls = { hard: 0.8, size: 4 }; dress(c.rig, SPACES.quarry, 0.9, new Map(), 3, 0.35, walls); const n = Object.values(c.said).reduce((s, t) => s + t.target.length, 0);
  dress(c.rig, SPACES.quarry, 0.9, new Map(), 3.25, 0.35, walls); expect(Object.values(c.said).reduce((s, t) => s + t.target.length, 0)).toBe(n);
});
test("the open leg rings in the map's own recording, straight, and the shut one only through the lowpass", () => {
  for (const s of [SPACES.souk, SPACES.annex, SPACES.freighter]) for (const k of [0, 0.5, 1]) {
    const l = levels(s, k, { hard: 0.9, size: 5 });
    for (const v of VERBS) expect(l[v].open).toBeCloseTo(v === s.open.ir ? legs(s, k).open : 0);
    expect(l.ir_open.shut).toBe(0); expect(l.dead.open).toBe(0);
  }
});
test("the ring moves a little when the walls change a little", () => {
  for (const size of [2, 4, 8]) { let was = ring({ hard: 0, size });
    for (let h = 0.002; h <= 1; h += 0.002) { const now = ring({ hard: h, size }); expect(Math.hypot(now.room - was.room, now.hall - was.hall, now.dead - was.dead)).toBeLessThan(0.05); expect(now.bright / was.bright).toBeLessThan(1.05); was = now; } }
});
test("the cut-short room is the same recording, falling faster", () => {
  const rate = 1000, x = new Float32Array(3000).fill(1), d = deaden(x, rate);
  expect(d.length).toBeLessThan(x.length); expect(d[0]).toBe(1); expect(d[Math.round(DEAD_RT * rate)]!).toBeCloseTo(0.001, 4);
});

test("the fade between legs keeps its power and ends in the right room", () => {
  const s = SPACES.quarry, a = legs(s, 0), b = legs(s, 1), m = legs({ open: { ir: "ir_open", wet: 0.4 }, shut: 0.4 }, 0.5);
  expect(a.shut).toBeCloseTo(0); expect(a.open).toBeCloseTo(s.open.wet); expect(b.open).toBeCloseTo(0); expect(b.shut).toBeCloseTo(s.shut);
  expect(m.open ** 2 + m.shut ** 2).toBeCloseTo(0.4 ** 2);
  expect(legs(s, 7)).toEqual(legs(s, 1)); expect(legs(s, -2)).toEqual(legs(s, 0));
});

test("every space has a character, and the ones that should slap are wetter than the dunes", () => {
  for (const s of Object.values(SPACES)) { expect(IR_NAMES).toContain(s.open.ir); for (const wet of [s.open.wet, s.shut]) { expect(wet).toBeGreaterThan(0); expect(wet).toBeLessThan(0.7); } expect(s.shut).toBeGreaterThanOrEqual(s.open.wet); }
  const dry = SPACES.dunes.open.wet; for (const id of ["quarry", "rooftops", "souk", "annex", "freighter"] as const) expect(SPACES[id].open.wet).toBeGreaterThan(dry * 3);
});
test("a saved clip finds its map's space from its bed", () => {
  expect(spaceOfBed("amb_quarry")).toBe(SPACES.quarry); expect(spaceOfBed("amb_nowhere")).toBe(SPACES.souk); expect(CLIP_SHUT).toBeGreaterThan(0); expect(CLIP_SHUT).toBeLessThan(1);
});

test("the impulse responses are small recordings in public/audio", () => {
  for (const n of IR_NAMES) { const f = `public/audio/${n}.webm`; expect(existsSync(f) || f).toBe(true); expect(statSync(f).size).toBeLessThan(16_000); expect(IRS[n]).toBeDefined(); }
});
test("trimming drops the direct sound, keeps the gap, fades the end and levels the peak", () => {
  const rate = 1000, x = new Float32Array(2000); x[100] = -1; x[130] = 0.5; x[900] = 0.4; x[1999] = 0.3;
  const { out, peakAt } = trim(x, rate, 1);
  expect(peakAt).toBeCloseTo(0.1); expect(out.length).toBe(1000); expect(out[0]).toBe(0); expect(out[30]).toBeCloseTo(1); expect(Math.max(...out.map(Math.abs))).toBe(1);
  expect(Math.abs(out[999]!)).toBeLessThan(0.01);
});

test("a ship's hold is enclosed and its deck is not, and the dunes are mostly open", async () => {
  const spots = async (id: string) => { const def = await loadMap(id), w = new Collision(buildKit(def).soup); return [...def.spawns.flat(), ...def.posts.map((p) => p.peek)].map((p) => enclosed((o, d, far) => w.cast(o, d, far), new THREE.Vector3(p[0], p[1] + 1.6, p[2]))); };
  const ship = await spots("freighter"), dunes = await spots("dunes");
  expect(ship.some((k) => k > 0.7)).toBe(true); expect(ship.some((k) => k < 0.1)).toBe(true);
  expect(dunes.filter((k) => k < 0.3).length / dunes.length).toBeGreaterThan(0.8);
}, 30_000);
