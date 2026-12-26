import { Worker } from "node:worker_threads";
import { Collision } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { loadMap } from "../src/world/build";
import type { Survey } from "./surveyor";

/** How many grounds with nobody on them stay ready for whoever comes next. */
const SPARE = 6;

/** The maps that are ready to play on. Each is built the first time somebody asks for it, and the ones nobody has been on for longest are let go. */
export class Grounds<G> {
  /** the one asked for longest ago comes first */ private ready = new Map<string, { ground: Promise<G>; built: boolean }>();
  constructor(private build: (id: string) => Promise<G>, /** whether anybody is on it */ private busy: (id: string) => boolean, private spare = SPARE) {}
  /** Two people asking at once wait for the same one. */
  get(id: string): Promise<G> {
    const g = this.ready.get(id) ?? this.start(id); this.ready.delete(id); this.ready.set(id, g); return g.ground;
  }
  private start(id: string) {
    const made = { ground: this.build(id), built: false };
    made.ground.then(() => { made.built = true; this.tidy(); }, () => this.ready.delete(id)); return made;
  }
  /** Call when somebody leaves. */
  tidy() { const idle = [...this.ready].filter(([id, g]) => g.built && !this.busy(id)); for (const [id] of idle.slice(0, Math.max(0, idle.length - this.spare))) this.ready.delete(id); }
  has(id: string) { return this.ready.has(id); }
}

let queue: Promise<unknown> = Promise.resolve();
/** Builds a map on a thread of its own, one at a time. Finding the floor of a big one takes seconds, and every live match would stand still for them. */
export function survey(id: string) { const p = queue.then(() => build(id)); queue = p.catch(() => {}); return p; }
async function build(id: string) {
  const def = await loadMap(id), w = new Worker(Bun.main, { workerData: id });
  try {
    const { places, panes, soup, floor } = await new Promise<Survey>((ok, no) => { w.once("message", ok); w.once("error", no); w.once("exit", () => no(new Error(`${id} was never finished`))); }), collision = new Collision(soup);
    return { def: { ...def, ...places }, collision, panes, nav: Nav.unpack(floor, collision) };
  } finally { void w.terminate(); }
}
