import * as THREE from "three";

/** Real rooms, recorded by OpenAIR and trimmed by `tools/fetch-irs.ts`: a gorge, a tall stone hall and a concrete-and-steel hangar. */
export const IR_NAMES = ["ir_open", "ir_room", "ir_hall"] as const;
export type IrName = (typeof IR_NAMES)[number];
/** One convolver's character: which room, and how loud it is beside the dry sound. */
export interface Tone { ir: IrName; wet: number }
/** How a map rings in the open, and how it rings under a roof or between walls. */
export interface Space { open: Tone; shut: Tone }

const tone = (ir: IrName, wet: number): Tone => ({ ir, wet });
/** By the bed of sound it goes with. Each has music, a bed and a way of ringing, and a map picks from them. Saved clips find theirs from the bed they were recorded over. */
export const SPACES = {
  dunes: { open: tone("ir_open", 0.05), shut: tone("ir_room", 0.3) },
  quarry: { open: tone("ir_open", 0.34), shut: tone("ir_room", 0.36) },
  rooftops: { open: tone("ir_open", 0.28), shut: tone("ir_room", 0.3) },
  souk: { open: tone("ir_open", 0.2), shut: tone("ir_room", 0.34) },
  annex: { open: tone("ir_room", 0.26), shut: tone("ir_room", 0.4) },
  freighter: { open: tone("ir_hall", 0.3), shut: tone("ir_hall", 0.46) },
} satisfies Record<string, Space>;
/** A set of music and background sound: `music_souk` and `amb_souk`, say. */
export type ScoreId = keyof typeof SPACES;
export const spaceOfBed = (bed: string): Space => (SPACES as Record<string, Space>)[bed.replace(/^amb_/, "")] ?? SPACES.souk;
/** How far under cover a saved clip sounds, since nobody wrote down where the camera was. */
export const CLIP_SHUT = 0.25;

/** The ring of rays around the listener. Up first, since a roof is what makes a room. */
const SKY = 10, WALL = 12, TILT = Math.SQRT1_2;
const UP = [[0, 1, 0], [TILT, TILT, 0], [-TILT, TILT, 0], [0, TILT, TILT], [0, TILT, -TILT]] as const;
const AROUND = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), 0, Math.sin((i * Math.PI) / 4)] as const);
const reach = (d: number | null, far: number) => (d === null ? 0 : Math.min(1, (far - d) / (far * 0.5)));
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** From 0 in the open to 1 in a closed room, given how far each ray went before it hit something (null for none). A roof with no walls is half a room, walls with no roof are none. */
export function enclosure(up: (number | null)[], around: (number | null)[]): number {
  const roof = mean(up.map((d) => reach(d, SKY))), walls = mean(around.map((d) => reach(d, WALL)));
  return roof * (0.55 + 0.45 * walls);
}

export type Cast = (o: THREE.Vector3, d: THREE.Vector3, far: number) => { distance: number } | null;
const dir = new THREE.Vector3();
/** Fires the rays from `eye`. */
export function enclosed(cast: Cast, eye: THREE.Vector3): number {
  const go = ([x, y, z]: readonly [number, number, number], far: number) => cast(eye, dir.set(x, y, z), far)?.distance ?? null;
  return enclosure(UP.map((d) => go(d, SKY)), AROUND.map((d) => go(d, WALL)));
}

/** Asks the world how enclosed the listener is, every quarter second and no oftener. */
export class Probe {
  private next = 0;
  tick(now: number, eye: THREE.Vector3, cast: Cast): number | null {
    if (now < this.next) return null;
    this.next = now + 0.25; return enclosed(cast, eye);
  }
}

/** How loud each leg should be for an enclosure of `k`. Equal power, so the sum never dips mid-fade. */
export function legs(space: Space, k: number) {
  const s = Math.min(1, Math.max(0, k)) * Math.PI / 2;
  return { open: space.open.wet * Math.cos(s), shut: space.shut.wet * Math.sin(s) };
}

/** Two convolvers fed from one send, each with its own wet level, both ending in `out`. */
export function rig(c: BaseAudioContext) {
  const send = c.createGain(), out = c.createGain();
  const leg = () => { const conv = c.createConvolver(), wet = c.createGain(); wet.gain.value = 0; send.connect(conv).connect(wet).connect(out); return { conv, wet }; };
  return { send, out, open: leg(), shut: leg() };
}
export type Rig = ReturnType<typeof rig>;

/** Loads the rooms a space needs, decoded for `c`, since a convolver only takes buffers at its own sample rate. */
export async function rooms(c: BaseAudioContext, space: Space, get: (name: IrName) => Promise<ArrayBuffer>): Promise<Map<IrName, AudioBuffer>> {
  const out = new Map<IrName, AudioBuffer>();
  await Promise.all([...new Set([space.open.ir, space.shut.ir])].map(async (n) => { try { out.set(n, await c.decodeAudioData(await get(n))); } catch (e) { console.warn("impulse response failed", n, e); } }));
  return out;
}

/** Points the rig at a space. The old room goes quiet first, so changing the buffer can't click. `fade` is the time constant of the move to the new levels. */
export function dress(r: Rig, space: Space, k: number, buffers: Map<IrName, AudioBuffer>, now: number, fade: number, swap: boolean) {
  const { open, shut } = legs(space, k);
  for (const [leg, tone, level] of [[r.open, space.open, open], [r.shut, space.shut, shut]] as const) {
    if (swap) { leg.wet.gain.cancelScheduledValues(now); leg.wet.gain.value = 0; leg.conv.buffer = buffers.get(tone.ir) ?? null; }
    leg.wet.gain.setTargetAtTime(level, now, fade);
  }
}
