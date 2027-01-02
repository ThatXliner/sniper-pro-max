// bun feel.ts <secs> <maps> <levels>   run from the repo root via: bun <this> ...
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Squad, type Bot } from "../src/game/bots";
import { DIFFICULTY, GROWN, LOBBY, seasoned, type Difficulty } from "../src/game/config";
import { WALK } from "../src/game/player";
import { Nav } from "../src/game/nav";
import { buildKit } from "../src/world/build";
import { play } from "./bots";
import { pick } from "./pick";

const [secs = "150", maps = "souk,annex,quarry", levels = "chill,normal,sharp,sweaty"] = process.argv.slice(2);
let spent = 0, calls = 0; const upd = Squad.prototype.update; Squad.prototype.update = function (dt: number) { const t = performance.now(); upd.call(this, dt); spent += performance.now() - t; calls++; };
const BINS = [15, 35, 60, 999], bin = (d: number) => BINS.findIndex((b) => d < b);
type Ep = { t0: number; range: number; last: number };
const out: Record<string, unknown>[] = [];
for (const map of await pick(maps)) {
  const world = new Collision(buildKit(map).soup), nav = new Nav(world, map);
  for (const level of levels.split(",")) {
    const base = (level === "live" ? "normal" : level.replace(/30$/, "")) as Difficulty, skill = (level.endsWith("30") ? seasoned(DIFFICULTY[base], GROWN) : DIFFICULTY[base]) as (typeof DIFFICULTY)[Difficulty]; let walk = 0, run = 0, speed = 0; const moves = new Map<string, number>();
    let t = 0; const open = new Map<string, Ep>(), mag = new Map<string, number>(), lat: number[][] = BINS.map(() => []), dropped: number[] = BINS.map(() => 0), still = new Map<string, number>(); let ticks = 0, stillTicks = 0, idleOpen = 0; const guns = new Map<string, number>(), lives = new Set<string>();
    const v = new THREE.Vector3(), d = new THREE.Vector3();
    const r = play(map, world, nav, base, +secs, (squad) => {
      t += 1 / 60; const me = (squad as unknown as { people(): { pos: THREE.Vector3; chest(o: THREE.Vector3): THREE.Vector3 }[] }).people()[0]!;
      for (const b of squad.bots as Bot[]) {
        const k = `${b.id}.${b.life}`;
        if (b.team !== 1) continue;
        if (!b.alive) { const e = open.get(k); if (e) { dropped[bin(e.range)]!++; open.delete(k); } continue; }
        if (!lives.has(k)) { lives.add(k); guns.set(b.held.id, (guns.get(b.held.id) ?? 0) + 1); }
        ticks++; const sp = Math.hypot(b.vel.x, b.vel.z); speed += sp; if (sp > WALK * 1.1) run++; else if (sp >= 0.3) walk++; if (b.move !== "ground") moves.set(b.move, (moves.get(b.move) ?? 0) + 1);
        if (sp < 0.3) { stillTicks++; const s = `${b.brain.do}${b.seen ? "+seen" : ""}`; still.set(s, (still.get(s) ?? 0) + 1); const knows = b.target || (b.memory.lost && b.memory.lost.until > t) || b.memory.mind; if (!knows && b.brain.do !== "hide") idleOpen++; }
        const view = b.seen && b.target === (me as unknown), eye = b.rig.j.head; d.copy(me.chest(v)).sub(eye).normalize(); const facing = b.view(v, 0).angleTo(d) < 0.26;
        const shot = (mag.get(k) ?? b.mag) > b.mag; mag.set(k, b.mag);
        let e = open.get(k);
        if (view) { if (!e && facing) open.set(k, (e = { t0: t, range: eye.distanceTo(me.chest(v)), last: t })); if (e) e.last = t; }
        if (e && shot && b.target === (me as unknown)) { lat[bin(e.range)]!.push(t - e.t0); open.delete(k); continue; }
        if (e && t - e.last > 1) { dropped[bin(e.range)]!++; open.delete(k); }
      }
    }, skill, level === "live" ? LOBBY.map(({ level, share }) => ({ skill: DIFFICULTY[level], share })) : []);
    const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? +s[Math.floor(s.length / 2)]!.toFixed(2) : "-"; }, p90 = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? +s[Math.floor(s.length * 0.9)]!.toFixed(2) : "-"; };
    const row: Record<string, unknown> = { map: map.id, level, still: `${Math.round((100 * stillTicks) / ticks)}%`, "idle, knows nothing": `${Math.round((100 * idleOpen) / ticks)}%`, walk: `${Math.round((100 * walk) / ticks)}%`, sprint: `${Math.round((100 * run) / ticks)}%`, "mean m/s": +(speed / ticks).toFixed(2), "fancy moves": `${(100 * [...moves.values()].reduce((a, b) => a + b, 0) / ticks).toFixed(1)}%` };
    BINS.forEach((b, i) => { const n = lat[i]!.length + dropped[i]!; row[`<${b}m`] = n ? `${med(lat[i]!)}/${p90(lat[i]!)} s, ${Math.round((100 * lat[i]!.length) / n)}% of ${n}` : "-"; });
    row["kills/min"] = r["kills/min"]; row["smokes/min"] = r["smokes/min"];
    out.push(row);
    console.error(map.id, level, "still by state:", Object.fromEntries([...still].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([s, n]) => [s, `${((100 * n) / ticks).toFixed(1)}%`])));
    console.error(map.id, level, "moves:", Object.fromEntries([...moves].map(([m, n]) => [m, `${((100 * n) / ticks).toFixed(1)}%`])));
    console.error(map.id, level, "guns:", Object.fromEntries([...guns].sort((a, b) => b[1] - a[1]).map(([g, n]) => [g, n])));
  }
}
console.table(out);
console.log(`squad.update: ${((spent / calls) * 1000).toFixed(1)} us/call over ${calls}`);
process.exit(0);
