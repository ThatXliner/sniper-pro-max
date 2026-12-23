export interface Rifle {
  id: string; name: string; model: string; blurb: string;
  action: "bolt" | "semi";
  /** seconds between shots */
  cycle: number;
  mag: number; reload: number; ads: number;
  zoom: [number, number];
  /** multiplier on movement speed */
  move: number;
  /** metres per second */
  velocity: number;
  /** how hard the round is pulled down, in m/s²; 0 flies flat */
  drop: number;
  /** how much wall a round can chew through */
  power: number;
  kick: number;
  damage: { head: number; torso: number; limb: number };
  hipSpread: number;
  scope: "duplex" | "mildot" | "chevron" | "post" | "none";
  sound: { shot: string; pitch: number; low: number };
  paint: number;
}

export const RIFLES: Rifle[] = [
  { id: "intervention", name: "Intervention", model: "intervention", blurb: "Bolt-action .408. Flat, fast bullet and a quick scope. The all-rounder.", action: "bolt", cycle: 0.95, mag: 7, reload: 2.3, ads: 0.24, zoom: [4.5, 9], move: 0.96, velocity: 1500, drop: 0, power: 3.2, kick: 1.25, damage: { head: 250, torso: 130, limb: 80 }, hipSpread: 2.6, scope: "mildot", sound: { shot: "shot_heavy", pitch: 1, low: 1 }, paint: 0x3d4145 },
  { id: "awp", name: "AWP", model: "awp", blurb: "Bolt-action .338. One hit kills anywhere, legs included. Slow to carry and cycle.", action: "bolt", cycle: 1.2, mag: 5, reload: 2.6, ads: 0.27, zoom: [4, 8], move: 0.92, velocity: 1600, drop: 0, power: 4.2, kick: 1.45, damage: { head: 400, torso: 220, limb: 110 }, hipSpread: 3, scope: "duplex", sound: { shot: "shot_heavy", pitch: 0.92, low: 1.15 }, paint: 0x474c35 },
  { id: "scout", name: "Scout", model: "scout", blurb: "Light bolt-action. Fast on its feet, fast to scope, fast to cycle.", action: "bolt", cycle: 0.52, mag: 10, reload: 1.7, ads: 0.13, zoom: [2.8, 5], move: 1.08, velocity: 520, drop: 60, power: 1.4, kick: 0.7, damage: { head: 200, torso: 105, limb: 60 }, hipSpread: 1.2, scope: "chevron", sound: { shot: "shot_light", pitch: 1.05, low: 0.45 }, paint: 0x666c72 },
  { id: "mosin", name: "Mosin-Nagant", model: "bolt_action_rifle_7_62", blurb: "Five rounds, wooden stock, old glass. Slow bullet, so aim high and lead.", action: "bolt", cycle: 0.78, mag: 5, reload: 2.0, ads: 0.19, zoom: [3.5, 3.5], move: 1.02, velocity: 420, drop: 90, power: 2.2, kick: 1, damage: { head: 220, torso: 120, limb: 70 }, hipSpread: 1.8, scope: "post", sound: { shot: "shot_wood", pitch: 1, low: 0.75 }, paint: 0x7a4a2a },
  { id: "dragunov", name: "Dragunov SVD", model: "dragunov", blurb: "Semi-auto. Four shots a second, one per body.", action: "semi", cycle: 0.25, mag: 10, reload: 1.9, ads: 0.18, zoom: [3, 6], move: 1, velocity: 560, drop: 70, power: 1.6, kick: 0.62, damage: { head: 200, torso: 100, limb: 55 }, hipSpread: 1.8, scope: "chevron", sound: { shot: "shot_semi", pitch: 1.02, low: 0.55 }, paint: 0x5a3219 },
  { id: "barrett", name: "Barrett M82", model: "barrett", blurb: "Semi-auto .50 cal. Shoots straight through walls. Heavy, loud, kicks hard.", action: "semi", cycle: 1.05, mag: 10, reload: 3.1, ads: 0.32, zoom: [5, 10], move: 0.9, velocity: 1700, drop: 0, power: 9, kick: 1.8, damage: { head: 400, torso: 260, limb: 140 }, hipSpread: 3.2, scope: "mildot", sound: { shot: "shot_fifty", pitch: 0.92, low: 1.4 }, paint: 0x7d6c52 },
];
export const PISTOL: Rifle = { id: "pistol", name: "Walther P38", model: "service_pistol", blurb: "", action: "semi", cycle: 0.13, mag: 9, reload: 1.25, ads: 0.1, zoom: [1.25, 1.25], move: 1.1, velocity: 400, drop: 45, power: 0.6, kick: 0.4, damage: { head: 130, torso: 52, limb: 34 }, hipSpread: 1.0, scope: "none", sound: { shot: "shot_pistol", pitch: 1, low: 0.3 }, paint: 0x333333 };

/** The workshop: every slider is a multiplier, 1 is stock. */
export interface Tune { cycle: number; ads: number; move: number; kick: number; zoom: number; drop: number }
export const STOCK: Tune = { cycle: 1, ads: 1, move: 1, kick: 1, zoom: 1, drop: 1 };
export const TUNE_RANGE: { key: keyof Tune; label: string; min: number; max: number }[] = [
  { key: "cycle", label: "Fire rate", min: 0.6, max: 2.5 },
  { key: "ads", label: "Scope-in speed", min: 0.6, max: 2.5 },
  { key: "move", label: "Mobility", min: 0.8, max: 1.4 },
  { key: "zoom", label: "Zoom", min: 0.6, max: 1.6 },
  { key: "drop", label: "Bullet drop", min: 0, max: 2 },
  { key: "kick", label: "Recoil", min: 0, max: 2 },
];
export const PAINTS = [0x5d6b52, 0x3f6f73, 0x77716a, 0x8b6a3f, 0x2b2d31, 0xd8d2c4, 0xa33b32, 0xd98a2b, 0x4a5a94, 0xc77fa0];

export type Tool = "grapple" | "blink" | "none";
export type Legs = "classic" | "flow";
export type Difficulty = "chill" | "normal" | "sharp";
export interface BotSkill { react: number; aim: number; settle: number; bullet: number; damage: number; assist: number; peek: number; enemies: number }
export const DIFFICULTY: Record<Difficulty, BotSkill & { blurb: string }> = {
  chill: { react: 0.95, aim: 4.6, settle: 2.8, bullet: 75, damage: 9, assist: 0.075, peek: 1.5, enemies: 8, blurb: "Slow bullets, forgiving heads." },
  normal: { react: 0.62, aim: 3.3, settle: 1.9, bullet: 100, damage: 13, assist: 0.04, peek: 1.15, enemies: 8, blurb: "They shoot back. Keep moving." },
  sharp: { react: 0.38, aim: 2.2, settle: 1.1, bullet: 135, damage: 18, assist: 0.012, peek: 0.85, enemies: 9, blurb: "Stand still and you're done." },
};
export type Mode = "skirmish" | "endless";

export interface Settings {
  rifle: string; tunes: Record<string, Tune>; paints: Record<string, number>;
  tool: Tool; legs: Legs; difficulty: Difficulty; mode: Mode; map: string;
  sens: number; scopeSens: number; /** vertical degrees, the way Roblox counts them */ view: number; rawMouse: boolean; volume: number; music: number; quality: "high" | "medium" | "low";
  toggleAds: boolean; invertY: boolean; markers: boolean; dot: boolean; shake: number;
}
const DEFAULTS: Settings = {
  rifle: "intervention", tunes: {}, paints: {}, tool: "grapple", legs: "classic", difficulty: "normal", mode: "skirmish", map: "souk",
  sens: 1, scopeSens: 1, view: 80, rawMouse: false, volume: 0.8, music: 0.45, quality: "high", toggleAds: false, invertY: false, markers: true, dot: true, shake: 1,
};
/** Radians turned per mouse count at sensitivity 1. */
export const TURN = 0.0022;
const KEY = "sniper-pro-max";
/** What the rifles were called before they were modelled on real ones, so saved picks and tuning carry over. */
const RENAMED: Record<string, string> = { longhaul: "intervention", skipjack: "scout", redwood: "mosin", metronome: "dragunov", doorstop: "barrett" };
export function loadSettings(): Settings {
  try {
    const s: Settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }, now = (id: string) => RENAMED[id] ?? id;
    return { ...s, rifle: now(s.rifle), tunes: Object.fromEntries(Object.entries(s.tunes).map(([id, t]) => [now(id), t])) };
  } catch { return { ...DEFAULTS }; }
}
export const saveSettings = (s: Settings) => localStorage.setItem(KEY, JSON.stringify(s));
export function tuned(r: Rifle, tune: Partial<Tune> = {}): Rifle {
  const t = { ...STOCK, ...tune };
  return { ...r, cycle: r.cycle / t.cycle, ads: r.ads / t.ads, move: r.move * t.move, kick: r.kick * t.kick, drop: r.drop * t.drop, zoom: [r.zoom[0] * t.zoom, r.zoom[1] * t.zoom] };
}

/** Scopes are zeroed here: closer than this, just aim at them. */
export const ZERO = 25;
type Flight = Pick<Rifle, "drop" | "velocity">;
/** Angle the barrel is tilted up so the round crosses the crosshair at ZERO. */
export const zeroLift = (r: Flight) => (r.drop * ZERO) / (2 * r.velocity ** 2);
/** Angle below the crosshair where the round lands at `d` metres. */
export const holdover = (r: Flight, d: number) => (r.drop * (d - ZERO)) / (2 * r.velocity ** 2);
