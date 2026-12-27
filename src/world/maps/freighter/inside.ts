import type { Kit } from "../../kit";
import { instead, luck, near, seen, type Luck } from "../../parts/hand";
import { rgb, limb, type V2, type V3 } from "../../parts/mesh";
import { bottle, crock, duck, mug } from "../../parts/odds";
import { shade } from "../../steelwork";
import { BLACK, BRASS, BUFF, DARK, GREY, RED, SEA_GREEN, STEEL, WHITE, YELLOW, fit, gauge, handwheel, lockerDoors, louvres, ring, trim, type Fit } from "./fittings";

/** The mess deck and the control room, the cargo office over them, and where all of it stands. */
const DECK = 2.3, WING = 5.95, PAPER = 0xe6e0cc, OAK = 0x7c5232, GLASS = 0x0d1c1c;

/** A sheet of paper lying at `p`, or a few. */
function sheets(g: Kit, l: Luck, p: V3, n: number, w = 0.21, h = 0.297) {
  for (let i = 0; i < n; i++) { const f = fit(g, [p[0] + l(-0.05, 0.05), p[1] + 0.003 + i * 0.003, p[2] + l(-0.05, 0.05)], l(-0.5, 0.5)); f.face([[-w / 2, 0, h / 2], [w / 2, 0, h / 2], [w / 2, 0, -h / 2], [-w / 2, 0, -h / 2]], [0, 1, 0], near(l, PAPER, 0.06), "paint"); if (i === n - 1) for (let j = 0; j < 5; j++) { const a = -w * 0.38, b = a + w * l(0.3, 0.76), z = -h * 0.36 + j * h * 0.15; f.face([[a, 0.002, z + 0.008], [b, 0.002, z + 0.008], [b, 0.002, z], [a, 0.002, z]], [0, 1, 0], 0x5a5a62, "paint"); } }
}
/** Something typed out and stuck to a wall. */
function pinned(f: Fit, l: Luck, u: number, v: number, w: number, h: number, tint = PAPER, head = 0x5a5a62) {
  f.flat(u, v, 0.006, w, h, near(l, tint, 0.05), "paint"); f.flat(u, v + h * 0.82, 0.009, w * 0.7, h * 0.07, head, "paint"); for (let j = 0; j < 4; j++) { const q = w * l(0.45, 0.8); f.flat(u - w * 0.4 + q / 2, v + h * (0.66 - j * 0.15), 0.009, q, h * 0.03, 0x74747a, "paint"); }
}

export function mess(k: Kit) {
  for (const z of [38.8, 42.6]) instead(k, () => { k.box("shipPaint", 6, DECK, z, 0.9, 0.7, 0.14, { tint: GREY }); for (const e of [1, -1]) k.box("cloth", 6, DECK, z + e * 0.78, 2.4, 0.44, 0.36, { tint: 0x7a2f2a }); }, (g) => {
    const f = fit(g, [6, DECK, z], 0), l = luck([6, DECK, z]);
    for (const u of [-0.72, 0.72]) { f.pot(u, 0, 0, [[0.17, 0.02], [0.16, 0.035], [0.05, 0.06], [0.045, 0.62], [0.13, 0.69]], GREY, 10, "shipPaint"); f.box(u, 0.655, -0.3, 0.06, 0.045, 0.6, DARK); }
    // a lip round the top, so that supper stays on it
    for (const e of [1, -1]) { f.box(0, 0.7, e * 0.425 - 0.012, 2.424, 0.072, 0.024, STEEL); f.box(e * 1.2, 0.7, -0.413, 0.024, 0.072, 0.826, STEEL); }
    for (const e of [1, -1]) { const d = e * 0.78 - 0.18; for (const [u, w] of [[-0.8, 0.79], [0, 0.79], [0.8, 0.79]] as const) g.box("cloth", 6 + u, DECK + 0.35, z + e * 0.78, w, 0.09, 0.36, { solid: false, bevel: 0.03, tint: near(l, 0x7a2f2a, 0.09) }); f.box(0, 0.3, d + 0.02, 2.36, 0.05, 0.32, DARK); for (const u of [-0.95, 0.95]) { f.box(u, 0.02, d + 0.05, 0.05, 0.28, 0.05, DARK); f.box(u, 0.02, d + 0.26, 0.05, 0.28, 0.05, DARK); f.box(u, 0, d + 0.02, 0.09, 0.02, 0.32, DARK); } }
    // everything has slid to the low side
    for (let i = 0; i < 3; i++) { const u = 0.98 - i * 0.3, d = l(-0.26, 0.2); crock(g, "plates", f.at(u, 0.75, d), 0.12, 0.022, l, { tint: 0xe8e6dc }); if (i !== 1) f.bar([u - 0.16, 0.757, d - 0.08], [u - 0.15, 0.757, d + 0.1], 0.006, STEEL, 3); }
    mug(g, f.at(0.62, 0.75, 0.3), l); f.pot(-0.02, 0.75, 0, [[0.035, 0], [0.035, 0.12], [0.028, 0.14], [0.028, 0.17], [0, 0.175]], RED, 7); f.pot(0.08, 0.75, 0.02, [[0.03, 0], [0.032, 0.07], [0.02, 0.09], [0, 0.092]], WHITE, 7);
  });
  instead(k, () => k.box("enamel", 9.9, DECK, 40.6, 0.8, 0.92, 4.6, { tint: 0xc9cec8 }), (g) => {
    const f = fit(g, [9.5, DECK, 40.6], -Math.PI / 2), l = luck([9.5, DECK, 40.6]), T = 0xc6cbbb;
    f.box(0, 0, -0.76, 4.5, 0.1, 0.68, DARK); f.box(0, 0.1, -0.78, 4.6, 0.76, 0.74, T); f.box(0, 0.86, -0.78, 4.64, 0.06, 0.8, STEEL);
    for (let i = 0; i < 6; i++) { const u = -1.91 + i * 0.764, ajar = i === 4 ? 0.03 : 0; f.flat(u, 0.13, -0.034, 0.74, 0.71, BLACK, "paint"); const tall = i % 3 === 2; if (tall) for (let j = 0; j < 3; j++) { f.box(u, 0.15 + j * 0.23, -0.04, 0.71, 0.215, 0.022, shade(T, l(0.94, 1.02))); f.box(u, 0.29 + j * 0.23, -0.018, 0.2, 0.02, 0.025, DARK); } else { f.box(u, 0.15, -0.04, 0.71, 0.67, 0.022 + ajar, shade(T, l(0.94, 1.02))); f.box(u + (i % 3 ? -0.27 : 0.27), 0.52, -0.018 + ajar, 0.03, 0.16, 0.025, DARK); } }
    // steel up the wall, a sink, and an urn that has been hot since the yard
    f.flat(0, 0.92, -0.755, 4.6, 0.42, STEEL);
    f.face([[-1.68, 0.923, -0.14], [-1.02, 0.923, -0.14], [-1.02, 0.923, -0.56], [-1.68, 0.923, -0.56]], [0, 1, 0], 0x3a4042); for (const e of [-1, 1]) { f.box(-1.35, 0.92, -0.35 + e * 0.22 - 0.015, 0.72, 0.014, 0.03, WHITE); f.box(-1.35 + e * 0.345, 0.92, -0.57, 0.03, 0.014, 0.44, WHITE); }
    limb(g, "paint", [[-1.35, 0.92, -0.66], [-1.35, 1.16, -0.66], [-1.35, 1.22, -0.58], [-1.35, 1.2, -0.46], [-1.35, 1.14, -0.45]].map((p) => f.at(p[0]!, p[1]!, p[2]!)), () => 0.016, 5, { solid: false, soup: false, crease: -0.5, tint: STEEL }); for (const e of [-0.12, 0.12]) f.pot(-1.35 + e, 0.92, -0.66, [[0.025, 0], [0.02, 0.07], [0.035, 0.08], [0.03, 0.1], [0, 0.1]], e < 0 ? RED : 0x3a5a8a, 6);
    f.pot(-0.3, 0.92, -0.42, [[0.17, 0], [0.17, 0.05], [0.15, 0.06], [0.15, 0.42], [0.16, 0.43], [0.1, 0.5], [0.025, 0.52], [0.03, 0.56], [0, 0.57]], STEEL, 14); f.knob(-0.3, 1.02, -0.27, [[0.02, 0], [0.016, 0.07], [0, 0.07]], DARK, 6); f.box(-0.3, 1.04, -0.22, 0.02, 0.05, 0.02, RED); gauge(f, -0.3, 1.24, -0.275, 0.045, 1.1, STEEL);
    f.box(0.25, 0.92, -0.62, 0.5, 0.012, 0.36, 0x7a4a34, "paint"); for (const [u, d] of [[0.1, -0.52], [0.24, -0.4], [0.39, -0.5]] as const) mug(g, f.at(u, 0.932, d), l); f.pot(0.86, 0.92, -0.46, [...Array.from({ length: 6 }, (_, i): V2[] => [[0.08, i * 0.016], [0.125, i * 0.016 + 0.013]]).flat(), [0.07, 0.085], [0, 0.085]], 0xe8e6dc, 14);
    // one shelf over it with a bar to hold things in
    f.box(-0.4, 1.56, -0.776, 3, 0.03, 0.2, STEEL); for (const u of [-1.8, -0.4, 1]) { f.box(u, 1.38, -0.776, 0.03, 0.18, 0.015, GREY); f.bar([u, 1.4, -0.765], [u, 1.56, -0.6], 0.011, GREY, 4); } f.bar([-1.9, 1.66, -0.58], [1.1, 1.66, -0.58], 0.008, STEEL, 4); for (const u of [-1.9, -0.4, 1.1]) f.bar([u, 1.58, -0.58], [u, 1.66, -0.58], 0.008, STEEL, 4);
    for (let i = 0; i < 7; i++) { const u = -1.75 + i * 0.4 + l(-0.05, 0.05); if (i % 3 === 1) bottle(g, f.at(u, 1.59, -0.68), l); else { const h = l(0.11, 0.19), q = l(0.045, 0.065), t = l.pick([RED, 0x3a5a8a, 0x4a6a3e, 0xc8a24a]); f.pot(u, 1.59, -0.68, [[q, 0], [q, h * 0.2], [q, h * 0.8], [q, h], [0, h]], (_, j) => rgb(j === 1 || j === 2 ? t : STEEL), 9); } }
    // pegs for the life jackets
    f.box(4.1, 1.98, -0.776, 1.7, 0.09, 0.03, OAK, "paint"); for (const u of [3.6, 4.1, 4.6]) { f.bar([u, 2.03, -0.75], [u, 2.05, -0.64], 0.013, BRASS, 5); f.knob(u, 2.05, -0.65, [[0.024, 0], [0.024, 0.02], [0, 0.03]], BRASS, 7); } f.word("LIFEJACKETS", 4.1, 2.16, 0.15, RED, -0.765);
  });
  seen(k, (g) => {
    // on the wall by the door: what's for supper, and how many ducks are still loose
    const l = luck([1.7, DECK, 42]), f = fit(g, [1.686, DECK, 41.9], Math.PI / 2); f.box(0, 1.3, 0, 1.3, 0.85, 0.02, OAK, "paint"); f.flat(0, 1.35, 0.022, 1.2, 0.75, 0x3c5a4a, "paint"); f.word("SUPPER", 0, 1.93, 0.11, PAPER, 0.026); f.word("STEW", 0, 1.74, 0.09, PAPER, 0.026); f.word("STEW", 0, 1.59, 0.09, PAPER, 0.026); f.word("DUCK", 0, 1.44, 0.09, YELLOW, 0.026);
    pinned(f, l, 1.1, 1.45, 0.3, 0.42); pinned(f, l, -1.05, 1.5, 0.26, 0.36, 0xe8d890, RED);
  });
}

/** A desk of dials: a kick plate, doors and drawers below, a slope with knobs on it, and behind that a bank of instruments `high` tall. `f` stands on the floor at its front edge. */
export function desk(f: Fit, l: Luck, w: number, h: number, deep: number, high: number, T = SEA_GREEN) {
  const S = "shipPaint" as const, back = high ? 0.26 : 0.1, lip = h - 0.1, y = (t: number) => lip + (h - lip) * t, z = (t: number) => -0.03 - (deep - back - 0.03) * t, end = deep - back;
  f.box(0, 0, -deep + 0.03, w - 0.08, 0.1, deep - 0.09, DARK); f.box(0, 0.1, -deep, w, lip - 0.1, deep - 0.03, T); f.box(0, h - 0.001 - 0.1, -deep, w, 0.1, back, T);
  f.face([[-w / 2, lip, z(0)], [w / 2, lip, z(0)], [w / 2, h, -end], [-w / 2, h, -end]], [0, end, h - lip].map((v) => v / Math.hypot(end, h - lip)) as V3, shade(T, 0.72), S); for (const e of [-1, 1]) f.face(e > 0 ? [[w / 2, lip, z(0)], [w / 2, lip, -end], [w / 2, h, -end]] : [[-w / 2, lip, -end], [-w / 2, lip, z(0)], [-w / 2, h, -end]], [e, 0, 0], T);
  f.bar([-w / 2 + 0.04, lip - 0.06, 0.03], [w / 2 - 0.04, lip - 0.06, 0.03], 0.016, STEEL, 6); for (const u of [-w / 2 + 0.08, 0, w / 2 - 0.08]) f.box(u, lip - 0.075, -0.03, 0.025, 0.03, 0.055, STEEL);
  const n = Math.round(w / 0.65), q = w / n; for (let i = 0; i < n; i++) { const u = -w / 2 + (i + 0.5) * q, kind = Math.floor(l(0, 3)); f.flat(u, 0.13, -0.026, q - 0.03, lip - 0.27, BLACK, "paint"); f.box(u, 0.14, -0.03, q - 0.05, lip - 0.29, 0.016, shade(T, l(0.94, 1.08))); if (kind) louvres(f, u, 0.2, -0.012, q * 0.55, 0.16, 4, shade(T, 0.8)); f.box(u + q * 0.34, lip - 0.36, -0.014, 0.025, 0.1, 0.022, DARK); if (kind !== 1) { f.box(u - q * 0.08, lip - 0.24, -0.014, 0.2, 0.05, 0.004, PAPER, "paint"); } }
  // the slope: knobs in rows, a few levers, buttons that mean something
  for (let i = 0, m = Math.floor(w / 0.17); i < m; i++) {
    const u = -w / 2 + 0.12 + (i * (w - 0.24)) / (m - 1), k = l();
    if (k < 0.4) { for (const t of [0.25, 0.7]) f.pot(u, y(t) - 0.006, z(t), [[0.024, 0], [0.02, 0.03], [0, 0.032]], t > 0.5 && k < 0.15 ? RED : BLACK, 7); }
    else if (k < 0.6) { f.box(u, y(0.5) - 0.02, z(0.5) - 0.07, 0.05, 0.03, 0.14, BLACK, "paint"); const a = l(-0.07, 0.07); f.bar([u, y(0.5), z(0.5)], [u, y(0.5) + 0.12, z(0.5) + a], 0.008, STEEL, 4); f.pot(u, y(0.5) + 0.11, z(0.5) + a, [[0.01, 0], [0.022, 0.015], [0.02, 0.035], [0, 0.045]], k < 0.5 ? RED : BLACK, 6); }
    else for (let j = 0; j < 3; j++) { const t = 0.2 + j * 0.28; f.box(u, y(t) - 0.016, z(t) - 0.016, 0.055, 0.03, 0.032, l.pick([0xd8d4c4, 0xd8d4c4, YELLOW, 0x3a6a4a, RED]), "paint"); }
  }
  f.back(0, 0.1, -deep, w, h - 0.1, T); if (!high) return;
  const b = -end; f.box(0, h, -deep, w, high, back, T); f.back(0, h, -deep, w, high, T); f.box(0, h + high, -deep - 0.01, w + 0.03, 0.03, back + 0.05, shade(T, 0.75)); trim(f, 0, h + 0.05, b, w - 0.16, high - 0.1, 0.03, 0.008, shade(T, 0.8));
  // two dark screens and three dials, in whichever order the yard felt like
  const lay = l.one(2) ? [0, 1, 1, 0, 1] : [1, 0, 1, 1, 0], step = (w - 0.3) / 5; lay.forEach((kind, i) => {
    const u = -w / 2 + 0.15 + (i + 0.5) * step, v = h + high * 0.6; if (kind) { gauge(f, u, v, b, Math.min(0.12, step * 0.34), l(0, 3.1)); f.box(u, h + 0.2, b, 0.16, 0.035, 0.004, PAPER, "paint"); }
    else { f.box(u, v - 0.14, b, step * 0.84, 0.27, 0.03, DARK); f.flat(u, v - 0.115, b + 0.032, step * 0.74, 0.22, GLASS, "paint"); for (let j = 0; j < 6; j++) f.flat(u - step * 0.31 + step * 0.05 + j * step * 0.1, v - 0.095, b + 0.036, step * 0.055, l(0.03, 0.17), 0xffffff, j === 4 ? "lampAmber" : "lampTeal"); }
  });
  for (let i = 0, m = Math.floor(w / 0.13); i < m; i++) { const u = -w / 2 + 0.14 + (i * (w - 0.28)) / (m - 1), on = l(); f.box(u, h + 0.09, b, 0.05, 0.035, 0.012, on < 0.18 ? 0xffffff : on < 0.55 ? 0x33403c : 0x6a2a22, on < 0.18 ? "lampTeal" : on > 0.93 ? "lampAmber" : "paint"); }
}
/** What the crew never look at: the back of one of those. */
function deskBack(f: Fit, w: number, h: number, T = SEA_GREEN) {
  for (let i = 0; i < 3; i++) { const u = (i - 1) * (w / 3); f.flat(u, 0.14, 0.004, w / 3 - 0.04, h - 0.24, BLACK, "paint"); f.box(u, 0.15, -0.01, w / 3 - 0.06, h - 0.26, 0.022, shade(T, 0.9 + i * 0.06)); louvres(f, u, h - 0.42, 0.013, w / 4.4, 0.2, 5, shade(T, 0.78)); if (i === 1) louvres(f, u, 0.24, 0.013, w / 4.4, 0.2, 5, shade(T, 0.78)); for (const [a, b] of [[-1, 0.2], [1, 0.2], [-1, h - 0.16], [1, h - 0.16]] as const) f.knob(u + a * (w / 6 - 0.06), b, 0.012, [[0.013, 0], [0, 0.008]], STEEL, 5); }
  for (const u of [-w / 2 + 0.1, -w / 2 + 0.17]) f.bar([u, 0, 0.04], [u, h * 0.62, 0.04], 0.022, DARK, 6);
}

export function control(k: Kit) {
  for (const z of [38.4, 42]) instead(k, () => { k.box("enamel", -8, DECK, z, 2.6, 0.95, 0.75, { tint: 0x5f8f92 }); k.box("enamel", -8, DECK + 0.95, z - 0.24, 2.6, 0.62, 0.26, { tint: 0x5f8f92 }); for (let i = 0; i < 9; i++) k.box(i % 4 ? "lampTeal" : "lampAmber", -9.1 + i * 0.27, DECK + 1.1 + (i % 2) * 0.2, z - 0.1, 0.12, 0.06, 0.02, { solid: false, bevel: 0 }); }, (g) => {
    const l = luck([-8, DECK, z]); desk(fit(g, [-8, DECK, z + 0.375], 0), l, 2.6, 0.95, 0.75, 0.62, 0x5f8f92); deskBack(fit(g, [-8, DECK, z - 0.375], Math.PI), 2.6, 1.57, 0x5f8f92); mug(g, [-7.1 - l(0, 1.6), DECK + 1.6, z - 0.26], l);
  });
  instead(k, () => { for (let i = 0; i < 3; i++) k.box("enamel", -3.2 - i * 0.92, DECK, 45.4, 0.88, 2.05, 0.6, { tint: 0x9aa6a0 }); }, (g) => {
    const l = luck([-4, DECK, 45.4]); for (let i = 0; i < 3; i++) { const f = fit(g, [-3.2 - i * 0.92, DECK, 45.1], Math.PI), T = near(l, i === 1 ? 0x8a9aa0 : 0x9aa6a0, 0.05); f.box(0, 0.06, -0.6, 0.88, 1.99, 0.6, T); f.box(0, 0, -0.56, 0.84, 0.06, 0.52, DARK); lockerDoors(f, 0, 0.06, 0, 0.88, 1.99, T, 2, l); f.word(String(i * 2 + 1), -0.22, 1.5, 0.1, DARK, 0.04); f.word(String(i * 2 + 2), 0.22, 1.5, 0.1, DARK, 0.04); }
    g.box("cloth", -4.2, DECK + 2.05, 45.4, 0.5, 0.2, 0.32, { solid: false, bevel: 0.06, yaw: 0.2, tint: 0x4a5a48 });
  });
  seen(k, (g) => {
    const l = luck([-1.7, DECK, 40]), f = fit(g, [-1.686, DECK, 39.6], -Math.PI / 2); for (const [u, w, h] of [[-0.55, 0.3, 0.42], [-0.1, 0.42, 0.3], [0.42, 0.3, 0.42]] as const) pinned(f, l, u, 1.42 + l(-0.04, 0.04), w, h, l.pick([PAPER, 0xe8d890, 0xc8dae0]));
    // the shaft's own dial, big enough to read from the door
    const p = fit(g, [-10.276, DECK, 40.2], Math.PI / 2); gauge(p, 0, 1.95, 0, 0.3, 0.9, SEA_GREEN); p.box(0, 1.5, 0, 0.5, 0.11, 0.01, PAPER, "paint"); p.word("SHAFT", 0, 1.525, 0.06, DARK, 0.014); for (const u of [-0.12, 0.12]) p.bar([u, 2.2, 0.03], [u, 3.3, 0.03], 0.014, DARK, 5);
    for (const [u, t] of [[1.35, RED], [1.75, 0x3f6f52]] as const) { p.bar([u, 0.02, 0.09], [u, 3.3, 0.09], 0.055, t, 9); for (const v of [0.5, 2.5]) p.box(u, v, 0, 0.17, 0.05, 0.16, GREY); p.knob(u, 1.15, 0.03, [[0.085, 0], [0.085, 0.13], [0.03, 0.14], [0.03, 0.2]], t, 9); handwheel(p, u, 1.15, 0.25, 0.12, t === RED ? YELLOW : RED); }
    const d = fit(g, [-3.2, DECK + 0.79, 38], Math.PI / 2); sheets(g, l, d.at(0.55, 0, 0.05), 3); mug(g, d.at(-0.7, 0, 0.1), l);
  });
}

/** A handrail down both sides, brackets under the pipes, and signs over the doors. */
export function corridor(k: Kit) {
  seen(k, (g) => {
    for (const s of [1, -1]) {
      const f = fit(g, [s * 1.516, DECK, 41], -s * Math.PI / 2), at = (z: number) => s * (z - 41), runs = s > 0 ? [[36.5, 37.4], [39.4, 45.6]] : [[36.5, 42.4], [44.4, 45.6]];
      for (const [a, b] of runs as [number, number][]) { f.bar([at(a), 0.98, 0.07], [at(b), 0.98, 0.07], 0.026, OAK, 7); for (let z = a + 0.15, m = Math.max(1, Math.round((b - a - 0.3) / 1.3)), i = 0; i <= m; i++) { const u = at(z + ((b - a - 0.3) * i) / m); f.bar([u, 0.9, 0], [u, 0.97, 0.07], 0.012, BRASS, 5); } }
      const door = at(s > 0 ? 38.4 : 43.4); f.box(door, 2.44, 0, s > 0 ? 0.7 : 1.5, 0.2, 0.016, s > 0 ? 0x2f5a48 : 0x3a4a68, "paint"); f.word(s > 0 ? "MESS" : "ENGINES", door, 2.48, 0.12, PAPER, 0.02);
      if (s > 0) { f.box(at(42.6), 1.25, 0, 0.95, 0.68, 0.02, RED, "paint"); f.flat(at(42.6), 1.29, 0.022, 0.87, 0.6, PAPER, "paint"); f.word("FIRE PLAN", at(42.6), 1.79, 0.055, RED, 0.026); for (let i = 0; i < 3; i++) { f.flat(at(42.6), 1.35 + i * 0.14, 0.025, 0.72, 0.1, 0x8a9aa0, "paint"); for (const u of [-0.24, -0.04, 0.2]) f.flat(at(42.6) + u, 1.36 + i * 0.14, 0.028, 0.012, 0.08, DARK, "paint"); } f.flat(at(42.6) + 0.12, 1.4, 0.03, 0.05, 0.05, RED, "paint"); }
    }
    const c = fit(g, [0, WING - 0.2, 41], 0); for (let z = 36.9; z < 45.6; z += 1.6) for (const [u, w] of [[-1.09, 0.42], [1.2, 0.26]] as const) { c.box(u, -0.34, z - 41, w, 0.02, 0.05, DARK); for (const e of [-1, 1]) c.box(u + (e * w) / 2, -0.34, z - 41, 0.02, 0.22, 0.05, DARK); }
  });
}

/** One row of box files and ledgers, some of them gone and the next one leaning in its place. */
function files(f: Fit, l: Luck, u0: number, u1: number, v: number, d: number) {
  for (let u = u0; u < u1 - 0.05; ) { const w = l(0.05, 0.1), h = l(0.25, 0.33), tint = l.pick([0x3a4a68, 0x7a2f2a, 0x4a5a48, 0x2a2e34, 0x8a7a58, 0xb0a88c]); if (l.one(5)) { u += l(0.06, 0.16); continue; } if (u + w > u1) break; f.box(u + w / 2, v, d - 0.26, w - 0.004, h, 0.26 + l(-0.02, 0.01), tint, "paint"); f.flat(u + w / 2, v + h * 0.5, d + 0.012, w * 0.62, h * 0.28, PAPER, "paint"); u += w; }
}

export function office(k: Kit) {
  seen(k, (g) => {
    const l = luck([0, WING, 44]), s = fit(g, [0, WING, 44.17], Math.PI);
    files(s, l, -0.5, 0.42, 0.64, 0); files(s, l, -0.48, 0.1, 1.13, 0); files(s, l, -0.5, 0.48, 1.64, 0); s.box(0.32, 1.13, -0.32, 0.3, 0.2, 0.28, 0xa88a5c, "paint"); s.box(-0.2, 0.13, -0.36, 0.46, 0.27, 0.34, 0xa88a5c, "paint"); s.flat(-0.2, 0.13, -0.017, 0.05, 0.27, PAPER, "paint"); s.box(0.28, 0.13, -0.36, 0.36, 0.22, 0.32, 0x8a744c, "paint"); duck(g, s.at(0.1, 2.11, -0.2), Math.PI + 0.4, 1.7); crock(g, "vase", s.at(-0.3, 2.11, -0.2), 0.08, 0.2, l);
    // the wall behind: how the cargo is stowed, who sails when, and the bad news
    const b = fit(g, [0, WING, 44.876], Math.PI), U = 3.9, V = 1.28; b.box(U, V, 0, 2.7, 1.02, 0.03, OAK, "paint"); b.flat(U, V + 0.05, 0.033, 2.6, 0.92, PAPER, "paint"); b.word("TIN PETREL", U - 0.7, V + 0.83, 0.09, 0x24384a, 0.037); b.face([[U - 1.18, V + 0.42, 0.036], [U - 1.0, V + 0.14, 0.036], [U + 1.05, V + 0.14, 0.036], [U + 1.2, V + 0.42, 0.036]], [0, 0, 1], 0x24384a, "paint"); b.flat(U + 0.88, V + 0.42, 0.036, 0.34, 0.3, 0x8a9aa0, "paint");
    for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) if (!(j && l.one(3))) b.flat(U - 0.95 + i * 0.16, V + 0.44 + j * 0.11, 0.036, 0.145, 0.095, l.pick([0x2f7f86, 0x96382b, 0x2b4468, 0xc3a468, 0x4d6f4a, 0x7d8488]), "paint"); for (let i = 0; i < 9; i++) b.flat(U - 0.8 + i * 0.2, V + 0.2, 0.039, 0.17, 0.09, l.pick([0x2f7f86, 0x96382b, 0xc3a468, 0x4d6f4a]), "paint");
    b.box(-3.7, V + 0.12, 0, 1.5, 0.86, 0.03, STEEL); b.flat(-3.7, V + 0.17, 0.033, 1.4, 0.76, WHITE, "paint"); b.word("DUCKS LOST", -3.7, V + 0.72, 0.13, 0x24384a, 0.037); b.word("26", -3.7, V + 0.27, 0.34, RED, 0.037); b.box(-3.7, V + 0.1, 0.03, 0.9, 0.02, 0.07, STEEL); for (const [u, t] of [[-3.95, RED], [-3.6, 0x24384a]] as const) b.bar([u, V + 0.13, 0.07], [u + 0.13, V + 0.13, 0.07], 0.01, t, 5);
    for (const [u, v, w, h] of [[-2.5, 1.5, 0.3, 0.42], [-2.1, 1.44, 0.21, 0.3], [-1.5, 1.52, 0.42, 0.3], [1.35, 1.5, 0.3, 0.42], [1.8, 1.62, 0.21, 0.3], [2.15, 1.42, 0.26, 0.36]] as const) pinned(b, l, u, v, w, h, l.pick([PAPER, PAPER, 0xe8d890, 0xc8dae0, 0xe0b8a8])); gauge(b, 0, 2.38, 0, 0.17, 2.2, DARK);
    for (const [x, yaw] of [[-4.4, 0], [4.4, Math.PI]] as const) { const d = fit(g, [x, WING + 0.79, 41.6], yaw); sheets(g, l, d.at(-0.62, 0, 0.1), 3); sheets(g, l, d.at(0.5, 0, -0.12), 2); mug(g, d.at(0.78, 0, 0.2), l); d.box(-0.68, 0, -0.38, 0.34, 0.05, 0.25, DARK, "paint"); d.box(-0.68, 0.1, -0.38, 0.34, 0.012, 0.25, DARK, "paint"); for (const e of [-0.15, 0.15]) d.bar([-0.68 + e, 0.04, -0.16], [-0.68 + e, 0.11, -0.16], 0.006, STEEL, 3); }
    // a telephone on the empty desk
    const t = fit(g, [4.9, WING + 0.79, 41.75], Math.PI - 0.3); t.box(0, 0, -0.1, 0.18, 0.06, 0.2, BLACK, "paint"); t.knob(0, 0.05, 0.02, [[0.05, 0], [0.05, 0.05], [0, 0.055]], STEEL, 9); t.bar([-0.12, 0.1, -0.03], [0.12, 0.1, -0.03], 0.014, BLACK, 6); for (const e of [-0.11, 0.11]) t.pot(e, 0.06, -0.03, [[0.03, 0], [0.03, 0.03], [0.016, 0.05]], BLACK, 7);
    // a sill under each window, and a radiator between two of them
    for (const x of [-5.8, -2.9, 0, 2.9, 5.8]) fit(g, [x, WING, 36.72], 0).box(0, 0.93, 0.1, 2.3, 0.03, 0.12, GREY); for (const x of [-1.45, 1.45]) { const r = fit(g, [x, WING, 36.836], 0); for (let i = 0; i < 6; i++) r.box(-0.2 + i * 0.08, 0.12, 0, 0.055, 0.6, 0.1, WHITE); r.bar([-0.3, 0.17, 0.05], [0.3, 0.17, 0.05], 0.014, GREY, 5); }
  });
}

/** Where the ship is steered from. `floor` and `top` are the wheelhouse's own. */
export function steering(k: Kit, floor: number, top: number) {
  instead(k, () => {
    const P = "shipPaint" as const; k.box("enamel", 0, floor, 39.4, 1.3, 1.02, 0.6, { tint: SEA_GREEN, bevel: 0.03 }); k.cyl(P, 0, floor + 0.72, 39.7, 0.05, 0.05, 0.12, 10, { pitch: Math.PI / 2, solid: false, tint: GREY }); k.cyl(P, 0, floor + 0.72, 39.8, 0.25, 0.25, 0.04, 20, { pitch: Math.PI / 2, solid: false, tint: BUFF }); k.cyl(P, 0, floor + 0.72, 39.835, 0.19, 0.19, 0.012, 20, { pitch: Math.PI / 2, solid: false, tint: 0x23282b });
    for (const s of [1, -1]) { k.box("enamel", s * 3.4, floor, 39.4, 2.2, 1.05, 0.7, { tint: SEA_GREEN, bevel: 0.03 }); for (let i = 0; i < 6; i++) k.box(i % 3 ? "lampTeal" : "lampAmber", s * 3.4 - 0.85 + i * 0.34, floor + 1.05, 39.45, 0.2, 0.02, 0.22, { solid: false, bevel: 0 }); }
    k.box("woodLight", -4.6, floor, 43.1, 2.6, 0.95, 1, { tint: 0xc8ae8c });
  }, (g) => {
    const f = fit(g, [0, floor, 39.7], 0), v = 0.74, d = 0.17; f.box(0, 0, -0.57, 1.22, 0.1, 0.54, DARK); f.box(0, 0.1, -0.6, 1.3, 0.92, 0.6, SEA_GREEN); f.back(0, 0.1, -0.6, 1.3, 0.92, SEA_GREEN); f.back(0, 1, -0.62, 1.36, 0.035, OAK, "paint"); f.flat(0, 0.14, 0.004, 1.16, 0.84, shade(SEA_GREEN, 0.8)); f.box(0, 1.0, -0.62, 1.36, 0.035, 0.64, OAK, "paint");
    // the wheel, spokes and all
    f.knob(0, v, 0, [[0.09, 0], [0.08, 0.06], [0.05, 0.07], [0.05, 0.13], [0.085, 0.14], [0.085, 0.2], [0.04, 0.22], [0, 0.225]], BRASS, 10); ring(g, f.at(0, v, d), [1, 0, 0], [0, 1, 0], 0.29, 0.028, OAK, 16, 6); ring(g, f.at(0, v, d + 0.028), [1, 0, 0], [0, 1, 0], 0.29, 0.006, BRASS, 16, 3);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.13, c = Math.cos(a), s = Math.sin(a), p = (r: number) => f.at(c * r, v + s * r, d); limb(g, "paint", [0.06, 0.16, 0.29, 0.33, 0.38, 0.43].map(p), (t) => [0.016, 0.022, 0.014, 0.013, 0.021, 0.012][Math.round(t * 5)]!, 5, { solid: false, soup: false, crease: -0.5, cap: false, tint: OAK }); }
    // compass, the engine lever, and a rail to hang on to
    f.pot(0, 1.03, -0.3, [[0.17, 0], [0.16, 0.05], [0.13, 0.09], [0.125, 0.075]], BRASS, 14); f.pot(0, 1.03, -0.3, [[0.128, 0.07], [0, 0.075]], 0xe8e4d4, 14); f.face([[-0.012, 1.108, -0.3], [0.012, 1.108, -0.3], [0, 1.108, -0.4]], [0, 1, 0], RED, "paint"); f.face([[0.012, 1.108, -0.3], [-0.012, 1.108, -0.3], [0, 1.108, -0.2]], [0, 1, 0], BLACK, "paint");
    f.box(0.45, 1.03, -0.4, 0.12, 0.05, 0.24, BLACK, "paint"); for (const [u, a] of [[0.425, 0.07], [0.475, 0.02]] as const) { f.bar([u, 1.06, -0.28], [u, 1.2, -0.28 - a], 0.009, STEEL, 5); f.pot(u, 1.19, -0.28 - a, [[0.01, 0], [0.024, 0.015], [0.022, 0.04], [0, 0.05]], RED, 7); } gauge(f, -0.45, 0.66, 0.004, 0.1, 1.7, BRASS); gauge(f, 0.47, 0.66, 0.004, 0.08, 0.6, BRASS);
    for (const s of [1, -1]) {
      const l = luck([s * 3.4, floor, 39.4]), q = fit(g, [s * 3.4, floor, 39.75], 0); desk(q, l, 2.2, 1.05, 0.7, 0);
      // a radar tube in the middle, tilted at whoever stands there, and a little lit chart each side of it
      const y = 1.0, z = -0.3; q.pot(0, y - 0.02, z, [[0.24, 0], [0.24, 0.07], [0.2, 0.08], [0.185, 0.05]], DARK, 16); q.pot(0, y - 0.02, z, [[0.19, 0.05], [0, 0.052]], GLASS, 16); q.face([[0, y + 0.036, z], [0.165, y + 0.036, z - 0.07], [0.15, y + 0.036, z - 0.095]], [0, 1, 0], 0xffffff, "lampTeal"); for (let i = 0; i < 9; i++) { const a = l(0, 6.28), d = l(0.05, 0.16), s = l(0.006, 0.014), x = Math.cos(a) * d, w = z + Math.sin(a) * d; q.face([[x - s, y + 0.036, w + s], [x + s, y + 0.036, w + s], [x + s, y + 0.036, w - s], [x - s, y + 0.036, w - s]], [0, 1, 0], 0xffffff, "lampTeal"); }
      for (const e of [-0.72, 0.72]) { q.box(e, y - 0.02, z - 0.16, 0.44, 0.05, 0.3, DARK); q.face([[e - 0.18, y + 0.034, z + 0.1], [e + 0.18, y + 0.034, z + 0.1], [e + 0.18, y + 0.034, z - 0.12], [e - 0.18, y + 0.034, z - 0.12]], [0, 1, 0], GLASS, "paint"); for (let j = 0; j < 5; j++) { const a = e - 0.15 + l(0, 0.1), b = a + l(0.06, 0.19), w = z + 0.075 - j * 0.04; q.face([[a, y + 0.038, w], [b, y + 0.038, w], [b, y + 0.038, w - 0.014], [a, y + 0.038, w - 0.014]], [0, 1, 0], 0xffffff, e > 0 ? "lampTeal" : "lampAmber"); } }
      if (s > 0) mug(g, q.at(0.98, 1.05, -0.6), l);
    }
    // the chart table: shallow drawers, a chart under a lamp, and dividers walking home
    const c = fit(g, [-4.6, floor, 42.6], Math.PI), W = 0xc8ae8c, L = luck([-4.6, floor, 43]); c.box(0, 0, -0.94, 2.44, 0.08, 0.88, DARK); c.box(0, 0.08, -0.98, 2.54, 0.83, 0.96, shade(W, 0.8), "woodLight"); c.box(0, 0.91, -1, 2.6, 0.04, 1, W, "woodLight");
    for (const u of [-0.63, 0.63]) for (let j = 0; j < 5; j++) { c.box(u, 0.12 + j * 0.155, -0.02, 1.2, 0.143, 0.018 + (j === 2 && u > 0 ? 0.03 : 0), shade(W, L(0.88, 1)), "woodLight"); for (const e of [-0.3, 0.3]) c.box(u + e, 0.175 + j * 0.155, 0, 0.12, 0.025, 0.026 + (j === 2 && u > 0 ? 0.03 : 0), BRASS, "paint"); }
    const lay = (u0: number, u1: number, d0: number, d1: number, y: number, tint: number) => c.face([[u0, y, d1], [u1, y, d1], [u1, y, d0], [u0, y, d0]], [0, 1, 0], tint, "paint"); lay(-0.1, 0.95, -0.86, -0.12, 0.953, PAPER); lay(-0.04, 0.89, -0.8, -0.18, 0.955, 0xb4ccd0);
    for (const [q, m] of [[[[0.5, -0.18], [0.89, -0.18], [0.89, -0.5], [0.72, -0.42]], 0xd8c690], [[[-0.04, -0.62], [0.16, -0.7], [0.22, -0.8], [-0.04, -0.8]], 0xd8c690], [[[0.34, -0.5], [0.46, -0.52], [0.42, -0.62], [0.36, -0.6]], 0xd8c690]] as [number[][], number][]) c.face(q.map((p): V3 => [p[0]!, 0.957, p[1]!]), [0, 1, 0], m, "paint");
    c.bar([0.02, 0.962, -0.3], [0.7, 0.962, -0.74], 0.003, RED, 3); c.bar([0.3, 0.963, -0.44], [0.36, 1.06, -0.5], 0.005, BRASS, 3); c.bar([0.42, 0.963, -0.55], [0.36, 1.06, -0.5], 0.005, BRASS, 3); c.box(-0.6, 0.95, -0.2, 0.5, 0.004, 0.05, YELLOW, "paint"); sheets(g, L, c.at(-0.75, 0.95, -0.55), 2); for (let i = 0; i < 3; i++) c.bar([-1.15, 0.985 + (i === 2 ? 0.05 : 0), -0.92 + i * 0.07 - (i === 2 ? 0.105 : 0)], [-0.3, 0.985 + (i === 2 ? 0.05 : 0), -0.92 + i * 0.07 - (i === 2 ? 0.105 : 0)], 0.032, PAPER, 7);
  });
  seen(k, (g) => {
    // back wall: a clock, a glass that says rain, keys, the watch list and a coat
    const b = fit(g, [0, floor, 43.8], Math.PI), l = luck([0, floor, 43.8]); gauge(b, -1.6, 1.85, 0, 0.16, 2, BRASS); gauge(b, -2.05, 1.85, 0, 0.13, -0.3, BRASS); b.word("RAIN", -2.05, 1.58, 0.06, DARK); pinned(b, l, -2.8, 1.35, 0.42, 0.56); pinned(b, l, -3.3, 1.5, 0.21, 0.3, 0xe8d890, RED);
    b.box(1.55, 1.35, 0, 0.6, 0.5, 0.07, OAK, "paint"); b.flat(1.55, 1.39, 0.072, 0.52, 0.42, 0x3a3028, "paint"); for (let i = 0; i < 8; i++) if (i !== 5) { const u = 1.37 + (i % 4) * 0.12, v = i < 4 ? 1.7 : 1.52; b.box(u, v - 0.06, 0.073, 0.014, 0.08, 0.006, BRASS, "paint"); b.box(u, v - 0.12, 0.073, 0.035, 0.05, 0.006, l.pick([RED, YELLOW, 0x3a5a8a]), "paint"); }
    // skirting where the walls meet the deck, frames round the ways out, and a sill the length of the windows
    for (const [a, e] of [[-6.2, -0.92], [0.92, 6.2]] as const) b.box((a + e) / 2, 0, 0, e - a, 0.1, 0.02, DARK); for (const s of [1, -1]) for (const d of [0, 0.22]) { const w = fit(g, [s * (d ? 6.4 : 6.2), floor, 38.1], (d ? s : -s) * Math.PI / 2); trim(w, 0, 0, 0, 1.5, 2.1, 0.08, 0.03, SEA_GREEN, false); } trim(b, 0, 0, 0, 1.7, 2, 0.08, 0.03, SEA_GREEN, false); trim(fit(g, [0, floor, 44], 0), 0, 0, 0, 1.7, 2, 0.08, 0.03, SEA_GREEN, false);
    const w = fit(g, [0, floor, 37.016], 0); w.box(0, 0.71, 0, 12.4, 0.045, 0.12, GREY); w.bar([-6, 0.62, 0.09], [6, 0.62, 0.09], 0.018, BRASS, 6); for (const u of [-5.9, -3.75, -1.25, 1.25, 3.75, 5.9]) w.box(u, 0.6, 0, 0.03, 0.04, 0.09, BRASS, "paint"); for (const u of [-3.75, -1.25, 1.25, 3.75]) w.box(u, 0.755, 0, 0.3, 1.4, 0.03, GREY);
    // beams across the ceiling, and what the lamps hang from
    const c = fit(g, [0, top, 40.4], 0); for (const d of [-2.2, -0.7, 2.2]) c.box(0, -0.13, d, 12.4, 0.11, 0.07, 0xaebac0); for (const u of [-3.4, 3.4]) c.box(u, -0.045, 0.85, 1.5, 0.03, 0.3, GREY);
  });
}

/** Swaps one surface for another in the picture, and leaves the light as it was baked. */
export const redone = (k: Kit, make: (g: Kit, s: "enamel" | "paint" | "shipPaint") => void, s: "paint" | "shipPaint" = "paint") => instead(k, () => make(k, "enamel"), (g) => make(g, s));
