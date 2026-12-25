import type { Rifle } from "./config";
import type { HoldName } from "./hands";
import { clamp, IN, IO, LINE, OUT, PAST, track, type Ease, type Track } from "./ease";
import { BREAK, POUR, SEAT, SHELLS, SHUT, THROWN } from "./reload";

type V3 = readonly [number, number, number];
/** A hand stays on `hold` from `at` until `till`, then sets off for the next stop. `arc` is how far it swings wide on the way in, and `off` how far from the hold it is. */
export interface Stop { hold: HoldName | "away"; at: number; till: number; arc?: V3; off?: V3 }
/** A knock the gun takes from something hitting home: metres a second, then a turn. The springs under it do the rest. */
export type Beat = readonly [at: number, push: V3, twist: V3];
/** One thing your hands do, over 0 to 1. */
export interface Script {
  /** what it adds to where the gun is held: right, up, back, then pitch, yaw and roll */ gun: Track;
  /** how far the bolt is turned up and drawn back, 0 to 1 */ bolt?: Track;
  /** how far the magazine is from home: right, up, back, pitch, yaw, roll */ mag?: Track; /** when it can be seen, if not always */ shows?: readonly [from: number, to: number][];
  left: Stop[]; right: Stop[]; beats: Beat[];
}
const HALF: Ease = (u) => u * u, still = [0, 0, 0, 0, 0, 0] as const, stay = (hold: Stop["hold"]): Stop[] => [{ hold, at: 0, till: 1 }];
/** Where in a second of sound the loudest knock is, so what you see lands on what you hear. */
const HEARD = { open: 0.11, close: 0.05, latch: 0.1, out: 0.07, in: 0.12, round: 0.13, back: 0.13, forth: 0.06, drop: 0.01, shell: 0.135, snap: 0.065 };
/** When the bolt is thrown to load from a strip: first, since nothing goes in till it's open. */
export const STRIP = 0.1;
/** The bolt's own sounds are played faster on a fast gun. */
export const boltRate = (dur: number) => clamp((0.95 / dur) * 0.95, 0.9, 1.35);

/** Up, back, forward, down. The hand slaps onto the knob, throws it, and the gun gives a little every time the bolt stops. */
function throwBolt(dur: number, r: Rifle): Script {
  const k = 1 / (boltRate(dur) * dur), back = 0.2 + HEARD.open * k, home = 0.56 + HEARD.close * k, down = 0.56 + HEARD.latch * k, w = 0.75 + r.kick * 0.25;
  return {
    bolt: track([0.125, [0, 0]], [0.205, [1, 0], IO], [back, [1, 1], HALF], [0.45, [1, 1]], [home, [1, 0], HALF], [down, [0, 0], OUT]),
    gun: track([0, still], [0.1, [-0.03, 0.014, -0.02, 0.02, 0.05, 0.12]], [0.21, [-0.05, 0.026, -0.05, 0.05, 0.085, 0.36], OUT], [back + 0.02, [-0.052, 0.026, -0.018, 0.09 * w, 0.075, 0.33], IO], [0.46, [-0.052, 0.024, -0.028, 0.072, 0.08, 0.31]], [home + 0.01, [-0.05, 0.02, -0.075, 0.014, 0.09, 0.3], IO], [down + 0.03, [-0.034, 0.004, -0.034, 0.01, 0.05, 0.03], OUT], [0.88, [0.002, -0.006, 0.002, -0.012, -0.004, -0.028]], [1, still]),
    left: stay("fore"), right: [{ hold: "grip", at: 0, till: 0 }, { hold: "knob", at: 0.13, till: down + 0.025, arc: [0.03, 0.012, 0.02] }, { hold: "grip", at: 0.94, till: 1, arc: [0.028, -0.012, 0.01] }],
    beats: [[0.13, [-0.12, 0, 0], [0, 1, 1.5]], [0.2, [0, 0.1, 0], [0, 0, 5 * w]], [back, [0, 0.06, 0.6 * w], [7 * w, 0, -2]], [home, [0, -0.05, -0.7 * w], [-7 * w, 0, 0]], [down, [0, -0.24 * w, 0], [1, 0, -9 * w]]],
  };
}
/** The part every reload ends with: something is racked, and the gun comes back to where you hold it. */
const rack = (r: Rifle, dur: number) => { const from = r.action === "bolt" ? 0.7 : 0.72; return { from, back: from + HEARD.open / dur, home: 0.84 + HEARD.close / dur, down: 0.84 + HEARD.latch / dur }; };

/** Magazine out, magazine in, bolt. A heavy one drags the gun down with it, gets hauled up slowly, and the gun jumps when it lands. */
function swapMag(dur: number, r: Rifle): Script {
  const out = 0.16 + HEARD.out / dur, home = SEAT + HEARD.in / dur, R = rack(r, dur), turns = r.action === "bolt", rocks = r.id === "ak47" || r.id === "dragunov", drum = r.id === "ppsh", slap = r.id === "m16", heavy = r.heft ?? 0, w = 0.75 + r.kick * 0.25 + heavy * 0.4, L = home - 0.06;
  return {
    mag: track([out - 0.035, still], [out, [0, -0.008, 0, rocks ? 0.22 : 0.05, 0, 0], HALF], [out + 0.05, [-0.012, -0.085, 0.012, rocks ? 0.5 : 0.12, 0, 0.06], IN], [out + 0.12, [-0.12, -0.34, 0.12, 0.55, 0, 0.35], LINE], [0.325 - 0.03 * heavy, [-0.13, -0.34 - 0.04 * heavy, 0.1, 0.5, 0, 0.3]], [L - 0.02, [-0.016, drum ? -0.09 : -0.075, rocks ? -0.012 : 0.006, rocks ? -0.4 : 0.1, 0, 0.05], heavy ? IO : OUT], [L + 0.015, rocks ? [0, -0.022, -0.008, -0.34, 0, 0] : [0, -0.052, 0, 0.02, 0, 0]], [home, still, IN]),
    ...(slap ? {} : { bolt: turns ? track([R.from - 0.012, [0, 0]], [R.from + 0.016, [1, 0]], [R.back, [1, 1], HALF], [R.home - 0.045, [1, 1]], [R.home, [1, 0], HALF], [R.down, [0, 0], OUT]) : track([R.from, [0, 0]], [R.back, [0, 1], HALF], [R.home - 0.012, [0, 1]], [R.home, [0, 0], IN]) }),
    gun: track([0, still], [0.045, [0.004, -0.014, 0.008, -0.03, 0, 0.05], OUT], [0.13, [-0.055, 0.1, 0.0, 0.2, 0.18, -0.46]], [out + 0.03, [-0.05, 0.072 - 0.03 * heavy, 0.012, 0.16 - 0.06 * heavy, 0.16, -0.4], OUT], [0.29, [-0.045, 0.086, 0.006, 0.23, 0.19, -0.36]], [L, [-0.055, 0.1 - 0.035 * heavy, 0, 0.2 - 0.07 * heavy, 0.18, -0.48]], [home + 0.012, [-0.055, 0.125, -0.004, 0.25, 0.17, -0.42], IN], [home + 0.07, [-0.052, 0.088 - 0.03 * heavy, 0.004, 0.18 - 0.05 * heavy, 0.16, -0.42], OUT],
      ...(slap ? [[0.72, [-0.05, 0.075, 0.004, 0.14, 0.1, -0.3]], [R.home + 0.01, [-0.035, 0.06, -0.002, 0.1, 0.06, -0.12], IN]] as const : [[R.from - 0.015, [-0.045, 0.045, 0.012, 0.07, 0.08, 0.26]], [R.back + 0.01, [-0.045, 0.045, 0.042 * w, 0.115 * w, 0.075, 0.29], IO], [R.home - 0.04, [-0.045, 0.042, 0.034, 0.09, 0.08, 0.27]], [R.home + 0.008, [-0.04, 0.03, -0.012, 0.02, 0.07, 0.22], IO]] as const), [0.945, [0.002, -0.008, 0.002, -0.014, -0.004, -0.03]], [1, still]),
    left: [{ hold: "fore", at: 0, till: 0.035 }, { hold: "mag", at: out - 0.045, till: home + 0.03, arc: [-0.05, -0.03, 0.01] }, ...(slap ? [{ hold: "slap", at: R.home, till: R.home + 0.012, arc: [-0.09, -0.01, 0.01] } as Stop] : []), { hold: "fore", at: slap ? 0.96 : 0.64, till: 1, arc: [-0.045, -0.04, 0.01] }],
    right: slap ? stay("grip") : [{ hold: "grip", at: 0, till: home + 0.075 }, { hold: "knob", at: R.from - 0.018, till: turns ? R.down + 0.012 : R.home - 0.008, arc: [0.035, 0.01, 0.02] }, { hold: "grip", at: 0.975, till: 1, arc: [0.03, -0.01, 0.01] }],
    beats: [[out - 0.05, [0.12, 0.05, 0], [0, 0, 2]], [out, [0, -0.55 * (1 + 0.5 * heavy), 0], [-4 * (1 + 0.5 * heavy), 0, 3]], [home, [0, 0.95 * w, 0], [9 * w, 0, -5]], ...(slap ? [[R.home, [0.45, 0, 0], [0, -6, 6]]] as Beat[] : [[R.back, [0, 0, 0.6 * w], [6 * w, 0, 0]], [R.home, [0, 0, -0.75 * w], [-7 * w, 0, 0]], ...(turns ? [[R.down, [0, -0.2, 0], [0, 0, -8 * w]]] as Beat[] : [])] as Beat[])],
  };
}
/** The old one falls out as the thumb finds the catch, the heel of the hand sends the new one home, and the slide is racked over the top. */
function swapClip(dur: number, r: Rifle): Script {
  const out = 0.16 + HEARD.out / dur, home = SEAT + HEARD.in / dur, R = rack(r, dur), w = 0.8 + r.kick * 0.2;
  return {
    shows: [[out - 0.02, home + 0.02]], mag: track([out - 0.02, still], [out + 0.17, [0.0, -0.42, 0.1, 0.5, 0, 0.1], HALF], [out + 0.171, [-0.1, -0.34, 0.12, 0.4, 0, 0.25]], [home - 0.13, [-0.1, -0.34, 0.12, 0.4, 0, 0.25]], [home - 0.035, [-0.004, -0.062, 0.016, 0.06, 0, 0], OUT], [home, still, IN]),
    bolt: track([R.from, [0, 0]], [R.back, [0, 1], HALF], [R.home - 0.012, [0, 1]], [R.home, [0, 0], IN]),
    gun: track([0, still], [0.05, [0, -0.012, 0.01, -0.05, 0, 0.05], OUT], [0.15, [-0.05, 0.095, 0.0, 0.2, 0.24, -0.5]], [0.3, [-0.045, 0.09, 0.005, 0.24, 0.26, -0.42]], [home - 0.03, [-0.05, 0.095, 0, 0.19, 0.24, -0.5]], [home + 0.015, [-0.05, 0.125, -0.006, 0.27, 0.22, -0.44], IN], [0.65, [-0.05, 0.005, -0.05, 0.1, 0.2, 0.12]], [R.back + 0.01, [-0.05, 0.002, -0.022, 0.15, 0.17, 0.16]], [R.home + 0.008, [-0.045, 0, -0.075, 0.03, 0.13, 0.1], IO], [0.945, [0, -0.007, 0.002, -0.02, 0, 0.02]], [1, still]),
    left: [{ hold: "fore", at: 0, till: 0.05 }, { hold: "away", at: out + 0.05, till: home - 0.17 }, { hold: "mag", at: home - 0.125, till: home + 0.025 }, { hold: "knob", at: R.from - 0.02, till: R.home - 0.02, arc: [-0.04, 0.05, 0.02] }, { hold: "fore", at: 0.975, till: 1, arc: [-0.05, 0.03, 0.02] }],
    right: stay("grip"), beats: [[out, [0, 0.1, 0], [4, 0, 4]], [home, [0, 0.9 * w, 0], [9, 0, -4]], [R.back, [0, 0, 0.6], [6, 0, 0]], [R.home, [0, 0, -0.7 * w], [-9, 0, 0]]],
  };
}
/** Five rounds on a strip: the right hand throws the bolt, comes back with the strip, thumbs it down into the open action and closes up. */
function strip(dur: number, r: Rifle): Script {
  const home = SEAT + HEARD.round / dur, k = 1 / dur, back = STRIP + HEARD.open * k, shut = 0.84 + HEARD.close * k, down = 0.84 + HEARD.latch * k, w = 0.75 + r.kick * 0.25;
  return {
    bolt: track([STRIP - 0.01, [0, 0]], [STRIP + 0.015, [1, 0]], [back, [1, 1], HALF], [shut - 0.05, [1, 1]], [shut, [1, 0], HALF], [down, [0, 0], OUT]), shows: [[0.24, home + 0.015]],
    mag: track([0.24, [0.13, -0.24, 0.12, 0.4, 0, -0.7]], [0.4, [0.012, 0.05, 0.006, 0.12, 0, -0.42], OUT], [home - 0.07, [0.004, 0.03, 0, 0.02, 0, -0.34]], [home, [0, -0.034, 0, 0, 0, -0.3], IN]),
    gun: track([0, still], [STRIP - 0.02, [-0.03, 0.014, -0.012, 0.02, 0.05, 0.12]], [STRIP + 0.02, [-0.045, 0.03, -0.03, 0.05, 0.08, 0.34], OUT], [back + 0.01, [-0.045, 0.03, 0.005, 0.1 * w, 0.07, 0.3], IO], [0.3, [-0.055, 0.035, -0.01, 0.12, 0.1, 0.06]], [home - 0.06, [-0.055, 0.035, -0.01, 0.11, 0.11, 0.02]], [home, [-0.055, 0.012, -0.012, 0.07, 0.11, 0.06], IN], [0.63, [-0.05, 0.034, -0.012, 0.09, 0.1, 0.14]], [shut - 0.05, [-0.045, 0.026, -0.02, 0.075, 0.08, 0.28]], [shut + 0.008, [-0.045, 0.02, -0.07, 0.014, 0.085, 0.26], IO], [down + 0.02, [-0.03, 0.004, -0.034, 0.01, 0.05, 0.04], OUT], [0.96, [0.002, -0.006, 0.002, -0.012, -0.004, -0.02]], [1, still]),
    left: stay("fore"),
    right: [{ hold: "grip", at: 0, till: 0 }, { hold: "knob", at: STRIP - 0.025, till: back + 0.012, arc: [0.03, 0.012, 0.02] }, { hold: "mag", at: 0.25, till: home + 0.02, arc: [0.05, 0, 0.02] }, { hold: "knob", at: 0.68, till: down + 0.012, arc: [0.03, 0.03, 0.02] }, { hold: "grip", at: 0.985, till: 1, arc: [0.03, -0.01, 0.01] }],
    beats: [[STRIP, [0, 0.1, 0], [0, 0, 5]], [back, [0, 0.05, 0.6 * w], [6, 0, 0]], [home, [0, -0.6, 0], [-6, 0, 3]], [shut, [0, 0, -0.75 * w], [-7, 0, 0]], [down, [0, -0.2, 0], [0, 0, -8]]],
  };
}
/** One round for one shot: the right hand throws the bolt, goes down for a round, lays it in the open side and thumbs it home, then shoves the bolt shut. All of it slow, with the weight of the gun behind every knock. */
function breechload(dur: number, r: Rifle): Script {
  const k = 1 / dur, back = THROWN + HEARD.open * k, home = SEAT + HEARD.round * k, shut = SHUT + HEARD.close * k, down = SHUT + HEARD.latch * k, w = 0.75 + r.kick * 0.25;
  return {
    bolt: track([THROWN - 0.035, [0, 0]], [THROWN - 0.005, [1, 0]], [back, [1, 1], HALF], [shut - 0.085, [1, 1]], [shut, [1, 0], HALF], [down, [0, 0], OUT]), shows: [[0.235, shut - 0.02]],
    // in from the right and below, laid along the port, then pushed up the barrel
    mag: track([0.235, [0.2, -0.26, 0.24, 0.5, 0.1, 0]], [0.37, [0.05, 0.016, 0.15, 0.1, 0.12, 0], OUT], [0.42, [0.006, 0.004, 0.138, 0.02, 0.02, 0]], [home, still, HALF]),
    gun: track([0, still], [0.05, [-0.02, 0.01, -0.04, 0.02, 0.04, 0.1]], [THROWN - 0.01, [-0.055, 0.05, -0.12, 0.06, 0.09, 0.4], OUT], [back + 0.008, [-0.06, 0.05, -0.075, 0.12 * w, 0.075, 0.38], IO], [0.23, [-0.07, 0.05, -0.1, 0.1, 0.12, 0.52]], [0.39, [-0.115, 0.036, -0.1, 0.12, 0.17, 0.72]], [home + 0.01, [-0.135, 0.02, -0.13, 0.08, 0.18, 0.8], HALF], [home + 0.05, [-0.115, 0.03, -0.12, 0.09, 0.16, 0.7]], [0.6, [-0.07, 0.048, -0.105, 0.1, 0.11, 0.48]], [shut - 0.09, [-0.06, 0.048, -0.09, 0.1, 0.09, 0.4]], [shut + 0.006, [-0.058, 0.04, -0.15, 0.02, 0.1, 0.37], IO], [down + 0.018, [-0.04, 0.008, -0.07, 0.01, 0.06, 0.05], OUT], [0.93, [0.002, -0.01, 0.002, -0.016, -0.004, -0.03]], [1, still]),
    left: stay("fore"),
    right: [{ hold: "grip", at: 0, till: 0.01 }, { hold: "knob", at: THROWN - 0.04, till: back + 0.012, arc: [0.03, 0.012, 0.02] }, { hold: "mag", at: 0.25, till: home + 0.015, arc: [0.05, -0.02, 0.02] }, { hold: "knob", at: shut - 0.1, till: down + 0.008, arc: [0.04, 0.03, 0.02] }, { hold: "grip", at: 0.9, till: 1, arc: [0.03, -0.012, 0.01] }],
    beats: [[THROWN - 0.035, [-0.1, 0, 0], [0, 1, 2]], [THROWN - 0.005, [0, 0.14, 0], [0, 0, 6 * w]], [back, [0, 0.08, 0.85 * w], [9 * w, 0, -2]], [home, [0, -0.1, -0.5], [-5, 0, 2]], [shut, [0, -0.05, -1 * w], [-9 * w, 0, 0]], [down, [0, -0.3 * w, 0], [1, 0, -10 * w]]],
  };
}
const pumping = (at: number, back: number, wait: number, home: number) => track([at, [0, 0]], [back, [0, 1], HALF], [wait, [0, 1]], [home, [0, 0], HALF]);
function pump(dur: number, r: Rifle): Script {
  const back = 0.24 + HEARD.back / dur, home = 0.66 + HEARD.forth / dur; void r;
  return { bolt: pumping(0.17, back, 0.55, home), gun: track([0, still], [0.17, [-0.012, 0.008, -0.006, 0.02, 0.03, 0.07]], [back, [-0.02, 0.012, 0.045, 0.13, 0.03, 0.15], HALF], [0.56, [-0.02, 0.01, 0.034, 0.1, 0.035, 0.13]], [home, [-0.012, 0.006, -0.022, -0.02, 0.025, 0.05], HALF], [0.9, [0, -0.004, 0.003, -0.01, 0, -0.012]], [1, still]), left: stay("fore"), right: stay("grip"), beats: [[back, [0, 0.1, 0.8], [9, 0, 3]], [home, [0, -0.05, -0.9], [-10, 0, -4]]] };
}
/** Shells one at a time from below, then a pump. */
function feed(dur: number, r: Rifle): Script {
  void r; const back = 0.62 + HEARD.back / dur, home = 0.77 + HEARD.forth / dur, low: V3 = [-0.075, -0.24, 0.09], keys = SHELLS.flatMap((s, i) => { const from = i ? SHELLS[i - 1]! + 0.028 : 0, u = s - from; return [[from + (i ? u * 0.38 : 0.001), [...low, 0.5, 0, 0.3], i ? IO : LINE], [from + u * (i ? 0.78 : 0.62), [0, -0.04, 0.034, 0.16, 0, 0], IO], [s, [0, -0.02, 0.022, 0.1, 0, 0], HALF], [s + 0.028, [0, 0, -0.02, 0, 0, 0], OUT]] as const; });
  return {
    mag: track(...keys), /* the empty hand goes down for each one */ shows: SHELLS.map((s, i) => [i ? SHELLS[i - 1]! + (s - SHELLS[i - 1]!) * 0.45 : 0.031, s + 0.02] as const), bolt: pumping(0.6, back, 0.755, home),
    gun: track([0, still], [0.03, [0, -0.012, 0.006, -0.03, 0, 0.05], OUT], [0.11, [-0.045, 0.1, -0.03, 0.22, 0.2, -0.72]], ...SHELLS.flatMap((s) => [[s, [-0.045, 0.094, -0.03, 0.2, 0.2, -0.72]], [s + 0.03, [-0.045, 0.106, -0.034, 0.235, 0.2, -0.69], OUT]] as const), [0.6, [-0.02, 0.03, -0.004, 0.07, 0.06, 0.04]], [back, [-0.02, 0.025, 0.04, 0.15, 0.04, 0.14], HALF], [0.76, [-0.02, 0.022, 0.03, 0.12, 0.04, 0.12]], [home, [-0.012, 0.012, -0.022, -0.02, 0.03, 0.05], HALF], [0.92, [0, -0.005, 0.003, -0.012, 0, -0.014]], [1, still]),
    left: [{ hold: "fore", at: 0, till: 0.02 }, { hold: "mag", at: 0.075, till: 0.49, arc: [-0.06, -0.06, 0.02] }, { hold: "fore", at: 0.595, till: 1, arc: [-0.05, -0.05, 0] }], right: stay("grip"),
    beats: [...SHELLS.map((s): Beat => [s, [0, 0.45, 0], [5, 0, -4]]), [back, [0, 0.1, 0.8], [9, 0, 3]], [home, [0, -0.05, -0.9], [-10, 0, -4]]],
  };
}
/** Where a shell sits in a barrel once the barrels have dropped open, as far from where it rests in the closed gun as its chamber moved: forward, down and tipped with them. Worked out from the pin and the chambers in `coach` in `tools/blender/models.py`. */
const CHAMBER = [-0.0142, -0.0122, -BREAK.angle] as const, BARREL = 0.0128;
/** The thumb lever goes over and the barrels drop; the empties come out, a shell goes into each barrel from the hand that fetched it, and the barrels are swung up shut again with the left hand under the forend. */
function breakOpen(dur: number, r: Rifle): Script {
  const open = BREAK.open + HEARD.drop / dur, dropped = open + 0.045, knock = BREAK.shut + HEARD.snap / dur, w = 0.75 + r.kick * 0.25, arrive = BREAK.in.map((k) => k + HEARD.shell / dur), [y, z, tip] = CHAMBER;
  const low: readonly number[] = [-0.075, -0.24, 0.09, 0.5, 0, 0.3], keys = arrive.flatMap((a, i) => { const x = (i ? 1 : -1) * BARREL, from = i ? arrive[i - 1]! + 0.03 : a - 0.2; return [[from, [x - 0.06, ...low.slice(1)], i ? IO : LINE], [a - 0.05, [x, y + 0.035, z + 0.05, tip + 0.3, 0, 0.05], IO], [a, [x, y, z, tip, 0, 0], HALF], [a + 0.03, [x, y, z, tip, 0, 0], OUT]] as const; });
  return {
    bolt: track([open - 0.005, [0, 0]], [dropped, [1, 0], OUT], [knock - 0.055, [1, 0]], [knock, [0, 0], HALF]),
    mag: track(...keys), shows: arrive.map((a, i) => [i ? arrive[i - 1]! + 0.03 : a - 0.2, a + 0.03] as const),
    gun: track([0, still], [0.03, [0, -0.012, 0.006, -0.03, 0, 0.05], OUT], [0.11, [-0.045, 0.1, -0.03, 0.22, 0.2, -0.72]], [arrive[1]! + 0.04, [-0.045, 0.1, -0.03, 0.22, 0.2, -0.72]], [knock - 0.11, [-0.025, 0.04, -0.004, 0.09, 0.07, -0.06]], [knock - 0.02, [-0.02, 0.03, 0.01, 0.1, 0.06, 0.02], HALF], [knock + 0.012, [-0.012, 0.01, -0.03 * w, -0.02, 0.03, 0.04], IN], [0.93, [0, -0.005, 0.003, -0.012, 0, -0.014]], [1, still]),
    left: [{ hold: "fore", at: 0, till: open + 0.03 }, { hold: "mag", at: open + 0.09, till: arrive[1]! + 0.03, arc: [-0.06, -0.06, 0.02] }, { hold: "fore", at: knock - 0.15, till: 1, arc: [-0.05, -0.05, 0] }], right: stay("grip"),
    beats: [[open, [0, 0.14, 0.12], [9, 0, 2]], ...arrive.map((a): Beat => [a, [0, 0.45, 0], [5, 0, -4]]), [knock, [0, -0.06, -0.95 * w], [-11 * w, 0, -4]]],
  };
}
/** A pose held for the length of a job that has its own moving parts. */
const pose = (at: readonly number[], from: number, to: number): Track => track([0, still], [from * 0.4, at.map((v) => v * -0.06), OUT], [from, at], [to, at], [1, still]);
function lever(dur: number, r: Rifle): Script {
  void dur; void r; return { gun: track([0, still], [0.05, [0, -0.012, 0.006, -0.03, 0, 0.05], OUT], [0.17, [-0.055, 0.045, 0.015, 0.17, 0.2, -0.32], PAST], [0.36, [-0.05, 0.05, 0.02, 0.21, 0.21, -0.3]], [SEAT + 0.02, [-0.052, 0.04, -0.012, 0.16, 0.2, -0.34], HALF], [0.56, [-0.05, 0.045, 0.012, 0.18, 0.18, -0.28]], [0.68, [-0.03, 0.03, 0.006, 0.05, 0.1, -0.1], IN], [0.8, [-0.012, 0.012, 0.012, 0.07, 0.04, 0.03]], [0.93, [0, -0.005, 0, -0.01, 0, 0.01]], [1, still]), left: stay("fore"), right: stay("knob"), beats: [[0.2, [0, -0.3, 0], [-6, 0, 3]], [SEAT + 0.03, [0, 0, -0.6], [-4, 0, 0]], [0.68, [0, 0.4, 0], [8, 0, -3]], [0.79, [0, -0.1, 0.1], [2, 0, 2]]] };
}
const IDLE: Script = { gun: track([0, still]), left: stay("fore"), right: stay("grip"), beats: [] };
/** Up from the hip, a touch too far, and the left hand catches the barrel on the way. */
function draw(dur: number, r: Rifle): Script {
  void dur; const small = !!r.handgun, w = small ? 0.7 : 1.5 - r.move * 0.5;
  return { gun: small ? track([0, [0.04, -0.27, 0.12, -1.1, 0.1, 0.5]], [0.62, [-0.004, 0.012, -0.012, 0.09, -0.02, -0.06], OUT], [0.84, [0, -0.003, 0.002, -0.015, 0, 0.01]], [1, still]) : track([0, [0.05, -0.33, 0.1, -0.62, 0.5, 0.75]], [0.6, [-0.006, 0.014 * w, -0.004, 0.05 * w, -0.03, -0.07], OUT], [0.82, [0, -0.005, 0.002, -0.014, 0.004, 0.014]], [1, still]), left: [{ hold: "away", at: 0, till: small ? 0.2 : 0.16 }, { hold: "fore", at: small ? 0.66 : 0.58, till: 1 }], right: stay("grip"), beats: [[small ? 0.66 : 0.58, [0.05, 0.22 * w, 0], [3, 0, -3]]] };
}
const made = new Map<string, Script>();
/** What the hands do for this gun and this job, which takes `dur` seconds. */
export function scriptFor(r: Rifle, kind: string, dur: number, /** it loads from a strip of rounds, not a box */ clip = false): Script {
  const key = `${r.id} ${kind} ${dur.toFixed(3)} ${r.kick} ${clip}`; let s = made.get(key); if (s) return s;
  if (kind === "bolt") s = r.action === "bolt" ? throwBolt(dur, r) : r.action === "pump" ? pump(dur, r) : r.action === "lever" ? { ...IDLE, gun: track([0, still], [0.32, [-0.012, 0.03, 0.012, 0.09, 0.05, -0.2]], [0.5, [-0.012, 0.03, 0.012, 0.09, 0.05, -0.2]], [0.8, [0, -0.004, -0.004, -0.02, 0, 0.02], HALF], [1, still]), right: stay("knob"), beats: [[0.36, [0, -0.15, 0], [-4, 0, 2]], [0.84, [0, 0.22, 0], [5, 0, -2]]] } : IDLE;
  else if (kind === "draw") s = draw(dur, r);
  else if (kind !== "reload" || r.flint) s = IDLE;
  else if (r.throws) s = { ...IDLE, gun: r.throws.what === "potato" ? track([0, still], [0.05, [0, -0.015, 0.01, -0.05, 0, 0.04], OUT], [0.18, [-0.11, -0.785, 0.16, 1.125, 0.04, 0.1]], [0.29, [-0.11, -0.785, 0.16, 1.125, 0.04, 0.1]], [0.44, [-0.11, -0.815, 0.16, 1.1, 0.04, 0.1], IN], [0.5, [-0.11, -0.785, 0.16, 1.125, 0.04, 0.1], OUT], [0.63, [-0.03, 0.02, 0.03, 0.16, 0.2, -0.3]], [0.84, [-0.03, 0.02, 0.03, 0.16, 0.2, -0.3]], [0.95, [0, -0.007, 0, -0.015, 0, 0.02]], [1, still]) : pose(r.throws.what === "paint" ? [-0.05, -0.05, -0.01, 0.2, 0.26, -0.36] : [-0.04, 0.02, 0.03, 0.26, 0.22, -0.3], 0.12, 0.86), beats: r.throws.what === "potato" ? [[0.44, [0, -0.6, 0], [3, 0, 0]], [0.8, [0, 0, 0.2], [2, 0, 0]]] : r.throws.what === "firework" ? [[0.44, [0, -0.1, 0.5], [6, 0, 0]]] : [[0.12, [0, -0.1, 0], [0, 0, 3]], [0.68, [0, -0.35, 0], [2, 0, -5]]] };
  else if (r.action === "lever") s = { ...IDLE, gun: pose([-0.05, -0.1, -0.02, 0.62, 0.5, -0.3], 0.1, POUR[1] + 0.02) };
  else s = r.turnbolt ? breechload(dur, r) : r.action === "single" ? lever(dur, r) : r.action === "pump" ? feed(dur, r) : r.action === "break" ? breakOpen(dur, r) : r.handgun ? swapClip(dur, r) : clip ? strip(dur, r) : swapMag(dur, r);
  made.set(key, s); return s;
}
