// Fires thousands of grapple releases at a roof and counts where they land, once for each release-boost taper, so the tapers can be compared on overshoot and lift.
//   bun tools/grapple-sweep.ts --shard 0 --of 8 --samples 40000 --out shard0.json   one worker's share of the releases
//   bun tools/grapple-sweep.ts --merge shard*.json                                  the table, all shards together
// Each release: a block `depth` deep and `height` tall stands `dist` ahead; you come at it standing, walking, sprinting or mid-jump, hook its face or its roof, hold forward until your feet touch down, and let go with some share of the rope left, looking at the middle of the roof. It lands on the roof, short of the block, or past its far side.
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";

const BELL = (x: number) => (Math.exp(-3 * x * x) - Math.exp(-3)) / (1 - Math.exp(-3));
const SMOOTH = (x: number) => 1 - x * x * (3 - 2 * x);
const late = (f: (x: number) => number, from: number) => (x: number) => f(Math.max(0, x * 34 - from) / (34 - from));
export const TAPERS: Record<string, (x: number) => number> = {
  "none": () => 1,
  "straight line": (x) => 1 - x,
  "x^1.5": (x) => 1 - x ** 1.5,
  "quarter circle (live)": (x) => Math.sqrt(1 - x * x),
  "cosine": (x) => Math.cos(Math.PI / 2 * x),
  "fitted to sketch": (x) => Math.max(0, 1 - x ** 2.5) ** 0.4,
  "smoothstep": SMOOTH,
  "smoothstep from 8 m/s": late(SMOOTH, 8),
  "bell": BELL,
  "bell from 8 m/s": late(BELL, 8),
};

type Approach = "stand" | "walk" | "sprint" | "jump";
const APPROACHES: Approach[] = ["stand", "walk", "sprint", "jump"];
export interface Shot { approach: Approach; dist: number; height: number; depth: number; hook: "face" | "roof"; below: number; side: number; left: number; seed: number }
export interface Result { taper: string; seed: number; approach: Approach; out: "on" | "short" | "over"; /** rode the rope to its end rather than letting go */ held: boolean; lift: number; past: number }

/** A seeded generator, so every shard and every taper sees the same releases. */
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const shots = (n: number): Shot[] => { const r = rng(7); return Array.from({ length: n }, (_, seed) => {
  const pick = <T>(l: T[]) => l[Math.floor(r() * l.length)]!;
  return { approach: pick(APPROACHES), dist: 10 + r() * 40, height: 3 + r() * 14, depth: 4 + r() * 16, hook: r() < 0.6 ? "face" : "roof", below: 0.5 + r() * 4, side: (r() - 0.5) * 16, left: 0.15 + r() * 0.8, seed };
}); };

const pad = () => { const down = new Set<string>(), hit = new Set<string>(); return { down, hit, take: (a: string) => hit.delete(a), axis: (n: string, p: string) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0), tap(a: string) { hit.add(a); down.add(a); } }; };
const worlds = new Map<string, Collision>();
const world = (s: Shot) => { const key = `${s.height.toFixed(2)}:${s.depth.toFixed(2)}`; let w = worlds.get(key); if (!w) { const k = new Kit(); k.slab("cobble", -200, 200, -1, 0, -200, 200); k.slab("cobble", 0, s.depth, 0, s.height, -30, 30); w = new Collision(k.soup); if (worlds.size > 400) worlds.clear(); worlds.set(key, w); } return w; };
const DT = 1 / 60;

export function fire(s: Shot, taper: string): Result {
  Player.kept = TAPERS[taper]!; const w = world(s), p = new Player(w), i = pad(); p.legs = "flow";
  const look = (at: THREE.Vector3) => { const d = at.clone().sub(p.eyePos()); p.yaw = Math.atan2(-d.x, -d.z); p.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); };
  const step = (n: number, each?: () => void) => { for (let k = 0; k < n; k++) { p.update(DT, i as never, 0, 1); each?.(); } };
  p.place(new THREE.Vector3(-s.dist - (s.approach === "stand" ? 0 : 8), 0, s.side), -Math.PI / 2, 0);
  const to = s.hook === "face" ? new THREE.Vector3(-0.02, Math.max(0.5, s.height - s.below), 0) : new THREE.Vector3(Math.min(s.depth - 0.5, s.below), s.height, 0), aim = new THREE.Vector3(s.depth / 2, s.height + 1, 0);
  if (s.approach !== "stand") { i.down.add("forward"); if (s.approach !== "walk") i.down.add("sprint"); look(to); step(60); }
  if (s.approach === "jump") { i.tap("jump"); step(12); }
  look(to); p.hook(to); const start = p.eyePos().distanceTo(to); let held = true;
  for (let k = 0; k < 4 / DT && p.move.at === "hook"; k++) { look(to); step(1); if (p.move.at === "hook" && p.move.len > 0 && p.move.len < start * s.left) { look(aim); const y = p.pos.y; i.hit.add("jump"); step(1); held = false; return land(y); } }
  return land(p.pos.y);
  function land(from: number): Result {
    let lift = 0; for (let k = 0; k < 8 / DT && (p.airborne || p.move.at === "mantle"); k++) { step(1); lift = Math.max(lift, p.pos.y - from); }
    i.down.clear(); step(60); // hands off on touchdown, then a second to settle: a landing too fast for the roof still carries you off its far side
    const on = p.pos.y > s.height - 0.3 && p.pos.x > -0.1 && p.pos.x < s.depth + 0.1;
    return { taper, seed: s.seed, approach: s.approach, out: on ? "on" : p.pos.x >= s.depth ? "over" : "short", held, lift, past: Math.max(0, p.pos.x - s.depth) };
  }
}

function table(all: Result[]) {
  // the releases no taper lands tell nothing apart, so score those some taper does
  const rode = all.filter((r) => r.held); if (rode.length) { console.log("riding the rope to its end, no release:"); for (const t of Object.keys(TAPERS).slice(0, 1)) { const l = rode.filter((r) => r.taper === t), c = (o: string) => (l.filter((r) => r.out === o).length / l.length * 100).toFixed(1) + "%"; console.log(`  on roof ${c("on")}, short ${c("short")}, over ${c("over")} of ${l.length} (the same for every taper)\n`); } }
  all = all.filter((r) => !r.held);
  const makeable = new Set(all.filter((r) => r.out === "on").map((r) => r.seed)); console.log(`${makeable.size} of ${new Set(all.map((r) => r.seed)).size} releases land on the roof with at least one taper; scored on those\n`);
  const rs = all.filter((r) => makeable.has(r.seed));
  const by = (l: Result[]) => { const n = l.length || 1, c = (o: string) => l.filter((r) => r.out === o).length, overs = l.filter((r) => r.out === "over"), let_go = l;
    return { on: c("on") / n, short: c("short") / n, over: c("over") / n, lift: let_go.reduce((a, r) => a + r.lift, 0) / n, past: overs.length ? overs.reduce((a, r) => a + r.past, 0) / overs.length : 0, n }; };
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`.padStart(7);
  console.log(`${"taper".padEnd(24)} ${"on roof".padStart(7)} ${"short".padStart(7)} ${"over".padStart(7)}  past by   lift   | over: stand   walk sprint   jump   (n per taper)`);
  for (const t of Object.keys(TAPERS)) { const l = rs.filter((r) => r.taper === t); if (!l.length) continue; const a = by(l);
    console.log(`${t.padEnd(24)} ${pct(a.on)} ${pct(a.short)} ${pct(a.over)}  ${a.past.toFixed(1).padStart(5)} m ${a.lift.toFixed(1).padStart(4)} m | ${APPROACHES.map((ap) => pct(by(l.filter((r) => r.approach === ap)).over)).join("")}   (${a.n})`); }
}

if (import.meta.main) {
  const arg = (k: string, d: string) => { const j = process.argv.indexOf(`--${k}`); return j < 0 ? d : process.argv[j + 1]!; };
  const merge = process.argv.indexOf("--merge");
  if (merge >= 0) { const rs: Result[] = []; for (const f of process.argv.slice(merge + 1)) rs.push(...(await Bun.file(f).json() as Result[])); table(rs); }
  else {
    const of = +arg("of", "1"), shard = +arg("shard", "0"), all = shots(+arg("samples", "2000")).filter((_, k) => k % of === shard), rs: Result[] = [];
    const t0 = performance.now(); for (const s of all) for (const t of Object.keys(TAPERS)) rs.push(fire(s, t));
    const out = arg("out", ""); if (out) await Bun.write(out, JSON.stringify(rs)); else table(rs);
    console.error(`shard ${shard}/${of}: ${all.length} releases x ${Object.keys(TAPERS).length} tapers in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  }
  process.exit(0);
}
