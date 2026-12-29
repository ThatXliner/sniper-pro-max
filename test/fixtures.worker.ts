import type { Board } from "../src/game/fixtures";
import { buildKit } from "../src/world/build";
import { cardOf } from "../src/world/catalogue";
import { lightsOf } from "../src/world/lights";
import type { SurfaceId } from "../src/world/surfaces";

const fixtureMaps = ["bigear", "lastorders", "annex", "rooftops", "crossingguard", "evensong", "coldhalt"] as const;
export type FixtureMap = (typeof fixtureMaps)[number];

async function inspect(id: string) {
  const map = cardOf(id);
  if (!map) throw new Error(`Unknown fixture map ${id}`);
  const kit = buildKit((await map.load()).default);
  const hung = kit.hung.map((h) => h.drawn.body);
  const lights = lightsOf(kit.batches, hung);
  const seen = new Map<number, Map<SurfaceId, Set<number>>>();
  for (const { on, corners } of lights) {
    let surfaces = seen.get(on);
    if (!surfaces) seen.set(on, (surfaces = new Map()));
    for (const { surf, list } of corners) {
      let vertices = surfaces.get(surf);
      if (!vertices) surfaces.set(surf, (vertices = new Set()));
      for (const v of list) {
        if (vertices.has(v)) throw new Error(`${id} ${surf} ${v} is in two lights`);
        vertices.add(v);
      }
    }
  }

  const radii = lights.map((light) => light.r);
  if (!(fixtureMaps as readonly string[]).includes(id)) return { radii };
  // Keep the original vertex indices for fixture raycasts, leaving unrelated static surfaces on the worker.
  const surfaces = new Set(lights.filter((light) => light.on < 0).flatMap((light) => light.corners.map((corner) => corner.surf)));
  const batches = new Map([...kit.batches].filter(([surf]) => surfaces.has(surf)));
  const board: Board = { lights, works: kit.works, batches, hung };
  const bells = kit.bells.map(({ at, toll }) => ({ at, toll }));
  const soup = id === "rooftops" ? {
    pos: Float32Array.from(kit.soup.pos),
    surface: Uint8Array.from(kit.soup.surface),
    solid: Uint8Array.from(kit.soup.solid),
  } : undefined;
  return { radii, fixture: { board, bells, soup } };
}

export type FixtureReport =
  | Awaited<ReturnType<typeof inspect>>
  | { error: string };

self.onmessage = async ({ data: id }: MessageEvent<string>) => {
  try {
    const report = await inspect(id), soup = report.fixture?.soup;
    postMessage(report, soup ? [soup.pos.buffer, soup.surface.buffer, soup.solid.buffer] : []);
  } catch (error) {
    postMessage({ error: error instanceof Error ? error.stack ?? error.message : String(error) });
  }
};
