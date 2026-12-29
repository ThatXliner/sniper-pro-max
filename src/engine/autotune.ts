import { levelSaves, WORTH } from "./cost";
import { CONTROL_IDS, CONTROLS, graphicsFrom, pinsFrom, PRESETS, presetOf, qualityOf, type ControlId, type Graphics, type Pins, type PresetId } from "./graphics";

/**
 * Every step down there is, from the one you'd notice least to the one you'd notice most, judged from full-size pictures of each beside High.
 * Turning things down goes through it from the top, and turning them back up from the bottom.
 */
export const STEPS: readonly (readonly [ControlId, level: number])[] = [
  ["fog", 1], ["fog", 0], ["smoothing", 1], ["floors", 0], ["cracks", 1], ["cracks", 0], ["corners", 0], ["sharpness", 1],
  ["shadows", 1], ["blasts", 1], ["reflections", 1], ["rays", 1], ["rich", 1], ["bits", 0], ["shadows", 0], ["blasts", 0], ["rays", 0], ["rich", 0], ["reflections", 0], ["wear", 0],
  ["rooms", 0], ["smoothing", 0], ["sharpness", 0],
];
/** The ones worth taking alone: each saves time and you'd have to look for it. Together they save nearly two fifths of a frame. If that isn't enough, it's far too slow for them and Low goes in. They save more than Medium does and look better, so Medium is never the answer. */
const SINGLES = STEPS.slice(0, 8);

/** Seconds a frame may take, a little under a screen of 60 so the jitter of a synced screen doesn't count, and what to aim for when it takes longer. Where the card is timed it has to fit in one turn of a screen of 60, with some to spare. */
export const SLOW = 1 / 55; const AIM = 1 / 66, CARD_AIM = 0.0155;
/** The same for the time on the graphics card alone. A card done sooner than this isn't what's holding the game up. */
export const CARD = 0.013;
/** What turning things back up aims for, on the card or on a fast screen. */
const ROOM = 0.014;
/** Seconds of play each look goes by, and how many in a row have to agree. */
export const LOOK = 5; const AGREE = 3;
/** Seconds left out after a map comes in, and after anything else that wasn't play. */
export const FRESH = 5, BACK = 1.5;
/** How often it may turn things down in one visit, and how often it may try turning some back up. */
export const DOWNS = 3, UPS = 2;
/** The least a change should save, since less can't be told from one part of a map being heavier than another. */
const LEAST = 0.1;

/** What it found out about this computer. */
export interface Tuned { graphics: Graphics; /** settled on this. Otherwise it's still working on it */ done: boolean; /** the share of a frame at High that's known to be too much */ over: number; /** lowering things didn't help, so it never tries */ off: boolean; /** what the player had picked when it found this out */ pins: Pins }
export const tunedFrom = (raw: unknown): Tuned | null => { if (!raw || typeof raw !== "object") return null; const t = raw as Partial<Tuned>; return { graphics: graphicsFrom(t.graphics), done: !!t.done, over: typeof t.over === "number" ? t.over : 1.01, off: !!t.off, pins: pinsFrom(t.pins) }; };
const NEW: Tuned = { graphics: { ...PRESETS.high }, done: false, over: 1.01, off: false, pins: {} };
/** Where to go on from once the player has picked other levels. How much was too much still holds. If nothing ever was, all they haven't picked is on High. */
export function around(t: Tuned, pins: Pins): Tuned { const free = t.off || t.over > 1; return { graphics: { ...(free ? PRESETS.high : t.graphics), ...pins }, done: false, over: free ? 1.01 : t.over, off: false, pins: { ...pins } }; }

/** How many dots a sharpness draws, as a share of what Full does on this screen. */
export type Dots = (sharpness: number) => number;
const square: Dots = (s) => s * s;
/** What a frame should take with these, as a share of one at High. Fewer dots save nothing on a screen that has more than the game draws. */
export function timeOf(g: Graphics, dots: Dots = square) {
  const q = qualityOf(g); let t = 1;
  for (const id of CONTROL_IDS) { if (g[id] >= PRESETS.high[id]) continue; let save = levelSaves(id, g[id]); if (id === "sharpness") save *= (1 - dots(q.sharpness)) / (1 - square(q.sharpness)); t *= 1 - save; }
  return t;
}
const same = (a: Pins, b: Pins) => CONTROL_IDS.every((id) => a[id] === b[id]);
const least = (a: Graphics, b: Graphics) => Object.fromEntries(CONTROL_IDS.map((id) => [id, Math.min(a[id], b[id])])) as Graphics;

interface Plan { graphics: Graphics; /** the share of a frame it should save */ saves: number; steps: string[]; preset: boolean }
/** What to turn down to save this share of a frame: single settings if they can, or else Low. Never anything the player picked. */
export function lower(from: Graphics, need: number, dots: Dots = square, barred: ReadonlySet<string> = new Set(), pins: Pins = {}): Plan | null {
  const t0 = timeOf(from, dots), saves = (g: Graphics) => 1 - timeOf(g, dots) / t0, want = Math.max(need, LEAST);
  let picked: (typeof STEPS)[number][] = []; const put = (steps: typeof STEPS) => { const g = { ...from }; for (const [id, n] of steps) g[id] = Math.min(g[id], n); return g; };
  for (const s of SINGLES) {
    if (s[0] in pins || barred.has(s.join()) || s[1] >= from[s[0]] || saves(put([...picked, s])) - saves(put(picked)) < WORTH / 2) continue;
    picked.push(s); if (saves(put(picked)) >= want) break;
  }
  if (saves(put(picked)) >= want) {
    // the last one in may have made an earlier one needless
    for (const s of [...picked].reverse()) { const rest = picked.filter((p) => p !== s); if (saves(put(rest)) >= want) picked = rest; }
    const graphics = put(picked); return { graphics, saves: saves(graphics), steps: picked.map((s) => s.join()), preset: false };
  }
  const graphics = { ...least(from, PRESETS.low), ...pins };
  return saves(graphics) < WORTH ? null : { graphics, saves: saves(graphics), steps: [], preset: true };
}
/** What can go back up when a frame may take `room` times as long, what you'd notice most first. Nothing that comes near `over`, which was too much. */
export function higher(from: Graphics, room: number, over: number, dots: Dots = square, pins: Pins = {}): Graphics | null {
  const most = Math.min(timeOf(from, dots) * room, over * 0.97); let g = { ...from };
  for (const [id, n] of [...STEPS].reverse()) if (g[id] === n && !(id in pins)) { const up = { ...g, [id]: n + 1 }; if (timeOf(up, dots) <= most) g = up; }
  return same(g, from) ? null : g;
}

export interface Change { graphics: Graphics; /** more to draw than now, so it waits until no match is on */ up: boolean; /** nothing helped, so it goes back to how it was */ gaveUp: boolean }
/** Watches how long frames take while somebody plays, and works out the best picture this computer can keep up with. It only ever asks: the game makes the change once nobody would mind, and says so with `made`. */
export class Autotune {
  /** asked for and not made yet */ next: Change | null = null;
  private frames: number[] = []; private span = 0; private wait = FRESH; private cards: number[] = [];
  /** looks in a row that came out the same way */ private looks: { slow: boolean; took: number; card: number | null }[] = [];
  private downs = DOWNS; private ups = UPS; private barred = new Set<string>();
  /** the last change, until it's known whether it helped */ private trial: { from: Graphics; took: number; card: number | null; plan: Plan } | null = null;
  /** the last change turned things up */ private raised: Graphics | null = null; /** Low went in */ private leapt: boolean;

  constructor(private t: Tuned = NEW, private readonly dots: Dots = square, private readonly save: (t: Tuned) => void = () => {}) { /* one that was left unsettled had just had Low put in or the player pick something, and may have room */ this.leapt = !t.done && t.over <= 1; }
  get graphics() { return this.t.graphics; }
  /** What it knows so far, which is saved once a change has proved itself. */
  get found(): Readonly<Tuned> { return this.t; }
  /** Whether a frame should be timed on the card. Once it has settled, only if things got slow. */
  get curious() { return !this.t.off && !this.next && (!this.t.done || !!this.looks[0]?.slow); }
  /** The card took this many seconds over a frame. */
  card(seconds: number) { if (seconds > 0) this.cards.push(seconds); }
  /** Another map is in. What was seen on the last one says nothing about this one, nor can a change be judged across the two. */
  fresh() { this.clear(FRESH); this.trial = null; }
  private clear(wait: number) { this.frames.length = this.cards.length = this.looks.length = this.span = 0; this.wait = wait; }
  /** One frame, and whether it was settled play. */
  frame(raw: number, playing: boolean) {
    if (this.t.off || this.next) return;
    if (!playing) { this.wait = Math.max(this.wait, BACK); return; }
    // a stall counts as one frame and not as all the time it took
    const long = Math.min(raw, 0.25); if (this.wait > 0) { this.wait -= long; return; }
    this.frames.push(raw); if ((this.span += long) < LOOK) return;
    // without the few slowest, which are single hitches. The rest is averaged and not just the middle one taken, since a card that can't keep up gives a run of quick frames and then a long one
    // anything else the card is doing only ever makes a frame longer on it, so the quicker ones say more
    const f = this.frames.sort((a, b) => a - b), n = f.length - Math.max(2, Math.ceil(f.length * 0.03)); let sum = 0; for (let i = 0; i < n; i++) sum += f[i]!;
    const took = sum / n, c = this.cards.sort((a, b) => a - b), card = c.length >= 3 ? c[c.length >> 2]! : null, slow = took > SLOW && (card === null || card > CARD);
    this.frames = []; this.cards = []; this.span = 0;
    if (this.looks[0]?.slow !== slow) this.looks = []; this.looks.push({ slow, took, card }); if (this.looks.length < AGREE) return;
    const last = this.looks.at(-1)!; this.looks = []; if (slow) this.tooSlow(last.took, last.card); else this.smooth(last.took, last.card);
  }
  /** The change it asked for is on the screen. */
  made() { const { next } = this; if (!next) return; this.next = null; this.t = { ...this.t, graphics: next.graphics }; this.clear(BACK); }
  private keep(t: Partial<Tuned>) { this.t = { ...this.t, ...t }; this.save(this.t); }
  private ask(graphics: Graphics, up: boolean, gaveUp = false) { this.next = { graphics, up, gaveUp }; }

  private smooth(took: number, card: number | null) {
    this.trial = this.raised = null; if (this.t.done) return;
    // Low may have been more than it took. With nothing to say how much room there is, it tries a third more, which is about what sharpness takes
    const room = card !== null ? ROOM / card : took < ROOM ? ROOM / took : 1.35, up = this.leapt && this.ups > 0 ? higher(this.graphics, room, this.t.over, this.dots, this.t.pins) : null;
    this.keep({ done: !up }); if (up) { this.ups--; this.raised = this.graphics; this.ask(up, true); } else this.leapt = false;
  }
  private tooSlow(took: number, card: number | null) {
    const { trial, raised } = this, over = Math.min(this.t.over, timeOf(this.graphics, this.dots)); this.trial = this.raised = null;
    if (raised) { this.t = { ...this.t, over }; this.ask(raised, false); return; }
    let from = this.graphics, was = took, wasCard = card;
    if (trial) {
      const helped = 1 - (card !== null && trial.card !== null ? card / trial.card : took / trial.took) >= trial.plan.saves / 2;
      if (!helped) { ({ from, took: was, card: wasCard } = trial); /* nor would less of the same */ for (const s of trial.plan.steps) { const [id, n] = s.split(","); for (const [c, m] of STEPS) if (c === id && m >= +n!) this.barred.add(`${c},${m}`); } if (trial.plan.preset) return this.stop(from); }
    }
    const plan = this.downs > 0 ? lower(from, 1 - ((wasCard !== null ? CARD_AIM / wasCard : AIM / was)), this.dots, this.barred, this.t.pins) : null;
    if (!plan) return this.stop(from);
    this.t = { ...this.t, done: false, over }; this.downs--; this.leapt = plan.preset; this.trial = { from, took: was, card: wasCard, plan }; this.ask(plan.graphics, false);
  }
  /** It's as smooth as the picture can make it, so that's all for this visit. If nothing helped at all, the picture was never why, and it doesn't try again. */
  private stop(at: Graphics) { const moved = !same(at, this.graphics), off = moved && same(at, { ...PRESETS.high, ...this.t.pins }); this.downs = this.ups = 0; this.keep({ graphics: at, done: true, off }); if (moved) this.ask(at, true, off); }
}

const said = (id: ControlId, n: number) => { const { label, levels } = CONTROLS[id], name = levels[n]![0]; return `${name === "Off" ? "no" : name === "On" ? "" : name.toLowerCase()} ${label.toLowerCase()}`.trim(); };
/** The nearest preset, and what's different from it, the way a player would say it. */
export function describe(g: Graphics) {
  const name = (p: PresetId) => p[0]!.toUpperCase() + p.slice(1), exact = presetOf(g); if (exact !== "custom") return name(exact);
  const [[p, diff]] = (Object.keys(PRESETS) as PresetId[]).map((q) => [q, CONTROL_IDS.filter((id) => PRESETS[q][id] !== g[id])] as const).sort((a, b) => a[1].length - b[1].length) as [readonly [PresetId, ControlId[]]];
  return diff.length > 2 ? `a mix near ${name(p)}` : `${name(p)}, with ${diff.map((id) => said(id, g[id])).join(" and ")}`;
}

/** What a player's settings hold about graphics. */
export interface Choice { graphics: Graphics; /** Auto is on */ auto: boolean; /** levels Auto has to leave alone */ pins: Pins; /** what it found out, by computer */ tuned: Record<string, Tuned> }
export const tunedFor = (s: Choice, computer: string) => tunedFrom(s.tuned[computer]);
/** Auto from wherever it had got to on this computer, with the graphics set to that. If they've picked other levels since, it tunes the rest again. Null when Auto is off. */
export function tunerFor(s: Choice, computer: string, dots: Dots, save: () => void): Autotune | null {
  if (!s.auto) return null; const was = tunedFor(s, computer) ?? NEW, t = new Autotune(same(was.pins, s.pins) ? was : around(was, s.pins), dots, (found) => { s.tuned[computer] = found; save(); }); s.graphics = t.graphics; return t;
}
/** What the menu says under Auto. */
export const report = (t: Tuned | null) => `Auto-tunes the best settings for your computer. ${t?.done ? `Settled on <b>${describe(t.graphics)}</b>.` : "Still tuning while you play."}`;
