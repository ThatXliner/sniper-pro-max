import * as THREE from "three";

/** How much of each flourish is on, from 0 to 1, for every shader that draws one. The controls for them are in graphics.ts. */
export const looks = {
  uRays: { value: 1 },
  uRich: { value: 1 },
};

/** Dirt, scuffs, rust and puddles are built in or left out, both ways, since even asking whether they're on takes a hundredth of a frame. */
let worn = 1; const much = (wear: number) => wear.toFixed(1), ALL = much(1);
export const WEAR_GLSL = `\n#ifndef SPM_WEAR\n#define SPM_WEAR ${ALL}\n#endif\n`;

const surfaces = new Set<THREE.Material>();
/** The switches a surface still needs for these to show on it. */
const wants = (m: THREE.Material, rays: number, rich: number, wear: number): Record<string, string> => ({ ...Object.fromEntries(Object.entries({ SPM_RAYS: rays, SPM_RICH: rich }).filter(([name, on]) => on > 0 && !(name in (m.defines ?? {}))).map(([name]) => [name, ""])), ...((m.defines?.SPM_WEAR ?? ALL) === much(wear) ? {} : { SPM_WEAR: much(wear) }) });
/** Puts in whatever is on and isn't in yet, and says whether anything was. */
const fit = (m: THREE.Material) => { const add = wants(m, looks.uRays.value, looks.uRich.value, worn); Object.assign((m.defines ??= {}), add); return Object.keys(add).length > 0; };
/** Which surfaces need another shader before these can be set, and the switches it's built with. */
export const unfit = (rays: number, rich: number, wear: number) => new Map([...surfaces].map((m) => [m, wants(m, rays, rich, wear)] as const).filter(([, add]) => Object.keys(add).length).map(([m, add]) => [m, { ...m.defines, ...add }]));
/** A flourish that's off when a surface is made isn't in its shader, so on Low it costs nothing. One turned off later only fades to nothing, because taking it out would build every shader again and hold up the game for seconds. Turning on one that was left out does have to do that, once. */
export const flourished = (m: THREE.Material) => { surfaces.add(m); fit(m); };
export const setLooks = (rays: number, rich: number, wear: number) => { worn = wear; looks.uRays.value = rays; looks.uRich.value = rich; for (const m of surfaces) if (fit(m)) m.needsUpdate = true; };

/** The colour the sun leaves on whatever it catches, brightest part 1: deeper than the light itself, so a low sun is gold and the moon is silver. */
export const sunHue = (sun: readonly number[], out: THREE.Vector3) => { const most = Math.max(...sun, 1e-4); return out.set(...(sun.map((c) => (c / most) ** 1.8) as [number, number, number])); };
/** How much sun there is to make a show of, from 0 under thick cloud to 1 in the open. The moon has a little. */
export const sunPull = (sun: readonly number[]) => { const l = 0.2126 * sun[0]! + 0.7152 * sun[1]! + 0.0722 * sun[2]!, t = Math.min(1, Math.max(0, (l - 0.7) / 5)); return t * (2 - t); };
