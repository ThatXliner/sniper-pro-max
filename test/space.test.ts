import { expect, test } from "bun:test";
import { existsSync, statSync } from "node:fs";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { CLIP_SHUT, IR_NAMES, Probe, SPACES, enclosed, enclosure, legs, spaceOfBed, type Cast } from "../src/engine/space";
import { MAPS, buildKit } from "../src/world/build";
import { IRS, trim } from "../tools/fetch-irs";

/** A box room with walls `wall` high and a ceiling at `ceiling`, if any. */
const room = (half: number, ceiling: number | null, wall = ceiling ?? 3): Cast => (o, d, far) => {
  const side = [d.x > 0 ? (half - o.x) / d.x : d.x < 0 ? (-half - o.x) / d.x : Infinity, d.z > 0 ? (half - o.z) / d.z : d.z < 0 ? (-half - o.z) / d.z : Infinity].filter((t) => o.y + d.y * t <= wall);
  const t = Math.min(...side, ceiling !== null && d.y > 0 ? (ceiling - o.y) / d.y : Infinity); return t <= far ? { distance: t } : null;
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

test("the fade between legs keeps its power and ends in the right room", () => {
  const s = SPACES.quarry!, a = legs(s, 0), b = legs(s, 1), m = legs({ open: { ir: "ir_open", wet: 0.4 }, shut: { ir: "ir_room", wet: 0.4 } }, 0.5);
  expect(a.shut).toBeCloseTo(0); expect(a.open).toBeCloseTo(s.open.wet); expect(b.open).toBeCloseTo(0); expect(b.shut).toBeCloseTo(s.shut.wet);
  expect(m.open ** 2 + m.shut ** 2).toBeCloseTo(0.4 ** 2);
  expect(legs(s, 7)).toEqual(legs(s, 1)); expect(legs(s, -2)).toEqual(legs(s, 0));
});

test("every map has a character, and the ones that should slap are wetter than the dunes", () => {
  for (const def of MAPS) { expect(def.reverb).toBe(SPACES[def.id]!); for (const t of [def.reverb.open, def.reverb.shut]) { expect(IR_NAMES).toContain(t.ir); expect(t.wet).toBeGreaterThan(0); expect(t.wet).toBeLessThan(0.7); } expect(def.reverb.shut.wet).toBeGreaterThanOrEqual(def.reverb.open.wet); }
  const dry = SPACES.dunes!.open.wet; for (const id of ["quarry", "rooftops", "souk", "annex", "freighter"]) expect(SPACES[id]!.open.wet).toBeGreaterThan(dry * 3);
  expect(SPACES.freighter!.shut.ir).toBe("ir_hall");
});
test("a saved clip finds its map's space from its bed", () => {
  expect(spaceOfBed("amb_quarry")).toBe(SPACES.quarry!); expect(spaceOfBed("amb_nowhere")).toBe(SPACES.souk!); expect(CLIP_SHUT).toBeGreaterThan(0); expect(CLIP_SHUT).toBeLessThan(1);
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

test("a ship's hold is enclosed and its deck is not, and the dunes are mostly open", () => {
  const spots = (id: string) => { const def = MAPS.find((m) => m.id === id)!, w = new Collision(buildKit(def).soup); return [...def.spawns.flat(), ...def.posts.map((p) => p.peek)].map((p) => enclosed((o, d, far) => w.cast(o, d, far), new THREE.Vector3(p[0], p[1] + 1.6, p[2]))); };
  const ship = spots("freighter"), dunes = spots("dunes");
  expect(ship.some((k) => k > 0.7)).toBe(true); expect(ship.some((k) => k < 0.1)).toBe(true);
  expect(dunes.filter((k) => k < 0.3).length / dunes.length).toBeGreaterThan(0.8);
}, 30_000);
