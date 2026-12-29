/** Bots that see you and do nothing: bun tools/stare.ts [levels] [maps] [seconds]. You stand still in the open, at the spot on each map that sees the most floor, and never die. A bot that picks you out gets 1.5 s; then you take its head off with a loud rifle, which the rest hear, so the map keeps moving. Per level: of the bots that picked you out, the share that hadn't fired in 1.5 s, the share that hadn't fired or moved a metre, the share that hadn't fired with you in view all that time, the median seconds to their first round, and the bots that stood facing you a second with you in clear view and never picked you out. Most that don't fire walk or run on out of view: the ones that saw you and stood there are the last two. `live` is Normal with the open lobby's sweats; a 30 on a level is it grown. To stderr: what held the ones that didn't fire (VIEWED=1 for only those that kept you in view), and the mean seconds each thing held them. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import type { Person } from "../src/game/actor";
import { Squad, type Bot, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, GROWN, LOBBY, RIFLES, earshot, seasoned, type Difficulty } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { buildKit } from "../src/world/build";
import { pick } from "./pick";

const [levels = "chill,normal,normal30,live", only = "souk,dunes,boxcanyon,annex", seconds = "180"] = process.argv.slice(2), STEP = 1 / 40, WINDOW = 1.5, GUN = RIFLES.find((r) => r.id === "awp")!;
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
type Meet = { t0: number; at: THREE.Vector3; shot: number; moved: boolean; gone: boolean; key: string; why: Map<string, number>; what: string; D: number };
const spent = new Map<string, { n: number; by: Map<string, number> }>(), rows: Record<string, unknown>[] = [], held = new Map<string, Map<string, number>>(), pc = (x: number, n: number) => (n ? `${Math.round((100 * x) / n)}%` : "-");
for (const map of await pick(only)) {
  const world = new Collision(buildKit(map).soup), nav = new Nav(world, map), at = (i: number) => v(nav.x[i]!, nav.y[i]!, nav.z[i]!), spawns = [...map.spawns[0], ...map.spawns[1]].map((s) => v(...s));
  const floor: THREE.Vector3[] = []; for (let i = 0; i < nav.x.length; i += 23) floor.push(at(i));
  let spot = at(0), best = -1;
  for (let i = 0; i < nav.x.length; i += 17) { const p = at(i); if (spawns.some((s) => s.distanceTo(p) < 30)) continue; const eye = p.clone().setY(p.y + 1.6); let n = 0; for (const q of floor) if (q.distanceTo(p) < 50 && Math.abs(q.y - p.y) < 4 && world.clear(eye, q.clone().setY(q.y + 1.2))) n++; if (n > best) { best = n; spot = p; } }
  for (const level of levels.split(",")) {
    const base = (level === "live" ? "normal" : level.replace(/30$/, "")) as Difficulty, skill = level.endsWith("30") ? seasoned(DIFFICULTY[base], GROWN) : DIFFICULTY[base], lobby = level === "live" ? LOBBY.map(({ level, share }) => ({ skill: DIFFICULTY[level], share })) : [];
    const me = { id: 1, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos: spot.clone(), vel: v(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.17), trace: () => null, hurt: () => false } as unknown as Person;
    let t = 0; const meets = new Map<Bot, Meet>(), done: Meet[] = [], faced = new Map<string, number>(), blank = new Set<string>(), lifeOf = (b: Bot) => `${b.id}:${b.life}`;
    const hooks: SquadHooks = { shot: (b) => { const m = meets.get(b); if (m && m.shot < 0 && b.target === me) m.shot = t - m.t0; }, arm() {}, nade() {}, burst() {}, hit() {}, cue() {}, step() {}, smoked: () => false };
    const bullets = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [], () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
    const squad = new Squad(map, world, nav, skill, () => [me], bullets, hooks, () => new Bones(), [0, 6], "one side", lobby), sq = squad as unknown as { now: number };
    const lostWhy = (b: Bot) => { const c = me.chest(v(0, 0, 0)), h = b.head(v(0, 0, 0)), y = Math.atan2(-(c.x - h.x), -(c.z - h.z)) - b.yaw, a = Math.abs(Math.atan2(Math.sin(y), Math.cos(y))); return `: ${!world.clear(h, c) && !world.clear(h, me.eye(v(0, 0, 0))) ? "behind a wall" : a > 1.1 ? "turned away" : "in view"}${b.feet?.heading !== null ? ", sprinting" : ""}`; };
    let cool = 0; const eye = me.eye(v(0, 0, 0)), chest = me.chest(v(0, 0, 0)), view = v(0, 0, 0);
    for (; t < +seconds; t += STEP) {
      squad.update(STEP); bullets.update(STEP); cool -= STEP;
      for (const b of squad.bots) {
        if (!b.alive) { const m = meets.get(b); if (m) { meets.delete(b); if (t - m.t0 >= WINDOW || m.shot >= 0) done.push(m); } continue; }
        const k = lifeOf(b), sees = b.target === me && b.seen; let m = meets.get(b);
        if (!m && sees && !done.some((d) => d.key === k)) meets.set(b, (m = { t0: t, at: b.pos.clone(), shot: -1, moved: false, gone: false, key: k, why: new Map(), what: `${b.brain.do}${b.skill.fight === 0 ? ",calm" : ""},${b.held.id}${b.steady ? ",steady" : ""}`, D: b.pos.distanceTo(me.pos) }));
        if (!sees && b.alive) { const D = b.head(v(0, 0, 0)).distanceTo(chest), d = chest.clone().sub(b.head(v(0, 0, 0))).normalize(); if (D < 70 && b.view(view, 0).angleTo(d) < 0.2 && world.clear(b.head(v(0, 0, 0)), chest) && world.clear(b.head(v(0, 0, 0)), eye)) { const f = (faced.get(k) ?? 0) + STEP; faced.set(k, f); if (f > 1) blank.add(k); } else faced.set(k, 0); }
        if (!m) continue; const el = t - m.t0;
        if (el < WINDOW) {
          if (b.pos.distanceTo(m.at) > 1) m.moved = true; if (!b.seen || b.target !== me) m.gone = true;
          if (m.shot < 0) { const now = sq.now, s = b.skill, gate = !b.seen ? `lost sight${lostWhy(b)}` : b.target !== me ? "other target" : b.flick ? "looking round" : b.react > 0 ? "react" : now - b.since < s.lag ? "lag" : b.reload > 0 ? "reload" : b.draw > 0 ? "draw" : b.cool > 0 ? "cycle" : b.feet?.heading !== null ? "sprinting" : b.nextShot > 0 ? "rest" : b.ads < 0.6 && b.pos.distanceTo(me.pos) > 8 ? "scope coming up" : "not sure enough"; m.why.set(gate, (m.why.get(gate) ?? 0) + STEP); }
        }
        // past the window, and it's had its chance: off with its head
        if (el > WINDOW + 0.3 && cool <= 0) { cool = 0.8; const c = b.head(v(0, 0, 0)), d = c.clone().sub(eye).normalize(); squad.heard(me, eye, d, earshot(GUN, false), GUN.cycle); b.hurt({ zone: "head", point: c, dir: d, damage: 999, from: me, weapon: GUN.name, distance: c.distanceTo(eye), tags: null! }); }
      }
    }
    for (const m of meets.values()) if (t - m.t0 >= WINDOW || m.shot >= 0) done.push(m);
    const n = done.length, noshot = done.filter((m) => m.shot < 0 || m.shot > WINDOW), idle = noshot.filter((m) => !m.moved), firsts = done.filter((m) => m.shot >= 0).map((m) => m.shot).sort((a, b) => a - b);
    const h = held.get(level) ?? new Map<string, number>(); held.set(level, h); const all = spent.get(level) ?? { n: 0, by: new Map<string, number>() }; spent.set(level, all); all.n += n; for (const m of done) for (const [g, x] of m.why) { const k = g.replace(/:.*/, ""); all.by.set(k, (all.by.get(k) ?? 0) + x); }
    for (const m of noshot) { if (process.env.VIEWED && m.gone) continue; const top = [...m.why].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "?"; h.set(`${top} (${m.what})`, (h.get(`${top} (${m.what})`) ?? 0) + 1); }
    rows.push({ map: map.id, level, "saw you": n, "no shot in 1.5 s": pc(noshot.length, n), "no shot, no move": pc(idle.length, n), "no shot, in view throughout": pc(noshot.filter((m) => !m.gone).length, n), "first shot, median s": firsts.length ? +firsts[Math.floor(firsts.length / 2)]!.toFixed(2) : "-", "median m": n ? Math.round(done.map((m) => m.D).sort((a, b) => a - b)[Math.floor(n / 2)]!) : "-", "faced you 1 s, never saw": blank.size });
  }
}
console.table(rows);
for (const [level, h] of held) console.error(level, "held by:", Object.fromEntries([...h].sort((a, b) => b[1] - a[1]).slice(0, 10)));
for (const [level, { n, by }] of spent) console.error(level, "mean seconds a bot that saw you spent held by each, before its first round:", Object.fromEntries([...by].sort((a, b) => b[1] - a[1]).map(([k, x]) => [k, +(x / n).toFixed(2)])));
process.exit(0);
