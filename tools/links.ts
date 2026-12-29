/** Finds the ways round each map that walking can't manage: `bun tools/links.ts [map,map] [current|core|both, both]`. Runs, jumps, climbs and drops off every edge of the floor with your own legs under each physics, keeps what saves a good stretch of walking and comes off every time under every one of them, and writes them to `src/world/links/`, a file for each map, so several of these can run at once. Run it after moving geometry. */
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import type { Physics } from "../src/game/config";
import { KINDS, TRIALS, attempt, leaps, type Link, type LinkKind, type Row } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { buildKit } from "../src/world/build";
import { cardOf } from "../src/world/catalogue";
import type { MapDef } from "../src/world/kit";
import { pick } from "./pick";

const DIR = process.env.OUT ?? "src/world/links", WAYS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(Math.sin((i * Math.PI) / 4), 0, -Math.cos((i * Math.PI) / 4))), DOWN = new THREE.Vector3(0, -1, 0);
const r2 = (n: number) => Math.round(n * 100) / 100;
/** Two links this close at both ends are the same one. */
const APART = 1.4;
/** Plenty for any map, and it keeps the file small enough to load with the game. */
const MOST = 700;

export function find(def: MapDef, physics: readonly Physics[] = ["current", "core"]) {
  const world = new Collision(buildKit(def).soup), nav = new Nav(world, def), at = (i: number) => new THREE.Vector3(nav.x[i]!, nav.y[i]!, nav.z[i]!), found: (Link & { saves: number })[] = []; let runs = 0;
  const { links: steps, cell, col, nx, min } = nav as unknown as { links: Int32Array; cell: number; col: Map<number, number[]>; nx: number; min: THREE.Vector3 }, under = (x: number, z: number) => col.get(Math.floor((z - min.z) / cell) * nx + Math.floor((x - min.x) / cell)) ?? [];
  // how far there is to walk from here to everything near, given up on past `far` metres
  const walks = (s: number, far: number) => { const d = new Map([[s, 0]]); let q = [s]; for (let r = 0; r < far; r += cell) { const next: number[] = []; for (const i of q) for (let k = 0; k < 8; k++) { const j = steps[i * 8 + k]!, n = d.get(i)! + (k < 4 ? cell : cell * 1.414); if (j >= 0 && n < (d.get(j) ?? Infinity) - 1e-3) { d.set(j, n); next.push(j); } } q = next; } return d; };
  for (let i = 0; i < nav.size; i++) {
    const here = at(i); if (![0, 1, 2, 3, 4, 5, 6, 7].some((k) => steps[i * 8 + k]! < 0)) continue; let near: Map<number, number> | null = null;
    for (const d of WAYS) {
      if (nav.open(here, here.clone().addScaledVector(d, cell * 1.5))) continue;
      // most walls have nothing behind them worth jumping for
      const goals: { on: number; up: number }[] = []; for (let on = 1; on < 7; on += cell) for (const j of under(here.x + d.x * on, here.z + d.z * on)) { const up = nav.y[j]! - here.y; if (up > 4.9 || up < -8) continue; near ??= walks(i, 14); if ((near.get(j) ?? 99) > on * 1.42 + 4) goals.push({ on, up }); }
      const goal = (lo: number, hi: number, from: number, to: number) => goals.some((g) => g.up >= lo && g.up <= hi && g.on >= from && g.on <= to), done = (kind: LinkKind) => found.some((f) => f.kind === kind && f.from.distanceToSquared(here) < 1 && (f.to.x - f.from.x) * d.x + (f.to.z - f.from.z) * d.z > 0.9 * Math.hypot(f.to.x - f.from.x, f.to.z - f.from.z)); if (!goals.length) continue;
      const wall = [0.5, 1, 1.5].map((h) => world.cast(here.clone().setY(here.y + h), d, 1.3)).filter((h) => h && Math.abs(h.normal.y) < 0.4), tries: [LinkKind, back: number, far: number][] = [];
      if (wall.length) { if (goal(-8, 3.8, 1, 3.6)) tries.push(["vault", 0, 2.4]); if (wall.length === 3 && goal(3, 4.9, 1, 2.6)) tries.push(["super", 0, 2], ["double", 0, 2]); }
      else { const lip = world.cast(here.clone().addScaledVector(d, 0.9).setY(here.y + 0.3), DOWN, 0.8); if (lip) continue; if (goal(-8, -0.4, 1, 3.6)) tries.push(["drop", 0, 2.4]); if (goal(-2.5, 1.2, 2, 4.6)) tries.push(["gap", 1.8, 4]); if (goal(-2.5, 1, 4, 7)) tries.push(["leap", 2.2, 6]); }
      kinds: for (const [kind, back, far] of tries) for (const ph of physics) {
        if (kind !== "vault" && back === 0 && done(kind)) continue;
        const from = here.clone().addScaledVector(d, -back); if (back) { const b = nav.nearest(from, 1, true); if (b < 0 || !nav.open(at(b), here)) continue; from.copy(at(b)); }
        const l: Link = { kind, from, to: here.clone().addScaledVector(d, far), at: back ? Math.max(0.2, from.distanceTo(here) + 0.1) : 0, secs: 0 }, flown = land(world, l, ph); runs++; if (!flown) continue;
        const j = nav.nearest(flown.at, 2, true), to = j < 0 ? null : at(j); if (!to || Math.hypot(to.x - flown.at.x, to.z - flown.at.z) > 0.6 || Math.abs(to.y - flown.at.y) > 0.4 || to.distanceTo(from) < 1) continue;
        const long = (near!.get(j) ?? (nav.region[j] === nav.region[i] ? 30 : 60)) + back, saves = long - Math.max(flown.secs * 7, to.distanceTo(from)); if (saves < 4) continue;
        const rise = to.y - from.y; found.push({ ...l, kind: kind === "vault" ? (flown.low ? "window" : rise > 0.8 ? "climb" : "vault") : kind, to, saves }); if (kind !== "drop") break kinds;
      }
    }
  }
  // the most useful first, and only one of any two that do the same job. A plain jump beats a clever one
  const plain = (k: LinkKind) => (k === "super" || k === "double" ? 0.5 : k === "leap" ? 0.8 : 1); found.sort((a, b) => b.saves * plain(b.kind) - a.saves * plain(a.kind)); const kept: Link[] = [];
  for (const l of found) { if (kept.length >= MOST) break; /* tried as they're written down: half a centimetre is the difference at some edges */ for (const v of [l.from, l.to]) v.set(r2(v.x), r2(v.y), r2(v.z)); l.at = r2(l.at); if (kept.some((k) => k.from.distanceTo(l.from) < APART && k.to.distanceTo(l.to) < APART)) continue; let secs = 0; if (!physics.every((ph) => TRIALS.every((t) => { const r = attempt(world, l, { ...t, flow: l.kind === "double" || t.flow, physics: ph }); runs++; secs = Math.max(secs, r.secs); return r.ok; }))) continue; kept.push({ ...l, secs }); }
  // nothing that only leads somewhere you can't get out of
  const { from } = leaps(nav, kept), used = new Set([...from.values()].flat().map((e) => e.link)), links = kept.filter((l) => used.has(l)); return { links, nav, runs, found: found.length };
}
/** Where one try ends up, whether or not that's where it was aimed. */
function land(world: Collision, l: Link, physics: Physics): { at: THREE.Vector3; secs: number; low: boolean } | null {
  const wide = { ...l, to: l.to.clone() }; let r = attempt(world, wide, { physics }); if (!r.ok) { if (r.at.distanceTo(l.from) < 0.9 || r.at.y < l.from.y - 9) return null; wide.to.copy(r.at); r = attempt(world, wide, { physics }); if (!r.ok) return null; }
  const mid = l.from.clone().lerp(r.at, 0.5).setY(Math.max(l.from.y, r.at.y) + 1.75), low = l.kind === "vault" && !world.clear(mid.clone().setY(mid.y - 0.5), mid.clone().setY(mid.y + 1.2)); return { at: r.at, secs: r.secs, low };
}
if (import.meta.main) {
  const [only, under = "both"] = process.argv.slice(2), physics: Physics[] = under === "both" ? ["current", "core"] : under === "current" || under === "core" ? [under] : []; if (!physics.length) throw new Error(`physics is current, core or both, not ${under}`);
  for (const def of await pick(only)) {
    const cpu = process.cpuUsage().user, { links, nav, runs, found } = find(def, physics), n = (k: LinkKind) => links.filter((l) => l.kind === k).length, rows = links.map((l) => [KINDS.indexOf(l.kind), ...l.from.toArray(), ...l.to.toArray(), l.at, l.secs].map(r2) as Row);
    console.log(`${def.id}: ${links.length} links of ${found} found (${KINDS.map((k) => `${n(k)} ${k}`).join(", ")}), ${leaps(nav, links).open.size - 1} places you can't walk to, ${runs} runs, ${Math.round((process.cpuUsage().user - cpu) / 1e6)} s`);
    await Bun.write(`${DIR}/${def.id}.json`, `${JSON.stringify({ cells: nav.size, rows })}\n`);
    if (!cardOf(def.id)!.links) console.log(`  now give it \`links: () => import("./links/${def.id}.json")\` in src/world/catalogue.ts`);
  }
  process.exit(0); // it could hang here for ever with its work done
}
