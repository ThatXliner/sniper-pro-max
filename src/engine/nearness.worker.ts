import { measure, type Solids } from "./nearness";
import type { V3 } from "../world/parts/forms";

onmessage = (e: MessageEvent<{ soup: Solids; bounds: { min: V3; max: V3 } }>) => { const r = measure(e.data.soup, e.data.bounds); postMessage(r, { transfer: [r.index.buffer, r.bricks.buffer] as Transferable[] }); };
