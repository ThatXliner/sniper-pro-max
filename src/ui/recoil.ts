import { strays, type Rifle } from "../game/config";
import { loose, Recoil, pattern, type Hole } from "../game/recoil";

const FAR = 25, deg = (m: number) => Math.atan(m / FAR) * 57.3;

/** How far one round throws the view up, and how long it takes to come back down. */
export function flip(r: Rifle, aimed = true) {
  const g = new Recoil(() => 0.5), base = g.shot(r, r.kick, aimed).up; let top = 0, back = 0;
  for (let t = 0; t < 1.5; t += 1 / 240) { g.settle(1 / 240); top = Math.max(top, g.up); if (g.up > 0.08 * top) back = t; }
  return { up: top + base, back };
}
/** Climb and drift of a string nobody corrects, in degrees. */
const spread = (h: Hole[]) => ({ up: Math.max(...h.map((q) => q.up)) - Math.min(...h.map((q) => q.up)), wide: Math.max(...h.map((q) => q.right)) - Math.min(...h.map((q) => q.right)) });
export function verdict(r: Rifle, aimed: boolean) {
  if (!aimed) return `Hip fire lands inside ${(loose(r) * 2).toFixed(1)}° standing still`;
  const f = flip(r); if (strays(r)) return `Kicks ${f.up.toFixed(1)}° up. The ball lands up to ${r.flint!.wander}° off, however well you aim`; if (!r.auto) return `Kicks ${f.up.toFixed(1)}° up, back on target in ${f.back.toFixed(2)} s`;
  const p = pattern(r, true), s = spread(p); return `Climbs ${s.up.toFixed(1)}° over ${p.length} rounds, drifts ${s.wide.toFixed(1)}°`;
}

/** Draws holes on a target. A body stands behind it the size it looks at 25 metres, so the numbers mean something. */
export function drawTarget(c: HTMLCanvasElement, sets: { holes: Hole[]; color: string; join?: boolean; ring?: number }[], small = false) {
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
  for (const s of sets) {
    g.strokeStyle = g.fillStyle = s.color; if (s.ring) { g.setLineDash([4, 4]); g.beginPath(); g.arc(X(0), Y(0), s.ring * px, 0, 7); g.stroke(); g.setLineDash([]); }
    if (s.join && s.holes.length > 1) { g.globalAlpha = 0.45; g.beginPath(); s.holes.forEach((q, i) => (i ? g.lineTo(X(q.right), Y(q.up)) : g.moveTo(X(q.right), Y(q.up)))); g.stroke(); g.globalAlpha = 1; }
    for (const q of s.holes) { g.beginPath(); g.arc(X(q.right), Y(q.up), small ? 2 : 3.6, 0, 7); g.fill(); }
  }
}
