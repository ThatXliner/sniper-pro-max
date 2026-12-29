import type { Kit, LooseKind, MapPlan, Opening, Post } from "../kit";
import type { SurfaceId } from "../surfaces";
import { lantern } from "../parts/bells";
import { instead } from "../parts/hand";
import { LOOSE, loose } from "../parts/loose";
import type { PropId } from "../props";

const SAILS = [0xe0a85a, 0x4f9d98, 0xefe6d2, 0x5a74ad, 0xd08f5c, 0x7fb8b0, 0xe9d7ae];
const WALLS: [SurfaceId, number][] = [["plaster", 0xffffff], ["ochre", 0xfff4e4], ["plaster", 0xf6ece4], ["blue", 0xffffff], ["plaster", 0xffeedd], ["clay", 0xf6dcc4], ["sandstone", 0xffffff]];
const SPICE = [0xd98e1f, 0xc9a227, 0x7a4a22, 0x557a2b, 0xe3c06a, 0x9c5a1e];

const JUG: LooseKind = { ...LOOSE.pot, bits: [{ n: 14, size: 0.07, hex: 0xd8d0c0 }, { n: 8, size: 0.035, hex: 0xb8ae9c }], dust: { n: 5, hex: 0xd8d0c0 } };
/** What stands about on the stalls and tables, how it goes when it's shot, and how big round and high it is. */
const WARES = {
  wicker_basket_01: [LOOSE.basket, 0.25, 0.18], brass_vase_03: [LOOSE.brass, 0.08, 0.36], jug_01: [JUG, 0.14, 0.3], antique_ceramic_vase_01: [JUG, 0.13, 0.44],
  rubber_duck_toy: [{ ...LOOSE.coconut, flies: 2.2, off: ["hit_cloth", 0.7, 1.3], land: ["hit_cloth", 0.5, 1.3] }, 0.12, 0.28],
} as const satisfies Partial<Record<PropId, readonly [LooseKind, r: number, high: number]>>;
/** The powder in the air goes by the colour of the heap, which is redder than its tint. */
const powder = (hex: number) => (((hex >> 16) & 255) << 16) | (Math.round(((hex >> 8) & 255) * 0.76) << 8) | Math.round((hex & 255) * 0.55);
function ware(k: Kit, id: keyof typeof WARES, x: number, y: number, z: number, yaw = 0, scale = 1) { const [kind, r, high] = WARES[id]; k.prop(id, x, y, z, yaw, scale); loose(k, kind, undefined, { prop: k.props.at(-1)!, size: [r * scale, high * scale] }); }

const posts: Post[] = [];
const post = (cover: Post["cover"], peek: Post["peek"], extra: Partial<Post> = {}) => posts.push({ cover, peek, team: peek[2] > 0 ? 0 : 1, ...extra });

interface House {
  x0: number; x1: number; z0: number; z1: number; h: number; surf: SurfaceId; tint: number;
  /** which x face looks at the main street */
  street: "x0" | "x1";
  front: number[]; frontWin: number[]; back: number[]; inner?: number;
  roofGaps?: { side: "x0" | "x1"; at: number; w: number }[];
  /** parapet opening onto a neighbouring roof deck */
  deck?: "z0" | "z1";
}

function house(k: Kit, b: House) {
  const T = 0.42, { x0, x1, z0, z1, h } = b;
  const fx = b.street === "x0" ? x0 : x1, bx = b.street === "x0" ? x1 : x0;
  const out = b.street === "x0" ? -1 : 1;
  const inset = T / 2;
  const doors = (zs: number[], w = 1.9): Opening[] => zs.map((at) => ({ at, w, h: 2.95 }));
  const wins = (zs: number[]): Opening[] => zs.map((at) => ({ at, w: 1.35, h: 1.35, sill: 1.05 }));
  const o = { tint: b.tint };
  k.wall(b.surf, "z", fx - out * inset, z0, z1, 0, h, T, [...doors(b.front), ...wins(b.frontWin)], o);
  k.wall(b.surf, "z", bx + out * inset, z0, z1, 0, h, T, doors(b.back), o);
  k.wall(b.surf, "x", z0 + inset, x0 + T, x1 - T, 0, h, T, [], o);
  k.wall(b.surf, "x", z1 - inset, x0 + T, x1 - T, 0, h, T, [], o);
  if (b.inner !== undefined) k.wall("plaster", "x", b.inner, x0 + T, x1 - T, 0, h, 0.25, [{ at: (x0 + x1) / 2 + out * 0.6, w: 1.6, h: 2.5 }]);
  k.slab("floorTile", x0 + 0.05, x1 - 0.05, -0.3, 0.04, z0 + 0.05, z1 - 0.05, { bevel: 0 });
  k.slab("clay", x0, x1, h, h + 0.28, z0, z1, { bevel: 0 });

  // parapet with openings where stairs land
  const PH = 0.72;
  for (const side of ["x0", "x1"] as const) {
    const px = side === "x0" ? x0 + 0.14 : x1 - 0.14;
    const gaps = (b.roofGaps ?? []).filter((g) => g.side === side).map((g) => ({ at: g.at, w: g.w, h: PH }));
    k.wall(b.surf, "z", px, z0, z1, h + 0.28, h + 0.28 + PH, 0.28, gaps, { ...o, bevel: 0.03 });
  }
  for (const pz of [z0 + 0.14, z1 - 0.14]) k.wall(b.surf, "x", pz, x0 + 0.28, x1 - 0.28, h + 0.28, h + 0.28 + PH, 0.28, b.deck && (b.deck === "z0") === (pz < (z0 + z1) / 2) ? [{ at: 10.6, w: 2.2, h: PH }] : [], { ...o, bevel: 0.03 });

  // projecting beams and cornice
  for (let z = z0 + 0.7; z < z1 - 0.4; z += 1.15) k.box("wood", fx + out * 0.22, h - 0.42, z, 0.62, 0.17, 0.17, { solid: false });
  k.slab(b.surf, fx - out * 0.02, fx + out * 0.1, h + 0.02, h + 0.2, z0, z1, { tint: 0xe8cfae, solid: false, bevel: 0.03 });
  // ceiling joists
  for (let z = z0 + 1.2; z < z1 - 0.6; z += 1.7) k.box("wood", (x0 + x1) / 2, h - 0.24, z, x1 - x0 - 0.9, 0.2, 0.18, { solid: false });

  lantern(k, "lantern_chandelier_01", (x0 + x1) / 2, h - 0.25, (z0 + z1) / 2, 0.4, 0.9);
  for (const z of [z0 * 0.76 + z1 * 0.24, z0 * 0.24 + z1 * 0.76]) k.lamp([(x0 + x1) / 2, h - 1.1, z], 0xffca96, 11, 7);
  for (const at of b.front) doorway(k, b, fx, out, at, true);
  for (const at of b.back) doorway(k, b, bx, -out, at, false);
  for (const at of b.frontWin) {
    const wx = fx + out * 0.03;
    k.box("wood", wx, 0.95, at, 0.3, 0.1, 1.6, { solid: false, draw: { max: [0, 0.015, 0] } });
    k.box("wood", wx, 2.4, at, 0.16, 0.12, 1.62, { solid: false });
    const shut = k.pick([0x7fb0ac, 0xb98f5a, 0x8aa39a]);
    for (const s of [-1, 1]) k.box("woodLight", fx + out * 0.09, 1.07, at + s * 1.04, 0.06, 1.3, 0.64, { solid: false, tint: shut, yaw: out * s * 0.12 });
    post([fx - out * 1.5, 0, at + 1.7], [fx - out * 0.85, 0, at], { crouch: k.rand() < 0.4 });
  }
}

function doorway(k: Kit, b: House, x: number, out: number, at: number, front: boolean) {
  k.arch(b.surf, "z", x - out * 0.21, at, 1.9, 2.05, 2.96, 0.42, 0.2, b.tint);
  k.box("blocks", x + out * 0.05, 0, at - 1.12, 0.24, 2.6, 0.3, { solid: false });
  k.box("blocks", x + out * 0.05, 0, at + 1.12, 0.24, 2.6, 0.3, { solid: false });
  if (front) {
    post([x - out * 1.6, 0, at + (k.rand() < 0.5 ? 1.7 : -1.7)], [x + out * 0.5, 0, at]);
    if (k.rand() < 0.75) {
      const t = k.pick(SAILS), y = 3.35, d = 1.9;
      k.drape([x + out * 0.05, y, at - 1.7], [x + out * 0.05, y, at + 1.7], [x + out * d, y - 0.55, at + 1.7], [x + out * d, y - 0.55, at - 1.7], 0.1, [t, 0xf3e6cb], 8);
      for (const s of [-1.65, 1.65]) k.box("wood", x + out * d, 0, at + s, 0.07, 2.8, 0.07, { solid: false });
    }
  }
}

function stall(k: Kit, x: number, z: number, face: 1 | -1) {
  const L = 2.8, D = 1.3, tint = k.pick(SAILS);
  k.box("woodLight", x, 0.82, z, D, 0.08, L);
  k.box("wood", x - face * (D / 2 - 0.05), 0, z, 0.06, 0.82, L - 0.1);
  k.box("wood", x + face * (D / 2 - 0.05), 0.1, z, 0.05, 0.72, L - 0.1);
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) k.box("wood", x + sx * D * 0.55, 0, z + sz * (L / 2), 0.09, sx * face > 0 ? 2.45 : 2.85, 0.09, { solid: false });
  const hi = 2.9, lo = 2.35, r = D * 0.55 + 0.35;
  k.drape([x - face * r, hi, z - L / 2 - 0.2], [x - face * r, hi, z + L / 2 + 0.2], [x + face * (r + 0.25), lo, z + L / 2 + 0.2], [x + face * (r + 0.25), lo, z - L / 2 - 0.2], 0.14, [tint, 0xf6ead2], 8);
  const kind = k.rand();
  if (kind < 0.45) {
    for (let i = 0; i < 4; i++) {
      const pz = z - L / 2 + 0.42 + i * 0.66;
      k.cyl("wood", x, 0.9, pz, 0.25, 0.29, 0.12, 12, { solid: false });
      const hex = SPICE[(i + Math.floor(kind * 40)) % SPICE.length]!;
      const heap = (g: Kit) => g.cyl("gravel", x, 1.01, pz, 0.27, 0.02, 0.26, 14, { solid: false, tint: hex });
      instead(k, () => heap(k), (g) => loose(g, { ...LOOSE.spice, dust: { ...LOOSE.spice.dust, hex: powder(hex) } }, heap));
    }
  } else if (kind < 0.75) {
    for (let i = 0; i < 3; i++) ware(k, "wicker_basket_01", x, 0.9, z - 0.9 + i * 0.9, Math.PI / 2 + k.rand(-0.2, 0.2));
    ware(k, "jug_01", x + 0.3, 0.9, z + 0.45, k.rand(0, 6));
  } else {
    ware(k, "brass_vase_03", x, 0.9, z - 0.8, 0); ware(k, "antique_ceramic_vase_01", x + 0.1, 0.9, z - 0.2, 1);
    ware(k, "jug_01", x - 0.1, 0.9, z + 0.3, 2); ware(k, "brass_vase_03", x + 0.15, 0.9, z + 0.8, 0, 0.8);
  }
  lantern(k, "Lantern_01", x + face * 0.4, 2.02, z + 1.1, 0, 1.3);
  if (k.rand() < 0.6) k.prop(k.pick(["wooden_crate_01", "wooden_crate_02", "barrel_03"] as const), x - face * 0.2, 0, z + L / 2 + 0.6, k.rand(0, 3));
  // fight from behind the counter's end
  post([x, 0, z - (z > 0 ? -1 : 1) * 2.1], [x + face * 1.5, 0, z - (z > 0 ? -1 : 1) * 2.1], { crouch: true });
}

function build(k: Kit) {
  posts.length = 0;
  const WX0 = -12, WX1 = -6, EX0 = 6, EX1 = 13, H = 4.3, RY = H + 0.28;

  k.slab("gravel", -26, 24, -0.6, 0, -60, 60, { bevel: 0 });
  k.slab("cobble", -5.9, 5.9, -0.3, 0.02, -46, 46, { bevel: 0 });
  k.slab("floorTile", -21, WX0, -0.3, 0.03, -44, 44, { bevel: 0, tint: 0xf3e3cf });
  for (const s of [-1, 1]) for (let z = -45; z < 45; z += 1.5) k.box("blocks", s * 5.85, -0.1, z + 0.75, 0.3, 0.2, 1.46, { solid: false });

  const W: [SurfaceId, number][] = WALLS;
  // west row, between the street and the covered hall
  const west = [
    { z0: 33, z1: 46, front: [42], win: [36.2, 38.7], back: [37], inner: undefined },
    { z0: 13, z1: 29.5, front: [17], win: [20.8, 24.6, 27.3], back: [25], inner: 21.8 },
    { z0: -7, z1: 9.5, front: [-3.5, 6], win: [1.3], back: [3], inner: undefined },
    { z0: -27, z1: -10.5, front: [-23.5], win: [-13, -16.2, -19.8], back: [-15], inner: -18.4 },
    { z0: -46, z1: -30.5, front: [-34], win: [-37.4, -40.6, -43], back: [-39], inner: undefined },
  ];
  west.forEach((b, i) => house(k, { x0: WX0, x1: WX1, z0: b.z0, z1: b.z1, h: H, surf: W[i % W.length]![0], tint: W[i % W.length]![1], street: "x1", front: b.front, frontWin: b.win, back: b.back, inner: b.inner }));

  // east row with walkable roofs, reached from the alley behind
  const east = [
    { z0: 25, z1: 46, front: [28.5, 41], win: [32.5, 36.5], back: [34], inner: 34.8, x0: EX0, gap: 30, deck: "z0" as const },
    { z0: 6.5, z1: 21.5, front: [18], win: [9, 13.4], back: [10], inner: undefined, x0: EX0, gap: 14, deck: "z1" as const },
    { z0: -12.5, z1: 6.5, front: [-9, 2.5], win: [-2.2, -5], back: [-4], inner: -1, x0: EX0 + 2.6, gap: -8, deck: undefined },
    { z0: -29, z1: -16, front: [-19], win: [-22.5, -26], back: [-25], inner: undefined, x0: EX0, gap: -20.5, deck: "z0" as const },
    { z0: -46, z1: -32.5, front: [-44], win: [-35, -38, -40.8], back: [-37], inner: undefined, x0: EX0, gap: -42, deck: "z1" as const },
  ];
  east.forEach((b, i) => {
    const w = W[(i * 2 + 3) % W.length]!;
    house(k, { x0: b.x0, x1: EX1, z0: b.z0, z1: b.z1, h: H, surf: w[0], tint: w[1], street: "x0", front: b.front, frontWin: b.win, back: b.back, inner: b.inner, deck: b.deck, roofGaps: [{ side: "x1", at: b.gap, w: 1.9 }] });
    // stair run in the alley lands level with the roof
    const toward = b.gap > 0 ? 1 : -1;
    k.stairs("blocks", EX1 + 0.95, 0, b.gap + toward * 7.4, toward > 0 ? "z-" : "z+", 1.8, 6.5, RY);
    k.slab("blocks", EX1 + 0.05, EX1 + 1.85, RY - 0.3, RY, b.gap - 0.95, b.gap + 0.95);
    post([b.x0 + 3, RY, b.gap], [b.x0 + 0.75, RY, b.gap], { marksman: true });
    post([b.x0 + 3, RY, b.gap + toward * 4], [b.x0 + 0.75, RY, b.gap + toward * 4], { crouch: false });
  });

  // passages between houses get an arch and a drape
  for (const [z, x0, x1] of [[31.25, WX0, WX1], [11.25, WX0, WX1], [-8.75, WX0, WX1], [-28.75, WX0, WX1], [23.25, EX0, EX1], [-14.25, EX0, EX1], [-30.75, EX0, EX1]] as const) {
    const sx = x0 < 0 ? x1 - 0.3 : x0 + 0.3, inn = x0 < 0 ? -1 : 1;
    k.wall("blocks", "z", sx, z - 1.75, z + 1.75, 3.6, H + 0.6, 0.6);
    k.arch("blocks", "z", sx, z, 3.5, 2.1, 3.62, 0.6, 0.3);
    k.drape([x0 + 0.4, 4.1, z - 1.7], [x1 - 0.4, 4.1, z - 1.7], [x1 - 0.4, 3.9, z + 1.7], [x0 + 0.4, 3.9, z + 1.7], 0.45, [k.pick(SAILS)], 1);
    const s = z > 0 ? -1 : 1;
    post([sx + inn * 1.6, 0, z + s * 0.9], [sx - inn * 1.4, 0, z + s * 0.6]);
    post([sx + inn * 2.6, 0, z - s * 0.8], [sx - inn * 0.7, 0, z - s * 0.4], { crouch: true });
  }

  // covered hall: arcades, slatted roof that lets shafts of sun through
  k.wall("sandstone", "z", -21.3, -46, 46, 0, 7.2, 0.7);
  for (const cx of [-19, -14]) for (let z = -42; z <= 42; z += 6) {
    k.box("blocks", cx, 0, z, 0.95, 0.35, 0.95);
    k.box("sandstone", cx, 0.35, z, 0.72, 2.75, 0.72, { bevel: 0.06 });
    k.box("blocks", cx, 3.1, z, 0.95, 0.28, 0.95);
    if (z < 42) k.arch("sandstone", "z", cx, z + 3, 5.05, 3.38, 6.2, 0.6, 0.2);
    k.slab("sandstone", cx - 0.3, cx + 0.3, 3.38, 6.2, z - 0.48, z + 0.48, { bevel: 0 });
  }
  for (let z = -45; z < 45; z += 6) {
    k.slab("clay", -21.6, WX0 + 0.2, 6.2, 6.5, z, z + 4.7, { bevel: 0 });
    k.box("wood", -16.5, 5.95, z + 4.75, 9.6, 0.26, 0.2, { solid: false });
    k.box("wood", -16.5, 5.95, z + 5.95, 9.6, 0.26, 0.2, { solid: false });
    lantern(k, "lantern_chandelier_01", -16.5, 5.4, z + 2.4, 0.3, 1.2);
    k.lamp([-16.5, 4.5, z + 2.4], 0xffc48c, 22, 9);
  }
  k.slab("clay", WX0 - 0.2, WX0 + 0.2, H, 6.2, -46, 46, { bevel: 0 });
  for (const [z, side] of [[38, -1], [27, 1], [20, -1], [8, 1], [-4, -1], [-12, 1], [-21, -1], [-33, 1], [-39, -1]] as const) {
    const x = side < 0 ? -19.6 : -13.3;
    k.prop("wooden_crate_02", x, 0, z, 0.2 * side); k.prop("barrel_03", x, 0, z + 1.0, 1); k.prop("wooden_crate_02", x, 0.45, z, 0.5 * side, 0.9);
    k.prop("potted_plant_02", x, 0, z - 1.1, k.rand(0, 6), 1.3);
    const s = z > 0 ? 1 : -1;
    post([x, 0, z + s * 2.1], [x - side * 1.7, 0, z + s * 2.1]);
  }
  for (const z of [-24, -36, 24, 36]) post([-19.7, 0, z], [-17.9, 0, z + 0.9]);

  // market stalls down the street
  for (const [z, s] of [[41, -1], [35, 1], [28, -1], [15.5, 1], [10, -1], [-7, -1], [-15, 1], [-21, -1], [-31, 1], [-36.5, -1], [-42, 1]] as const) stall(k, s * 4.4, z, -s as 1 | -1);

  // gatehouses you can walk across, linking the roofs
  for (const z of [22.9, -30.6]) {
    for (const s of [-1, 1]) k.slab("sandstone", s * 3.1, s * 4.4, 0, 5.1, z - 0.9, z + 0.9, { bevel: 0.05 });
    k.arch("sandstone", "x", z, 0, 6.2, 1.95, 5.12, 1.8, 0.22);
    k.slab("blocks", -6.2, 6.2, 5.1, 5.35, z - 1.15, z + 1.15);
    for (const s of [-1, 1]) for (let x = -5.6; x <= 5.7; x += 1.4) k.box("sandstone", x, 5.35, z + s * 1.0, 0.8, 0.6, 0.24);
    const [d0, d1] = z > 0 ? [21.5, 25] : [-32.5, -29]; k.slab("blocks", EX0, EX1, RY - 0.28, RY, d0, d1, { bevel: 0 });
    k.stairs("blocks", 7.8, RY, z, "x-", 1.6, 1.7, 5.35 - RY);
    const fwd = z > 0 ? -1 : 1;
    post([4.4, 5.35, z], [1.4, 5.35, z + fwd * 0.2], { marksman: true });
  }

  // fountain square
  k.cyl("blocks", 0, 0, 0, 2.4, 2.4, 0.55, 8); k.cyl("floorTile", 0, 0.45, 0, 2.15, 2.15, 0.12, 8, { tint: 0x4fb3b8, solid: false });
  k.cyl("sandstone", 0, 0, 0, 0.34, 0.26, 1.7, 12); k.cyl("blocks", 0, 1.6, 0, 0.3, 0.95, 0.3, 16);
  for (const [x, z] of [[7.4, 5.2], [7.4, -11.2], [-5.2, 0], [7.5, -3.6]] as const) k.prop("potted_plant_02", x, 0, z, x + z, 1.6);
  ware(k, "rubber_duck_toy", 1.3, 0.57, 0.9, 0.7);
  k.prop("painted_wooden_bench", 7.9, 0, 0.6, -Math.PI / 2);

  // sails and lantern strings above the street
  let n = 0;
  for (let z = 40; z > -44; z -= 6.4) {
    if (Math.abs(z - 22.9) < 2.6 || Math.abs(z + 30.6) < 2.6) continue;
    const y = 5.0 + k.rand(0, 0.7), w = k.rand(2.4, 3.4), skew = k.rand(-1.2, 1.2), xe = z < 6 && z > -12 ? 8.6 : 6;
    k.drape([-6, y, z - w / 2], [xe, y + 0.3, z - w / 2 + skew], [xe, y + 0.3, z + w / 2 + skew], [-6, y, z + w / 2], 0.75, [SAILS[n++ % SAILS.length]!], 1);
    const at = k.cable([-6, 4.4, z + 3.1], [xe, 4.6, z + 3.4], 0.55);
    for (const t of [0.22, 0.5, 0.78]) { const p = at(t); lantern(k, "Lantern_01", p[0], p[1] - 0.42, p[2], t * 9, 1.4); }
  }

  // alley dressing
  k.wall("ochre", "z", 19.2, -46, 46, 0, 6.6, 0.6, [], { tint: 0xffe2bd });
  for (const z of [40, 18.5, 3, -11.5, -24, -36]) {
    k.prop(k.pick(["wooden_crate_02", "Barrel_01", "wooden_crate_01"] as const), 17.9, 0, z, k.rand(0, 3), 1.15);
    k.prop("exterior_aircon_unit", 18.4, 3.1, z + 2, -Math.PI / 2, 1);
    post([17.9, 0, z + (z > 0 ? 1.3 : -1.3)], [16.3, 0, z + (z > 0 ? 1.5 : -1.5)]);
  }
  for (let z = -40; z <= 40; z += 10) { k.drape([EX1, 5.2, z - 1.4], [18.9, 5.9, z - 1.2], [18.9, 5.9, z + 1.6], [EX1, 5.2, z + 1.4], 0.6, [SAILS[n++ % SAILS.length]!], 1); }
  k.prop("covered_car", 2.6, 0, 49.5, 1.3); k.prop("covered_car", -3, 0, -49.5, 1.9);
  k.prop("concrete_road_barrier", -2.2, 0, 44.6, 0.1); k.prop("concrete_road_barrier", 2.4, 0, -44.8, -0.15);
  for (const z of [16, -18, 38, -38]) { k.prop("wooden_table_02", -9, 0.04, z, 0.4); ware(k, "jug_01", -9, 0.84, z, 1); k.prop("steel_frame_shelves_01", -11.2, 0.04, z + 2.4, Math.PI / 2); }

  // town beyond the walls
  for (const s of [-1, 1]) {
    k.wall("sandstone", "x", s * 55, -22, 19.5, 0, 7.5, 0.8, [], { draw: { max: [-0.035, 0, 0] } });
    for (let x = -21; x < 19; x += 2.2) k.box("sandstone", x, 7.5, s * 55, 1.2, 0.7, 0.8);
    k.wall("ochre", "z", -21.3, Math.min(s * 46, s * 55), Math.max(s * 46, s * 55), 0, 6.8, 0.6);
    k.wall("plaster", "z", 19.2, Math.min(s * 46, s * 55), Math.max(s * 46, s * 55), 0, 6.8, 0.6);
  }
  for (let i = 0; i < 46; i++) {
    const side = i % 4, d = k.rand(5, 32), t = k.rand(-62, 62);
    const [x, z] = side === 0 ? [-24 - d, t] : side === 1 ? [22 + d, t] : side === 2 ? [t * 0.6, -58 - d] : [t * 0.6, 58 + d];
    const [surf, tint] = k.pick(WALLS), h = k.rand(5, 11) + d * 0.12;
    k.box(surf, x, 0, z, k.rand(5, 10), h, k.rand(5, 10), { tint, bevel: 0.05 });
    if (k.rand() < 0.35) k.dome(k.pick(["plaster", "blue", "sandstone"] as const), x, h, z, k.rand(1.6, 2.6), 1.15);
  }
  for (const [x, z, h] of [[-27, -63, 24], [26, -66, 19], [28, 40, 21]] as const) {
    k.box("sandstone", x, 0, z, 3.6, h, 3.6, { bevel: 0.12 }); k.box("blocks", x, h, z, 4.6, 0.6, 4.6, { bevel: 0.1 });
    k.cyl("plaster", x, h + 0.6, z, 1.4, 1.3, 3, 16); k.dome("blue", x, h + 3.6, z, 1.5, 1.3); k.cyl("lampWarm", x, h + 5.4, z, 0.06, 0.02, 1.4, 6);
  }

  k.clip(-21, 19, 11, 12, -55, 55);
  for (const s of [-1, 1]) { k.clip(-22, 20, 0, 12, s * 54.2, s * 58); k.clip(s < 0 ? -24 : 18.9, s < 0 ? -20.95 : 22, 0, 12, -58, 58); }
}

const souk: MapPlan = {
  id: "souk",
  sound: { music: "souk", bed: "souk" },
  bounds: { min: [-22, -0.5, -56], max: [20, 9.5, 56] },
  sky: { hdr: "kloofendal_38d_partly_cloudy_puresky", sunAzimuth: -0.62, sunColor: [11.5, 9.7, 7.2], skyScale: 1.25 },
  look: { exposure: 0.8, fogDensity: 0.0075, fogHeight: 9, fogTint: [1.0, 0.92, 0.8], shafts: 1, lift: [0.0, 0.006, 0.016], gain: [1.03, 1.0, 0.96], saturation: 1.06, bloom: 0.07 },
  uniform: { enemy: 0x23252b, friend: 0x8a8163 },
  lanes: [
    [[0, 0, 44], [1.8, 0, 30], [-1.5, 0, 14], [3.6, 0, 2], [-3.2, 0, -8], [1.6, 0, -20], [-1.6, 0, -34], [0, 0, -46]],
    [[-16.5, 0, 45], [-16.5, 0, 28], [-16.5, 0, 10], [-16.5, 0, -8], [-16.5, 0, -28], [-16.5, 0, -45]],
    [[17, 0, 45], [17, 0, 25], [17, 0, 4], [17, 0, -15], [17, 0, -45]],
  ],
  spawns: [
    [[-8, 0, 50], [-4, 0, 52], [6, 0, 50], [10, 0, 49], [15, 0, 50], [-15, 0, 49]],
    [[-8, 0, -50], [1, 0, -52], [6, 0, -50], [10, 0, -49], [15, 0, -50], [-15, 0, -49]],
  ],
  posts,
  menu: { pos: [-2.4, 1.75, 34.5], look: [0.6, 2.05, 20] },
  // the fountain square and the units on the alley wall
  ambience: [
    { cue: "fountain", at: [0, 1.2, 0], radius: 18, gain: 1 },
    { cue: "aircon", at: [18.4, 3.1, 3], radius: 10, gain: 0.6 },
  ],
  build,
};
export default souk;
