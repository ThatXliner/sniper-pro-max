import { survey, type Solids } from "./nearness";
import type { V3 } from "../world/parts/forms";

export interface Share { soup: Solids; bounds: { min: V3; max: V3 }; nth: number; of: number }
onmessage = ({ data: { soup, bounds, nth, of } }: MessageEvent<Share>) => { const l = survey(soup, bounds, nth, of); postMessage(l, { transfer: [l.where.buffer, l.bricks.buffer, l.empty.buffer] }); };
