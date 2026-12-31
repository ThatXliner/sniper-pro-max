import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Room, type Ground, type Guest } from "../server/room";
import type { Hit, Person } from "../src/game/actor";
import { noTags } from "../src/game/actor";
import type { Bot } from "../src/game/bots";
import { KNIVES, RIFLES } from "../src/game/config";
import { cling, fist, leanOf, pack, partHit, placeOf, standOf, unpack, type Part } from "../src/game/giants";
import { Rig } from "../src/game/rig";
import { BREEDS, Horde, baseOf, type ZombieKind } from "../src/game/zombies";
import { TICKS, readUp, type Down } from "../src/net/protocol";
import { loadMap } from "../src/world/build";
import { field, type Field } from "../tools/zombies";

setDefaultTimeout(60_000);
const base = baseOf("drawbridge")!, scout = RIFLES.find((r) => r.id === "scout")!, blade = KNIVES[0]!, big = BREEDS.behemoth, G = big.giant!, STEP = 1 / 40, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
let f: Field, soldier: THREE.Object3D;
beforeAll(async () => { f = await field(); soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; });

/** Somebody who can't be killed, and does as they're told. */
const stander = (at: THREE.Vector3, id = 1) => {
  const p = { id, name: "You", team: 0, human: true, alive: true, down: false, took: 0, pos: at.clone(), vel: V(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(p.pos).setY(p.pos.y + 1.62), head: (o: THREE.Vector3) => o.copy(p.pos).setY(p.pos.y + 1.62), chest: (o: THREE.Vector3) => o.copy(p.pos).setY(p.pos.y + 1.2), trace: () => null, hurt: (h: Hit) => { p.took += h.damage; return false; } };
  return p as typeof p & Person;
};
/** A field with whoever's in it, real skeletons and nobody else coming. */
const open = (who: Person[]) => { const h = new Horde(base, f.world.apart(), f.nav, () => who, () => new Rig(soldier), undefined, () => 0.5); h.phase = { at: "rest", left: Infinity }; return h; };
const play = (h: Horde, seconds: number, until = () => false) => { for (let t = 0; t < seconds; t += STEP) { h.update(STEP); if (until()) return t; } return Infinity; };
/** One standing at the end of its lane by the gate, facing the castle, with its hands free. */
const giant = (h: Horde, kind: ZombieKind = "behemoth", at = V(0, 0, -15)) => { const b = h.raise(kind, at)!, st = standOf(b)!; b.pos.copy(at); st.cool = st.clutch = 1e9; play(h, 0.5); return { b, st }; };
const spotOf = (b: Bot, part: Part, breed = big) => placeOf(b, breed, breed.spots!.findIndex((s) => (s.part ?? "core") === part), V(0, 0, 0));
const hit = (b: Bot, part: Part, from: Person, damage: number, weapon = scout.name, breed = big) => b.hurt({ zone: "head", point: spotOf(b, part, breed), dir: V(0, 0, -1), damage, from, weapon, distance: 20, tags: noTags() });

describe("bringing one down", () => {
  test("a behemoth stands well over the castle, and doesn't fit the gate", () => { expect(big.scale * 1.75).toBeGreaterThan(20); expect(BREEDS.titan.scale * 1.75).toBeGreaterThan(base.wards[0]!.tall * 1.5); });
  test("a round finds the spot it's aimed at, and does next to nothing anywhere else", () => {
    const me = stander(V(0, 0, 40)), h = open([me]), { b } = giant(h); for (const part of ["core", "kneeL", "kneeR", "wristL", "wristR"] as const) { const at = spotOf(b, part), out = part === "core" || part.startsWith("knee") ? b.rig.fwd.clone().multiplyScalar(12) : V(0, 0, 12); expect(b.trace(at.clone().add(out), at, 0)?.zone).toBe("head"); }
    const had = b.hp; b.hurt({ zone: "torso", point: b.pos.clone().setY(9), dir: V(0, 0, -1), damage: 240, from: me, weapon: scout.name, distance: 20, tags: noTags() }); expect(had - b.hp).toBeLessThan(10); hit(b, "core", me, 240); expect(had - b.hp).toBeGreaterThan(240); h.close();
  });
  test("enough on one knee and it goes over, with most of its health left, and the two knees don't add up", () => {
    const me = stander(V(0, 0, 40)), h = open([me]), { b, st } = giant(h), shots = Math.ceil(G.knee! / 240); for (let i = 1; i < shots; i++) expect(hit(b, "kneeL", me, 240)).toBe(false); expect(hit(b, "kneeR", me, 240)).toBe(false); expect(b.hp).toBeGreaterThan(big.hp * 0.8); expect(hit(b, "kneeL", me, 240)).toBe(true); expect(st.fall).not.toBeNull(); h.close();
  });
  test("one cut across the back of its neck kills it, where a round there only hurts", () => {
    const me = stander(V(0, 0, 40)), h = open([me]), { b } = giant(h); expect(hit(b, "nape", me, 240)).toBe(false); expect(b.alive).toBe(true); expect(hit(b, "core", me, blade.back, blade.name)).toBe(false); expect(hit(b, "nape", me, blade.front, blade.name)).toBe(true); h.close();
    const t = open([me]), titan = giant(t, "titan").b; expect(hit(titan, "nape", me, blade.front, blade.name, BREEDS.titan)).toBe(true); t.close();
  });
  test("what's under it when it lands is crushed, you as well, and nothing is before that", () => {
    const me = stander(V(0, 0, 40)), under = stander(V(0, 0, -33), 2), aside = stander(V(9, 0, -33), 3), h = open([me, under, aside]), { b, st } = giant(h, "behemoth", V(0, 0, -15)); b.yaw = 0;
    const small = [-28, -36].map((z) => h.raise("walker", h.nav.footing(V(1, 0, z), 6))!), out = h.raise("walker", h.nav.footing(V(-14, 0, -30), 6))!; for (const z of [...small, out]) h.blind(z, 60);
    for (let i = 0; i < 40 && b.alive; i++) hit(b, "kneeR", me, 240); expect(b.alive).toBe(false); const warned = play(h, 10, () => under.took > 0); expect(warned).toBeGreaterThan(3); expect(warned).toBeCloseTo(G.sway + G.drop, 0); h.update(STEP);
    expect(small.map((z) => z.alive)).toEqual([false, false]); expect(out.alive).toBe(true); expect(aside.took).toBe(0); expect(me.took).toBe(0); expect(leanOf(st.fall!, G)).toBeCloseTo(st.fall!.rest); h.close();
  });
  test("whoever felled it gets what it crushed", () => {
    const me = stander(V(0, 0, 40)), h = open([me]), { b } = giant(h); b.yaw = 0; const z = h.raise("walker", h.nav.footing(V(1, 0, -30), 6))!; h.blind(z, 60); for (let i = 0; i < 40 && b.alive; i++) hit(b, "kneeL", me, 240); play(h, 6); expect(z.alive).toBe(false); expect(z.wound).toMatchObject({ by: me, weapon: big.weapon }); h.close();
  });
  test("everything about to land can be asked after", () => {
    const me = stander(V(0, 0, 40)), h = open([me]), { b } = giant(h); expect(h.perils()).toEqual([]); b.yaw = 0; for (let i = 0; i < 40 && b.alive; i++) hit(b, "kneeL", me, 240); const [p] = h.perils(); expect(p!.left).toBeCloseTo(G.sway + G.drop, 1); expect(p!.hits(V(0, 0, -30))).toBe(true); expect(p!.hits(V(0, 0, 5))).toBe(false); expect(p!.hits(V(12, 0, -30))).toBe(false); play(h, 6); expect(h.perils()).toEqual([]); h.close();
  });
});

describe("its hands", () => {
  /** One reaching for somebody who's standing in front of it. */
  const reach = (friend?: ReturnType<typeof stander>) => { const me = stander(V(0, 0, -27)), h = open(friend ? [me, friend] : [me]), { b, st } = giant(h); b.yaw = 0; st.cool = st.clutch = 0; play(h, 1, () => st.act !== null); return { me, h, b, st }; };
  test("it goes for whoever's in reach, and there's time to see it coming", () => { const { h, st } = reach(); expect(st.act?.kind).toBe("grab"); expect(play(h, 5, () => st.act?.kind === "hold")).toBeGreaterThan(G.grab!.wind - 0.2); h.close(); });
  test("a step aside once it has committed gets you clear", () => { const { me, h, st } = reach(); play(h, G.grab!.wind * 0.6); me.pos.x += 3; play(h, 1.5, () => st.act === null); expect(st.act?.kind).not.toBe("hold"); expect(me.took).toBe(0); h.close(); });
  test("a hand cut off on its way never gets there", () => { const { me, h, b, st } = reach(); play(h, 0.8); hit(b, "wristL", me, blade.front, blade.name); expect(st.act).toBeNull(); expect(st.wrists[0]).toBe(0); expect(b.alive).toBe(true); h.close(); });
  test("caught, you're squeezed a little at a time, for long enough to do something about it", () => {
    const { me, h, st } = reach(); play(h, 5, () => st.act?.kind === "hold"); play(h, 2); expect(me.took).toBeGreaterThan(20); expect(me.took).toBeLessThan(60); expect(100 / G.grab!.squeeze).toBeGreaterThan(3); h.close();
  });
  test("one cut from inside the fist has the hand off, and that arm never grabs again", () => {
    const { me, h, b, st } = reach(); play(h, 5, () => st.act?.kind === "hold"); hit(b, "wristL", me, blade.front, blade.name); expect(st.act).toBeNull(); const took = me.took; play(h, 1); expect(me.took).toBe(took);
    let grabbed = 0; play(h, 40, () => { if (st.act?.kind === "grab" || st.act?.kind === "hold") grabbed++; return false; }); expect(grabbed).toBe(0); expect(st.wrists[0]).toBe(0); h.close();
  });
  test("a friend can shoot the wrist until it lets go", () => { const pal = stander(V(6, 0, 40), 2), { me, h, b, st } = reach(pal); play(h, 5, () => st.act?.kind === "hold"); expect(st.act?.who).toBe(me.id); let n = 0; while (st.act?.kind === "hold" && n < 20) { hit(b, "wristL", pal, 240); n++; } expect(n).toBe(Math.ceil(G.wrist! / 240)); expect(st.act).toBeNull(); h.close(); });
  test("with both hands gone it can only be walked away from", () => { const { me, h, b, st } = reach(); hit(b, "wristL", me, 1, blade.name); hit(b, "wristR", me, 1, blade.name); st.cool = 0; play(h, 20); expect(me.took).toBe(0); h.close(); });
  test("somebody held is up in the fist, near the wrist", () => { const { h, b, st } = reach(); play(h, 5, () => st.act?.kind === "hold"); play(h, 1.5); const at = fist(b, 0, big, V(0, 0, 0)); expect(at.y).toBeGreaterThan(8); expect(at.distanceTo(spotOf(b, "wristL"))).toBeLessThan(4); h.close(); });
});

describe("more than one of them", () => {
  test("they take turns at somebody: one blow, then a few seconds to breathe", () => {
    const me = stander(V(3, 10.6, 1.5)), h = open([me]), all = [V(0, 0, -15), V(22, 0, -16), V(-12, 0, -15)].map((at) => giant(h, "behemoth", at).st), began: number[] = []; let t = 0; const were = all.map(() => null as unknown);
    for (const st of all) st.cool = 0; play(h, 40, () => { t += STEP; all.forEach((st, i) => { if (st.act && st.act !== were[i] && st.act.kind !== "hold" && st.act.at.distanceTo(me.pos) < 1) began.push(t); were[i] = st.act; }); return false; });
    expect(began.length).toBeGreaterThan(2); for (let i = 1; i < began.length; i++) expect(began[i]! - began[i - 1]!).toBeGreaterThan(G.slam.wind + 4); h.close();
  });
});

describe("the small ones", () => {
  test("nobody is held up behind one that has stopped", () => {
    const me = stander(f.nav.footing(V(...base.keep), 6)), h = open([me]); giant(h, "behemoth", V(22, 0, -16)); const small = [21.5, 22.2, 22.9, 23.4].map((x) => h.raise("walker", h.nav.footing(V(x, 0, -21), 6))!), from = small.map((z) => z.pos.clone());
    play(h, 30); small.forEach((z, i) => expect(z.pos.distanceTo(from[i]!)).toBeGreaterThan(9)); h.close();
  });
});

describe("a hook in one", () => {
  test("it stays in the same place on a body that walks and turns", () => {
    const h = open([stander(V(0, 0, 40))]), { b } = giant(h, "behemoth", V(0, 0, -60)), start = b.pos.clone(), nape = spotOf(b, "nape"), end = V(0, 0, 0), carry = cling(b, big, nape); let off = 0; play(h, 8, () => { carry(end); off = Math.max(off, end.distanceTo(spotOf(b, "nape"))); return false; }); expect(b.pos.distanceTo(start)).toBeGreaterThan(8); expect(off).toBeLessThan(2.2); h.close();
  });
  test("the back of its neck is only there from behind", () => {
    const h = open([stander(V(0, 0, 40))]), { b } = giant(h, "behemoth", V(0, 0, -45)), nape = spotOf(b, "nape"), { fwd } = b.rig, from = (k: number) => { const a = nape.clone().addScaledVector(fwd, k), m = b.trace(a, nape.clone().addScaledVector(fwd, -k * 0.2), 0.1); return m && partHit(b, { zone: m.zone, point: m.point } as Hit); };
    expect(from(-12)).toBe("nape"); expect(from(12)).not.toBe("nape");
  });
  test("it comes down with it", () => { const me = stander(V(0, 0, 40)), h = open([me]), { b } = giant(h, "behemoth", V(0, 0, -45)), end = V(0, 0, 0), carry = cling(b, big, spotOf(b, "nape")); carry(end); const high = end.y; hit(b, "nape", me, blade.front, blade.name); play(h, 5); carry(end); expect(end.y).toBeLessThan(high * 0.7); h.close(); });
});

describe("in the way of the rest", () => {
  test("the horde goes round one that's standing there", () => {
    const h = open([stander(f.nav.footing(V(0, 0, 21), 6))]); for (let i = 0; i < h.wards.list.length; i++) h.wards.set(i, 0); giant(h, "behemoth", V(0, 0, -30)); const z = h.raise("walker", h.nav.footing(V(0, 0, -44), 6))!; play(h, 25, () => z.pos.z > -20); expect(z.pos.z).toBeGreaterThan(-20); h.close();
  });
  test("two never stand in one another", () => {
    const h = open([stander(f.nav.footing(V(0, 0, 57), 6))]), two = [0, 1].map((i) => { const b = h.raise("titan")!; standOf(b)!.lane = 0; standOf(b)!.off = 0; b.pos.set(0, 0, -60 - i * 6); return b; }); play(h, 60); expect(two[0]!.pos.distanceTo(two[1]!.pos)).toBeGreaterThan(1.8); h.close();
  });
  test("what stands in a giant's reach and can be broken is", () => { const h = open([stander(f.nav.footing(V(0, 0, 57), 6))]); h.wards.build(0, 1000); h.wards.set(0, 1000); giant(h).st.cool = 0; play(h, 30, () => h.wards.list[0]!.hp <= 0); expect(h.wards.list[0]!.hp).toBe(0); h.close(); });
});

describe("in a room", () => {
  const start = async (n: number) => {
    const camp = await field("drawbridge-camp"), ground: Ground = { def: await loadMap("drawbridge-camp"), collision: camp.world, nav: camp.nav, soldier }, room = new Room("t", ground, "normal", "live", async () => ground), people = Array.from({ length: n }, (_, i) => { const got: Down[] = [], g = room.join(`p${i}`, (m) => got.push(m)); return { g, got, of: <T extends Down["t"]>(t: T) => got.filter((m): m is Extract<Down, { t: T }> => m.t === t) }; });
    room.hear(people[0]!.g, { t: "rules", p: { game: "zombies", map: "drawbridge" } }); room.hear(people[0]!.g, { t: "start" }); for (const p of people) room.hear(p.g, { t: "spawn", p: [0, 0, 21] }); room.horde!.phase = { at: "rest", left: 1e6 };
    const wait = (s: number, until = () => false) => { for (let i = 0; i < s * TICKS; i++) { for (const g of room.people) g.heard = room.now; room.tick(1 / TICKS); if (until()) return; } }, b = room.horde!.raise("behemoth", V(0, 0, -15))!; b.yaw = 0; standOf(b)!.cool = standOf(b)!.clutch = 1e9; wait(0.2);
    /** What a screen sends: where the round went in and, since only it sees the limbs, which part that is. */
    const strike = (g: Guest, part: Part, gun: string, damage: number, far = 1) => { const p = b.pos.clone().setY(12), o = p.clone().add(V(0, 0, far)), d = V(0, 0, -1); if (gun === scout.name) room.hear(g, { t: "shot", o: o.toArray(), d: d.toArray(), speed: scout.velocity, w: scout.id, left: 9, drop: 0, quiet: false }); room.hear(g, readUp(JSON.stringify({ t: "hit", v: b.id, life: b.life, zone: "head", damage, gun, p: p.toArray(), n: d.toArray(), part }))!); }; return { room, people, wait, b, st: standOf(b)!, strike };
  };
  test("the room says what each is doing, and everybody's screen can be put to match", async () => {
    const { people: [a, c], wait, b, st } = await start(2); a!.g.pos.set(0, 0, -27); st.cool = st.clutch = 0; wait(1, () => st.act !== null); wait(0.3); const seen = [a, c].map((p) => p!.of("snap").at(-1)!.z!.big); expect(seen[0]).toEqual(seen[1]); expect(seen[0]![0]![0]).toBe(b.id);
    const h = open([]), mine = giant(h); unpack(mine.b, seen[1]![0]!); expect(mine.st.act).toMatchObject({ kind: "grab", who: a!.g.id, side: 0 }); expect(pack(b.id, mine.st).slice(0, 6)).toEqual(seen[1]![0]!.slice(0, 6)); h.close();
  });
  test("the room does the squeezing, and a friend's shots at the wrist end it for both screens", async () => {
    const { people: [a, c], wait, st, strike } = await start(2); a!.g.pos.set(0, 0, -27); st.cool = st.clutch = 0; wait(4, () => st.act?.kind === "hold"); expect(st.act?.who).toBe(a!.g.id); wait(1.2); expect(a!.g.hp).toBeLessThan(100); expect(a!.g.hp).toBeGreaterThan(0); c!.g.pos.set(4, 0, 2);
    for (let i = 0; i < 12 && st.act; i++) { strike(c!.g, "wristL", scout.name, 240); wait(0.6); } expect(st.act).toBeNull(); expect(st.wrists[0]).toBe(0); wait(0.1); for (const p of [a, c]) expect(p!.of("snap").at(-1)!.z!.big[0]![3]).toBe(0);
  });
  test("a screen tells the room which part it hit, and nothing else will do for one", async () => { const { b } = await start(1), h = open([]), mine = giant(h).b; const at = (part: Part) => partHit(mine, { zone: "head", point: spotOf(mine, part), dir: V(0, 0, -1), damage: 1, from: mine, weapon: "Scout", distance: 1, tags: noTags() }); expect(["nape", "kneeL", "wristR"].map((p) => at(p as Part))).toEqual(["nape", "kneeL", "wristR"]); expect(readUp(JSON.stringify({ t: "hit", v: b.id, life: 1, zone: "head", damage: 1, gun: "Scout", p: [0, 0, 0], n: [0, 0, 1], part: "elbow" }))).toBeNull(); h.close(); });
  test("shots at one knee add up in a room, and bring it down on what's under it", async () => {
    const { room, people: [a], wait, b, strike } = await start(1), z = room.horde!.raise("walker", room.horde!.nav.footing(V(1, 0, -30), 6))!; room.horde!.blind(z, 60); for (let i = 0; i < 20 && b.alive; i++) { strike(a!.g, "kneeL", scout.name, 240); wait(0.55); } expect(b.alive).toBe(false); expect(a!.of("kill").at(-1)).toBeDefined(); wait(G.sway + G.drop + 0.5); expect(z.alive).toBe(false);
  });
  test("you can cut yourself free, and the neck kill counts for whoever made it", async () => {
    const { people: [a, c], wait, b, st, strike } = await start(2); a!.g.pos.set(0, 0, -27); st.cool = st.clutch = 0; wait(4, () => st.act?.kind === "hold"); strike(a!.g, "wristL", blade.name, blade.front); expect(st.act).toBeNull(); expect(b.alive).toBe(true);
    const had = c!.g.kills; strike(c!.g, "nape", blade.name, blade.front); expect(b.alive).toBe(false); expect(c!.g.kills).toBe(had + 1); expect(a!.of("kill").length + c!.of("kill").length).toBeGreaterThan(0);
  });
});
