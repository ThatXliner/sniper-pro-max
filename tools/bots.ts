/** Plays long matches without a browser, to see how hard the bots are: bun tools/bots.ts [minutes] [map,map] [difficulty]. The person in it runs at the nearest enemy, dodges while aiming, needs about half a second to land a shot, reloads every seven, only notices what is in front of them until something close or a hit turns them round, and gets away from a frag it has had time to notice. SEED=1 plays the same matches every time. CAMP=1 has them hold the spot with the widest view instead, gun up, shooting at any shoulder that shows and ducking to reload or heal. */
import * as THREE from "three";
import { SEATS } from "../src/net/protocol";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import { segSeg, type Hit, type Person } from "../src/game/actor";
import { Squad, type Bot } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, HEAL, LEVELS, NADES, healed, type Difficulty, type NadeId, type Physics } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { Smoke } from "../src/game/smoke";
import { buildKit } from "../src/world/build";
import type { MapDef } from "../src/world/kit";
import { pick } from "./pick";

const [minutes = "20", only, level] = process.argv.slice(2), STEP = 1 / 60, CAMP = !!process.env.CAMP;
const seeded = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }

/** @param watch called after every tick, to count other things */
export function play(map: MapDef, world: Collision, nav: Nav, difficulty: Difficulty, secs: number, watch: (squad: Squad, dt: number) => void = () => {}, skill = DIFFICULTY[difficulty], lobby: ConstructorParameters<typeof Squad>[10] = [], physics: Physics = "core") {
  if (process.env.SEED) Math.random = seeded(+process.env.SEED);
  let hp = 100, hurtAt = -9, now = 0, deaths = 0, took = 0, back = 0, best = 0, run = 0, shots = 0, hits = 0, frags = 0, smokes = 0, blown = 0, left = 7, loaded = 0; const live = new Map<number, { at: THREE.Vector3; t: number }>(), smoke = new Smoke(world, Array.from({ length: 6 }, () => new THREE.Vector4())); const fell = { n: 0, silent: 0, strolling: 0, blind: 0 }, fired = new Set<string>(), knew = new Set<string>(), key = (b: Bot) => `${b.id}.${b.life}`;
  const pos = v(map.spawns[0][0]!), vel = new THREE.Vector3(), chest = (o: THREE.Vector3) => o.copy(pos).setY(pos.y + 1.25);
  const me = { id: 1, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos, vel, eye: (o: THREE.Vector3) => o.copy(pos).setY(pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest,
    trace: (a: THREE.Vector3, b: THREE.Vector3) => { const [d, t] = segSeg(a, b, pos.clone().setY(pos.y + 0.2), pos.clone().setY(pos.y + 1.65)); if (d > 0.25) return null; const point = a.clone().lerp(b, t), y = point.y - pos.y; return { zone: y > 1.48 ? "head" : y > 0.85 ? "torso" : "limb", t, point }; },
    hurt: (h: Hit) => { hp -= h.damage; took += h.damage; if (h.weapon === NADES.frag.name) blown++; else hits++; hurtAt = now; if (hp > 0 || !me.alive) return false; me.alive = false; deaths++; run = 0; back = now + 2; return true; } } as unknown as Person;
  const hooks = { shot: (b: Bot) => { if (b.target === me) { shots++; fired.add(key(b)); } }, arm() {}, step() {}, cue() {}, hit() {}, smoked: (a: THREE.Vector3, b: THREE.Vector3) => smoke.blocks(a, b),
    nade: (b: Bot, n: number, kind: NadeId, p: THREE.Vector3) => { if (kind === "smoke") smokes++; else frags++; if (kind !== "smoke" && b.team === 1) live.set(n, { at: p, t: now }); },
    burst: (b: Bot, n: number, kind: NadeId, at: THREE.Vector3, damage: number) => { live.delete(n); if (kind === "smoke") { smoke.add(at); return; } const d = Math.min(at.distanceTo(chest(new THREE.Vector3())), at.distanceTo(pos)), hurt = damage * Math.max(0, 1 - d / NADES.frag.radius); if (b.team === 1 && hurt > 1 && me.alive && world.clear(at.clone().setY(at.y + 0.3), me.eye(new THREE.Vector3()))) me.hurt({ zone: "torso", point: at, dir: at, damage: hurt, from: b, weapon: NADES.frag.name, distance: d, tags: null! }); } }, still = { impact() {}, trail() {} } as unknown as Fx;
  const bullets = new Bullets(world, still, () => [...squad.bots, me], () => v([0, -999, 0]), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), squad: Squad = new Squad(map, world, nav, skill, () => [me], bullets, hooks, () => new Bones(), [SEATS - 1, SEATS], "one side", lobby); squad.physics = physics;
  // a camper steps between the cover and the view of the post that looks at the most of theirs
  const eyeAt = (p: readonly number[]) => v(p).setY(p[1]! + 1.6), post = CAMP ? map.posts.filter((q) => q.team === 0).map((q) => ({ q, n: map.posts.filter((o) => o.team === 1 && v(o.peek).distanceTo(v(q.peek)) > 12 && world.clear(eyeAt(q.peek), eyeAt(o.peek))).length })).sort((a, b) => b.n - a.n)[0]!.q : null;
  const gaze = new THREE.Vector3(); if (post) { const far = map.posts.filter((o) => o.team === 1 && world.clear(eyeAt(post.peek), eyeAt(o.peek))); for (const o of far) gaze.add(v(o.peek)); gaze.divideScalar(far.length || 1); }
  let path: THREE.Vector3[] = [], at = 0, plan = 0, foe: Bot | null = null, aimed = 0, ready = 0, side = 1, flip = 0, yaw = 0; const off = (p: THREE.Vector3) => { const a = Math.atan2(-(p.x - pos.x), -(p.z - pos.z)) - yaw; return Math.atan2(Math.sin(a), Math.cos(a)); }, look = (p: THREE.Vector3) => { const a = off(p); yaw += Math.sign(a) * Math.min(Math.abs(a), 7 * STEP); }; const e = new THREE.Vector3(), h = new THREE.Vector3(), want = new THREE.Vector3();
  for (; now < secs; now += STEP) {
    squad.update(STEP); watch(squad, STEP); bullets.update(STEP); smoke.update(STEP); for (const b of squad.bots) if (b.alive && b.target === me) knew.add(key(b));
    if (!me.alive) { if (now > back) { const s = [...map.spawns[0]].sort((a, b) => Math.min(...squad.enemies.map((o) => o.pos.distanceTo(v(b)))) - Math.min(...squad.enemies.map((o) => o.pos.distanceTo(v(a)))))[0]!; pos.copy(v(post ? post.cover : s)); hp = 100; me.alive = true; path = []; } continue; }
    if (now - hurtAt > HEAL.after) hp = healed(hp, STEP, now - hurtAt); me.eye(e); const seen = squad.enemies.filter((b) => b.alive && (b === foe || Math.abs(off(b.pos)) < 1 || b.pos.distanceTo(pos) < 7 || now - hurtAt < 1.5) && !smoke.blocks(e, b.head(h)) && (world.clear(e, h) || (CAMP && (world.clear(e, b.rig.j.shL) || world.clear(e, b.rig.j.shR))))).sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos)); let speed = 7.2; want.set(0, 0, 0);
    if (!foe?.alive || !seen.includes(foe)) { foe = seen[0] ?? null; aimed = 0; }
    if (foe) {
      look(foe.pos); if (Math.abs(off(foe.pos)) < 0.15) aimed += STEP; if (now > flip) { side = -side; flip = now + 0.6; } const to = h.subVectors(foe.pos, pos).setY(0).normalize(); want.set(-to.z * side, 0, to.x * side); speed = 4.2; if (post) speed = 0;
      if (aimed > (CAMP ? 0.35 : 0.5) && now > ready && now > loaded) { ready = now + 1.3; aimed = 0.1; if (--left <= 0) { left = 7; loaded = now + 2.3; squad.reloading(me); } const p = foe.head(new THREE.Vector3()), dir = p.clone().sub(e).normalize(), tr = foe.brain.do; squad.heard(me, pos.clone(), dir, 40, 0.95);
        // somebody dodging is harder to hit than somebody walking a line, and the faster they cross in front of you the harder it gets
        const across = foe.vel.clone().addScaledVector(dir, -foe.vel.dot(dir)).length(); if (Math.random() < Math.min(5.3 / Math.max(5.3, across), 1) * (!world.clear(e, p) ? 0.35 : tr === "duel" || foe.move !== "ground" || foe.vel.length() > 6 || (foe.brain.do === "peek" && across > 2) ? 0.6 : 0.78)) { const b = foe as Bot, k = key(b); fell.n++; me.kills++; best = Math.max(best, ++run); if (!fired.has(k)) fell.silent++; if (!knew.has(k)) fell.blind++; if (b.brain.do === "travel" && !(b.brain as { bolt?: boolean }).bolt) fell.strolling++; b.hurt({ zone: "head", point: p, dir, damage: 999, from: me, weapon: "Intervention", distance: 30, tags: null! }); } }
    } else if (!post) {
      if (now > plan) { plan = now + 1; const near = squad.enemies.filter((b) => b.alive).sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos))[0]; path = near ? nav.path(pos, near.pos) ?? [] : []; at = 0; }
      while (path[at] && h.subVectors(path[at]!, pos).setY(0).length() < 0.5) at++; if (path[at]) want.subVectors(path[at]!, pos).setY(0).normalize();
    }
    if (post && !foe) look(gaze); else if (!foe && want.lengthSq()) look(h.copy(pos).add(want));
    if (post) { h.subVectors(v(now < loaded || hp < 50 ? post.cover : post.peek), pos).setY(0); speed = h.length() > 0.15 ? 5 : 0; want.copy(h).normalize(); }
    for (const f of live.values()) if (now - f.t > 1.4 && f.at.distanceTo(pos) < 7) { want.subVectors(pos, f.at).setY(0).normalize(); speed = 7.2; }
    vel.lerp(want.multiplyScalar(speed), 1 - Math.exp(-14 * STEP)); const next = h.copy(pos).addScaledVector(vel, STEP), y = nav.floor(next); if (y !== null) pos.set(next.x, y, next.z); else { const n = nav.nearest(pos); if (n >= 0) pos.set(nav.x[n]!, nav.y[n]!, nav.z[n]!); vel.set(0, 0, 0); side = -side; plan = 0; }
  }
  const m = secs / 60, pc = (n: number) => `${Math.round((100 * n) / fell.n)}%`;
  return { map: map.id, difficulty, "kills/min": +(me.kills / m).toFixed(1), "deaths per 100 kills": Math.round((100 * deaths) / me.kills), "best streak": best, "damage/min": Math.round(took / m), "their shots/min": Math.round(shots / m), "that hit": `${Math.round((100 * hits) / shots)}%`, "frags/min": +(frags / m).toFixed(1), "smokes/min": +(smokes / m).toFixed(1), "frags that hurt": blown, "never saw you": pc(fell.blind), "never fired": pc(fell.silent), "walking along": pc(fell.strolling) };
}
if (import.meta.main) { const rows = []; for (const map of await pick(only)) { const world = new Collision(buildKit(map).soup), nav = new Nav(world, map); for (const d of LEVELS) if (!level || level === d) rows.push(play(map, world, nav, d, +minutes * 60)); }
console.table(rows); }
