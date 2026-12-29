// Fires thousands of grapple releases at a roof and counts where they land, once for each release-boost taper, so the tapers can be compared on overshoot and lift.
//   bun tools/grapple-sweep.ts --shard 0 --of 8 --samples 40000 --out shard0.json   one worker's share of the releases
//   bun tools/grapple-sweep.ts --merge shard*.json                                  the table, all shards together
// Each release: a block `depth` deep and `height` tall stands `dist` ahead; you come at it standing, walking, sprinting or mid-jump, hook its face or its roof, hold forward until your feet touch down (or, with steering, aim your air control for the middle of the roof once you let go), and let go with some share of the rope left, looking at a spot on the roof. Every release runs with the aimed throw (Player.aiming) on and off. It lands on the roof, short of the block, or past its far side.
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";

const BELL = (x: number) => (Math.exp(-3 * x * x) - Math.exp(-3)) / (1 - Math.exp(-3));
const SMOOTH = (x: number) => 1 - x * x * (3 - 2 * x);
const late = (f: (x: number) => number, from: number) => (x: number) => f(Math.max(0, x * 34 - from) / (34 - from));
export const TAPERS: Record<string, (x: number) => number> = {
  "none (live)": () => 1,
  "straight line": (x) => 1 - x,
  "x^1.5": (x) => 1 - x ** 1.5,
  "quarter circle": (x) => Math.sqrt(1 - x * x),
  "cosine": (x) => Math.cos(Math.PI / 2 * x),
  "fitted to sketch": (x) => Math.max(0, 1 - x ** 2.5) ** 0.4,
  "smoothstep": SMOOTH,
  "smoothstep from 8 m/s": late(SMOOTH, 8),
  "bell": BELL,
  "bell from 8 m/s": late(BELL, 8),
};

/** `chain`: swinging in at 24 m/s off an earlier rope. `fall`: hooking while dropping off something high. */
type Approach = "stand" | "walk" | "sprint" | "jump" | "chain" | "fall";
const APPROACHES: Approach[] = ["stand", "walk", "sprint", "jump", "chain", "fall"];
export interface Shot { approach: Approach; dist: number; height: number; depth: number; hook: "face" | "roof"; below: number; side: number; left: number; /** where on the roof you look as you let go, as a share of its depth */ spot: number; seed: number }
export interface Result { taper: string; /** steered in the air for the middle of the roof after letting go */ steer: boolean; /** the throw held back to land where you look */ aiming: boolean; seed: number; approach: Approach; out: "on" | "short" | "over"; /** rode the rope to its end rather than letting go */ held: boolean; lift: number; past: number; /** how far past the spot you looked at you first touched down, short of it if negative */ beyond: number }

/** A seeded generator, so every shard and every taper sees the same releases. */
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const shots = (n: number): Shot[] => { const r = rng(7); return Array.from({ length: n }, (_, seed) => {
  const pick = <T>(l: T[]) => l[Math.floor(r() * l.length)]!;
  return { approach: pick(APPROACHES), dist: 10 + r() * 40, height: 3 + r() * 14, depth: 4 + r() * 16, hook: r() < 0.6 ? "face" : "roof", below: 0.5 + r() * 4, side: (r() - 0.5) * 16, left: 0.15 + r() * 0.8, spot: 0.15 + r() * 0.7, seed };
}); };

const pad = () => { const down = new Set<string>(), hit = new Set<string>(); return { down, hit, take: (a: string) => hit.delete(a), axis: (n: string, p: string) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0), tap(a: string) { hit.add(a); down.add(a); } }; };
const worlds = new Map<string, Collision>();
const world = (s: Shot) => { const key = `${s.height.toFixed(2)}:${s.depth.toFixed(2)}`; let w = worlds.get(key); if (!w) { const k = new Kit(); k.slab("cobble", -200, 200, -1, 0, -200, 200); k.slab("cobble", 0, s.depth, 0, s.height, -30, 30); w = new Collision(k.soup); if (worlds.size > 400) worlds.clear(); worlds.set(key, w); } return w; };
const DT = 1 / 60;

export function fire(s: Shot, taper: string, steer = false, aiming = true): Result {
  Player.kept = TAPERS[taper]!; Player.aiming = aiming; const w = world(s), p = new Player(w), i = pad(); p.legs = "flow";
  const look = (at: THREE.Vector3) => { const d = at.clone().sub(p.eyePos()); p.yaw = Math.atan2(-d.x, -d.z); p.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); };
  const step = (n: number, each?: () => void) => { for (let k = 0; k < n; k++) { p.update(DT, i as never, 0, 1); each?.(); } };
  p.place(new THREE.Vector3(-s.dist - (s.approach === "stand" ? 0 : 8), 0, s.side), -Math.PI / 2, 0);
  const to = s.hook === "face" ? new THREE.Vector3(-0.02, Math.max(0.5, s.height - s.below), 0) : new THREE.Vector3(Math.min(s.depth - 0.5, s.below), s.height, 0), aim = new THREE.Vector3(s.depth * s.spot, s.height, 0);
  if (s.approach !== "stand") { i.down.add("forward"); if (s.approach !== "walk") i.down.add("sprint"); look(to); step(60); }
  if (s.approach === "jump") { i.tap("jump"); step(12); }
  if (s.approach === "chain" || s.approach === "fall") { const fall = s.approach === "fall"; p.pos.y = fall ? s.height + 6 : 6; p.vel.set(fall ? 6 : 24, fall ? -8 : 2, 0); p.move = { at: "air", since: 0.3, dived: false }; }
  look(to); p.hook(to); const start = p.eyePos().distanceTo(to); let held = true;
  for (let k = 0; k < 4 / DT && p.move.at === "hook"; k++) { look(to); step(1); if (p.move.at === "hook" && p.move.len > 0 && p.move.len < start * s.left) { look(aim); const y = p.pos.y; i.hit.add("jump"); step(1); held = false; return land(y); } }
  return land(p.pos.y);
  function land(from: number): Result {
    let lift = 0, g = 20, vy = p.vel.y; if (steer) i.down.clear();
    for (let k = 0; k < 8 / DT && (p.airborne || p.move.at === "mantle"); k++) { if (steer && !held && p.move.at === "air") aimFor(); step(1); if (p.move.at === "air" && p.vel.y < vy) g = g * 0.8 + 0.2 * Math.min(40, (vy - p.vel.y) / DT); vy = p.vel.y; lift = Math.max(lift, p.pos.y - from); }
    const touched = p.pos.x - aim.x; i.down.clear(); step(60); // hands off on touchdown, then a second to settle: a landing too fast for the roof still carries you off its far side
    function aimFor() {
      // where this arc comes down to the roof, from speed and gravity alone: forward if short of the spot, back if past it
      const dx = aim.x - p.pos.x, dz = aim.z - p.pos.z, far = Math.hypot(dx, dz), up = p.pos.y - s.height, disc = p.vel.y * p.vel.y + 2 * g * up; p.yaw = Math.atan2(-dx, -dz);
      const along = (p.vel.x * dx + p.vel.z * dz) / (far || 1), carry = disc < 0 ? 0 : along * (p.vel.y + Math.sqrt(disc)) / g;
      i.down.delete("forward"); i.down.delete("back"); if (disc < 0 || carry < far - 0.5) i.down.add("forward"); else if (carry > far + 0.5) i.down.add("back");
    }
    const on = p.pos.y > s.height - 0.3 && p.pos.x > -0.1 && p.pos.x < s.depth + 0.1;
    return { taper, steer, aiming, seed: s.seed, approach: s.approach, out: on ? "on" : p.pos.x >= s.depth ? "over" : "short", held, lift, past: Math.max(0, p.pos.x - s.depth), beyond: touched };
  }
}

function table(every: Result[]) { for (const steer of [false, true]) for (const aiming of [false, true]) { const all = every.filter((r) => r.steer === steer && r.aiming === aiming); if (!all.length) continue; console.log(`\n===== ${steer ? "steering for the spot in the air" : "holding forward in the air"}, ${aiming ? "throw aimed at where you look" : "whole throw"} =====`); section(all); } }
function section(all: Result[]) {
  // the releases no taper lands tell nothing apart, so score those some taper does
  const rode = all.filter((r) => r.held); if (rode.length) { console.log("riding the rope to its end, no release:"); for (const t of Object.keys(TAPERS).slice(0, 1)) { const l = rode.filter((r) => r.taper === t), c = (o: string) => (l.filter((r) => r.out === o).length / l.length * 100).toFixed(1) + "%"; console.log(`  on roof ${c("on")}, short ${c("short")}, over ${c("over")} of ${l.length} (the same for every taper)\n`); } }
  all = all.filter((r) => !r.held);
  const makeable = new Set(all.filter((r) => r.out === "on").map((r) => r.seed)); console.log(`${makeable.size} of ${new Set(all.map((r) => r.seed)).size} releases land on the roof with at least one taper; scored on those\n`);
  const rs = all.filter((r) => makeable.has(r.seed));
  const by = (l: Result[]) => { const n = l.length || 1, c = (o: string) => l.filter((r) => r.out === o).length, overs = l.filter((r) => r.out === "over"), let_go = l;
    return { on: c("on") / n, short: c("short") / n, over: c("over") / n, lift: let_go.reduce((a, r) => a + r.lift, 0) / n, past: overs.length ? overs.reduce((a, r) => a + r.past, 0) / overs.length : 0, n }; };
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`.padStart(7);
  console.log(`${"taper".padEnd(24)} ${"on roof".padStart(7)} ${"short".padStart(7)} ${"over".padStart(7)}  past by   lift   | over: stand   walk sprint   jump  chain   fall   (n per taper)`);
  for (const t of Object.keys(TAPERS)) { const l = rs.filter((r) => r.taper === t); if (!l.length) continue; const a = by(l);
    console.log(`${t.padEnd(24)} ${pct(a.on)} ${pct(a.short)} ${pct(a.over)}  ${a.past.toFixed(1).padStart(5)} m ${a.lift.toFixed(1).padStart(4)} m | ${APPROACHES.map((ap) => pct(by(l.filter((r) => r.approach === ap)).over)).join("")}   (${a.n})`); }
}

if (import.meta.main) {
  const arg = (k: string, d: string) => { const j = process.argv.indexOf(`--${k}`); return j < 0 ? d : process.argv[j + 1]!; };
  const merge = process.argv.indexOf("--merge");
  if (merge >= 0) { const rs: Result[] = []; for (const f of process.argv.slice(merge + 1)) rs.push(...(await Bun.file(f).json() as Result[])); table(rs); }
  else {
    const of = +arg("of", "1"), shard = +arg("shard", "0"), all = shots(+arg("samples", "2000")).filter((_, k) => k % of === shard), rs: Result[] = [], tapers = arg("tapers", Object.keys(TAPERS).join(",")).split(",");
    const t0 = performance.now(); for (const s of all) for (const t of tapers) for (const steer of [false, true]) for (const aiming of [false, true]) rs.push(fire(s, t, steer, aiming));
    const out = arg("out", ""); if (out) await Bun.write(out, JSON.stringify(rs)); else table(rs);
    console.error(`shard ${shard}/${of}: ${all.length} releases x ${tapers.length} tapers in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  }
  process.exit(0);
}
