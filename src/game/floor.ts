import type { Collision } from "../engine/collision";
import type { MapDef } from "../world/kit";
import type { Ground } from "./floor.worker";
import { Nav } from "./nav";

/** Works out where feet can go on another thread, while the map downloads: it's seconds of rays on a big one. Give what comes back the walls and it's a `Nav`. Without another thread to be had, the seconds are spent then. */
export function layFloor(soup: ConstructorParameters<typeof Collision>[0], { bounds, wide }: Pick<MapDef, "bounds" | "wide">): Promise<(walls: Collision) => Nav> {
  return new Promise((done) => {
    const here = () => done((walls) => new Nav(walls, { bounds, wide })); let w: Worker; try { w = new Worker(new URL("./floor.worker.ts", import.meta.url), { type: "module" }); } catch { here(); return; }
    // only what's solid matters, and that's less than a fifth of some maps
    const solid: number[] = []; for (let i = 0; i < soup.solid.length; i++) if (soup.solid[i]) solid.push(i); const pos = new Float32Array(solid.length * 9), ground: Ground = { soup: { pos, surface: Uint8Array.from(solid, (t) => soup.surface[t]!), solid: Uint8Array.from(solid, (t) => soup.solid[t]!) }, bounds, wide };
    solid.forEach((t, k) => { for (let i = 0; i < 9; i++) pos[k * 9 + i] = soup.pos[t * 9 + i]!; });
    w.onmessage = (e: MessageEvent<ReturnType<Nav["pack"]>>) => { w.terminate(); done((walls) => Nav.unpack(e.data, walls)); }; w.onerror = () => { w.terminate(); here(); }; w.postMessage(ground, [pos.buffer, ground.soup.surface.buffer, ground.soup.solid.buffer]);
  });
}
