/** Paints old books: `bun tools/books.ts` writes the `books` sheet and prints its mean colour for albedo.json. All of it is drawn here, titles included. Leather and cloth are left grey, for the colour each book is given. */
import sharp from "sharp";
import { BINDINGS, BOOK_PARTS, MARK_SHEET as SIZE, SPINE, type BookPart } from "../src/world/marks";
import { clamp, fbm, hash, noise, smooth } from "./wear";

type RGB = readonly [number, number, number];
const GILT: RGB = [0.86, 0.62, 0.27], HIDE: RGB = [0.60, 0.42, 0.26], BOARD: RGB = [0.44, 0.35, 0.25], PAGE: RGB = [0.85, 0.76, 0.58], INK: RGB = [0.13, 0.10, 0.09], CARD: RGB = [0.88, 0.81, 0.66];
const N = SIZE * SIZE, diff = new Float32Array(N * 3), tint = new Float32Array(N), rough = new Float32Array(N), metal = new Float32Array(N), high = new Float32Array(N), nx = new Float32Array(N);
/** What's at one spot: its colour, how much of the book's own colour goes over that, and its height in pixels. */
interface Dab { rgb: RGB; tint: number; rough: number; metal: number; h: number; /** how far the surface turns away to the side */ turn: number }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, over = (d: Dab, rgb: RGB, t: number, own = 0, r = 0.8, m = 0) => { d.rgb = [0, 1, 2].map((i) => lerp(d.rgb[i]!, rgb[i]!, t)) as unknown as RGB; d.tint = lerp(d.tint, own, t); d.rough = lerp(d.rough, r, t); d.metal = lerp(d.metal, m, t); };
const dark = (d: Dab, f: number) => { d.rgb = d.rgb.map((c) => c * f) as unknown as RGB; };
function fill([x0, y0, w, h]: readonly [number, number, number, number], dab: (x: number, y: number) => Dab) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y0 + y) * SIZE + x0 + x, d = dab(x, y); for (let c = 0; c < 3; c++) diff[i * 3 + c] = d.rgb[c]!; tint[i] = d.tint; rough[i] = d.rough; metal[i] = d.metal; high[i] = d.h; nx[i] = d.turn; }
}
/** How far inside a stretch, softened over `e`. */
const within = (v: number, a: number, b: number, e = 1) => smooth(a - e, a + e, v) * (1 - smooth(b - e, b + e, v)), line = (v: number, at: number, w: number) => Math.exp(-(((v - at) / w) ** 2));

// ---------------------------------------------------------------- what's written on them
/** What each binding says, a title for every row, a line of it at a time. The first two are sets, so theirs stay the same and the number changes. */
const TITLES: Record<(typeof BINDINGS)[number], readonly (readonly string[])[]> = {
  redLabel: [["ON", "MOTHS"]], twoLabels: [["LETTERS", "HOME"]], blind: [], ornate: [["TIDES"], ["SALT"], ["COMETS"], ["PSALMS"]], titled: [["SMALL", "HOURS"], ["THE KIND", "GHOST"], ["NORTH", "BY LAMP"], ["A COLD", "SUPPER"]],
  upright: [["A HISTORY OF WAITING"], ["KNOTS AND THEIR USES"], ["THE LAST FERRY"], ["ON BEING LATE"]], paperLabel: [["Ferns", "& Moss"], ["River", "Birds"], ["Soups"], ["Lesser", "Hills"]], greenLabel: [["OF", "BELLS"], ["THE", "ORCHARD"], ["GARDEN", "WALLS"], ["RAIN", "& AFTER"]],
  vellum: [["Accounts of the Harbour"], ["Wills, 1702 to 1744"], ["Weather Diary"], ["Parish of Little Marl"]], banded: [["HUSH"], ["ATLAS"], ["VERSE"], ["LAWS"]], faded: [["THE LONG", "WINTER"], ["PLAIN", "SAILING"], ["TWO", "AUNTS"], ["DUST"]], ledger: [["FINES"], ["LOANS"], ["LOST"], ["RENTS"]], bare: [], printed: [["OWLS"], ["GLUE"], ["CHESS"], ["BEES"]],
}, NUMERAL = ["I", "II", "III", "IV"];
interface Label { at: number; high: number; rgb: RGB }
interface Binding { bands: number[]; labels: Label[]; /** lines of gilt, or `ink` ones */ rules: number[]; ink?: boolean; cloth?: boolean; /** flowers between the bands */ flowers?: boolean; text?: { y: number; size: number; words: string; ink?: boolean; up?: boolean; italic?: boolean }[]; /** how much it takes the book's colour */ takes?: number; base?: RGB }
const RED: RGB = [0.42, 0.10, 0.08], BLACK: RGB = [0.12, 0.10, 0.10], GREEN: RGB = [0.12, 0.24, 0.17];
const five = [82, 164, 246, 328, 410], four = [102, 204, 306, 408], three = [96, 256, 416], beside = (b: number[]) => b.flatMap((y) => [y - 11, y + 11]);
function bindingOf(id: (typeof BINDINGS)[number], row: number): Binding {
  const [a = "", b = ""] = TITLES[id][row] ?? TITLES[id][0] ?? [], vol = NUMERAL[row]!;
  switch (id) {
    case "redLabel": return { bands: five, labels: [{ at: 123, high: 58, rgb: RED }], rules: beside(five), text: [{ y: 112, size: 20, words: a }, { y: 134, size: 20, words: b }, { y: 287, size: 24, words: vol }] };
    case "twoLabels": return { bands: five, labels: [{ at: 123, high: 58, rgb: RED }, { at: 287, high: 56, rgb: BLACK }], rules: beside(five), text: [{ y: 113, size: 18, words: a }, { y: 134, size: 18, words: b }, { y: 287, size: 26, words: vol }] };
    case "blind": return { bands: four, labels: [], rules: [] };
    case "ornate": return { bands: five, labels: [{ at: 123, high: 58, rgb: [0.2, 0.09, 0.07] }], rules: [...beside(five), 14, 22, 490, 498], flowers: true, text: [{ y: 123, size: 26, words: a }] };
    case "titled": return { bands: [], labels: [], rules: [30, 38, 470, 478], cloth: true, text: [{ y: 104, size: 23, words: a }, { y: 130, size: 23, words: b }, { y: 176, size: 20, words: vol }, { y: 440, size: 15, words: "PELL & CO" }] };
    case "upright": return { bands: [], labels: [], rules: [26, 484], cloth: true, text: [{ y: 246, size: 32, words: a, up: true }] };
    case "paperLabel": return { bands: [], labels: [{ at: 118, high: 92, rgb: CARD }], rules: [], cloth: true, text: [{ y: 100, size: 25, words: a, ink: true, italic: true }, { y: 126, size: 25, words: b, ink: true, italic: true }, { y: 150, size: 17, words: vol, ink: true }] };
    case "greenLabel": return { bands: four, labels: [{ at: 153, high: 74, rgb: GREEN }], rules: beside(four), text: [{ y: 142, size: 22, words: a }, { y: 166, size: 24, words: b }] };
    case "vellum": return { bands: [], labels: [], rules: [], takes: 0.3, base: [0.80, 0.70, 0.52], text: [{ y: 236, size: 34, words: a, up: true, ink: true, italic: true }] };
    case "banded": return { bands: three, labels: [], rules: [...beside(three), 60, 452], text: [{ y: 172, size: 34, words: a }, { y: 338, size: 24, words: vol }] };
    case "faded": return { bands: [], labels: [{ at: 452, high: 44, rgb: CARD }], rules: [24, 414], cloth: true, text: [{ y: 100, size: 18, words: a }, { y: 124, size: 20, words: b }, { y: 444, size: 15, words: "823.4", ink: true }, { y: 461, size: 15, words: `W${row + 2}`, ink: true }] };
    case "ledger": return { bands: [40, 128, 384, 472], labels: [{ at: 84, high: 60, rgb: RED }], rules: [], cloth: true, text: [{ y: 84, size: 27, words: a }, { y: 256, size: 48, words: String(1887 + row * 3).slice(2) }] };
    case "bare": return { bands: [], labels: [], rules: [], cloth: true };
    case "printed": return { bands: [], labels: [], rules: [60, 68, 76, 190, 198, 206, 440], ink: true, cloth: true, text: [{ y: 133, size: 32, words: a, ink: true }, { y: 320, size: 40, words: vol, ink: true }] };
  }
}
/** Every title on the sheet, white on black, so a spine can ask how much lettering is at a spot. */
async function lettering() {
  const out: string[] = [], say = (x: number, y: number, size: number, words: string, wide: number, o: { up?: boolean; italic?: boolean } = {}) => out.push(`<text transform="translate(${x} ${y})${o.up ? " rotate(90)" : ""}" text-anchor="middle" dominant-baseline="central" dy="0.05em" font-family="Baskerville, Georgia, serif" font-weight="700" ${o.italic ? 'font-style="italic"' : ""} font-size="${size}" ${words.length * size * 0.72 > wide ? `textLength="${wide}" lengthAdjust="spacingAndGlyphs"` : ""} fill="#fff">${words.replace("&", "&amp;")}</text>`);
  BINDINGS.forEach((id, c) => { for (let r = 0; r < SPINE.worn; r++) for (const t of bindingOf(id, r).text ?? []) say((c + 0.5) * SPINE.w, r * SPINE.h + t.y, t.size, t.words, t.up ? 350 : 84, t); });
  (["cardA", "cardB", "cardC", "cardD"] as const).forEach((id, i) => { const [x, y, w, h] = BOOK_PARTS[id]; say(x + w / 2, y + h / 2, 30, ["Ab - Cr", "TIDES", "Mo - Ny", "ASK"][i]!, 84, { italic: i % 2 === 0 }); });
  const t = BOOK_PARTS.ticket; say(t[0] + 32, t[1] + 46, 20, "DUE", 40); say(t[0] + 32, t[1] + 76, 18, "3 MAR", 44);
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><rect width="100%" height="100%"/>${out.join("")}</svg>`)).extractChannel(0).raw().toBuffer();
}

// ---------------------------------------------------------------- the spines
const grain = (x: number, y: number, cloth: boolean, s: number) => cloth ? 0.5 + 0.25 * Math.sin(x * 1.9 + noise(x * 0.2, y * 0.2 + s) * 2) + 0.25 * Math.sin(y * 1.9 + noise(x * 0.2 + 9, y * 0.2 + s) * 2) : 1 - Math.abs(fbm(x * 0.16 + s, y * 0.16, 3) * 2 - 1);
function spine(id: (typeof BINDINGS)[number], col: number, row: number, ink: Buffer) {
  const { w, h } = SPINE, b = bindingOf(id, row), s = col * 31 + row * 7 + 3, worn = [0.22, 0.45, 0.68, 1][row]!, tear = row === 3 ? 26 + hash(s, 1) * 46 : row === 2 ? 12 * hash(s, 2) : 0, fromLeft = hash(s, 4) < 0.5;
  fill([col * w, row * h, w, h], (px, py) => {
    const u = (px + 0.5) / w * 2 - 1, a = Math.abs(u), wob = (noise(px * 0.05, py * 0.03 + s) - 0.5) * 3, y = py + wob * 0.5, g = grain(px, py, !!b.cloth, s), blot = fbm(px * 0.022 + s, py * 0.013, 4), fine = noise(px * 0.7, py * 0.7 + s);
    const v = lerp(0.7, 0.92, blot) * lerp(0.86, 1.08, g), d: Dab = { rgb: b.base ? b.base.map((c) => c * lerp(0.92, 1.08, blot) * lerp(0.9, 1.05, g)) as unknown as RGB : [v, v * 0.985, v * 0.965], tint: b.takes ?? 1, rough: b.cloth ? 0.9 : lerp(0.44, 0.62, fine), metal: 0, h: g * (b.cloth ? 0.5 : 0.85), turn: Math.sign(u) * a ** 1.5 * 0.86 };
    // raised cords under the leather
    let band = 0; for (const at of b.bands) band = Math.max(band, line(y, at, id === "ledger" ? 11 : 5.5)); d.h += band * (id === "ledger" ? 2.5 : 6.5); for (const at of b.bands) dark(d, 1 - 0.34 * (line(y, at + 9, 3.5) + line(y, at - 9, 3)));
    if (id === "blind") for (const at of b.bands) for (const o of [-20, 20]) { const l = line(y, at + o, 1.6); d.h -= l * 1.5; dark(d, 1 - 0.45 * l); }
    if (id === "ledger") over(d, [0.34, 0.2, 0.13], band * 0.8, 0.25, 0.6);
    const rub = (x: number) => smooth(0.36, 0.72, fbm(px * 0.07 + x + s, py * 0.05, 3) + (1 - worn) * 0.34);
    for (const l of b.labels) { const e = within(y, l.at - l.high / 2, l.at + l.high / 2, 0.9) * within(a, -1, 0.86, 0.012); if (e > 0) { const card = l.rgb === CARD, lost = smooth(0.62, 0.7, fbm(px * 0.045 + 40 + s, py * 0.045, 3)) * worn; over(d, l.rgb.map((c) => c * lerp(0.74, 1.1, blot) * (card ? 1 - 0.3 * a * a : 1)) as unknown as RGB, e * (1 - lost), 0, card ? 0.95 : 0.55); d.h += e * (1 - lost) * 1.2; } }
    // gilt goes where it's touched most
    let gold = 0, black = 0; for (const at of b.rules) { const l = within(y, at - 1.5, at + 1.5, 0.7) * within(a, -1, 0.93, 0.02); if (b.ink) black = Math.max(black, l); else gold = Math.max(gold, l); }
    if (b.flowers) for (let i = 0; i <= five.length; i++) { if (i === 1) continue; const mid = ((five[i - 1] ?? 0) + (five[i] ?? h)) / 2, p = Math.hypot(u * 58, y - mid), q = Math.atan2(y - mid, u * 58), petal = 13 + 7 * Math.cos(q * 4); gold = Math.max(gold, within(p, petal - 2.4, petal + 0.4, 0.8), within(p, -1, 3, 0.8), within(Math.abs(Math.abs(u * 58) - 34) + Math.abs(Math.abs(y - mid) - 22), 3, 6, 0.8)); }
    const said = ink[(row * h + py) * SIZE + col * w + px]! / 255; if (b.text?.length) { const near = b.text.reduce((m, t) => Math.abs(t.y - py) < Math.abs(m.y - py) ? t : m); if (near.ink) black = Math.max(black, said); else gold = Math.max(gold, said); }
    const kept = rub(70); gold *= lerp(0.94, 0.12, worn * (1 - kept) * 1.05); over(d, GILT.map((c) => c * lerp(0.72, 1.05, fine)) as unknown as RGB, gold, 0, 0.42, 0.55); d.h -= gold * 0.6; over(d, INK, black * lerp(0.95, 0.55, worn), 0, 0.9);
    // the sun has had the top, hands have had the head, and the shelf the tail
    const bleach = smooth(0.42, 0.75, fbm(px * 0.012 + 90 + s, py * 0.008, 3)) * worn; over(d, d.rgb.map((c) => c * 0.6 + 0.34) as unknown as RGB, bleach * 0.38, d.tint * 0.72, 0.9); dark(d, 1 - (b.base ? 0.14 : 0.24) * smooth(0.45, 0.75, fbm(px * 0.03 + 20, py * 0.012 + s, 4)));
    const ends = Math.max(smooth(26, 2, py), smooth(h - 20, h - 2, py)), hinge = line(a, 0.8, 0.07), bare = clamp((band * 0.75 + ends * 0.95 + hinge * 0.6 + 0.1) * worn * 1.25 + (fbm(px * 0.11 + s, py * 0.09 + 50, 4) - 0.62) * 1.7 * worn); over(d, (b.cloth ? BOARD : HIDE).map((c) => c * lerp(0.75, 1.15, fine)) as unknown as RGB, smooth(0.42, 0.66, bare) * 0.82, 0.18, 0.95); d.h -= smooth(0.42, 0.66, bare) * 0.8;
    const crack = smooth(0.035, 0.0, Math.abs(fbm(px * 0.05 + s * 3, py * 0.018, 4) - 0.5)) * worn * smooth(0.4, 0.6, noise(px * 0.02, py * 0.02 + s * 5)); d.h -= crack * 2; dark(d, 1 - 0.5 * crack);
    for (let i = 0; i < 2; i++) { const sx = hash(s, 20 + i) * w, sy = hash(s, 30 + i) * h, l = line(px, sx + (py - sy) * (hash(s, 40 + i) - 0.5) * 0.7, 1.1) * within(py, sy, sy + 60 * worn + 10, 6) * worn; over(d, HIDE, l * 0.7, 0.3, 0.95); }
    // where the head of the spine has come away you see the back of the pages, and the threads across them
    if (tear > 4) { const slope = (fromLeft ? u : -u) * 0.5 + 0.5, edge = tear * (1.15 - slope) + (fbm(px * 0.09 + s, 4, 3) - 0.5) * 30, off = smooth(edge + 1.2, edge - 1.2, py); if (off > 0) { const sheets = 0.72 + 0.28 * Math.sin(px * 1.35 + noise(px * 0.3, py * 0.02) * 3); over(d, PAGE.map((c) => c * sheets * lerp(0.42, 0.72, noise(px * 0.08, py * 0.08))) as unknown as RGB, off, 0, 1); d.h = lerp(d.h, -5, off); } over(d, HIDE, smooth(6, 0, Math.abs(py - edge - 3)) * 0.75, 0.1, 1); }
    dark(d, (1 - 0.35 * smooth(h - 60, h, py)) * (1 - 0.3 * smooth(10, 0, py)));
    // the groove down either side, where it meets the next one
    const groove = smooth(0.74, 1, a); dark(d, 1 - 0.8 * groove * groove); d.rough = lerp(d.rough, 1, groove); return d;
  });
}

// ---------------------------------------------------------------- everything but the spines
const plain = (rgb: RGB, t = 0, h = 0, r = 0.95): Dab => ({ rgb, tint: t, rough: r, metal: 0, h, turn: 0 }), times = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];
function top(id: BookPart, n: number) {
  const c = BOOK_PARTS[id], [, , w, h] = c, board = [0.07, 0.1, 0.05, 0.12][n]!;
  fill(c, (px, py) => {
    const u = (px + 0.5) / w * 2 - 1, a = Math.abs(u), up = h - py, back = 25 * a ** 2.2 + 3; // the spine is round, so the corners in front of it are empty
    if (up < back) return plain([0.035, 0.026, 0.02]);
    const skin_ = up < back + 11, hard = a > 1 - board, bend = noise(u * 2.2 + n * 5, py * 0.012) * 5, leaf = Math.sin((px + bend) * (1.5 + n * 0.12)) * 0.5 + 0.5, dirt = fbm(px * 0.05 + n * 9, py * 0.03, 4);
    if (skin_ || hard) { const v = lerp(0.42, 0.8, noise(px * 0.3, py * 0.3 + n)); return plain([v, v, v], 0.92, 3, 0.75); }
    const band = up < back + 20; if (band) { const stripe = Math.sin(px * 0.8) > 0; return plain(times(stripe ? [0.75, 0.66, 0.5] : [0.45, 0.13, 0.1], 0.8), 0, 2); }
    return plain(times(PAGE, lerp(0.6, 1.04, leaf) * lerp(1.05, 0.76, smooth(0.35, 0.8, dirt)) * lerp(0.62, 1, smooth(back + 18, back + 70, up))), 0, leaf * 1.6, 1);
  });
}
function edge(id: BookPart, n: number) {
  const c = BOOK_PARTS[id], [, , w, h] = c;
  fill(c, (px, py) => {
    const u = (px + 0.5) / w * 2 - 1, a = Math.abs(u), wave = noise(px * 0.03, py * 0.01 + n * 7) * 7, leaf = Math.sin((px + wave) * 1.6) * 0.5 + 0.5, dirt = fbm(px * 0.03 + n * 11, py * 0.012, 4);
    if (a > 0.87 || py < 8 || py > h - 8) { const v = a > 0.87 ? lerp(0.45, 0.8, noise(px * 0.2, py * 0.1 + n)) * (1 - 0.65 * smooth(0.94, 1, a)) : 0.05; return plain([v, v, v], 0.92, 4, 0.8); }
    return { ...plain(times(PAGE, lerp(0.58, 1.02, leaf) * lerp(1.05, 0.74, smooth(0.4, 0.8, dirt)) * lerp(0.35, 1, smooth(0.87, 0.6, a))), 0, leaf * 2, 1), turn: -u * 0.35 };
  });
}
function cover() {
  const c = BOOK_PARTS.cover, [, , w, h] = c;
  fill(c, (px, py) => { const rim = Math.min(px, w - px, py, h - py), g = grain(px, py, false, 77), blot = fbm(px * 0.02, py * 0.02 + 7, 4), v = lerp(0.62, 0.92, blot) * lerp(0.86, 1.08, g), rule = within(rim, 20, 23, 0.8), d = plain([v, v * 0.985, v * 0.96], 1, g - rule * 1.5, 0.62); dark(d, 1 - 0.4 * rule); over(d, HIDE, smooth(0.5, 0.75, fbm(px * 0.09, py * 0.09 + 30, 4) + smooth(14, 0, rim) * 0.32) * 0.8, 0.15, 0.95); return d; });
  fill(BOOK_PARTS.marbled, (px, py) => { const q = fbm(px * 0.02, py * 0.02, 4) * 9 + Math.sin(py * 0.12 + fbm(px * 0.03, py * 0.05, 3) * 8) * 0.8, t = q - Math.floor(q); return plain(t < 0.12 ? [0.8, 0.7, 0.5] : t < 0.5 ? [0.36, 0.12, 0.1] : t < 0.62 ? [0.72, 0.5, 0.24] : [0.14, 0.2, 0.28], 0.1, 0, 0.7); });
}
function papers(ink: Buffer) {
  const said = (c: readonly number[], px: number, py: number) => ink[(c[1]! + py) * SIZE + c[0]! + px]! / 255;
  for (const [id, rgb, n] of [["slipA", [0.9, 0.86, 0.74], 1], ["slipB", [0.82, 0.7, 0.42], 2], ["ribbon", [0.5, 0.07, 0.07], 3], ["ticket", CARD, 4]] as const) { const c = BOOK_PARTS[id]; fill(c, (px, py) => { const d = plain(times(rgb, lerp(0.76, 1.05, fbm(px * 0.06 + n * 5, py * 0.05, 4)))); if (id === "slipA" && py % 15 < 2 && px > 9 && px < 34 + hash(py, 3) * 22) over(d, [0.2, 0.22, 0.4], 0.75); if (id === "ribbon") { d.h = Math.sin(px * 0.9) * 0.6; d.rough = 0.5; } if (id === "ticket") over(d, [0.45, 0.1, 0.1], Math.max(said(c, px, py), py % 26 < 1.5 ? 0.5 : 0)); return d; }); }
  for (const id of ["cardA", "cardB", "cardC", "cardD"] as const) { const c = BOOK_PARTS[id]; fill(c, (px, py) => { const rim = Math.min(px, c[2] - 1 - px, py, c[3] - 1 - py); if (rim < 7) return { ...plain(times(GILT, lerp(0.45, 0.95, noise(px * 0.2, py * 0.2))), 0, 4, 0.45), metal: 0.6 }; const d = plain(times(CARD, lerp(0.66, 1, fbm(px * 0.05 + c[0], py * 0.06, 4)) * lerp(0.6, 1, smooth(7, 13, rim)))); over(d, INK, said(c, px, py) * 0.85); return d; }); }
}

export async function books() {
  const ink = await lettering(); BINDINGS.forEach((id, c) => { for (let r = 0; r < SPINE.worn; r++) spine(id, c, r, ink); });
  (["topA", "topB", "topC", "topD"] as const).forEach(top); (["edgeA", "edgeB"] as const).forEach(edge); cover(); papers(ink);
  const D = Buffer.alloc(N * 3), A = Buffer.alloc(N * 3), M = Buffer.alloc(N * 3), byte = (v: number) => Math.round(clamp(v) * 255), at = (x: number, y: number) => high[clamp(y, 0, SIZE - 1) * SIZE + clamp(x, 0, SIZE - 1)]!, sum = [0, 0, 0];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x, X = nx[i]! - (at(x + 1, y) - at(x - 1, y)) * 0.32, Y = (at(x, y + 1) - at(x, y - 1)) * 0.32, L = Math.hypot(X, Y, 1);
    for (let c = 0; c < 3; c++) { const v = clamp(diff[i * 3 + c]!); D[i * 3 + c] = Math.round(v * 255); sum[c]! += v ** 2.2; }
    A[i * 3] = byte(tint[i]!); A[i * 3 + 1] = byte(rough[i]!); A[i * 3 + 2] = byte(metal[i]!); M[i * 3] = byte(X / L * 0.5 + 0.5); M[i * 3 + 1] = byte(Y / L * 0.5 + 0.5); M[i * 3 + 2] = byte(1 / L * 0.5 + 0.5);
  }
  const raw = { raw: { width: SIZE, height: SIZE, channels: 3 as const } }; for (const [kind, buf, quality] of [["diff", D, 84], ["arm", A, 84], ["nor", M, 88]] as const) await sharp(buf, raw).webp({ quality, smartSubsample: true }).toFile(`public/tex/books_${kind}.webp`);
  return sum.map((v) => +(v / N).toFixed(4));
}
if (import.meta.main) console.log(JSON.stringify({ books: await books() }));
