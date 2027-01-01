import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { Room, type Ground, type Guest } from "../server/room";
import { newContact } from "../src/engine/collision";
import { noTags } from "../src/game/actor";
import { settledAt } from "../src/game/settle";
import type { Hit, Person } from "../src/game/actor";
import { MOUNTED, RIFLES } from "../src/game/config";
import type { Rig } from "../src/game/rig";
import { ARMORY_AFTER, GRADES, GUN_PRICE, BENCH, BENCH_REST, FALL, GRENADE_TURRET, MOUNT, NEEDS, POT, SENTRY, STAGE, STRIKE, STRIKE_REACH, WORKS, Works, newOn, payFor, isWall, pivotOf, shellsOf, type WorkEvent } from "../src/game/works";
import { HOME, RUINS, siteOf, sitesOf } from "../src/game/bases";
import { BREATH, BREEDS, Defenses, Horde, STACK, baseOf, waveOf, type HordeHooks, type KeptGiant } from "../src/game/zombies";
import { MINE } from "../src/game/runs";
import { TICKS, readUp, type Down, type Up } from "../src/net/protocol";
import { loadMap } from "../src/world/build";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { PERFECT, field, fields, survive, type Field } from "../tools/zombies";

setDefaultTimeout(120_000);
const base = baseOf("drawbridge")!, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), STEP = 1 / 40;
let f: Field, soldier: THREE.Object3D;
beforeAll(async () => { f = await field(); soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; });
const nobody = { setVisible() {}, startRagdoll() {}, root: { visible: false }, falling: false } as unknown as Rig;
const someone = (id: number, pos: THREE.Vector3) => ({ id, name: `p${id}`, team: 0, human: true, alive: true, down: false, pos, vel: V(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(pos).setY(pos.y + 1.62), head: (o: THREE.Vector3) => o.copy(pos).setY(pos.y + 1.62), chest: (o: THREE.Vector3) => o.copy(pos).setY(pos.y + 1.2), trace: () => null, hurt: () => false }) as unknown as Person;

/** How many times the flag has to go up to make a place of that sort. */
const timesTo = (stage: number) => WORKS.flag.tiers.findIndex((t) => t.stage! >= stage) + 1;
/** How many there are to kill in every wave that's on. */
const due = (h: Horde) => h.bars.reduce((n, b) => n + b.of, 0);
/** A bare base with nothing coming, and somebody standing in it. */
const open = (money = POT) => {
  const me = someone(1, V(0, 0, 24)), told: WorkEvent[] = [], hooks: HordeHooks = { came() {}, heaped() {}, boom() {}, mauled() {}, fell() {}, armed() {}, wave() {}, lull() {}, ward() {}, step() {}, paid: (z, kind, by, soft, called) => w.earn(kind, BREEDS[kind].hp, by, soft, by.team === 1, called) };
  const h = new Horde(base, f.world.apart(), f.nav, () => [me], () => nobody, hooks, () => 0.5, false), w: Works = new Works(base, h.wards, h, (e) => told.push(e)); h.phase = { at: "rest", left: Infinity }; w.money = money;
  const plot = (id: string) => h.wards.list.findIndex((q) => q.plan.id === id), up = (id: string, level = 1): number => { const i = plot(id); if (id !== "flag" && level > 1) up("flag", Math.max(w.raised, timesTo(NEEDS[level - 1]!))); const had = w.money, { wave } = h; w.money = 1e6; if (id === "flag") h.wave = 99; while (w.levels[i]! < level) expect(w.build(i, w.levels[i]!, w.job(i)!.what, 1)).toBe(true); w.money = had; h.wave = wave; return i; };
  const play = (s: number) => { for (let t = 0; t < s; t += STEP) { h.update(STEP); w.step(STEP, [{ id: 1, pos: me.pos, up: true, actor: me }], () => 0.5); } };
  const hit = (z: ReturnType<Horde["raise"]>, zone: Hit["zone"], damage = 1e5) => z!.hurt({ zone, point: V(0, 0, 0), dir: V(0, 0, 1), damage, from: me, weapon: "Scout", distance: 10, tags: noTags() });
  return { me, h, w, told, plot, up, play, hit };
};

describe("turrets up on a wall", () => {
  test("see a titan at the foot of it, and hang clear of the stone", async () => {
    for (const map of [...sitesOf(HOME), siteOf("drawbridge", ["tower"])]) {
      const { base: b, world } = await field(map), w = new Works(b, new Defenses(b.wards)), p = V(0, 0, 0);
      for (const q of w.plots.filter((x) => x.over)) {
        pivotOf(q, p); const at = `${map} ${q.name}`, post = V(q.at.x, p.y + 0.62, q.at.z); expect([at, world.clear(V(q.at.x, q.at.y + 0.5, q.at.z), post, -1, 0), world.clear(post, p, -1, 0)]).toEqual([at, true, true]);
        let seen = 0, all = 0; for (const dx of [-3, 0, 3]) for (let d = 1.5; d < 12; d += 1.5) { const to = V(q.at.x + dx, q.at.y > 9 && q.at.z < -5 ? 5.4 : 4.25, p.z - d); if (!world.clear(V(to.x, 60, to.z), to, -1, 0)) continue; all++; if (world.clear(p, to, -1, 0)) seen++; } expect([at, seen / all > 0.9]).toEqual([at, true]);
      }
    }
  });
});

describe("money", () => {
  test("everywhere starts with nothing on it but its flag, and enough for one barricade", () => { const { h, w } = open(); expect(h.wards.list.every((q) => q.plan.id === "flag" || (q.hp === 0 && q.full === 0))).toBe(true); expect(w.stage).toBe(STAGE.castle); expect(w.money).toBeGreaterThanOrEqual(WORKS.barricade.tiers[0]!.price); expect(w.money).toBeLessThan(WORKS.sentry.tiers[0]!.price); });
  test("bombers, titans and weak spots pay more", () => { const pay = (k: "walker" | "bomber" | "titan", soft = false) => payFor(k, BREEDS[k].hp, soft, false); expect(pay("bomber")).toBeGreaterThan(pay("walker")); expect(pay("titan")).toBeGreaterThan(pay("bomber")); expect(pay("walker", true)).toBeGreaterThan(pay("walker")); });
  test("a kill pays once, by where it was hit", () => { const { h, w, hit, play } = open(0), at = V(0, 0, -30); hit(h.raise("walker", at), "torso"); play(0.1); expect(w.money).toBe(payFor("walker", 100, false, false)); w.money = 0; hit(h.raise("walker", at), "head"); play(0.1); expect(w.money).toBe(payFor("walker", 100, true, false)); });
  test("whatever a shot bomber takes with it pays too, and one that gets through pays nothing", () => {
    const a = open(0), at = a.h.nav.footing(V(0, 0, -30), 8), z = a.h.raise("bomber", at)!; a.h.raise("walker", at.clone().add(V(1, 0, 0))); z.hurt({ zone: "torso", part: "charge", point: V(0, 0, 0), dir: V(0, 0, 1), damage: 5, from: a.me, weapon: "Scout", distance: 10, tags: noTags() }); a.play(STEP); const own = a.w.money; a.play(1); expect(a.w.money).toBeGreaterThan(own);
    const b = open(0), g = b.up("gate"); b.h.raise("bomber", b.h.nav.footing(b.h.wards.list[g]!.at.clone().add(V(0, 0, -7)), 6)); b.play(8); expect(b.h.killed).toBe(1); expect(b.w.money).toBe(0);
  });
});

describe("building", () => {
  test("each step costs its price, holds more, and is refused when you can't pay", () => {
    const { h, w, plot } = open(0), i = plot("gate"); expect(w.build(i, 0, "build", 1)).toBe(false); w.money = 60; expect(w.build(i, 0, "build", 1)).toBe(true); expect(w.money).toBe(0); expect(h.wards.standing(i)).toBe(true); const first = h.wards.list[i]!.hp;
    w.money = 1000; expect(w.build(i, 1, "upgrade", 1)).toBe(true); expect(h.wards.list[i]!.hp).toBeGreaterThan(first);
  });
  test("the best of anything waits for the flag, and the flag for its price and for the waves before it", () => {
    const { h, w, up, plot } = open(1e5), i = up("gate", 2), flag = plot("flag"); expect(w.job(i)!.needs).toBe(STAGE.fortified); expect(w.build(i, 2, "upgrade", 1)).toBe(false); up("flag", timesTo(STAGE.fortified)); expect(w.build(i, 2, "upgrade", 1)).toBe(true);
    w.money = WORKS.flag.tiers.at(-1)!.price; expect(w.build(flag, WORKS.flag.tiers.length - 1, "upgrade", 1)).toBe(false); h.wave = WORKS.flag.tiers.at(-1)!.after!; expect(w.build(flag, WORKS.flag.tiers.length - 1, "upgrade", 1)).toBe(true); expect(w.money).toBe(0); expect(w.job(flag)).toBeNull();
  });
  test("a stronghold's works stand up to more, and nothing hurts the flag", () => { const { h, up } = open(), i = up("gate"), lost = () => { const had = h.wards.list[i]!.hp; h.wards.hurt(i, 100); return had - h.wards.list[i]!.hp; }, weak = lost(); const flag = up("flag", timesTo(STAGE.stronghold)); expect(lost()).toBeCloseTo(weak / 2, 5); h.wards.hurt(flag, 1e6); expect(h.wards.standing(flag)).toBe(true); });
  test("two people asking at once pay once", () => { const { w, plot } = open(1000), i = plot("gate"); expect(w.build(i, 0, "build", 1)).toBe(true); expect(w.build(i, 0, "build", 2)).toBe(false); expect(w.money).toBe(1000 - WORKS.barricade.tiers[0]!.price); });
  test("a broken one is mended before it's made any better, for less than it cost", () => { const { h, w, up } = open(1000), i = up("sentry-yard"); h.wards.hurt(i, 1e5); const j = w.job(i)!; expect(j.what).toBe("repair"); expect(j.price).toBeLessThan(WORKS.sentry.tiers[0]!.price); expect(w.build(i, 1, "repair", 1)).toBe(true); expect(h.wards.standing(i)).toBe(true); expect(w.levels[i]).toBe(1); });
  test("a barricade is solid once it's up and never before, and machines are in nobody's way", () => { const { h, up, plot } = open(), walled = () => h.wards.toll(0, 1.2); expect(walled()).toBe(1); up("gate"); expect(walled()).toBeGreaterThan(1); const n = f.world.blocks.length; up("radio"); expect(f.world.blocks.length).toBe(n); expect(h.wards.list[plot("radio")]!.slight).toBe(true); });
  test("the horn brings the next wave at once, on top of the one that's on, and what it brings pays more", () => {
    const { h, w, up, play } = open(), i = up("horn"), pot = () => w.money; h.phase = { at: "rest", left: 40 }; expect(w.blow(i, 1)).toBe(true); expect(h.phase.at).toBe("wave" as never); expect(h.wave).toBe(1); const first = due(h); expect(first).toBeGreaterThan(0);
    expect(w.blow(i, 1)).toBe(false); play(BREATH + 0.1); expect(w.blow(i, 1)).toBe(true); expect(h.wave).toBe(2); expect(due(h)).toBeGreaterThan(first); play(3);
    const z = h.bots.find((b) => b.alive && h.kindOf(b) === "walker")!; expect(h.summoned(z)).toBe(true); const had = pot(); z.hurt({ zone: "torso", point: z.pos.clone(), dir: V(0, 0, -1), damage: 1e5, from: someone(1, V(0, 0, 24)) as never, weapon: "Scout", distance: 5, tags: noTags() }); play(0.1); expect(pot() - had).toBe(payFor("walker", BREEDS.walker.hp, false, false, true)); expect(payFor("walker", 100, false, false, true)).toBeGreaterThan(payFor("walker", 100, false, false));
    for (let n = 0; n < STACK + 3; n++) { play(BREATH + 0.1); w.blow(i, 1); } expect(h.waves).toBe(STACK); expect(w.blow(i, 1)).toBe(false); expect(h.wave).toBe(STACK);
  });
  test("a wave that comes by itself pays the usual, and one called on top of it doesn't change that", () => {
    const { h, w, up, play } = open(), i = up("horn"); h.phase = { at: "rest", left: 0.01 }; play(0.1); const first = due(h); w.blow(i, 1); expect(due(h)).toBeGreaterThan(first); for (let t = 0; t < 60 && h.bots.filter((b) => b.alive).length <= first; t++) play(1); const list = h.bots.filter((b) => b.alive); expect(list.filter((z) => !h.summoned(z)).length).toBe(first); expect(list.some((z) => h.summoned(z))).toBe(true);
  });
  test("the horn is quiet while the place is about to grow", () => { const { h, w, up } = open(); const i = up("horn"); h.phase = { at: "rest", left: 40 }; Object.defineProperty(w, "due", { get: () => "drawbridge" }); expect(w.blow(i, 1)).toBe(false); expect(h.phase.at).toBe("rest"); });
  test("the lull doesn't put up what nobody has paid for", () => { const { h } = open(); h.wards.mend(1); expect(h.wards.list.every((q) => q.plan.id === "flag" || q.hp === 0)).toBe(true); });
  test("every spot has floor under it, and can be reached from there", () => { const { w } = open(); w.plots.forEach((p, i) => { if (i < base.wards.length) return; const d = f.world.cast(p.at.clone().setY(p.at.y + 1), V(0, -1, 0), 3); expect(d && Math.abs(d.point.y - p.at.y), p.name).toBeLessThan(0.15); expect(w.near(p.at), p.name).toBe(i); }); });
});

describe("machines", () => {
  test("a turret brings down what it can see and pays half for it", () => { const { h, w, up, play } = open(0); up("sentry-yard"); h.raise("walker", h.nav.footing(V(3, 0, 27), 4)); play(6); expect(h.killed).toBe(1); expect(w.money).toBe(payFor("walker", 100, false, true)); });
  test("a castle with everything on it falls if nobody lifts a finger", () => {
    const { me, h, w, up } = open(0); let hp = 100, t = 0; me.pos.copy(h.nav.footing(V(...base.perch), 3)); me.hurt = (x: Hit) => { hp -= x.damage; return hp <= 0 ? !(me.alive = false) : false; }; base.wards.forEach((q) => up(q.id, 3)); base.fixtures.forEach((q) => { if (q.kind === "sentry" || q.kind === "gun") up(q.id, 3); else if (q.kind === "bucket" || q.kind === "grenade") up(q.id); });
    h.phase = { at: "rest", left: 1 }; for (; t < 1800 && me.alive; t += STEP) { h.update(STEP); w.step(STEP, [], () => 0.5); } expect(me.alive).toBe(false); expect(h.wave).toBeGreaterThan(3);
  });
  test("a bomber wears down whatever it goes off beside", () => { const { h, up, play } = open(), i = up("bench-yard"), full = h.wards.list[i]!.hp; h.raise("bomber", h.nav.footing(V(-4, 0, 20), 4)); play(10); expect(h.wards.list[i]!.hp).toBeLessThan(full); });
  test("a wreck does nothing", () => { const { h, w, up, play } = open(), s = up("sentry-yard"), r = up("radio"), g = up("gun-gate"), b = up("bench-yard"); for (const i of [s, r, g, b]) h.wards.hurt(i, 1e5); expect(w.sit(g, 1)).toBe(false); expect(w.bench(b, 1)).toBe(false); expect(w.radio).toBe(0); expect(w.call(V(0, 0, -30), someone(1, V(0, 0, 0)))).toBe(false); h.raise("walker", h.nav.footing(V(3, 0, 27), 4)); play(3); expect(h.killed).toBe(0); });
  test("a gun has one seat, and going down or walking off gives it up", () => {
    const { w, up } = open(), g = up("gun-gate"), at = w.plots[g]!.at, who = (id: number, up: boolean, pos = at) => ({ id, up, pos, actor: someone(id, pos) }); expect(w.sit(g, 1)).toBe(true); expect(w.sit(g, 2)).toBe(false);
    w.step(STEP, [who(1, true), who(2, true)]); expect(w.seatOf(1)).toBe(g); w.step(STEP, [who(1, false), who(2, true)]); expect(w.seatOf(1)).toBe(-1); expect(w.sit(g, 2)).toBe(true); w.step(STEP, [who(1, true)]); expect(w.seats.size).toBe(0);
    w.sit(g, 1); w.step(STEP, [who(1, true, V(0, 0, 40))]); expect(w.seats.size).toBe(0); w.sit(g, 1); w.leave(1); expect(w.seats.size).toBe(0);
  });
  test("a turret stops shooting for whoever climbs onto it, and goes back to it when they're off, down or gone", () => {
    const { me, h, w, up } = open(0), i = up("sentry-yard"), at = h.nav.footing(V(3, 0, 27), 4), step = (s: number, up = true) => { for (let t = 0; t < s; t += STEP) w.step(STEP, [{ id: 1, pos: w.plots[i]!.at, up, actor: me }], () => 0.5); }, z = h.raise("titan", at)!, shot = (s: number, up = true) => { const had = z.hp; step(s, up); return had - z.hp; };
    expect(shot(2)).toBeGreaterThan(0); expect(w.sit(i, 1)).toBe(true); expect(shot(3)).toBe(0); expect(w.aims.has(i)).toBe(false); w.leave(1); expect(shot(2)).toBeGreaterThan(0); w.sit(i, 1); expect(shot(1)).toBe(0); expect(shot(2, false)).toBeGreaterThan(0); expect(w.seats.size).toBe(0);
  });
  test("the heavy gun only covers its post after the automation upgrade, including after loading a run", () => {
    const { me, h, w, up } = open(0), i = up("gun-gate", 2), target = h.nav.footing(V(0, 0, -28), 4), z = h.raise("walker", target)!;
    const hands = [{ id: me.id, pos: w.plots[i]!.at, up: true, actor: me }];
    const step = () => w.step(STEP, hands, () => 0.5);
    const hp = z.hp, price = WORKS.gun.tiers[2]!.price;
    step(); expect(z.hp).toBe(hp); expect(w.aims.has(i)).toBe(false);
    w.money = price;
    expect(w.job(i)?.needs).toBe(STAGE.fortified);
    expect(w.build(i, 2, "upgrade", me.id)).toBe(false);
    up("flag", timesTo(STAGE.fortified));
    expect(w.build(i, 2, "upgrade", me.id)).toBe(true);
    expect(w.money).toBe(0);
    step(); expect(z.hp).toBeLessThan(hp); expect(w.aims.get(i)).toBe(z.id);
    const restored = open(0);
    restored.w.restore(w.kept);
    expect(restored.w.levels[i]).toBe(3);
    restored.h.raise("walker", target);
    restored.play(4);
    expect(restored.h.killed).toBe(1);
    expect(restored.w.money).toBe(payFor("walker", BREEDS.walker.hp, false, true));
  });
  test("a trench bucket only stalls nearby zombies below the wall and needs time to refill", () => {
    const { h, w, up, play, told } = open(), i = up("bucket-breach");
    const near = h.nav.footing(V(24.5, 1.9, -2.2), 3), far = h.nav.footing(V(24.5, 0, -10), 3);
    const caught = h.raise("runner", near)!, clear = h.raise("runner", far)!;
    w.step(STEP, []);
    expect(told.filter((e) => e.e === "defense")).toMatchObject([{ e: "defense", kind: "drench", i }]);
    play(0.7);
    expect(caught.pos.distanceTo(near)).toBeLessThan(0.15);
    expect(clear.pos.distanceTo(far)).toBeGreaterThan(0.5);
    expect(caught.hp).toBe(BREEDS.runner.hp);
    const second = h.raise("runner", near.clone().setX(near.x - 0.7))!;
    play(0.4);
    expect(second.vel.length()).toBeGreaterThan(0);
    expect(told.filter((e) => e.e === "defense").length).toBe(1);
    expect(w.sit(i, 1)).toBe(false);
  });
  test("a grenade turret hits a group after the lob and pays turret money", () => {
    const { h, w, up, play, told } = open(0), i = up("grenade-gate"), gate = up("gate");
    const at = h.nav.footing(V(5.4, 0, -28), 4);
    h.raise("walker", at);
    h.raise("runner", at.clone().add(V(0.8, 0, 0)));
    const far = h.raise("walker", at.clone().add(V(8, 0, 0)))!;
    w.step(STEP, []);
    expect(h.killed).toBe(0);
    expect(told.at(-1)).toMatchObject({ e: "defense", kind: "lob", i });
    for (let t = 0; t < GRENADE_TURRET.travel; t += STEP) w.step(STEP, []);
    play(STEP);
    expect(h.killed).toBe(2);
    expect(far.hp).toBe(BREEDS.walker.hp);
    expect(w.money).toBe(payFor("walker", 100, false, true) + payFor("runner", 60, false, true));
    expect(h.wards.list[gate]!.hp).toBe(h.wards.list[gate]!.full);
    expect(told.at(-1)).toMatchObject({ e: "defense", kind: "impact", i });
    const restored = open(0).w;
    restored.restore(w.kept);
    expect(restored.works(i)).toBe(true);
  });
  test("one turret takes one of you, and one of you takes one turret", () => { const { w, up } = open(), i = up("sentry-yard"), g = up("gun-gate"); expect(w.sit(i, 1)).toBe(true); expect(w.sit(i, 2)).toBe(false); expect(w.sit(g, 1)).toBe(false); expect(w.sit(g, 2)).toBe(true); });
  test("somebody at a turret beats the turret at every step, and a mounted gun beats them both", () => { const by = (m: (typeof MOUNT.gun)[number]) => (MOUNTED.damage.torso * m.damage) / m.cycle, gun = Math.min(...MOUNT.gun.map(by)); MOUNT.sentry.forEach((m, k) => { expect(by(m)).toBeGreaterThan(SENTRY[k]!.damage * SENTRY[k]!.rate * 1.5); expect(by(m)).toBeLessThan(gun); }); });
  test("your own kills from a turret pay in full", () => { const { h, w, up, hit, play } = open(0), i = up("sentry-yard"); w.sit(i, 1); hit(h.raise("walker", V(0, 0, -30)), "torso"); play(STEP); expect(w.money).toBe(payFor("walker", 100, false, false)); });
  test("hot loads count for more, for a while, and the bench wants a rest", () => { const { w, up, play } = open(), i = up("bench-yard", 2); expect(w.bench(i, 1)).toBe(true); expect(w.times(1)).toBe(BENCH[1].times); expect(w.times(2)).toBe(1); expect(w.bench(i, 1)).toBe(false); expect(w.bench(i, 2)).toBe(true); play(BENCH_REST + 0.1); expect(w.bench(i, 1)).toBe(true); play(BENCH[1].secs + 0.1); expect(w.times(1)).toBe(1); });
});

describe("strikes", () => {
  test("one needs a radio, clears a crowd, leaves the base alone and has to recharge", () => {
    const { me, h, w, told, up, play } = open(0), at = h.nav.footing(V(0, 0, -40), 8), gate = up("gate"), full = h.wards.list[gate]!.hp; expect(w.call(at, me)).toBe(false); up("radio"); for (let i = 0; i < 10; i++) h.raise("walker", at.clone().add(V((i % 5) - 2, 0, i >> 2)));
    expect(w.call(at, me)).toBe(true); expect(w.call(at, me)).toBe(false); const falls = FALL.first + STRIKE[0].shells * FALL.gap; play(falls + 0.3); expect(h.killed).toBeGreaterThanOrEqual(8); expect(w.money).toBeGreaterThan(0); expect(told.filter((e) => e.e === "shell").length).toBe(STRIKE[0].shells); expect(h.wards.list[gate]!.hp).toBe(full);
    play(STRIKE[0].rest - falls + 1); expect(w.rest).toBe(0); expect(w.call(at, me)).toBe(true);
  });
  test("it lands in the same places on every screen", () => { expect(shellsOf(V(3.2, 0, -31.4), 2)).toEqual(shellsOf(V(3.2, 0, -31.4), 2)); });
});

describe("a place that grows", () => {
  test("every spot in every place has floor under it, and can be walked to", async () => { for (const [map, { base: b, world, nav }] of [...(await fields()), ...(await Promise.all(["drawbridge-camp", HOME].map((m) => siteOf(m, RUINS)).map(async (m) => [m, await field(m)] as const)))]) { const from = nav.footing(V(...b.core), 6); for (const { id, at } of b.fixtures) { const d = world.cast(V(...at).setY(at[1] + 1), V(0, -1, 0), 3), p = V(...at); expect(d && Math.abs(d.point.y - at[1]), `${map} ${id}`).toBeLessThan(0.15); expect(nav.path(from, p), `${map} ${id}`).not.toBeNull(); } } });
  test("nothing paid for is ever lost on the way from the camp to the castle, with ruins repaired along the way", () => {
    const wards = new Defenses(baseOf("drawbridge-camp")!.wards), w = new Works(baseOf("drawbridge-camp")!, wards), at = (id: string) => wards.list.findIndex((q) => q.plan.id === id), worth = () => w.money + w.plots.reduce((sum, p, i) => sum + (isWall(p.kind) ? 0 : 1) * WORKS[p.kind].tiers.slice(0, w.levels[i]!).reduce((n, t) => n + t.price, 0), 0); w.money = 1e5; w.past = 99; const all = worth();
    const buy = (i: number) => { const j = w.job(i); if (j && !j.needs) expect(w.build(i, w.levels[i]!, j.what, 1)).toBe(true); };
    for (const map of sitesOf(HOME)) { expect(w.site.startsWith(map)).toBe(true); w.plots.forEach((p, i) => { if (p.kind !== "flag" && !(RUINS as readonly string[]).includes(p.kind)) buy(i); }); if (map === "drawbridge-ring") buy(at("ruin-tower")); if (map === "drawbridge-stone") buy(at("ruin-farm")); if (w.job(at("flag"))) buy(at("flag")); expect(worth()).toBe(all); while (w.due) { const was = baseOf(w.site)!, is = baseOf(w.due)!; w.resite(is); expect(newOn(was, is)).toBeTruthy(); expect(worth()).toBe(all); } }
    expect(w.site).toBe(siteOf(HOME, RUINS)); expect(w.due).toBeNull();
  });
  test("the flag asks for a little at a time, for more each time, and for more waves behind you", () => {
    const { tiers } = WORKS.flag, last = timesTo(STAGE.castle), way = tiers.slice(0, last); expect(way.reduce((n, t) => n + t.price, 0)).toBe(15_800); for (const t of way) expect(t.price).toBeLessThanOrEqual(2800); expect(baseOf(HOME)!.step).toBe(last); sitesOf(HOME).forEach((m, i) => expect(baseOf(m)!.step).toBe(i));
    tiers.forEach((t, i) => { if (i) expect(t.after! - tiers[i - 1]!.after!).toBeGreaterThanOrEqual(2); });
    const wards = new Defenses(baseOf("drawbridge-camp")!.wards), w = new Works(baseOf("drawbridge-camp")!, wards), i = w.plots.findIndex((p) => p.kind === "flag"); w.money = 1e5; w.past = tiers[0]!.after! - 1; expect(w.job(i)!.wave).toBe(tiers[0]!.after); expect(w.build(i, 0, "build", 1)).toBe(false); w.past++; expect(w.job(i)!.wave).toBeUndefined(); expect(w.build(i, 0, "build", 1)).toBe(true);
  });
  test("nobody ends up in a wall, in the air or shut out of reach, wherever they stood", async () => {
    const all = [...(await fields()).values(), await field(siteOf(HOME, ["tower"])), await field(siteOf(HOME, RUINS))]; for (let k = 1; k < all.length; k++) { const was = all[k - 1]!, { world, nav, base: b } = all[k]!, from = nav.nearest(V(...b.core), 6); for (let i = 0; i < was.nav.size; i += 97) { if (was.nav.region[i] !== was.nav.main) continue; const p = settledAt(world, nav, V(was.nav.x[i]!, was.nav.y[i]!, was.nav.z[i]!), b.core), body = p.clone();
      const c = world.capsule(body, 0.3, 1.78, newContact()); expect(body.distanceTo(p), `${b.map} ${p.toArray()}`).toBeLessThan(0.35); expect(c.ceil).toBe(false); expect(world.cast(p.clone().setY(p.y + 0.5), V(0, -1, 0), 0.8), `${b.map} ${p.toArray()}`).not.toBeNull(); } expect(from).toBeGreaterThanOrEqual(0); }
  });
});

describe("how long a run lasts", () => {
  const scout = RIFLES.find((r) => r.id === "scout")!;
  /** An hour where a place starts to count for more, and long enough to see the waves stop growing at the steps between. */
  const long = (site: string) => { const b = baseOf(site)!, was = sitesOf(HOME).map((m) => baseOf(m)!).find((q) => q.next === b.map); return b.ruins.length || was?.stage === b.stage ? 1500 : 3600; };
  test.each([...sitesOf(HOME), siteOf("drawbridge-camp", RUINS), siteOf(HOME, RUINS)])("a perfect Scout who never spends a thing is never touched, starting at %s", async (map) => { expect(survive(await field(map), scout, PERFECT, long(map), 3)).toMatchObject({ held: true, took: 0, spent: 0 }); });
  test("building keeps a poorer shot going longer, all the way from the camp", async () => { const all = await fields(), camp = all.get("drawbridge-camp")!, body = { soft: 0, react: 0.3, swing: 0.3 }; let bare = 0, built = 0; for (const seed of [1, 2, 3]) { bare += survive(camp, scout, body, 2400, seed).lasted; const b = survive(camp, scout, { ...body, builds: true }, 2400, seed, all); built += b.lasted; expect(b.spent).toBeGreaterThan(0); } expect(built).toBeGreaterThan(bare); });
});

describe("in a room", () => {
  /** The server's grounds, made once. */
  let made: Promise<Map<string, Ground>> | null = null; const sites = () => (made ??= fields().then(async (all) => new Map(await Promise.all([...all, ...(await Promise.all(["drawbridge-camp+farm", "drawbridge-camp+tower+farm", "drawbridge-logs+tower+farm", "drawbridge-ring+tower+farm"].map(async (id) => [id, await field(id)] as const)))].map(async ([id, q]) => [id, { def: await loadMap(id), collision: q.world, nav: q.nav, soldier }] as const)))));
  /** A run that has got as far as the castle, unless it's told to stop sooner. */
  const start = async (n: number, to = "drawbridge") => {
    const all = await sites(), room = new Room("t", all.get("drawbridge-camp")!, "normal", "live", async (id) => all.get(id)!), people = Array.from({ length: n }, (_, i) => { const got: Down[] = [], g = room.join(`p${i}`, (m) => got.push(m)); return { g, got, of: <T extends Down["t"]>(t: T) => got.filter((m): m is Extract<Down, { t: T }> => m.t === t) }; });
    room.hear(people[0]!.g, { t: "rules", p: { game: "zombies", map: "drawbridge" } }); room.hear(people[0]!.g, { t: "start" }); for (const p of people) room.hear(p.g, { t: "spawn", p: [0, 0, 21] }); room.horde!.phase = { at: "rest", left: 1e6 };
    const wait = (s: number) => { for (let i = 0; i < s * TICKS; i++) { for (const g of room.people) g.heard = room.now; room.tick(1 / TICKS); } }, put = (g: Guest, i: number) => g.pos.copy(room.works!.plots[i]!.at), plot = (id: string) => room.horde!.wards.list.findIndex((q) => q.plan.id === id);
    /** Puts the flag up a step and has every screen say it's ready. */
    const grow = async (ready = room.people) => { const w = room.works!, i = plot("flag"), h = room.horde!, { wave } = h; h.wave = 99; w.money += w.job(i)!.price; expect(w.build(i, w.raised, w.job(i)!.what, 1)).toBe(true); h.wave = wave; wait(0.1); await Promise.resolve(); for (const g of ready) room.hear(g, { t: "raised", map: w.due! }); wait(0.1); };
    while (room.ground.def.id !== to) await grow(); return { room, people, wait, put, plot, grow };
  };
  test("everybody spends from one pot, only within reach, and all hear of it", async () => {
    const { room, people: [a, b], wait, put, plot } = await start(2), w = room.works!, i = plot("sentry-yard"); w.money = WORKS.sentry.tiers[0]!.price + 400; const pot = w.money; a!.g.pos.set(0, 7, 60); room.hear(a!.g, { t: "build", i, level: 0, what: "build" }); expect(w.money).toBe(pot);
    put(a!.g, i); put(b!.g, i); room.hear(a!.g, { t: "build", i, level: 0, what: "build" }); room.hear(b!.g, { t: "build", i, level: 0, what: "build" }); expect(w.money).toBe(400); expect(b!.of("work").slice(-1)).toEqual([{ t: "work", e: "built", i, by: a!.g.id }]);
    wait(0.2); const z = b!.of("snap").at(-1)!.z!; expect(z.works).toMatchObject({ money: 400 }); expect(z.works.levels[i]).toBe(1); expect(z.wards.length).toBe(w.plots.length);
  });
  test("two can't have one seat, and the gun only counts for whoever's in it", async () => {
    const { room, people: [a, b], wait, put, plot } = await start(2), w = room.works!, i = plot("gun-gate"); w.money = 1e5; for (const p of [a!, b!]) put(p.g, i); room.hear(a!.g, { t: "build", i, level: 0, what: "build" }); room.hear(b!.g, { t: "sit", i, on: true }); room.hear(a!.g, { t: "sit", i, on: true }); expect(w.seatOf(b!.g.id)).toBe(i); expect(w.seatOf(a!.g.id)).toBe(-1);
    const z = room.horde!.raise("titan", room.horde!.nav.footing(V(0, 0, -30), 8))!, fire = (g: Guest) => { const had = z.hp, o = g.pos.clone().setY(g.pos.y + 1.6), d = z.pos.clone().setY(z.pos.y + 1).sub(o).normalize(); room.hear(g, { t: "shot", o: o.toArray(), d: d.toArray(), speed: MOUNTED.velocity, w: MOUNTED.id, left: 1, drop: MOUNTED.drop, quiet: false }); room.hear(g, { t: "hit", v: z.id, life: z.life, zone: "head", damage: 9999, gun: MOUNTED.name, p: z.pos.toArray(), n: d.toArray(), back: false } as never); return had - z.hp; };
    expect(fire(a!.g)).toBe(0); expect(fire(b!.g)).toBeCloseTo(MOUNTED.damage.head * MOUNT.gun[0]!.damage, 3);
    room.hear(b!.g, { t: "ouch", from: b!.g.id, damage: 100, gun: "Frag", head: false, dead: true }); wait(0.1); expect(w.seats.size).toBe(0); room.hear(a!.g, { t: "sit", i, on: true }); expect(w.seatOf(a!.g.id)).toBe(i); room.leave(a!.g); wait(0.1); expect(w.seats.size).toBe(0);
  });
  test("a kill from a turret's seat is put down to the turret", async () => {
    const { room, people: [a, b], put, plot } = await start(2), w = room.works!, i = plot("sentry-yard"); w.money = 1e5; put(a!.g, i); room.hear(a!.g, { t: "build", i, level: 0, what: "build" }); room.hear(a!.g, { t: "sit", i, on: true });
    const z = room.horde!.raise("walker", room.horde!.nav.footing(V(3, 0, 27), 4))!, o = a!.g.pos.clone().setY(a!.g.pos.y + 1.6), d = z.pos.clone().setY(z.pos.y + 1).sub(o).normalize(); z.hp = 1;
    room.hear(a!.g, { t: "shot", o: o.toArray(), d: d.toArray(), speed: MOUNTED.velocity, w: MOUNTED.id, left: 1, drop: MOUNTED.drop, quiet: false }); room.hear(a!.g, { t: "hit", v: z.id, life: z.life, zone: "head", damage: 9999, gun: MOUNTED.name, p: z.pos.toArray(), n: d.toArray(), back: false } as never);
    expect(z.alive).toBe(false); expect(b!.of("kill").at(-1)).toMatchObject({ gun: WORKS.sentry.tiers[0]!.name });
  });
  test("two going for one turret get one seat, and it looks after itself again once they go down", async () => {
    const { room, people: [a, b], wait, put, plot } = await start(2), w = room.works!, i = plot("sentry-yard"); w.money = 1e5; for (const p of [a!, b!]) put(p.g, i); room.hear(a!.g, { t: "build", i, level: 0, what: "build" }); room.hear(a!.g, { t: "sit", i, on: true }); room.hear(b!.g, { t: "sit", i, on: true }); expect(w.seatOf(a!.g.id)).toBe(i); expect(w.seatOf(b!.g.id)).toBe(-1);
    const z = room.horde!.raise("titan", room.horde!.nav.footing(V(3, 0, 27), 4))!, had = z.hp; wait(1); expect(z.hp).toBe(had); room.hear(a!.g, { t: "ouch", from: a!.g.id, damage: 100, gun: "Frag", head: false, dead: true }); wait(1.5); expect(w.seatOf(a!.g.id)).toBe(-1); expect(z.hp).toBeLessThan(had);
  });
  test("an automated heavy gun covers its post in co-op and hands over to the player who climbs on", async () => {
    const { room, people: [a, b], wait, put, plot } = await start(2), w = room.works!, h = room.horde!, i = plot("gun-gate");
    w.money = 1e5;
    const flag = plot("flag"), wave = h.wave;
    h.wave = 99;
    expect(w.build(flag, w.raised, "upgrade", a!.g.id)).toBe(true);
    h.wave = wave;
    expect(w.stage).toBe(STAGE.fortified);
    put(a!.g, i);
    for (const level of [0, 1, 2]) room.hear(a!.g, { t: "build", i, level, what: level ? "upgrade" : "build" });
    const z = h.raise("titan", h.nav.footing(V(0, 0, -28), 4))!, hp = z.hp;
    wait(0.5);
    expect(z.hp).toBeLessThan(hp);
    const snap = b!.of("snap").at(-1)!.z!.works;
    expect(snap.levels[i]).toBe(3);
    expect(snap.aims).toContainEqual([i, z.id]);
    room.hear(a!.g, { t: "sit", i, on: true });
    const seated = z.hp;
    wait(0.5);
    expect(w.seatOf(a!.g.id)).toBe(i);
    expect(z.hp).toBe(seated);
    expect(b!.of("snap").at(-1)!.z!.works.aims).toEqual([]);
    room.hear(a!.g, { t: "sit", i, on: false });
    wait(0.5);
    expect(z.hp).toBeLessThan(seated);
    const beforeWreck = z.hp;
    h.wards.hurt(i, 1e5);
    wait(0.5);
    expect(z.hp).toBe(beforeWreck);
    expect(w.aims.has(i)).toBe(false);
  });
  test("a friend sees the grenade turret's launch and impact", async () => {
    const { room, people: [a, b], wait, put, plot } = await start(2), w = room.works!, h = room.horde!, i = plot("grenade-gate");
    w.money = WORKS.grenade.tiers[0]!.price;
    put(a!.g, i);
    room.hear(a!.g, { t: "build", i, level: 0, what: "build" });
    expect(w.money).toBe(0);
    h.raise("walker", h.nav.footing(V(5.4, 0, -28), 4));
    wait(0.15);
    expect(b!.of("defense").map((e) => e.kind)).toEqual(["lob"]);
    wait(GRENADE_TURRET.travel + 0.1);
    expect(b!.of("defense").map((e) => e.kind)).toEqual(["lob", "impact"]);
    expect(b!.of("snap").at(-1)!.z!.works.levels[i]).toBe(1);
  });
  test("a friend's strike lands for everybody, and nobody can call one from too far off", async () => {
    const { room, people: [a, b], wait, put, plot } = await start(2), w = room.works!, r = plot("radio"); w.money = 1e5; put(a!.g, r); room.hear(a!.g, { t: "build", i: r, level: 0, what: "build" }); const { x, y, z } = b!.g.pos; room.hear(b!.g, { t: "call", p: [x, y, z - STRIKE_REACH - 5] }); expect(a!.of("strike").length).toBe(0); expect(w.rest).toBe(0);
    room.hear(b!.g, { t: "call", p: [0, 0, -40] }); room.hear(a!.g, { t: "call", p: [0, 0, -40] }); wait(4); for (const p of [a!, b!]) { expect(p.of("strike").length).toBe(1); expect(p.of("shell").length).toBe(STRIKE[0].shells); }
  });
  test("strikes and benches are the room's to give", async () => {
    const { room, people: [a], wait, put, plot } = await start(1), w = room.works!, r = plot("radio"), b = plot("bench-yard"); w.money = 1e5; room.hear(a!.g, { t: "call", p: [0, 0, -40] }); expect(a!.of("strike").length).toBe(0);
    put(a!.g, r); room.hear(a!.g, { t: "build", i: r, level: 0, what: "build" }); room.hear(a!.g, { t: "call", p: [0, 0, -40] }); room.hear(a!.g, { t: "call", p: [0, 0, -40] }); expect(a!.of("strike").length).toBe(1); wait(4); expect(a!.of("shell").length).toBe(STRIKE[0].shells);
    put(a!.g, b); room.hear(a!.g, { t: "build", i: b, level: 0, what: "build" }); room.hear(a!.g, { t: "build", i: b, level: 1, what: "upgrade" }); room.hear(a!.g, { t: "bench", i: b }); expect(w.times(a!.g.id)).toBe(BENCH[1].times);
  });
  test("the armory is the room's to open and to sell from, each buying for themselves", async () => {
    const { room, people: [a, b], put, plot, wait } = await start(2, "drawbridge-camp"), w = room.works!, i = plot("armory"); w.money = 1e4; put(a!.g, i); room.hear(a!.g, { t: "build", i, level: 0, what: "build" }); expect(w.levels[i]).toBe(0);
    room.horde!.wave = ARMORY_AFTER; room.hear(a!.g, { t: "build", i, level: 0, what: "build" }); expect(w.levels[i]).toBe(1); room.hear(a!.g, { t: "buy", i, item: "grade" }); room.hear(a!.g, { t: "buy", i, item: "nonsense" }); expect(w.times(a!.g.id)).toBe(GRADES[1].times); expect(w.times(b!.g.id)).toBe(1);
    wait(0.2); expect(b!.of("snap").at(-1)!.z!.works.gear).toEqual([[a!.g.id, 1, []]]); const had = w.money; put(b!.g, i); room.hear(b!.g, { t: "buy", i, item: "scout" }); room.hear(b!.g, { t: "buy", i, item: "scout" }); expect(w.money).toBe(had - GUN_PRICE.scout!); expect(w.gear.get(b!.g.id)!.bought.has("scout")).toBe(true); expect(w.gear.get(a!.g.id)!.bought.has("scout")).toBe(false);
  });
  test("somebody hurt only gets better at a med bay or by the fire", async () => {
    const { room, people: [a], put, plot, wait } = await start(1, "drawbridge-camp"), w = room.works!, i = plot("medbay"), g = a!.g; w.money = 1e4; put(g, plot("horn")); g.hp = 40; g.hitAt = -99; wait(3); expect(g.hp).toBe(40);
    put(g, i); room.hear(g, { t: "build", i, level: 0, what: "build" }); wait(2); expect(g.hp).toBeGreaterThan(48); expect(g.hp).toBeLessThan(60);
  });
  test("a run begins at the camp, and the flag turns it into the next place with all that's built and all the money", async () => {
    const { room, people: [a, b], wait, put, plot, grow } = await start(2, "drawbridge-camp"), w = room.works!; expect(room.ground.def.id).toBe("drawbridge-camp"); expect(a!.of("welcome").at(-1)!.map).toBe("drawbridge-camp");
    w.money = 1000; for (const id of ["sentry-yard", "gate", "west"]) { put(a!.g, plot(id)); room.hear(a!.g, { t: "build", i: plot(id), level: 0, what: "build" }); } room.horde!.wards.hurt(plot("gate"), 400); const share = room.horde!.wards.list[plot("gate")]!; expect(share.hp / share.full).toBeCloseTo(0.5); const had = w.money;
    await grow(); expect(room.ground.def.id).toBe("drawbridge-logs"); expect(b!.of("grow")[0]!.map).toBe("drawbridge-logs"); expect(b!.of("site").at(-1)!.map).toBe("drawbridge-logs"); expect(w.levels[plot("sentry-yard")]).toBe(1); expect(w.levels[plot("west")]).toBe(1); expect(w.money).toBe(had);
    const gate = room.horde!.wards.list[plot("gate")]!; expect(gate.hp / gate.full).toBeCloseTo(0.5); /* there's no such gap in a palisade, so what boarded it up is paid back */ await grow(); expect(room.ground.def.id).toBe("drawbridge-ring"); expect(plot("west")).toBe(-1); expect(w.money).toBe(had + WORKS.barricade.tiers[0]!.price); wait(0.2); expect(b!.of("snap").at(-1)!.z!.works.site).toBe("drawbridge-ring");
  });
  test("it waits for the last of them to fall, and for everybody's screen, but not for ever", async () => {
    const { room, people: [a], wait, grow } = await start(2, "drawbridge-camp"), h = room.horde!, z = h.raise("walker", h.nav.footing(V(0, 0, -60), 8))!; await grow(); expect(room.ground.def.id).toBe("drawbridge-camp"); z.hurt({ zone: "head", point: z.pos, dir: V(0, 0, 1), damage: 1e5, from: a!.g, weapon: "Scout", distance: 9, tags: noTags() }); wait(0.2); expect(room.ground.def.id).toBe("drawbridge-logs");
    await grow([a!.g]); expect(room.ground.def.id).toBe("drawbridge-logs"); h.phase = { at: "rest", left: 8 }; wait(2); expect(room.ground.def.id).toBe("drawbridge-logs"); wait(1.5); expect(room.ground.def.id).toBe("drawbridge-ring"); expect(h.wave).toBe(0); expect(h.phase.at === "rest" && h.phase.left).toBeGreaterThan(10);
  });
  test("a giant left standing outside doesn't hold it up, and goes on against the new walls", async () => {
    const { room, wait, grow } = await start(1, "drawbridge-moat"), h = room.horde!, z = h.raise("behemoth", V(0, 0, -20))!; await grow(); expect(room.ground.def.id).toBe("drawbridge"); expect(z.alive).toBe(true); expect(h.kindOf(z)).toBe("behemoth"); wait(20); expect(z.pos.z).toBeCloseTo(-15, 0); expect(z.alive).toBe(true);
  });
  test("a ruin repaired far from the walls is there from the next lull on, for everybody, and still is after the place has grown", async () => {
    const { room, people: [a, b], wait, put, plot, grow } = await start(2, "drawbridge-camp"), w = room.works!, ready = async () => { wait(0.1); await Promise.resolve(); await Promise.resolve(); for (const g of room.people) room.hear(g, { t: "raised", map: w.due! }); wait(0.1); }; w.money = 5000;
    put(a!.g, plot("ruin-farm")); room.hear(a!.g, { t: "build", i: plot("ruin-farm"), level: 0, what: "build" }); expect(w.money).toBe(5000 - WORKS.farm.tiers[0]!.price); await ready(); expect(room.ground.def.id).toBe("drawbridge-camp+farm"); expect(b!.of("site").at(-1)!.map).toBe("drawbridge-camp+farm");
    put(b!.g, plot("gun-farm")); room.hear(b!.g, { t: "build", i: plot("gun-farm"), level: 0, what: "build" }); expect(w.levels[plot("gun-farm")]).toBe(1); put(a!.g, plot("ruin-tower")); room.hear(a!.g, { t: "build", i: plot("ruin-tower"), level: 0, what: "build" }); const had = w.money;
    await ready(); expect(room.ground.def.id).toBe("drawbridge-camp+tower+farm"); await grow(); expect(room.ground.def.id).toBe("drawbridge-logs+tower+farm"); expect(w.levels[plot("gun-farm")]).toBe(1); expect(w.money).toBe(had);
  });
  test("the next run starts from the camp again", async () => { const { room, wait } = await start(1, "drawbridge-fort"), g = room.people[0]!; room.hear(g, { t: "ouch", from: g.id, damage: 100, gun: "Frag", head: false, dead: true }); wait(12); expect(room.lobby).toBe(true); await Promise.resolve(); await Promise.resolve(); expect(room.ready).toBe(true); expect(room.ground.def.id).toBe("drawbridge-camp"); });
  /** A lobby set to zombies, with somebody in it for each of `mes`. */
  const lobby = async (mes: string[]) => {
    const all = await sites(), room = new Room("t", all.get("drawbridge-camp")!, "normal", "live", async (id) => all.get(id)!), sit = (me: string) => { const got: Down[] = [], g = room.join(me, (m) => got.push(m), undefined, 0, null, [me]); return { g, last: <T extends Down["t"]>(t: T) => got.findLast((m): m is Extract<Down, { t: T }> => m.t === t), runs: () => got.filter((m): m is Extract<Down, { t: "kept" }> => m.t === "kept").map((m) => m.run) }; }, people = mes.map(sit);
    room.hear(people[0]!.g, { t: "rules", p: { game: "zombies", map: "drawbridge" } }); const go = async () => { for (let i = 0; i < 9; i++) await Promise.resolve(); room.hear(room.owner!, { t: "start" }); for (const g of room.people) room.hear(g, { t: "spawn", p: [0, 0, 21] }); }, wait = (s: number) => { for (let i = 0; i < s * TICKS; i++) { for (const g of room.people) g.heard = room.now; room.tick(1 / TICKS); } };
    return { room, people, sit, go, wait, fall: () => { for (const g of [...room.people]) room.hear(g, { t: "ouch", from: g.id, damage: 100, gun: "Frag", head: false, dead: true }); wait(0.2); } };
  };
  const saved = { site: "drawbridge-walls", wave: 9, clock: 900, killed: 300, works: { money: 1234, built: [["flag", 2, 1], ["gate", 2, 0.5]] as [string, number, number][], gear: [] }, score: { kills: 77, heads: 70, shots: 0, hits: 0, longest: 0 }, at: 5 };
  test("a saved run with friends goes on where it was, saves for its owner only, and ends for good", async () => {
    const { room, people: [a, b], go, wait, fall } = await lobby(["a", "b"]); room.hear(b!.g, { t: "keep", on: true, run: { ...saved, wave: 50 } }); room.hear(a!.g, { t: "keep", on: true, run: saved }); await go();
    const h = room.horde!, w = room.works!; expect(room.ground.def.id).toBe("drawbridge-walls"); expect([h.wave, w.money, w.stage, a!.g.kills]).toEqual([9, 1234, 2, 77]); h.phase = { at: "rest", left: 1e6 }; wait(0.1); expect(a!.runs()).toEqual([]);
    const i = w.plots.findIndex((p) => p.kind === "sentry"); a!.g.pos.copy(w.plots[i]!.at); room.hear(a!.g, { t: "build", i, level: 0, what: "build" }); expect(a!.runs().length).toBe(1); expect(a!.runs()[0]).toMatchObject({ site: "drawbridge-walls", wave: 9, works: { money: 834 } }); expect(b!.runs()).toEqual([]);
    fall(); expect(a!.runs().at(-1)).toBeNull(); expect(b!.runs()).toEqual([]); wait(12); expect(room.lobby).toBe(true); await go(); expect(room.ground.def.id).toBe("drawbridge-camp"); expect(room.horde!.wave).toBe(0);
  });
  test("a co-op checkpoint carries living giants through the save protocol", async () => {
    const giants: KeptGiant[] = [{ kind: "titan", at: [12, 0, -60], yaw: 0.75, hp: 1200, called: true }];
    const { room, people: [a], go } = await lobby(["a", "b"]);
    room.hear(a!.g, readUp(JSON.stringify({ t: "keep", on: true, run: { ...saved, giants } }))!);
    await go();
    const w = room.works!, i = w.plots.findIndex((p) => p.kind === "sentry");
    a!.g.pos.copy(w.plots[i]!.at);
    room.hear(a!.g, { t: "build", i, level: 0, what: "build" });
    expect(a!.runs().at(-1)?.giants).toEqual(giants);
  });
  test("a saved run with friends brings its worn walls and its ruins", async () => {
    const run = { ...saved, site: "drawbridge-ring+tower+farm", works: { ...saved.works, built: [["flag", 2, 1], ["logs-w", 1, 0.3], ["logs-back", 1, 0], ["gun-farm", 1, 1]] as [string, number, number][] } }, { room, people: [a], go } = await lobby(["a", "b"]); room.hear(a!.g, readUp(JSON.stringify({ t: "keep", on: true, run }))!); await go();
    const w = room.horde!.wards.list, at = (id: string) => w.find((q) => q.plan.id === id)!; expect(room.ground.def.id).toBe(run.site); expect(at("logs-w").hp / at("logs-w").full).toBeCloseTo(0.3); expect(at("logs-back").hp).toBe(0); expect(at("logs-e").hp).toBe(at("logs-e").full); expect(room.works!.levels[w.indexOf(at("gun-farm"))]).toBe(1);
  });
  test("a run just for once is never saved", async () => { const { room, people: [a], go, fall } = await lobby(["a"]); room.hear(a!.g, { t: "keep", on: false, run: null }); await go(); const w = room.works!, h = room.horde!; h.wave = 4; w.money = 1e5; const i = w.plots.findIndex((p) => p.kind === "sentry"); a!.g.pos.copy(w.plots[i]!.at); room.hear(a!.g, { t: "build", i, level: 0, what: "build" }); expect(w.levels[i]).toBe(1); fall(); expect(a!.runs()).toEqual([]); });
  test("it saves again for its owner once they're back, and never for whoever holds the room meanwhile", async () => {
    const { room, people: [a, b], sit, go } = await lobby(["a", "b"]); room.hear(a!.g, { t: "keep", on: true, run: saved }); await go(); const w = room.works!; w.money = 1e5; const build = (g: Guest) => { const i = w.plots.findIndex((p, k) => p.kind === "sentry" && !w.levels[k]); g.pos.copy(w.plots[i]!.at); room.hear(g, { t: "build", i, level: 0, what: "build" }); };
    room.leave(a!.g, true); build(b!.g); expect([a!.runs(), b!.runs()]).toEqual([[], []]); const back = sit("a"); build(b!.g); expect(back.runs().length).toBe(1); expect(b!.runs()).toEqual([]);
  });
  test("what each friend bought comes back to them, in a room where everybody has another number", async () => {
    const one = await lobby(["a", "b"]), save = async (l: typeof one, run: unknown) => { room(l).hear(l.people[0]!.g, { t: "keep", on: true, run: run as never }); await l.go(); }, room = (l: typeof one) => l.room, [a, b] = one.people; await save(one, { ...saved, works: { ...saved.works, money: 1e5 } });
    const w = one.room.works!, i = w.plots.findIndex((p) => p.kind === "armory"); a!.g.pos.copy(w.plots[i]!.at); b!.g.pos.copy(w.plots[i]!.at); one.room.hear(a!.g, { t: "build", i, level: 0, what: "build" }); one.room.hear(b!.g, { t: "buy", i, item: "grade" }); expect(w.times(b!.g.id)).toBe(GRADES[1].times);
    // out of the door and in again keeps it as well
    one.room.leave(b!.g); const again = one.sit("b"); expect(w.times(again.g.id)).toBe(GRADES[1].times); one.room.leave(again.g); a!.g.pos.copy(w.plots[i]!.at); one.room.hear(a!.g, { t: "build", i, level: 1, what: "upgrade" }); const run = JSON.parse(JSON.stringify(a!.runs().at(-1))); expect(JSON.stringify(run)).not.toContain('"b"');
    const two = await lobby(["a", "c", "b"]); await save(two, run); const t = two.room.works!; expect(two.people.map((p) => t.times(p.g.id))).toEqual([1, 1, GRADES[1].times]);
  });
  test("a run you were playing alone goes on with friends in it, and what you bought is yours in both", async () => {
    const { room, people: [a, b], go, wait } = await lobby(["a", "b"]); room.hear(a!.g, { t: "keep", on: true, run: { ...saved, works: { ...saved.works, gear: [[MINE, 1, ["suppressor"]]] } } }); await go(); const w = room.works!, h = room.horde!;
    expect([w.times(a!.g.id), w.times(b!.g.id)]).toEqual([GRADES[1].times, 1]); expect(w.gear.get(a!.g.id)!.bought.has("suppressor")).toBe(true);
    // the whole crew brings more of them, and the wave they clear together is saved for the owner alone
    h.phase = { at: "rest", left: 0.01 }; wait(0.1); expect(h.wave).toBe(10); expect(h.bars.at(-1)!.of).toBeGreaterThan(Object.values(waveOf(10, 1, h.place).pack).reduce((n, k) => n + k, 0));
    h.phase = { at: "wave", queue: [], next: 0, age: 0 }; wait(2); for (const z of h.bots) z.alive = false; wait(0.5); expect(h.phase.at as string).toBe("rest"); expect(a!.runs().at(-1)).toMatchObject({ wave: 10, works: { gear: [[MINE, 1, ["suppressor"]]] } }); expect(b!.runs()).toEqual([]);
  });
  test("the run stops for everybody when whoever it belongs to leaves, and their save stays", async () => {
    const { room, people: [a, b], go, wait } = await lobby(["a", "b"]); room.hear(a!.g, { t: "keep", on: true, run: saved }); await go(); room.leave(a!.g); expect(b!.last("over")!.run).toMatchObject({ wave: 9, left: "a" }); expect(a!.runs()).toEqual([]); wait(12); expect(room.lobby).toBe(true); expect(room.owner).toBe(b!.g); expect(b!.last("rules")!.keeps).toBeNull();
  });
  test("a friend who leaves stops nothing, and nor does the owner of a run nobody keeps", async () => {
    const kept = await lobby(["a", "b"]); kept.room.hear(kept.people[0]!.g, { t: "keep", on: true, run: saved }); await kept.go(); kept.room.leave(kept.people[1]!.g); kept.wait(0.5); expect(kept.people[0]!.last("over")).toBeUndefined();
    const once = await lobby(["a", "b"]); once.room.hear(once.people[0]!.g, { t: "keep", on: false, run: null }); await once.go(); once.room.leave(once.people[0]!.g); once.wait(0.5); expect(once.people[1]!.last("over")).toBeUndefined();
  });
  test("a dropped connection is waited for, and the room is its owner's again if they're back in time", async () => {
    const { room, people: [a, b], sit, go, wait } = await lobby(["a", "b"]); room.hear(a!.g, { t: "keep", on: true, run: saved }); await go(); room.leave(a!.g, true); wait(15); expect(b!.last("over")).toBeUndefined();
    const back = sit("a"); expect(back.last("welcome")!.priv).toMatchObject({ owner: back.g.id, lobby: false, keeps: { on: true } }); expect(b!.last("rules")!.owner).toBe(back.g.id); wait(10); expect(b!.last("over")).toBeUndefined(); room.leave(back.g, true); wait(21); expect(b!.last("over")!.run!.left).toBe("a");
  });
  test("a run is only taken from the owner, in the lobby of a room for zombies", async () => {
    const { room, people: [a, b], go } = await lobby(["a", "b"]), keep = (g: Guest) => room.hear(g, { t: "keep", on: true, run: saved }); keep(b!.g); expect(b!.last("rules")!.keeps).toBeNull(); room.hear(a!.g, { t: "rules", p: { game: "match" } }); keep(a!.g); expect(a!.last("rules")!.keeps).toBeNull();
    room.hear(a!.g, { t: "rules", p: { game: "zombies" } }); await go(); keep(a!.g); expect(room.horde!.wave).toBe(0); expect(a!.last("rules")!.keeps).toBeNull();
  });
  test("a save that's been tampered with is refused, or played without harm", async () => {
    const send = (o: object) => readUp(JSON.stringify({ t: "keep", on: true, run: { ...saved, ...o } })), built = (b: unknown) => send({ works: { money: 1, built: b, gear: [] } });
    for (const o of [{ site: "souk" }, { site: "__proto__" }, { site: ["drawbridge"] }, { wave: "9" }, { wave: 1.5 }, { wave: 1e9 }, { wave: null }, { clock: -1 }, { killed: "x" }, { works: null }, { works: [] }, { works: { money: -5, built: [] } }, { works: { money: "9", built: [] } }, { score: null }]) expect(send(o)).toBeNull();
    for (const b of [null, {}, [null], [["gate"]], [["gate", 0, 1]], [["gate", 1, 2]], [["gate", 1, -1]], [["x".repeat(40), 1, 1]], Array(101).fill(["gate", 1, 1])]) expect(built(b)).toBeNull(); expect(readUp('{"t":"keep","on":"yes","run":null}')).toBeNull(); expect(readUp('{"t":"keep","on":true}')).toBeNull();
    const odd = send({ wave: 1e5, clock: 1e300, killed: 1e300, works: { money: 1e300, built: [["flag", 99, 1], ["gate", 99, 0], ["__proto__", 1, 1], ["gate", 1, 1]], gear: [[MINE, 99, []], [MINE, 1, ["spoon"]], "x", [MINE, 2, ["suppressor"]]] } }) as Extract<Up, { t: "keep" }>; expect(odd.run!.works.gear).toEqual([[MINE, 2, ["suppressor"]]]);
    const { room, people: [a], go, wait } = await lobby(["a"]); room.hear(a!.g, odd); await go(); wait(1); room.horde!.phase = { at: "rest", left: 0.01 }; wait(2); expect(room.horde!.wave).toBe(1e5 + 1); expect(a!.last("snap")).toBeDefined();
  });
  test("a save that makes no sense is thrown out", () => { expect(readUp(JSON.stringify({ t: "keep", on: true, run: { ...saved, wave: -1 } }))).toBeNull(); expect(readUp(JSON.stringify({ t: "keep", on: true, run: { ...saved, extra: 1 } }))).toEqual({ t: "keep", on: true, run: saved }); });
  test("a message that makes no sense is thrown out", () => { expect(readUp(JSON.stringify({ t: "build", i: "x", level: 0, what: "build" }))).toBeNull(); expect(readUp(JSON.stringify({ t: "call", p: [0, null, 1] }))).toBeNull(); });
});
