/** Paints everything that goes wrong with a wall, and everything people do to one: `bun tools/wear.ts` writes the `wear` and `murals` sheets and prints their mean colours for albedo.json. All of it is drawn here, bar the brick, which is the game's own old brick. The words are made up. */
import sharp from "sharp";
import { MARKS, MARK_SHEET as SIZE, MURALS, type MarkId, type MuralId } from "../src/world/marks";
import { hexLinear, SURFACES } from "../src/world/surfaces";

type P2 = [number, number];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hash = (x: number, y: number) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth noise from 0 to 1, a hump to a unit. With `wrap` it comes round again after that many humps along x. */
export const noise = (x: number, y: number, wrap = 0) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), at = (a: number, b: number) => hash(wrap ? ((a % wrap) + wrap) % wrap : a, b); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
export const fbm = (x: number, y: number, n = 4, wrap = 0) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { s += a * noise(x * 2 ** i, y * 2 ** i + i * 17, wrap * 2 ** i); t += a; a /= 2; } return s / t; };
let seed = 5; const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };

// ---------------------------------------------------------------- lettering

/** One stroke of the pen per letter, in a box one by one. */
const GLYPHS: Record<string, string> = {
  B: "M.08 1 L.08 0 C1 -.06 .95 .5 .12 .47 C1.15 .42 1.1 1.06 .08 1", E: "M.95 .04 L.08 .04 L.08 .97 L.98 .97 M.1 .5 L.8 .5", F: "M.98 .04 L.1 .04 L.08 1 M.1 .5 L.78 .5", G: "M.94 .2 C.7 -.12 .04 -.1 .04 .5 C.04 1.12 .96 1.12 .96 .56 L.55 .56",
  I: "M.5 0 L.5 1", K: "M.08 0 L.08 1 M.94 0 L.12 .56 L.98 1", L: "M.1 0 L.08 .97 L.94 .97", M: "M0 1 L.12 0 L.5 .62 L.88 0 L1 1", N: "M.06 1 L.06 0 L.94 1 L.94 0", O: "M.5 0 C-.16 0 -.16 1 .5 1 C1.16 1 1.16 0 .5 0 Z",
  P: "M.08 1 L.08 .02 C1.15 -.1 1.1 .66 .1 .56", R: "M.08 1 L.08 .02 C1.12 -.1 1.08 .6 .12 .54 L.98 1", S: "M.93 .15 C.7 -.1 .04 -.08 .08 .26 C.1 .56 .94 .4 .93 .74 C.92 1.12 .22 1.08 .04 .84", T: "M0 .03 L1 .03 M.5 .03 L.5 1", U: "M.06 0 L.06 .6 C.06 1.14 .94 1.14 .94 .6 L.94 0",
  W: "M0 0 L.24 1 L.5 .34 L.76 1 L1 0", Y: "M0 0 L.5 .52 L1 0 M.5 .52 L.44 1", Z: "M.05 .03 L.95 .03 L.05 .97 L.98 .97",
};
/** A letter with its corners at x,y and w,h across, leaning and turned a little. */
function glyph(ch: string, x: number, y: number, w: number, h: number, lean = 0, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn); let odd = false, px = 0;
  return GLYPHS[ch]!.replace(/-?\d*\.?\d+/g, (n) => { odd = !odd; if (odd) { px = +n; return "\0"; } const a = (px - 0.5) * w + (0.5 - +n) * lean * h, b = (+n - 0.5) * h; return `${(x + w / 2 + a * c - b * s).toFixed(1)} ${(y + h / 2 + a * s + b * c).toFixed(1)}`; }).replace(/\0 /g, "");
}
const stroke = (d: string, hex: string, w: number, more = "") => `<path d="${d}" fill="none" stroke="${hex}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const drip = (x: number, y: number, long: number, w: number, hex: string) => stroke(`M${x} ${y} L${x} ${y + long}`, hex, w) + `<circle cx="${x}" cy="${y + long}" r="${w * 0.75}" fill="${hex}"/>`;

/** Fat letters leaning on each other, outlined twice, with a shine. */
function throwUp(word: string, o: { top: string; low: string; line: string; halo: string; id: string }) {
  const W = 512, size: number[] = [...word].map((c) => (c === "W" || c === "M" ? 1.5 : c === "I" ? 0.6 : 1)), step = (W - 118) / size.reduce((a, b) => a + b), h = 122, fat = Math.min(36, step * 0.5); let x = 58;
  const L = [...word].map((ch, i) => { const w = step * size[i]!, d = glyph(ch, x + step * 0.09, 62 + (i % 2 ? 12 : -4) + rand(-4, 4), w - step * 0.16, h, 0.06, rand(-0.12, 0.12)); x += w; return d; });
  const all = L.join(" "); let out = `<defs><linearGradient id="${o.id}" x1="0" y1="50" x2="0" y2="200" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${o.top}"/><stop offset=".48" stop-color="${o.top}"/><stop offset=".62" stop-color="${o.low}"/><stop offset="1" stop-color="${o.low}"/></linearGradient><filter id="${o.id}f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter></defs>`;
  out += stroke(all, o.halo, fat + 30, `opacity=".35" filter="url(#${o.id}f)"`) + stroke(all, o.halo, fat + 26);
  for (let i = 0; i < 6; i++) out += drip(rand(90, W - 110), 180, rand(22, 46), rand(2.5, 4.5), i % 2 ? o.halo : o.line);
  out += stroke(all, o.line, fat + 15, `transform="translate(5 6)"`);
  for (const d of L) out += stroke(d, o.line, fat + 13) + stroke(d, `url(#${o.id})`, fat);
  for (const d of L) out += stroke(d, "#fff", 4.5, `transform="translate(${-fat * 0.24} ${-fat * 0.27})" stroke-dasharray="26 14 7 400" opacity=".92"`);
  return out + `<g fill="#fff">${Array.from({ length: 5 }, () => { const x = rand(60, W - 60), y = rand(40, 200), r = rand(5, 10); return `<path d="M${x} ${y - r}L${x + r * 0.22} ${y - r * 0.22}L${x + r} ${y}L${x + r * 0.22} ${y + r * 0.22}L${x} ${y + r}L${x - r * 0.22} ${y + r * 0.22}L${x - r} ${y}L${x - r * 0.22} ${y - r * 0.22}Z"/>`; }).join("")}</g>`;
}
/** A line drawn with a flat-ended marker: thick one way, thin the other. */
const nib = (d: string, w = 7) => Array.from({ length: 9 }, (_, i) => { const t = (i / 8 - 0.5) * w; return stroke(d, "#fff", 3.6, `transform="translate(${(t * 0.8).toFixed(2)} ${(-t * 0.6).toFixed(2)})"`); }).join("");
function tag(word: string, under: string) {
  const n = word.length, step = 186 / n; let out = "";
  [...word].forEach((ch, i) => { const big = i === 0 || i === n - 1, h = (big ? 72 : 52) + rand(-5, 5); out += nib(glyph(ch, 32 + i * step, 74 - h * 0.62 - i * 1.6 + rand(-3, 3), step * (big ? 1.12 : 0.98), h, 0.24, rand(-0.1, 0.06))); });
  for (let i = 0; i < 3; i++) out += drip(rand(44, 212), 84 - i * 3, rand(10, 26), 1.8, "#fff"); return out + nib(under, 5);
}
const UNDER = ["M34 108 C90 92 160 96 226 86 L196 104", "M30 104 C80 116 150 92 222 98 C236 100 230 110 214 108", "M40 106 L214 92 M60 114 L196 103", "M28 98 C60 118 200 110 228 84"];

// ---------------------------------------------------------------- murals

/** A limb that starts thick and ends thin, along a curve. Gives back its outline, and where things sit along it. */
function limb(p: [P2, P2, P2, P2], w0: number, w1: number) {
  const at = (t: number): P2 => { const u = 1 - t; return [0, 1].map((k) => u ** 3 * p[0][k]! + 3 * u * u * t * p[1][k]! + 3 * u * t * t * p[2][k]! + t ** 3 * p[3][k]!) as P2; }, side = (t: number, s: number): P2 => { const a = at(Math.max(0, t - 0.01)), b = at(Math.min(1, t + 0.01)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), c = at(t), w = (w0 + (w1 - w0) * t ** 0.8) / 2; return [c[0] - ((b[1] - a[1]) / L) * w * s, c[1] + ((b[0] - a[0]) / L) * w * s]; };
  const N = 28, ring = [...Array.from({ length: N + 1 }, (_, i) => side(i / N, 1)), ...Array.from({ length: N + 1 }, (_, i) => side(1 - i / N, -1))];
  return { d: `M${ring.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join("L")}Z`, at, side, tip: `<circle cx="${p[3][0]}" cy="${p[3][1]}" r="${w1 / 2}"/>` };
}
const cat = (w: number, h: number) => {
  const NIGHT = "#1f3354", DARK = "#16243d", STRIPE = "#36557d", CREAM = "#f6e7c8", CORAL = "#ec6a4c", GOLD = "#f4b942", back = (x: number) => 232 + ((x - 1080) / 760) ** 2 * 260;
  const home = (x: number, wide: number, high: number, wall: string, roof: string) => { const y = back(x) + 26, t = y - high; return `<g transform="rotate(${((x - 1080) / 760) * 20} ${x} ${y})"><rect x="${x - wide / 2}" y="${t}" width="${wide}" height="${high + 14}" fill="${wall}"/><path d="M${x - wide / 2 - 9} ${t + 2}L${x} ${t - wide * 0.52}L${x + wide / 2 + 9} ${t + 2}Z" fill="${roof}"/><rect x="${x - wide * 0.28}" y="${t + 14}" width="${wide * 0.2}" height="${wide * 0.24}" fill="${GOLD}"/><rect x="${x + wide * 0.08}" y="${t + 14}" width="${wide * 0.2}" height="${wide * 0.24}" fill="${DARK}"/><rect x="${x - wide * 0.1}" y="${y - 30}" width="${wide * 0.22}" height="42" fill="${DARK}"/></g>`; };
  return `<rect width="${w}" height="${h}" fill="${GOLD}"/><circle cx="1500" cy="330" r="330" fill="${CORAL}"/><circle cx="1500" cy="330" r="258" fill="#f28a5a"/><circle cx="1500" cy="330" r="186" fill="#f7a869"/>
    ${[[120, 120, 190], [560, 74, 150], [1870, 150, 170]].map(([x, y, s]) => `<path d="M${x} ${y}h${s}a26 26 0 0 0 -30 -34a44 44 0 0 0 -82 -14a34 34 0 0 0 -58 20a24 24 0 0 0 -30 28Z" fill="${CREAM}"/>`).join("")}
    <rect y="622" width="${w}" height="98" fill="#2f8f83"/>${Array.from({ length: 26 }, (_, i) => `<path d="M${i * 82 - 10} 624q41 -36 82 0Z" fill="${i % 2 ? "#2f8f83" : "#43a896"}"/>`).join("")}
    ${home(760, 74, 74, CREAM, CORAL)}${home(852, 60, 112, "#7cc4bd", "#c8472f")}${home(948, 92, 78, "#f28a5a", DARK)}${home(1052, 66, 128, CREAM, "#2f8f83")}${home(1146, 88, 84, "#f6d27c", CORAL)}${home(1246, 64, 116, "#7cc4bd", DARK)}${home(1346, 86, 74, CREAM, "#c8472f")}${home(1442, 58, 92, "#f28a5a", "#2f8f83")}
    <path d="M890 150Q1000 190 1052 120M1146 130Q1200 160 1246 112" stroke="${DARK}" stroke-width="4" fill="none"/>${[930, 962, 996].map((x, i) => `<rect x="${x}" y="${166 + i * 1.5}" width="20" height="26" fill="${[CORAL, CREAM, "#2f8f83"][i]}"/>`).join("")}
    <path d="M300 660C250 420 560 262 900 238C1300 206 1800 300 1838 660Z" fill="${NIGHT}"/>
    ${[820, 960, 1100, 1240, 1380, 1520, 1650].map((x, i) => `<path d="M${x} ${back(x) + 12}q${i % 2 ? 34 : 18} ${90 + (i % 3) * 26} ${-10 + i * 6} ${170 + (i % 2) * 50}q-6 -90 -44 ${-158 - (i % 2) * 40}Z" fill="${STRIPE}"/>`).join("")}
    ${stroke("M1770 600C1960 640 1990 420 1890 372", NIGHT, 84)}${stroke("M1905 385C1900 376 1896 374 1890 372", CREAM, 84)}
    <ellipse cx="770" cy="640" rx="132" ry="46" fill="${NIGHT}"/><ellipse cx="770" cy="640" rx="132" ry="46" fill="none" stroke="${STRIPE}" stroke-width="7"/><path d="M700 622v36M742 616v44" stroke="${STRIPE}" stroke-width="7" stroke-linecap="round"/>
    <path d="M250 380L262 168L420 268Z" fill="${NIGHT}"/><path d="M690 372L664 160L520 262Z" fill="${NIGHT}"/><path d="M286 330L290 224L372 274Z" fill="${CORAL}"/><path d="M652 326L640 218L566 270Z" fill="${CORAL}"/>
    <ellipse cx="470" cy="452" rx="256" ry="206" fill="${NIGHT}"/><path d="M470 250v96M420 256l12 74M520 256l-12 74" stroke="${STRIPE}" stroke-width="20" stroke-linecap="round"/>
    <ellipse cx="470" cy="548" rx="128" ry="88" fill="${CREAM}"/><path d="M432 500h76l-38 40Z" fill="${CORAL}"/>${stroke("M470 540v22M470 562c-16 30 -58 28 -66 2M470 562c16 30 58 28 66 2", DARK, 9)}
    ${stroke("M306 440c26 40 84 40 108 2M528 442c26 40 84 38 108 -2", CREAM, 14)}${stroke("M330 540L180 510M330 566L172 580M612 540L758 508M612 566L768 578", CREAM, 6)}<circle cx="318" cy="506" r="28" fill="${CORAL}" opacity=".75"/><circle cx="624" cy="506" r="28" fill="${CORAL}" opacity=".75"/>
    ${[[178, 300, 52], [120, 214, 72], [196, 150, 40]].map(([x, y, s]) => stroke(glyph("Z", x!, y!, s!, s!, 0.1, -0.15), DARK, s! * 0.2)).join("")}`;
};
const octopus = (w: number, h: number) => {
  const INK = "#2a2350", SKIN = "#ee5d6c", LIGHT = "#f9a08d", CREAM = "#fbeed3", SEA = "#8fd6c8", DEEP = "#4fb3b0", GOLD = "#f7c548";
  const arms: [P2, P2, P2, P2][] = [[[330, 640], [60, 700], [30, 420], [190, 330]], [[380, 690], [90, 860], [60, 1010], [230, 1010]], [[430, 720], [270, 940], [90, 1100], [290, 1170]], [[490, 740], [430, 940], [560, 1040], [470, 1220]], [[560, 740], [620, 930], [540, 1130], [720, 1220]], [[610, 710], [760, 900], [930, 930], [860, 1090]], [[640, 700], [800, 790], [930, 740], [968, 850]], [[690, 630], [980, 660], [1000, 420], [840, 320]]];
  const limbs = arms.map((a) => limb(a, 104, 34)), suck = limbs.map((l) => Array.from({ length: 9 }, (_, i) => { const t = 0.2 + i * 0.085, q = l.side(t, 0.55); return `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(13 - i * 0.95).toFixed(1)}" fill="${LIGHT}"/>`; }).join(""));
  return `<rect width="${w}" height="${h}" fill="${SEA}"/>${Array.from({ length: 11 }, (_, i) => `<path d="M0 ${i * 128 + 40}${"q32 -40 64 0t64 0".repeat(8)}" stroke="${DEEP}" stroke-width="16" fill="none" opacity=".55"/>`).join("")}<circle cx="512" cy="400" r="392" fill="${GOLD}"/><circle cx="512" cy="400" r="350" fill="#fadb7e"/>
    <g transform="translate(190 300) rotate(-14)"><path d="M-150 -40A150 150 0 0 1 150 -40Z" fill="${INK}"/><path d="M-90 -40A90 150 0 0 1 90 -40Z" fill="#7a5ab8"/><path d="M-30 -40A30 150 0 0 1 30 -40Z" fill="${INK}"/><path d="M0 -190V70" stroke="${CREAM}" stroke-width="12"/></g>
    <g transform="translate(846 318)"><path d="M-46 0L0 128L46 0Z" fill="#d89a4e"/><path d="M-30 12L22 66M30 12L-22 66" stroke="#a86a30" stroke-width="7"/><circle cy="-32" r="58" fill="${CREAM}"/><circle cy="-108" r="46" fill="#f59ab0"/><circle cx="8" cy="-160" r="15" fill="#c8303c"/></g>
    <g fill="${SKIN}" stroke="${INK}" stroke-width="13" stroke-linejoin="round">${limbs.map((l) => `<path d="${l.d}"/>`).join("")}</g><g fill="${SKIN}">${limbs.map((l) => `<path d="${l.d}"/>${l.tip}`).join("")}</g>${suck.join("")}
    <path d="M512 92C250 92 210 320 262 470C286 540 300 600 318 700C420 780 610 780 706 700C724 600 738 540 762 470C814 320 774 92 512 92Z" fill="${SKIN}" stroke="${INK}" stroke-width="15"/><path d="M330 236C356 164 420 132 476 130" stroke="${LIGHT}" stroke-width="28" stroke-linecap="round" fill="none"/>${[[640, 190, 24], [690, 250, 16], [610, 250, 12], [350, 330, 13]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d43f58"/>`).join("")}
    <g stroke="${INK}" stroke-width="12"><circle cx="410" cy="470" r="78" fill="${CREAM}"/><circle cx="614" cy="470" r="78" fill="${CREAM}"/></g><rect x="372" y="462" width="80" height="30" rx="15" fill="${INK}"/><rect x="576" y="462" width="80" height="30" rx="15" fill="${INK}"/><path d="M332 458A78 78 0 0 1 488 458ZM536 458A78 78 0 0 1 692 458Z" fill="#d43f58" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>${stroke("M452 618C480 592 550 592 580 622", INK, 14)}
    <g transform="translate(236 1010)"><path d="M-64 -60H64C64 20 40 44 0 44S-64 20 -64 -60Z" fill="${CREAM}" stroke="${INK}" stroke-width="10"/><path d="M62 -40c46 -6 44 50 -10 48" fill="none" stroke="${INK}" stroke-width="12"/><path d="M-56 -30H56" stroke="${DEEP}" stroke-width="12"/>${stroke("M-24 -84c-18 -26 18 -34 0 -62M20 -84c-18 -26 18 -34 0 -62", CREAM, 9)}</g>
    <g transform="translate(286 1186) rotate(14)"><path d="M-34 -60H34V24C34 48 90 44 92 78C94 100 60 104 20 100C-30 96 -34 70 -34 40Z" fill="${GOLD}" stroke="${INK}" stroke-width="10"/><path d="M-34 -30H34M-34 0H34" stroke="#c8303c" stroke-width="13"/></g>
    <g transform="translate(476 1216)"><circle r="62" fill="${CREAM}" stroke="${INK}" stroke-width="11"/>${stroke("M0 0V-38M0 0L26 14", INK, 10)}<circle cx="-40" cy="-60" r="20" fill="${GOLD}" stroke="${INK}" stroke-width="9"/><circle cx="40" cy="-60" r="20" fill="${GOLD}" stroke="${INK}" stroke-width="9"/></g>
    <g transform="translate(742 1210) rotate(-18)"><path d="M-104 0C-50 -56 44 -52 82 0L128 -36V36L82 0C44 52 -50 56 -104 0Z" fill="#3a7fc0" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/><circle cx="-62" cy="-8" r="9" fill="${INK}"/>${stroke("M-26 -30Q-8 0 -26 30M10 -30Q28 0 10 30", CREAM, 8)}</g>
    <g transform="translate(868 1070) rotate(10)"><path d="M0 -120V60" stroke="${INK}" stroke-width="14"/><path d="M0 -126C-86 -130 -86 -20 0 -34C86 -20 86 -130 0 -126Z" fill="${CREAM}" stroke="${INK}" stroke-width="10"/><path d="M-40 -110L-30 -40M0 -122V-36M40 -110L30 -40M-60 -80H60" stroke="${INK}" stroke-width="5"/></g>`;
};
const soup = (w: number, h: number) => {
  const INK = "#27203f", rows: [string, number, number, number, number, string[]][] = [["SOUP", 56, 70, 136, 210, ["#ff6f4e", "#ffc23f", "#3fb8a8", "#ff8fb0"]], ["TOMORROW", 58, 420, 90, 150, ["#fff2d4", "#ffc23f", "#ff6f4e", "#3fb8a8"]]]; let out = `<rect width="${w}" height="${h}" fill="#5a49a8"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${i * 150 - 700} ${h}L${i * 150 - 40} 0h75L${i * 150 - 625} ${h}Z" fill="#6757ba"/>`).join("")}`;
  for (const [word, x0, y, gw, gh, paint] of rows) { const fat = gw * 0.42, step = gw * 1.29, L = [...word].map((ch, i) => glyph(ch, x0 + i * step, y + Math.sin(i * 1.1) * 9, gw * 0.86, gh * 0.86, 0, (i % 2 ? 1 : -1) * 0.035)); for (let q = 16; q > 0; q -= 2) out += stroke(L.join(" "), INK, fat + 15, `transform="translate(${q} ${q})"`); L.forEach((d, i) => { out += stroke(d, INK, fat + 15) + stroke(d, paint[i % paint.length]!, fat) + stroke(d, "#fff", fat * 0.13, `transform="translate(${-fat * 0.23} ${-fat * 0.25})" stroke-dasharray="${gh * 0.3} 1000" opacity=".9"`); }); }
  return out + `<g transform="translate(866 236)">${stroke("M-60 -76c-30 -36 28 -52 0 -96M0 -82c-30 -36 28 -52 0 -96M60 -76c-30 -36 28 -52 0 -96", "#fff2d4", 13)}<ellipse cy="-20" rx="134" ry="38" fill="#fff2d4" stroke="${INK}" stroke-width="12"/><ellipse cy="-18" rx="104" ry="24" fill="#ff8a3c"/><circle cx="-34" cy="-22" r="11" fill="#fff2d4"/><circle cx="26" cy="-14" r="13" fill="#7cc46a"/><circle cx="60" cy="-24" r="8" fill="#fff2d4"/><path d="M-134 -16C-124 96 -70 120 0 120S124 96 134 -16C100 28 -100 28 -134 -16Z" fill="#ff6f4e" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>${stroke("M-88 48q22 26 44 0t44 0t44 0t44 0", "#fff2d4", 11)}</g>`;
};
const chicken = (w: number, h: number) => {
  const INK = "#1d2740", CREAM = "#fdf3dc", RED = "#e0383c", GOLD = "#ffb62e", shoe = (x: number, y: number, turn: number) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M-44 -34H8C16 -10 60 -6 84 8C96 16 94 34 84 34H-44Z" fill="${RED}" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/><path d="M-48 34H88V50H-48Z" fill="${CREAM}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>${stroke("M2 -18L20 -28M20 -8L38 -20", CREAM, 7)}<circle cx="-16" cy="4" r="13" fill="${GOLD}"/></g>`;
  return `<rect width="${w}" height="${h}" fill="#2f7fd0"/>${Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, b = a + Math.PI / 22; return `<path d="M640 300L${640 + Math.cos(a) * 1300} ${300 + Math.sin(a) * 1300}L${640 + Math.cos(b) * 1300} ${300 + Math.sin(b) * 1300}Z" fill="#4a97e2"/>`; }).join("")}<rect y="570" width="${w}" height="94" fill="${GOLD}"/><rect y="570" width="${w}" height="14" fill="${INK}"/>
    ${[[30, 180, 230], [70, 260, 170], [16, 340, 250], [90, 420, 150]].map(([x, y, l]) => stroke(`M${x} ${y}h${l}`, CREAM, 15)).join("")}${[[110, 560, 46], [170, 540, 58], [240, 562, 40], [60, 574, 32]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${CREAM}"/>`).join("")}
    ${stroke("M500 430L390 470L330 540", INK, 32)}${stroke("M500 430L390 470L330 540", GOLD, 16)}${stroke("M590 440L700 480L780 470", INK, 32)}${stroke("M590 440L700 480L780 470", GOLD, 16)}${shoe(322, 556, 42)}${shoe(806, 494, -24)}
    <g stroke="${INK}" stroke-width="13" stroke-linejoin="round"><path d="M390 300C300 300 250 220 268 130C312 160 330 172 344 178C330 140 338 104 356 76C390 120 410 160 440 210Z" fill="${RED}"/><path d="M372 300C372 200 480 190 560 210C620 224 640 180 650 130C664 66 770 60 786 140C800 210 770 330 710 400C650 470 520 480 450 440C396 410 372 360 372 300Z" fill="${CREAM}"/><path d="M660 92C640 50 668 30 690 54C696 14 734 14 736 50C764 30 790 56 768 92C740 70 690 70 660 92Z" fill="${RED}"/><path d="M786 132L866 158L784 186Z" fill="${GOLD}"/><path d="M770 192C800 204 796 256 770 252C748 248 746 206 770 192Z" fill="${RED}"/></g>
    <circle cx="728" cy="136" r="25" fill="#fff" stroke="${INK}" stroke-width="8"/><circle cx="737" cy="138" r="11" fill="${INK}"/>${stroke("M694 98L744 104", INK, 11)}<path d="M430 300C470 262 580 270 612 316C590 372 500 396 446 366C468 352 470 346 474 340C446 338 432 322 430 300Z" fill="#f2d9a8" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/>${stroke("M500 312C530 306 556 312 574 324", INK, 8)}<path d="M640 236C690 262 740 262 784 236L782 270C740 292 684 290 634 266Z" fill="${RED}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><path d="M640 246C580 220 560 262 508 238C540 270 560 292 636 268Z" fill="${RED}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>`;
};
const PICTURES: Record<MuralId, (w: number, h: number) => string> = { cat, octopus, soup, chicken };

// ---------------------------------------------------------------- the sheets

/** A sheet as it's being made. `up` is how far a point stands out, in pixels, and turns into the relief. */
class Sheet {
  colour = Buffer.alloc(SIZE * SIZE * 3, 128); mask = new Float32Array(SIZE * SIZE); up = new Float32Array(SIZE * SIZE); bent = new Map<number, P2>();
  put(i: number, c: readonly number[], a: number) { this.mask[i] = a; for (let k = 0; k < 3; k++) this.colour[i * 3 + k] = clamp(c[k]!, 0, 255); }
  /** Goes over a cell point by point. `x` and `y` are pixels from its own corner. */
  each([x0, y0, w, h]: readonly number[], f: (x: number, y: number, i: number) => void) { for (let y = 0; y < h!; y++) for (let x = 0; x < w!; x++) f(x, y, (y0! + y) * SIZE + x0! + x); }
  async write(name: string, relief: boolean) {
    const mask = Buffer.alloc(SIZE * SIZE * 3); this.mask.forEach((a, i) => mask.fill(Math.round(clamp(a) * 255), i * 3, i * 3 + 3)); const raw = { raw: { width: SIZE, height: SIZE, channels: 3 as const } };
    await sharp(this.colour, raw).webp({ quality: 84 }).toFile(`public/tex/${name}_diff.webp`); await sharp(mask, raw).webp({ quality: 55 }).toFile(`public/tex/${name}_arm.webp`);
    if (relief) { const n = Buffer.alloc(SIZE * SIZE * 3), at = (x: number, y: number) => this.up[clamp(y, 0, SIZE - 1) * SIZE + clamp(x, 0, SIZE - 1)]!; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const i = y * SIZE + x, b = this.bent.get(i), dx = (at(x - 1, y) - at(x + 1, y)) / 2 + (b?.[0] ?? 0), dy = (at(x, y + 1) - at(x, y - 1)) / 2 + (b?.[1] ?? 0), L = Math.hypot(dx, dy, 1); n[i * 3] = 128 + (dx / L) * 127; n[i * 3 + 1] = 128 + (dy / L) * 127; n[i * 3 + 2] = 128 + 127 / L; } await sharp(n, raw).webp({ quality: 82 }).toFile(`public/tex/${name}_nor.webp`); }
    const { channels } = await sharp(this.colour, raw).stats(); return channels.map((c) => +((c.mean / 255) ** 2.2).toFixed(4));
  }
}
const draw = (body: string, w: number, h: number) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`)).ensureAlpha().raw().toBuffer();
/** The colours of a drawing carried on past its edges, so the edge is still the right colour when it's three pixels wide. */
async function spread(art: Uint8Array, w: number, h: number) { const flat = Buffer.alloc(w * h * 4); for (let i = 0; i < w * h; i++) { const a = art[i * 4 + 3]! / 255; for (let k = 0; k < 3; k++) flat[i * 4 + k] = art[i * 4 + k]! * a; flat[i * 4 + 3] = art[i * 4 + 3]!; } const soft = await sharp(flat, { raw: { width: w, height: h, channels: 4 }, }).blur(7).raw().toBuffer(), out = Uint8Array.from(art); for (let i = 0; i < w * h; i++) if (art[i * 4 + 3]! < 200 && soft[i * 4 + 3]! > 3) { const a = art[i * 4 + 3]! / 200; for (let k = 0; k < 3; k++) out[i * 4 + k] = clamp(art[i * 4 + k]! * a + ((soft[i * 4 + k]! * 255) / soft[i * 4 + 3]!) * (1 - a), 0, 255); } return out; }
/** How much paint is left on a wall that's been out in the weather: thin all over, grains of it gone, and a few chips off to the plaster. */
const worn = (x: number, y: number, much = 1) => { const patch = fbm(x / 150, y / 150, 3), grain = noise(x / 2.3, y / 2.3) * 0.6 + noise(x / 5, y / 5) * 0.4, chip = fbm(x / 26 + 40, y / 26, 4); return clamp(0.96 - much * (0.3 * smooth(0.42, 0.75, patch) * grain + 0.1 * grain)) * (1 - 0.92 * smooth(0.735 - 0.09 * smooth(0.45, 0.7, patch) * much, 0.75, chip)); };

async function painted(s: Sheet, cell: readonly number[], body: string, o: { much?: number; ragged?: boolean; plain?: boolean } = {}) {
  const [, , w, h] = cell as number[], art = await spread(await draw(body, w!, h!), w!, h!);
  s.each(cell, (x, y, i) => {
    const q = (y * w! + x) * 4, tone = o.plain ? 1 : 0.9 + 0.13 * fbm(x / 60 + 7, y / 210, 3) + 0.04 * noise(x / 3, y / 40); let a = art[q + 3]! / 255 * worn(x + cell[0]!, y + cell[1]!, o.much ?? 1);
    if (o.ragged) { const edge = Math.min(x, y, w! - 1 - x, h! - 1 - y) - 9; a *= smooth(0, 2.5, edge - 13 * fbm(x / 34, y / 34, 3) + 1.5); }
    s.put(i, o.plain ? [255, 255, 255] : [art[q]! * tone, art[q + 1]! * tone, art[q + 2]! * tone], a);
  });
}
const px = async (file: string, wide: number) => sharp(file).resize(wide, wide).removeAlpha().raw().toBuffer();
const srgb = (v: number) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * clamp(v) ** (1 / 2.4) - 0.055);

/** Paint, then grey render, then brick, each stepping back from the last. */
async function flakes(s: Sheet) {
  const B = SURFACES.oldBrick, T = Math.round(B.tile * 256), diff = await px("public/tex/oldBrick_diff.webp", T), nor = await px("public/tex/oldBrick_nor.webp", T), tint = hexLinear(B.tint);
  for (const [n, id] of (["flakeA", "flakeB", "flakeC", "flakeLow"] as const).entries()) {
    const cell = MARKS[id], [x0, y0, w, h] = cell, low = id === "flakeLow", deep = new Float32Array(w * h), gone = new Float32Array(w * h);
    // two or three holes that ran into each other
    const holes = id === "flakeB" ? [[0.3, 0.52, 0.27, 0.36], [0.63, 0.42, 0.28, 0.3], [0.84, 0.7, 0.12, 0.18]] : id === "flakeC" ? [[0.5, 0.36, 0.34, 0.27], [0.44, 0.7, 0.28, 0.2]] : low ? [[0.3, 1, 0.26, 0.66], [0.68, 1.05, 0.28, 0.84]] : [[0.42, 0.56, 0.32, 0.3], [0.66, 0.38, 0.24, 0.24]];
    s.each(cell, (x, y, i) => {
      const u = x / w, v = y / h, rag = (fbm(x / 78 + n * 31 + 13, y / 78 + 6, 5) - 0.5) * 1.5 + (noise(x / 9, y / 9 + n * 9) - 0.5) * 0.12, f = Math.max(...holes.map(([a, b, p, q]) => 1 - Math.hypot((u - a!) / p!, (v - b!) / q!))) + rag * 0.62, rim = Math.min(x, w - 1 - x, y, low ? 999 : h - 1 - y), g = f - 1.3 * smooth(70, 8, rim), j = y * w + x;
      gone[j] = smooth(0, 0.018, g); deep[j] = 2.6 * smooth(0, 0.03, g) + 3 * smooth(0.13 + 0.12 * noise(x / 40, y / 40 + 5), 0.17 + 0.12 * noise(x / 40, y / 40 + 5), g); s.up[i] = -deep[j]!;
    });
    s.each(cell, (x, y, i) => {
      const j = y * w + x, d = deep[j]!, brick = smooth(3.2, 5, d), q = (((y0 + y) % T) * T + ((x0 + x) % T)) * 3, lip = clamp((d - (deep[Math.max(0, y - 7) * w + Math.max(0, x - 3)] ?? 0)) / 3), grit = 0.8 + 0.4 * fbm(x / 5, y / 5, 3), dust = 0.86 + 0.24 * fbm(x / 70, y / 70 + 9, 3);
      const cement = [150 * grit * dust, 138 * grit * dust, 122 * grit * dust], c = [0, 1, 2].map((k) => { const l = hexLinear(diff[q + k]! << 16)[0] * B.gain * tint[k]!; return (cement[k]! * (1 - brick) + srgb(l * 0.92) * dust * brick) * (1 - 0.5 * lip); });
      if (brick > 0.02) s.bent.set(i, [((nor[q]! - 128) / 127) * brick * 1.1, ((nor[q + 1]! - 128) / 127) * brick * 1.1]); s.put(i, c, gone[j]!);
    });
  }
}
/** A crack finds its way in short straight runs and throws off thinner ones. */
function crack(from: P2, aim: number, long: number, wide: number, out: { d: string; w: number }[], w: number, h: number, depth = 0) {
  let [x, y] = from, a = aim; const n = Math.round(long / 7);
  for (let i = 0; i < n; i++) { a += rand(-0.55, 0.55) + (aim - a) * 0.22; const L = rand(4, 10), p = x, q = y; x += Math.cos(a) * L; y += Math.sin(a) * L; if (x < 14 || y < 14 || x > w - 14 || y > h - 14) return; out.push({ d: `M${p.toFixed(1)} ${q.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`, w: wide * (1 - (i / n) * 0.85) * rand(0.75, 1.25) }); if (depth < 3 && rand() < 0.085) crack([x, y], a + (rand() < 0.5 ? 1 : -1) * rand(0.5, 1.2), long * rand(0.25, 0.5) * (1 - i / n + 0.3), wide * 0.6, out, w, h, depth + 1); }
}
async function cracks(s: Sheet) {
  const starts: [MarkId, P2, number, number][] = [["crackA", [30, 40], 0.85, 640], ["crackB", [120, 24], 1.62, 480], ["crackC", [24, 60], 0.3, 480], ["crackD", [490, 40], 2.72, 520]];
  for (const [id, from, aim, long] of starts) {
    const cell = MARKS[id], [, , w, h] = cell, runs: { d: string; w: number }[] = []; crack(from, aim, long, 5.2, runs, w, h); const line = runs.map((r) => stroke(r.d, "#fff", Math.max(1.3, r.w))).join("");
    const cut = await draw(line, w, h), soft = await sharp(cut, { raw: { width: w, height: h, channels: 4 } }).blur(8).raw().toBuffer();
    s.each(cell, (x, y, i) => { const q = (y * w + x) * 4 + 3, c = cut[q]! / 255; s.put(i, [255, 255, 255], Math.max(c * 0.9, (soft[q]! / 255) * 0.42 * fbm(x / 30, y / 30, 3))); s.up[i] = -c * 2.2; });
  }
}
/** Water carries dirt down in threads of different lengths, most of it from where the ledge above lets go. */
function runs(s: Sheet) {
  for (const [n, id] of (["streakA", "streakB", "streakC"] as const).entries()) { const cell = MARKS[id], [, , w, h] = cell; s.each(cell, (x, y, i) => { const u = x / w, warp = x + (noise(y / 60, n * 7) - 0.5) * 5, thread = 0.55 * noise(warp / 16 + n * 50, 3) + 0.45 * noise(warp / 5 + n * 90, 8), long = 0.3 + 0.7 * noise(warp / 13 + n * 20, 21), v = y / h, a = smooth(0.32, 0.8, thread) * (1 - smooth(long * 0.35, long, v)) * smooth(0, 0.14, u) * smooth(1, 0.86, u); s.put(i, [255, 255, 255], a * (0.72 + 0.28 * noise(x / 3, y / 24)) * 0.85); }); }
  s.each(MARKS.runoff, (x, y, i) => { const v = y / 192, thread = 0.5 * noise(x / 32, 3, 64) + 0.5 * noise(x / 8, 8, 256), long = 0.16 + 0.84 * noise(x / 16, 21, 128) * (0.4 + 0.6 * noise(x / 128, 5, 16)); s.put(i, [255, 255, 255], (0.25 + 0.75 * smooth(0.3, 0.75, thread)) * (1 - smooth(long * 0.25, long, v)) * 0.8); });
  s.each(MARKS.grime, (x, y, i) => { const v = y / 192, rise = fbm(x / 128, 4, 4, 16) * 0.85 + noise(x / 8, y / 18, 256) * 0.16, dirt = smooth(1.02 - rise, 1.45 - rise * 0.6, v + 0.12), spot = smooth(0.8, 0.86, noise(x / 4, y / 4, 512)) * smooth(0.3, 0.95, v) * 0.5; s.put(i, [255, 255, 255], Math.max(dirt * (0.7 + 0.3 * noise(x / 4, y / 4, 512)), spot) * 0.85); });
  // rolled on as high as an arm would go, a roller's width at a time
  s.each(MARKS.coat, (x, y, i) => { const lane = Math.floor((x + 6 * noise(x / 64, y / 30, 32)) / 64) % 32, top = 14 + 52 * hash(lane, 77) + 8 * noise(x / 8, 2, 256), a = smooth(top - 3, top + 5, y) * (0.86 + 0.14 * noise(x / 4, y / 32, 512)) * (y > 100 ? 1 : 0.9 + 0.1 * noise(x / 2, y / 2, 1024)); s.put(i, [255, 255, 255], a * 0.96); });
  s.each(MARKS.blotch, (x, y, i) => { const [, , w, h] = MARKS.blotch, r = 1 - Math.hypot((x / w - 0.5) * 2, (y / h - 0.5) * 2); s.put(i, [255, 255, 255], smooth(0, 0.75, r + (fbm(x / 80, y / 80, 4) - 0.5) * 0.9) * smooth(0, 24, Math.min(x, y, w - x, h - y))); });
}

export async function wear() {
  seed = 5; const s = new Sheet(); await flakes(s); await cracks(s); runs(s);
  const fat = { snorp: { top: "#ffd84a", low: "#ff8a3a", line: "#2b1b4a", halo: "#f4f0e6", id: "a" }, bloof: { top: "#7ff0d8", low: "#2aa4d8", line: "#14264a", halo: "#ff7aa8", id: "b" }, gumbo: { top: "#ffb0d0", low: "#e8488a", line: "#2a1030", halo: "#c8f070", id: "c" }, wobble: { top: "#f2f4f6", low: "#a8b4c4", line: "#1c2028", halo: "#e8503c", id: "d" } } as const;
  for (const [id, o] of Object.entries(fat) as [keyof typeof fat, (typeof fat)["snorp"]][]) await painted(s, MARKS[id], throwUp(id.toUpperCase(), o), { much: 0.7 });
  for (const [i, id] of (["skronk", "mubble", "ziplo", "toof", "glorp", "bopsy", "plumo", "kwib", "yolpo", "frint"] as const).entries()) await painted(s, MARKS[id], tag(id.toUpperCase(), UNDER[i % 4]!), { much: 0.6, plain: true });
  const doodles: [MarkId, string][] = [["face", "M128 16C54 16 52 108 128 110C204 108 202 16 128 16Z M100 46L112 58M112 46L100 58 M146 46L158 58M158 46L146 58 M92 76C110 94 146 94 164 74 M134 88L134 104C146 108 154 100 152 84"], ["arrow", "M26 92C60 30 104 30 98 66C94 90 66 84 78 60C96 26 160 34 220 40 M190 18L224 40L194 66"], ["crown", "M62 100L48 32L92 64L128 20L164 64L208 32L194 100Z M66 112L190 112"], ["shroom", "M52 66C54 8 202 8 204 66C160 78 96 78 52 66Z M104 74C108 90 100 104 94 112L160 112C152 100 148 90 152 74 M96 40L102 46 M136 32L140 38 M168 48L172 54"], ["snail", "M30 100L200 100C224 98 222 62 210 52 M210 52L224 30M204 54L200 30 M168 98C182 40 84 14 74 66C70 104 140 104 136 70C132 46 100 50 104 72C108 84 120 78 118 70"], ["cloud", "M70 78C36 78 40 40 74 46C80 14 134 14 142 38C176 26 196 62 170 78Z M94 80L88 108L104 108 M140 80L146 108L162 108 M100 56L102 60 M130 56L132 60"]];
  for (const [id, d] of doodles) await painted(s, MARKS[id], nib(d, 6), { much: 0.6, plain: true });
  return s.write("wear", true);
}
export async function murals() { seed = 5; const s = new Sheet(); for (const id of Object.keys(MURALS) as MuralId[]) { const c = MURALS[id]; await painted(s, c, PICTURES[id](c[2], c[3]), { ragged: true }); } return s.write("murals", false); }
if (import.meta.main) console.log(JSON.stringify({ wear: await wear(), murals: await murals() }));
