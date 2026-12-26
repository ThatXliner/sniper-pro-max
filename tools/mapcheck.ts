/** Judges a map by what makes a map good: `bun tools/mapcheck.ts [map,map] [minutes of bots, 6]`. Counts the ways across, how far apart people see each other, how many places a head can turn up at once, the high spots and what answers them, roofs you can see but not stand on, and which side wins. The limits come from the maps people like most. `--shape` skips the matches. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import type { Person } from "../src/game/actor";
import { Squad, type Bot, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { HOOK_RANGE } from "../src/game/characters";
import { DIFFICULTY } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { buildKit } from "../src/world/build";
import type { MapDef } from "../src/world/kit";
import { alone } from "./alone";
import { pick } from "./pick";

type V = THREE.Vector3;
const v = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]), EYE = 1.6, mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length), pc = (x: number) => `${Math.round(x * 100)}%`, at = (p: V) => p.toArray().map((x) => x.toFixed(1)).join(" ");
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b), part = (xs: number[], q: number) => sorted(xs)[Math.min(xs.length - 1, Math.floor(xs.length * q))] ?? 0;
/** The same spots every run, so a change in a number is a change in the map. */
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
interface Finding { ok: boolean; what: string; got: string; want: string; where?: string[] }

/** Ways across that share little of their middle. Each one found makes the ground near it dear, so the next goes round. */
function routes(def: MapDef, nav: Nav) {
  const mid = (t: 0 | 1) => { const c = new THREE.Vector3(); for (const s of def.spawns[t]) c.add(v(s)); c.divideScalar(def.spawns[t].length); return def.spawns[t].map(v).sort((a, b) => a.distanceTo(c) - b.distanceTo(c))[0]!; };
  const a = mid(0), b = mid(1), gap = a.distanceTo(b), near = Math.max(4, gap * 0.055), found: { path: V[]; long: number }[] = [], spread = (path: V[]) => { const out: V[] = []; for (let i = 1; i < path.length; i++) { const n = Math.ceil(path[i]!.distanceTo(path[i - 1]!)); for (let k = 0; k < n; k++) out.push(path[i - 1]!.clone().lerp(path[i]!, k / n)); } return out; };
  const inner = (p: V) => p.distanceTo(a) > gap * 0.22 && p.distanceTo(b) > gap * 0.22;
  for (let i = 0; i < 9; i++) {
    const used = found.flatMap((f) => f.path.filter(inner)), way = nav.path(a, b, found.length || i ? (x, z) => 1 + 5 * used.filter((p) => Math.hypot(p.x - x, p.z - z) < near).length ** 0.5 : undefined); if (!way) break;
    const path = spread(way), core = path.filter(inner), shared = found.length ? Math.max(...found.map((f) => core.filter((p) => f.path.some((q) => q.distanceTo(p) < near * 0.8)).length / Math.max(1, core.length))) : 0; if (shared > 0.45) break; found.push({ path, long: path.length });
  }
  return { gap, found: found.filter((f) => f.long < found[0]!.long * 2.1) };
}

/** Everywhere a body fits, up to the top of the map, and whether an invisible wall keeps it out. */
function stands(def: MapDef, world: Collision, nav: Nav) {
  const { min, max } = def.bounds, step = def.wide ? 1.5 : 0.75, down = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), out: { p: V; fenced: boolean; foot: boolean }[] = [];
  for (let x = min[0] + step; x < max[0]; x += step) for (let z = min[2] + step; z < max[2]; z += step) {
    let top = max[1] + 30;
    for (let n = 0; n < 12; n++) {
      const h = world.cast(o.set(x, top, z), down, top - min[1]); if (!h) break; top = h.point.y - 0.05; if (h.normal.y < 0.7 || world.cast(o.set(x, h.point.y + 0.05, z), up, 1.8)) continue;
      const p = h.point.clone(), i = nav.nearest(p, 2); out.push({ p, fenced: world.fenced(o.set(x, p.y + 0.9, z)), foot: i >= 0 && Math.hypot(nav.x[i]! - x, nav.z[i]! - z) < 1.5 && Math.abs(nav.y[i]! - p.y) < 0.6 });
    }
  } return out;
}

export function shape(def: MapDef) {
  const kit = buildKit(def), world = new Collision(kit.soup), nav = new Nav(world, def), rnd = dice(11), out: Finding[] = [], say = (ok: boolean, what: string, got: string, want: string, where?: string[]) => out.push({ ok, what, got, want, where });
  const { min, max } = def.bounds, reach = def.wide?.reach ?? 1, span = Math.max(max[0] - min[0], max[2] - min[2]), eye = (p: V) => p.clone().setY(p.y + EYE), sees = (a: V, b: V) => world.clear(eye(a), eye(b)) || world.clear(eye(a), b.clone().setY(b.y + 1.1));
  const walk = Array.from({ length: nav.size }, (_, i) => i).filter((i) => nav.region[i] === nav.main), some = (n: number) => Array.from({ length: n }, () => { const i = walk[Math.floor(rnd() * walk.length)]!; return new THREE.Vector3(nav.x[i]!, nav.y[i]!, nav.z[i]!); });
  let tris = 0; for (const b of kit.batches.values()) tris += b.idx.length / 3;
  say(tris < 520_000 && kit.soup.solid.length < 420_000, "size to draw", `${Math.round(tris / 1000)}k triangles, ${Math.round(kit.soup.solid.length / 1000)}k in the bake`, "under 520k and 420k"); say(tris > 25_000, "detail", `${Math.round(tris / 1000)}k triangles`, "over 25k");

  const off = (p: readonly number[]) => { const i = nav.nearest(v(p)); return i < 0 ? 99 : Math.hypot(nav.x[i]! - p[0]!, nav.y[i]! - p[1]!, nav.z[i]! - p[2]!); }, lost = [...def.posts.flatMap((p) => [p.cover, p.peek]), ...def.spawns.flat(), ...def.lanes.flat()].filter((p) => off(p) > 1.1); say(!lost.length, "spots bots can reach", `${lost.length} out of reach`, "0", lost.slice(0, 8).map((p) => at(v(p))));
  const r = routes(def, nav); say(r.found.length >= 3, "ways across", `${r.found.length} (${r.found.map((f) => f.long).join(", ")} m)`, "3 or more");
  const peeks = def.posts.map((p) => v(p.peek)), team = [0, 1].map((t) => def.posts.filter((p) => p.team === t).length); say(def.posts.length >= 40 && Math.min(...team) / Math.max(1, ...team) > 0.8, "bot posts", `${def.posts.length}, ${team.join(" and ")} a side`, "40 or more, split evenly");

  // how far apart people are when one can see the other
  const from = some(260), to = some(260), seen: number[] = []; let pairs = 0; for (const a of from) for (const b of to) { pairs++; const d = a.distanceTo(b); if (d > 3 && sees(a, b)) seen.push(d); }
  const [near, mid] = [14 * Math.sqrt(reach), 38 * reach ** 0.8], share = (lo: number, hi: number) => seen.filter((d) => d >= lo && d < hi).length / Math.max(1, seen.length), close = share(0, near), middle = share(near, mid), long = share(mid, 999), far = seen.length ? part(seen, 0.995) : 0;
  say(close > 0.08 && middle > 0.25 && long > 0.06, "kinds of fight", `${pc(close)} close, ${pc(middle)} medium, ${pc(long)} long`, `each a fair share (8%, 25%, 6%), split at ${Math.round(near)} and ${Math.round(mid)} m`); say(far > span * 0.42, "long line", `${Math.round(far)} m`, `over ${Math.round(span * 0.42)} m`);
  say(seen.length / pairs > 0.04 && seen.length / pairs < 0.55, "how open it is", `${pc(seen.length / pairs)} of spots see each other`, "4% to 55%");

  // how many different directions a head could come from, seen from a spot out in the open
  const heads = from.slice(0, 160).map((a) => { const dirs = new Set<string>(); for (const p of peeks) { const d = p.distanceTo(a); if (d < 6 || d > 75 * reach || !sees(a, p)) continue; dirs.add(`${Math.round((Math.atan2(p.x - a.x, p.z - a.z) * 180) / Math.PI / 12)},${Math.round((Math.atan2(p.y - a.y, d) * 180) / Math.PI / 10)}`); } return dirs.size; });
  const [usual, bare] = [Math.round(14 * Math.sqrt(reach)), Math.round(24 * Math.sqrt(reach))]; say(part(heads, 0.5) <= usual && part(heads, 0.9) <= bare, "heads to watch for", `${part(heads, 0.5)} places from a usual spot, ${part(heads, 0.9)} from an exposed one`, `${usual} and ${bare} at most`);

  // the high ground
  const all = stands(def, world, nav), base = part(walk.map((i) => nav.y[i]!), 0.35), roofs = all.filter((s) => s.p.y > base + 2.6), inside = (p: V) => p.x > min[0] + 3 && p.x < max[0] - 3 && p.z > min[2] + 3 && p.z < max[2] - 3, shut = all.filter((s) => s.fenced && inside(s.p) && s.p.y < max[1] && s.p.y > base + 1.5); say(shut.length / Math.max(1, roofs.length) < 0.03, "roofs you can see but not stand on", `${pc(shut.length / Math.max(1, roofs.length))}`, "under 3%", shut.slice(0, 40).filter((_, i) => i % 8 === 0).map((s) => at(s.p)));
  const views = roofs.filter((_, i) => i % Math.ceil(roofs.length / 420 || 1) === 0).map((s) => ({ ...s, view: to.filter((b) => b.distanceTo(s.p) > 15 && sees(s.p, b)).length / to.length })).sort((a, b) => b.view - a.view), apart = (from: typeof views) => { const kept: typeof views = []; for (const s of from) { if (kept.length >= 8 || s.view < 0.1) break; if (kept.every((q) => q.p.distanceTo(s.p) > span * 0.12)) kept.push(s); } return kept; }, open = views.filter((s) => !s.fenced), perches = apart(open);
  const hookable = (s: V) => from.filter((a) => a.distanceTo(s) < HOOK_RANGE && a.y < s.y - 1.5 && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, z]) => world.clear(eye(a), new THREE.Vector3(s.x + x! * 0.9, s.y + 0.15, s.z + z! * 0.9)))).length, good = perches.filter((s) => hookable(s.p) >= 3), stairs = apart(open.filter((s) => s.foot)), known = (s: V) => peeks.some((p) => p.distanceTo(s) < 6);
  say(good.length >= 2, "high spots you can grapple to", `${good.length} (${good.slice(0, 5).map((s) => `${at(s.p)} sees ${pc(s.view)}`).join("; ")})`, "2 or more"); say(stairs.length >= 2 && stairs.some((s) => known(s.p)), "high spots you can walk to", `${stairs.length}, bots know ${stairs.filter((s) => known(s.p)).length}`, "2 or more, one with a post");
  const boss = perches.find((s) => s.view > 0.6); say(!boss, "no unbeatable spot", boss ? `${at(boss.p)} sees ${pc(boss.view)}` : "none", "nothing that sees over 60%"); const safe = perches.filter((s) => peeks.filter((p) => p.distanceTo(s.p) > 8 && sees(p, s.p)).length < 3); say(!safe.length, "high spots have an answer", `${safe.length} that posts can't see`, "0", safe.map((s) => at(s.p)));

  const home = def.spawns.map((s) => s.map(v)), stare = ([[0, 1], [1, 0]] as const).map(([a, b]) => home[a]!.filter((p) => home[b]!.some((q) => sees(p, q))).length / home[a]!.length); say(Math.max(...stare) < 0.35, "spawns in view of each other", stare.map(pc).join(", "), "under 35%"); say(def.spawns.every((s) => s.length >= 6), "spawns", def.spawns.map((s) => s.length).join(" and "), "6 or more a side");
  const caught = home.flat().filter((p) => world.fenced(eye(p))); say(!caught.length, "spawns clear of invisible walls", `${caught.length} caught`, "0", caught.map(at));
  return { out, world, nav, routes: r.found.length, perches: good.length };
}

let body: THREE.Object3D | null = null;
class Bones extends Rig { constructor() { super(body!); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
/** Eight bots a side and nobody else, played to see who wins, where people die and whether anyone gets stuck. */
export async function fight(def: MapDef, world: Collision, nav: Nav, minutes: number) {
  body ??= (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; const real = Math.random; Math.random = dice(4242);
  const HZ = 40, nobody = { id: 1, name: "", team: 0, human: true, alive: false, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos: new THREE.Vector3(0, -900, 0), vel: new THREE.Vector3(), eye: (o: V) => o.set(0, -900, 0), head: (o: V) => o.set(0, -900, 0), chest: (o: V) => o.set(0, -900, 0), trace: () => null, hurt: () => false } as unknown as Person;
  const hooks: SquadHooks = { shot() {}, arm() {}, nade() {}, burst() {}, hit() {}, cue() {}, glint() {}, step() {}, smoked: () => false }, still = { impact() {}, trail() {} } as unknown as Fx, bullets = new Bullets(world, still, () => squad.bots, () => new THREE.Vector3(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), squad: Squad = new Squad(def, world, nav, DIFFICULTY.sharp, () => [nobody], bullets, hooks, () => new Bones(), [8, 8], true);
  const was = new Map<Bot, { alive: boolean; p: V; since: number; foe: number }>(), ranges: number[] = [], lives: number[] = [], seen = new Set<string>(), fallen = new Set<string>(), stuck: V[] = []; const kills: [number, number] = [0, 0]; let lost = 0; const cell = Math.max(4, (def.bounds.max[2] - def.bounds.min[2]) / 24), key = (p: V) => `${Math.floor(p.x / cell)},${Math.floor(p.z / cell)}`;
  for (let i = 0; i < minutes * 60 * HZ; i++) {
    squad.update(1 / HZ); bullets.update(1 / HZ); const now = i / HZ;
    for (const b of squad.bots) {
      const w = was.get(b) ?? { alive: false, p: b.pos.clone(), since: now, foe: 0 }; was.set(b, w); if (b.alive && !w.alive) w.since = now;
      if (!b.alive && w.alive) { kills[1 - b.team]!++; lives.push(now - w.since); const by = [...squad.bots].filter((o) => o.team !== b.team && o.alive).sort((p, q) => (q.target === b ? 1 : 0) - (p.target === b ? 1 : 0))[0]; if (by?.target === b) ranges.push(by.pos.distanceTo(b.pos)); fallen.add(key(b.pos)); }
      if (b.alive) { seen.add(key(b.pos)); if (b.pos.y < def.bounds.min[1] - 3) lost++; if (b.brain.do === "travel" && i % (HZ * 4) === 0) { if (w.p.distanceTo(b.pos) < 0.15 && w.foe === 1) stuck.push(b.pos.clone()); w.foe = 1; w.p.copy(b.pos); } else if (b.brain.do !== "travel") w.foe = 0; } w.alive = b.alive;
    }
  } Math.random = real;
  const total = kills[0] + kills[1], lean = kills[0] / Math.max(1, total), ground = new Set<string>(); for (let i = 0; i < nav.size; i++) if (nav.region[i] === nav.main) ground.add(`${Math.floor(nav.x[i]! / cell)},${Math.floor(nav.z[i]! / cell)}`);
  // however even a map is, a short match leans one way, so the slack is three standard errors past the margin
  const slack = 0.05 + 1.5 / Math.sqrt(Math.max(1, total)), reach = def.wide?.reach ?? 1, out: Finding[] = [];
  out.push({ ok: total > 0 && Math.abs(lean - 0.5) < slack, what: "neither side ahead", got: `${kills[0]} to ${kills[1]} (${pc(lean)})`, want: `50% give or take ${pc(slack)}` });
  out.push({ ok: total / minutes > 4.5 / reach ** 0.7, what: "action", got: `${(total / minutes).toFixed(1)} kills a minute, ${mean(lives).toFixed(0)} s a life`, want: `over ${(4.5 / reach ** 0.7).toFixed(0)}` });
  out.push({ ok: seen.size / ground.size > (def.wide ? 0.42 : 0.6), what: "map that gets used", got: `${pc(seen.size / ground.size)} walked, ${pc(fallen.size / ground.size)} fought over`, want: `over ${pc(def.wide ? 0.42 : 0.6)} walked` });
  out.push({ ok: stuck.length <= minutes / 2 && !lost, what: "nobody stuck or lost", got: `${stuck.length} stuck, ${lost} fell out`, want: "0", where: stuck.slice(0, 6).map(at) });
  out.push({ ok: true, what: "how far kills are", got: `${Math.round(part(ranges, 0.1))}, ${Math.round(part(ranges, 0.5))} and ${Math.round(part(ranges, 0.9))} m (tenth, middle, ninetieth)`, want: "a spread" });
  return out;
}

if (import.meta.main) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--")), minutes = Number(args[1] ?? 6); let bad = 0; if (!process.argv.includes("--shape")) await alone("play a map", 6);
  for (const def of await pick(args[0])) {
    const t0 = performance.now(), s = shape(def), all = [...s.out, ...(process.argv.includes("--shape") ? [] : await fight(def, s.world, s.nav, minutes))], failed = all.filter((f) => !f.ok); bad += failed.length;
    console.log(`\n${def.id} (${def.name}): ${failed.length ? `${failed.length} to fix` : "good"}, ${((performance.now() - t0) / 1000).toFixed(0)} s`); for (const f of all) { console.log(`  ${f.ok ? "ok  " : "FIX "} ${f.what}: ${f.got}${f.ok ? "" : `. Want ${f.want}`}`); if (!f.ok && f.where?.length) console.log(`         at ${f.where.join(" | ")}`); }
  }
  process.exit(bad ? 1 : 0);
}
