/** Plays long matches without a browser, to see how hard the bots are: bun tools/bots.ts [minutes] [map] [difficulty]. The person in it runs at the nearest enemy, dodges while aiming, and needs about half a second to land a shot. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import { segSeg, type Hit, type Person } from "../src/game/actor";
import { Squad, type Bot } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, type Difficulty } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { MAPS, buildKit } from "../src/world/build";

const [minutes = "20", only, level] = process.argv.slice(2), STEP = 1 / 60;
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }

function play(map: (typeof MAPS)[number], world: Collision, nav: Nav, difficulty: Difficulty, secs: number) {
  let hp = 100, hurtAt = -9, now = 0, deaths = 0, took = 0, back = 0, best = 0, run = 0, shots = 0, hits = 0; const fell = { n: 0, silent: 0, strolling: 0, blind: 0 }, fired = new Set<string>(), knew = new Set<string>(), key = (b: Bot) => `${b.id}.${b.life}`;
  const pos = v(map.spawns[0][0]!), vel = new THREE.Vector3(), chest = (o: THREE.Vector3) => o.copy(pos).setY(pos.y + 1.25);
  const me = { id: 1, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos, vel, eye: (o: THREE.Vector3) => o.copy(pos).setY(pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest,
    trace: (a: THREE.Vector3, b: THREE.Vector3) => { const [d, t] = segSeg(a, b, pos.clone().setY(pos.y + 0.2), pos.clone().setY(pos.y + 1.65)); if (d > 0.25) return null; const point = a.clone().lerp(b, t), y = point.y - pos.y; return { zone: y > 1.48 ? "head" : y > 0.85 ? "torso" : "limb", t, point }; },
    hurt: (h: Hit) => { hp -= h.damage; took += h.damage; hits++; hurtAt = now; if (hp > 0 || !me.alive) return false; me.alive = false; deaths++; run = 0; back = now + 2; return true; } } as unknown as Person;
  const hooks = { shot: (b: Bot) => { if (b.target === me) { shots++; fired.add(key(b)); } }, arm() {}, nade() {}, burst() {}, glint() {}, step() {}, smoked: () => false }, still = { impact() {}, trail() {} } as unknown as Fx;
  const bullets = new Bullets(world, still, () => [...squad.bots, me], () => v([0, -999, 0]), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), squad: Squad = new Squad(map, world, nav, DIFFICULTY[difficulty], () => [me], bullets, hooks, () => new Bones(), [7, DIFFICULTY[difficulty].enemies]);
  let path: THREE.Vector3[] = [], at = 0, plan = 0, foe: Bot | null = null, aimed = 0, ready = 0, side = 1, flip = 0; const e = new THREE.Vector3(), h = new THREE.Vector3(), want = new THREE.Vector3();
  for (; now < secs; now += STEP) {
    squad.update(STEP); bullets.update(STEP); for (const b of squad.bots) if (b.alive && b.target === me) knew.add(key(b));
    if (!me.alive) { if (now > back) { const s = [...map.spawns[0]].sort((a, b) => Math.min(...squad.enemies.map((o) => o.pos.distanceTo(v(b)))) - Math.min(...squad.enemies.map((o) => o.pos.distanceTo(v(a)))))[0]!; pos.copy(v(s)); hp = 100; me.alive = true; path = []; } continue; }
    if (now - hurtAt > 2.6) hp = Math.min(100, hp + 48 * STEP); me.eye(e); const seen = squad.enemies.filter((b) => b.alive && world.clear(e, b.head(h))).sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos)); let speed = 7.2; want.set(0, 0, 0);
    if (!foe?.alive || !seen.includes(foe)) { foe = seen[0] ?? null; aimed = 0; }
    if (foe) {
      aimed += STEP; if (now > flip) { side = -side; flip = now + 0.6; } const to = h.subVectors(foe.pos, pos).setY(0).normalize(); want.set(-to.z * side, 0, to.x * side); speed = 4.2;
      if (aimed > 0.5 && now > ready) { ready = now + 1.3; aimed = 0.1; const p = foe.head(new THREE.Vector3()), dir = p.clone().sub(e).normalize(), tr = foe.brain.do; squad.heard(me, pos.clone(), dir, false);
        // somebody dodging is harder to hit than somebody walking a line
        if (Math.random() < (tr === "duel" ? 0.6 : 0.78)) { const b = foe as Bot, k = key(b); fell.n++; me.kills++; best = Math.max(best, ++run); if (!fired.has(k)) fell.silent++; if (!knew.has(k)) fell.blind++; if (b.brain.do === "travel" && !(b.brain as { bolt?: boolean }).bolt) fell.strolling++; b.hurt({ zone: "head", point: p, dir, damage: 999, from: me, weapon: "Intervention", distance: 30, tags: null! }); } }
    } else {
      if (now > plan) { plan = now + 1; const near = squad.enemies.filter((b) => b.alive).sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos))[0]; path = near ? nav.path(pos, near.pos) ?? [] : []; at = 0; }
      while (path[at] && h.subVectors(path[at]!, pos).setY(0).length() < 0.5) at++; if (path[at]) want.subVectors(path[at]!, pos).setY(0).normalize();
    }
    vel.lerp(want.multiplyScalar(speed), 1 - Math.exp(-14 * STEP)); const next = h.copy(pos).addScaledVector(vel, STEP), y = nav.floor(next); if (y !== null) pos.set(next.x, y, next.z); else { const n = nav.nearest(pos); if (n >= 0) pos.set(nav.x[n]!, nav.y[n]!, nav.z[n]!); vel.set(0, 0, 0); side = -side; plan = 0; }
  }
  const m = secs / 60, pc = (n: number) => `${Math.round((100 * n) / fell.n)}%`;
  return { map: map.id, difficulty, "kills/min": +(me.kills / m).toFixed(1), "deaths per 100 kills": Math.round((100 * deaths) / me.kills), "best streak": best, "damage/min": Math.round(took / m), "their shots/min": Math.round(shots / m), "that hit": `${Math.round((100 * hits) / shots)}%`, "never saw you": pc(fell.blind), "never fired": pc(fell.silent), "walking along": pc(fell.strolling) };
}
const rows = []; for (const map of MAPS) { if (only && only !== "all" && !only.split(",").includes(map.id)) continue; const world = new Collision(buildKit(map).soup), nav = new Nav(world, v(map.bounds.min), v(map.bounds.max)); for (const d of ["chill", "normal", "sharp"] as const) if (!level || level === d) rows.push(play(map, world, nav, d, +minutes * 60)); }
console.table(rows);
