import type { Rifle } from "../game/config";
import type { Game } from "../game/game";
import { Range, Recoil, STILL, pattern, type Hole } from "../game/recoil";

const BONE = "#f6eee0", GOLD = "#ffcf5c", FAR = 25, deg = (m: number) => Math.atan(m / FAR) * 57.3;

/** How far one round throws the view up, and how long it takes to come back down. */
export function flip(r: Rifle, aimed = true) {
  const g = new Recoil(() => 0.5), base = g.shot(r, r.kick, aimed).up; let top = 0, back = 0;
  for (let t = 0; t < 1.5; t += 1 / 240) { g.settle(1 / 240); top = Math.max(top, g.up); if (g.up > 0.08 * top) back = t; }
  return { up: top + base, back };
}
/** Climb and drift of a string nobody corrects, in degrees. */
const spread = (h: Hole[]) => ({ up: Math.max(...h.map((q) => q.up)) - Math.min(...h.map((q) => q.up)), wide: Math.max(...h.map((q) => q.right)) - Math.min(...h.map((q) => q.right)) });
export function verdict(r: Rifle, aimed: boolean) {
  if (!aimed) return `Hip fire lands inside ${(r.hipSpread * STILL * 2).toFixed(1)}° standing still`;
  const f = flip(r); if (!r.auto) return `Kicks ${f.up.toFixed(1)}° up, back on target in ${f.back.toFixed(2)} s`;
  const p = pattern(r, true), s = spread(p); return `Climbs ${s.up.toFixed(1)}° over ${p.length} rounds, drifts ${s.wide.toFixed(1)}°`;
}

/** Draws holes on a target. A body stands behind it the size it looks at 25 metres, so the numbers mean something. */
export function drawTarget(c: HTMLCanvasElement, sets: { holes: Hole[]; color: string; join?: boolean; ring?: number }[], small = false, aim?: { up: number; right: number }) {
  const k = devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
  const g = c.getContext("2d")!; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  let up = 1.9, down = 0.8, side = 1; for (const s of sets) { for (const q of s.holes) { up = Math.max(up, q.up + 0.3); down = Math.max(down, -q.up + 0.2); side = Math.max(side, Math.abs(q.right) + 0.2); } if (s.ring) { up = Math.max(up, s.ring + 0.2); down = Math.max(down, s.ring + 0.2); side = Math.max(side, s.ring + 0.2); } }
  const px = Math.min((H - 8) / (up + down), (W / 2 - 6) / side), X = (r: number) => W / 2 + r * px, Y = (u: number) => 4 + (up - u) * px;
  // aim is at the chest, 1.25 m up
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = "#f6eee01f"; const at = (m: number) => deg(m - 1.25), R = (x: number, a: number, b: number) => { g.beginPath(); g.roundRect(X(deg(-x)), Y(at(b)), 2 * deg(x) * px, (at(b) - at(a)) * px, deg(0.09) * px); g.fill(); };
  R(0.25, 0.85, 1.48); g.beginPath(); g.arc(X(0), Y(at(1.66)), deg(0.125) * px, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.roundRect(X(deg(s * 0.12)) - deg(0.1) * px, Y(at(0.82)), deg(0.2) * px, (at(0.82) - at(0)) * px, 4); g.fill(); } g.restore();
  g.lineWidth = 1; g.strokeStyle = "#f6eee026"; g.fillStyle = "#f6eee0a0"; g.font = "600 11px Archivo"; g.textBaseline = "middle"; const every = px < 14 ? 5 : px < 34 ? 2 : 1;
  for (let d = every; d < 30; d += every) { if (d * px > Math.hypot(W, H)) break; g.beginPath(); g.arc(X(0), Y(0), d * px, 0, 7); g.stroke(); if (!small && X(d) < W - 24) g.fillText(`${d}°`, X(d) + 4, Y(0)); }
  g.strokeStyle = "#f6eee05a"; g.beginPath(); g.moveTo(X(0) - 7, Y(0)); g.lineTo(X(0) + 7, Y(0)); g.moveTo(X(0), Y(0) - 7); g.lineTo(X(0), Y(0) + 7); g.stroke();
  if (aim) { g.strokeStyle = GOLD; const x = X(aim.right), y = Y(aim.up); g.beginPath(); g.arc(x, y, 11, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { g.moveTo(x + a * 6, y + b * 6); g.lineTo(x + a * 16, y + b * 16); } g.stroke(); }
  for (const s of sets) {
    g.strokeStyle = g.fillStyle = s.color; if (s.ring) { g.setLineDash([4, 4]); g.beginPath(); g.arc(X(0), Y(0), s.ring * px, 0, 7); g.stroke(); g.setLineDash([]); }
    if (s.join && s.holes.length > 1) { g.globalAlpha = 0.45; g.beginPath(); s.holes.forEach((q, i) => (i ? g.lineTo(X(q.right), Y(q.up)) : g.moveTo(X(q.right), Y(q.up)))); g.stroke(); g.globalAlpha = 1; }
    for (const q of s.holes) { g.beginPath(); g.arc(X(q.right), Y(q.up), small ? 2 : 3.6, 0, 7); g.fill(); }
  }
}

/** A target you shoot from the loadout screen with the gun as it's built. Hold to fire. */
export class RecoilTest {
  readonly root = document.createElement("div"); aimed = true; private c = document.createElement("canvas"); private say = document.createElement("p"); private run: Range | null = null; private held = false; private last = 0; private frame = 0;
  constructor(private game: Game, private gun: () => Rifle) {
    this.root.className = "range"; const bar = document.createElement("div"); bar.className = "opts";
    const tabs = [["Aimed", true], ["From the hip", false]] as const, bs = tabs.map(([t, v]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => { this.aimed = v; this.run = null; mark(); this.rest(); }; bar.append(b); return b; }), mark = () => bs.forEach((b, i) => { const on = tabs[i]![1] === this.aimed; b.className = on ? "on" : ""; b.setAttribute("aria-pressed", String(on)); }); mark();
    this.c.onpointerdown = (e) => { this.c.setPointerCapture(e.pointerId); this.start(); }; this.c.onpointerup = this.c.onpointercancel = () => (this.held = false);
    this.root.append(bar, this.c, this.say); requestAnimationFrame(() => this.rest());
  }
  private get ring() { return this.aimed ? {} : { ring: this.gun().hipSpread * STILL }; }
  /** Before you shoot: where a full string would go. */
  rest() { const r = this.gun(); drawTarget(this.c, [{ holes: pattern(r, this.aimed), color: "#f6eee080", join: this.aimed && !!r.auto, ...this.ring }]); this.say.textContent = `${verdict(r, this.aimed)}. Hold the target to fire.`; }
  stop() { this.held = false; cancelAnimationFrame(this.frame); this.frame = 0; }
  private start() { this.held = true; this.run = new Range(this.gun(), this.aimed); if (!this.frame) { this.last = performance.now(); this.frame = requestAnimationFrame((t) => this.tick(t)); } }
  private tick(t: number) {
    const run = this.run; if (!run || !this.root.isConnected) { this.stop(); return; }
    const dt = Math.min(0.05, Math.max(0, (t - this.last) / 1000)), r = run.gun; this.last = t;
    if (run.step(dt, this.held)) { this.game.vm.kick(r.kick * (r.auto ? 0.6 : 1), 0); this.game.audio.play(r.suppressed ? "shot_quiet" : r.sound.shot, { rate: r.sound.pitch, vary: 0.018, gain: 0.7, ...(r.auto ? { over: "you" } : {}) }); }
    const n = run.holes.length; drawTarget(this.c, [{ holes: run.holes.slice(0, -1), color: BONE, join: this.aimed && !!r.auto, ...this.ring }, { holes: run.holes.slice(-1), color: GOLD }], false, { up: run.up + run.recoil.up, right: run.right + run.recoil.right });
    if (n) { const s = spread(run.holes); this.say.textContent = `${n} of ${r.mag} rounds. ${n > 1 ? `${s.up.toFixed(1)}° high, ${s.wide.toFixed(1)}° wide.` : ""}`; }
    this.frame = requestAnimationFrame((q) => this.tick(q));
  }
}
