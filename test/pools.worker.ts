import * as THREE from "three";
import { Collision } from "../src/engine/collision";
import type { Action, Input } from "../src/engine/input";
import { Nav } from "../src/game/nav";
import { Player } from "../src/game/player";
import { buildKit, loadMap } from "../src/world/build";

/** A reachable pool. `reach` is the distance from its middle to clear the sides. `jump` is for walls or stones around it. */
export interface Pool {
  name: string;
  map: string;
  at: readonly [x: number, z: number];
  water: number;
  deep: number;
  reach: readonly [x: number, z: number];
  jump?: boolean;
}

const FRAME = 1 / 60;
const SIDES = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
const DOWN = new THREE.Vector3(0, -1, 0);
const keys = (down: Set<Action>, jump = false) => ({
  down,
  take: (a: Action) => jump && a === "jump",
  axis: (negative: Action, positive: Action) => Number(down.has(positive)) - Number(down.has(negative)),
}) as unknown as Input;
const IDLE = keys(new Set());
const FORWARD = keys(new Set(["forward"]));
const FORWARD_JUMP = keys(new Set(["forward"]), true);

function settle(world: Collision, x: number, y: number, z: number) {
  const player = new Player(world);
  player.spawn(new THREE.Vector3(x, y, z), 0);
  for (let t = 0; t < 1; t += FRAME) player.update(FRAME, IDLE, 0, 1);
  return player;
}

function checkPool(world: Collision, nav: Nav, home: THREE.Vector3, pool: Pool) {
  const [x, z] = pool.at;
  const wade = () => settle(world, x, pool.water + 0.1, z);
  const out = (pos: THREE.Vector3) => Math.abs(pos.x - x) > pool.reach[0] || Math.abs(pos.z - z) > pool.reach[1];
  const leaves = (yaw: number, every: number) => {
    const player = wade();
    player.yaw = yaw;
    for (let n = 0; n < 240 && !out(player.pos); n++) {
      player.update(FRAME, pool.jump && n % every === 0 ? FORWARD_JUMP : FORWARD, 0, 1);
    }
    return out(player.pos);
  };

  const depth = pool.water - wade().pos.y;
  // A jump straight off each landing from a standstill may never get going. Also try tapping it.
  const escapes = SIDES.map((yaw) => ({ yaw, out: leaves(yaw, 1) || leaves(yaw, 21) }));
  const hasPath = nav.path(new THREE.Vector3(x, pool.water - pool.deep, z), home) !== null;
  const distance = world.cast(new THREE.Vector3(x, pool.water + 0.5, z), DOWN, 2)?.distance;
  return { depth, escapes, hasPath, distance };
}

function checkBathtubs(world: Collision) {
  const results = [];
  for (const s of [1, -1]) for (const along of [-0.5, 0, 0.5]) {
    const player = settle(world, s * -31.12, 4.1, s * (57.85 + along));
    const settledY = player.pos.y;
    player.yaw = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    for (let t = 0; t < 2 && player.pos.y > 3.5; t += FRAME) player.update(FRAME, FORWARD_JUMP, 0, 1);
    results.push({ s, along, settledY, exitY: player.pos.y });
  }
  return results;
}

export interface MapChecks {
  pools: Record<string, ReturnType<typeof checkPool>>;
  bathtubs: ReturnType<typeof checkBathtubs>;
}

onmessage = async ({ data: { map, pools } }: MessageEvent<{ map: string; pools: Pool[] }>) => {
  const def = await loadMap(map);
  const world = new Collision(buildKit(def).soup);
  const nav = new Nav(world, def);
  const home = new THREE.Vector3(...def.spawns[0]![0]!);
  postMessage({
    pools: Object.fromEntries(pools.map((pool) => [pool.name, checkPool(world, nav, home, pool)])),
    bathtubs: map === "blockparty" ? checkBathtubs(world) : [],
  } satisfies MapChecks);
};
