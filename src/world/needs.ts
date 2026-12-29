import type { Kit } from "./kit";
import type { PropId } from "./props";
import type { SurfaceId } from "./surfaces";

/** What has to be downloaded to show a map, apart from its light. It's kept with the baked light, so that can start before the map is built. It's only a head start: anything it leaves out is fetched once the map is there. */
export interface Needs { surfaces: SurfaceId[]; props: PropId[] }
export const needsOf = (kit: Pick<Kit, "batches" | "props">): Needs => ({ surfaces: [...kit.batches.keys()].sort(), props: [...new Set(kit.props.map((p) => p.id))].sort() });
