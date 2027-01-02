/** A scripted camper with a Barrett on one perch, the marksman spot that sees most of the map: bun tools/camper.ts [levels] [maps] [seconds]. It looks one way, out over what it sees most of, and shoots any bot inside 50° of that it has had in view for 0.6 s and a second more for every 60 m, a round every 2 s at most, and goes back to the perch 6 s after it dies. Per level: its kills before its first death, kills per death, the streak it is on when a round first comes its way each life (median), the share of bot lives, once it has three kills, that did something about the perch: went round to it, held it from cover, or put smoke down, and, once a second from its first kill on while it's up there, how far off where it is the bots' side thinks it is (median), and the share of the time they think it's anywhere. UNSEEN=1 hides it from their eyes, so all they have to go on is what they hear and where their dead fell. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import { segSeg, type Actor, type Hit, type Person } from "../src/game/actor";
import { Squad, type Bot, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, GROWN, RIFLES, earshot, seasoned, type Difficulty } from "../src/game/config";
import { Credit } from "../src/game/credit";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { buildKit } from "../src/world/build";
import { pick } from "./pick";

const [levels = "chill,normal,normal30,sharp,sweaty", only = "boxcanyon,souk,killhouse", seconds = "240"] = process.argv.slice(2), STEP = 1 / 40, UNSEEN = !!process.env.UNSEEN, GUN = RIFLES.find((r) => r.id === "barrett")!, CYCLE = 2, BACK = 6, VIEW = THREE.MathUtils.degToRad(50);
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
const rows: Record<string, unknown>[] = [];
const median = (xs: number[]) => { if (!xs.length) return "-"; const s = [...xs].sort((a, b) => a - b), m = s[Math.floor(s.length / 2)]!; return m === Infinity ? "never" : m; };
for (const map of await pick(only)) {
  const world = new Collision(buildKit(map).soup), nav = new Nav(world, map), at = (i: number) => v(nav.x[i]!, nav.y[i]!, nav.z[i]!), theirs = map.spawns[1].map((s) => v(...s));
  // the perch: one of the map's own marksman spots where it has them, off their spawn, high up, and seeing the most floor
  const floor: THREE.Vector3[] = []; for (let i = 0; i < nav.x.length; i += 23) floor.push(at(i));
  let perch = at(0), best = -Infinity; const low = Math.min(...floor.map((p) => p.y));
  let looks = v(0, 0, 1);
  const marks = map.posts.filter((q) => q.marksman).map((q) => v(...q.peek));
  for (const p of marks.length ? marks : Array.from({ length: Math.ceil(nav.x.length / 17) }, (_, i) => at(i * 17))) { if (theirs.some((s) => s.distanceTo(p) < 35)) continue; const eye = p.clone().setY(p.y + 1.6), sum = v(0, 0, 0); let n = 0; for (const q of floor) if (q.distanceTo(p) < 160 && world.clear(eye, q.clone().setY(q.y + 1.2))) { n++; sum.add(q.clone().sub(p).setY(0).normalize()); } const score = n + (p.y - low) * 0.5; if (score > best) { best = score; perch = p; looks = sum.normalize(); } }
  for (const level of levels.split(",")) {
    const base = level.replace(/30$/, "") as Difficulty, skill = level.endsWith("30") ? seasoned(DIFFICULTY[base], GROWN) : DIFFICULTY[base];
    let kills = 0, deaths = 0, first = -1, streak = 0, warned = false, ticks = 0, known = 0; const bothered: number[] = [], off: number[] = [];
    const me = {
      id: 1, name: "You", team: 0 as const, human: true as const, alive: true, hp: 100, kills: 0, deaths: 0, heads: 0, assists: 0, credit: new Credit(), notice: 0, decoy: null, held: { id: GUN.id, parts: {}, paint: 0 }, pos: perch.clone(), vel: v(0, 0, 0),
      eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.62), head: (o: THREE.Vector3) => (UNSEEN ? o.set(0, -60, 0) : me.eye(o)), chest: (o: THREE.Vector3) => (UNSEEN ? o.set(0, -60, 0) : o.copy(me.pos).setY(me.pos.y + 1.17)),
      trace(a: THREE.Vector3, b: THREE.Vector3, slack: number) { const hd = me.eye(v(0, 0, 0)), [dh, th] = segSeg(a, b, hd, hd); if (dh < 0.14 + slack) return { zone: "head" as const, t: th, point: a.clone().lerp(b, th) }; const [d, t] = segSeg(a, b, me.pos.clone().setY(me.pos.y + 0.9), me.pos.clone().setY(me.pos.y + 1.45)); return d < 0.26 + slack * 0.5 ? { zone: "torso" as const, t, point: a.clone().lerp(b, t) } : null; },
      hurt(h: Hit) { if (!me.alive) return false; me.hp -= h.damage; if (me.hp > 0) return false; me.alive = false; deaths++; if (first < 0) first = kills; if (!warned) bothered.push(Infinity); streak = 0; warned = false; return true; },
    };
    const person = me as unknown as Person, lives = new Map<string, boolean>(), held = new Map<string, number>(), smoked = new Set<Bot>();
    const hooks: SquadHooks = { shot: (_b, r) => { const hd = me.eye(v(0, 0, 0)), along = hd.clone().sub(r.origin).dot(r.dir); if (me.alive && !warned && along > 0 && r.origin.clone().addScaledVector(r.dir, along).distanceTo(hd) < 3) { warned = true; bothered.push(streak); } }, arm() {}, nade: (b, _n, kind) => { if (kind === "smoke") smoked.add(b); }, burst() {}, hit() {}, cue() {}, step() {}, smoked: () => false };
    const bullets: Bullets = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [...squad.bots, person] as Actor[], () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), squad: Squad = new Squad(map, world, nav, skill, () => [person], bullets, hooks, () => new Bones(), [0, 6]);
    const inView = new Map<Bot, number>(); let cool = 0, down = 0;
    for (let t = 0; t < +seconds; t += STEP) {
      if (!me.alive) { if ((down += STEP) > BACK) { down = 0; me.alive = true; me.hp = 100; me.pos.copy(perch); } }
      else {
        const eye = me.eye(v(0, 0, 0)); cool -= STEP; let shot: Bot | null = null;
        for (const b of squad.bots) { const c = b.chest(v(0, 0, 0)), off = c.clone().sub(eye).setY(0), D = c.distanceTo(eye), ok = b.alive && D < 160 && off.angleTo(looks) < VIEW && world.clear(eye, c); inView.set(b, ok ? (inView.get(b) ?? 0) + STEP : 0); if (ok && inView.get(b)! >= 0.6 + D / 60 && !shot) shot = b; }
        if (shot && cool <= 0) {
          cool = CYCLE; const c = shot.chest(v(0, 0, 0)), d = c.clone().sub(eye).normalize(); squad.heard(person, eye, d, earshot(GUN, false), GUN.cycle);
          if (shot.hurt({ zone: "torso", point: c, dir: d, damage: 999, from: person, weapon: GUN.name, distance: c.distanceTo(eye), tags: null! })) { kills++; streak++; inView.set(shot, 0); }
        }
      }
      squad.update(STEP); bullets.update(STEP);
      // how far off they are about where you are, from all they've seen and heard, once a second while you're up there
      if (me.alive && kills >= 1 && (ticks++ % 40) === 0) { const s = (squad as unknown as { intel(team: number, id: number): { at: THREE.Vector3 } | null }).intel(1, me.id); if (s) { known++; off.push(s.at.distanceTo(perch)); } else off.push(Infinity); }
      // what each bot life did about the perch, once there was something to do something about
      if (kills >= 3) for (const b of squad.bots) { if (!b.alive) continue; const key = `${b.id}:${b.life}`, br = b.brain; if ((br.do === "peek" || br.do === "hide") && b.memory.mind && b.memory.mind.at.distanceTo(perch) < 10) held.set(key, (held.get(key) ?? 0) + STEP); const acted = (br.do === "travel" && br.after !== undefined) || (held.get(key) ?? 0) > 3 || smoked.has(b); lives.set(key, (lives.get(key) ?? false) || acted); }
      for (const b of squad.bots) if (!b.alive) smoked.delete(b);
    }
    const acted = [...lives.values()].filter(Boolean).length;
    rows.push({ map: map.id, level, "kills before first death": first < 0 ? `${kills}+` : first, kills, deaths, "kills per death": (kills / Math.max(1, deaths)).toFixed(1), "streak when first shot at": median(bothered), "lives that acted on it": `${Math.round((100 * acted) / Math.max(1, lives.size))}% of ${lives.size}`, "m off where you are, median": median(off), "time they had a spot": `${Math.round((100 * known) / Math.max(1, off.length))}%` });
  }
  console.log(`${map.id}: perch at ${perch.toArray().map((x) => x.toFixed(0)).join(", ")}, sees ${best.toFixed(0)}`);
}
console.log(`${seconds} s each, 6 bots, a Barrett`); console.table(rows); process.exit(0);
