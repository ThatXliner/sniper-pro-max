import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
import type { GunModel, HandRig } from "./models";
import { MOUNT, SHELL_GUNS } from "./models";

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
type V3 = readonly [number, number, number];
/** How bent every joint of a hand is, in radians. Four numbers for each finger from the index to the little one: knuckle, middle, tip, then how far it leans toward the thumb. Then the thumb: folds, twists, leans in, and its two joints. */
export type Curl = readonly number[];
export const JOINTS = 21, FINGERS = ["index", "middle", "ring", "little"] as const;
const four = (a: number, b: number, c: number, fan = 0, more = 0) => [0, 1, 2, 3].flatMap((i) => [a + i * more, b + i * more, c, fan * (1.5 - i)]);
/** Shapes a hand makes when it isn't pressed against anything that says otherwise. */
export const SHAPE = {
  open: [...four(0.12, 0.22, 0.12, 0.05), 0, 0, 0, 0.1, 0.1], easy: [...four(0.42, 0.55, 0.3, 0, 0.07), 0.1, 0, 0.12, 0.2, 0.25], reach: [...four(0.3, 0.45, 0.25, 0.06, 0.03), 0, 0, -0.05, 0.1, 0.15],
  fist: [...four(1.4, 1.6, 0.85, 0, 0.02), 0.27, -0.67, 0.17, 0.9, 0.86], pinch: [0.75, 0.85, 0.35, -0.02, 0.8, 0.85, 0.35, 0, 1.0, 1.0, 0.5, 0, 1.1, 1.1, 0.5, 0, 0.42, 0.25, 0.42, 0.3, 0.35],
} satisfies Record<string, Curl>;
/** As far as a hand closes. */
const SHUT: Curl = [...four(1.5, 1.75, 1.15), 0.35, -0.67, 0.25, 0.95, 0.95];

/** Turns a hand so its palm faces one way and its fingers lie along another, as nearly as they can. */
export const facing = (palm: V3, fingers: V3) => { const y = v(...palm).normalize().negate(), z = v(...fingers).negate(); z.addScaledVector(y, -z.dot(y)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v().crossVectors(y, z), y, z)); };

/** Where a hand is, how it's turned and how it's bent. */
export interface Hold { pos: THREE.Vector3; quat: THREE.Quaternion; curl: number[]; /** the moving part it's on, if not the gun itself */ on: THREE.Object3D | null; /** the point it turns about when it doesn't turn as far as the part does, and what share of the turn it takes */ knuckle?: { at: THREE.Vector3; share: number } }
export const hold = (): Hold => ({ pos: v(), quat: new THREE.Quaternion(), curl: [...SHAPE.easy], on: null });

/** A glove with bones in it. Its middle is the skin in the middle of the palm: fingers along -Z, palm down. */
export class Glove {
  readonly root: THREE.Object3D; private fingers: { o: THREE.Object3D; rest: THREE.Quaternion }[]; private arm: { o: THREE.Object3D; rest: THREE.Quaternion; up: THREE.Quaternion; along: THREE.Vector3 }; private e = new THREE.Euler(); private q = new THREE.Quaternion();
  /** where the wrist is, in the hand's own space */ readonly wrist: THREE.Vector3;
  constructor(rig: HandRig, /** 1 for a right hand, -1 for a left */ readonly side: 1 | -1) {
    // without this, three goes through every corner of the skin the first time it draws a hand. It's only for the order things are drawn in
    rig.root.traverse((o) => { if (o instanceof THREE.SkinnedMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.boundingSphere = o.geometry.boundingSphere; } });
    this.root = rig.root; const S = side > 0 ? "R" : "L", bone = (n: string) => { const o = rig.root.getObjectByName(n + S)!; return { o, rest: o.quaternion.clone() }; };
    this.fingers = [...FINGERS, "thumb"].flatMap((f) => [0, 1, 2].map((i) => bone(f + i))); const a = bone("arm"); /* thin enough to stay inside a sleeve when the wrist bends */ a.o.scale.set(0.84, 1, 0.84); rig.root.position.set(0, 0, 0); rig.root.quaternion.identity(); rig.root.updateMatrixWorld(true);
    this.wrist = a.o.getWorldPosition(v()); const up = a.o.parent!.getWorldQuaternion(new THREE.Quaternion()); this.arm = { ...a, up: up.invert(), along: v(0, 1, 0).applyQuaternion(a.o.getWorldQuaternion(new THREE.Quaternion())) };
  }
  bend(c: ArrayLike<number>) {
    const { e, q, side, fingers } = this, set = (i: number, x: number, y: number, z: number) => { const f = fingers[i]!; f.o.quaternion.copy(f.rest).multiply(q.setFromEuler(e.set(-x, y * side, z * side))); };
    for (let f = 0; f < 4; f++) { const k = f * 4; set(f * 3, c[k]!, 0, c[k + 3]!); set(f * 3 + 1, c[k + 1]!, 0, 0); set(f * 3 + 2, c[k + 2]!, 0, 0); }
    set(12, c[16]!, c[17]!, c[18]!); set(13, c[19]!, 0, 0); set(14, c[20]!, 0, 0);
  }
  /** Points the forearm `way`, in the hand's own space, as far as a wrist goes. Returns where it ended up pointing. */
  aim(way: THREE.Vector3) {
    const { o, rest, up, along } = this.arm, turn = new THREE.Quaternion().setFromUnitVectors(along, way), a = 2 * Math.acos(Math.min(1, Math.abs(turn.w))); if (a > 1.15) turn.slerp(new THREE.Quaternion(), 1 - 1.15 / a);
    o.quaternion.copy(up).multiply(turn).multiply(up.clone().invert()).multiply(rest); return along.clone().applyQuaternion(turn);
  }
  /** Where the finger and thumb meet, in the hand's own space. */
  pinch(c: Curl) { this.bend(c); const { root } = this, parent = root.parent, p = root.position.clone(), q = root.quaternion.clone(); root.removeFromParent(); root.position.set(0, 0, 0); root.quaternion.identity(); root.updateMatrixWorld(true); const a = this.flesh(0, 2, []).at(-1)!, b = this.flesh(4, 2, []).at(-1)!; root.position.copy(p); root.quaternion.copy(q); parent?.add(root); return new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }
  /** Middles and sizes of the balls that stand in for a finger's flesh, from joint `from` out. Finger 4 is the thumb. */
  flesh(f: number, from: number, out: THREE.Vector4[]) {
    out.length = 0; const r = [0.0092, 0.0094, 0.0088, 0.0078, 0.0108][f]!;
    for (let i = from; i < 3; i++) { const o = this.fingers[f * 3 + i]!.o, next = i < 2 ? this.fingers[f * 3 + i + 1]!.o.position.y : [0.022, 0.024, 0.024, 0.02, 0.021][f]!; for (const u of i < 2 ? [0.3, 0.65, 0.98] : [0.4, 0.85]) { const p = v(0, next * u, 0).applyMatrix4(o.matrixWorld); out.push(new THREE.Vector4(p.x, p.y, p.z, r * (i === 2 ? 0.9 : 1))); } }
    return out;
  }
}

/** Where to put a hand, in words a hand would understand. */
export interface Grip {
  /** the part it takes hold of, or the gun's body */ on?: THREE.Object3D | null; /** what it touches, when that's more than the part */ also?: THREE.Object3D[];
  /** a point on the thing, and which point of the hand goes there: 0 is the middle of the palm, minus is toward the fingertips */ at: V3; seat?: V3;
  palm: V3; fingers: V3;
  /** how it starts, and how far it may close */ from?: Curl; shut?: Curl; /** fingers that stay as they start, by number; 4 is the thumb */ still?: number[];
  /** leave it where it was put, without sliding it in until the palm touches */ exact?: boolean;
}
const near = 0.16;
/** The triangles of some things within reach of a point. */
function skin(things: THREE.Object3D[], at: THREE.Vector3, skip: Set<THREE.Object3D>): MeshBVH | null {
  const out: number[] = [], a = v(), b = v(), c = v(), box = new THREE.Box3(), reach = new THREE.Box3(at.clone().subScalar(near), at.clone().addScalar(near));
  const visit = (o: THREE.Object3D) => {
    if (skip.has(o)) return; const m = o as THREE.Mesh;
    if (m.isMesh) { const g = m.geometry, p = g.getAttribute("position"), n = g.index?.count ?? p.count, id = (i: number) => g.index?.getX(i) ?? i; for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, id(i)).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(p, id(i + 1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(p, id(i + 2)).applyMatrix4(m.matrixWorld); if (reach.intersectsBox(box.setFromPoints([a, b, c]))) out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); } }
    for (const k of o.children) visit(k);
  };
  things.forEach(visit); if (!out.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3)); return new MeshBVH(g);
}
/** Puts a hand on something the way a hand does it: the palm goes in until it touches, then every finger closes, knuckle first, until the next bit of it would go through. `root` has to be at 0. */
export function grasp(glove: Glove, root: THREE.Object3D, g: Grip, skip: THREE.Object3D[] = []): Hold {
  const on = g.on ?? null, quat = facing(g.palm, g.fingers), seat = v(...(g.seat ?? [0, 0, 0])), at = v(...g.at), palm = v(...g.palm).normalize(), pos = at.clone().sub(seat.clone().applyQuaternion(quat)), curl = [...(g.from ?? SHAPE.open)], shut = g.shut ?? SHUT;
  const bvh = skin(on ? [on, ...(g.also ?? [])] : [root], at, new Set(skip.filter((o) => o !== on && !g.also?.includes(o)))), hit = { point: v(), distance: 0, faceIndex: 0 }, touches = (p: THREE.Vector3, r: number) => !!bvh!.closestPointToPoint(p, hit, 0, r); if (!bvh) return { pos, quat, curl, on };
  if (!g.exact) {
    const pads = ([[0, 0, 0.012], [0, 0, 0.03], [0, 0, -0.02], [0.018, 0, 0], [-0.018, 0, 0], [0.015, 0, -0.022], [-0.015, 0, -0.022]] as V3[]).map(([x, , z]) => v(x, 0.012, z).applyQuaternion(quat)); let d = -0.05;
    while (d < 0.035 && !pads.some((q) => touches(q.clone().add(pos).addScaledVector(palm, d), 0.0125))) d += 0.0015; if (d < 0.035) pos.addScaledVector(palm, d);
  }
  const { root: hand } = glove, parent = hand.parent; hand.removeFromParent(); hand.position.copy(pos); hand.quaternion.copy(quat); const balls: THREE.Vector4[] = [], p = v();
  const free = (f: number, joint: number) => { glove.bend(curl); hand.updateMatrixWorld(true); return !glove.flesh(f, joint, balls).some((b) => touches(p.set(b.x, b.y, b.z), b.w)); };
  for (let f = 0; f < 4; f++) if (!g.still?.includes(f)) for (let j = 0; j < 3; j++) { const k = f * 4 + j, step = 0.06; while (curl[k]! < shut[k]!) { curl[k]! += step; if (!free(f, j)) { curl[k]! -= step; break; } } }
  if (!g.still?.includes(4)) { const from = curl.slice(16), N = 24; for (let n = 1; n <= N; n++) { for (let i = 0; i < 5; i++) curl[16 + i] = from[i]! + (shut[16 + i]! - from[i]!) * (n / N); if (!free(4, 0)) { for (let i = 0; i < 5; i++) curl[16 + i] = from[i]! + (shut[16 + i]! - from[i]!) * ((n - 1) / N); break; } } for (let j = 19; j < 21; j++) while (curl[j]! < shut[j]!) { curl[j]! += 0.06; if (!free(4, j - 18)) { curl[j]! -= 0.06; break; } } }
  if (parent) parent.add(hand); return { pos, quat, curl, on };
}

export type HoldName = "grip" | "fore" | "knob" | "mag" | "seat" | "slap" | "load";
type Holds = Partial<Record<HoldName, Hold>> & { grip: Hold; fore: Hold };
/** The trigger finger lies along the guard until it's wanted. */
const TRIGGER = [0.35, 0.62, 0.3, 0.02];
/** A drum is held by its rim, low on the left, with the fingers round the front of it. */
const drum = (b: THREE.Box3, z: number): Pick<Grip, "at" | "palm" | "fingers" | "seat"> => { const r = b.max.x; return { at: [-0.84 * r, b.min.y + r * 0.46, z + 0.004], palm: [0.84, 0.54, 0], fingers: [0.1, 0, -1], seat: [0, 0, -0.012] }; };
/** Where both hands go on a gun, worked out from its own shape with whatever is fitted to it. The gun must be at rest. */
export function holdsOf(g: GunModel, model: string, parts: { under?: string }, R: Glove, L: Glove): Holds {
  const { root, at, bolt, mag } = g, home = root.parent; root.removeFromParent(); root.position.set(0, 0, 0); root.quaternion.identity(); root.updateMatrixWorld(true);
  const bones = [bolt, mag, g.breech?.lever, g.breech?.block, g.breech?.hammer, g.breech?.round, g.toy?.lever, g.toy?.thong, g.toy?.tube, g.toy?.stream, g.flint?.hammer, g.flint?.frizzen, g.flint?.ramrod, g.flint?.round, g.stuff?.load, g.stuff?.lid].filter((o): o is THREE.Object3D => !!o), out = {} as Holds;
  const put = (n: HoldName, hand: Glove, grip: Grip) => { out[n] = grasp(hand, root, grip, bones); }, box = mag ? new THREE.Box3().setFromObject(mag) : null, pump = SHELL_GUNS.has(model), small = model === "service_pistol" || model === "deagle" || model === "firework";
  const m = MOUNT[model];
  // right hand: the web high on the back of the grip, three fingers round it, one for the trigger
  put("grip", R, { at: small ? [0.012, -0.034, 0.034] : [0.016, -0.045, 0.074], palm: [-1, 0, -0.42], fingers: [-0.35, -0.22, -1], from: [...TRIGGER, ...four(0.12, 0.2, 0.1).slice(4), 0, 0, 0, 0, 0.1], still: [0] });
  if (small) put("fore", L, { at: [-0.018, -0.045, 0.012], palm: [1, 0.05, -0.1], fingers: [0.4, -0.35, -1], from: SHAPE.open });
  else if (parts.under === "foregrip" && m) put("fore", L, { at: [-0.012, m.under[0] - 0.045, m.under[1]], palm: [1, 0, -0.15], fingers: [0.1, 0.05, -1] });
  else if (model === "potato" || model === "paintball") put("fore", L, { at: [-0.014, at.fore.y - 0.01, at.fore.z + 0.004], palm: [1, 0, -0.2], fingers: [0.1, 0.05, -1], seat: [0, 0, -0.015] });
  else put("fore", L, { at: [-0.004, at.fore.y - 0.02, at.fore.z], also: [], on: pump ? bolt : null, palm: [0.32, 1, 0.05], fingers: [0.62, 0.1, -0.8], seat: [0, 0, -0.012] });
  if (bolt && !pump && !small) put("knob", R, { on: bolt, at: [at.knob.x, at.knob.y, at.knob.z], seat: [0.004, -0.012, -0.05], exact: true, palm: [-0.8, -0.38, -0.45], fingers: [-0.1, 0.42, -0.9], from: [...four(0.35, 0.3, 0.15, 0, 0.05), 0, 0, 0, 0, 0.1] });
  // a hand rolls with a bolt handle, but nothing like as far as the handle goes
  if (out.knob && !small) out.knob.knuckle = { at: at.knob.clone(), share: 0.35 };
  if (bolt && small) put("knob", L, { on: bolt, at: [0, new THREE.Box3().setFromObject(bolt).max.y, at.knob.z + 0.004], palm: [0.35, -1, 0], fingers: [0.95, 0.1, -0.35], seat: [0, 0, -0.03] });
  // one big round is held by its case, nose first, and a strip of them goes in from above, pushed by the thumb of the hand that worked the bolt
  if (model === "bfg50" && mag && box) { const quat = facing([-0.35, -0.85, 0.35], [-0.86, -0.15, -0.45]); out.mag = { pos: R.pinch(SHAPE.pinch).applyQuaternion(quat).negate().add(v(box.max.x * 0.6, box.max.y - 0.004, box.max.z - 0.03)), quat, curl: [...SHAPE.pinch], on: mag }; }
  else if (mag?.userData.shy && !pump && !small) { const quat = facing([-0.75, -0.6, 0], [-0.2, -0.55, -0.82]); out.mag = { pos: R.pinch(SHAPE.pinch).applyQuaternion(quat).negate().add(v(-0.002, 0.063, -0.062)), quat, curl: [...SHAPE.pinch], on: mag }; }
  else if (mag && box && !pump) {
    const low = box.min.y + (box.max.y - box.min.y) * 0.3, mid = (box.min.z + box.max.z) / 2;
    if (model === "ppsh") { put("mag", L, { on: mag, ...drum(box, mid) }); if (!m || parts.under !== "foregrip") put("fore", L, { on: null, also: [mag], ...drum(box, mid) }); }
    else if (small) put("mag", L, { on: mag, at: [0, box.min.y, mid], palm: [0.2, 1, -0.1], fingers: [0.35, 0.1, -1], seat: [0, 0, -0.01], from: SHAPE.reach });
    else put("mag", L, { on: mag, at: [box.min.x, low, mid + 0.004], palm: [1, 0.12, -0.05], fingers: [0.05, 0.3, -1], seat: [0, 0, -0.012] });
  }
  // shells are pinched by the back end and pushed in with the thumb
  if (pump && box) { const quat = facing([0.75, 0.65, -0.1], [0.45, 0.35, -0.85]); out.mag = { pos: L.pinch(SHAPE.pinch).applyQuaternion(quat).negate().add(v(-0.002, box.min.y + 0.008, box.max.z - 0.012)), quat, curl: [...SHAPE.pinch], on: mag }; }
  // a lever has the fingers in it, so the hand goes where it goes
  const swung = g.breech?.lever ?? g.toy?.lever; if (swung) out.knob = { ...out.grip, on: swung };
  if (model === "m16") put("slap", L, { at: [-0.026, 0.028, -0.05], palm: [1, 0, -0.1], fingers: [0.1, 0.45, -0.9], still: [0, 1, 2, 3, 4] });
  if (g.stuff) { const o = g.stuff.load, b = new THREE.Box3().setFromObject(o), c = b.getCenter(v()); put("load", L, g.stuff.what === "potato" ? { on: o, at: [0, c.y, b.min.z], palm: [0, 0, 1], fingers: [1, 0.25, 0] } : { on: o, at: [b.min.x, c.y, c.z], palm: [1, 0, 0], fingers: [0, 0.2, -1] }); }
  if (g.toy) put("load", L, { on: g.toy.tube, at: [0.01, 0.011, 0.045], palm: [-0.69, -0.73, 0], fingers: [-0.71, 0.68, -0.16] });
  if (home) home.add(root); return out;
}
