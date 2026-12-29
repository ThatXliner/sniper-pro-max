import type { Kit, MapPlan } from "../kit";
import { lit } from "../parts/moods";
import type { V3 } from "../parts/forms";
import { middle } from "./blockparty/middle";
import { cull } from "./blockparty/cull";
import { fold } from "./blockparty/fold";
import { plainer } from "./blockparty/layers";
import { DECK, plan, PLAT, renamed } from "./blockparty/kit";
import { south } from "./blockparty/south";
import { park } from "./blockparty/park";
import { railway } from "./blockparty/rail";
import { street } from "./blockparty/street";

/*
 * Six downtown blocks the morning after, or the evening after that. A broad avenue runs the whole length, with the elevated railway across the middle of it and a duck the size of a house moored over the station.
 * Drawn for the south (z > 0) and turned half way round for the north. East of the avenue: a park, then a car park and the tall tower. West: the arcade and an office, then the hotel, more offices and a warehouse.
 * Ways across: the avenue under the railway, the side streets, the park, the railway itself through the train, and the roofs: hotel, a glass bridge over the avenue, the car park, the tower's terrace; or hotel, footbridge, arcade, station.
 */
function half(k: Kit) { street(k); railway(k); park(k); south(k); fights(); }

function fights() {
  const far = { marksman: true };
  // roofs and bridges
  plan.line([-30, 56.4], [-16, 56.4], 13.2, [0, -1], 2, far); plan.line([16, 56.4], [32, 56.4], 12.8, [0, -1], 2, far); plan.line([-55.4, 56.4], [-52.6, 56.4], 9.9, [0, -1], 1, far); plan.line([-34, 14.3], [-26, 14.3], 7.8, [0, -1], 2); plan.line([57, 57], [70, 57], 12.8, [0, -1], 1, far);
  plan.row(9.6, {}, [17, 60.5, 15, 60.5], [26, 59, 26, 57.2]); plan.row(6.4, {}, [22, 59, 22, 57.2]); plan.row(PLAT, {}, [1.9, 7.6, 1.9, 6.4], [12, 7.6, 12, 6.6], [8.2, 7.6, 8.2, 6.4], [-10, 7.6, -10, 6.4], [16, 7.6, 16, 6.4]); plan.row(DECK, {}, [-52, 1, -52, 3.6], [68, 1, 68, 3.6], [55.4, 3.7, 55.4, 2.4], [-35.4, 3.7, -35.4, 2.4], [-67.6, 3.7, -67.6, 2.4]);
  // doorways of the shops you can go into: the shed, the garage and the parade office
  plan.row(0.13, {}, [-44.9, 57.2, -46.4, 55.4], [-67.4, 34.6, -69, 36.8], [-15.6, 82.9, -13.6, 84.4]);
  // the street: behind stalls, floats and planters
  plan.row(0, {}, [-6.6, 27.6, -5, 25.6], [5.4, 32.4, 3.4, 31], [-3.4, 64.6, -1, 62.6], [-5, 46.6, -7, 45], [31, 48.4, 33.4, 47], [-40, 49, -42.4, 47.6], [86, 27, 84.4, 25], [-86, 22, -84.4, 20], [10.4, 5.2, 12, 4.4], [-10.4, 5.2, -12, 4.4], [26, 5.2, 27.6, 4.4], [-26, 5.2, -27.6, 4.4], [42, 5.2, 43.6, 4.4], [58, 5.2, 59.6, 4.4], [-58, 5.2, -59.6, 4.4], [73, 5.2, 74.6, 4.4], [-73, 5.2, -74.6, 4.4]);
  plan.row(1.07, {}, [60.4, 21.4, 59.4, 23.4]); plan.row(0.12, {}, [24, 24.6, 22, 22], [40, 33, 38, 31], [72, 33, 70, 31], [47.6, 27.4, 51.2, 25.6], [20, 28.6, 16, 26.8], [55.4, 20.5, 53, 19.2], [33.4, 14.6, 36.4, 12.6], [-42.6, 16, -41, 14.4], [-42.8, 29, -41, 27.4], [22.6, 20.4, 21, 18.6]);
}

/** All of it, with nothing taken out yet. */
export function draw(k: Kit) { k.still = true; renamed(); plainer(0.13, () => plan.build(k, half, middle)); }
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
/** The gold light, from a sun high enough to get down between the buildings. */
const evening = lit("morning", 0.62, { exposure: 0.88, fogDensity: 0.0024, haze: 0.0011, fogTint: [1.08, 0.97, 0.86], gain: [1.02, 1, 0.97] });
const blockparty: MapPlan = {
  id: "blockparty", sound: { music: "rooftops", bed: "souk" },
  bounds: { min: [-92, -1.6, -129], max: [92, 37, 129] },
  ...evening, sky: { ...evening.sky, sunColor: [12.6, 9.2, 5.8] },
  wide: { cell: 1, roof: 14, reach: 2 }, uniform: { enemy: 0xd0402c, friend: 0x2f7f9c },
  lanes: plan.lanes(
    across([[-20, 0, 118], [0, 0, 108], [1, 0, 84], [-1, 0, 56], [1, 0, 34], [0, 0, 12]]),
    across([[70, 0, 120], [86, 0, 112], [85, 0, 84], [86, 0, 46], [84, 0, 20], [85, 0, 2]]),
    across([[30, 0, 118], [50.5, 0, 108], [50, 0, 84], [50, 0, 50], [47, 0, 40], [47, 0, 30], [40, 0, 14], [26, 0, 9.4]]),
    across([[-60, 0, 120], [-48, 0, 104], [-35, 0, 90], [-35, 0, 50], [-40, 0, 40], [-40, 0, 20], [-40, 0, 2]]),
  ),
  spawns: plan.spawns([[-52, 0, 101.5], [-45, 0, 103], [-38.5, 0, 104.5], [-51, 0, 110.5], [-44, 0, 111.2], [62, 0, 104.5], [72.5, 0, 102], [62.5, 0, 110.5], [74.5, 0, 110], [50.4, 0, 106.5]]),
  posts: plan.posts, menu: { pos: [-11, 15.4, 58], look: [2, 9, 0] },
  ambience: [{ cue: "metro", at: [0, 8, 0], radius: 45, gain: 0.5 }, { cue: "fountain", at: [47, 1, 23], radius: 22, gain: 0.5 }, { cue: "fountain", at: [-47, 1, -23], radius: 22, gain: 0.5 }, { cue: "wind", at: [0, 26, 0], radius: 70, gain: 0.4 }],
  build: (k) => { draw(k); cull(k); fold(k); },
};
export default blockparty;
