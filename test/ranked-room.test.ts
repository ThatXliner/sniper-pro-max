import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Bones, Room, type Ground, type Guest, type Rate } from "../server/room";
import { Bot, animate } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { noTags, type Hit } from "../src/game/actor";
import type { Fx } from "../src/game/fx";
import { needed } from "../src/game/bullets";
import { Collision } from "../src/engine/world";
import { GUNS, KNIVES, NADES, RIFLES, fade } from "../src/game/config";
import { Nav } from "../src/game/nav";
import { AGAIN, BREAK, QUIET, RULES, TICKS, type Down, type V } from "../src/net/protocol";
import { buildKit, loadMap } from "../src/world/build";
import { WALL } from "../src/game/wall";

setDefaultTimeout(60_000);
let ground: Ground;
beforeAll(async () => {
  const def = await loadMap("souk"), collision = new Collision(buildKit(def).soup), soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene;
  ground = { def, collision, nav: new Nav(collision, def), soldier };
});
const run = (room: Room, seconds: number) => { for (let i = 0; i < seconds * TICKS; i++) room.tick(1 / TICKS); };
/** Time passing with these still sending where they stand, as a browser does. */
const play = (room: Room, seconds: number, ...who: Seat[]) => { for (let i = 0; i < seconds; i++) { for (const s of who) room.hear(s.g, { t: "me", p: [s.g.pos.x, s.g.pos.y, s.g.pos.z], v: [0, 0, 0], yaw: 0, pitch: 0, tall: 1.78, aim: 0, air: false, notice: 0 }); run(room, 1); } };
const rated = (r: number) => ({ r, rd: 200, wins: 1, losses: 0, change: 10 });
/** A ranked room for accounts 1 and 2, and a record of how it was settled. */
function table() {
  const settled: [number, number][] = [], rate: Rate = (w, l) => { settled.push([w, l]); return { winner: { ...rated(1510), change: 10 }, loser: { ...rated(1490), change: -10, wins: 0, losses: 1 } }; }, room = new Room("t", ground, "ducks", "ranked"); room.reserve([1, 2], rate);
  return { room, settled };
}
const sit = (room: Room, user: number) => { const got: Down[] = [], g = room.arrive(user, `u${user}`, (m) => got.push(m))!; return { g, got, last: <T extends Down["t"]>(t: T) => got.findLast((m): m is Extract<Down, { t: T }> => m.t === t), seen: (t: Down["t"]) => got.filter((m) => m.t === t).length }; };
type Seat = ReturnType<typeof sit>;
const spot = (g: Guest): V => ground.def.spawns[g.team][0]!;
/** Both on the field at their own spawns. */
function start() { const t = table(), a = sit(t.room, 1), b = sit(t.room, 2); for (const s of [a, b]) t.room.hear(s.g, { t: "spawn", p: spot(s.g) }); return { ...t, a, b }; }
/** Puts somebody exactly there, as if they had walked. */
const put = (room: Room, g: Guest, p: V) => { g.pos.set(...p); g.ledger.clear(room.now, p, 1.78); };
const eye = (p: V): V => [p[0], p[1] + 1.62, p[2]], chest = (p: V): V => [p[0], p[1] + 1.17, p[2]];
/** Two people with a clear line between them, about `metres` apart, found on the map. */
function pair(metres: number, blocked = false): [V, V] {
  const base = spot({ team: 0 } as Guest);
  for (let a = 0; a < 360; a += 5) for (let dy = 0; dy < 40; dy += 4) {
    const r = (a * Math.PI) / 180, p: V = [base[0], base[1] + dy, base[2]], q: V = [p[0] + Math.cos(r) * metres, p[1], p[2] + Math.sin(r) * metres], clear = ground.collision.clear(new THREE.Vector3(...eye(p)), new THREE.Vector3(...chest(q)));
    if (clear !== blocked && (!blocked || needed(ground.collision, new THREE.Vector3(...eye(p)), new THREE.Vector3(...chest(q)), rifle) > rifle.power * 2)) return [p, q];
  }
  throw new Error("no such pair on this map");
}
const rifle = RIFLES.find((r) => r.id === "ak47")!, sharp = RIFLES[0]!;
const dir = (from: V, to: V): V => { const d = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)).normalize(); return [d.x, d.y, d.z]; };
/** The shooter fires at the other's chest. Returns what the shot said, to build a hit from. */
function fire(room: Room, by: Seat, from: V, at: V, gun = rifle) { const o = eye(from), c = chest(at); room.hear(by.g, { t: "shot", o, d: dir(o, c), speed: gun.velocity, w: gun.id, left: 5, drop: gun.drop, quiet: false }); return { o, c }; }
const hit = (room: Room, by: Seat, to: Seat, c: V, over = {}) => room.hear(by.g, { t: "hit", v: to.g.id, life: to.g.life, zone: "torso", damage: 999, gun: rifle.name, p: c, n: [0, 0, 1], ...over });
const hurt = (s: Seat) => s.last("hurt");

describe("a headless bot match", () => {
  test("both levels play a ranked duel with no connected guests", () => {
    const room = Room.botMatch(ground, ["ducks", "promax"]);
    run(room, 0.1);
    expect(room.people).toHaveLength(0);
    expect(room.squad.bots.map((b) => [b.team, b.skill.shoots, b.stands, b.alive])).toEqual([
      [1, true, true, true],
      [0, false, true, true],
    ]);
    expect(room.clock).toBeCloseTo(0.1);

    room.clock = RULES.ranked.limit;
    run(room, 0.1);
    expect(room.done).toBe(false);
    room.score = [0, 1];
    run(room, 0.1);
    expect(room.done).toBe(true);
  });

  test("seven kills settle the match before time runs out", () => {
    const room = Room.botMatch(ground, ["normal", "chill"]);
    room.score = [RULES.ranked.goal, 0];
    run(room, 0.1);
    expect(room.done).toBe(true);
    expect(room.clock).toBe(1 / TICKS);
  });
});

describe("a ranked match", () => {
  test("only the two it's for get in, and nobody takes a bot's seat because there are none", () => {
    const { room } = table(), a = sit(room, 1); expect(room.arrive(3, "x", () => {})).toBeNull(); expect(room.squad.bots.length).toBe(0); expect(room.full).toBe(false);
    const b = sit(room, 2); expect(room.full).toBe(true); expect(a.g.team).not.toBe(b.g.team); expect(room.arrive(1, "x", () => {})).not.toBeNull(); expect(room.people.length).toBe(2); expect(room.squad.bots.length).toBe(0);
    expect(a.last("welcome")!.seats.every((s) => s.real)).toBe(true);
  });
  test("it begins from nothing when the second one arrives, and not before", () => {
    const { room } = table(), a = sit(room, 1); run(room, 3); expect(room.clock).toBe(0); room.hear(a.g, { t: "spawn", p: spot(a.g) });
    const b = sit(room, 2); expect(a.seen("round")).toBe(1); expect(a.seen("away")).toBe(1); expect(a.g.alive).toBe(false); expect(b.g.alive).toBe(false); run(room, 1); expect(room.clock).toBeGreaterThan(0.9);
  });
  test("first to seven takes it, the rating is settled once, and nothing more is played", () => {
    const { room, a, b, settled } = start(), [p, q] = pair(8); put(room, a.g, p); put(room, b.g, q);
    for (let i = 0; i < RULES.ranked.goal; i++) {
      expect(a.last("over")).toBeUndefined(); run(room, 0.5); if (i) { play(room, 5, a); put(room, a.g, p); room.hear(b.g, { t: "spawn", p: spot(b.g) }); put(room, b.g, q); }
      const { c } = fire(room, a, p, q, sharp); room.hear(a.g, { t: "hit", v: b.g.id, life: b.g.life, zone: "head", damage: 999, gun: sharp.name, p: [c[0], c[1] + 0.5, c[2]], n: [0, 0, 1] });
    }
    expect(a.last("over")!.score[a.g.team]).toBe(RULES.ranked.goal); expect(settled).toEqual([[1, 2]]); expect(a.last("rated")).toMatchObject({ won: true, change: 10, why: "score" }); expect(b.last("rated")).toMatchObject({ won: false, change: -10 });
    // rated comes before over, so a result screen always has it
    expect(a.got.findIndex((m) => m.t === "rated")).toBeLessThan(a.got.findIndex((m) => m.t === "over"));
    run(room, BREAK + 2); expect(a.seen("round")).toBe(1); expect(room.score[a.g.team]).toBe(RULES.ranked.goal); expect(settled.length).toBe(1);
  });
  test("when time runs out whoever is ahead wins, and a tie plays on to the next kill", () => {
    const { room, a, b, settled } = start(), [p, q] = pair(8); put(room, a.g, p); put(room, b.g, q);
    room.clock = RULES.ranked.limit; run(room, 0.5); expect(a.last("over")).toBeUndefined(); expect(settled).toEqual([]);
    const { c } = fire(room, b, q, p, sharp); hit(room, b, a, c, { zone: "head", gun: sharp.name, p: [c[0], c[1] + 0.5, c[2]] }); expect(settled).toEqual([[2, 1]]); expect(b.last("rated")!.won).toBe(true);
    const t = start(), [r, s] = pair(8); put(t.room, t.a.g, r); put(t.room, t.b.g, s); const f = fire(t.room, t.a, r, s, sharp); hit(t.room, t.a, t.b, f.c, { zone: "head", gun: sharp.name, p: [f.c[0], f.c[1] + 0.5, f.c[2]] }); expect(t.room.score[t.a.g.team]).toBe(1);
    // one up with a minute to go is a win at the whistle
    t.room.clock = RULES.ranked.limit; run(t.room, 0.1); expect(t.settled).toEqual([[1, 2]]);
  });
  test("when nobody fires for a while you both get a look", () => {
    const { room, a, b } = start(); play(room, QUIET + 1, a, b); expect([a.seen("ping"), b.seen("ping")]).toEqual([1, 1]); play(room, AGAIN, a, b); expect(a.seen("ping")).toBe(2);
  });

  test("somebody who drops out has twenty seconds to come back, and keeps the match if they do", () => {
    const { room, a, b, settled } = start(); run(room, 1); room.leave(b.g); expect(room.people.length).toBe(2); play(room, 15, a); expect(settled).toEqual([]); expect(b.g.alive).toBe(false);
    const back = sit(room, 2); expect(back.g).toBe(b.g); expect(back.last("welcome")!.id).toBe(b.g.id); expect(back.seen("away")).toBe(1); expect(a.last("seats")).toBeDefined(); play(room, 40, a, back); expect(settled).toEqual([]); expect(room.done).toBe(false);
  });
  test("after twenty seconds it counts as a loss", () => {
    const { room, a, b, settled } = start(); run(room, 1); room.leave(b.g); play(room, 19, a); expect(settled).toEqual([]); play(room, 2, a);
    expect(settled).toEqual([[1, 2]]); expect(a.last("rated")).toMatchObject({ won: true, why: "forfeit" }); expect(a.last("over")).toBeDefined(); expect(room.arrive(2, "u2", () => {})).toBeNull();
    room.leave(a.g); expect(room.people.length).toBe(0); expect(room.dead).toBe(true);
  });
  test("going quiet with the connection open is leaving too", () => { const { room, a, settled } = start(); for (let i = 0; i < 30; i++) { run(room, 1); room.hear(a.g, { t: "me", p: spot(a.g), v: [0, 0, 0], yaw: 0, pitch: 0, tall: 1.78, aim: 0, air: false, notice: 0 }); } expect(settled).toEqual([[1, 2]]); });
  test("staying dead is no way to sit on a lead: twenty seconds, whatever your screen says", () => { const { room, a, b, settled } = start(); room.score[a.g.team] = 3; b.g.alive = true; a.g.alive = false; a.g.diedAt = room.now; for (let i = 0; i < 19; i++) { run(room, 1); room.hear(a.g, { t: "here" }); room.hear(b.g, { t: "me", p: spot(b.g), v: [0, 0, 0], yaw: 0, pitch: 0, tall: 1.78, aim: 0, air: false, notice: 0 }); } expect(settled.length).toBe(0); run(room, 2); expect(settled).toEqual([[2, 1]]); });
  test("a match one never turns up for is theirs to win after a minute", () => {
    const { room, settled } = table(), a = sit(room, 1); run(room, 50); expect(settled).toEqual([]); run(room, 12); expect(settled).toEqual([[1, 2]]); expect(a.last("rated")!.won).toBe(true);
    const none = table(); run(none.room, 70); expect(none.settled).toEqual([]); expect(none.room.dead).toBe(true);
  });
});

describe("the room checks what it's told in a ranked match", () => {
  const fresh = (metres = 20) => { const t = start(), [p, q] = pair(metres); put(t.room, t.a.g, p); put(t.room, t.b.g, q); run(t.room, 0.1); return { ...t, p, q }; };
  test("a hit that matches a shot goes in, and does what the gun does whatever it claimed", () => {
    const { room, a, b, p, q } = fresh(30), { c } = fire(room, a, p, q); hit(room, a, b, c); expect(hurt(b)!.damage).toBeCloseTo(rifle.damage.torso * fade(rifle, new THREE.Vector3(...eye(p)).distanceTo(new THREE.Vector3(...c))), 1); expect(b.g.hp).toBeLessThan(100); expect(b.g.hp).toBeGreaterThan(0);
  });
  test("one shot accounts for a hit or two and no more", () => {
    const { room, a, b, p, q } = fresh(), { c } = fire(room, a, p, q); for (let i = 0; i < 6; i++) hit(room, a, b, c); expect(b.got.filter((m) => m.t === "hurt").length).toBe(3);
  });
  test("a hit with no shot behind it, or another gun's, is dropped", () => {
    const { room, a, b, p, q } = fresh(); hit(room, a, b, chest(q)); expect(b.g.hp).toBe(100);
    const { c } = fire(room, a, p, q); hit(room, a, b, c, { gun: sharp.name }); hit(room, a, b, c, { gun: KNIVES[0]!.name, zone: "torso" }); expect(b.g.hp).toBe(100); hit(room, a, b, c); expect(b.g.hp).toBeLessThan(100);
  });
  test("a hit nowhere near the other player is dropped", () => {
    const { room, a, b, p, q } = fresh(), { c } = fire(room, a, p, q); hit(room, a, b, [c[0] + 12, c[1], c[2]]); hit(room, a, b, [c[0], c[1] + 9, c[2]]); expect(b.g.hp).toBe(100);
  });
  test("a shot that wasn't aimed that way, or from where its owner wasn't, never hit", () => {
    const { room, a, b, p, q } = fresh(), o = eye(p), c = chest(q), off = new THREE.Vector3(...dir(o, c)).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.5).toArray() as V;
    room.hear(a.g, { t: "shot", o, d: off, speed: rifle.velocity, w: rifle.id, left: 5, drop: rifle.drop, quiet: false }); hit(room, a, b, c); expect(b.g.hp).toBe(100);
    const far = new THREE.Vector3(...o).add(new THREE.Vector3(...dir(o, c)).multiplyScalar(-30)).toArray() as V; run(room, 1); room.hear(a.g, { t: "shot", o: far, d: dir(far, c), speed: rifle.velocity, w: rifle.id, left: 5, drop: rifle.drop, quiet: false }); hit(room, a, b, c); expect(b.g.hp).toBe(100);
  });
  test("a hit through a wall dropped, where no gun here could have", () => {
    const [p, q] = pair(20, true), t = start(); put(t.room, t.a.g, p); put(t.room, t.b.g, q); run(t.room, 0.1); const { c } = fire(t.room, t.a, p, q); expect(t.b.got.filter((m) => m.t === "shot").length).toBe(1);
    hit(t.room, t.a, t.b, c); expect(t.b.g.hp).toBe(100);
  });
  test("a hit through Wall's own ice goes in, and one from the other side of it is dropped", () => {
    const { room, a, b, p, q } = fresh(8), mid = new THREE.Vector3(...p).lerp(new THREE.Vector3(...q), 0.5), yaw = Math.atan2(-(q[0] - p[0]), -(q[2] - p[2]));
    room.hear(a.g, { t: "wall", n: 1, p: [mid.x, mid.y, mid.z], yaw }); expect(b.last("wall")).toMatchObject({ id: a.g.id, n: 1 }); run(room, WALL.rise + 0.1);
    const back = fire(room, b, q, p); hit(room, b, a, back.c); expect(a.g.hp).toBe(100);
    const { c } = fire(room, a, p, q); hit(room, a, b, c); expect(b.g.hp).toBeLessThan(100);
  });
  test("a hit that comes long after its shot is dropped", () => {
    const { room, a, b, p, q } = fresh(150), { c } = fire(room, a, p, q); run(room, 8); hit(room, a, b, c); expect(b.g.hp).toBe(100);
  });
  test("a gun fires no faster than it cycles", () => {
    const { room, a, b, p, q } = fresh(), bolt = RIFLES.find((r) => r.action === "bolt")!; let heard = 0; for (let i = 0; i < 10; i++) { fire(room, a, p, q, bolt); run(room, 0.05); } heard = b.got.filter((m) => m.t === "shot").length; expect(heard).toBeGreaterThan(0); expect(heard).toBeLessThan(4);
    run(room, bolt.cycle + 0.5); const n = b.got.filter((m) => m.t === "shot").length; fire(room, a, p, q, bolt); expect(b.got.filter((m) => m.t === "shot").length).toBe(n + 1);
  });
  test("a knife works at arm's length and no farther", () => {
    const near = fresh(1.2), k = KNIVES[0]!, stab = (f: ReturnType<typeof fresh>) => f.room.hear(f.a.g, { t: "hit", v: f.b.g.id, life: f.b.g.life, zone: "torso", damage: 999, gun: k.name, p: chest(f.q), n: [0, 0, 1] });
    stab(near); expect(near.b.g.hp).toBeLessThan(100); const far = fresh(25); stab(far); expect(far.b.g.hp).toBe(100);
  });
  test("a grenade hurts those it reaches after it went off, and nobody it doesn't", () => {
    const f = fresh(20), n = NADES.frag, boom = (f2: typeof f, at: V) => f2.room.hear(f2.a.g, { t: "burst", n: 1, kind: "frag", p: at, cooked: 0 }), blast = (f2: typeof f) => f2.room.hear(f2.a.g, { t: "hit", v: f2.b.g.id, life: f2.b.g.life, zone: "torso", damage: 999, gun: n.name, p: chest(f2.q), n: [0, 1, 0] });
    blast(f); expect(f.b.g.hp).toBe(100); const d = dir(f.q, f.p); boom(f, [f.q[0] + d[0] * 6, f.q[1] + 0.2 + d[1] * 6, f.q[2] + d[2] * 6]); blast(f); expect(f.b.g.hp).toBeLessThan(100); expect(f.b.g.hp).toBeGreaterThan(0);
    const g = fresh(30); boom(g, g.p); blast(g); expect(g.b.g.hp).toBe(100);
  });
  test("asking to respawn gives the other side a point, and you wait like anybody else", () => {
    const { room, a, b } = fresh(), had = room.score[b.g.team]; room.hear(a.g, { t: "away" }); room.hear(a.g, { t: "respawn" }); expect(room.score[b.g.team]).toBe(had + 1); expect(a.g.deaths).toBe(1); expect(b.g.kills).toBe(0);
    room.hear(a.g, { t: "spawn", p: spot(a.g) }); expect(a.g.alive).toBe(false);
  });
  test("you can only be hurt by your own blast, since nobody else is there", () => {
    const { room, a, b } = fresh(); room.hear(b.g, { t: "ouch", from: a.g.id, damage: 50, gun: "Frag", head: false, dead: false }); expect(b.g.hp).toBe(100); room.hear(b.g, { t: "ouch", from: b.g.id, damage: 50, gun: "Frag", head: false, dead: true }); expect(b.g.alive).toBe(true);
    room.hear(b.g, { t: "burst", n: 1, kind: "frag", p: [0, 0, 0], cooked: 0 }); room.hear(b.g, { t: "ouch", from: b.g.id, damage: 50, gun: "Frag", head: false, dead: false }); expect(b.g.hp).toBe(50);
  });
  test("nobody outruns a spawn, and nobody spawns where a spawn isn't", () => {
    const { room, a } = fresh(), now = (p: V) => room.hear(a.g, { t: "me", p, v: [0, 0, 0], yaw: 0, pitch: 0, tall: 1.78, aim: 0, air: false, notice: 0 }), at = a.g.pos.clone();
    now([at.x + 0.2, at.y, at.z]); expect(a.g.pos.x).toBeCloseTo(at.x + 0.2, 5); now([at.x + 150, at.y, at.z]); expect(a.g.pos.x).toBeCloseTo(at.x + 0.2, 5);
    // a mile in a few seconds is a teleport, and a teleport is only ever let through once, after it's said so
    run(room, 2); now([at.x + 90, at.y, at.z]); expect(a.g.pos.x).toBeCloseTo(at.x + 0.2, 5); room.hear(a.g, { t: "fade" }); run(room, 1); now([at.x + 28, at.y, at.z]); expect(a.g.pos.x).toBeCloseTo(at.x + 28, 5);
    room.hear(a.g, { t: "away" }); room.hear(a.g, { t: "spawn", p: [9999, 0, 0] }); expect(a.g.alive).toBe(false); room.hear(a.g, { t: "spawn", p: spot(a.g) }); expect(a.g.alive).toBe(true);
  });
  test("an ordinary run stays well inside what's allowed", () => {
    const { room, a } = fresh(), at = a.g.pos.clone(); for (let i = 1; i <= 90; i++) { run(room, 1 / 30); room.hear(a.g, { t: "me", p: [at.x + i * (15 / 30), at.y, at.z], v: [15, 0, 0], yaw: 0, pitch: 0, tall: 1.78, aim: 0, air: false, notice: 0 }); } expect(a.g.pos.x).toBeCloseTo(at.x + 45, 3);
  });
});

describe("what a shooter's own screen works out is what the room accepts", () => {
  // the real bullets, on the real map, against a real body, with the hit sent the way the browser sends it
  const still = new Proxy({}, { get: (_, k) => (k === "seen" || k === "water" ? null : () => {}) }) as unknown as Fx;
  function shoot(gun: (typeof GUNS)[number], metres: number, blocked = false) {
    const t = start(), [p, q] = pair(metres, blocked); put(t.room, t.a.g, p); put(t.room, t.b.g, q); run(t.room, 0.2);
    const foe = new Bot(7, "foe", 1, new Bones(ground.soldier)); foe.pos.set(...q); foe.alive = true; animate(foe, 0.016, () => {});
    const claims: Hit[] = [], bullets = new Bullets(ground.collision, still, () => [foe], () => new THREE.Vector3(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
    foe.hurt = (h) => { claims.push(h); return false; };
    const o = new THREE.Vector3(...eye(p)), c = new THREE.Vector3(...chest(q)), flight = o.distanceTo(c) / gun.velocity, d = c.clone().sub(o).add(new THREE.Vector3(0, (gun.drop * flight * flight) / 2, 0)).normalize();
    bullets.fire({ origin: o, muzzle: o, dir: d, speed: gun.velocity, power: gun.power, from: t.a.g, gun, slack: 0, tags: noTags(), color: 0xffffff, drop: gun.drop, rifle: true });
    const r3 = (n: number) => Math.round(n * 1000) / 1000, vec = (v: THREE.Vector3): V => [r3(v.x), r3(v.y), r3(v.z)]; t.room.hear(t.a.g, { t: "shot", o: vec(o), d: vec(d), speed: gun.velocity, w: gun.id, left: 5, drop: gun.drop, quiet: false });
    let seen = 0; for (let i = 0; i < 360 && !claims.length; i++) { bullets.update(1 / 60); seen = i / 60; }
    return { ...t, claims, seen, p, q };
  }
  test("every gun, near and far, hits and is believed, and the room does what its own screen did", () => {
    const wrong: string[] = []; let hits = 0;
    for (const gun of GUNS) for (const metres of [8, 45, 110]) {
      if (gun.throws?.what === "firework") continue;
      const f = shoot(gun, metres); if (!f.claims.length) continue; hits++;
      const [h] = f.claims; run(f.room, f.seen); const r3 = (n: number) => Math.round(n * 1000) / 1000;
      f.room.hear(f.a.g, { t: "hit", v: f.b.g.id, life: f.b.g.life, zone: h!.zone, damage: Math.round(h!.damage * 100) / 100, gun: h!.weapon, p: [r3(h!.point.x), r3(h!.point.y), r3(h!.point.z)], n: [0, 0, 1] });
      const took = f.b.last("hurt")?.damage; if (took === undefined) { wrong.push(`${gun.id} at ${metres} m was dropped`); continue; }
      const same = gun.pellets || gun.bead ? took <= h!.damage + 0.5 : Math.abs(took - h!.damage) <= 0.02 * h!.damage + 0.5; if (!same) wrong.push(`${gun.id} at ${metres} m did ${took} here and ${h!.damage} there`);
    }
    expect(hits).toBeGreaterThan(GUNS.length); expect(wrong).toEqual([]);
  });
});
