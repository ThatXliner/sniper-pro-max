import * as THREE from "three";
import { absorbOf, type SurfaceId } from "../world/surfaces";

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
const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** From 0 in the open to 1 in a closed room, given how far each ray went before it hit something (null for none). A roof with no walls is half a room, walls with no roof are none. */
export function enclosure(up: (number | null)[], around: (number | null)[]): number {
  const roof = mean(up.map((d) => reach(d, SKY))), walls = mean(around.map((d) => reach(d, WALL)));
  return roof * (0.55 + 0.45 * walls);
}

/** What a ray met, if anything: how far off, and what it was made of. */
export interface Hit { distance: number; surface?: SurfaceId }
export type Cast = (o: THREE.Vector3, d: THREE.Vector3, far: number) => Hit | null;
/** What the walls of a room are like: `hard` from 0 for a room of cloth to 1 for one of steel, and `size` the mean metres to them. */
export interface Walls { hard: number; size: number }
/** For when nobody looked: a plastered room of a few metres. Saved clips use it. */
export const SOME_WALLS: Walls = { hard: 0.6, size: 4 };
/** Hardness and size from what each ray hit. A near wall counts for more than a far one, as it does for the enclosure. */
export function walls(up: (Hit | null)[], around: (Hit | null)[]): Walls {
  let weight = 0, soak = 0, far = 0, met = 0;
  for (const [rays, most] of [[up, SKY], [around, WALL]] as const) for (const h of rays) {
    if (!h) continue; const w = reach(h.distance, most); met++; far += h.distance;
    weight += w; soak += w * (h.surface ? absorbOf(h.surface) : 1 - SOME_WALLS.hard);
  }
  return { hard: weight > 0 ? 1 - soak / weight : SOME_WALLS.hard, size: met ? far / met : SOME_WALLS.size };
}

/** How closed in the listener is, and what by. */
export interface Room extends Walls { k: number }
const dir = new THREE.Vector3();
/** Fires the rays from `eye`, once each. */
export function surveyed(cast: Cast, eye: THREE.Vector3): Room {
  const go = ([x, y, z]: readonly [number, number, number], far: number) => cast(eye, dir.set(x, y, z), far);
  const up = UP.map((d) => go(d, SKY)), around = AROUND.map((d) => go(d, WALL)), at = (h: Hit | null) => h?.distance ?? null;
  return { k: enclosure(up.map(at), around.map(at)), ...walls(up, around) };
}
export const enclosed = (cast: Cast, eye: THREE.Vector3) => surveyed(cast, eye).k;

/** Asks the world how enclosed the listener is, and by what, every quarter second and no oftener. */
export class Probe {
  private next = 0;
  tick(now: number, eye: THREE.Vector3, cast: Cast): Room | null {
    if (now < this.next) return null;
    this.next = now + 0.25; return surveyed(cast, eye);
  }
}

/** How loud each leg should be for an enclosure of `k`. Equal power, so the sum never dips mid-fade. */
export function legs(space: Space, k: number) {
  const s = clamp(k) * Math.PI / 2;
  return { open: space.open.wet * Math.cos(s), shut: space.shut.wet * Math.sin(s) };
}

/** How a room's walls shape its ring, as shares of the shut leg: the full recording (`live`), the same one cut short (`dead`), and the corner of the lowpass over both. Hard rooms ring loud, long and bright, soft ones quieter, shorter and duller; a big hard room rings longest. */
export function ring({ hard, size }: Walls) {
  const h = clamp(hard), body = 0.35 + 0.65 * h, span = clamp((h - 0.3) / 0.65) * (0.45 + 0.55 * clamp((size - 1.5) / 8)) * Math.PI / 2;
  return { live: body * Math.sin(span), dead: body * Math.cos(span), bright: 1500 * Math.pow(16000 / 1500, h) };
}

/** The open leg, and the shut one in two parts under one lowpass. All fed from one send, each with its own wet level, all ending in `out`. */
export function rig(c: BaseAudioContext) {
  const send = c.createGain(), out = c.createGain(), tone = c.createBiquadFilter(); tone.type = "lowpass"; tone.Q.value = -3; tone.frequency.value = 16000; tone.connect(out);
  const leg = (to: AudioNode) => { const conv = c.createConvolver(), wet = c.createGain(); wet.gain.value = 0; send.connect(conv).connect(wet).connect(to); return { conv, wet }; };
  return { send, out, tone, open: leg(out), live: leg(tone), dead: leg(tone) };
}
export type Rig = ReturnType<typeof rig>;

/** Loads the rooms a space needs, decoded for `c`, since a convolver only takes buffers at its own sample rate. */
export async function rooms(c: BaseAudioContext, space: Space, get: (name: IrName) => Promise<ArrayBuffer>): Promise<Map<IrName, AudioBuffer>> {
  const out = new Map<IrName, AudioBuffer>();
  await Promise.all([...new Set([space.open.ir, space.shut.ir])].map(async (n) => { try { out.set(n, await c.decodeAudioData(await get(n))); } catch (e) { console.warn("impulse response failed", n, e); } }));
  return out;
}

/** Seconds the cut-short room takes to fall 60 dB, on top of its own fall, and how much of it is kept. */
export const DEAD_RT = 0.3, DEAD_KEEP = 0.6;
/** The same recorded room with its tail pulled in, for soft walls that swallow the late reflections. */
export function deaden(x: Float32Array, rate: number): Float32Array {
  const out = x.slice(0, Math.min(x.length, Math.round(DEAD_KEEP * rate))), fall = Math.log(1000) / DEAD_RT;
  for (let i = 0; i < out.length; i++) out[i] *= Math.exp((-fall * i) / rate);
  return out;
}
const deadened = new WeakMap<AudioBuffer, AudioBuffer>();
const deadOf = (c: BaseAudioContext, b: AudioBuffer) => {
  let d = deadened.get(b); if (d) return d;
  const ch = Array.from({ length: b.numberOfChannels }, (_, i) => deaden(b.getChannelData(i), b.sampleRate));
  d = c.createBuffer(ch.length, ch[0]!.length, b.sampleRate); ch.forEach((x, i) => d!.getChannelData(i).set(x)); deadened.set(b, d); return d;
};

/** Points the rig at a space and the walls around the listener. The old room goes quiet first, so changing the buffer can't click. `fade` is the time constant of the move to the new levels, so walking from room to room glides. */
export function dress(r: Rig, space: Space, k: number, buffers: Map<IrName, AudioBuffer>, now: number, fade: number, swap: boolean, around: Walls = SOME_WALLS) {
  const { open, shut } = legs(space, k), { live, dead, bright } = ring(around), shutBuf = buffers.get(space.shut.ir) ?? null;
  for (const [leg, buf, level] of [[r.open, buffers.get(space.open.ir) ?? null, open], [r.live, shutBuf, shut * live], [r.dead, shutBuf && deadOf(r.send.context, shutBuf), shut * dead]] as const) {
    if (swap) { leg.wet.gain.cancelScheduledValues(now); leg.wet.gain.value = 0; leg.conv.buffer = buf; }
    leg.wet.gain.setTargetAtTime(level, now, fade);
  }
  r.tone.frequency.setTargetAtTime(bright, now, fade);
}
