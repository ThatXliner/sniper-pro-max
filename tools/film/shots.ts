/** What happens in each shot. Times are seconds from when the shot is set up, and `from` to `to` is the stretch that's kept. Places come from `find.ts`. */
type V3 = [number, number, number];
export interface Extra { path: V3[]; speed?: number; go?: number; hp?: number; aim?: number; crouch?: number; look?: V3; gun?: string }
export interface Shot { map: string; gun?: string; second?: string; slot?: 0 | 1; at: V3; from: number; to: number; seed?: number; stiff?: number; damp?: number; you?: number; them?: number; clock?: number; start?: object; tool?: string; legs?: "flow"; level?: string; foes?: number; /** played by `pilot.js` in a real match, from this roll of the dice */ flow?: { seed: number; yaw: number; path: number[][] }; js?: string; view?: number; /** no HUD and no gun */ bare?: boolean; cast: Extra[]; do: [at: number, what: "look" | "press" | "tap" | "release" | "js", arg: unknown][] }

export const SHOTS: Record<string, Shot> = {
  // sprint, slide, jump, and shoot from the top of it
  hop: {map: "rooftops", gun: "intervention", view: 90, at: [-17.25, 2, 23.25], from: 0.2833, to: 3.6333, start: {at: [10.6, 4, 34.4]}, stiff: 15, you: 6, them: 4, cast: [{path: [[15.81, 0, 36.92], [14.69, 0, 38.58]], speed: 1.3}], do: [[0, "press", "forward"], [0, "press", "sprint"], [0.6, "tap", "jump"], [0.72, "tap", "slide"], [1.1, "tap", "sprint"], [1.2, "tap", "jump"], [1.3199999999999998, "tap", "slide"], [1.7, "tap", "sprint"], [1.8, "tap", "jump"], [1.95, "tap", "dive"], [1.95, "look", {cast: 0}], [2, "press", "ads"], [2.4, "tap", "fire"], [2.6999999999999997, "release", "ads"], [2.6999999999999997, "look", {at: [66.3, 4.4, 56.7], stiff: 8}]]},
  // two of them on the way through
  slide: {map: "souk", gun: "dragunov", view: 90, at: [2.75, 0.02, 4.25], from: 0, to: 2.95, start: {at: [5.52, 2.02, -25.62]}, stiff: 15, you: 11, them: 9, cast: [{path: [[0.25, 0.02, -42.69], [2.25, 0.02, -42.81]], speed: 1.3}, {path: [[0.25, 0.02, -38.17], [2.25, 0.02, -38.33]], speed: 1.3}], do: [[0.1, "press", "forward"], [0.1, "press", "sprint"], [0.6, "tap", "slide"], [0.77, "look", {cast: 0}], [0.8, "press", "ads"], [1.22, "tap", "fire"], [1.27, "look", {cast: 1}], [1.65, "tap", "fire"], [1.95, "release", "ads"], [1.95, "look", {at: [11.06, 2.42, -85.36], stiff: 8}]]},
  // a super jump off the containers
  high: {map: "freighter", gun: "awp", view: 90, at: [1.25, 4.9, 30.25], from: 0, to: 2.5, start: {at: [-4.82, 6.9, 0.87]}, stiff: 15, you: 14, them: 12, cast: [{path: [[-0.75, 3.5, 6.21], [1.25, 3.5, 6.29]], speed: 1.3}], do: [[0, "press", "forward"], [0, "press", "sprint"], [0.6, "tap", "jump"], [0.75, "tap", "dive"], [0.92, "press", "ads"], [0.86, "look", {cast: 0}], [1.28, "tap", "fire"], [1.6, "release", "ads"], [1.6, "look", {at: [-16.96, 7.3, -57.89], stiff: 8}]]},
  // off the gantry on the grapple
  swing: {map: "quarry", gun: "scout", tool: "grapple", view: 90, at: [5.25, -5.9, -20.25], from: 0.25, to: 3.2, start: {at: [7.23, -3.9, 9.68]}, stiff: 15, you: 17, them: 15, cast: [{path: [[5.25, -2.27, 35.85], [3.25, -2.34, 35.65]], speed: 1.3}], do: [[0, "press", "forward"], [0, "press", "sprint"], [0.3, "look", {at: [6.64, 5.81, 0.67]}], [0.6, "tap", "jump"], [0.75, "tap", "tool"], [1.5, "tap", "jump"], [1.5, "look", {cast: 0}], [1.55, "press", "ads"], [1.95, "tap", "fire"], [2.25, "release", "ads"], [2.25, "look", {at: [11.19, -3.5, 69.54], stiff: 8}]]},
  // three in a second
  snap: { map: "rooftops", gun: "dragunov", at: [-16.75, 0, -46.25], from: 0.2, to: 2.7, you: 19, them: 18, start: { cast: 0, off: [0, 0.4, 3] }, stiff: 16,
    cast: [{ path: [[-1.73, 0, -40.8], [-1.2, 0, -43]], speed: 1 }, { path: [[-1, 0, -44.5], [-1.2, 0, -43]], speed: 0.8 }, { path: [[-0.77, 0, -46.6], [-1, 0, -44]], speed: 1 }], do: [[0.05, "press", "ads"], [0.05, "look", { cast: 0 }], [0.6, "tap", "fire"], [0.72, "look", { cast: 1 }], [1.03, "tap", "fire"], [1.15, "look", { cast: 2 }], [1.46, "tap", "fire"], [1.75, "release", "ads"], [1.7, "look", { at: [-1, 2.6, -43], stiff: 5 }]] },
  // no hurry at all
  calm: {map: "dunes", gun: "dragunov", view: 90, at: [-75.5, -1.45, -90.5], from: 0.0, to: 5.95, start: {at: [-70.61, 0.55, -120.1]}, stiff: 9, you: 21, them: 20, cast: [{path: [[-72.51, -0.27, -106.38], [-74.49, -0.16, -106.62]], speed: 0.5}, {path: [[-69.52, 0.25, -115.31], [-71.48, 0.27, -115.69]], speed: 0.5}, {path: [[-73.49, 0.12, -113.63], [-71.51, 0.11, -113.37]], speed: 0.5}, {path: [[-69.47, 0.44, -118.74], [-67.53, 0.55, -118.26]], speed: 0.5}, {path: [[-65.55, 1.15, -117.19], [-67.45, 0.56, -117.81]], speed: 0.5}], do: [[0.1, "press", "ads"], [0.1, "look", {cast: 0}], [1.24, "tap", "fire"], [1.4, "look", {cast: 1}], [2.099, "tap", "fire"], [2.259, "look", {cast: 2}], [2.958, "tap", "fire"], [3.118, "look", {cast: 3}], [3.817, "tap", "fire"], [3.977, "look", {cast: 4}], [4.676, "tap", "fire"]]},
  // the end card is lettered over this: one last head
  end: { map: "rooftops", gun: "dragunov", view: 52, bare: true, at: [15.6, 0, 43.4], from: 0, to: 4.2, start: { at: [10, 1.75, 42.7] }, stiff: 1.2,
    cast: [{ path: [[11.1, 0.7, 44.7]], look: [15.6, 1.6, 43.4] }], do: [[1.7, "js", "const o = g.player.eyePos(), h = f.cast[0].b.head(o.clone()), dir = h.sub(o).normalize(), r = g.rifle; g.bullets.fire({ origin: o, muzzle: o, dir, speed: r.velocity, drop: 0, power: 1, from: g.self, gun: r, slack: 0.05, color: 0xffffff, tags: { scoped: true, sinceScoped: 9, airborne: false, sliding: false, walls: 0, smoke: false, bodies: 0 } }); g.audio.play(r.sound.shot, { rate: r.sound.pitch, gain: 0.7 });"]] },
};

type Key = [number, string, string | number];
const RUN: Key[] = [[0, "press", "forward"], [0, "press", "sprint"]], hop = (t: number): Key[] => [[t, "tap", "jump"], [t + 0.12, "tap", "slide"], [t + 0.5, "tap", "sprint"]];
/** The hands behind each line, for `find.ts` to try all over a map. */
export const LINES: Record<string, any> = {
  hop: { keys: [...RUN, ...hop(0.6), ...hop(1.2), [1.8, "tap", "jump"], [1.95, "tap", "dive"], [2.0, "press", "ads"]], to: 2.9, fire: [2.4], floor: 6, min: 20, gun: "intervention" },
  slide: { keys: [...RUN, [0.6, "tap", "slide"], [0.65, "press", "ads"]], to: 1.8, fire: [1.0, 1.4], floor: 5, cone: 16, gun: "dragunov" },
  high: { keys: [...RUN, [0.6, "tap", "jump"], [0.75, "tap", "dive"], [0.8, "press", "ads"]], to: 2.2, fire: [1.15], floor: 5, gun: "awp" },
  swing: { keys: [...RUN, [0.6, "tap", "jump"], [0.75, "hook", 0.42], [1.5, "tap", "jump"], [1.55, "press", "ads"]], to: 2.6, fire: [1.95], floor: 6, near: 12, gun: "scout", tool: "grapple" },
  calm: { keys: [[0.1, "press", "ads"]], to: 0.2, fire: [0, 0, 0, 0, 0], still: true, lead: 0, near: 15, far: 30, cone: 20, gun: "dragunov" },
};
/** A found line as a shot: the same hands, and eyes that get to each head in time. */
export function shotOf(what: string, map: string, r: any): Shot {
  const l = LINES[what], still = l.still, when: number[] = still ? l.fire.map((_: number, i: number) => 1.2 + i * 0.859) : l.fire, last = when.at(-1)!, far = r.at.map((x: number, i: number) => +(i === 1 ? x + 2.4 : x + 3 * (r.start.at[i] - x)).toFixed(2));
  const eyes = when.flatMap((t, i) => [[still ? (i ? when[i - 1]! + 0.16 : 0.1) : i ? when[i - 1]! + 0.06 : t - 0.45, "look", { cast: i }], [t, "tap", "fire"]]);
  const hands = l.keys.flatMap(([t, k, a]: Key) => k === "hook" ? [[t - 0.45, "look", { at: r.bite }], [t, "tap", "tool"]] : [[t, k, a]]);
  // and once it's done, off again
  if (!still) hands.push([last + 0.3, "release", "ads"], [last + 0.3, "look", { at: far, stiff: 8 }]);
  return { map, gun: l.gun, tool: l.tool, view: 90, at: r.at, from: still ? 0 : 0.35, to: still ? 6 : last + 1.2, start: r.start, stiff: still ? 9 : 15, you: 8, them: 6, cast: r.cast.map((c: Extra) => ({ ...c, speed: still ? 0.5 : 1.3 })), do: [...hands, ...eyes].sort((a, b) => a[0] - b[0]) as Shot["do"] };
}
