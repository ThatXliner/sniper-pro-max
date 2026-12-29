import type { Kit, MapPlan, Opening, Post } from "../kit";
import type { PropId } from "../props";
import type { Face } from "../parts/forms";
import { instead, luck, seen } from "../parts/hand";
import { hung } from "../parts/hung";
import { tubes } from "../parts/lamps";
import { LOOSE, loose } from "../parts/loose";
import { machine, sags } from "../parts/machine";
import { batch, type V2 } from "../parts/mesh";
import { unseen } from "../steelwork";
import { block, box, hang, HIDE, on, placed, shape, slabShape, stairShape, STEEL, tube, tubeShape } from "./annex/bits";
import * as gear from "./annex/gear";
import * as ground from "./annex/ground";
import * as hall from "./annex/hall";
import * as stop from "./annex/station";
import * as out from "./annex/yard";

const posts: Post[] = [];
const post = (cover: Post["cover"], peek: Post["peek"], extra: Partial<Post> = {}) => posts.push({ cover, peek, team: peek[2] > 0 ? 0 : 1, ...extra });

const CW = 2.6, T = 0.3, ROOM = 3.6, RY = 4.0, HALL = 7.4;

interface Room { name: string; /** what the walls are painted up to the sills, or the band of coloured tile */ paint: number; z0: number; z1: number; doors: number[]; windows: number[]; back?: number; pass?: number; floor: "whiteTile" | "slab" | "granite" | "rubber"; dress(k: Kit, x: (t: number) => number, s: 1 | -1): void }

/** t runs 0 at the corridor wall to 1 at the outer wall */
const ROOMS: Record<"w" | "e", Room[]> = {
  w: [
    { name: "SECURITY", paint: 0x9ab4c4, z0: 18, z1: 30, doors: [21], windows: [26], back: 28, pass: 0.7, floor: "rubber", dress: (k, x, s) => {
      desk(k, x(0.45), 24.2, 0); desk(k, x(0.45), 27, Math.PI); screens(k, x(0.55), 29.8, "x", ["camera", "camera", "camera"]);
      for (let i = 0; i < 4; i++) { const z = 19 + i * 0.95; instead(k, () => shape(k, "enamel", x(0.95), 0, z, 0.5, 2, 0.9, { tint: 0x5f8f92 }), (g) => gear.lockers(g, [x(0.95), 0, z], (-s * Math.PI) / 2, i)); }
    } },
    { name: "BREAK ROOM", paint: 0xd89a4a, z0: 4, z1: 18, doors: [7, 15.4], windows: [11.2], back: 6, pass: 0.3, floor: "whiteTile", dress: (k, x) => {
      k.prop("party/CoffeeCart_01", x(0.6), 0, 17.3, 0); k.prop("party/wooden_table_02", x(0.5), 0, 9.4, 0.2); k.prop("party/wooden_table_02", x(0.62), 0, 13.2, 1.5); k.prop("party/rubber_duck_toy", x(0.62), 0.8, 13.2, 2.1); loose(k, { ...LOOSE.duck, flies: 2.2 }, undefined, { prop: k.props.at(-1)!, size: [0.12, 0.28] });
      for (const [a, b, r] of [[0.4, 8.6, 0.4], [0.6, 10.2, 3.5], [0.5, 13.6, 1.2], [0.72, 12.6, 4.6]] as const) k.prop("party/plastic_monobloc_chair_01", x(a), 0, b, r);
      instead(k, () => shape(k, "enamel", x(0.92), 0, 12, 0.75, 1.05, 3.2, { tint: 0xbfc9c8 }), (g) => gear.kitchen(g, [x(0.92), 0, 12], Math.PI / 2, 12 + x(0.92))); k.prop("party/boombox", x(0.92), 1.05, 12.4, 1.5); k.prop("party/potted_plant_02", x(0.92), 0, 16.8, 0, 1.4);
    } },
    { name: "SERVERS", paint: 0x9ab0b4, z0: -10, z1: 4, doors: [0.6, -7.6], windows: [-3.4], back: -5.2, pass: 0.7, floor: "slab", dress: (k, x) => {
      for (const t of [0.42, 0.72]) for (let i = 0; i < 3; i++) rack(k, x(t), -8.4 + i * 1.05 + (t > 0.5 ? 6.6 : 0));
      for (let i = 0; i < 3; i++) rack(k, x(0.42), 1 + i * 0.9); k.lamp([x(0.57), 1.6, -7.3], 0x5fe0d6, 4, 5);
    } },
    { name: "STORES", paint: 0xb4b684, z0: -30, z1: -10, doors: [-13.4, -26], windows: [-18, -21.8], back: -28, floor: "slab", dress: (k, x) => {
      for (const z of [-14.6, -17.2, -19.8, -22.4]) { k.prop("party/steel_frame_shelves_01", x(0.72), 0, z, Math.PI / 2); seen(k, (g) => gear.stock(g, [x(0.72), 0, z], Math.PI / 2)); }
      for (const [t, z, id] of [[0.5, -16, "party/wooden_crate_02"], [0.4, -20, "party/cardboard_box_01"], [0.46, -20.6, "party/cardboard_box_01"], [0.55, -24, "party/wooden_crate_01"], [0.9, -25.4, "party/Barrel_01"], [0.93, -26.2, "party/Barrel_01"]] as [number, number, PropId][]) k.prop(id, x(t), 0, z, z * 1.3);
    } },
  ],
  e: [
    { name: "WORKSHOP", paint: 0xd8a868, z0: 14, z1: 30, doors: [17, 27.4], windows: [22.2], back: 24.6, pass: 0.7, floor: "slab", dress: (k, x) => {
      k.prop("party/tool_cart", x(0.45), 0, 19.6, 0.3); k.prop("party/Barrel_01", x(0.9), 0, 15.2, 0); k.prop("party/Barrel_01", x(0.82), 0, 15.0, 2);
      instead(k, () => shape(k, "profile", x(0.88), 0, 19, 0.9, 0.92, 3.6, { tint: 0x8c9196 }), (g) => gear.bench(g, [x(0.88), 0, 19], -Math.PI / 2, 12 - x(0.88))); k.prop("party/cardboard_box_01", x(0.5), 0, 29.2, 0.3); k.prop("party/wooden_crate_02", x(0.3), 0, 29, 1.5);
    } },
    { name: "CONTROL", paint: 0x78a4a6, z0: 0, z1: 14, doors: [3.6], windows: [7.8, 11.3], back: 2.2, pass: 0.3, floor: "rubber", dress: (k, x) => {
      screens(k, x(0.985), 7.6, "z", ["trains", "line", "camera", "clock", "power", "doors"]); k.lamp([x(0.85), 1.9, 5.4], 0x5fe0d6, 6, 6); k.lamp([x(0.85), 1.9, 9.8], 0x5fe0d6, 6, 6); for (const z of [5.4, 8, 10.6]) desk(k, x(0.62), z, Math.PI / 2);
    } },
    { name: "WASHROOM", paint: 0x58a8a4, z0: -16, z1: 0, doors: [-3.6, -13], windows: [-8.3], back: -10.4, pass: 0.7, floor: "whiteTile", dress: (k, x) => {
      for (const z of [-5.2, -7, -8.8]) instead(k, () => shape(k, "whiteTile", x(0.86), 0, z, 2.2, 2.3, 0.12), (g) => { g.slab("whiteTile", x(0.86) - 1.1, 12, 0, 2.3, z - 0.06, z + 0.06, { bevel: 0, tint: 0xe4ece8 }); box(g, "paint", 10.8, 2.29, z, 2.44, 0.035, 0.15, STEEL); box(g, "paint", x(0.86) - 1.1, 0.02, z, 0.03, 2.28, 0.15, STEEL); });
      seen(k, (g) => { const f: Face = { k: g, side: "x-", at: 12 }; for (const z of [-6.1, -7.9]) hang(f, z, 0, gear.shower); for (const z of [-4.2, -9.0]) hang(f, z, 1.55, (q) => { box(q, "paint", 0, 0, 0.03, 0.5, 0.03, 0.05, STEEL); for (const [e, t] of [[-0.12, 0xd86a4a], [0.13, 0xe8dcc0]] as const) box(q, "cloth", e, -0.62, 0.06, 0.2, 0.64, 0.035, t, 0.012); }); gear.basins(g, [x(0.5), 1.16, -8.3]); });
      k.box("whiteTile", x(0.5), 0, -8.3, 0.9, 1.1, 3.4); k.box("granite", x(0.5), 1.1, -8.3, 1.05, 0.06, 3.55); k.prop("party/potted_plant_02", x(0.92), 0, -15.2, 1, 1.4);
    } },
    { name: "PLANT", paint: 0xc88468, z0: -30, z1: -16, doors: [-19, -27.6], windows: [-23.4], back: -21, floor: "slab", dress: (k, x) => {
      for (const z of [-24.4, -27.4]) instead(k, () => { tubeShape(k, "profile", x(0.62), 0, z, 0.95, 0.95, 2.3, 20, { tint: 0xb5652f }); tubeShape(k, "panel", x(0.62), 2.3, z, 0.3, 0.3, 1.4, 12); shape(k, "lampAmber", x(0.62) - 0.96, 1.4, z, 0.05, 0.1, 0.5, { solid: false }); }, (g) => gear.tank(g, [x(0.62), 0, z], -Math.PI / 2, z < -26 ? 1 : 0));
      k.prop("party/utility_box_02", x(0.96), 0, -18, -Math.PI / 2); k.prop("party/utility_box_02", x(0.96), 0, -19, -Math.PI / 2);
    } },
  ],
};

/** Stops you as the prop does, and leaves the drawing to somebody else. */
function hidden(k: Kit, id: PropId, x: number, y: number, z: number, yaw: number) { k.prop(id, x, y, z, yaw); k.props.pop(); }
/** Sat at from the side that faces away from `yaw`. */
function desk(k: Kit, x: number, z: number, yaw: number) { hidden(k, "metal_office_desk", x, 0, z, yaw); seen(k, (g) => { const l = luck([x, 0, z], 9), c = Math.cos(yaw), s = Math.sin(yaw), a = l(-0.25, 0.25), b = -l(0.62, 0.85); gear.desk(g, [x, 0, z], yaw + Math.PI); gear.chair(g, [x + c * a + s * b, 0.02, z - s * a + c * b], yaw + l(-0.7, 0.7), l.pick([0x3a5a60, 0x7a4034, 0x4a4e52])); }); }
function rack(k: Kit, x: number, z: number) {
  instead(k, () => {
    shape(k, "enamel", x, 0, z, 1.0, 2.35, 0.86, { tint: 0x3d4349 });
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) if (k.rand() < 0.8) shape(k, k.rand() < 0.82 ? "lampTeal" : "lampAmber", x + s * 0.505, 0.35 + i * 0.27, z + k.rand(-0.25, 0.25), 0.012, 0.025, k.rand(0.06, 0.28), { solid: false });
  }, (g) => gear.rack(g, [x, 0, z], Math.PI / 2));
}
type Job = Parameters<typeof gear.monitor>[1] | "doors";
function screens(k: Kit, x: number, z: number, axis: "x" | "z", jobs: Job[]) {
  const n = jobs.length;
  instead(k, () => {
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.5; shape(k, "panel", axis === "x" ? x + o : x, 1.3, axis === "x" ? z : z + o, axis === "x" ? 1.36 : 0.1, 0.86, axis === "x" ? 0.1 : 1.36, { tint: 0x222529, solid: false }); const sx = axis === "x" ? 0 : -0.055, sz = axis === "x" ? -0.055 : 0; shape(k, "lampTeal", (axis === "x" ? x + o : x) + sx, 1.36, (axis === "x" ? z : z + o) + sz, axis === "x" ? 1.24 : 0.01, 0.74, axis === "x" ? 0.01 : 1.24, { solid: false, tint: i % 3 === 1 ? 0x9a9a9a : 0x5a5a5a }); }
  }, (g) => {
    const wall: Face = axis === "x" ? { k: g, side: "z-", at: 29.92 } : { k: g, side: "x-", at: 12 }, mid = axis === "x" ? x : z + 0.1, gap = 1.46, half = ((n - 1) / 2) * gap;
    on(wall, "paint", mid, 2.3, 0.05, half * 2 + 1.2, 0.09, 0.1, { tint: 0x5a6266 }); for (const e of [-1, 1]) on(wall, "paint", mid + e * (half + 0.4), 2.39, 0.03, 0.05, ROOM - 2.39, 0.05, { tint: 0x5a6266 });
    jobs.forEach((job, i) => { const u = mid - half + i * gap; hang(wall, u, 1.32, (q) => placed(q, [0, 0, 0.16], 0, () => gear.monitor(q, job === "doors" ? "board" : job, i))); on(wall, "rubber", u + 0.2, 2.17, 0.05, 0.03, 0.14, 0.03, { tint: 0x333333 }); });
  });
}

/** How far the loose end of a strip light drops, in metres, under a low ceiling and under the station's. Both leave it well over anybody's head. */
const DROP = [0.5, 1.1] as const;
/** Ceiling fitting: a glowing tube in a metal tray, and the light it throws. Shoot one and it goes out, and every other one comes off its hook at one end as well. */
function strip(k: Kit, x: number, y: number, z: number, along: "x" | "z", len: number, power: number, kind: "lampCool" | "lampWarm" | "lampAmber" | "lampTeal" = "lampCool") {
  const w = along === "x" ? len : 0.16, d = along === "x" ? 0.16 : len;
  const l = luck([x, y, z], 7), hue = kind === "lampWarm" ? "warm" : "cool", lamp = (g: Kit, hide: number) => { block(g, "panel", x, y - 0.05, z, w + 0.12, 0.05, d + 0.12, { solid: false, tint: 0x70767c }, hide); if (kind === "lampCool" || kind === "lampWarm") tubes(g, x, y - 0.1, z, w, 0.05, d, hue); else g.box(kind, x, y - 0.1, z, w, 0.05, d, { solid: false, bevel: 0.01 }); };
  if (y < 3.4 || !l.one(2)) lamp(k, HIDE.top); else instead(k, () => lamp(k, HIDE.top), (g) => {
    const e = l.one(2) ? 1 : -1, by = Math.asin(DROP[y > 5 ? 1 : 0] / len), end = (e * len) / 2, on = hung(g, along === "x" ? [x + end, y - 0.03, z] : [x, y - 0.03, z + end], () => lamp(g, 0), { weight: 1.4, most: 0.02 }); machine(g, 1.6, [sags(g, on, along === "x" ? [0, 0, e] : [-e, 0, 0], by)], { once: true, cue: "can_clank", bells: [on] });
  });
  k.lamp([x, y - 0.35, z], { lampCool: 0xd6e6ff, lampWarm: 0xffdcb4, lampAmber: 0xff9a4a, lampTeal: 0x6fe6dc }[kind], power, 9);
}

function rooms(k: Kit, side: "w" | "e") {
  const s = side === "w" ? -1 : 1, inner = s * (CW + T / 2), outer = s * 12.15, x = (t: number) => s * (CW + T + t * (12 - CW - T));
  const all = ROOMS[side], doors: Opening[] = [], outs: Opening[] = [];
  for (const r of all) {
    for (const at of r.doors) doors.push({ at, w: 1.7, h: 2.5 });
    for (const at of r.windows) doors.push({ at, w: 2.4, h: 1.2, sill: 1.08 });
    if (r.back !== undefined) outs.push({ at: r.back, w: 1.8, h: 2.5 });
  }
  k.wall("concrete", "z", inner, -30, 30, 0, ROOM, T, doors);
  if (side === "e") k.wall("concrete", "z", outer, -30, 30, 0, RY, T, outs);
  for (const r of all) {
    k.slab(r.floor, Math.min(x(0), x(1)) - 0.1, Math.max(x(0), x(1)) + 0.1, -0.3, 0.02, r.z0, r.z1, { bevel: 0 });
    if (r.pass !== undefined) k.wall(r.floor === "whiteTile" ? "whiteTile" : "concrete", "x", r.z0, Math.min(x(0), x(1)), Math.max(x(0), x(1)), 0, ROOM, 0.24, [{ at: x(r.pass), w: 1.7, h: 2.5 }]);
    const L = r.z1 - r.z0, warm = r.floor === "whiteTile" || r.floor === "rubber";
    for (const q of L > 13 ? [0.25, 0.75] : [0.5]) strip(k, x(0.5), ROOM, r.z0 + L * q, "x", 3.4, warm ? 21 : 14, warm ? "lampWarm" : "lampCool");
    r.dress(k, x, s);
    for (const at of r.doors) {
      const j = at + (at > 0 ? 1.9 : -1.9), alt = at - (at > 0 ? 1.9 : -1.9), c = j > r.z0 + 0.6 && j < r.z1 - 0.6 ? j : alt;
      post([s * (CW + 1.3), 0, c], [s * (CW - 0.45), 0, at]); post([s * (CW + 2.6), 0, at + (at > 0 ? 0.4 : -0.4)], [s * (CW + 0.2), 0, at], { crouch: true });
      instead(k, () => {
        for (const e of [-1, 1]) shape(k, "panel", inner, 0, at + e * 0.88, T + 0.12, 2.56, 0.08, { tint: 0x2e6d70 });
        shape(k, "panel", inner, 2.5, at, T + 0.12, 0.08, 1.84, { tint: 0x2e6d70 }); shape(k, "lampTeal", s * (CW - 0.04), 2.72, at, 0.03, 0.07, 0.9, { solid: false });
      }, (g) => hall.doorway(g, s, at, r.name));
    }
    for (const at of r.windows) { post([s * (CW + 1.1), 0, at + 1.9], [s * (CW + 0.85), 0, at]); instead(k, () => { shape(k, "profile", inner, 1.02, at, T + 0.16, 0.07, 2.6, { solid: false }); for (const e of [-1, 1]) shape(k, "profile", inner, 1.05, at + e * 1.2, T + 0.1, 1.25, 0.06, { solid: false }); }, (g) => hall.window(g, s, at)); }
    if (r.back !== undefined) { post([outer - s * 1.4, 0, r.back + 1.7], [outer + s * 0.5, 0, r.back]); const at = r.back; instead(k, () => { for (const e of [-1, 1]) shape(k, "panel", outer, 0, at + e * 0.93, T + 0.12, 2.56, 0.08, { tint: 0xb5652f }); }, (g) => hall.backDoor(g, s, at)); }
    const over = all.find((q) => q.z0 === r.z1); seen(k, (g) => hall.room(g, { ...r, s, tiled: r.floor === "whiteTile", low: r.pass === undefined ? undefined : x(r.pass), high: over?.pass === undefined ? undefined : x(over.pass) }));
  }
}

function corridor(k: Kit) {
  k.slab("granite", -CW - 0.2, CW + 0.2, -0.3, 0.02, -30, 30, { bevel: 0 });
  // painted wayfinding: a teal band both walls, a worn yellow line down the floor
  for (const s of [-1, 1]) { unseen(k, () => { slabShape(k, "concrete", s * (CW - 0.004), s * (CW - 0.012), 0.02, 0.24, -30, 30, { solid: false, tint: 0x3a3f44 }); slabShape(k, "plaster", s * 1.62, s * 1.7, 0.021, 0.026, -30, 30, { solid: false, tint: 0xf2c14a }); }); }
  const cut = (side: "w" | "e") => ROOMS[side].flatMap((r) => r.doors.map((d): V2 => [d - 0.92, d + 0.92])); seen(k, (g) => hall.hall(g, [cut("w"), cut("e")]));
  for (let z = 27; z >= -27; z -= 6) { if (Math.abs(z - 9) < 2 || Math.abs(z + 15) < 2) continue; strip(k, 0, ROOM, z, "z", 2.6, 19, Math.abs(z) > 26 ? "lampWarm" : "lampCool"); }
  for (const [x, y, r] of [[-2.25, 3.3, 0.09], [-2.02, 3.36, 0.06], [2.2, 3.28, 0.12], [1.9, 3.4, 0.045]] as const) unseen(k, () => k.cyl("profile", x, y, -30, r, r, 60, 10, { pitch: Math.PI / 2, solid: false, tint: r > 0.1 ? 0xb5652f : 0x9aa3a8, caps: false }));
  for (let z = -28; z <= 28; z += 4) block(k, "panel", 0, ROOM - 0.12, z, CW * 2, 0.12, 0.1, { solid: false, tint: 0x4a5056 }, HIDE.top | HIDE.left | HIDE.right);
  // things to duck behind without closing the long view
  for (const [x, z, id] of [[-2, 24, "party/wooden_crate_02"], [2, 9.4, "party/Barrel_01"], [-2, -4.8, "party/utility_box_02"], [2, -22, "party/wooden_crate_02"], [-2, -24, "party/Barrel_01"], [2, 13.2, "party/cardboard_box_01"]] as [number, number, PropId][]) k.prop(id, x, 0, z, id === "party/utility_box_02" ? Math.PI / 2 : z);
  k.prop("party/tool_cart", -1.8, 0, 1.9, 1.5);
}

function roof(k: Kit) {
  // two skylights over the corridor: moonlight in, grapplers in
  const holes = [9, -15];
  // it runs through under the parapet, and is drawn as far as that so their edges don't fight
  const deck = (x0: number, x1: number, z0: number, z1: number) => instead(k, () => slabShape(k, "slab", x0, x1, ROOM, RY, z0, z1), (g) => g.slab("slab", x0, Math.min(x1, 12), ROOM, RY, z0, z1, { bevel: 0 }));
  let z = 30; for (const h of [...holes, -99]) { const lo = h === -99 ? -30 : h + 2; deck(-12, 12.3, lo, z); if (h !== -99) { deck(-12, -1.7, h - 2, h + 2); deck(1.7, 12.3, h - 2, h + 2); const kerb = (g: Kit, m: "panel" | "paint", o: { tint?: number }) => { for (const s of [-1, 1]) { g.slab(m, s * 1.7, s * 1.86, RY, RY + 0.34, h - 2.1, h + 2.1, o); g.slab(m, -1.86, 1.86, RY, RY + 0.34, h + s * 2, h + s * 2.15, o); } }; instead(k, () => kerb(k, "panel", {}), (g) => kerb(g, "paint", { tint: 0x8d9698 })); } z = h - 2; }
  k.wall("concrete", "z", 12.15, -30, 30, RY, RY + 0.85, T, [{ at: 14, w: 1.9, h: 0.85 }, { at: -14, w: 1.9, h: 0.85 }]);
  for (const s of [-1, 1]) k.wall("concrete", "x", s * 29.85, -12, 12, RY, RY + 0.85, T);
  for (const [x, zz, w, d] of [[7, 22, 2.4, 3.2], [-6, 14, 3, 2.2], [6.4, 2, 2.2, 4], [-7, -9, 2.4, 3], [6.8, -21, 3, 2.4]] as const) { instead(k, () => { shape(k, "enamel", x, RY, zz, w, 1.35, d, { tint: 0x9aa6ab }); tubeShape(k, "panel", x, RY + 1.35, zz, 0.55, 0.55, 0.22, 18, { tint: 0x3a4046 }); }, (g) => out.cooler(g, [x, RY, zz], w, d)); const f = zz > 0 ? 1 : -1; post([x, RY, zz + f * (d / 2 + 0.7)], [x + w / 2 + 0.7, RY, zz + f * 0.4]); }
  for (const s of [-1, 1]) { instead(k, () => { stairShape(k, "tread", 13.25, 0, s * 21.4, s > 0 ? -1 : 1, 1.7, 6.4, RY); slabShape(k, "tread", 12.3, 14.1, RY - 0.14, RY, s * 14 - 1, s * 14 + 1); }, (g) => { out.steps(g, 13.25, s * 21.4, s > 0 ? -1 : 1, 1.7, 6.4, RY); out.landing(g, s * 14, RY); }); post([9.5, RY, s * 16.5], [11.5, RY, s * 16.5], { marksman: true }); }
  seen(k, (g) => { out.pipes(g, [6.2, RY, 3.9], [6.2, RY, 20.5]); out.pipes(g, [-6.4, RY, -7.6], [-6.4, RY, 13]); out.pipes(g, [6.4, RY, -19.9], [6.4, RY, 0.1]); });
  for (const zz of [20, 8, -8, -20]) post([-9.6, RY, zz + (zz > 0 ? 1.8 : -1.8)], [-11.3, RY, zz], { marksman: true });
}

function station(k: Kit) {
  const X0 = -27, X1 = -12.15, A = -20.7, B = -17.3, E = 28;
  const wins: Opening[] = [20, 8, -8, -20].map((at) => ({ at, w: 2.8, h: 1.5, sill: RY + 0.9 }));
  k.wall("whiteTile", "z", X1, -40, 40, 0, HALL, T, [{ at: 34, w: 2.6, h: 3 }, { at: -34, w: 2.6, h: 3 }, ...ROOMS.w.map((r) => ({ at: r.back!, w: 1.8, h: 2.5 })), ...wins]);
  k.wall("whiteTile", "z", X0, -40, 40, -1.3, HALL, 0.5); for (const s of [-1, 1]) k.wall("whiteTile", "x", s * 40, X0, X1, 0, HALL, 0.5);
  k.slab("granite", B, X1, -1.4, 0.02, -40, 40, { bevel: 0.02 }); k.slab("granite", X0, A, -1.4, 0.02, -40, 40, { bevel: 0.02 });
  for (const s of [-1, 1]) { k.slab("granite", A, B, -0.22, 0.02, Math.min(s * E, s * 40), Math.max(s * E, s * 40), { bevel: 0 }); k.slab("slab", A, B, -1.4, -0.2, Math.min(s * E, s * (E + 0.4)), Math.max(s * E, s * (E + 0.4)), { bevel: 0, tint: 0x222222 }); k.stairs("slab", B - 0.85, -1.15, s * 25.4, s > 0 ? "z+" : "z-", 1.6, 2.6, 1.17); }
  k.slab("gravel", A, B, -1.4, -1.15, -E, E, { bevel: 0, tint: 0x8d8f94 });
  for (const x of [A, B]) { const d = x === A ? -1 : 1; unseen(k, () => slabShape(k, "plaster", x + d * 0.12, x + d * 0.5, 0.021, 0.032, -40, 40, { solid: false, tint: 0xf2c14a })); }
  for (const x of [-19.7, -18.3]) unseen(k, () => slabShape(k, "profile", x - 0.04, x + 0.04, -1.15, -0.98, -E, E, { solid: false, tint: 0xb4b9bd })); for (let z = -27; z < 28; z += 0.9) block(k, "woodLight", -19, -1.16, z, 2.3, 0.08, 0.24, { solid: false, tint: 0x6d6158 });
  // vault ribs and long lights
  k.slab("concrete", X0 - 0.2, X1 + 0.2, HALL, HALL + 0.4, -40, 40, { bevel: 0 });
  for (let z = -36; z <= 36; z += 6) {
    block(k, "concrete", (X0 + X1) / 2, HALL - 0.55, z, X1 - X0, 0.55, 0.5, {}, HIDE.top | HIDE.left | HIDE.right);
    for (const x of [-15.6, -23.2]) { block(k, "granite", x, 0, z, 0.86, 0.3, 0.86); tubeShape(k, "whiteTile", x, 0.3, z, 0.34, 0.34, HALL - 0.8, 20); tube(k, "whiteTile", x, 0.3, z, 0.34, HALL - 0.8, 20, 0xffffff); instead(k, () => tubeShape(k, "panel", x, 2.5, z, 0.36, 0.36, 0.34, 20, { solid: false, tint: 0x2e8a8a }), (g) => { tube(g, "whiteTile", x, 2.44, z, 0.347, 0.46, 20, 0x3f9a98); for (const y of [2.42, 2.88]) tube(g, "paint", x, y, z, 0.354, 0.035, 20, 0xe0a83a); tube(g, "whiteTile", x, 0.3, z, 0.347, 0.16, 20, 0x3a6a6a); }); const f = z > 0 ? 1 : -1; if (Math.abs(z) > 3 && Math.abs(z) < 33) post([x, 0, z + f * 0.95], [x + (x < -20 ? 0.95 : k.rand() < 0.5 ? 0.95 : -0.95), 0, z + f * 0.5]); }
    if (z < 36) for (const x of [-14, -24.8]) strip(k, x, HALL - 0.2, z + 3, "z", 4.4, x === -14 ? 34 : 22, "lampWarm");
  }
  for (const z of [30, 12, -12, -30]) unseen(k, () => { shape(k, "panel", -14.6, 3.1, z, 2.6, 0.5, 0.12, { solid: false, tint: 0x1d2529 }); shape(k, "lampTeal", -14.6, 3.2, z, 2.3, 0.06, 0.14, { solid: false }); for (const s of [-1, 1]) shape(k, "panel", -14.6 + s, 3.6, z, 0.04, HALL - 3.6, 0.04, { solid: false }); });
  for (const z of [21, 9, -9, -21]) for (const [x, yaw] of [[-12.9, -Math.PI / 2], [-26.3, Math.PI / 2]] as const) { hidden(k, "painted_wooden_bench", x, 0, z, yaw); seen(k, (g) => stop.bench(g, [x, 0.02, z], yaw)); }
  seen(k, stop.dress); for (const z of [35, -35]) k.prop("party/concrete_road_barrier", -19, 0, z, 0);
  train(k, A + 0.12, B - 0.12, -10.5, 10.5);
}

function train(k: Kit, x0: number, x1: number, z0: number, z1: number) {
  const L = z1 - z0, H = 2.55, red = 0xc2412d;
  const cuts: Opening[] = [-7.4, 0, 7.4].map((at) => ({ at, w: 1.7, h: 2.15 })); for (const at of [-3.7, 3.7]) cuts.push({ at, w: 3.4, h: 0.95, sill: 1.05 });
  instead(k, () => {
    slabShape(k, "rubber", x0, x1, -0.16, 0.03, z0, z1, { tint: 0x9aa0a6 }); slabShape(k, "enamel", x0 + 0.1, x1 - 0.1, -0.95, -0.16, z0 + 0.4, z1 - 0.4, { tint: 0x33383d });
    for (const x of [x0 + 0.05, x1 - 0.05]) { k.wall("enamel", "z", x, z0, z1, 0.03, H, 0.1, cuts, { tint: 0xc9d2d3 }); const o = x < -19 ? -1 : 1; for (const [a, b] of [[z0, -8.3], [-6.5, -0.9], [0.9, 6.5], [8.3, z1]] as const) { slabShape(k, "enamel", x + o * 0.05, x + o * 0.065, 0.66, 0.96, a, b, { solid: false, tint: red }); } }
    for (const [z, s] of [[z0, -1], [z1, 1]] as const) { k.wall("enamel", "x", z - s * 0.05, x0, x1, 0.03, H, 0.1, [{ at: (x0 + x1) / 2, w: 1.1, h: 2.1 }], { tint: red }); for (const e of [-1, 1]) shape(k, "lampWarm", (x0 + x1) / 2 + e * 1.1, 0.75, z + s * 0.02, 0.26, 0.14, 0.05, { solid: false }); }
    slabShape(k, "enamel", x0 - 0.02, x1 + 0.02, H, H + 0.22, z0, z1, { tint: 0xaab2b5 }); shape(k, "enamel", (x0 + x1) / 2, H + 0.22, 0, 1.6, 0.28, L * 0.5, { tint: 0x7d868a });
  }, (g) => stop.carriage(g, x0, x1, z0, z1, H, cuts));
  strip(k, (x0 + x1) / 2, H, -5, "z", 6, 10, "lampCool"); strip(k, (x0 + x1) / 2, H, 5, "z", 6, 10, "lampCool");
  unseen(k, () => {
    for (const z of [-3.7, 3.7]) for (const [x, s] of [[x0 + 0.4, 1], [x1 - 0.4, -1]] as const) { shape(k, "cloth", x, 0.03, z, 0.5, 0.42, 3.1, { tint: 0x2e6d70 }); shape(k, "cloth", x - s * 0.2, 0.45, z, 0.12, 0.5, 3.1, { tint: 0x2e6d70 }); }
    for (const z of [-5.9, -1.5, 1.5, 5.9]) tubeShape(k, "enamel", (x0 + x1) / 2, 0.03, z, 0.02, 0.02, H, 8, { solid: false, tint: 0xe9b83e });
  });
  for (const at of [-7.4, 7.4]) { const f = at > 0 ? 1 : -1; post([x0 + 0.9, 0.03, at + f * 1.5], [x1 - 0.3, 0.03, at + f * 0.3]); post([x1 - 0.9, 0.03, at + f * 1.5], [x1 + 0.7, 0, at]); }
}

function yard(k: Kit) {
  const X = 25.5;
  const tarmac = (g: Kit, tint: number) => { g.slab("slab", 12.3, X, -0.4, 0, -44, 44, { bevel: 0, tint }); for (const s of [-1, 1]) g.slab("slab", -12.3, 12.3, -0.4, 0, Math.min(s * 30, s * 44), Math.max(s * 30, s * 44), { bevel: 0, tint }); }; instead(k, () => tarmac(k, 0x8f98a2), (g) => tarmac(g, ground.TARMAC));
  k.wall("concrete", "z", X, -44, 44, 0, 6.2, 0.5); for (const s of [-1, 1]) k.wall("concrete", "x", s * 43.7, -12.3, X, 0, 6.2, 0.5);
  for (let z = -42; z <= 42; z += 6) k.box("concrete", X - 0.35, 0, z, 0.3, 6.4, 0.5);
  const TEAL = 0x3f8f92, RUST = 0xc4623a, SAND = 0xd8b066, BONE = 0xcfd3cf;
  const stand = out.containers();
  const can = (x: number, y: number, z: number, tint: number, yaw = 0) => {
    const w = yaw ? 6.05 : 2.44, d = yaw ? 2.44 : 6.05, o = { tint, solid: false, bevel: 0 };
    instead(k, () => {
    shape(k, "corrugated", x, y, z, w, 2.6, d, { tint });
    for (const a of [-1, 1]) for (const b of [-1, 1]) shape(k, "enamel", x + a * (w / 2 - 0.06), y, z + b * (d / 2 - 0.06), 0.2, 2.6, 0.2, o);
    for (const q of [0, 2.46]) for (const a of [-1, 1]) { shape(k, "enamel", x + a * (w / 2 - 0.04), y + q, z, 0.14, 0.14, d, o); shape(k, "enamel", x, y + q, z + a * (d / 2 - 0.04), w, 0.14, 0.14, o); }
    // door bars on the end that faces the lane
    for (const e of [-1, 1]) for (const t of [-0.75, -0.3, 0.3, 0.75]) tubeShape(k, "enamel", yaw ? x + e * (w / 2 + 0.05) : x + t, y + 0.15, yaw ? z + t : z + e * (d / 2 + 0.05), 0.022, 0.022, 2.3, 6, { solid: false, tint: 0xb9c0c2 });
    }, (g) => stand(g, [x, y, z], yaw ? (z > 0 ? 1 : 3) : z > 0 ? 0 : 2, tint, x < 23 ? undefined : z > 0 ? 1 : -1));
  };
  can(23.4, 0, 27, RUST); can(23.4, 2.6, 27.4, TEAL); can(17.2, 0, 33.2, SAND, 1); can(18.8, 0, 11, TEAL); can(23.6, 0, 2.5, BONE); can(23.6, 0, -4, RUST); can(23.6, 2.6, -0.6, SAND); can(18.4, 0, -12.5, RUST); can(17.6, 0, -33.5, TEAL, 1); can(23.4, 0, -26.5, SAND); can(23.4, 2.6, -26.8, BONE);
  // one container you can run straight through
  instead(k, () => { for (const x of [17.35, 19.75]) slabShape(k, "corrugated", x - 0.05, x + 0.05, 0, 2.6, -25, -19, { tint: BONE }); slabShape(k, "corrugated", 17.3, 19.8, 2.5, 2.62, -25, -19, { tint: BONE }); shape(k, "lampTeal", 18.55, 2.42, -22, 0.08, 0.05, 3, { solid: false }); }, (g) => { out.through(g, [18.55, 0, -22], BONE); g.box("lampTeal", 18.55, 2.42, -22, 0.08, 0.05, 3, { solid: false, bevel: 0 }); }); k.lamp([18.55, 2.1, -22], 0x6fe6dc, 6, 6);
  for (const [x, z, f] of [[18.8, 11, 1], [18.4, -12.5, -1], [23.4, 27, 1], [23.4, -26.5, -1], [23.6, 3, 1], [23.6, -4, -1]] as const) { post([x, 0, z + f * 3.8], [x - 1.9, 0, z + f * 3.6]); if (x < 20) post([x + 0.6, 0, z + f * 3.9], [x + 2.1, 0, z + f * 3.5]); }
  post([18.5, 0, -26.4], [18.5, 0, -23.8], { crouch: true }); post([17.2, 0, 35.2], [13.4, 0, 34.4]); post([17.6, 0, -35.4], [13.8, 0, -34.6]);
  for (const [x, z, y] of [[15.6, 4, 0.1], [20.8, 18.5, 1.5], [15.4, -5.5, 0], [21, -17, 1.4], [6, 35.5, 0.1], [-5, 36.4, -0.1], [-6, -35.6, 0.05], [5, -36.2, 0], [0, 33.2, 0], [0, -33.4, 0.1]] as const) { k.prop("party/concrete_road_barrier", x, 0, z, y); const f = z > 0 ? 1 : -1; post([x, 0, z + f * 0.9], [x + 1.35, 0, z + f * 0.7], { crouch: true }); }
  for (const [x, z] of [[14.6, 29], [24.4, 12], [14.4, -1.2], [24.4, -12], [14.6, -29.2]] as const) { k.prop("party/Barrel_01", x, 0, z, x); k.prop("party/Barrel_01", x + 0.1, 0, z + 0.65, z); }
  k.prop("covered_car", -8.6, 0, 40.4, 1.5); k.prop("covered_car", 8.4, 0, -40.6, 1.7); k.prop("party/wooden_crate_02", 14.4, 0, 8.4, 0.3); k.prop("party/wooden_crate_01", 14.3, 0, 7.3, 1);
  // floodlights
  for (const [x, z, s] of [[24.9, 20, -1], [24.9, -8, -1], [24.9, -34, -1], [24.9, 38, -1]] as const) { instead(k, () => { tubeShape(k, "profile", x, 0, z, 0.08, 0.06, 7.4, 10, { tint: 0x4a5056 }); shape(k, "panel", x + s * 0.45, 7.2, z, 1.1, 0.12, 0.5, { solid: false, tint: 0x4a5056 }); }, (g) => out.floodlight(g, x, z, s, z > 30 ? 1 : z > 0 ? 2 : z > -20 ? 3 : 4)); k.box("lampAmber", x + s * 0.55, 7.13, z, 0.8, 0.07, 0.38, { solid: false }); k.lamp([x + s * 1.4, 6.5, z], 0xffa552, 210, 20); }
  for (const z of [27, 8, -6, -25]) { k.box("lampCool", 12.42, 3.3, z, 0.14, 0.1, 1.3, { solid: false }); k.lamp([13.2, 3.1, z], 0xd6e6ff, 26, 11); }
  for (const s of [-1, 1]) { k.wall("concrete", "x", s * 30.1, -12.3, 12.3, 0, RY, 0.36, [{ at: 0, w: CW * 2, h: 3 }], { draw: { min: [0.018, 0, 0], max: [-0.018, 0, 0] } }); instead(k, () => slabShape(k, "panel", -3.6, 3.6, 3.05, 3.2, Math.min(s * 30, s * 32.2), Math.max(s * 30, s * 32.2), { tint: 0x2e6d70 }), (g) => out.canopy(g, s > 0 ? 1 : -1, s > 0 ? "NIGHT SHIFT" : "STAFF ONLY")); strip(k, 0, 3.05, s * 31.3, "x", 4, 14, "lampWarm"); for (const e of [-1, 1]) { k.box("lampCool", e * 9, 3.2, s * 30.34, 1.2, 0.09, 0.1, { solid: false }); k.lamp([e * 9, 3, s * 31.2], 0xd6e6ff, 16, 9); post([e * 4.4, 0, s * 31.6], [e * 1.9, 0, s * 31]); } }
  seen(k, out.walls);
  // city past the wall
  for (let i = 0; i < 40; i++) {
    const a = k.rand(-0.2, Math.PI * 1.25) - 0.3, r = k.rand(62, 110), x = Math.cos(a - Math.PI / 2.4) * r, z = Math.sin(a - Math.PI / 2.4) * r * 1.1; if (Math.abs(x) < 30 && Math.abs(z) < 54) continue;
    const w = k.rand(8, 16), h = k.rand(12, 38), d = k.rand(8, 16); shape(k, "concrete", x, -1, z, w, h, d, { solid: false, tint: 0x8088a0 }); const lit: out.Lit[] = [], glow = { solid: false, tint: 0x6a6a6a };
    for (let n = 0; n < 9; n++) { const fy = 2 + Math.floor(k.rand(0, h / 3 - 1)) * 3, q: out.Lit = k.rand() < 0.5 ? ["x", x - Math.sign(x) * (w / 2 + 0.05), fy, z + k.rand(-d / 2 + 1, d / 2 - 1)] : ["z", x + k.rand(-w / 2 + 1, w / 2 - 1), fy, z - Math.sign(z) * (d / 2 + 0.05)]; shape(k, "lampWarm", q[1], q[2], q[3], q[0] === "x" ? 0.1 : 0.9, 1.1, q[0] === "x" ? 0.9 : 0.1, glow); lit.push(q); }
    seen(k, (g) => out.tower(g, x, z, w, h, d, lit));
  }
  for (const [x, z] of [[44, -30], [49, -22]] as const) { k.cyl("concrete", x, 0, z, 3, 2, 46, 20, { solid: false }); k.cyl("lampAmber", x, 46, z, 0.25, 0.25, 0.4, 8, { solid: false, tint: 0xff5544 }); }
}

const ORDER = ["concrete", "shipPaint", "paint", "whiteTile", "pane", "slab", "granite", "rubber"] as const;
function build(k: Kit) {
  posts.length = 0;
  // walls first and floors last: a frame draws the surfaces in this order, and what's behind something already drawn is skipped
  for (const s of ORDER) batch(k, s);
  // what lies on the floors is drawn before them, so the floor underneath it costs nothing
  seen(k, (g) => { ground.yard(g); ground.corridor(g); ground.platform(g); ground.rooms(g); });
  corridor(k); rooms(k, "w"); rooms(k, "e"); roof(k); station(k); yard(k);
  k.clip(-28, 26, 12, 13, -45, 45); k.clip(25.2, 28, 0, 13, -45, 45); k.clip(-13, 26, 6, 13, 43.4, 46); k.clip(-13, 26, 6, 13, -46, -43.4);
  for (const s of [-1, 1]) k.clip(-13, -12, HALL, 13, Math.min(s * 40, s * 45), Math.max(s * 40, s * 45));
  k.clip(-31, -26.9, HALL, 13, -45, 45); for (const s of [-1, 1]) k.clip(-31, -12, HALL, 13, Math.min(s * 39.9, s * 45), Math.max(s * 39.9, s * 45)); // station roof
  for (const s of [-1, 1]) { k.wall("concrete", "z", -12.15, Math.min(s * 40, s * 44), Math.max(s * 40, s * 44), 0, HALL, T); }
}

const annex: MapPlan = {
  id: "annex",
  sound: { music: "annex", bed: "annex" },
  bounds: { min: [-27.5, -1.6, -44], max: [26, 9.5, 44] },
  sky: { hdr: "qwantani_moonrise_puresky", sunAzimuth: 1.15, sunColor: [0.8, 1.15, 1.9], skyScale: 0.26 },
  look: { exposure: 1.55, fogDensity: 0.009, fogHeight: 7, fogTint: [0.85, 0.95, 1.1], shafts: 1.4, lift: [0.0, 0.006, 0.016], gain: [1.0, 1.0, 1.02], saturation: 1.08, bloom: 0.1 },
  uniform: { enemy: 0x34373f, friend: 0x7d8a94 },
  lanes: [
    [[0, 0, 38], [0, 0, 26], [1, 0, 12], [-0.8, 0, 0], [0.8, 0, -12], [0, 0, -26], [0, 0, -38]],
    [[-14, 0, 37], [-14, 0, 20], [-14, 0, 0], [-14, 0, -20], [-14, 0, -37]],
    [[15.4, 0, 38], [15.8, 0, 24], [15.6, 0, 6], [15.6, 0, -14], [15.4, 0, -38]],
  ],
  spawns: [
    [[-4, 0, 41], [4, 0, 41], [10, 0, 40], [14, 0, 40.5], [-14.5, 0, 38], [-24, 0, 38]],
    [[-4, 0, -41], [3, 0, -41], [-10, 0, -40], [14, 0, -40.5], [-14.5, 0, -38], [-24, 0, -38]],
  ],
  posts,
  menu: { pos: [-14.4, 1.7, 27], look: [-17, 1.9, 0] },
  // the platform's electrics, the yard's floodlight generator, and air handling over the corridor
  ambience: [
    { cue: "metro", at: [-19.5, 2.5, 0], radius: 26, gain: 0.9 },
    { cue: "generator", at: [24.2, 0.9, 12], radius: 18, gain: 0.8 },
    { cue: "aircon", at: [0, 3.3, -14], radius: 14, gain: 0.6 },
  ],
  build,
};
export default annex;
