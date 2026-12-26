import type { Kit } from "../../kit";
import { shade } from "../../steelwork";

const STREET = -95;
/** The city a long way down: blocks between streets, towers of many heights, none of them reaching the decks except a few far off. */
export function city(k: Kit) {
  const o = { solid: false, bevel: 0 } as const, block = 74, road = 22; k.slab("asphalt", -620, 620, STREET - 1, STREET, -620, 620, { ...o, tint: 0xc0c0c8 });
  for (let i = -5; i <= 5; i++) { const c = i * block + block / 2 + (i < 0 ? 0 : 0); for (const w of [-0.4, 0.4]) { k.slab("limewash", c + w - 0.15, c + w + 0.15, STREET, STREET + 0.05, -500, 500, { ...o, tint: 0xe8c860 }); k.slab("limewash", -500, 500, STREET, STREET + 0.06, c + w - 0.15, c + w + 0.15, { ...o, tint: 0xe8c860 }); } }
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const cx = i * block, cz = j * block, far = Math.hypot(cx, cz), half = (block - road) / 2; k.slab("slab", cx - half, cx + half, STREET, STREET + 0.4, cz - half, cz + half, { ...o, tint: 0xd8d4cc });
    if (!i && Math.abs(j) < 1) { park(k, half); continue; } if (!i && Math.abs(j) === 1) continue;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      if (far > 280 && k.rand() < 0.35) continue; const w = k.rand(17, 24), d = k.rand(17, 24), near = far < 90, h = near ? k.rand(38, 78) : far < 200 ? k.rand(30, 96) : k.rand(50, 135), x = cx + a * (half - w / 2 - 0.5), z = cz + b * (half - d / 2 - 0.5); if (i === 0 || (Math.abs(x) < 60 && Math.abs(z) < 84)) { tower(k, x, z, w, d, k.rand(28, 62)); continue; } tower(k, x, z, w, d, h);
    }
  }
  // cars, a dot each
  for (let n = 0; n < 130; n++) { const along = k.rand() < 0.5, c = Math.round(k.rand(-3, 3)) * block + block / 2 + k.pick([-6, -3, 3, 6]), u = k.rand(-280, 280); k.box("shipPaint", along ? u : c, STREET, along ? c : u, along ? 4.4 : 1.9, 1.5, along ? 1.9 : 4.4, { ...o, tint: k.pick([0xf0ece4, 0xe8b83c, 0xe8b83c, 0x3a4a5a, 0xa83a30, 0x8a9aa0]) }); }
}
function park(k: Kit, half: number) {
  const o = { solid: false, bevel: 0 } as const; k.slab("grass", -half + 3, half - 3, STREET + 0.4, STREET + 0.6, -half + 3, half - 3, o); for (let i = 0; i < 40; i++) k.dome("grass", k.rand(-half + 6, half - 6), STREET + 1, k.rand(-half + 6, half - 6), k.rand(2.4, 4.4), 1.1, k.pick([0x8ab070, 0x9ac080, 0x7a9a60]), false);
}
/** Glass and stone by the floor. The bands run all the way round, so one box does a storey. */
function tower(k: Kit, x: number, z: number, w: number, d: number, h: number) {
  const o = { solid: false, bevel: 0 } as const, wall = k.pick([["limewash", 0xe8e0d4], ["tanBrick", 0xf0dcc8], ["concrete", 0xd8d8d8], ["oldBrick", 0xe8d0c4], ["concrete", 0xc0ccd4], ["ochre", 0xf0e4d4]] as const), glass = k.pick([0xa8c0d0, 0x90a8b8, 0xd0c0a8]), rise = h > 90 ? 6 : 4, step = h > 55 && k.rand() < 0.5 ? h * k.rand(0.6, 0.8) : h;
  k.box(wall[0], x, STREET, z, w, step, d, { ...o, tint: wall[1] }); if (step < h) k.box(wall[0], x, STREET + step, z, w * 0.72, h - step, d * 0.72, { ...o, tint: shade(wall[1], 0.95) });
  for (let y = 3; y < h - 3; y += rise) { const s = y > step - 2 ? 0.72 : 1; if (s < 1 && y < step) continue; k.box("pane", x, STREET + y, z, w * s + 0.16, rise * 0.55, d * s + 0.16, { ...o, tint: glass }); }
  for (const e of [-1, 1]) for (const g of [-1, 1]) k.box(wall[0], x + (e * w) / 2, STREET, z + (g * d) / 2, 1.6, step, 1.6, { ...o, tint: wall[1] }); const s = step < h ? 0.72 : 1; for (let n = 0; n < 3; n++) k.box("panel", x + k.rand(-0.3, 0.3) * w * s, STREET + h, z + k.rand(-0.3, 0.3) * d * s, k.rand(2, 5), k.rand(1.4, 3.4), k.rand(2, 5), { ...o, tint: 0xc8ccc8 }); k.box("tarRoof", x, STREET + h, z, w * s - 1, 0.1, d * s - 1, o); if (h > 105) k.cyl("enamel", x, STREET + h, z, 0.4, 0.1, 16, 6, { solid: false, tint: 0xe0dcd4 });
}
