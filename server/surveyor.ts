import { parentPort, workerData } from "node:worker_threads";
import { Collision } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { buildKit, loadMap } from "../src/world/build";

/** What the main thread needs to put a ground together without doing the slow part again. */
export type Survey = Awaited<ReturnType<typeof look>>;
async function look(id: string) {
  const def = await loadMap(id), { soup, panes } = buildKit(def), nav = new Nav(new Collision(soup), def), { lanes, spawns, posts } = def;
  // some maps only know where these are once they've been built
  return { places: { lanes, spawns, posts }, panes: panes.map(({ at, right, up, out, half }) => ({ at, right, up, out, half })), soup: { pos: new Float32Array(soup.pos), surface: new Uint8Array(soup.surface), solid: new Uint8Array(soup.solid) }, floor: nav.pack() };
}
/** Builds the one map this thread was started for, and hands it over. */
export async function survey() { parentPort!.postMessage(await look(workerData as string)); }
