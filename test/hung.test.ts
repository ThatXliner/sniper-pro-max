import { expect, test } from "bun:test";
import * as THREE from "three";
import { Movers } from "../src/engine/movers";
import { Belfry } from "../src/engine/bells";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import type { Audio } from "../src/engine/audio";
import { Bells } from "../src/game/bells";
import { Bullets } from "../src/game/bullets";
import { GUNS, type Settings } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Reel } from "../src/game/reel";
import { FLAG, pack, read, unpack, type Me } from "../src/game/tape";
import { buildKit, loadMap, stamp } from "../src/world/build";
import { Kit, type Batch } from "../src/world/kit";
import { placed } from "../src/world/parts/mesh";
import { cable, flats, hung, row, type Hang } from "../src/world/parts/hung";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), clear = () => true;
/** A lamp on a metre of flex, its shade 3 m up. */
const lamp = (o: Hang = {}) => { const k = new Kit(); hung(k, [0, 4, 0], () => k.box("enamel", 0, 3, 0, 0.4, 0.2, 0.4, { solid: false }), { light: true, ...o }); return k; };
const lean = (b: Bells, i = 0) => Math.hypot(b.state[i]!.x, b.state[i]!.z);
/** The furthest it leans, and how long until it hangs still. */
function settle(b: Bells, dt = 1 / 60) { let most = 0, secs = 0; for (; b.moving && secs < 90; secs += dt) { b.update(dt); most = Math.max(most, lean(b)); } return { most, secs }; }
const runner = (x: number, z: number, vx: number, vz = 0, y = 0) => ({ alive: true, pos: V(x, y, z), vel: V(vx, 0, vz) });
const box = (id: never, b: Batch) => { const g = new THREE.BufferGeometry(); for (const [n, a] of [["position", b.pos], ["normal", b.nor]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial()); };

/** One round fired across a kit, and what it met on the way. */
function shoot(k: Kit, from: THREE.Vector3, at: THREE.Vector3) {
  const bells = new Bells(k.hung), met: number[] = [], walls: THREE.Vector3[] = [], me = { id: 1, human: true, team: 0, alive: true, pos: V(0, 0, 0) } as unknown as Actor, gun = GUNS.find((g) => g.id === "barrett")!;
  const fx = { impact: (p: THREE.Vector3) => walls.push(p.clone()), whiz() {}, tracer() {}, puff() {}, trail() {}, streak() {} } as unknown as Fx, b = new Bullets(new Collision(k.soup), fx, () => [], () => V(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, bells: { list: bells, onBell: (m, d, hard) => { met.push(m.i); bells.strike(m.i, m.point, d.clone().multiplyScalar(hard)); } } });
  b.fire({ origin: from, muzzle: from, dir: at.clone().sub(from).normalize(), speed: gun.velocity, drop: 0, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 60; i++) b.update(1 / 60); return { bells, met, walls };
}

test("a round through a hanging lamp swings it the way it flew, and still lands on the wall behind where it always did", () => {
  const at = (k: Kit) => { k.slab("concrete", -5, 5, 0, 6, -9, -8); return shoot(k, V(0, 3.1, 20), V(0.1, 3.1, 0)); }, with_ = at(lamp()), bare = at(new Kit());
  expect(with_.met).toEqual([0]); with_.bells.update(0.1); expect(with_.bells.state[0]!.z).toBeLessThan(-0.02); const wall = (all: THREE.Vector3[]) => all.filter((p) => p.z < -7); expect(wall(with_.walls)[0]!.distanceTo(wall(bare.walls)[0]!)).toBeLessThan(1e-6);
  expect(at(lamp()).bells.meet(V(0.6, 3.1, 20), V(0, 0, -1), 40)).toBeNull();
});
test("it swings a good way when it's shot, never past its most, and comes to rest where it hung", () => {
  const b = new Bells(lamp().hung); b.strike(0, V(0, 3, 0.2), V(0, 0, -0.35)); const { most, secs } = settle(b); expect(most).toBeGreaterThan(0.2); expect(secs).toBeGreaterThan(2); expect(secs).toBeLessThan(25); expect(b.state[0]).toMatchObject({ x: 0, z: 0, turn: 0 });
  for (let i = 0; i < 30; i++) { b.strike(0, V(0, 3, 0.2), V(0, 0, -1)); b.update(0.05); expect(lean(b)).toBeLessThanOrEqual(0.72); }
});
test("what stands on its foot goes over the way it's pushed, and a thin rod sings on longer than a lamp swings", () => {
  const k = new Kit(); hung(k, [0, 4, 0], () => k.box("enamel", 0, 4, 0, 0.05, 1.5, 0.05, { solid: false }), { beat: 17, dies: 0.02, most: 0.3 }); const b = new Bells(k.hung); b.strike(0, V(0, 5.4, 0), V(0, 0, -0.3)); b.update(0.03); expect(b.state[0]!.z).toBeLessThan(0);
  const group = new THREE.Group(), movers = new Movers(k.hung.map((h) => h.drawn.body), group, box as never), bel = new Belfry(k.hung, movers, group, box as never, () => {}); bel.show(b); const p = (group.children[0] as THREE.Mesh).geometry.getAttribute("position"); let top = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > 5) top = Math.min(top, p.getZ(i)); expect(top).toBeLessThan(-0.04);
});
test("somebody running underneath stirs what's light: a few degrees at most, without a sound, and it's still again within two seconds", () => {
  let heard = 0; const b = new Bells(lamp({ toll: "lantern" }).hung, () => heard++); b.stir(runner(0.4, 0.3, 8), clear); expect(b.moving).toBe(true); const { most, secs } = settle(b); expect(most).toBeGreaterThan(0.01); expect(most).toBeLessThan(0.06); expect(secs).toBeLessThan(2); expect(heard).toBe(0);
  // as fast as anybody can go, and round and round under it
  const mad = new Bells(lamp().hung); for (let i = 0; i < 300; i++) { mad.stir(runner(0.2, 0, i % 40 < 20 ? 25 : -25), clear); mad.update(1 / 60); expect(lean(mad)).toBeLessThan(0.06); }
});
test("nobody's given away: not by walking, nor from two metres off, nor from behind a wall, nor dead, nor by what's heavy", () => {
  const stirred = (o: Hang, who: ReturnType<typeof runner>, sees = clear) => { const b = new Bells(lamp(o).hung); b.stir(who, sees); return b.moving; };
  expect(stirred({}, runner(0, 0, 8))).toBe(true); expect(stirred({}, runner(0, 0, 3))).toBe(false); expect(stirred({}, runner(2.1, 0, 8))).toBe(false); expect(stirred({}, runner(0, 0, 8), () => false)).toBe(false); expect(stirred({}, { ...runner(0, 0, 8), alive: false })).toBe(false); expect(stirred({ light: false }, runner(0, 0, 8))).toBe(false);
  expect(stirred({}, runner(0, 0, 8, 0, -4))).toBe(false); // on the floor below
});
test("a shot swings one that's only stirring as far as one hanging still, and nobody going by calms it", () => {
  const hit = (b: Bells) => { b.strike(0, V(0, 3, 0.2), V(0, 0, -0.35)); return b; }, calm = settle(hit(new Bells(lamp().hung))), a = new Bells(lamp().hung); a.stir(runner(0, 0, 8), clear); hit(a); for (let i = 0; i < 30; i++) { a.stir(runner(0, 0, 8), clear); a.update(1 / 60); } expect(settle(a).secs).toBeGreaterThan(calm.secs * 0.6);
});
test("the drawing follows, hands back every corner exactly when it's still, and a new round puts it straight back", () => {
  const k = lamp(), group = new THREE.Group(), movers = new Movers(k.hung.map((h) => h.drawn.body), group, box as never), bel = new Belfry(k.hung, movers, group, box as never, () => {}), at = () => [...(group.children[0] as THREE.Mesh).geometry.getAttribute("position").array], rest = at(), b = new Bells(k.hung);
  const hit = () => { b.strike(0, V(0, 3, 0.2), V(0, 0, -0.35)); b.update(0.2); bel.show(b); }; hit(); expect(at()).not.toEqual(rest); while (b.moving) b.update(1 / 60); bel.show(b); expect(at()).toEqual(rest);
  hit(); b.clear(); bel.show(b); expect(at()).toEqual(rest);
  // a clip shows its own, and the match's come back after
  hit(); const mid = at(), clip = new Bells(k.hung); bel.show(clip); bel.show(b); expect(at()).toEqual(mid);
});
test("a clip plays a hit and a stir as they were, wherever it starts", async () => {
  const k = lamp(), b = new Bells(k.hung), reel = new Reel({} as Audio, { clips: true, tool: "none", name: "" } as Settings, () => []), me = new Proxy({} as Me, { get: (_, n) => (n === "flags" ? FLAG.alive : 0) }); reel.begin("lastorders", 7); reel.tape.watch({ bells: b });
  const play = (secs: number) => { for (let i = 0; i < secs * 60; i++) { reel.tick(1 / 60); b.update(1 / 60); reel.frame(me, [], false); } }; play(4); b.stir(runner(0, 0, 8), clear); play(3); b.strike(0, V(0, 3, 0.2), V(0, 0, -0.35)); play(4); b.strike(0, V(0.2, 3, 0), V(-0.2, 0, 0)); play(2); const now = reel.tape.now;
  for (const from of [now - 12, now - 4]) {
    const s = read(await unpack(await pack({ map: "lastorders", shape: 7, format: 0, who: "", ...reel.tape.cut(from, now)! }))), first = s.roll.pieces[0]!, q = new Bells(k.hung); let t = first.from, seen = 0; q.load(first.start.bells ?? []);
    for (const e of s.events) if (e.op.startsWith("bells.")) { q.update(e.t - t); t = e.t; seen++; if (e.op === "bells.brush") q.brush(...(e.args as [number, THREE.Vector3])); else q.strike(...(e.args as [number, THREE.Vector3, THREE.Vector3])); } q.update(now - t); if (from < now - 10) expect(seen).toBe(3);
    expect(q.state[0]!.x).toBeCloseTo(b.state[0]!.x, 1); expect(q.state[0]!.z).toBeCloseTo(b.state[0]!.z, 1);
  }
});
test("Quiet Please's planets, Blue Hour's aerials and Night Shift's signs can all be shot, and none of it is solid", async () => {
  for (const [id, least] of [["readingroom", 9], ["rooftops", 20], ["annex", 2]] as const) {
    const k = buildKit(await loadMap(id)); expect(k.hung.length).toBeGreaterThanOrEqual(least); const b = new Bells(k.hung); let hit = 0;
    k.hung.forEach((h, i) => { const q = [...h.drawn.body.values()][0]!, [a, c, e] = [0, 1, 2].map((n) => new THREE.Vector3().fromArray(q.pos, q.idx[n]! * 3)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3], mid = a.clone().add(c).add(e).divideScalar(3), out = c.clone().sub(a).cross(e.clone().sub(a)).normalize(), m = b.meet(mid.clone().addScaledVector(out, 0.03), out.clone().negate(), 0.1); if (m) { b.strike(m.i, m.point, out.multiplyScalar(-0.3)); hit++; } }); expect(hit).toBe(k.hung.length); b.update(0.1); expect(b.moving).toBe(true); expect(stamp(k)).toBe(stamp(buildKit(await loadMap(id))));
  }
}, 120000);
/** A wall five metres high and ten long, with a sign on it, that wobbles, beside one that doesn't. */
const front = (loose = true) => { const k = new Kit(); k.slab("concrete", -5, 5, 0, 5, -0.2, 0); k.box("paint", 0, 4, 0.05, 2, 0.5, 0.06, { solid: false }); k.slab("concrete", 8, 12, 0, 5, -0.2, 0); if (loose) flats(k, [{ lo: [-6, -0.5, -0.5], hi: [6, 6, 0.5], along: [1, 0], most: 0.06, tall: 5 }]); return k; };
test("a flat front gives a few centimetres at the top and nothing at its foot, sign and all, and comes to rest exactly where it stood", () => {
  const k = front(), group = new THREE.Group(), movers = new Movers(k.hung.map((h) => h.drawn.body), group, box as never), bel = new Belfry(k.hung, movers, group, box as never, () => {}), b = new Bells(k.hung), at = () => group.children.flatMap((m) => [...(m as THREE.Mesh).geometry.getAttribute("position").array]), rest = at();
  b.strike(0, V(2, 2.5, 0), V(0.2, 0, -0.35)); let top = 0; while (b.moving) { b.update(1 / 60); bel.show(b); const now = at(); for (let i = 0; i < now.length; i += 3) { const d = Math.abs(now[i + 2]! - rest[i + 2]!); expect(now[i]).toBe(rest[i]!); expect(now[i + 1]).toBe(rest[i + 1]!); if (rest[i + 1]! < 0.01) expect(d).toBeLessThan(0.007); if (rest[i + 1]! <= 5) top = Math.max(top, d); } }
  expect(top).toBeGreaterThan(0.03); expect(top).toBeLessThanOrEqual(0.0601); expect(at()).toEqual(rest); expect(settle(b).secs).toBe(0);
});
test("a front that wobbles stops a round where a plain one does, keeps the mark, and knocks like wood", () => {
  const a = shoot(front(), V(1, 3, 20), V(1, 3, 0)), bare = shoot(front(false), V(1, 3, 20), V(1, 3, 0)); expect(a.met).toEqual([0]); expect(a.walls.map((p) => p.toArray())).toEqual(bare.walls.map((p) => p.toArray())); expect(a.bells.on(a.walls[0]!)).toBe(false); expect(stamp(front())).toBe(stamp(front(false)));
  const heard: string[] = [], b = new Bells(front().hung, () => {}, ([cue]) => heard.push(cue)); for (let i = 0; i < 4; i++) b.strike(0, V(1, 3, 0), V(0, 0, -0.35)); expect(heard).toEqual(["hit_wood"]);
});
test("hit one of a train and all of it runs: each goes round its own whole turns, its own way, and stops exactly where it was", () => {
  const k = new Kit(); [3, -5, 0].forEach((spins, i) => hung(k, [i * 4, 4, 0], () => k.box("enamel", i * 4, 3, 0, 0.4, 0.4, 0.4, { solid: false }), { most: 0.2, ...(i < 2 ? { spins, train: "sky" } : {}) }));
  const b = new Bells(k.hung), turned = [0, 0, 0], was = b.state.map((s) => s.turn); b.strike(0, V(0, 3, 0.2), V(0, 0, -0.35)); b.state.forEach((s, i) => (was[i] = s.turn)); let secs = 0; for (; b.moving && secs < 60; secs += 1 / 60) { b.update(1 / 60); b.state.forEach((s, i) => { turned[i]! += s.turn - was[i]!; was[i] = s.turn; }); }
  expect(turned[0]! / Math.PI / 2).toBeCloseTo(3, 1); expect(turned[1]! / Math.PI / 2).toBeCloseTo(-5, 1); expect(turned[2]).toBe(0); expect(secs).toBeGreaterThan(5); expect(secs).toBeLessThan(40); for (const s of b.state) expect(s).toMatchObject({ x: 0, z: 0, turn: 0 });
});
/** A windmill's wheel on an axle along x, four arms 4 m long. */
const mill = () => { const k = new Kit(), hub: [number, number, number] = [0, 6, 0]; hung(k, hub, () => { for (let q = 0; q < 4; q++) placed(k, hub, 0, () => k.box("wood", 0, 0, 0, 0.2, 4, 0.5, { solid: false }), { pitch: (q * Math.PI) / 2 }); }, { wheel: { axis: [1, 0, 0], alike: 4, creaks: ["mill_creak", 1] }, cry: ["mill_jerk", 1], weight: 1, soft: true }); return k; };
const drawn = (k: Kit) => { const group = new THREE.Group(), movers = new Movers(k.hung.map((h) => h.drawn.body), group, box as never), bel = new Belfry(k.hung, movers, group, box as never, () => {}); return { show: (b: Bells) => bel.show(b), at: () => [...(group.children[0] as THREE.Mesh).geometry.getAttribute("position").array] }; };
test("a shot at a windmill's sail jerks the wheel round, harder the farther out, and it creaks to rest looking just as it was built", () => {
  const go = (r: number) => { const heard: string[] = [], b = new Bells(mill().hung, () => {}, ([cue]) => heard.push(cue)); let turned = 0, last = 0, secs = 0; b.strike(0, V(0.1, 6 + r, 0), V(-0.35, 0, 0)); for (; b.moving && secs < 90; secs += 1 / 60) { b.update(1 / 60); const t = b.state[0]!.turn; if (b.moving) turned += Math.abs(t - last); last = t; } return { heard, turned, secs }; };
  const tip = go(3.8), root = go(1); expect(tip.turned).toBeGreaterThan(0.5); expect(tip.turned).toBeGreaterThan(root.turned); expect(tip.secs).toBeGreaterThan(2); expect(tip.secs).toBeLessThan(30); expect(tip.heard[0]).toBe("mill_jerk"); expect(tip.heard).toContain("mill_creak"); expect(tip.heard.length).toBeLessThan(25);
  const k = mill(), { show, at } = drawn(k), rest = at(), b = new Bells(k.hung); b.strike(0, V(0.1, 9.8, 0), V(-0.35, 0, 0)); b.update(0.5); show(b); expect(at()).not.toEqual(rest); while (b.moving) b.update(1 / 60); show(b); expect(at()).toEqual(rest);
  b.strike(0, V(0.1, 9.8, 0), V(-0.35, 0, 0)); b.update(0.5); b.clear(); show(b); expect(at()).toEqual(rest); // a new round
});
test("a turning wheel is shot where it's drawn, can be shoved again and slowed, and never stops a round", () => {
  const k = mill(), b = new Bells(k.hung), { show, at } = drawn(k), ray = (a: number) => b.meet(V(9, 6 + Math.cos(a) * 3.5, Math.sin(a) * 3.5), V(-1, 0, 0), 20); expect(ray(0)).not.toBeNull(); expect(ray(Math.PI / 4)).toBeNull();
  b.strike(0, V(0.1, 9.8, 0), V(0, 0, 1)); while (Math.abs(b.state[0]!.turn) < Math.PI / 4) b.update(1 / 240); show(b); const p = at(); let far = -1; for (let i = 0; i < p.length; i += 3) far = Math.max(far, Math.hypot(p[i + 1]! - 6, p[i + 2]!) > 3.9 ? Math.abs(Math.sin(2 * Math.atan2(p[i + 2]!, p[i + 1]! - 6))) : -1);
  expect(far).toBeGreaterThan(0.9); expect(ray(0)).toBeNull(); const hit = ray(Math.PI / 4)!; expect(hit.i).toBe(0); expect(hit.point.x).toBeCloseTo(0.1, 5);
  const v = b.state[0]!.vturn, push = V(0, 0, 0.2); b.strike(0, hit.point, push); expect(Math.abs(b.state[0]!.vturn - v)).toBeGreaterThan(0.1); expect(k.hung[0]!.solid).toBe(false);
  // however often it's hit, it's a windmill and not a fan
  for (let i = 0; i < 40; i++) { b.strike(0, V(0.1, 9.8, 0), V(0, 0, 1)); b.update(0.05); expect(Math.abs(b.state[0]!.vturn)).toBeLessThan(4); }
});
test("a clip that opens while the wheel is going round shows it where it was", () => {
  const k = mill(), a = new Bells(k.hung), c = new Bells(k.hung); a.strike(0, V(0.1, 9.8, 0), V(-0.35, 0, 0)); a.update(0.7); c.load(structuredClone(a.save())); for (let i = 0; i < 60; i++) { a.update(1 / 60); c.update(1 / 60); } expect(a.state[0]!.turn).not.toBe(0); expect(c.state[0]!.turn).toBeCloseTo(a.state[0]!.turn, 1);
});
test("Goat Path's mill turns when it's shot, and all of the herd's bells hang", async () => {
  const k = buildKit(await loadMap("goatpath")), n = k.hung.findIndex((h) => h.wheel), b = new Bells(k.hung); expect(k.hung.filter((h) => h.cry?.[0] === "can_clank").length).toBe(10);
  const at = V(...k.hung[n]!.pivot), hit = [...Array(24).keys()].map((i) => b.meet(at.clone().add(V(9, Math.cos(i / 3.8) * 3, Math.sin(i / 3.8) * 3)), V(-1, 0, 0), 12)).filter((m) => m?.i === n); expect(hit.length).toBeGreaterThan(8); b.strike(n, hit[0]!.point, V(-0.35, 0, 0)); b.update(0.3); expect(Math.abs(b.state[n]!.turn)).toBeGreaterThan(0.1);
});

/** Six paper lamps two metres apart. */
const line = (on: (p: [number, number, number]) => ReturnType<ReturnType<typeof row>>) => { const k = new Kit(); for (let i = 0; i < 6; i++) hung(k, [i * 2, 4, 0], () => k.box("cloth", i * 2, 3, 0, 0.4, 0.4, 0.4, { solid: false }), { light: true, weight: 0.1, most: 0.9, strung: on([i * 2, 4, 0]) }); return k; };
test("a knock goes along a slow string one lamp at a time, slowly enough to watch, and a row under a beam hands it on without dipping", () => {
  const pts = Array.from({ length: 7 }, (_, i) => [i * 2 - 1, 4, 0] as [number, number, number]), rope = cable(new Kit(), pts, (_, i) => !i || i === 6, () => {}, { fast: 6 }), stiff = row([0, 4, 0], [10, 4, 0], 6);
  for (const [on, dips] of [[rope, true], [stiff, false]] as const) {
    const k = line(on), b = new Bells(k.hung), when = k.hung.map(() => -1); let dip = 0; b.strike(0, V(0, 3.2, 0), V(0, 0, 0.1));
    for (let t = 0; t < 30 && b.moving; t += 1 / 60) { b.update(1 / 60); k.hung.forEach((h, i) => { if (when[i]! < 0 && lean(b, i) > 0.05) when[i] = t; dip = Math.max(dip, Math.abs(b.heave(h.strung!.wire, h.strung!.from))); }); }
    expect(b.moving).toBe(false); for (let i = 1; i < 6; i++) { expect(when[i]! - when[i - 1]!).toBeGreaterThan(0.1); expect(when[i]! - when[i - 1]!).toBeLessThan(0.7); } expect(dip > 0.02).toBe(dips);
  }
});
test("a clip that starts with a knock halfway along a string sees it go on to the end", () => {
  const k = line(row([0, 4, 0], [10, 4, 0], 6)), b = new Bells(k.hung), clip = new Bells(k.hung); b.strike(0, V(0, 3.2, 0), V(0, 0, 0.1)); for (let i = 0; i < 48; i++) b.update(1 / 60);
  expect(lean(b, 5)).toBe(0); clip.load(b.save()); let far = 0; for (let i = 0; i < 90; i++) { b.update(1 / 60); clip.update(1 / 60); far = Math.max(far, lean(clip, 5)); expect(lean(clip, 5)).toBeCloseTo(lean(b, 5), 1); } expect(far).toBeGreaterThan(0.1);
});
