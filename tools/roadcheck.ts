/** Run `bun tools/roadcheck.ts [map,map]` to survey solid paving and slab edges next to terrain.
 * Raised cover and platforms can also appear among the blocked approaches. */
import { Vector3 } from "three";
import { Collision } from "../src/engine/collision";
import type { Input } from "../src/engine/input";
import { BODY_RADIUS, Player } from "../src/game/player";
import { buildKit } from "../src/world/build";
import type { Kit, MapDef } from "../src/world/kit";
import { SURFACE_IDS, type SurfaceId } from "../src/world/surfaces";
import { pick } from "./pick";

const paving = new Set<SurfaceId>(["asphalt", "tarmac", "cracked", "slab", "concrete", "cobble", "sandstone", "blocks"]);
const terrain = new Set<SurfaceId>(["sand", "grit", "cracked", "gravel", "mud", "rubble", "grass", "meadow", "soil", "snow", "needles", "jungle", "leafLitter"]);
const down = new Vector3(0, -1, 0);
const forward = { down: new Set(["forward"]), take: () => false, axis: (_: string, to: string) => Number(to === "forward") } as unknown as Input;
const run = { ...forward, down: new Set(["forward", "sprint"]) } as unknown as Input;
const ground = (world: Collision, p: Vector3) => world.cast(p.clone().addScaledVector(down, -1.3), down, 2.6);
const at = (p: Vector3) => p.toArray().map((v) => v.toFixed(2)).join(", ");

interface Edge { a: Vector3; b: Vector3; surface: SurfaceId }

export function approachDirection(inward: Vector3, degrees: number) {
  const yaw = Math.atan2(-inward.x, -inward.z) + degrees * Math.PI / 180;
  return new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
}

/** The directed perimeter of upward-facing paving. Matching edges of adjoining triangles cancel. */
function perimeter({ pos, surface, solid }: Kit["soup"]) {
  const edges = new Map<string, Edge>();
  const key = (p: Vector3) => p.toArray().map((v) => Math.round(v * 1000)).join(",");
  for (let i = 0; i < surface.length; i++) {
    const s = SURFACE_IDS[surface[i]!]!;
    if (solid[i] !== 1 || !paving.has(s)) continue;
    const a = new Vector3().fromArray(pos, i * 9), b = new Vector3().fromArray(pos, i * 9 + 3), c = new Vector3().fromArray(pos, i * 9 + 6);
    if (b.clone().sub(a).cross(c.clone().sub(a)).normalize().y < 0.75) continue;
    for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
      const f = key(u), t = key(v);
      if (!edges.delete(`${s}/${t}/${f}`)) edges.set(`${s}/${f}/${t}`, { a: u, b: v, surface: s });
    }
  }
  return edges.values();
}

/** Holds forward until the player is standing on the far side or runs out of time. */
export function walkAcross(world: Collision, edge: Vector3, inward: Vector3, direction: Vector3, start: Vector3, goalY: number, sprint = false) {
  const player = new Player(world);
  player.place(start, Math.atan2(-direction.x, -direction.z), 0);
  for (let frame = 0; frame < 72; frame++) {
    player.update(1 / 60, sprint ? run : forward, 0, 1);
    const depth = (player.pos.x - edge.x) * inward.x + (player.pos.z - edge.z) * inward.z;
    if (depth > BODY_RADIUS && player.grounded && player.pos.y > goalY - 0.12) return { crossed: true, player };
  }
  return { crossed: false, player };
}

function check(def: MapDef) {
  const kit = buildKit(def), world = new Collision(kit.soup);
  const { min, max } = def.bounds;
  const inside = (p: Vector3) => p.x > min[0] + 1 && p.x < max[0] - 1 && p.z > min[2] + 1 && p.z < max[2] - 1;
  let tried = 0;
  const failures: string[] = [];
  for (const { a, b, surface } of perimeter(kit.soup)) {
    const inward = new Vector3(b.z - a.z, 0, a.x - b.x).normalize();
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.75);
    for (let s = 0; s < steps; s++) {
      const edge = a.clone().lerp(b, (s + 0.5) / steps);
      if (!inside(edge)) continue;
      const lip = ground(world, edge.clone().addScaledVector(inward, 0.08));
      const shoulder = ground(world, edge.clone().addScaledVector(inward, -0.08));
      if (!lip || lip.surface !== surface || Math.abs(lip.point.y - edge.y) > 0.08 ||
          !shoulder || shoulder.normal.y < 0.65 || !terrain.has(shoulder.surface) ||
          shoulder.surface === surface || shoulder.point.y > lip.point.y + 0.08) continue;
      for (const degrees of [-35, 0, 35]) {
        const dir = approachDirection(inward, degrees);
        const start = ground(world, edge.clone().addScaledVector(dir, -1.4));
        const goal = ground(world, edge.clone().addScaledVector(dir, 0.9));
        if (!start || !goal || !terrain.has(start.surface) || start.normal.y < 0.65 ||
            goal.surface !== surface || goal.normal.y < 0.75 ||
            Math.abs(goal.point.y - lip.point.y) > 0.18 || Math.abs(start.point.y - shoulder.point.y) > 0.4) continue;
        // Probe above the lip along the width of the body for cover on the way.
        const high = Math.max(lip.point.y, goal.point.y, start.point.y);
        const right = new Vector3(dir.z, 0, -dir.x);
        const clear = [-BODY_RADIUS, 0, BODY_RADIUS].every((offset) => [0.12, 0.6, 1.6].every((y) =>
          world.clear(start.point.clone().addScaledVector(right, offset).setY(high + y), goal.point.clone().addScaledVector(right, offset).setY(high + y))));
        if (!clear || [start.point, goal.point].some((p) => world.fenced(p.clone().setY(p.y + 0.9)))) continue;
        tried++;
        const { crossed, player } = walkAcross(world, edge, inward, dir, start.point, goal.point.y);
        if (!crossed) failures.push(`${shoulder.surface} → ${surface} at (${at(edge)}), ${degrees}°: ${(lip.point.y - shoulder.point.y).toFixed(2)} m lip, ends at (${at(player.pos)}) at ${player.speed.toFixed(1)} m/s`);
      }
    }
  }
  return { tried, failures };
}

if (import.meta.main) {
  let failed = 0;
  for (const def of await pick(process.argv[2])) {
    const { tried, failures } = check(def);
    failed += failures.length;
    console.log(`${def.id}: ${failures.length} blocked of ${tried} approaches`);
    for (const failure of failures) console.log(`  ${failure}`);
  }
  process.exit(failed ? 1 : 0);
}
