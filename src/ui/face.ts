const INK = "#1d120c", WHITE = "#fff8ec", TAU = Math.PI * 2;
type Pen = CanvasRenderingContext2D;
const dot = (g: Pen, x: number, y: number, rx: number, ry = rx) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
const line = (g: Pen, w: number, ...p: number[]) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0]!, p[1]!); if (p.length > 4) g.quadraticCurveTo(p[2]!, p[3]!, p[4]!, p[5]!); else g.lineTo(p[2]!, p[3]!); g.stroke(); };
const shape = (g: Pen, ...p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!); g.closePath(); g.fill(); };
/** Both sides alike: draws it, then its mirror image. */
const both = (g: Pen, f: () => void) => { for (const s of [1, -1]) { g.save(); g.scale(s, 1); f(); g.restore(); } };
/** An eye with its top cut off by a lowered brow, `slant` steep. */
const glare = (g: Pen, slant: number, white: string, pupil: number) => both(g, () => {
  g.save(); g.beginPath(); g.moveTo(0.02, -0.2 + slant * 0.3); g.lineTo(0.8, -0.2 - slant); g.lineTo(0.8, 0.5); g.lineTo(0.02, 0.5); g.clip();
  g.fillStyle = white; dot(g, 0.37, -0.1, 0.25, 0.27); g.fillStyle = INK; if (pupil) dot(g, 0.31, -0.04, pupil); g.restore(); line(g, 0.15, 0.08, -0.17 + slant * 0.25, 0.68, -0.2 - slant * 0.8);
});
const teeth = (g: Pen, top: number, low: number, half: number, lift: number) => {
  g.beginPath(); g.moveTo(-half, top + lift); g.quadraticCurveTo(0, top - lift, half, top + lift); g.lineTo(half * 0.86, low + lift); g.quadraticCurveTo(0, low - lift, -half * 0.86, low + lift); g.closePath();
};
/** What's on each face, mildest first, inside a circle of radius 1. The eyes are apart from the rest so that they can blink. */
const FACES: readonly { eyes(g: Pen): void; mouth(g: Pen): void }[] = [
  { eyes: (g) => both(g, () => line(g, 0.14, 0.2, -0.08, 0.4, -0.4, 0.6, -0.08)), mouth: (g) => { g.beginPath(); g.moveTo(-0.42, 0.2); g.quadraticCurveTo(0, 0.95, 0.42, 0.2); g.closePath(); g.fill(); g.fillStyle = "#ff8f8f"; dot(g, 0, 0.46, 0.17, 0.09); both(g, () => { g.fillStyle = "#ff7d9a90"; dot(g, 0.68, 0.18, 0.15, 0.1); }); } },
  { eyes: (g) => { g.fillStyle = WHITE; dot(g, -0.36, -0.16, 0.31); dot(g, 0.38, -0.12, 0.21); g.fillStyle = INK; dot(g, -0.47, -0.24, 0.12); dot(g, 0.44, -0.05, 0.1); }, mouth: (g) => { line(g, 0.13, -0.32, 0.42, 0, 0.56, 0.34, 0.36); g.fillStyle = "#ff7d8f"; g.beginPath(); g.roundRect(0.04, 0.46, 0.25, 0.32, [0, 0, 0.12, 0.12]); g.fill(); } },
  { eyes: (g) => { both(g, () => { g.beginPath(); g.roundRect(0.05, -0.34, 0.68, 0.4, [0.06, 0.1, 0.22, 0.22]); g.fill(); }); line(g, 0.12, -0.9, -0.29, 0.9, -0.29); g.fillStyle = "#ffffff70"; for (const x of [-0.6, 0.18]) shape(g, x + 0.1, -0.28, x + 0.24, -0.28, x + 0.12, -0.04, x - 0.02, -0.04); }, mouth: (g) => line(g, 0.14, -0.26, 0.42, 0.14, 0.6, 0.42, 0.26) },
  { eyes: (g) => both(g, () => dot(g, 0.34, -0.14, 0.13, 0.19)), mouth: (g) => line(g, 0.14, -0.34, 0.42, 0.34, 0.42) },
  { eyes: (g) => glare(g, 0.2, WHITE, 0.12), mouth: (g) => line(g, 0.14, -0.36, 0.55, 0, 0.3, 0.36, 0.55) },
  { eyes: (g) => glare(g, 0.32, WHITE, 0.09), mouth: (g) => { teeth(g, 0.3, 0.64, 0.5, 0.07); g.fillStyle = WHITE; g.fill(); g.lineWidth = 0.11; g.stroke(); g.lineWidth = 0.07; g.beginPath(); for (const x of [-0.24, 0, 0.24]) { g.moveTo(x, 0.28); g.lineTo(x, 0.62); } g.moveTo(-0.44, 0.49); g.lineTo(0.44, 0.49); g.stroke(); } },
  { eyes: (g) => glare(g, 0.42, "#ffe95c", 0), mouth: (g) => { g.beginPath(); g.moveTo(-0.62, 0.2); g.quadraticCurveTo(0, 0.42, 0.62, 0.2); g.quadraticCurveTo(0.42, 0.86, 0, 0.86); g.quadraticCurveTo(-0.42, 0.86, -0.62, 0.2); g.fill(); g.fillStyle = WHITE; both(g, () => { shape(g, 0.54, 0.24, 0.3, 0.29, 0.38, 0.56); shape(g, 0.26, 0.3, 0.03, 0.31, 0.14, 0.48); shape(g, 0.34, 0.76, 0.1, 0.83, 0.2, 0.6); }); } },
];
/** Draws the face of the `i`th level at `x`, `y`: `r` across from the middle, leaning by `lean`, its eyes `open` from 0 to 1, and its horns out by `horns`, 0 to 1. */
export function drawFace(g: Pen, i: number, o: { x: number; y: number; r: number; colour: string; lean: number; open: number; horns: number; squash: number }) {
  const { eyes, mouth } = FACES[i]!, part = (f: (g: Pen) => void) => { g.save(); g.fillStyle = g.strokeStyle = INK; f(g); g.restore(); };
  g.save(); g.translate(o.x, o.y); g.rotate(o.lean); g.scale(o.r * (1 + o.squash), o.r * (1 - o.squash * 0.6)); g.lineCap = g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 0.15;
  if (o.horns > 0) both(g, () => { g.fillStyle = WHITE; g.beginPath(); g.moveTo(0.3, -0.85); g.quadraticCurveTo(0.66, -0.98, 0.62 + 0.14 * o.horns, -0.8 - 0.72 * o.horns); g.quadraticCurveTo(1.12, -0.95, 0.82, -0.5); g.closePath(); g.fill(); g.stroke(); });
  g.fillStyle = o.colour; g.beginPath(); g.arc(0, 0, 0.95, 0, TAU); g.fill(); g.save(); g.clip(); g.fillStyle = "#ffffff3d"; dot(g, -0.18, -0.62, 0.72, 0.36); g.fillStyle = "#0000001f"; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.arc(-0.08, -0.16, 0.95, 0, TAU, true); g.fill(); g.restore(); g.beginPath(); g.arc(0, 0, 0.95, 0, TAU); g.stroke();
  part(mouth); g.translate(0, -0.1); g.scale(1, Math.max(0.08, o.open)); part(eyes); g.restore();
}
