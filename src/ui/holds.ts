import { zeroLift, type Flight, type Rifle } from "../game/config";

/** Half the height of the scope picture, as a share of the height of the screen. Its drawing runs from -100 to 100. */
export const GLASS = 0.43;
/** How far to raise the barrel to hit something level with you at this distance. A slow bullet falls far enough that a straight-line guess comes up short. */
const raise = (r: Flight, metres: number) => Math.asin(Math.min(1, (r.drop * metres) / r.velocity ** 2)) / 2;
/** How far down the scope picture a round lands when it has flown this far, for a camera with this field of view. */
export const landsAt = (r: Flight, metres: number, fov: number) => (Math.tan(raise(r, metres) - zeroLift(r)) * 100 * 0.5) / GLASS / Math.tan((fov * Math.PI) / 360);
/** Distances on the ladder. */
export const RUNGS = [50, 75, 100, 125, 150, 200, 250, 300];
/** Below this there's only the rim. */
const EDGE = 96;
/** The rungs that fit in the glass, top to bottom. They spread out as you zoom in, so the last ones slide off the bottom. */
export const ladder = (r: Rifle, fov: number) => (r.drop ? RUNGS.map((metres) => ({ metres, y: landsAt(r, metres, fov) })).filter((m) => m.y < EDGE) : []);

/** Range marks under the crosshair, placed where this round lands at each distance. A round too fast for them to come apart from the crosshair gets none. */
export function holds(r: Rifle, fov: number, reach: number) {
  if (!r.drop) return "";
  if (r.scope === "ladder") {
    let last = 0; return ladder(r, fov).map(({ metres, y }) => { const big = metres % 100 === 0, half = big ? 9 : metres % 50 === 0 ? 6 : 3, at = y.toFixed(2), said = metres % 50 === 0 && y - last > 4.2; if (said) last = y; return `<path d="M${-half} ${at}H${half}"/>${said ? `<text x="${half + 1.8}" y="${(y + 1.2).toFixed(1)}">${metres} m</text>` : ""}`; }).join("");
  }
  const marks = reach > 1.5 ? [80, 120, 160] : [40, 60, 80], y = marks.map((d) => landsAt(r, d, fov)), roomy = y[1]! - y[0]! > 3.2; if (y[2]! < 2) return "";
  return y.map((v, i) => `<path d="M${i - 4} ${v.toFixed(1)}H${4 - i}"/>${roomy ? `<text x="6" y="${(v + 1.1).toFixed(1)}">${marks[i]}</text>` : ""}`).join("");
}
