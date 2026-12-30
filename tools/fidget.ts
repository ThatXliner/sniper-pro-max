/** How restless bots look: bun tools/fidget.ts [secs] [maps] [levels]. Per bot-minute: stops and starts, sharp turns of where its feet go, swaps between peeking and hiding, and how far its view swings with nobody to look at. */
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import type { Bot, Squad } from "../src/game/bots";
import type { Difficulty } from "../src/game/config";
import { Nav } from "../src/game/nav";
import { buildKit } from "../src/world/build";
import { play } from "./bots";
import { pick } from "./pick";

const [secs = "150", maps = "souk,annex,quarry", levels = "chill,normal"] = process.argv.slice(2), out: Record<string, unknown>[] = [];
for (const map of await pick(maps)) {
  const world = new Collision(buildKit(map).soup), nav = new Nav(world, map);
  for (const level of levels.split(",")) {
    const why = new Map<string, number>(); let peeking = 0, swaying = 0, ticks = 0, stops = 0, turns = 0, swaps = 0, sweep = 0, idle = 0; const was = new Map<string, { moving: boolean; dir: THREE.Vector2 | null; do: string; yaw: number }>();
    play(map, world, nav, level as Difficulty, +secs, (squad: Squad) => {
      for (const b of squad.bots as Bot[]) {
        if (b.team !== 1 || !b.alive) continue; ticks++; const k = `${b.id}.${b.life}`, sp = Math.hypot(b.vel.x, b.vel.z), moving = sp > 0.6, p = was.get(k);
        if (b.brain.do === "peek" && b.seen) { peeking++; if (moving) swaying++; }
        const dir = moving ? new THREE.Vector2(b.vel.x, b.vel.z).normalize() : null;
        if (p) {
          if (p.moving && !moving) { stops++; const w = `${b.brain.do}${b.seen ? "+seen" : ""}`; why.set(w, (why.get(w) ?? 0) + 1); }
          if (p.dir && dir && p.dir.dot(dir) < Math.cos(Math.PI / 2)) turns++;
          if (p.do !== b.brain.do && (b.brain.do === "peek" || b.brain.do === "hide") && (p.do === "peek" || p.do === "hide")) swaps++;
          if (!b.target) { idle++; let d = b.yaw - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); sweep += Math.abs(d); }
        }
        was.set(k, { moving, dir: dir ?? p?.dir ?? null, do: b.brain.do, yaw: b.yaw });
      }
    });
    console.error(map.id, level, "stops in:", JSON.stringify(Object.fromEntries([...why].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w, n]) => [w, +((n / ticks) * 3600).toFixed(1)]))));
    const perMin = (n: number) => +((n / ticks) * 3600).toFixed(1);
    out.push({ map: map.id, level, "stops/min": perMin(stops), "sharp turns/min": perMin(turns), "peek-hide swaps/min": perMin(swaps), "moving while peeking at you": `${Math.round((100 * swaying) / peeking)}%`, "idle view swing °/s": +((sweep / idle) * 60 * 180 / Math.PI).toFixed(1) });
  }
}
console.table(out); process.exit(0);
