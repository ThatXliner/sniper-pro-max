import * as THREE from "three";
import { absorbOf, type SurfaceId } from "../world/surfaces";

/** Real rooms, recorded by OpenAIR and trimmed by `tools/fetch-irs.ts`: a gorge, a tall stone hall and a concrete-and-steel hangar. */
export const IR_NAMES = ["ir_open", "ir_room", "ir_hall"] as const;
export type IrName = (typeof IR_NAMES)[number];
/** One convolver's character: which room, and how loud it is beside the dry sound. */
export interface Tone { ir: IrName; wet: number }
/** How a map rings in the open, and how loud it may ring under a roof or between walls. Which room it rings like in there is up to the walls; see `ring`. */
export interface Space { open: Tone; shut: number }

const tone = (ir: IrName, wet: number): Tone => ({ ir, wet });
/** By the bed of sound it goes with. Each has music, a bed and a way of ringing, and a map picks from them. Saved clips find theirs from the bed they were recorded over. */
export const SPACES = {
  dunes: { open: tone("ir_open", 0.05), shut: 0.3 },
  quarry: { open: tone("ir_open", 0.34), shut: 0.36 },
  rooftops: { open: tone("ir_open", 0.28), shut: 0.3 },
  souk: { open: tone("ir_open", 0.2), shut: 0.34 },
  annex: { open: tone("ir_room", 0.26), shut: 0.4 },
  freighter: { open: tone("ir_hall", 0.3), shut: 0.46 },
} satisfies Record<string, Space>;
/** A set of music and background sound: `music_souk` and `amb_souk`, say. */
export type ScoreId = keyof typeof SPACES;
export const spaceOfBed = (bed: string): Space => (SPACES as Record<string, Space>)[bed.replace(/^amb_/, "")] ?? SPACES.souk;
/** How far under cover a saved clip sounds, since nobody wrote down where the camera was. */
export const CLIP_SHUT = 0.25;

/** The ring of rays around the listener. Up first, since a roof is what makes a room, and one down, for what the floor is made of. */
const SKY = 10, WALL = 12, GROUND = 4, TILT = Math.SQRT1_2, DOWN = [0, -1, 0] as const;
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
/** Hardness and size from what each ray hit. A near wall counts for more than a far one, as it does for the enclosure. The floor is as big as the roof but met by one ray where the roof is met by five, so it counts as much as all of them; it's always about head height away, so it says nothing of the size. */
export function walls(up: (Hit | null)[], around: (Hit | null)[], floor: Hit | null = null): Walls {
  let weight = 0, soak = 0, far = 0, met = 0;
  const add = (h: Hit, w: number) => { weight += w; soak += w * (h.surface ? absorbOf(h.surface) : 1 - SOME_WALLS.hard); };
  for (const [rays, most] of [[up, SKY], [around, WALL]] as const) for (const h of rays) { if (h) { add(h, reach(h.distance, most)); met++; far += h.distance; } }
  if (floor) add(floor, UP.length * reach(floor.distance, GROUND));
  return { hard: weight > 0 ? 1 - soak / weight : SOME_WALLS.hard, size: met ? far / met : SOME_WALLS.size };
}

/** How closed in the listener is, and what by. */
export interface Room extends Walls { k: number }
const dir = new THREE.Vector3();
/** Fires the rays from `eye`, once each. The floor is what the room's made of, not whether it is one. */
export function surveyed(cast: Cast, eye: THREE.Vector3): Room {
  const go = ([x, y, z]: readonly [number, number, number], far: number) => cast(eye, dir.set(x, y, z), far);
  const up = UP.map((d) => go(d, SKY)), around = AROUND.map((d) => go(d, WALL)), at = (h: Hit | null) => h?.distance ?? null;
  return { k: enclosure(up.map(at), around.map(at)), ...walls(up, around, go(DOWN, GROUND)) };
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
  return { open: space.open.wet * Math.cos(s), shut: space.shut * Math.sin(s) };
}

/** How far a room is from a small one to a big hard hall: 0 in a small room or a soft one, 1 in a big hard one. */
export function hallness({ hard, size }: Walls) { return clamp((size - HALL_FROM) / HALL_SPAN) * clamp((hard - 0.7) / 0.2); }
const HALL_FROM = 2.5, HALL_SPAN = 1.5;
/** How a room's walls shape its ring, as shares of the shut leg along one walk: from the small room cut short (`dead`), through the small room (`room`), to the big hall (`hall`), with only two neighbours sounding at once, and the corner of the lowpass over all of it. Hard rooms ring loud, long and bright, soft ones quieter, shorter and duller; a big hard room rings longest, in the hall. Equal power all the way, so no blend dips. */
export function ring(around: Walls) {
  const h = clamp(around.hard), body = 0.35 + 0.65 * h, span = clamp((h - 0.3) / 0.65) * (0.45 + 0.55 * clamp((around.size - 1.5) / 8)) * Math.PI / 2, at = span + hallness(around) * (Math.PI - span);
  return { dead: body * Math.max(0, Math.cos(at)), room: body * Math.sin(at), hall: body * Math.max(0, -Math.cos(at)), bright: 1500 * Math.pow(16000 / 1500, h) };
}

/** One convolver for each recording and one for the small room cut short. Each only ever gets its own buffer, so none is swapped while it rings. */
export const VERBS = [...IR_NAMES, "dead"] as const;
export type Verb = (typeof VERBS)[number];
/** How loud each convolver is fed, straight (`open`) and through the lowpass (`shut`). */
export function levels(space: Space, k: number, around: Walls): Record<Verb, { open: number; shut: number }> {
  const { open, shut } = legs(space, k), { room, hall, dead } = ring(around), of = { ir_open: 0, ir_room: room, ir_hall: hall, dead };
  return Object.fromEntries(VERBS.map((v) => [v, { open: space.open.ir === v ? open : 0, shut: shut * of[v] }])) as Record<Verb, { open: number; shut: number }>;
}

/** The send, straight and through one lowpass, into a convolver per verb, each fed through its own two levels and all ending in `out`. The levels come before the convolvers: a convolver fed nothing does no work, so only the rooms in use cost anything, and a ring already going finishes as it started. */
export function rig(c: BaseAudioContext) {
  const send = c.createGain(), out = c.createGain(), tone = c.createBiquadFilter(); tone.type = "lowpass"; tone.Q.value = -3; tone.frequency.value = 16000; send.connect(tone);
  const verb = () => { const conv = c.createConvolver(), open = c.createGain(), shut = c.createGain(); open.gain.value = shut.gain.value = 0; send.connect(open).connect(conv); tone.connect(shut).connect(conv); conv.connect(out); return { conv, open, shut }; };
  return { send, out, tone, verbs: Object.fromEntries(VERBS.map((v) => [v, verb()])) as Record<Verb, ReturnType<typeof verb>> };
}
export type Rig = ReturnType<typeof rig>;

/** Loads every room, decoded for `c`, since a convolver only takes buffers at its own sample rate. */
export async function rooms(c: BaseAudioContext, get: (name: IrName) => Promise<ArrayBuffer>): Promise<Map<IrName, AudioBuffer>> {
  const out = new Map<IrName, AudioBuffer>();
  await Promise.all(IR_NAMES.map(async (n) => { try { out.set(n, await c.decodeAudioData(await get(n))); } catch (e) { console.warn("impulse response failed", n, e); } }));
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

/** Below this a level is nothing: 40 dB under the quietest room at full strength, lost under the shot itself. */
const SILENT = 0.003;
/** Time constants a level takes to fade to nothing before it's set to exactly nothing, by when it's 70 dB down. */
const SETTLE = 8;
const aimed = new WeakMap<AudioParam, number>();
/** Moves `p` to `to` with time constant `fade`, and leaves it be if it's already on its way there. A level headed for nothing gets there exactly, so the convolver it feeds can rest. */
function glide(p: AudioParam, to: number, now: number, fade: number) {
  if (to < SILENT) to = 0; if (aimed.get(p) === to) return; aimed.set(p, to);
  p.cancelScheduledValues(now); p.setTargetAtTime(to, now, fade); if (to === 0) p.setValueAtTime(0, now + SETTLE * fade);
}

/** Points the rig at a space and the walls around the listener. `fade` is the time constant of the move to the new levels, so walking from room to room glides. A convolver gets its buffer the first time there is one and keeps it. */
export function dress(r: Rig, space: Space, k: number, buffers: Map<IrName, AudioBuffer>, now: number, fade: number, around: Walls = SOME_WALLS) {
  const room = buffers.get("ir_room"), lv = levels(space, k, around);
  for (const v of VERBS) {
    const { conv, open, shut } = r.verbs[v];
    conv.buffer ??= (v === "dead" ? room && deadOf(r.send.context, room) : buffers.get(v)) ?? null;
    glide(open.gain, lv[v].open, now, fade); glide(shut.gain, lv[v].shut, now, fade);
  }
  glide(r.tone.frequency, ring(around).bright, now, fade);
}
