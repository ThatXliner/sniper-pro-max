import type { Cell } from "../../src/world/maps/blockparty/sheet";

/** The few shapes everything on the `party` sheet is drawn from, as SVG. */
export interface Type { font?: string; weight?: number; fill?: string; turn?: number; anchor?: "start" | "middle" | "end"; more?: string; space?: number; edge?: string; thick?: number }
export const FAT = "Futura", SLAB = "Rockwell", HAND = "Marker Felt", PLAIN = "Helvetica Neue", CHALK = "Chalkduster", LOUD = "Impact", ROUND = "Arial Rounded MT Bold", TYPED = "American Typewriter";
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** Words centred on a spot. */
export const say = (x: number, y: number, size: number, words: string, o: Type = {}) => `<text transform="translate(${x} ${y})${o.turn ? ` rotate(${o.turn})` : ""}" text-anchor="${o.anchor ?? "middle"}" dominant-baseline="central" font-family="${o.font ?? PLAIN}" font-weight="${o.weight ?? 700}" font-size="${size}" fill="${o.fill ?? "#fff"}" ${o.space ? `letter-spacing="${o.space}"` : ""} ${o.edge ? `stroke="${o.edge}" stroke-width="${o.thick ?? 6}" paint-order="stroke" stroke-linejoin="round"` : ""} ${o.more ?? ""}>${esc(words)}</text>`;
export const box = (x: number, y: number, w: number, h: number, fill: string, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
export const disc = (x: number, y: number, r: number, fill: string, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`, oval = (x: number, y: number, rx: number, ry: number, fill: string, more = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
export const path = (d: string, fill: string, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`, line = (d: string, ink: string, w: number, more = "") => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const group = (inside: string, how: string) => `<g ${how}>${inside}</g>`, times = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");
let made = 0;
/** A colour that turns into another going down, or across. */
export const fade = (stops: [number, string, number?][], across = false): [string, string] => { const id = `g${made++}`; return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="${across ? 1 : 0}" y2="${across ? 0 : 1}">${stops.map(([at, c, a]) => `<stop offset="${at}" stop-color="${c}" stop-opacity="${a ?? 1}"/>`).join("")}</linearGradient></defs>`, `url(#${id})`]; };
export const glow = (stops: [number, string, number?][]): [string, string] => { const id = `g${made++}`; return [`<defs><radialGradient id="${id}">${stops.map(([at, c, a]) => `<stop offset="${at}" stop-color="${c}" stop-opacity="${a ?? 1}"/>`).join("")}</radialGradient></defs>`, `url(#${id})`]; };
export const cell = ([x, y, w, h]: Cell, inside: string) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inside}</svg>`;
/** Rays from a point, two colours. */
export const rays = (x: number, y: number, n: number, ink: string, far = 700) => times(n, (i) => { const a = (i / n) * 6.2832, b = a + 3.1416 / n; return path(`M${x} ${y}L${x + Math.cos(a) * far} ${y + Math.sin(a) * far}L${x + Math.cos(b) * far} ${y + Math.sin(b) * far}Z`, ink); });
/** An eye with a lid. */
export const eye = (x: number, y: number, r: number, o: { iris?: string; look?: number; lid?: string; shut?: number } = {}) => disc(x, y, r + 2.5, "#1c1418") + disc(x, y, r, "#fbf6e6") + (o.iris ? disc(x + (o.look ?? 0) * r * 0.35, y + r * 0.08, r * 0.62, o.iris) : "") + disc(x + (o.look ?? 0) * r * 0.42, y + r * 0.1, r * 0.36, "#141016") + disc(x + (o.look ?? 0) * r * 0.42 - r * 0.16, y - r * 0.12, r * 0.13, "#fff") + (o.lid ? path(`M${x - r - 3} ${y}A${r + 3} ${r + 3} 0 0 1 ${x + r + 3} ${y}Q${x} ${y - r * (1 - 2 * (o.shut ?? 0.3))} ${x - r - 3} ${y}Z`, o.lid, 'stroke="#1c1418" stroke-width="2"') : "");
