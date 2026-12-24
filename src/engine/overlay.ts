import type { Rifle } from "../game/config";
import { RETICLE } from "../ui/reticle";
import { FILM } from "./formats";

/** What's drawn over the picture so it makes sense to somebody who wasn't there. Times are on the recording's clock. */
export interface Look {
  /** how open the crosshair is, in pixels at 720p, and how solid */ gap: number; cross: number; dot: boolean;
  /** 0 to 1, how far into the scope, and where its middle is, in screen heights */ scope: number; x: number; y: number; sight: Rifle["scope"]; /** a red dot sight is up */ red: boolean;
  hit: { at: number; head: boolean; kill: boolean } | null; kills: { at: number; who: string; gun: string; whom: string; head: boolean }[];
  caption: { text: string; at: number; /** when it began to fade */ gone?: number } | null;
}
type Ink = OffscreenCanvasRenderingContext2D;
const { width: W, height: H } = FILM, BONE = "#f6eee0", INK = "#17130f", FOE = "#ff3b66", GOLD = "#ffcf5c", TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v)), font = (c: Ink, weight: number, px: number, wide = false) => { c.font = `${weight} ${px}px Archivo, system-ui, sans-serif`; if ("fontStretch" in c) c.fontStretch = wide ? "expanded" : "normal"; };

/** The same lines the HUD draws, read out of its SVG once for each scope. */
const lines = new Map<string, { path?: Path2D; ring?: [number, number, number]; cls: string }[]>();
const reticle = (id: Rifle["scope"]) => { let l = lines.get(id); if (!l) lines.set(id, (l = [...RETICLE[id].matchAll(/<(path|circle)([^>]*)>/g)].map(([, tag, attrs]) => { const at = (k: string) => new RegExp(`\\b${k}="([^"]*)"`).exec(attrs!)?.[1] ?? "", cls = at("class"); return tag === "path" ? { path: new Path2D(at("d")), cls } : { ring: [+at("cx"), +at("cy"), +at("r")], cls }; }))); return l; };

function scope(c: Ink, s: Look, z: number) {
  c.save(); c.globalAlpha = clamp((s.scope - 0.6) / 0.4); c.translate(W / 2 + s.x * H * z, H / 2 - s.y * H * z); const k = (0.86 * H * z) / 200; c.scale(k, k); c.beginPath(); c.arc(0, 0, 99.2, 0, TAU); c.clip(); c.lineJoin = "round";
  for (const { path, ring, cls } of reticle(s.sight)) {
    const red = cls === "hot" || cls === "dot"; c.fillStyle = c.strokeStyle = red ? "#ff3040" : "#0b0a09"; c.lineWidth = cls === "thick" ? 1.5 : cls === "hot" ? 0.8 : 0.36;
    if (ring) { c.beginPath(); c.arc(...ring, 0, TAU); c.fill(); } else if (cls === "post") c.fill(path!); else c.stroke(path!);
  }
  c.restore();
}
function cross(c: Ink, s: Look) {
  c.save(); c.globalAlpha = s.cross; c.translate(W / 2, H / 2); c.fillStyle = "#fff"; c.shadowColor = "#000a"; c.shadowBlur = 3; const g = s.gap;
  c.fillRect(-9 - g, -1, 9, 2); c.fillRect(g, -1, 9, 2); c.fillRect(-1, -9 - g, 2, 9); c.fillRect(-1, g, 2, 9); if (s.dot) { c.beginPath(); c.arc(0, 0, 2, 0, TAU); c.fill(); } c.restore();
}
/** Bigger than the one you play with, because clips get watched on phones. */
function hit(c: Ink, h: NonNullable<Look["hit"]>, now: number) {
  const t = (now - h.at) / (h.kill ? 0.6 : 0.36); if (t < 0 || t >= 1) return; const size = t < 0.16 ? 1.75 - 0.75 * (t / 0.16) : 1;
  c.save(); c.translate(W / 2, H / 2); c.scale(size, size); c.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4; c.fillStyle = h.head ? GOLD : h.kill ? FOE : "#fff"; c.shadowColor = "#000a"; c.shadowBlur = 4;
  for (let i = 0; i < 4; i++) { c.save(); c.rotate(Math.PI / 4 + (i * Math.PI) / 2); c.fillRect(11, -1.6, 16, 3.2); c.restore(); } c.restore();
}
/** Your kills, in the corner where the game puts them. */
function feed(c: Ink, kills: Look["kills"], now: number) {
  let y = 26; for (const k of kills) {
    const age = now - k.at; if (age < 0 || age > 4) continue; c.save(); c.globalAlpha = clamp(age / 0.12) * clamp((4 - age) / 0.4); c.textBaseline = "middle"; const mid = y + 17, size = 19;
    font(c, 800, size); const a = c.measureText(k.who).width, b = c.measureText(k.whom).width; font(c, 500, size); const g = c.measureText(k.gun).width, mark = k.head ? 22 : 0, wide = 12 + a + 11 + g + mark + 11 + b + 12; let x = W - 26 - wide;
    c.fillStyle = BONE; c.beginPath(); c.roundRect(x, y, wide, 34, 4); c.fill(); x += 12; c.fillStyle = INK; font(c, 800, size); c.fillText(k.who, x, mid + 1); x += a + 11; font(c, 500, size); c.fillStyle = "#17130fbf"; c.fillText(k.gun, x, mid + 1); x += g;
    if (k.head) { const m = x + 14; c.strokeStyle = "#17130fbf"; c.lineWidth = 1.7; c.beginPath(); c.arc(m, mid, 4.8, 0, TAU); for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) { c.moveTo(m + i * 3, mid + j * 3); c.lineTo(m + i * 8, mid + j * 8); } c.stroke(); } x += mark + 11;
    c.fillStyle = "#b80032"; font(c, 800, size); c.fillText(k.whom, x, mid + 1); c.restore(); y += 40;
  }
}
function caption(c: Ink, { text, at, gone }: NonNullable<Look["caption"]>, now: number) {
  const t = clamp((now - at) / 0.22), out = 1 - (1 - t) ** 3, left = gone === undefined ? 1 : clamp(1 - (now - gone) / 0.25); if (!left) return; c.save(); c.globalAlpha = out * left; const shade = c.createLinearGradient(0, H - 190, 0, H); shade.addColorStop(0, "#120e0a00"); shade.addColorStop(1, "#120e0ab8"); c.fillStyle = shade; c.fillRect(0, H - 190, W, 190);
  font(c, 800, 52, true); const wide = c.measureText(text).width, k = Math.min(1, (W - 96) / wide) * (1.12 - 0.12 * out); c.translate(48, H - 52); c.scale(k, k); c.fillStyle = BONE; c.shadowColor = "#000b"; c.shadowBlur = 8; c.fillText(text, 0, 0); c.restore();
}

/** One finished frame: the game's picture filling 16:9, with everything above on top. */
export function draw(c: Ink, pic: CanvasImageSource, w: number, h: number, s: Look, now: number) {
  // a window that's nearly 16:9 loses a sliver, and one that's much squarer gets bars, so a scope is never cut off
  const k = Math.min(Math.max(W / w, H / h), (H / h) * 1.12), z = (k * h) / H; if (w * k < W - 1) { c.fillStyle = "#0c0a08"; c.fillRect(0, 0, W, H); }
  c.drawImage(pic, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k);
  if (s.scope > 0.6) scope(c, s, z); if (s.cross > 0) cross(c, s); if (s.red) { c.fillStyle = "#ff2030"; c.beginPath(); c.arc(W / 2, H / 2, 3.4, 0, TAU); c.fill(); }
  if (s.hit) hit(c, s.hit, now); feed(c, s.kills, now); if (s.caption) caption(c, s.caption, now);
}
