import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAYER, crowded } from "../engine/lighting";
import { BUILDS, bonesOf, piecesOf, undo } from "./models";
import type { Rig } from "./rig";
import { sizeAt, watchFrom } from "./zombies";

type Build = (typeof BUILDS)[number];
/** Metres from the player inside which a body throws a shadow of its own. Past that it stands on a dark patch, which comes in over the last few metres. */
const SHADE = 30, SOFT = 6;
/** How a body is drawn at each size on screen: at least this many dots tall, with corners this near each other made one, in metres. It goes by dots and not by metres, so one in a scope is as good as one close by, and no corner ever moves by more than a dot or two. */
const LEVELS = [{ tall: 190, near: 0 }, { tall: 75, near: 0.021 }, { tall: 0, near: 0.05 }] as const;
interface Member { n: number; tall: number; seen: boolean; rig: Rig; bones: THREE.Object3D[]; cloth: THREE.Color; glow: THREE.Color; build: Build | null; /** which of its poses the bones in the texture are, and where it had been moved to by then */ drawn: number; at: THREE.Vector3 }
/** `a` times `b` written straight into a list of numbers. Neither has a last row worth working out, and going by way of a matrix took as long again. */
function into(out: Float32Array, o: number, a: ArrayLike<number>, b: ArrayLike<number>) {
  const a0 = a[0]!, a1 = a[1]!, a2 = a[2]!, a4 = a[4]!, a5 = a[5]!, a6 = a[6]!, a8 = a[8]!, a9 = a[9]!, a10 = a[10]!;
  for (let c = 0; c < 16; c += 4) { const x = b[c]!, y = b[c + 1]!, z = b[c + 2]!, end = c === 12 ? 1 : 0; out[o + c] = a0 * x + a4 * y + a8 * z + (end && a[12]!); out[o + c + 1] = a1 * x + a5 * y + a9 * z + (end && a[13]!); out[o + c + 2] = a2 * x + a6 * y + a10 * z + (end && a[14]!); out[o + c + 3] = end; }
}
/** Everybody's bones in one texture, filled once a frame after the bodies have been put where they go. */
class Bones extends THREE.Skeleton {
  stale = true;
  constructor(private who: readonly Member[], private per: number, most: number) { super([], []); const wide = 256, high = Math.ceil((most * per * 4) / wide); this.boneMatrices = new Float32Array(wide * high * 4); this.boneTexture = new THREE.DataTexture(this.boneMatrices, wide, high, THREE.RGBAFormat, THREE.FloatType); this.boneTexture.needsUpdate = true; }
  override update() {
    if (!this.stale) return; this.stale = false; const off = undo(), { per } = this, to = this.boneMatrices!;
    this.who.forEach((w, n) => {
      if (!w.seen) return; const { drift, poses, root } = w.rig, from = n * per * 16, end = from + per * 16;
      if (w.drawn === poses) { const x = drift.x - w.at.x, y = drift.y - w.at.y, z = drift.z - w.at.z; if (x || y || z) for (let o = from + 12; o < end; o += 16) { to[o]! += x; to[o + 1]! += y; to[o + 2]! += z; } }
      else { root.updateMatrixWorld(); for (let i = 0; i < per; i++) into(to, from + i * 16, w.bones[i]!.matrixWorld.elements, off[i]!.elements); w.drawn = poses; }
      w.at.copy(drift);
    }); this.boneTexture!.needsUpdate = true;
  }
}
/** The copies of one build that are drawn, and the numbers each one comes with. */
class Rank {
  n = 0; readonly seat: THREE.InstancedBufferAttribute; readonly cloth: THREE.InstancedBufferAttribute; readonly glow: THREE.InstancedBufferAttribute; readonly flare: THREE.InstancedBufferAttribute; private shapes: THREE.InstancedBufferGeometry[] = [];
  constructor(most: number) { const a = (k: number) => new THREE.InstancedBufferAttribute(new Float32Array(most * k), k).setUsage(THREE.DynamicDrawUsage); this.seat = a(1); this.cloth = a(3); this.glow = a(3); this.flare = a(2); }
  shape(g: THREE.BufferGeometry) { const s = new THREE.InstancedBufferGeometry(); s.setIndex(g.index); for (const [k, a] of Object.entries(g.attributes)) s.setAttribute(k, a); s.setAttribute("seat", this.seat); s.setAttribute("crowdCloth", this.cloth); s.setAttribute("crowdGlow", this.glow); s.setAttribute("crowdFlare", this.flare); s.instanceCount = 0; this.shapes.push(s); return s; } readonly meshes: THREE.Object3D[] = [];
  add(i: number, w: Member) { const k = this.n++, f = w.rig.root.userData.flare as THREE.Vector2; this.seat.setX(k, i); w.cloth.toArray(this.cloth.array, k * 3); w.glow.toArray(this.glow.array, k * 3); this.flare.setXY(k, f.x, f.y); }
  close() { for (const s of this.shapes) s.instanceCount = this.n; for (const m of this.meshes) m.visible = this.n > 0; if (!this.n) return; for (const a of [this.seat, this.cloth, this.glow, this.flare]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
}
/** A piece with fewer triangles than this, like the eyes, costs next to nothing and would only lose its shape. */
const SMALL = 400;
/** How high up a body its face starts. That's where everybody looks, and its eyes are painted by where they are on it, so it keeps more corners. */
const FACE = 1.52;
/** The same shape with fewer corners: all that fall in one small box become the first of them, and what that flattens is left out. It hangs on the same bones, so it stands and moves just the same. */
function coarse(g: THREE.BufferGeometry, near: number): THREE.BufferGeometry {
  if (!near || (g.index?.count ?? 0) < SMALL * 3) return g; const p = g.getAttribute("position"), n = g.getAttribute("normal"), first = new Map<string, number>(), to = new Uint32Array(p.count), out: number[] = [], box = (v: number, y: number) => Math.round(v / (y > FACE ? near * 0.3 : near)), way = (v: number) => (v > 0.4 ? 1 : v < -0.4 ? 2 : 0);
  // the two sides of something thin, like a hand, stay two sides
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = `${[p.getX(i), y, p.getZ(i)].map((v) => box(v, y))},${n ? way(n.getZ(i)) : 0}`, f = first.get(k); if (f === undefined) first.set(k, i); to[i] = f ?? i; }
  const ix = g.index, count = ix ? ix.count : p.count, at = (i: number) => to[ix ? ix.getX(i) : i]!; for (let i = 0; i < count; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  const small = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) small.setAttribute(k, a); small.setIndex(out); return small;
}
/** What a body throws a shadow with: all its pieces in one, with nothing on them but where they are. */
function shadeOf(pieces: readonly THREE.BufferGeometry[]) { return mergeGeometries(pieces.map((g) => { const s = new THREE.BufferGeometry(); for (const k of ["position", "skinIndex", "skinWeight"]) s.setAttribute(k, g.getAttribute(k)); const c = coarse(g, LEVELS[1].near); s.setIndex(c.index ? [...(c.index.array as Uint32Array)] : [...Array(g.getAttribute("position").count).keys()]); return s; })); }
/** A dark patch, soft at the edge. */
function patch() { const N = 32, px = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const d = Math.hypot((i % N) + 0.5 - N / 2, Math.floor(i / N) + 0.5 - N / 2) / (N / 2); px[i * 4 + 3] = 255 * Math.max(0, 1 - d) ** 1.5; } const t = new THREE.DataTexture(px, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
/** Draws every ordinary zombie, a few calls for all of them. Each still has bones of its own that are posed, shot at and thrown about as ever: only what's hung on them is shared. */
export class Crowd {
  readonly group = new THREE.Group(); private who: Member[]; private bones: Bones; private ranks = new Map<Build, { seen: Rank[]; shade: Rank }>(); private near: Member[] = []; private patches: THREE.InstancedMesh; private m = new THREE.Matrix4();
  constructor(rigs: readonly Rig[]) {
    this.who = rigs.map((rig, n) => { rig.root.userData.flare = new THREE.Vector2(); return { rig, bones: bonesOf(rig.root), cloth: new THREE.Color(), glow: new THREE.Color(), build: null, seen: false, n, tall: 0, drawn: -1, at: new THREE.Vector3() }; }); const per = this.who[0]!.bones.length, skeleton = (this.bones = new Bones(this.who, per, rigs.length));
    const shade = crowded(Object.assign(new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), { allowOverride: false }), per, { cloth: false, glow: false });
    for (const build of BUILDS) { if (build === "titan") continue; const r = { seen: LEVELS.map(() => new Rank(rigs.length)), shade: new Rank(rigs.length) }; this.ranks.set(build, r);
      const add = (rank: Rank, g: THREE.BufferGeometry, m: THREE.Material, layer: number, order = 0) => { const o = new THREE.SkinnedMesh(rank.shape(g), m); o.bind(skeleton, new THREE.Matrix4()); o.frustumCulled = false; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); o.layers.set(layer); o.renderOrder = order; rank.meshes.push(o); this.group.add(o); }, pieces = piecesOf(build);
      for (const [mat, g] of pieces) { const rags = (mat as THREE.MeshStandardMaterial).emissiveIntensity > 1, m = crowded(mat, per, { cloth: rags, glow: rags }); LEVELS.forEach(({ near }, i) => add(r.seen[i]!, coarse(g, near), m, LAYER.main, i + 1)); }
      add(r.shade, shadeOf(pieces.map(([, g]) => g)), shade, LAYER.dynShadow);
    }
    const flat = new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2); this.patches = new THREE.InstancedMesh(flat, new THREE.MeshBasicMaterial({ color: 0x000000, map: patch(), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), rigs.length); this.patches.frustumCulled = false; this.patches.count = 0; this.group.add(this.patches);
  }
  /** What one of them wears from now on, or null for one that's drawn some other way. */
  dress(rig: Rig, as: { cloth: number; glow: number; build: Build } | null) {
    const w = this.who.find((x) => x.rig === rig); if (!w) return; w.build = as && as.build !== "titan" ? as.build : null; if (as) { w.cloth.setHex(as.cloth); w.glow.setHex(as.glow); }
    // bones that only this looks at stay out of the scene, or every pass would walk all of them
    if (w.build) rig.root.removeFromParent(); else if (!rig.root.parent) this.group.parent?.add(rig.root);
  }
  /** Picks out who's in view and how big, and who's near enough to throw a shadow. @param round where the shadows are drawn about @param high how many dots tall the picture is */
  update(cam: THREE.PerspectiveCamera, round: THREE.Vector3, high: number) {
    watchFrom(cam, high); for (const r of this.ranks.values()) { for (const x of r.seen) x.n = 0; r.shade.n = 0; } this.bones.stale = true; let n = 0; const { patches: spots, m, near } = this; near.length = 0;
    this.who.forEach((w, i) => {
      w.seen = false; if (!w.build || !w.rig.root.visible) return; const r = this.ranks.get(w.build)!, { j } = w.rig, p = j.pelvis, tall = sizeAt(p), d = Math.hypot(p.x - round.x, p.z - round.z);
      w.tall = tall; if (tall) { w.seen = true; near.push(w); } if (d < SHADE) { w.seen = true; r.shade.add(i, w); }
      if (tall && d > SHADE - SOFT) { const k = Math.min(1, (d - SHADE + SOFT) / SOFT); spots.setMatrixAt(n++, m.makeScale(k, 1, k).setPosition(p.x, Math.min(j.anL.y, j.anR.y) - 0.07, p.z)); }
    });
    // the nearest go first, and all of them after the map, so nothing is painted that a wall or somebody in front hides
    near.sort((a, b) => b.tall - a.tall); for (const w of near) this.ranks.get(w.build!)!.seen[LEVELS.findIndex((l) => w.tall >= l.tall)]!.add(w.n, w);
    for (const r of this.ranks.values()) { r.seen.forEach((x) => x.close()); r.shade.close(); } spots.count = n; spots.visible = n > 0; if (n) spots.instanceMatrix.needsUpdate = true;
  }
}
