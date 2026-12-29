import type { Kit, LooseKind } from "../../kit";
import { bell, duck } from "../../parts/bells";
import { LOOSE, loose } from "../../parts/loose";
import { paint, pole, prism, type V2, type V3 } from "../../parts/forms";
import { limb, mix, rgb, stick } from "../../parts/mesh";
import { billows, blend, luck, near, seen, stain, turned, type Luck } from "../../parts/hand";
import { write } from "../../parts/odds";
import { cabinet } from "./cabinets";
import { hoops, strength } from "./games";
import { kioskFace, trim } from "./wagons";
import { bunch, can, coconut, floss, globes, notice, prize, shade, sweets } from "./toys";
import { bulbs, pendant } from "../../parts/inside";
import { cull } from "./afar";
import { CREAM, MUSTARD, NAVY, RED, TEAL, lampRow } from "./rides";
import { flat, instead, lathe, placed, tube } from "./quick";

/** What lines the midway, and what the showmen sleep in. All of them stand at `x,z` and look along +z until turned. */
const show = { solid: false, bevel: 0 } as const, GOLD = 0xe0b04a, TAU = Math.PI * 2;
export type Game = "ducks" | "coconuts" | "sweets" | "teddies" | "cans";

export function balloons(k: Kit, p: V3, n = 9, up = 2.3) { instead(k, () => { for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.12 + Math.sqrt(i) * 0.2, q: V3 = [p[0] + Math.cos(a) * r, p[1] + up + 0.5 - r * 0.5 + (i % 3) * 0.2, p[2] + Math.sin(a) * r]; k.pick([RED, MUSTARD, TEAL, CREAM, 0xc86a9a]); k.cable(p, [q[0], q[1] - 0.19, q[2]], 0.02, 0.004); } }, (g) => bunch(g, p, n, up)); }
/** A cord with some give in it, three-sided because it's thinner than a finger. Hangs where `k.cable` hangs. */
export function cord(g: Kit, a: V3, b: V3, sag: number, r: number, tint = 0xffffff) { const at = (t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t) - 4 * t * (1 - t) * sag, mix(a[2], b[2], t)], n = Math.max(2, Math.min(10, Math.ceil(Math.sqrt(sag / 0.012)))); tube(g, "rubber", Array.from({ length: n + 1 }, (_, i) => at(i / n)), () => r * 1.25, 3, { tint }); return at; }
/** Builds with every rope three-sided and only as many pieces long as its sag needs. */
export function roped(k: Kit, make: () => void, to = (b: V3) => b) { const { cable } = k; k.cable = (a, b, sag, r = 0.012) => { let at!: (t: number) => V3; instead(k, () => void cable.call(k, a, b, sag, r), (g) => { at = cord(g, a, to(b), sag, r); }); return at; }; try { make(); } finally { k.cable = cable; } }
/** Little flags on a string. The wind has had one or two. `from` is where the string is seen to start, if that isn't `a`. */
export function bunting(k: Kit, a: V3, b: V3, sag = 0.5, tints = [RED, CREAM, TEAL, MUSTARD], from = a) { const L0 = Math.hypot(b[0] - a[0], b[2] - a[2]); instead(k, () => { const at = k.cable(a, b, sag, 0.008), L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L / 0.42); for (let i = 1; i < n; i++) { const p = at((i - 0.32) / n), q = at((i + 0.32) / n), m = at(i / n), f: V3[] = [p, [m[0], m[1] - 0.36, m[2]], q]; flat(k, "cloth", f, tints[i % tints.length]!, false); } }, (g) => {
    const at = cord(g, from, b, sag, 0.008), n = Math.round(L0 / 0.42), l = luck(a, 31), sx = -(b[2] - a[2]) / L0, sz = (b[0] - a[0]) / L0;
    for (let i = 1; i < n; i++) { if (l.one(16)) continue; const p = at((i - 0.32) / n), q = at((i + 0.32) / n), m = at(i / n), blow = l(-0.09, 0.09), curl = l(-0.04, 0.04), long = l(0.33, 0.38), tint = near(l, tints[i % tints.length]!, 0.13), low: V3 = [m[0] + sx * blow, m[1] - long, m[2] + sz * blow], half = (e: V3, w: number): V3 => [mix(e[0], low[0], 0.5) + sx * w, mix(e[1], low[1], 0.5), mix(e[2], low[2], 0.5) + sz * w], u = half(p, curl), v = half(q, curl); billows(g, () => { flat(g, "cloth", [p, u, v, q], tint, false); flat(g, "cloth", [u, low, v], blend(tint, 0x30201c, 0.1), false); }); }
  }); }
/** Bulbs on a sagging wire, in the places `bulbs` puts them. */
export function festoon(k: Kit, a: V3, b: V3, n = 14, sag = 0.4, power = 7) { instead(k, () => void bulbs(k, a, b, n, sag, power), (g) => { const at = cord(g, a, b, sag, 0.008), l = luck(a, 32); for (let i = 1; i < n; i++) { const q = at(i / n), p: V3 = [q[0], q[1] - 0.125, q[2]]; lathe(g, "rubber", p, [[0.024, 0.02], [0.022, 0.09], [0, 0.125]], { seg: 4, tint: 0x9a9088 }); lathe(g, "lampWarm", p, [[0, -0.05], [0.036, -0.022], [0.038, 0.004], [0.02, 0.032]], { seg: 5, yaw: l(0, 1) }); } }); }

/** A stall you can stand in and shoot out of: counter in front, a way in at the back, boards on top to run along at 2.95. `w` wide, 2.8 deep, its front at z 0. */
export function booth(k: Kit, x: number, z: number, yaw: number, w: number, game: Game, tints: [number, number]) {
  placed(k, [x, 0, z], yaw, () => {
    const h = w / 2, D = 2.8, [c1, c2] = tints, TOP = 2.95; k.slab("woodLight", -h, h, 0, 0.06, -D, 0, { bevel: 0, tint: 0xc8b090, draw: { min: [0.003, 0, 0.003], max: [-0.003, 0, 0] } });
    for (const e of [-1, 1]) { k.slab("siding", e > 0 ? h - 0.1 : -h, e > 0 ? h : -h + 0.1, 0, TOP - 0.1, -D, -0.7, { bevel: 0, tint: c1 }); k.box("paint", e * (h - 0.06), 0, -0.06, 0.12, TOP - 0.1, 0.12, { bevel: 0.01, tint: GOLD }); }
    // the back, with the way in at one end
    k.slab("siding", -h, h - 1.65, 0, TOP - 0.1, -D, -D + 0.1, { bevel: 0, tint: c1 }); k.slab("siding", h - 1.65, h, 2.15, TOP - 0.1, -D, -D + 0.1, { bevel: 0, tint: c1 }); k.slab("siding", h - 0.3, h, 0, 2.15, -D, -D + 0.1, { bevel: 0, tint: c1 });
    // and the side the public never sees: corner posts, a painted band, spare boards, the wiring
    for (const e of [-1, 1]) k.box("paint", e * (h - 0.03), 0, -D - 0.01, 0.14, TOP - 0.12, 0.14, { ...show, tint: c2, draw: { min: [-0.004, 0, 0], max: [0.004, 0, 0] } }); k.slab("paint", -h, h - 1.65, 1.02, 1.3, -D - 0.03, -D, { ...show, tint: c2, draw: { min: [0.004, 0, 0] } }); k.box("wood", -h + 0.75, 0, -D - 0.16, 0.9, 2.3, 0.06, { ...show, pitch: 0.09, tint: 0xb8a080 }); instead(k, () => { k.box("panel", -h + 1.75, 1.45, -D - 0.06, 0.36, 0.5, 0.12, { ...show, tint: 0x8a9298 }); k.cable([-h + 1.75, 1.45, -D - 0.06], [-h + 1.4, 0.02, -D - 0.5], 0.1, 0.014); }, (g) => wiring(g, [-h + 1.75, 1.45, -D], luck([w, 1, 0], 33)));
    // the counter, striped below
    k.slab("wood", -h, h, 0, 0.88, -0.62, -0.02, { bevel: 0, tint: 0xb09878, draw: { min: [0.006, 0, 0], max: [-0.006, 0, 0] } }); k.slab("woodLight", -h - 0.05, h + 0.05, 0.88, 0.95, -0.7, 0.06, { bevel: 0.02, tint: 0xe0c8a0 }); const n = Math.round(w / 0.42), p = w / n; stain(k, () => { for (let i = 0; i < n; i++) k.slab("paint", -h + p * i, -h + p * (i + 1), 0.06, 0.86, -0.02, 0.005, { ...show, tint: i % 2 ? c1 : c2 }); }, ([x, y]) => (y > 0.5 ? 1 : 0.62 + 0.18 * Math.sin(x * 9)));
    // boards on top, and the painted front with its lamps
    k.slab("siding", -h - 0.1, h + 0.1, TOP - 0.12, TOP, -D - 0.1, 0.12, { bevel: 0.01, tint: 0xb8a890 }); for (let i = 1; i < 9; i++) k.slab("rubber", -h - 0.1, h + 0.1, TOP, TOP + 0.004, -D - 0.1 + i * 0.335, -D - 0.09 + i * 0.335, show); k.slab("paint", -h - 0.08, h + 0.08, TOP - 0.42, TOP + 0.02, 0.12, 0.18, { ...show, tint: c1 });
    for (let i = 0; i < n; i++) { const a = -h - 0.08 + ((w + 0.16) * i) / n, b = a + (w + 0.16) / n, y = TOP - 0.42; flat(k, "paint", [[a, y, 0.18], [(a + b) / 2, y - 0.2, 0.18], [b, y, 0.18]], i % 2 ? c1 : c2, false); } lampRow(k, [-h, TOP - 0.05, 0.22], [h, TOP - 0.05, 0.22], 0.45); instead(k, () => pendant(k, 0, TOP - 0.12, -1.3, 0.12, 9, c1), (g) => shade(g, 0, TOP - 0.12, -1.3, 0.12, 0.27, c1, luck([0, 2, 0], 37))); k.lamp([0, 2.1, 1.4], 0xffc070, 13, 8);
    // prizes on shelves at the back, clear of the way in
    const s0 = -h + 0.2, s1 = h - 1.9; for (const y of [1.2, 1.75]) { k.slab("woodLight", s0, s1, y, y + 0.04, -D + 0.1, -D + 0.42, { ...show, tint: 0xd8c0a0 }); } const put = (gap: number, f: (u: number, i: number) => void) => { let i = 0; for (let u = s0 + 0.22; u < s1; u += gap) f(u, i++); };
    instead(k, () => {
    if (game === "ducks") { k.slab("paint", -h + 0.2, h - 0.4, 0.95, 1.06, -0.62, -0.1, { bevel: 0.02, tint: 0x3a7a9a }); for (let u = -h + 0.45; u < h - 0.5; u += 0.42) duck(k, [u, 1.05, -0.36 + Math.sin(u * 4) * 0.1], u * 2); }
    if (game === "coconuts") for (const u of [-1.3, -0.5, 0.3]) { pole(k, paint("paint", c2), [u, 0.06, -1.9], [u, 1.02, -1.9], 0.035); k.cyl("paint", u, 1.0, -1.9, 0.05, 0.13, 0.09, 10, { solid: false, tint: c1 }); }
    if (game === "cans") { for (const y of [1.24, 1.79]) for (const u of [-1.5, -0.7, 0.1]) for (const [a, b] of [[-0.12, 0], [0, 0], [0.12, 0], [-0.06, 0.16], [0.06, 0.16], [0, 0.32]] as V2[]) k.cyl("zinc", u + a, y + b, -D + 0.28, 0.05, 0.05, 0.15, 8, { solid: false, tint: a ? 0xe8e8e8 : RED }); }
    if (game === "sweets") { for (const y of [1.24, 1.79]) put(0.26, (u, i) => { k.cyl("glass", u, y, -D + 0.28, 0.085, 0.085, 0.24, 9, { solid: false, tint: [0xe86a9a, 0xf0c040, 0x7ac0a0, 0xe05a3a][i % 4]! }); k.cyl("paint", u, y + 0.24, -D + 0.28, 0.07, 0.06, 0.05, 9, { solid: false, tint: RED }); }); for (const u of [-1.2, -0.75, 1.1]) { pole(k, paint("woodLight"), [u, 0.95, -0.2], [u, 1.25, -0.2], 0.012); } }
    }, (g) => cull(g, () => wares(g, game, h, D, s0, s1, c1, c2, luck([0, 1, 0], 34)), (_x, _y, nz, _u, _v, z) => nz < -0.45 && z < -D + 0.45));
    seen(k, (g) => trade(g, game, h, D, c1, c2, luck([0, 1, 0], 35)));
    // sacks of prizes on the floor behind
    k.sack("cloth", -h + 0.6, 0.06, -D + 0.5, 0.7, 0.45, 0.5, 0.2, 0xc8b080); seen(k, (g) => { const l = luck([-h, 0, 0], 36); if (game !== "sweets" && game !== "cans") prize(g, [-h + 0.62, 0.44, -D + 0.52], l(-0.6, 0.6), 0.3, l); }); k.prop("cardboard_box_01", -h + 1.3, 0.06, -D + 0.4, 0.3);
  });
}

/** What's on the shelves and the counter, all of it a bit different. */
function wares(g: Kit, game: Game, h: number, D: number, s0: number, s1: number, c1: number, c2: number, l: Luck) {
  const row = (gap: number, f: (u: number) => void) => { for (let u = s0 + 0.22; u < s1; u += gap) f(u); }, back = -D + 0.27, ring = (x: number, y: number, z: number, r0: number, r1: number, tint: number) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, b = ((i + 1) / 9) * TAU, P = (t: number, r: number): V3 => [x + Math.cos(t) * r * 1.15, y, z + Math.sin(t) * r]; flat(g, "enamel", [P(b, r0), P(b, r1), P(a, r1), P(a, r0)], tint, false); } };
  if (game === "teddies" || game === "ducks" || game === "coconuts") for (const y of [1.24, 1.79]) row(0.42, (u) => { if (l.one(13)) return notice(g, [u, y + 0.09, back], 0, ["WON"], 0.07, 0xf0e4c8, 0xa83028, { l, tilt: 0.1 }); prize(g, [u + l(-0.03, 0.03), y, back], l(-0.4, 0.4), l(0.27, 0.31), l); });
  if (game === "ducks") {
    // a tin bath with water in it, and rods to fish with
    const x0 = -h + 0.2, x1 = h - 0.4, zinc = 0x6f8f9c; for (const [a, b, c, d] of [[x0, x1, -0.62, -0.585], [x0, x1, -0.135, -0.1], [x0, x0 + 0.035, -0.585, -0.135], [x1 - 0.035, x1, -0.585, -0.135]] as const) g.slab("enamel", a, b, 0.95, 1.075, c, d, { ...show, bevel: 0.008, tint: zinc });
    flat(g, "enamel", [[x0 + 0.03, 1.047, -0.13], [x1 - 0.03, 1.047, -0.13], [x1 - 0.03, 1.047, -0.59], [x0 + 0.03, 1.047, -0.59]], 0x3f9cb4, false); for (let u = -h + 0.45, i = 1; u < h - 0.5; u += 0.42, i++) { const z = -0.36 + Math.sin(u * 4) * 0.1; ring(u, 1.049, z, 0.1, 0.112, 0xa8dce4); if (i % 2) ring(u, 1.0485, z, 0.135, 0.141, 0x6cc0d0); }
    for (const [u, a] of [[-h + 0.66, 0.25], [-h + 1.08, 0.12], [0.24, -0.3]] as V2[]) { const tip: V3 = [u + Math.sin(a) * 1.15, 1.42 + a * 0.2, -0.75]; tube(g, "woodLight", [[u, 0.99, 0.02], tip], (t) => mix(0.011, 0.005, t), 5, { cap: true, tint: 0xd8b070 }); tube(g, "rubber", [[u - 0.002, 1.0, 0.012], [u + Math.sin(a) * 0.1, 1.035, -0.055]], () => 0.014, 5, { tint: 0xb03028 }); tube(g, "zinc", [tip, [tip[0], tip[1] - 0.2, tip[2]], [tip[0] + 0.01, tip[1] - 0.217, tip[2]], [tip[0] + 0.025, tip[1] - 0.213, tip[2]], [tip[0] + 0.032, tip[1] - 0.19, tip[2]]], () => 0.003, 3); }
  }
  if (game === "coconuts") {
    for (const u of [-1.3, -0.5, 0.3]) { lathe(g, "paint", [u, 0.06, -1.9], [[0.13, 0], [0.12, 0.03], [0.04, 0.045]], { seg: 10, tint: 0x8a7a68 }); for (let i = 0; i < 6; i++) lathe(g, "paint", [u, 0.09 + i * 0.152, -1.9], [[0.036, 0], [0.036, 0.153]], { seg: 8, tint: i % 2 ? c1 : c2 }); lathe(g, "paint", [u, 0.99, -1.9], [[0.036, 0], [0.066, 0.03], [0.108, 0.1], [0.116, 0.1], [0.098, 0.09], [0, 0.05]], { seg: 12, tint: u < -1 ? near(l, 0xd8a038, 0.05) : 0xc23a30 }); const down = u === -0.5 && l.one(2), at: V3 = down ? [u + 0.34, 0.17, -1.72] : [u, 1.19, -1.9]; loose(g, { ...LOOSE.coconut, flies: 1.7 }, (q) => coconut(q, at, l)); }
    // wooden balls, three to a go
    const x = 1.1; g.box("wood", x, 0.95, -0.3, 0.52, 0.07, 0.32, { ...show, tint: 0x9a7448 }); flat(g, "wood", [[x - 0.24, 1.0225, -0.16], [x + 0.24, 1.0225, -0.16], [x + 0.24, 1.0225, -0.44], [x - 0.24, 1.0225, -0.44]], 0x4a3422, false); for (let i = 0; i < 9; i++) { const a = x - 0.17 + (i % 4) * 0.115 + (i > 7 ? 0.06 : 0), z = -0.24 - Math.floor((i % 8) / 4) * 0.115 - (i > 7 ? 0.055 : 0); ball(g, [a, 1.07 + (i > 7 ? 0.075 : 0), z], l); } ball(g, [x - 0.55, 0.998, -0.2], l);
  }
  if (game === "cans") { for (const y of [1.24, 1.79]) for (const u of [-1.5, -0.7, 0.1]) { const hit = y < 1.5 && u === -0.7; for (const [a, b] of hit ? ([[-0.12, 0], [0.12, 0], [-0.06, 0.16]] as V2[]).slice(0, 2) : ([[-0.12, 0], [0, 0], [0.12, 0], [-0.06, 0.15], [0.06, 0.15], [0, 0.3]] as V2[])) can(g, [u + a + l(-0.008, 0.008), y + b, back + l(-0.012, 0.012)], l, a ? l.pick([0xe8e0d0, 0xd8a030, 0x3f7f8a]) : 0xc23a30); if (hit) { can(g, [u - 0.02, y, back + 0.1], l, 0xe8e0d0, true); can(g, [u + 0.05, 0.06, -D + 0.9], l, 0xc23a30, true); } } for (let i = 0; i < 5; i++) ball(g, [0.75 + i * 0.11, 0.998, -0.3 + l(-0.03, 0.03)], l); }
  if (game === "sweets") {
    const flavours = [0xe86a9a, 0xf0c040, 0x7ac0a0, 0xe05a3a, 0x8a5ab0, 0x5a3420]; let i = 0; for (const y of [1.24, 1.79]) row(0.23, (u) => { if (!l.one(14)) sweets(g, [u - 0.06, y, back + l(-0.03, 0.03)], l, flavours[i % 6]!); i++; });
    // floss stuck in a rack, and a pan that it came out of
    for (const u of [-1.2, -0.75, 1.1]) { lathe(g, "woodLight", [u, 0.95, -0.2], [[0.07, 0], [0.065, 0.03], [0.02, 0.034]], { seg: 9, tint: 0xc8a070 }); loose(g, FLOSS, (q) => floss(q, [u, 0.955, -0.2], l)); }
    lathe(g, "enamel", [0.2, 0.95, -0.34], [[0.16, 0], [0.17, 0.05], [0.27, 0.16], [0.285, 0.165], [0.27, 0.15], [0.12, 0.075], [0.07, 0.08], [0.06, 0.15], [0, 0.165]], { seg: 16, tint: (u, j) => (j > 3 && j < 6 ? [0.75, 0.34, 0.48] : [0.42 + 0.14 * Math.sin(u * 12.6), 0.42 + 0.14 * Math.sin(u * 12.6), 0.44]) });
  }
}
/** Spun sugar has nothing in it to stop anything: it goes to wisps. */
const FLOSS: LooseKind = { does: "bursts", bits: [{ n: 9, size: 0.05, hex: 0xf4b0cc, cloth: true }], dust: { n: 9, hex: 0xf8c8dc }, off: ["hit_cloth", 0.4, 1.4] };
const ball = (g: Kit, at: V3, l: Luck) => loose(g, "ball", (q) => shyBall(q, at, l));
/** A wooden ball with a stripe somebody put on by hand. 40 triangles. */
function shyBall(g: Kit, at: V3, l: Luck) { const c = rgb(l.pick([0xc8402f, 0x2f7f88, 0xe0a83a, 0xe8dcc0])), w = rgb(near(l, 0xc89a60, 0.12)); lathe(g, "paint", at, [[0, -0.048], [0.034, -0.034], [0.048, 0], [0.034, 0.034], [0, 0.048]], { seg: 7, yaw: l(0, 6), pitch: l(-1, 1), roll: l(-1, 1), tint: (_, j) => (j === 2 ? c : w) }); }
/** Prices, rules, and what somebody left on the counter. */
function trade(g: Kit, game: Game, h: number, D: number, c1: number, c2: number, l: Luck) {
  const words: Record<Game, readonly string[]> = { ducks: ["3 GOES 1", "ALL WIN*"], coconuts: ["3 BALLS 1", "NO LOBBING"], sweets: ["FLOSS 2", "TEETH EXTRA"], teddies: ["3 GOES 1"], cans: ["5 BALLS 1", "NO SCOPES"] };
  notice(g, [l(-0.35, 0.35), 0.5, 0.004], 0, words[game].map((q) => q.replace("*", "")), 0.095, 0xf2e6c6, 0x2a2026, { l, tilt: l(-0.035, 0.035), border: c1 });
  // rules on the wall by the way in, and brackets under the shelves
  notice(g, [h - 0.103, 1.62, -1.5], -Math.PI / 2, l.pick([["NO", "REFUNDS"], ["LOOK", "NO HANDS"], ["PAY", "FIRST"]] as const), 0.075, 0x3a5a4a, 0xf0e8d0, { l, border: 0xb08a50 });
  for (const y of [1.2, 1.75]) for (const u of [-h + 0.35, (-h + h - 1.9 + 0.2) / 2, h - 2.05]) flat(g, "wood", [[u, y, -D + 0.38], [u, y, -D + 0.1], [u, y - 0.2, -D + 0.1]], 0x7a5a3c, false), flat(g, "wood", [[u, y - 0.2, -D + 0.1], [u, y, -D + 0.1], [u, y, -D + 0.38]], 0x7a5a3c, false);
  // a tin for the takings
  const x = h - 0.36, t = turned([x, 0.95, -0.42], l(-0.3, 0.3)); g.box("enamel", x, 0.95, -0.42, 0.2, 0.09, 0.14, { ...show, bevel: 0.006, yaw: 0.1, tint: 0x3f5a48 }); for (let i = 0; i < 5; i++) lathe(g, "enamel", t.put([-0.16 + l(-0.05, 0.05), 0, l(-0.06, 0.1)]), [[0.013, 0], [0.013, 0.003], [0, 0.0035]], { seg: 7, tint: i % 2 ? 0xc8964a : 0xb8b8b4 });
}
/** The box the electric comes into: a door that doesn't shut, a switch, a warning, and more plugs than there ought to be. */
function wiring(g: Kit, [x, y, z]: V3, l: Luck) {
  g.box("enamel", x, y, z - 0.055, 0.36, 0.5, 0.11, { ...show, bevel: 0.012, tint: 0x7a868c }); const f = z - 0.1125; flat(g, "rubber", [[x + 0.15, y + 0.04, f], [x - 0.15, y + 0.04, f], [x - 0.15, y + 0.46, f], [x + 0.15, y + 0.46, f]], 0x4a5054, false); g.box("enamel", x, y + 0.05, f - 0.008, 0.28, 0.4, 0.014, { ...show, bevel: 0.004, tint: 0x8a969c });
  const t = f - 0.0165; flat(g, "enamel", [[x + 0.075, y + 0.25, t], [x - 0.075, y + 0.25, t], [x, y + 0.385, t]], 0xe8b830, false); flat(g, "enamel", [[x + 0.012, y + 0.335, t - 0.001], [x + 0.02, y + 0.3, t - 0.001], [x - 0.004, y + 0.305, t - 0.001], [x + 0.004, y + 0.262, t - 0.001], [x - 0.02, y + 0.317, t - 0.001], [x + 0.002, y + 0.315, t - 0.001]].slice(0, 3) as V3[], 0x1a1616, false); flat(g, "enamel", [[x + 0.012, y + 0.312, t - 0.001], [x + 0.002, y + 0.262, t - 0.001], [x - 0.02, y + 0.318, t - 0.001]], 0x1a1616, false); write(g, l.pick(["BZZT", "HOT", "NO"]), [x, y + 0.2, t], [-1, 0, 0], [0, 1, 0], 0.05, 0x2a2426, { middle: true, l });
  g.box("rubber", x - 0.2, y + 0.24, z - 0.06, 0.035, 0.1, 0.05, { ...show, tint: 0x3a3436 }); stick(g, "enamel", [x - 0.215, y + 0.3, z - 0.06], [x - 0.26, y + 0.35, z - 0.06], 0.018, 0.018, 0xc83028);
  for (const [i, u] of [-0.09, 0.02, 0.1].entries()) { const a: V3 = [x + u, y + 0.01, z - 0.06], b: V3 = [x - 0.35 + i * 0.16 + l(-0.05, 0.05), 0.018, z - 0.5 + i * 0.06]; lathe(g, "rubber", [a[0], a[1] - 0.05, a[2]], [[0.012, 0], [0.021, 0.02], [0.021, 0.055]], { seg: 6, tint: 0x6a6464 }); tube(g, "rubber", [[a[0], a[1] - 0.04, a[2]], [a[0], y * 0.55, a[2] - 0.02], [mix(a[0], b[0], 0.5), 0.2, z - 0.2], [b[0], 0.035, b[2] + 0.1], b], () => 0.011, 4, { tint: [0xffffff, 0xd87838, 0xffffff][i] }); }
}

const GNOME: LooseKind = { ...LOOSE.pot, bits: [{ n: 9, size: 0.07, hex: 0xe8dcc8 }, { n: 6, size: 0.05, hex: 0xb83028 }, { n: 6, size: 0.05, hex: 0x3a6a9a }], dust: { n: 6, hex: 0xe8dcc8 } };
/** An eight-sided stall with a counter all round, heaped with prizes, under a hat you can land on. */
export function hoopla(k: Kit, x: number, z: number, tints: [number, number]) {
  const at = (a: number, q: number, y: number): V3 => [x + Math.cos(a) * q, y, z + Math.sin(a) * q], N = 16, R = 1.75, [c1, c2] = tints; instead(k, () => { k.cyl("wood", x, 0, z, R, R, 0.9, 16, { tint: 0xc0a888 }); k.cyl("woodLight", x, 0.9, z, R + 0.08, R + 0.08, 0.07, 16, { tint: 0xe8d0a8 });
  for (let i = 0; i < N; i++) { const p = (i / N) * TAU, q = ((i + 1) / N) * TAU; flat(k, "paint", [at(p, R + 0.03, 0.03), at(p, R + 0.03, 0.88), at(q, R + 0.03, 0.88), at(q, R + 0.03, 0.03)], i % 2 ? c1 : c2, false); }
  k.cyl("siding", x, 0.9, z, 0.5, 0.42, 1.9, 8, { tint: c1 }); for (let i = 0; i < 9; i++) { const a = i * 0.698, tall = 0.12 + (i % 3) * 0.12, p = at(a, 1.05 + (i % 2) * 0.25, 0.97); k.box(i % 2 ? "paint" : "woodLight", p[0], p[1], p[2], 0.26, tall, 0.26, { ...show, yaw: a, tint: i % 2 ? c2 : 0xffffff }); if (i % 3 === 0) { k.prop("garden_gnome", p[0], p[1] + tall, p[2], -a + Math.PI / 2, 0.8); loose(k, GNOME, undefined, { prop: k.props.at(-1)!, size: [0.09, 0.48] }); } else if (i % 3 === 1) k.cyl("glass", p[0], p[1] + tall, p[2], 0.07, 0.05, 0.28, 8, { solid: false, tint: 0x6ab0a0 }); }
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (TAU / 4), p = at(a, R - 0.1, 0.95); k.cyl("paint", ...p, 0.05, 0.05, 1.85, 8, { tint: GOLD }); }
  const put = (r0: number, y0: number, r1: number, y1: number, both = true) => { for (let i = 0; i < N; i++) { const p = (i / N) * TAU, q = ((i + 1) / N) * TAU, f = r1 ? [at(p, r0, y0), at(p, r1, y1), at(q, r1, y1), at(q, r0, y0)] : [at(p, r0, y0), at(p, 0, y1), at(q, r0, y0)]; flat(k, "paint", f, i % 2 ? c1 : c2); if (both) flat(k, "paint", [...f].reverse(), 0xe8d8b8); } };
  put(2.15, 2.72, 0, 3.2); for (let i = 0; i < N; i++) { const p = (i / N) * TAU, q = ((i + 1) / N) * TAU; flat(k, "paint", [at(p, 2.16, 2.5), at(p, 2.16, 2.74), at(q, 2.16, 2.74), at(q, 2.16, 2.5)], i % 2 ? c2 : c1); k.box("lampWarm", ...at(p, 2.2, 2.44), 0.08, 0.08, 0.08, show); } }, (g) => placed(g, [x, 0, z], 0, () => hoops(g, c1, c2))); k.lamp([x, 2.2, z + 1.5], 0xffc070, 10, 7); k.lamp([x, 2.2, z - 1.5], 0xffc070, 10, 7);
}

/** Pay box: a hatch each way, a flat top at 2.7 and just room behind it for one. */
export function payBox(k: Kit, x: number, z: number) {
  k.box("siding", x, 0, z, 1.7, 2.6, 1.7, { tint: NAVY, bevel: 0.02 }); k.box("paint", x, 2.6, z, 2, 0.12, 2, { tint: CREAM, bevel: 0.03 }); instead(k, () => { for (const e of [-1, 1]) { k.box("winWarm", x, 1.1, z + e * 0.86, 0.9, 0.75, 0.02, show); k.box("paint", x, 1.02, z + e * 0.93, 1.1, 0.06, 0.24, { ...show, tint: GOLD }); for (const g of [-0.48, 0, 0.48]) k.box("paint", x + g, 1.1, z + e * 0.88, 0.05, 0.78, 0.04, { ...show, tint: GOLD }); k.box("paint", x, 1.88, z + e * 0.88, 1.1, 0.07, 0.05, { ...show, tint: GOLD }); lampRow(k, [x - 0.9, 2.56, z + e * 1.03], [x + 0.9, 2.56, z + e * 1.03], 0.36); lampRow(k, [x + e * 1.03, 2.56, z - 0.9], [x + e * 1.03, 2.56, z + 0.9], 0.36); for (const y of [0.12, 0.62]) k.box("paint", x + e * 0.86, y + 0.4, z, 0.02, 0.4, 1.3, { ...show, tint: y < 0.5 ? RED : MUSTARD }); k.lamp([x, 2, z + e * 2], 0xffc070, 8, 7); } }, (g) => { for (const e of [-1, 1]) { kioskFace(g, x, z, e); globes(g, [x - 0.9, 2.56, z + e * 1.03], [x + 0.9, 2.56, z + e * 1.03], 0.36, 0.045, [0, 0, e]); globes(g, [x + e * 1.03, 2.56, z - 0.9], [x + e * 1.03, 2.56, z + 0.9], 0.36, 0.045, [e, 0, 0]); } });
}

/** Try your strength: a tall board, a bell on top, and a hammer nobody's put away. Shoot the pad and the puck goes up it. */
export function striker(k: Kit, x: number, z: number, yaw: number) { placed(k, [x, 0, z], yaw, () => { k.box("woodLight", 0, 0, 0, 1.3, 0.18, 1.4, { bevel: 0.02, tint: RED }); bell(k, { at: [0, 5.5, -0.35], outline: [[0.24, 0], [0.17, 0.17], [0.02, 0.24]], m: paint("zinc", 0xf0c860), own: () => { k.dome("zinc", 0, 5.5, -0.35, 0.24, 1, 0xf0c860, false); const f = Array.from({ length: 20 }, (_, i): V3 => [Math.cos((i / 20) * TAU) * 0.24, 5.5, Math.sin((i / 20) * TAU) * 0.24 - 0.35]); k.poly("zinc", f, [0, -1, 0], f.map(([x, , z]): V2 => [x, z]), 0x9a7c3c, false, false); /* everybody sees it from underneath */ }, solid: false, pivot: 5.74, toll: "chapel", pitch: 1.3, weight: 0.5, most: 0.25, clapper: false }); instead(k, () => { k.cyl("rubber", 0, 0.18, 0.35, 0.2, 0.18, 0.12, 12, { solid: false }); k.box("siding", 0, 0.18, -0.45, 0.55, 5.4, 0.16, { bevel: 0.01, tint: CREAM }); for (let i = 0; i < 9; i++) k.box("paint", 0, 0.75 + i * 0.52, -0.36, 0.4, 0.24, 0.02, { ...show, tint: [TEAL, MUSTARD, RED][Math.floor(i / 3)]! }); k.box("zinc", 0, 0.3, -0.34, 0.05, 5.1, 0.03, show); }, (g) => strength(g, [TEAL, MUSTARD, RED], k.bells.length - 1)); instead(k, () => { for (const e of [-1, 1]) for (let y = 0.6; y < 5.6; y += 0.42) k.box("lampWarm", e * 0.31, y, -0.4, 0.07, 0.07, 0.07, show); pole(k, paint("woodLight"), [0.45, 0.22, 0.2], [0.75, 0.95, -0.35], 0.03); k.box("wood", 0.45, 0.19, 0.2, 0.18, 0.18, 0.32, { solid: false, tint: 0xc8a070, bevel: 0.02 }); }, () => {}); }); }

/** A showman's living wagon, 6 m long: carved and gilded, with a lantern roof you can lie on at 3.1. */
export function living(k: Kit, x: number, z: number, yaw: number, c1: number, c2: number) {
  placed(k, [x, 0, z], yaw, () => {
    const W = 1.12, L = 3, F = 0.78, E = 2.72; k.slab("siding", -W, W, F, E, -L, L, { bevel: 0, tint: c1 }); k.slab("paint", -W - 0.03, W + 0.03, F - 0.12, F + 0.04, -L - 0.03, L + 0.03, { ...show, tint: GOLD }); k.slab("paint", -W - 0.03, W + 0.03, F + 0.78, F + 0.84, -L - 0.03, L + 0.03, { ...show, tint: GOLD });
    // skirts down to the grass, so nobody is seen by their feet
    for (const e of [-1, 1]) { k.slab("wood", e > 0 ? W - 0.1 : -W + 0.04, e > 0 ? W - 0.04 : -W + 0.1, 0, F - 0.1, -L + 0.1, L - 0.1, { bevel: 0, tint: c2 }); k.slab("wood", -W + 0.1, W - 0.1, 0, F - 0.1, e > 0 ? L - 0.16 : -L + 0.1, e > 0 ? L - 0.1 : -L + 0.16, { bevel: 0, tint: c2 }); instead(k, () => { for (const w of [-1.9, 1.9]) { k.cyl("tyre", e > 0 ? W - 0.02 : -W - 0.16, 0.42, w, 0.42, 0.42, 0.18, 16, { solid: false, roll: -Math.PI / 2 }); k.cyl("paint", e > 0 ? W + 0.16 : -W - 0.19, 0.42, w, 0.24, 0.24, 0.03, 12, { solid: false, roll: -Math.PI / 2, tint: c2 }); } }, () => {}); }
    prism(k, paint("zinc", 0xd8dcd8), "z", -L - 0.12, L + 0.12, [[-W - 0.12, E], [-W * 0.55, E + 0.24], [W * 0.55, E + 0.24], [W + 0.12, E], [W + 0.12, E - 0.06], [-W - 0.12, E - 0.06]]); k.slab("siding", -W * 0.5, W * 0.5, E + 0.2, E + 0.4, -L + 0.4, L - 0.4, { bevel: 0.01, tint: c2 }); k.slab("zinc", -W * 0.56, W * 0.56, E + 0.4, E + 0.46, -L + 0.3, L - 0.3, { bevel: 0.015, tint: 0xe8ece8 });
    instead(k, () => { for (const e of [-1, 1]) { for (const u of [-1.7, 0, 1.7]) { k.box("winWarm", e * (W + 0.012), F + 0.95, u, 0.02, 0.72, 0.62, show); for (const g of [-1, 1]) k.box("enamel", e * (W + 0.03), F + 0.92, u + g * 0.46, 0.04, 0.78, 0.26, { ...show, tint: c2 }); for (const [y, h] of [[F + 0.88, 0.07], [F + 1.68, 0.09]] as V2[]) k.box("paint", e * (W + 0.05), y, u, 0.09, h, 1.24, { ...show, tint: GOLD }); k.box("paint", e * (W + 0.035), F + 0.95, u, 0.02, 0.72, 0.04, { ...show, tint: CREAM }); } for (const u of [-2.55, -0.86, 0.86, 2.55]) k.box("paint", e * (W + 0.015), F + 0.2, u, 0.02, 0.44, 1.0, { ...show, tint: c2 }); for (const u of [-2.55, -0.86, 0.86, 2.55]) { k.box("paint", e * (W + 0.03), F + 0.31, u, 0.02, 0.22, 0.22, { ...show, pitch: Math.PI / 4, tint: GOLD }); for (const g of [-0.3, 0.3]) k.box("paint", e * (W + 0.03), F + 0.37, u + g, 0.02, 0.1, 0.1, { ...show, pitch: Math.PI / 4, tint: c1 }); } }
    // the door at the end, steps, and a stovepipe
    k.box("wood", 0, F, L + 0.02, 0.8, 1.72, 0.05, { ...show, tint: c2 }); k.box("winWarm", 0, F + 1.05, L + 0.05, 0.4, 0.4, 0.02, show); for (let i = 0; i < 3; i++) k.box("wood", 0, 0, L + 0.28 + i * 0.26, 0.9, 0.6 - i * 0.2, 0.27, { bevel: 0.01, tint: 0xb89878 }); k.box("winWarm", 0, F + 0.95, -L - 0.02, 0.6, 0.7, 0.03, show); k.box("paint", 0, F + 0.87, -L - 0.04, 1.3, 0.08, 0.08, { ...show, tint: GOLD }); k.box("paint", 0, F + 1.65, -L - 0.04, 1.3, 0.09, 0.08, { ...show, tint: GOLD }); for (const g of [-1, 1]) k.box("enamel", g * 0.46, F + 0.93, -L - 0.03, 0.27, 0.74, 0.04, { ...show, tint: c2 }); k.box("paint", 0, F + 0.2, -L - 0.02, 1.7, 0.44, 0.03, { ...show, tint: c2 }); k.cyl("rubber", 0.45, E + 0.15, -1.9, 0.07, 0.07, 0.9, 8, { solid: false }); k.cyl("zinc", 0.45, E + 1.0, -1.9, 0.14, 0.03, 0.14, 8, { solid: false }); }, (g) => cull(g, () => trim(g, W, L, F, E, c1, c2), (nx, ny, nz, x, y, z) => (ny < -0.9 && y < 0.9) || (Math.abs(x) > W && Math.abs(z) < L && nx * x < -0.9 * Math.abs(x)) || (Math.abs(z) > L && Math.abs(x) < W && nz * z < -0.9 * Math.abs(z))));
  });
}

/** A cabinet of flashing lights that wants your money. Back at z 0. */
export function machine(k: Kit, x: number, z: number, yaw: number, i: number, dead = false) {
  placed(k, [x, 0, z], yaw, () => instead(k, () => { const c = [RED, NAVY, TEAL, MUSTARD, 0x7a3a6a][i % 5]!; k.slab("panel", -0.34, 0.34, 0, 1.7, 0, 0.62, { bevel: 0.03, tint: c }); k.slab("paint", -0.35, 0.35, 0.84, 0.92, 0.55, 0.86, { bevel: 0.02, tint: 0xd8d0c0 }); k.box((["winBlue", "neonRose", "lampTeal", "winWarm"] as const)[i % 4]!, 0, 1.02, 0.63, 0.5, 0.42, 0.02, show); k.box("lampAmber", 0, 1.5, 0.63, 0.56, 0.13, 0.02, show); k.box("zinc", 0, 0.3, 0.63, 0.3, 0.16, 0.03, show); }, (g) => cabinet(g, i, dead)));
}
/** Cable laid over the grass. */
export function cableRun(k: Kit, pts: V2[]) {
  instead(k, () => limb(k, "rubber", pts.map(([x, z]): V3 => [x, 0.02, z]), () => 0.025, 5, { solid: false, soup: false }), (g) => {
    const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))]!, line: V3[] = []; for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < 5; j++) { const t = j / 5, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); line.push([f(0) + Math.sin(line.length * 1.9) * 0.05, 0.012, f(1)]); } line.push([at(99)[0], 0.012, at(99)[1]]);
    for (const [o, tint] of [[0, 0xffffff], [0.045, 0xd87838]] as V2[]) tube(g, "rubber", line.map(([x, y, z], i) => [x + o + Math.sin(i * 1.3) * o * 0.6, y, z]), () => 0.016, 4, { tint });
  });
}
