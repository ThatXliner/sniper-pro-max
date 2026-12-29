import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { Bells, kick, squashed } from "../src/game/bells";
import { Bullets } from "../src/game/bullets";
import { GUNS, PISTOL, RIFLES } from "../src/game/config";
import { Fx } from "../src/game/fx";
import { buildKit, loadMap } from "../src/world/build";
import { Kit } from "../src/world/kit";
import { bell, duck, type Casting } from "../src/world/parts/bells";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), fifty = RIFLES.find((r) => r.id === "barrett")!;
const cast = (o: Partial<Casting> = {}) => { const k = new Kit(); bell(k, { at: [0, 5, 0], outline: [[0.6, 0], [0.4, 0.5], [0.3, 0.9]], m: { surf: "zinc", tint: 0xffffff }, pivot: 6, toll: "church", ...o }); return k; };
const lean = (b: Bells, i = 0) => Math.hypot(b.state[i]!.x, b.state[i]!.z);
/** The furthest it leans in the next few seconds, and which way. */
function peak(b: Bells, secs = 3) { let most = 0, way = V(0, 0, 0); for (let t = 0; t < secs; t += 1 / 60) { b.update(1 / 60); if (lean(b) > most) { most = lean(b); way = V(b.state[0]!.x, 0, b.state[0]!.z); } } return { most, way }; }

test("a bell swings away from the shot, dies down over several seconds and comes to rest where it hung", () => {
  const b = new Bells(cast().bells); expect(b.moving).toBe(false); b.strike(0, V(0.5, 5.1, 0), V(-kick(fifty), 0, 0)); b.update(0.1); expect(b.state[0]!.x).toBeLessThan(-0.02); expect(Math.abs(b.state[0]!.z)).toBeLessThan(1e-6);
  let quiet = 0, t = 0.1; while (b.moving && t < 60) { b.update(1 / 60); t += 1 / 60; if (lean(b) > 0.02) quiet = t; } expect(quiet).toBeGreaterThan(2); expect(t).toBeLessThan(20); expect(b.state[0]).toMatchObject({ moving: false, x: 0, z: 0, turn: 0, cx: 0, cz: 0 });
});
test("bigger guns, lower hits and a second hit on the way out all swing it further, and it never goes past its most", () => {
  const go = (hard: number, y = 5.05) => { const b = new Bells(cast().bells); b.strike(0, V(0.5, y, 0), V(-hard, 0, 0)); return b; };
  const one = peak(go(kick(fifty))).most; expect(one).toBeGreaterThan(peak(go(kick(PISTOL))).most * 4); expect(one).toBeGreaterThan(peak(go(kick(fifty), 5.8)).most * 1.5);
  const b = go(0.1); b.strike(0, V(0.5, 5.05, 0), V(-0.1, 0, 0)); expect(peak(b).most).toBeGreaterThan(peak(go(0.1)).most * 1.6);
  const mad = go(1); for (let i = 0; i < 40; i++) { mad.strike(0, V(0.5, 5.05, 0), V(-1, 0, 0)); mad.update(0.05); expect(lean(mad)).toBeLessThanOrEqual(0.55); }
});
test("one hit off to a side turns it, and a yoke lets it go its own way more than the other", () => {
  const b = new Bells(cast().bells); b.strike(0, V(0.3, 5.1, 0.5), V(-0.3, 0, 0)); b.update(0.2); expect(Math.abs(b.state[0]!.turn)).toBeGreaterThan(0.02);
  const swung = (d: THREE.Vector3) => { const y = new Bells(cast({ yoke: [1, 0] }).bells); y.strike(0, V(0, 5.1, 0), d); return peak(y).most; }; expect(swung(V(0, 0, 0.3))).toBeGreaterThan(swung(V(0.3, 0, 0)) * 2);
});
test("it rings as it's hit and again as its clapper strikes, softer for a softer hit, and quick fire doesn't pile up", () => {
  const rings = (hard: number, shots = 1) => { const heard: number[] = [], b = new Bells(cast().bells, (_b, _i, loud) => heard.push(loud)); for (let i = 0; i < shots; i++) { b.strike(0, V(0.5, 5.05, 0), V(-hard, 0, 0)); b.update(0.02); } if (shots === 1) for (let t = 0; t < 6; t += 1 / 60) b.update(1 / 60); return heard; };
  const big = rings(kick(fifty)), small = rings(kick(PISTOL)); expect(big.length).toBeGreaterThan(1); expect(big[0]!).toBeGreaterThan(small[0]! * 1.8); expect(rings(0.05, 50).length).toBeLessThan(18); expect(Math.max(...rings(0.4, 50))).toBeLessThanOrEqual(1);
});
test("a cracked bell on the ground rings but stays put", () => {
  let heard = 0; const b = new Bells(cast({ most: 0, toll: "cracked" }).bells, () => heard++); b.strike(0, V(0.5, 5.1, 0), V(-0.4, 0, 0)); expect(heard).toBe(1); expect(b.moving).toBe(false); expect(b.on(V(0.55, 5.1, 0))).toBe(false);
});
test("a grenade near a bell sends it off, unless something's in the way", () => {
  const b = new Bells(cast().bells); b.blast(V(6, 5, 0), 0.4, 12, () => false); expect(b.moving).toBe(false); b.blast(V(40, 5, 0), 0.4, 12, () => true); expect(b.moving).toBe(false); b.blast(V(6, 5, 0), 0.4, 12, () => true); expect(peak(b).way.x).toBeLessThan(-0.05);
});

/** One round at a map's bell, and everything it did. */
function shoot(k: Kit, from: THREE.Vector3, at: THREE.Vector3) {
  const bells = new Bells(k.bells), marks: THREE.Vector3[] = [], met: number[] = []; const me = { id: 1, human: true, team: 0, alive: true, pos: V(0, 0, 0) } as unknown as Actor, dir = at.clone().sub(from).normalize(), gun = GUNS.find((g) => g.id === "barrett")!;
  const fx = { impact: (p: THREE.Vector3) => marks.push(p.clone()), whiz() {}, tracer() {}, puff() {}, trail() {}, streak() {} } as unknown as Fx, b = new Bullets(new Collision(k.soup), fx, () => [], () => V(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, bells: { list: bells, onBell: (m, d, hard) => { met.push(m.i); bells.strike(m.i, m.point, d.clone().multiplyScalar(hard)); } } });
  b.fire({ origin: from, muzzle: from, dir, speed: gun.velocity, drop: 0, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 60; i++) b.update(1 / 60); return { bells, marks, met };
}
test("a round rings each bell once, solid or not, and pushes it the way it flew", () => {
  for (const solid of [true, false]) { const { bells, marks, met } = shoot(cast({ solid }), V(0, 5.2, 30), V(0.1, 5.2, 0)); expect(met).toEqual([0]); expect(marks.length).toBeGreaterThan(0); expect(marks[0]!.distanceTo(V(0.1, 5.2, 0.52))).toBeLessThan(0.06); expect(bells.on(marks[0]!)).toBe(true); bells.update(0.1); expect(bells.state[0]!.z).toBeLessThan(0); }
  expect(shoot(cast(), V(0, 5.2, 30), V(1, 5.2, 0)).met).toEqual([]);
});
test("a wall in front of a bell that stops the round keeps it quiet", () => { const k = cast(); k.slab("concrete", -5, 5, 0, 10, 8, 14); expect(shoot(k, V(0, 5.2, 30), V(0, 5.2, 0)).met).toEqual([]); });
test("Stare Down's bell swings from either end, and a clip can start while it's moving", async () => {
  const k = buildKit(await loadMap("staredown")); expect(k.bells.length).toBe(1); const { at, outline } = k.bells[0]!, mid = V(at[0], at[1] + outline.at(-1)![1] * 0.4, at[2]);
  for (const z of [-1, 1]) { const { bells, met } = shoot(k, mid.clone().add(V(0, 0.4, z * 12)), mid); expect(met).toEqual([0]); expect(bells.moving).toBe(true); const other = new Bells(k.bells); other.load(JSON.parse(JSON.stringify(bells.save()))); for (const b of [bells, other]) b.update(0.5); expect(lean(other)).toBeCloseTo(lean(bells), 2); expect(peak(bells, 1).most).toBeGreaterThan(0.05); }
});
test("every bell drawn on a map can be shot from the air round it, and the ones on the ground don't swing", async () => {
  const seen: Record<string, number> = { evensong: 2, goatpath: 4, harvest: 2, viaduct: 2, stacked: 2, offseason: 2, fairground: 2 };
  for (const [id, n] of Object.entries(seen)) {
    const k = buildKit(await loadMap(id)); /* rubber ducks have checks of their own */ k.bells.splice(0, Infinity, ...k.bells.filter((b) => b.toll !== "duck")); expect(`${id} ${k.bells.length}`).toBe(`${id} ${n}`); const bells = new Bells(k.bells);
    k.bells.forEach((b, i) => {
      const tall = b.outline.at(-1)![1], mid = V(b.at[0], b.at[1] + tall * 0.4, b.at[2]); let rung = 0;
      for (let a = 0; a < 12; a++) { const from = mid.clone().add(V(Math.cos(a) * (b.outline[0]![0] + 0.4), 0, Math.sin(a) * (b.outline[0]![0] + 0.4))); if (shoot(k, from, mid).met.includes(i)) rung++; } expect(`${id} ${i} ${rung > 5}`).toBe(`${id} ${i} true`);
      expect(b.pivot[1]).toBeGreaterThan(b.at[1] + tall * 0.6); bells.strike(i, mid, V(0, 0, -kick(fifty))); expect(bells.state[i]!.moving).toBe(b.toll !== "cracked");
    });
  }
}, 300000);
test("a lantern on a string swings with the model it's drawn with, wherever that's been moved to", async () => {
  const k = buildKit(await loadMap("souk")), hung = k.bells.filter((b) => b.toll === "lantern"); expect(hung.length).toBeGreaterThan(20);
  for (const b of hung) { expect(k.props).toContain(b.prop!); expect(Math.hypot(b.prop!.pos[0] - b.pivot[0], b.prop!.pos[2] - b.pivot[2])).toBeLessThan(1e-6); expect(Math.abs(b.prop!.pos[1] - b.pivot[1])).toBeLessThan(0.6); }
  const { bells, met } = shoot(k, V(hung[0]!.pivot[0], hung[0]!.pivot[1] - 0.2, hung[0]!.pivot[2] + 0.6), V(hung[0]!.pivot[0], hung[0]!.pivot[1] - 0.2, hung[0]!.pivot[2])); expect(met.length).toBeGreaterThan(0); expect(bells.moving).toBe(true);
});

test("a rubber duck of any size squeaks once and rocks away from a round from any side, and one that passes beside its neck leaves it alone", () => {
  for (const g of [1, 12, 36]) {
    const k = new Kit(); duck(k, [0, 5, 0], 0.4, g); const s = g / 36, mid = V(0, 5 + 3 * s, 0);
    for (let a = 0; a < 6; a++) { const way = V(Math.cos(a), 0, Math.sin(a)), { bells, met } = shoot(k, mid.clone().addScaledVector(way, 9 * s + 1), mid); expect(met).toEqual([0]); const { most, way: to } = peak(bells); expect(most).toBeGreaterThan(0.005); expect(most).toBeLessThan(0.35); expect(to.normalize().dot(way)).toBeLessThan(-0.5); }
    expect(shoot(k, V(5 * s, 5 + 5.2 * s, 30), V(5 * s, 5 + 5.2 * s, 0)).met).toEqual([]);
  }
});
test("a rubber one gets shorter and taller as it rocks and ends up the size it was, and metal keeps its shape", () => {
  const k = new Kit(); duck(k, [0, 0, 0], 0, 36); const b = new Bells(k.bells), all: number[] = []; b.strike(0, V(0, 8, 2), V(0, 0, -kick(fifty))); let t = 0; for (; b.moving && t < 30; t += 1 / 60) { b.update(1 / 60); all.push(squashed(k.bells[0]!, b.state[0]!)); }
  expect(Math.max(...all)).toBeGreaterThan(0.01); expect(Math.min(...all)).toBeLessThan(-0.01); expect(Math.max(...all.map(Math.abs))).toBeLessThan(0.1); expect(t).toBeGreaterThan(1); expect(t).toBeLessThan(15); expect(squashed(k.bells[0]!, b.state[0]!)).toBe(0);
  const m = cast(), c = new Bells(m.bells); c.strike(0, V(0.5, 5.1, 0), V(-0.4, 0, 0)); c.update(0.1); expect(squashed(m.bells[0]!, c.state[0]!)).toBe(0);
});
