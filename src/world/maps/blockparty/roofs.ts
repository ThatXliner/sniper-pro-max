import type { V3 } from "../../parts/mesh";

/** The strips and patches a flat roof comes with, which are the same all over the map. `y` is the top of the floor. */
export const felt = (y: number) => (surf: string, a: V3, b: V3, c: V3) => surf === "rubber" ? [a, b, c].every((p) => p[1] > y - 0.021 && p[1] < y + 0.007) : surf === "tarRoof" && [a, b, c].some((p) => p[1] > y + 0.002) && [a, b, c].every((p) => p[1] < y + 0.1);
