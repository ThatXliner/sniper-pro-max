import { drawFace } from "./face";

type Rgb = readonly [number, number, number];
/** The colour of each stop, from a pond to a fever. */
const RAMP: readonly Rgb[] = [[120, 190, 255], [110, 214, 200], [122, 220, 120], [255, 207, 92], [255, 150, 56], [255, 82, 56], [255, 56, 168]];
const SWEAT: Rgb = [190, 228, 255], STEPS = RAMP.length - 1;
/** How far the drawing reaches above and below the slider, in pixels, as in the styles, and how thick the bar is. */
const ABOVE = 40, MIDDLE = ABOVE + 20, THICK = 12, KNOB = 17, MOST = 110;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ink = (c: Rgb, a = 1) => `rgba(${c.map(Math.round).join()},${a})`;
/** The colour partway along, 0 to 1. */
const ramp = (p: number) => { const s = Math.min(1, Math.max(0, p)) * STEPS, i = Math.min(STEPS - 1, Math.floor(s)); return mix(RAMP[i]!, RAMP[i + 1]!, s - i); };
/** How open the eyes are, `t` seconds in: shut for a moment every few seconds. */
const blink = (t: number) => Math.min(1, Math.abs((t % 3.7) - 3.5) * 9);
export const heatColour = (i: number) => ink(RAMP[i]!);
/** Where the knob shows for a finger at `s` stops along: it hangs on to each stop a little and hurries between them. */
export const sticky = (s: number) => { const n = Math.round(s), d = s - n; return n + Math.sign(d) * 0.5 * (2 * Math.abs(d)) ** 1.7; };

interface Bit { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; colour: Rgb; kind: "spark" | "drop" }

/** Draws the difficulty slider: a bar that heats up as the knob goes along, ripples at the easy end, sweat and embers at the hard one. It runs only while it's on screen. `at` is in stops, `mine` the stop of your rank or -1. */
export function heatBar(at: number, mine: number) {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d")!, calm = matchMedia("(prefers-reduced-motion: reduce)");
  let w = 0, hgt = 0, x = at, v = 0, goal = at, held = false, focus = false, level = at, phase = 0, last = 0, frame = 0, ring = 1, due = 0, clock = 0; let bits: Bit[] = [];
  const px = (s: number) => w / 14 + (s / STEPS) * w * (6 / 7), near = (i: number) => Math.max(0, 1 - Math.abs(x - i));
  const throwBit = (b: Omit<Bit, "age">) => { if (bits.length < MOST) bits.push({ ...b, age: 0 }); };
  const spark = (from: number, up: number, colour: Rgb) => throwBit({ x: from, y: MIDDLE - Math.random() * 5, vx: (Math.random() - 0.5) * 60 * up, vy: -(25 + Math.random() * 55) * up, life: 0.45 + Math.random() * 0.5, size: 1 + Math.random() * 1.6, colour, kind: "spark" });
  const step = (dt: number) => {
    const was = x; clock += dt;
    if (held) x += (goal - x) * (1 - Math.exp(-38 * dt)); else { v += ((goal - x) * 420 - v * 27) * dt; x += v * dt; }
    x = Math.min(STEPS, Math.max(0, x)); if (held) v = (x - was) / Math.max(dt, 1e-3);
    const heat = x / STEPS; phase += (18 + 230 * heat ** 2) * dt; ring = Math.min(1, ring + dt * 2.4);
    if (Math.abs(v) > 1.5 && Math.random() < heat * 0.9) spark(px(x), 1, ramp(heat));
    due += dt * (near(5) * 9 + near(6) * 46);
    for (; due >= 1; due--) {
      if (Math.random() < near(5) + near(6) * 0.2) { const s = Math.random() < 0.5 ? -1 : 1; throwBit({ x: px(x) + s * 13, y: MIDDLE - 11, vx: s * (25 + Math.random() * 45), vy: -(50 + Math.random() * 50), life: 0.75, size: 1.7 + Math.random() * 1.3, colour: SWEAT, kind: "drop" }); }
      else { const p = Math.random() ** 0.6; spark(px(x * p), 0.8, mix(ramp(p), [255, 220, 120], Math.random() * 0.6)); }
    }
    for (const b of bits) { b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.kind === "drop" ? 330 : -14) * dt; } bits = bits.filter((b) => b.age < b.life);
  };
  const draw = () => {
    const still = calm.matches, heat = x / STEPS, r = KNOB + heat * 2 + (held ? 1.5 : 0) + (1 - ring) * 2, top = near(6), here = ramp(heat), shiver = still ? 0 : top * 0.9, kx = px(x) + (Math.random() - 0.5) * 2 * shiver, ky = MIDDLE + (Math.random() - 0.5) * 2 * shiver, a = px(0) - THICK / 2, b = px(STEPS) + THICK / 2, y = MIDDLE - THICK / 2;
    g.clearRect(0, 0, w, hgt);
    g.fillStyle = "#f6eee024"; g.beginPath(); g.roundRect(a, y, b - a, THICK, THICK / 2); g.fill();
    const fill = g.createLinearGradient(a, 0, kx, 0); for (let i = 0; i <= 6; i++) { const p = i / 6, beat = still ? 0 : top * (0.5 + 0.5 * Math.sin(p * 9 - phase / 34)); fill.addColorStop(p, ink(mix(ramp(heat * (0.5 + 0.5 * p)), [150, 70, 255], beat * 0.75))); }
    // the light it gives off, wider the hotter it is
    g.globalCompositeOperation = "lighter";
    for (const [grow, alpha] of [[5, 0.13], [11, 0.07], [18, 0.04]] as const) { const out = THICK / 2 + grow * heat; g.globalAlpha = alpha * heat; g.fillStyle = fill; g.beginPath(); g.roundRect(a - grow * heat, MIDDLE - out, kx - a + 2 * grow * heat, out * 2, out); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    g.save(); g.beginPath(); g.roundRect(a, y, Math.max(THICK, kx - a), THICK, THICK / 2); g.clip(); g.fillStyle = fill; g.fillRect(a, y, kx - a + THICK, THICK);
    if (!still) { g.fillStyle = `rgba(255,255,255,${0.1 + heat * 0.16})`; const gap = 46; for (let s = a - gap + (phase % gap); s < kx + gap; s += gap) { g.beginPath(); g.moveTo(s, y + THICK); g.lineTo(s + 8, y); g.lineTo(s + 22, y); g.lineTo(s + 14, y + THICK); g.fill(); } }
    g.restore();
    for (let i = 0; i <= STEPS; i++) { g.fillStyle = i === mine ? "#ffcf5c" : i < x ? "#17130f66" : "#f6eee066"; if (i === mine && i < x) g.fillStyle = "#17130f"; g.beginPath(); g.arc(px(i), MIDDLE, i === mine ? 3 : 2, 0, 7); g.fill(); }
    // ducks on a pond
    if (!still && near(0) > 0) for (const o of [0, 0.5]) { const t = (phase / 46 + o) % 1; g.strokeStyle = ink(RAMP[0]!, (1 - t) * 0.6 * near(0)); g.lineWidth = 1.5; g.beginPath(); g.ellipse(kx, MIDDLE, 18 + t * 26, 15 + t * 11, 0, 0, 7); g.stroke(); }
    if (ring < 1) { g.strokeStyle = ink(here, (1 - ring) * 0.8); g.lineWidth = 2.5 * (1 - ring); g.beginPath(); g.arc(kx, MIDDLE, KNOB + (1 - (1 - ring) ** 3) * (12 + 14 * heat), 0, 7); g.stroke(); }
    for (const p of bits) {
      const left = 1 - p.age / p.life; g.fillStyle = ink(p.colour, Math.min(1, left * 1.6));
      if (p.kind === "spark") { g.beginPath(); g.arc(p.x, p.y, p.size * (0.4 + 0.6 * left), 0, 7); g.fill(); continue; }
      g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx) - Math.PI / 2); g.beginPath(); g.moveTo(0, -p.size * 2.4); g.quadraticCurveTo(p.size * 1.3, 0, 0, p.size); g.quadraticCurveTo(-p.size * 1.3, 0, 0, -p.size * 2.4); g.fill(); g.restore();
    }
    g.fillStyle = "#0006"; g.beginPath(); g.ellipse(kx, ky + 3, r, r * 0.96, 0, 0, 7); g.fill();
    if (focus) { g.strokeStyle = "#ffcf5c"; g.lineWidth = 2; g.beginPath(); g.arc(kx, MIDDLE, r + 4, 0, 7); g.stroke(); }
    // it leans the way it's going and blinks as one face turns into the next
    drawFace(g, level, { x: kx, y: ky, r, colour: ink(mix(here, [255, 255, 255], 0.08)), lean: Math.max(-0.4, Math.min(0.4, v * 0.035)), squash: Math.min(0.16, Math.abs(v) * 0.012), open: still ? 1 : Math.min(blink(clock), ring * 2.6), horns: near(6) });
  };
  const tick = (now: number) => { if (!w) { frame = 0; return; } const dt = Math.min(0.033, (now - last) / 1000); last = now; if (calm.matches) { x = goal; v = 0; ring = 1; bits = []; draw(); frame = 0; return; } step(dt); draw(); frame = requestAnimationFrame(tick); };
  const wake = () => { if (!frame && w) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  // its size is nothing while it's hidden or gone, so this starts and stops it as well
  new ResizeObserver(() => { w = canvas.clientWidth; hgt = canvas.clientHeight; const d = Math.min(2, devicePixelRatio); canvas.width = Math.round(w * d); canvas.height = Math.round(hgt * d); g.setTransform(d, 0, 0, d, 0, 0); wake(); }).observe(canvas);
  return { canvas, /** Rings the knob while the keyboard is on it. */ focus(on: boolean) { focus = on; wake(); }, /** Takes the knob to `s` stops along, at once while it's `drag`ged and with a bounce otherwise. */ to(s: number, drag: boolean) {
    held = drag; goal = drag ? sticky(s) : s; const now = Math.round(s);
    if (now !== level) { ring = 0; if (now > level) for (let i = 0; i < now * 3; i++) spark(px(x), 1.5, ramp(now / STEPS)); level = now; } wake();
  } };
}
