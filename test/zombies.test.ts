import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Room, type Ground, type Guest } from "../server/room";
import type { Hit, Person } from "../src/game/actor";
import { noTags } from "../src/game/actor";
import type { Bot } from "../src/game/bots";
import { RIFLES } from "../src/game/config";
import { Rig } from "../src/game/rig";
import { BREEDS, DIRECTOR, Defenses, Downs, Horde, LEAVES, LULL, MEND, REVIVE, STACK, baseOf, lineup, sizeAt, chargeOf, powder, spotsOf, watchFrom, waveOf, type WaveBar, type HordeHooks, type ZombieKind } from "../src/game/zombies";
import { BREAK, TICKS, type Down } from "../src/net/protocol";
import { STAGE } from "../src/game/works";
import { standOf } from "../src/game/giants";
import { fresh } from "../src/net/rules";
import { loadMap } from "../src/world/build";
import { PERFECT, field, survive, type Field } from "../tools/zombies";

// an hour of a perfect shot is about two minutes of work, most of it that shot looking for somewhere to see the last giant from
setDefaultTimeout(300_000);

const base = baseOf("drawbridge")!, scout = RIFLES.find((r) => r.id === "scout")!, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), STEP = 1 / 40;
let f: Field, soldier: THREE.Object3D;
beforeAll(async () => { f = await field(); soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; });

const nobody = { setVisible() {}, startRagdoll() {}, root: { visible: false }, falling: false } as unknown as Rig;
/** Somebody standing there who can't be killed unless `hp` runs out. */
const stander = (at: THREE.Vector3, hp = Infinity) => {
  const p = { id: 1, name: "You", team: 0, human: true, alive: true, down: false, took: 0, hits: [] as Hit[], pos: at.clone(), vel: V(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(p.pos).setY(p.pos.y + 1.62), head: (o: THREE.Vector3) => o.copy(p.pos).setY(p.pos.y + 1.62), chest: (o: THREE.Vector3) => o.copy(p.pos).setY(p.pos.y + 1.2), trace: () => null, hurt: (h: Hit) => { p.took += h.damage; p.hits.push(h); if (p.took < hp) return false; p.alive = false; return true; } };
  return p as typeof p & Person;
};
const quiet: HordeHooks = { came() {}, heaped() {}, boom() {}, mauled() {}, fell() {}, armed() {}, wave() {}, lull() {}, ward() {}, step() {} };
const horde = (who: Person[], hooks: Partial<HordeHooks> = {}) => { const h = new Horde(base, f.world.apart(), f.nav, () => who, () => nobody, { ...quiet, ...hooks }, () => 0.5, false); h.phase = { at: "rest", left: Infinity }; return h; };
const play = (h: Horde, seconds: number, until = () => false) => { for (let t = 0; t < seconds; t += STEP) { h.update(STEP); if (until()) return t; } return Infinity; };
const outside = (h: Horde, i: number, metres = 6) => { const w = h.wards.list[i]!; return h.nav.footing(V(w.at.x, w.at.y, w.at.z - metres), 6); };
const hitOf = (from: Person, damage: number, zone: Hit["zone"] = "head"): Hit => ({ zone, point: V(0, 0, 0), dir: V(0, 0, 1), damage, from, weapon: "Scout", distance: 10, tags: noTags() });

describe("how hard it gets", () => {
  test("waves grow and quicken, then stop getting any harder", () => {
    const count = (n: number) => { const { behemoth, ...rest } = waveOf(n).pack; return Object.values(rest).reduce((a, b) => a + b, 0); };
    for (let n = 2; n <= DIRECTOR.plateau; n++) { expect(count(n)).toBeGreaterThanOrEqual(count(n - 1)); expect(waveOf(n).gap).toBeLessThanOrEqual(waveOf(n - 1).gap); }
    expect({ ...waveOf(500), n: 0 }).toEqual({ ...waveOf(DIRECTOR.plateau), n: 0 });
  });
  test("more of you bring more of them", () => { expect(waveOf(8, 4).pack.walker).toBeGreaterThan(waveOf(8, 1).pack.walker); expect(waveOf(8, 4).gap).toBeLessThan(waveOf(8, 1).gap); });
  test("the further the place has come the more of them it gets, and a place with nothing built past it never gets the biggest", () => { const small = (stage: number) => waveOf(99, 1, stage).pack.walker; expect(small(STAGE.palisade)).toBeLessThan(small(STAGE.castle)); expect(small(STAGE.castle)).toBeLessThan(small(STAGE.fortified)); expect(small(STAGE.fortified)).toBeLessThan(small(STAGE.stronghold)); });
  test("a perfect Scout alone is never even touched, an hour in", () => {
    for (const seed of [1, 2]) { const o = survive(f, scout, PERFECT, 3600, seed); expect(o).toMatchObject({ held: true, took: 0, fell: 0 }); expect(o.wave).toBeGreaterThan(DIRECTOR.quick); expect(o.wards).toBeGreaterThan(0.5); }
  });
  test("somebody who lands six in ten is got in the end", () => { for (const seed of [1, 2, 3]) expect(survive(f, scout, { soft: 0.6, react: 0.5, swing: 0.45 }, 7200, seed).held).toBe(false); });
});

describe("what they are", () => {
  test("a titan shrugs off a round to the body and falls to its weak spots", () => {
    const me = stander(V(0, 0, 20)), h = horde([me]), z = h.raise("titan")!; expect(z.strike(hitOf(me, 240, "torso"))).toBeLessThan(20); expect(z.strike(hitOf(me, 240))).toBe(240);
    const shots = Math.ceil(BREEDS.titan.hp / scout.damage.head); for (let i = 1; i < shots; i++) expect(z.hurt(hitOf(me, 240))).toBe(false); expect(z.hurt(hitOf(me, 240))).toBe(true);
  });
  test("a round through a weak spot counts there, and one through its belly doesn't", () => {
    const h = new Horde(base, f.world.apart(), f.nav, () => [], () => new Rig(soldier), quiet, () => 0.5), z = h.raise("titan", V(0, 0, 12))!, spots = spotsOf(z, BREEDS.titan);
    expect(spots.length).toBe(4); spots.forEach((s, i) => { const way = z.rig.fwd.clone().setY(0).normalize().multiplyScalar(BREEDS.titan.spots![i]!.part === "nape" ? -10 : 10); expect(z.trace(s.clone().add(way), s.clone().sub(way), 0)?.zone).toBe("head"); });
    const belly = z.rig.j.pelvis; expect(z.trace(belly.clone().add(V(0, 0, 10)), belly.clone().add(V(0, 0, -10)), 0)?.zone).toBe("limb");
  });
  test("a bomber's red charge counts as its head does from the front, and not through its back", () => {
    const h = new Horde(base, f.world.apart(), f.nav, () => [], () => new Rig(soldier), quiet, () => 0.5), z = h.raise("bomber", V(0, 0, 12))!, at = chargeOf(z, BREEDS.bomber, V(0, 0, 0)), way = z.rig.fwd.clone().setY(0).normalize().multiplyScalar(10);
    expect(z.trace(at.clone().add(way), at.clone().sub(way), 0)?.zone).toBe("head"); expect(z.trace(at.clone().sub(way), at.clone().add(way), 0)?.zone).not.toBe("head");
  });
  test("one far off is hit just where it's drawn, though it only moves its limbs now and then", () => {
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.06, 1500); cam.position.set(0, 1.6, 20); cam.updateMatrixWorld(); watchFrom(cam, 1440); const far = V(0, 1, -50), wide = sizeAt(far); expect(wide).toBeGreaterThan(0); expect(sizeAt(V(0, 1, 60))).toBe(0);
    cam.fov = 12; cam.updateProjectionMatrix(); watchFrom(cam, 1440); expect(sizeAt(far)).toBeGreaterThan(wide * 4); cam.fov = 60; cam.updateProjectionMatrix(); watchFrom(cam, 1440);
    const h = new Horde(base, f.world.apart(), f.nav, () => [stander(V(0, 0, 20))], () => new Rig(soldier), quiet, () => 0.5), z = h.raise("walker", h.nav.footing(V(0, 0, -50), 8))!, bone = V(0, 0, 0); h.phase = { at: "rest", left: Infinity };
    for (let i = 0; i < 90; i++) {
      h.update(1 / 60); const { head } = z.rig.j; expect(z.trace(head.clone().add(V(0, 0, 10)), head.clone().add(V(0, 0, -10)), 0)?.zone).toBe("head"); expect(Math.hypot(head.x - z.pos.x, head.z - z.pos.z)).toBeLessThan(0.6);
      z.rig.root.updateMatrixWorld(true); z.rig.root.getObjectByName("head")!.getWorldPosition(bone); expect(bone.distanceTo(head)).toBeLessThan(0.3);
    }
    h.close();
  });
  test("a bomber that's killed any other way just drops, and its head pays like one", () => {
    const me = stander(V(0, 0, 20)), booms: THREE.Vector3[] = [], paid: boolean[] = [], h = horde([me], { boom: (at) => booms.push(at), paid: (_z, _k, _by, soft) => paid.push(soft) }), at = h.nav.footing(V(0, 0, -30), 8), b = h.raise("bomber", at)!, w = h.raise("walker", at.clone().add(V(1, 0, 0)))!;
    b.hurt(hitOf(me, 240)); play(h, 1); expect(b.alive).toBe(false); expect(booms).toEqual([]); expect(w.alive).toBe(true); const c = h.raise("bomber", at)!; c.hurt({ ...hitOf(me, 240), zone: "head" }); const d = h.raise("bomber", at)!; d.hurt({ ...hitOf(me, 5), zone: "head", part: "charge" }); expect(d.alive).toBe(false); play(h, 1); expect(paid.slice(1, 3)).toEqual([true, false]);
  });
  test("what bombers carry gets weaker as the waves go by, up to a point", () => { const at = [1, 10, 20, 60].map(powder); expect(at[1]!.radius).toBeLessThan(at[0]!.radius); expect(at[2]!.radius).toBeLessThan(at[1]!.radius); expect(at[2]!.damage).toBeLessThan(at[0]!.damage); expect(at[3]).toEqual(at[2]!); expect(at[3]!.damage * (1 - 0.7 / at[3]!.radius)).toBeGreaterThan(BREEDS.walker.hp); });
  test("a turret goes for the glow on a giant that's facing it, and never for a bomber's charge", () => {
    const h = horde([]), t = h.raise("titan", h.nav.footing(V(0, 0, -40), 8))!, b = h.raise("bomber", h.nav.footing(V(3, 0, -40), 8))!, out = V(0, 0, 0), ahead = V(-Math.sin(t.yaw), 0, -Math.cos(t.yaw)).multiplyScalar(12); expect(h.mark(t.pos.clone().add(ahead).setY(4), t, out)).toBe(true); expect(h.mark(t.pos.clone().sub(ahead).setY(4), t, out)).toBe(false); expect(h.mark(b.pos.clone().add(V(0, 2, 8)), b, out)).toBe(false);
  });
  test("a bomber whose charge is shot takes the ones around it along", () => {
    const me = stander(V(0, 0, 20)), booms: THREE.Vector3[] = [], h = horde([me], { boom: (at) => booms.push(at) }), at = h.nav.footing(V(0, 0, -30), 8), b = h.raise("bomber", at)!, near = [1, -1].map((x) => h.raise("walker", at.clone().add(V(x, 0, 1)))!), far = h.raise("walker", h.nav.footing(V(20, 0, -50), 8))!;
    b.hurt({ ...hitOf(me, 240), part: "charge" }); play(h, 0.5); expect(booms.length).toBe(1); expect(near.map((z) => z.alive)).toEqual([false, false]); expect(far.alive).toBe(true); expect(me.took).toBe(0);
  });
  test("a stun grenade stops one for a while", () => {
    const me = stander(h0().nav.footing(V(0, 0, 20), 6)), h = horde([me]), z = h.raise("walker", h.nav.footing(V(0, 0, -30), 8))!; h.blind(z, 1); const at = z.pos.clone(); play(h, 0.9); expect(z.pos.distanceTo(at)).toBeLessThan(0.1); play(h, 1.5); expect(z.pos.distanceTo(at)).toBeGreaterThan(1);
  });
});
const h0 = () => horde([]);

describe("the defences", () => {
  test("how much of a wave is left counts the ones still in the ground, and goes to nothing as they die", () => {
    const h = horde([stander(f.nav.footing(V(0, 0, 20), 6))]); expect(h.bars).toEqual([]); h.wave = 5; h.phase = { at: "rest", left: 0 }; play(h, STEP); const { of } = h.bars[0]!; expect(of).toBe(lineup(waveOf(6, 1, h.place), () => 0.5).length); expect(h.bars[0]).toMatchObject({ n: 6, up: 0, dead: 0 });
    play(h, 3); const up = h.bots.filter((z) => z.alive); expect(up.length).toBeGreaterThan(0); expect(up.length).toBeLessThan(of); up[0]!.alive = false; expect(h.bars).toMatchObject([{ of, up: up.length, dead: 1 }]);
    for (let s = 0, last = 1; s < 200 && busy(h); s++) { for (const z of h.bots) z.alive = false; const { dead } = h.bars[0]!; expect(dead).toBeGreaterThanOrEqual(last); last = dead; play(h, 1); } expect(h.phase.at).toBe("rest"); play(h, LEAVES + 0.1); expect(h.bars).toEqual([]);
  });
  /** Whether a wave is on. */
  const busy = (h: Horde) => h.phase.at === "wave";
  /** Plays stacked waves to the end, killing `share` of whoever is up every second, and gives back each wave's bar as it was each step. */
  const watched = (from: number, calls: number, crew = 1, share = 1) => {
    const h = horde(Array.from({ length: crew }, () => stander(f.nav.footing(V(0, 0, 20), 6)))), seen = new Map<number, WaveBar[]>(); h.wave = from - 1; h.phase = { at: "rest", left: 0 }; play(h, STEP);
    for (let i = 0; i < calls; i++) { while (!h.callable) play(h, STEP); expect(h.call()).toBe(true); }
    for (let t = 0; t < 900 / STEP && (busy(h) || h.bars.length); t++) { play(h, STEP); if (t % 40 === 0) { const up = h.bots.filter((z) => z.alive); for (const z of up.slice(0, Math.ceil(up.length * share))) z.alive = false; } for (const b of h.bars) seen.set(b.n, [...(seen.get(b.n) ?? []), { ...b }]); }
    return { h, seen };
  };
  test("every wave's bar ends exactly full, whatever the crew and however crowded it gets, and its heads never move", () => {
    for (const [from, calls, crew] of [[1, 0, 1], [6, 2, 3], [28, STACK - 1, 1], [30, STACK - 1, 4]] as const) {
      const { h, seen } = watched(from, calls, crew, 0.5); expect(h.phase.at).toBe("rest"); expect([...seen.keys()].sort((a, b) => a - b)).toEqual(Array.from({ length: calls + 1 }, (_, i) => from + i));
      for (const [n, all] of seen) {
        const { of, heads } = all[0]!; expect(of).toBe(Object.values(waveOf(n, crew, h.place).pack).reduce((a, b) => a + b, 0)); expect(all.at(-1)).toMatchObject({ of, up: of, dead: of }); expect(heads[0]).toEqual([0, 0]);
        for (const [i, b] of all.entries()) { const was = all[i - 1] ?? b; if (b.of !== of || b.up < was.up || b.dead < was.dead || b.dead > b.up || b.heads.some((x) => !heads.some((y) => y[0] === x[0] && y[1] === x[1]))) throw new Error(`wave ${n} went wrong: ${JSON.stringify([was, b])}`); }
      }
    }
  });
  test("a finished bar goes and the ones stacked on it stay", () => {
    const h = horde([stander(f.nav.footing(V(0, 0, 20), 6))]); h.phase = { at: "rest", left: 0 }; play(h, 2.5); expect(h.call()).toBe(true); const [one, two] = h.bars; expect([one!.n, two!.n]).toEqual([1, 2]); expect(one!.up).toBe(one!.of); expect(two!.up).toBe(0);
    expect(h.cleared).toBe(0);
    for (const z of h.bots) z.alive = false; play(h, STEP); expect(h.cleared).toBe(1); expect(h.bars[0]).toMatchObject({ n: 1, dead: one!.of }); play(h, LEAVES + 0.1); expect(h.bars.map((b) => b.n)).toEqual([2]); expect(h.bars[0]!.of).toBe(two!.of);
  });
  test("a wave that times out stays unfinished until its surviving zombies die", () => {
    const h = horde([stander(V(0, 0, 20))]);
    h.phase = { at: "rest", left: 0 };
    play(h, 2.5);
    const first = h.bars[0]!;
    expect(first.up).toBe(first.of);
    const phase = h.phase as Horde["phase"];
    if (phase.at !== "wave") throw new Error("Expected an active wave");
    phase.age = waveOf(1, 1, h.place).cap + 1;
    const survivors = h.bots.filter((z) => z.alive);
    play(h, STEP);
    expect(h.wave).toBe(2);
    expect(h.cleared).toBe(0);
    for (const z of survivors) z.alive = false;
    play(h, STEP);
    expect(h.cleared).toBe(1);
  });
  test("a lull settles the final kill before saving", () => {
    const me = stander(V(0, 0, 20));
    let paid = 0, saved = 0;
    const h = horde([me], { paid: () => paid++, lull: () => { saved = paid; } });
    h.phase = { at: "rest", left: 0 };
    play(h, 2.5);
    const first = h.bars[0]!;
    expect(first.up).toBe(first.of);
    for (const z of h.bots) if (z.alive) z.alive = false;
    play(h, STEP);
    expect(saved).toBe(first.of);
  });
  test("a quiet checkpoint restores the giant's health and damaged limbs", () => {
    const h = horde([stander(V(0, 0, 20))]), z = h.raise("behemoth", V(12, 0, -60))!;
    z.hp -= 321;
    z.yaw = 0.75;
    standOf(z)!.knees[0] -= 200;
    standOf(z)!.wrists[1] = 0;
    const restored = horde([stander(V(0, 0, 20))]);
    restored.resume(14, 600, 450, JSON.parse(JSON.stringify(h.keptGiants)));
    expect(restored.keptGiants).toEqual(h.keptGiants);
    expect(restored.keptGiants).toMatchObject([{ kind: "behemoth", wrists: [700, 0] }]);
    expect(restored.cleared).toBe(14);
  });
  test("a giant has a head of its own, and one there was no room for has it taken off", () => {
    const h = horde([stander(f.nav.footing(V(0, 0, 20), 6))]); for (let i = 0; i < DIRECTOR.giants; i++) h.raise("titan"); h.wave = 28; h.phase = { at: "rest", left: 0 }; play(h, STEP); const bar = h.bars[0]!, big = (b = h.bars[0]!) => b.heads.filter((x) => x[1]); expect(big(bar).slice(0, DIRECTOR.giants)).toEqual(Array.from({ length: DIRECTOR.giants }, (_, i) => [i, 1])); expect(big(bar).length).toBeGreaterThan(DIRECTOR.giants);
    for (let s = 0; s < 400 && h.bars[0]!.up < bar.of; s++) { for (const z of h.bots) if (z.alive && h.kindOf(z) !== "titan") z.alive = false; play(h, 1); } expect(h.bars[0]!.up).toBe(bar.of); for (const z of h.bots) if (h.kindOf(z) !== "titan") z.alive = false; expect(big().length).toBe(DIRECTOR.giants); expect(h.bars[0]!.dead).toBe(bar.of - DIRECTOR.giants);
  });
  test("a giant that outlasts its wave leaves a full bar behind and goes on the next one's", () => {
    const h = horde([stander(f.nav.footing(V(0, 0, 20), 6))]); h.wave = 7; h.phase = { at: "rest", left: 0 }; play(h, STEP); for (let s = 0; s < 400 && busy(h); s++) { for (const z of h.bots) if (z.alive && h.kindOf(z) !== "titan") z.alive = false; play(h, 1); }
    const [old] = h.bars; expect(old).toMatchObject({ n: 8, dead: old!.of }); expect(h.bots.filter((z) => z.alive).length).toBe(1); play(h, LEAVES + 0.1); expect(h.bars).toEqual([]);
    play(h, LULL); const [bar] = h.bars; expect(bar!.n).toBe(9); expect(bar!.heads[0]).toEqual([0, 1]); expect(bar!.of).toBe(1 + Object.values(waveOf(9, 1, h.place).pack).reduce((a, b) => a + b, 0));
  });
  test("a bomber goes off at the one in its way, not at you", () => {
    const me = stander(f.nav.footing(V(0, 0, 20), 6)), h = horde([me]), gate = h.wards.list[0]!, b = h.raise("bomber", outside(h, 0))!;
    expect(play(h, 20, () => !b.alive)).toBeLessThan(20); play(h, 0.5); expect(gate.hp).toBeLessThan(gate.plan.hp * 0.8); expect(gate.hp).toBeGreaterThan(0); expect(me.took).toBe(0);
  });
  test("enough of them open a gap, and walkers come through it to you", () => {
    const me = stander(f.nav.footing(V(0, 0, 14), 6)), fell: number[] = [], h = horde([me], { ward: (i, w, was) => { if (was > 0 && w.hp <= 0) fell.push(i); } });
    for (let n = 0; n < 6 && !fell.length; n++) { const b = h.raise("bomber", outside(h, 0))!; play(h, 20, () => !b.alive); play(h, 0.5); }
    expect(fell).toEqual([0]); const z = h.raise("walker", outside(h, 0))!; play(h, 30, () => me.took > 0); expect(me.took).toBe(BREEDS.walker.swipe!.damage); expect(z.pos.z).toBeGreaterThan(h.wards.list[0]!.at.z);
  });
  test("a standing one keeps a walker out until it's beaten down", () => {
    const me = stander(f.nav.footing(V(0, 0, 14), 6)), h = horde([me]), z = h.raise("walker", outside(h, 0))!; play(h, 15); expect(z.pos.z).toBeLessThan(h.wards.list[0]!.at.z); expect(me.took).toBe(0); expect(h.wards.list[0]!.hp).toBeLessThan(1000);
  });
  test("the last one of a wave doesn't scratch at a door for ever", () => {
    const h = horde([stander(f.nav.footing(V(...base.keep), 6))]), i = base.wards.findIndex((w) => w.id === "watergate"), z = h.raise("walker", f.nav.footing(V(-37, -3, 33.2), 6))!; h.wave = 20; h.phase = { at: "wave", queue: [], next: 0, age: 0 };
    play(h, 60); expect(h.wards.standing(i)).toBe(true); h.phase.age = 111; expect(play(h, 35, () => !h.wards.standing(i))).toBeLessThan(35); expect(z.alive).toBe(true); h.close();
  });
  test("three at a spot where only one fits don't hold each other there", () => {
    const h = horde([stander(f.nav.footing(V(...base.keep), 6))]), some = [[10, -47.8], [10.7, -48.2], [10, -48.7]].map(([x, z]) => h.raise("walker", f.nav.footing(V(x!, 0.7, z!), 3))!), from = some.map((z) => z.pos.clone()); play(h, 25); some.forEach((z, k) => expect(z.pos.distanceTo(from[k]!)).toBeGreaterThan(8)); h.close();
  });
  test("one that's down is no longer in the way of a round, and is again once it's up", () => {
    const world = f.world.apart(), d = new Defenses(base.wards, world), w = d.list[0]!, a = w.at.clone().add(V(0, 1.5, -3)), b = w.at.clone().add(V(0, 1.5, 3)); expect(world.clear(a, b)).toBe(false); expect(d.hurt(0, 5000)).toBe(true); expect(world.clear(a, b)).toBe(true); d.mend(); expect(world.clear(a, b)).toBe(false); d.clear(); expect(world.clear(a, b)).toBe(true);
  });
  test("a wave isn't over while the last of it is still coming up", () => {
    const lulls: number[] = [], h = horde([stander(f.nav.footing(V(0, 0, 20), 6))], { lull: (s) => lulls.push(s) }), up = () => h.bots.filter((z) => z.alive).length; h.phase = { at: "rest", left: 0 };
    play(h, 5); expect(h.wave).toBe(1); expect(up()).toBeGreaterThan(0); expect(lulls).toEqual([]); h.close();
  });
  test("the lull after a wave gives each a share back, and no more than it had", () => {
    const me = stander(f.nav.footing(V(0, 0, 20), 6)), lulls: number[] = [], h = horde([me], { lull: (s) => lulls.push(s) }); h.phase = { at: "rest", left: 0 }; h.update(STEP); h.wards.hurt(0, 5000); h.wards.hurt(1, 100);
    for (let t = 0; t < 60 && !lulls.length; t += STEP) { h.update(STEP); for (const z of h.bots) if (z.alive) z.hurt(hitOf(me, 1e4)); }
    expect(lulls.length).toBe(1); expect(h.wards.list[0]!.hp).toBeCloseTo(h.wards.list[0]!.plan.hp * MEND); expect(h.wards.list[1]!.hp).toBe(h.wards.list[1]!.plan.hp);
  });
});

describe("going down and getting up", () => {
  const two = () => { const d = new Downs(), a = { id: 1, pos: V(0, 0, 0), up: true }, b = { id: 2, pos: V(1, 0, 0), up: false }, go = (s: number) => { const out = { up: [] as number[], gone: [] as number[] }; for (let t = 0; t < s - 1e-6; t += 0.1) { const o = d.step(0.1, [a, b]); out.up.push(...o.up); out.gone.push(...o.gone); } return out; }; d.fall(2); return { d, a, b, go }; };
  test("a hand held there long enough gets them up", () => { const { d, go } = two(); d.hold(1, true); expect(go(REVIVE.lift - 0.3).up).toEqual([]); expect(go(0.6).up).toEqual([2]); expect(d.list.size).toBe(0); });
  test("a hand that comes off, by letting go, walking away or a hit, starts from nothing", () => {
    for (const off of [(t: ReturnType<typeof two>) => t.d.hold(1, false), (t: ReturnType<typeof two>) => { t.a.pos.x = -9; }, (t: ReturnType<typeof two>) => t.d.jolt(1)]) { const t = two(); t.d.hold(1, true); t.go(REVIVE.lift * 0.8); off(t); t.go(0.1); expect(t.d.list.get(2)!.lift).toBe(0); t.a.pos.x = 0; t.d.hold(1, true); expect(t.go(REVIVE.lift * 0.8).up).toEqual([]); expect(t.go(REVIVE.lift * 0.4).up).toEqual([2]); }
  });
  test("with nobody there they bleed out, and stay out", () => { const { d, go } = two(); expect(go(REVIVE.bleed - 0.5).gone).toEqual([]); expect(go(1).gone).toEqual([2]); d.fall(2); expect(d.list.size).toBe(0); });
  test("the clock on them stops while a hand is on", () => { const { d, go } = two(); go(10); const left = d.list.get(2)!.left; d.hold(1, true); go(2); expect(d.list.get(2)!.left).toBe(left); });
});

describe("a room of zombies", () => {
  let ground: Ground, castle: Ground; beforeAll(async () => { const camp = await field("drawbridge-camp"); ground = { def: await loadMap("drawbridge-camp"), collision: camp.world, nav: camp.nav, soldier }; castle = { def: await loadMap("drawbridge"), collision: f.world, nav: f.nav, soldier }; });
  const open = (n: number) => {
    const room = new Room("t", ground, "normal", "live", async (map) => (map === ground.def.id ? ground : castle)), people = Array.from({ length: n }, (_, i) => { const got: Down[] = [], g = room.join(`p${i}`, (m) => got.push(m)); return { g, got, of: <T extends Down["t"]>(t: T) => got.filter((m): m is Extract<Down, { t: T }> => m.t === t) }; });
    room.hear(people[0]!.g, { t: "rules", p: { game: "zombies", map: "drawbridge" } }); room.hear(people[0]!.g, { t: "start" }); return { room, people };
  };
  const at = (room: Room, g: Guest, x = 0) => room.hear(g, { t: "spawn", p: [x, 0, 21] });
  const wait = (room: Room, s: number) => { for (let i = 0; i < s * TICKS; i++) { for (const g of room.people) g.heard = room.now; room.tick(1 / TICKS); } };
  const floor = (room: Room, g: Guest) => room.hear(g, { t: "ouch", from: g.id, damage: 100, gun: "Frag", head: false, dead: true });
  /** Holds the next wave off, so nobody but the test hurts anybody. */
  const calm = (room: Room) => { room.horde!.phase = { at: "rest", left: 1e6 }; };

  test("everybody is on one side against the horde", () => { const { room, people } = open(3); expect(people.map((p) => p.g.team)).toEqual([0, 0, 0]); expect(room.horde).not.toBeNull(); expect(room.squad.bots.length).toBe(0); expect(room.join("late", () => {}).team).toBe(0); });
  test("the first wave waits for somebody to come in", () => { const { room, people } = open(1); wait(room, DIRECTOR.first + 5); expect(room.horde!.wave).toBe(0); at(room, people[0]!.g); wait(room, DIRECTOR.first + 1); expect(room.horde!.wave).toBe(1); expect(people[0]!.of("wave").length).toBe(1); });
  test("you go down rather than die, and a friend gets you up with some of your health", () => {
    const { room, people: [a, b] } = open(2); at(room, a!.g); at(room, b!.g, 1); calm(room); floor(room, b!.g); wait(room, 0.1);
    expect(b!.g).toMatchObject({ alive: true, down: true, hp: 0 }); expect(a!.of("down")[0]).toMatchObject({ id: b!.g.id }); expect(a!.of("over").length).toBe(0); expect(a!.of("snap").at(-1)!.z!.down.map((d) => d[0])).toEqual([b!.g.id]);
    room.hear(b!.g, { t: "spawn", p: [0, 0, 21] }); expect(b!.g.down).toBe(true);
    room.hear(a!.g, { t: "lift", on: true }); wait(room, REVIVE.lift + 0.2); expect(b!.g).toMatchObject({ alive: true, down: false, hp: REVIVE.hp }); expect(b!.of("up").length).toBe(1);
  });
  test("firing takes your hand off them", () => { const { room, people: [a, b] } = open(2); at(room, a!.g); at(room, b!.g, 1); calm(room); floor(room, b!.g); room.hear(a!.g, { t: "lift", on: true }); wait(room, REVIVE.lift - 0.5); room.hear(a!.g, { t: "shot", o: [0, 1, 21], d: [0, 0, -1], speed: 1500, w: "scout", left: 9, drop: 0, quiet: false }); wait(room, 1); expect(b!.g.down).toBe(true); });
  test("somebody who bleeds out is out for the rest of the run, and it goes on without them", () => { const { room, people: [a, b] } = open(2); at(room, a!.g); at(room, b!.g, 1); calm(room); floor(room, b!.g); wait(room, REVIVE.bleed + 0.5); expect(b!.g).toMatchObject({ alive: false, out: true }); at(room, b!.g); expect(b!.g.alive).toBe(false); expect(a!.of("over").length).toBe(0); });
  /** Drops somebody from the room and brings them back in the same browser. */
  const again = (room: Room, g: Guest, me = "browser") => { g.me = [me]; room.leave(g); const got: Down[] = []; return { g: room.join(g.name, (m) => got.push(m), undefined, 0, null, [me]), got }; };
  test("somebody who has bled out can't leave and come back into the same run, but can play the next", () => {
    const { room, people: [a, b] } = open(2); at(room, a!.g); at(room, b!.g, 1); calm(room); floor(room, b!.g); wait(room, REVIVE.bleed + 0.5);
    const back = again(room, b!.g); at(room, back.g); expect(back.g).toMatchObject({ alive: false, out: true }); expect(back.got[0]).toMatchObject({ t: "welcome", as: { out: true } }); wait(room, 0.2); expect(a!.of("snap").at(-1)!.z!.gone).toContain(back.g.id);
    floor(room, a!.g); wait(room, 0.2); expect(a!.of("over").length).toBe(1); wait(room, BREAK + 0.5); room.hear(a!.g, { t: "start" }); at(room, back.g); expect(back.g).toMatchObject({ alive: true, out: false, hp: 100 });
  });
  test("leaving while you're down is no way back onto your feet", () => { const { room, people: [a, b] } = open(2); at(room, a!.g); at(room, b!.g, 1); calm(room); floor(room, b!.g); wait(room, 1); const back = again(room, b!.g); at(room, back.g); expect(back.g).toMatchObject({ alive: false, out: true }); });
  test("somebody on their feet who loses the connection comes back in, no better off than they were", () => {
    const { room, people: [a, b] } = open(2); at(room, a!.g); at(room, b!.g, 1); calm(room); room.hear(b!.g, { t: "ouch", from: b!.g.id, damage: 70, gun: "Frag", head: false, dead: false }); const back = again(room, b!.g); at(room, back.g); expect(back.g).toMatchObject({ alive: true, out: false, hp: 30 });
  });
  test("a friend who turns up late still gets in", () => { const { room, people: [a, b] } = open(2); at(room, a!.g); at(room, b!.g, 1); calm(room); floor(room, b!.g); wait(room, REVIVE.bleed + 0.5); room.leave(b!.g); const c = room.join("late", () => {}, undefined, 0, null, ["another"]); at(room, c); expect(c.alive).toBe(true); });
  test("the run ends when nobody is standing, and everybody goes back to the lobby", () => {
    const { room, people: [a, b] } = open(2); at(room, a!.g); at(room, b!.g, 1); calm(room); wait(room, 2); floor(room, a!.g); wait(room, 0.2); expect(a!.of("over").length).toBe(0); floor(room, b!.g); wait(room, 0.2);
    expect(a!.of("over").length).toBe(1); expect(a!.of("over")[0]!.run!.clock).toBeGreaterThan(1.9); wait(room, BREAK + 0.5); expect(room.lobby).toBe(true); expect(room.horde).toBeNull();
    room.hear(a!.g, { t: "start" }); at(room, a!.g); expect(a!.g).toMatchObject({ alive: true, down: false, out: false, hp: 100 });
  });
  test("alone in a room, going down is the end", () => { const { room, people: [a] } = open(1); at(room, a!.g); calm(room); wait(room, 1); floor(room, a!.g); wait(room, 0.1); expect(a!.of("over").length).toBe(1); });
  test("pausing holds them off when you're alone, and is no way to get well", () => {
    const { room, people: [a] } = open(1); at(room, a!.g); calm(room); wait(room, 1); room.hear(a!.g, { t: "ouch", from: a!.g.id, damage: 60, gun: "Frag", head: false, dead: false }); expect(a!.g.hp).toBe(40);
    room.hear(a!.g, { t: "away" }); const { clock } = room.horde!; wait(room, 5); expect(room.horde!.clock).toBe(clock); expect(a!.of("over").length).toBe(0); at(room, a!.g); expect(a!.g).toMatchObject({ alive: true, hp: 40 });
  });
  test("everybody in the room is told how each stacked wave is going", () => {
    const { room, people: [a, b] } = open(2), h = room.horde!; at(room, a!.g); at(room, b!.g, 2); h.phase = { at: "rest", left: 0 }; wait(room, 2.5); expect(h.call()).toBe(true); wait(room, 0.2);
    for (const p of [a!, b!]) { const { bars } = p.of("snap").at(-1)!.z!; expect(bars.map((w) => w.n)).toEqual([1, 2]); expect(bars.map((w) => w.of)).toEqual([1, 2].map((n) => lineup(waveOf(n, 2, h.place), () => 0.5).length)); expect(bars[0]).toMatchObject({ dead: 0, up: bars[0]!.of }); }
  });
  test("the horde itself brings people down", () => { const { room, people: [a] } = open(1); at(room, a!.g); const z: Bot = room.horde!.raise("walker" as ZombieKind, V(1, 0, 21))!; expect(z.alive).toBe(true); wait(room, 5); expect(a!.of("hurt").length).toBeGreaterThan(1); expect(a!.of("over").length).toBe(1); });
  test("a match in the same room goes back to two sides", () => { const { room, people: [a, b] } = open(2); expect(fresh("souk").game).toBe("match"); at(room, a!.g); at(room, b!.g, 1); calm(room); wait(room, 0.5); floor(room, a!.g); floor(room, b!.g); wait(room, BREAK + 1); room.hear(a!.g, { t: "rules", p: { game: "match" } }); expect([a!.g.team, b!.g.team]).toEqual([0, 1]); });
});
