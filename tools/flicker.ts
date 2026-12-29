import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
import { Collision } from "../src/engine/collision";
import { isWet } from "../src/engine/shore";
import { Nav } from "../src/game/nav";
import { buildKit, loadMap } from "../src/world/build";
import { CATALOGUE } from "../src/world/catalogue";
import type { Batch, Kit, MapDef } from "../src/world/kit";
import { surfaceOf, type SurfaceId } from "../src/world/surfaces";

type P = [number, number];
type V = [number, number, number];
const AXES = [0, 1, 2] as const, DEPTH = 0.0015, MIN_PATCH = 0.004, REACH = 36, CELL = 4;
const cross = (a: P, b: P, c: P) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const area = (p: P[]) => p.slice(2).reduce((sum, q, i) => sum + cross(p[0]!, p[i + 1]!, q) / 2, 0);
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function clip(p: P[], edges: P[]) {
  let out = p;
  for (let i = 0; i < edges.length && out.length >= 3; i++) {
    const a = edges[i]!, b = edges[(i + 1) % edges.length]!, part = out; out = [];
    for (let j = 0; j < part.length; j++) {
      const u = part[j]!, v = part[(j + 1) % part.length]!, du = cross(a, b, u), dv = cross(a, b, v);
      if (du >= 0) out.push(u);
      if ((du < 0 && dv > 0) || (du > 0 && dv < 0)) out.push(mix(u, v, du / (du - dv)));
    }
  }
  return out;
}

interface Face { s: SurfaceId; b: Batch; i: number; v: V[]; n: V; d: number; ax: number; p: P[]; winding: P[]; layered: boolean }
const project = (v: V[], ax: number): P[] => v.map((p) => [p[(ax + 1) % 3]!, p[(ax + 2) % 3]!]);
const ccw = (p: P[]) => cross(p[0]!, p[1]!, p[2]!) < 0 ? [p[2]!, p[1]!, p[0]!] : p;
function onPlane(f: Face, p: P): V {
  const at: V = [0, 0, 0], a = f.ax, u = (a + 1) % 3, v = (a + 2) % 3;
  at[u] = p[0]; at[v] = p[1]; at[a] = (f.d - f.n[u]! * p[0] - f.n[v]! * p[1]) / f.n[a]!;
  return at;
}

function faces(k: Kit) {
  const all: Face[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const batches = [...k.batches, ...[...k.bells, ...k.hung].flatMap((b) => [...b.drawn.body, ...b.drawn.clapper]), ...k.works.flatMap((w) => w.parts.flatMap((p) => [...p.drawn])), ...k.panes.flatMap((p) => [...p.drawn.behind]), ...k.looseThings.flatMap((t) => [...t.drawn])];
  for (const [s, q] of batches) {
    const def = surfaceOf(s); if (def.decal || def.airy || def.leaf || isWet(s) || s === "lens" || s === "falls" || s === "glass") continue;
    for (let i = 0; i < q.idx.length; i += 3) {
      const v = [0, 1, 2].map((j) => q.pos.slice(q.idx[i + j]! * 3, q.idx[i + j]! * 3 + 3) as V);
      a.fromArray(v[0]!); b.fromArray(v[1]!).sub(a); c.fromArray(v[2]!).sub(a); b.cross(c);
      const length = b.length(); if (length < MIN_PATCH * 2) continue;
      const n = b.divideScalar(length).toArray(), ax = AXES.reduce((best, k) => Math.abs(n[k]) > Math.abs(n[best]) ? k : best);
      const layered = !def.bound && [0, 1, 2].some((j) => (q.fade?.[q.idx[i + j]!] ?? 2) < 1.5);
      if (layered && [0, 1, 2].every((j) => (q.fade?.[q.idx[i + j]!] ?? 2) <= 0.002)) continue;
      const p = project(v, ax);
      all.push({ s, b: q, i, v, n, d: dot(n, v[0]!), ax, p, winding: ccw(p), layered });
    }
  }
  return all;
}

function tree(faces: Face[]) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(faces.length * 9);
  faces.forEach((f, i) => f.v.forEach((v, j) => p.set(v, i * 9 + j * 3)));
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  return new MeshBVH(g, { indirect: true });
}

// The same three corners come out at the same depth to the last bit, so whichever is drawn later always wins. Ground patches are laid over the land that way.
const twins = (a: Face, b: Face) => a.v.every((p) => b.v.some((q) => p[0] === q[0] && p[1] === q[1] && p[2] === q[2]));

function matches(a: Face, b: Face, p: P[]) {
  if (a.s !== b.s) return false;
  const def = surfaceOf(a.s), pa = a.p, pb = b.ax === a.ax ? b.p : project(b.v, a.ax);
  const at = (f: Face, v: P[], q: P, data: number[], size: number, k: number, fill = 0) => {
    const d = cross(v[0]!, v[1]!, v[2]!), x = cross(v[0]!, q, v[2]!) / d, y = cross(v[0]!, v[1]!, q) / d;
    const get = (j: number) => data[f.b.idx[f.i + j]! * size + k] ?? fill;
    return (1 - x - y) * get(0) + x * get(1) + y * get(2);
  };
  const same = (q: P, read: "col" | "nor" | "uv" | "fade", size: number, k: number, fill?: number) =>
    at(a, pa, q, a.b[read] ?? [], size, k, fill) - at(b, pb, q, b.b[read] ?? [], size, k, fill);
  for (const q of p) {
    if (AXES.some((k) => Math.abs(same(q, "col", 3, k)) > 0.008 || Math.abs(same(q, "nor", 3, k)) > 0.02)) return false;
    if ((a.layered || def.bound) && Math.abs(same(q, "fade", 1, 0, 2)) > 0.005) return false;
  }
  if (def.emissive !== undefined) return true;
  // Land samples a second copy of the scan at an angle, so whole tiles only line up on ordinary surfaces.
  for (const k of [0, 1]) {
    const d = same(p[0]!, "uv", 2, k), tile = def.land ? 0 : Math.round(d);
    if (p.some((q) => Math.abs(same(q, "uv", 2, k) - tile) > 0.004)) return false;
  }
  return true;
}

function viewpoints(def: MapDef, k: Kit, opaque: MeshBVH) {
  const nav = new Nav(new Collision(k.soup), def), grid = new Map<string, V[]>(), key = (x: number, z: number) => `${x},${z}`;
  const add = (x: number, y: number, z: number) => {
    const bin = key(Math.floor(x / CELL), Math.floor(z / CELL));
    (grid.get(bin) ?? grid.set(bin, []).get(bin)!).push([x, y, z]);
  };
  for (let i = 0; i < nav.size; i += 2) add(nav.x[i]!, nav.y[i]! + 1.6, nav.z[i]!);
  for (const p of [...def.spawns.flat(), ...def.posts.map((p) => p.peek)]) add(p[0], p[1] + 1.6, p[2]);
  const ray = new THREE.Ray();
  return (p: V, n: V, twoSided: boolean) => {
    let best = 0, from: V | undefined;
    const cx = Math.floor(p[0] / CELL), cz = Math.floor(p[2] / CELL);
    for (let r = 0; r * CELL < REACH + CELL && best < 1 / Math.max(1, (r - 1) * CELL) ** 2; r++) {
      for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) {
        if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) !== r) continue;
        const eyes = grid.get(key(x, z)) ?? [];
        for (let i = 0; i < eyes.length; i += r < 2 ? 1 : r < 5 ? 4 : 12) {
          const eye = eyes[i]!;
          const d = ray.direction.set(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]), sq = d.lengthSq();
          if (sq < 0.05 || sq > REACH ** 2 || best * sq >= 1) continue;
          const length = Math.sqrt(sq); d.divideScalar(length);
          const front = -(d.x * n[0] + d.y * n[1] + d.z * n[2]), cos = twoSided ? Math.abs(front) : front;
          if (cos < 0.05 || cos / sq <= best) continue;
          ray.origin.fromArray(eye);
          if (!opaque.raycastFirst(ray, THREE.FrontSide, 0, length - 0.002 / cos)) { best = cos / sq; from = eye; }
        }
      }
    }
    return { score: best, from };
  };
}

export interface Spot { area: number; score: number; at: V; from: V; normal: V; pair: [string, string]; twin: boolean }
const label = (f: Face) => `${f.s} ${f.b.col.slice(f.b.idx[f.i]! * 3, f.b.idx[f.i]! * 3 + 3).map((v) => v.toFixed(3)).join()}`;

export function* overlaps(def: MapDef, kit = buildKit(def)): IterableIterator<Spot> {
  const all = faces(kit), nearby = tree(all), opaque = tree(all.filter((f) => !f.layered)), visible = viewpoints(def, kit, opaque);
  const patches = new Map<string, { normal: V; pair: Spot["pair"]; sides: boolean; area: number; samples: { at: V; size: number }[] }>(), query = new THREE.Box3(), p = new THREE.Vector3();
  for (let i = 0; i < all.length; i++) {
    const a = all[i]!; query.makeEmpty(); for (const v of a.v) query.expandByPoint(p.fromArray(v)); query.expandByScalar(DEPTH * 2);
    nearby.shapecast({
      intersectsBounds: (box) => box.intersectsBox(query),
      intersectsRange: (start, count) => {
        for (let k = start; k < start + count; k++) {
          const j = nearby.resolveTriangleIndex(k); if (j <= i) continue;
          const b = all[j]!; if (a.layered !== b.layered || dot(a.n, b.n) < 0.99999 || twins(a, b)) continue;
          const d0 = dot(b.n, a.v[0]!) - b.d, d1 = dot(b.n, a.v[1]!) - b.d, d2 = dot(b.n, a.v[2]!) - b.d;
          if (Math.min(d0, d1, d2) > DEPTH || Math.max(d0, d1, d2) < -DEPTH) continue;
          const poly = clip(a.winding, b.ax === a.ax ? b.winding : ccw(project(b.v, a.ax))), size = area(poly) / Math.abs(a.n[a.ax]!);
          if (size < MIN_PATCH || poly.some((q) => Math.abs(dot(b.n, onPlane(a, q)) - b.d) > DEPTH) || matches(a, b, poly)) continue;
          const center = poly.reduce<P>((c, q) => [c[0] + q[0] / poly.length, c[1] + q[1] / poly.length], [0, 0]);
          const sides = !!surfaceOf(a.s).doubleSide && !!surfaceOf(b.s).doubleSide, pair = [label(a), label(b)].sort() as Spot["pair"];
          const key = `${pair.join("/")}|${a.n.map((v) => v.toFixed(2))}|${Math.round(a.d * 50)}|${onPlane(a, center).map((v) => Math.round(v / 2))}`;
          const patch = patches.get(key) ?? { normal: a.n, pair, sides, area: 0, samples: [] };
          patch.area += size;
          patch.samples.push({ at: onPlane(a, center), size });
          if (size > 0.1) for (const q of poly) patch.samples.push({ at: onPlane(a, mix(center, q, 0.7)), size: size / 2 });
          patches.set(key, patch);
        }
        return false;
      },
    });
  }
  for (const { normal, pair, sides, area, samples } of patches.values()) {
    const chosen: V[] = [];
    let best = 0, at: V | undefined, from: V | undefined, shown = 0;
    for (const q of samples.sort((a, b) => b.size - a.size)) {
      if (chosen.some((p) => (p[0] - q.at[0]) ** 2 + (p[1] - q.at[1]) ** 2 + (p[2] - q.at[2]) ** 2 < 0.2 ** 2)) continue;
      chosen.push(q.at);
      const sight = visible(q.at, normal, sides);
      if (sight.from) { shown++; if (sight.score > best) { best = sight.score; at = q.at; from = sight.from; } }
      if (chosen.length === 6) break;
    }
    if (at && from) {
      const seen = area * shown / chosen.length;
      yield { at, from, normal, area: seen, pair, score: best * seen * (normal[1] < -0.75 ? 0.35 : 1), twin: pair[0] === pair[1] };
    }
  }
}

export const flicker = (def: MapDef, kit?: Kit) => [...overlaps(def, kit)].sort((a, b) => b.score - a.score);

export function measure(kit: Kit) {
  const count = (batches: Iterable<Batch>) => [...batches].reduce((n, b) => n + b.idx.length / 3, 0);
  const drawn = count(kit.batches.values()) + [...kit.bells, ...kit.hung].reduce((n, b) => n + count(b.drawn.body.values()) + count(b.drawn.clapper.values()), 0) + kit.works.reduce((n, w) => n + w.parts.reduce((m, p) => m + count(p.drawn.values()), 0), 0)
    + kit.panes.reduce((n, p) => n + count(p.drawn.glass.values()) + count(p.drawn.behind.values()), 0) + kit.looseThings.reduce((n, t) => n + count(t.drawn.values()), 0);
  return { drawn, soup: kit.soup.solid.length, props: kit.props.length };
}

if (import.meta.main) {
  const ids = process.argv.slice(2).flatMap((a) => a.split(","));
  const point = (p: V) => p.map((x) => x.toFixed(3)).join();
  for (const id of ids.length ? ids : CATALOGUE.map((m) => m.id)) {
    const def = await loadMap(id), start = performance.now(), k = buildKit(def), buildMs = performance.now() - start;
    const spots = flicker(def, k).filter((s) => !process.env.TWIN || s.twin);
    const result = { id, ...measure(k), buildMs, area: spots.reduce((n, s) => n + s.area, 0), spots };
    if (process.env.JSON) console.log(JSON.stringify(result));
    else {
      console.log(`== ${id} ${result.area.toFixed(2)} m² in ${spots.length} places, ${result.drawn} triangles`);
      for (const s of spots) console.log(`   ${s.area.toFixed(3)} m² ${s.pair.join(" / ")} facing ${point(s.normal)} at ${point(s.at)} view ${point(s.from)}>${point(s.at)}`);
    }
  }
}
