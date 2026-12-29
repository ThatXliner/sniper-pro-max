/** Surveys sky-facing surfaces above street level on every map, binned by slope: `bun tools/roofgrip/survey.ts [map,map]`. */
import * as THREE from "three";
import { Collision } from "../../src/engine/world";
import { buildKit } from "../../src/world/build";
import { pick } from "../pick";

const BINS = [[0, 10], [10, 20], [20, 30], [30, 40], [40, 45], [45, 50.2], [50.2, 55], [55, 65]] as const;
const defs = await pick(process.argv[2]);
const step = 0.5, down = new THREE.Vector3(0, -1, 0), o = new THREE.Vector3();
const tot = BINS.map(() => 0); const rows: string[] = [];
const near: { map: string; ang: number; p: string }[] = [];
for (const def of defs) {
  const world = new Collision(buildKit(def).soup), { min, max } = def.bounds, hits: { y: number; ang: number; x: number; z: number }[] = [];
  for (let x = min[0]; x < max[0]; x += step) for (let z = min[2]; z < max[2]; z += step) {
    const h = world.cast(o.set(x, max[1] + 40, z), down, max[1] + 80 - min[1]); if (!h || h.normal.y <= 0.4) continue;
    hits.push({ y: h.point.y, ang: Math.acos(Math.min(1, h.normal.y)) * 180 / Math.PI, x, z });
  }
  const ys = hits.map((h) => h.y).sort((a, b) => a - b), base = ys[Math.floor(ys.length * 0.35)] ?? 0;
  const roofs = hits.filter((h) => h.y > base + 2.6), bins = BINS.map(() => 0);
  for (const r of roofs) { const i = BINS.findIndex(([a, b]) => r.ang >= a && r.ang < b); if (i >= 0) { bins[i] += step * step; tot[i] += step * step; } if (r.ang >= 38 && r.ang < 60 && Math.random() < 0.02) near.push({ map: def.name, ang: +r.ang.toFixed(1), p: `${r.x.toFixed(1)},${r.y.toFixed(1)},${r.z.toFixed(1)}` }); }
  rows.push(`${def.name.padEnd(16)} ${bins.map((b) => String(Math.round(b)).padStart(6)).join("")}`);
}
console.log(`${"map".padEnd(16)} ${BINS.map(([a, b]) => `${a}-${Math.round(b)}`.padStart(6)).join("")}   (m², sky-facing, >2.6 m above street)`);
for (const r of rows) console.log(r);
console.log(`${"TOTAL".padEnd(16)} ${tot.map((b) => String(Math.round(b)).padStart(6)).join("")}`);
console.log(JSON.stringify(near.slice(0, 200)));
