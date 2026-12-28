import { expect, test } from "bun:test";
import { existsSync, statSync } from "node:fs";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { CLIP_SHUT, DEAD_RT, IR_NAMES, Probe, SPACES, deaden, dress, enclosed, enclosure, legs, ring, spaceOfBed, surveyed, type Cast, type Rig } from "../src/engine/space";
import { absorbOf, type SurfaceId } from "../src/world/surfaces";
import { buildKit, loadMap } from "../src/world/build";
import { IRS, trim } from "../tools/fetch-irs";

/** A box room with walls `wall` high and a ceiling at `ceiling`, if any, its walls of `sides` and its roof of `top`. */
const room = (half: number, ceiling: number | null, wall = ceiling ?? 3, sides: SurfaceId = "concrete", top: SurfaceId = sides): Cast => (o, d, far) => {
  const side = [d.x > 0 ? (half - o.x) / d.x : d.x < 0 ? (-half - o.x) / d.x : Infinity, d.z > 0 ? (half - o.z) / d.z : d.z < 0 ? (-half - o.z) / d.z : Infinity].filter((t) => o.y + d.y * t <= wall);
  const w = Math.min(...side), c = ceiling !== null && d.y > 0 ? (ceiling - o.y) / d.y : Infinity, t = Math.min(w, c);
  return t <= far ? { distance: t, surface: c < w ? top : sides } : null;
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
  expect(p.tick(10, eye, counted)).not.toBeNull(); const first = asked; expect(first).toBe(13);
  expect(p.tick(10.1, eye, counted)).toBeNull(); expect(asked).toBe(first);
  expect(p.tick(10.26, eye, counted)).not.toBeNull();
});

test("a hard room rings louder, longer and brighter than a soft one the same size", () => {
  const stone = surveyed(room(4, 3.5, undefined, "concrete"), eye), cloth = surveyed(room(4, 3.5, undefined, "wood", "cloth"), eye), tiled = surveyed(room(4, 3.5, undefined, "whiteTile"), eye);
  expect(stone.k).toBeCloseTo(cloth.k); expect(stone.size).toBeCloseTo(cloth.size);
  expect(stone.hard).toBeGreaterThan(0.8); expect(tiled.hard).toBeGreaterThan(stone.hard); expect(cloth.hard).toBeLessThan(0.4);
  const hard = ring(stone), soft = ring(cloth);
  expect(hard.live + hard.dead).toBeGreaterThan((soft.live + soft.dead) * 1.5);
  expect(hard.live / (hard.live + hard.dead)).toBeGreaterThan(soft.live / (soft.live + soft.dead) + 0.2);
  expect(hard.bright).toBeGreaterThan(soft.bright * 3);
});
test("walls and floor count together: plaster walls on a stone floor sit between a plaster room and a stone one", () => {
  const plaster = surveyed(room(4, 3.5, undefined, "plaster"), eye).hard, stone = surveyed(room(4, 3.5, undefined, "concrete"), eye).hard, mixed = surveyed(room(4, 3.5, undefined, "plaster", "concrete"), eye).hard;
  expect(mixed).toBeGreaterThan(plaster); expect(mixed).toBeLessThan(stone);
});
test("a big steel hall rings longer than a small steel room", () => {
  const hall = ring(surveyed(room(9, 9, undefined, "plating"), eye)), closet = ring(surveyed(room(1.5, 2.5, undefined, "plating"), eye));
  expect(hall.live / (hall.live + hall.dead)).toBeGreaterThan(closet.live / (closet.live + closet.dead));
});
test("the absorption of materials runs from metal and tile through stone and plaster to wood, earth and cloth", () => {
  const order: SurfaceId[] = ["plating", "whiteTile", "concrete", "plaster", "wood", "sand", "cloth"], a = order.map(absorbOf);
  for (let i = 1; i < a.length; i++) expect(a[i]!).toBeGreaterThan(a[i - 1]!);
  expect(absorbOf("glass")).toBeLessThan(absorbOf("concrete")); expect(absorbOf("carpet")).toBeGreaterThan(absorbOf("wood"));
});

/** A rig that writes down what it was told, by leg. */
const fake = () => {
  type Told = { set: number[]; target: [number, number, number][] }; const said: Record<string, Told> = {};
  const param = (name: string) => { const s: Told = { set: [], target: [] }; said[name] = s; return { set value(v: number) { s.set.push(v); }, cancelScheduledValues() {}, setTargetAtTime(v: number, t: number, c: number) { s.target.push([v, t, c]); } }; };
  const leg = (name: string) => ({ conv: { buffer: null }, wet: { gain: param(name) } });
  return { said, rig: { send: {}, out: {}, tone: { frequency: param("tone") }, open: leg("open"), live: leg("live"), dead: leg("dead") } as unknown as Rig };
};
const last = (s: { target: [number, number, number][] }) => s.target[s.target.length - 1]![0];
test("in the open the walls change nothing, and under a roof they glide rather than jump", () => {
  const hard = { hard: 0.95, size: 6 }, soft = { hard: 0.1, size: 6 }, a = fake(), b = fake();
  dress(a.rig, SPACES.souk, 0, new Map(), 3, 0.35, false, hard); dress(b.rig, SPACES.souk, 0, new Map(), 3, 0.35, false, soft);
  expect(last(a.said.open!)).toBeCloseTo(SPACES.souk.open.wet); expect(last(b.said.open!)).toBeCloseTo(SPACES.souk.open.wet);
  for (const leg of ["live", "dead"]) { expect(last(a.said[leg]!)).toBeCloseTo(0); expect(last(b.said[leg]!)).toBeCloseTo(0); }
  const c = fake(); dress(c.rig, SPACES.souk, 1, new Map(), 3, 0.35, false, soft); dress(c.rig, SPACES.souk, 1, new Map(), 3.25, 0.35, false, hard);
  for (const s of Object.values(c.said)) { expect(s.set).toEqual([]); for (const [, , tc] of s.target) expect(tc).toBe(0.35); }
});
test("the ring moves a little when the walls change a little", () => {
  let was = ring({ hard: 0, size: 4 });
  for (let h = 0.01; h <= 1; h += 0.01) { const now = ring({ hard: h, size: 4 }); expect(Math.abs(now.live - was.live) + Math.abs(now.dead - was.dead)).toBeLessThan(0.05); expect(now.bright / was.bright).toBeLessThan(1.05); was = now; }
});
test("the cut-short room is the same recording, falling faster", () => {
  const rate = 1000, x = new Float32Array(3000).fill(1), d = deaden(x, rate);
  expect(d.length).toBeLessThan(x.length); expect(d[0]).toBe(1); expect(d[Math.round(DEAD_RT * rate)]!).toBeCloseTo(0.001, 4);
});

test("the fade between legs keeps its power and ends in the right room", () => {
  const s = SPACES.quarry, a = legs(s, 0), b = legs(s, 1), m = legs({ open: { ir: "ir_open", wet: 0.4 }, shut: { ir: "ir_room", wet: 0.4 } }, 0.5);
  expect(a.shut).toBeCloseTo(0); expect(a.open).toBeCloseTo(s.open.wet); expect(b.open).toBeCloseTo(0); expect(b.shut).toBeCloseTo(s.shut.wet);
  expect(m.open ** 2 + m.shut ** 2).toBeCloseTo(0.4 ** 2);
  expect(legs(s, 7)).toEqual(legs(s, 1)); expect(legs(s, -2)).toEqual(legs(s, 0));
});

test("every space has a character, and the ones that should slap are wetter than the dunes", () => {
  for (const s of Object.values(SPACES)) { for (const t of [s.open, s.shut]) { expect(IR_NAMES).toContain(t.ir); expect(t.wet).toBeGreaterThan(0); expect(t.wet).toBeLessThan(0.7); } expect(s.shut.wet).toBeGreaterThanOrEqual(s.open.wet); }
  const dry = SPACES.dunes.open.wet; for (const id of ["quarry", "rooftops", "souk", "annex", "freighter"] as const) expect(SPACES[id].open.wet).toBeGreaterThan(dry * 3);
  expect(SPACES.freighter.shut.ir).toBe("ir_hall");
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
