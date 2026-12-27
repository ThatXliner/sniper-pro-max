import { Collision } from "../engine/collision";
import type { MapDef } from "../world/kit";
import { Nav } from "./nav";

export interface Ground extends Pick<MapDef, "bounds" | "wide"> { soup: { pos: Float32Array<ArrayBuffer>; surface: Uint8Array<ArrayBuffer>; solid: Uint8Array<ArrayBuffer> } }
onmessage = ({ data }: MessageEvent<Ground>) => { postMessage(new Nav(new Collision(data.soup), data).pack()); };
