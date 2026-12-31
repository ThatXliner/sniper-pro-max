import { Collision } from "../engine/collision";
import type { MapDef } from "../world/kit";
import type { Laid } from "./floor";
import { Nav } from "./nav";

export interface Ground extends Pick<MapDef, "bounds" | "wide"> { soup: { pos: Float32Array<ArrayBuffer>; surface: Uint8Array<ArrayBuffer>; solid: Uint8Array<ArrayBuffer> } }
const say = (m: Laid) => postMessage(m);
onmessage = ({ data }: MessageEvent<Ground>) => { const walls = new Collision(data.soup); say({ walls: walls.pack() }); say({ floor: new Nav(walls, data).pack() }); };
