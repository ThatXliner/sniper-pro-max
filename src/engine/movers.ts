import * as THREE from "three";
import type { Batch } from "../world/kit";
import { surfaceOf, type SurfaceId } from "../world/surfaces";
import { Track } from "./panes";

/** Written out, since it's thousands of corners a frame when a lot is swinging. `far` is 1 for places and 0 for directions. */
export function spin(rest: Float32Array, now: Float32Array, from: number, to: number, e: readonly number[], far: number) {
  const a = e[0]!, b = e[1]!, c = e[2]!, d = e[4]!, f = e[5]!, g = e[6]!, h = e[8]!, i = e[9]!, j = e[10]!, tx = e[12]! * far, ty = e[13]! * far, tz = e[14]! * far;
  for (let v = from; v < to; v += 3) { const x = rest[v]!, y = rest[v + 1]!, z = rest[v + 2]!; now[v] = a * x + d * y + h * z + tx; now[v + 1] = b * x + f * y + i * z + ty; now[v + 2] = c * x + g * y + j * z + tz; }
}
/** The same for cloth: each corner goes between where `e` and `o` put it, `t` of the way. */
function drape(rest: Float32Array, now: Float32Array, from: number, to: number, e: readonly number[], o: readonly number[], t: Float32Array, far: number) {
  const a = e[0]!, b = e[1]!, c = e[2]!, d = e[4]!, f = e[5]!, g = e[6]!, h = e[8]!, i = e[9]!, j = e[10]!, tx = e[12]! * far, ty = e[13]! * far, tz = e[14]! * far;
  const A = o[0]! - a, B = o[1]! - b, C = o[2]! - c, D = o[4]! - d, F = o[5]! - f, G = o[6]! - g, H = o[8]! - h, I = o[9]! - i, J = o[10]! - j, TX = o[12]! * far - tx, TY = o[13]! * far - ty, TZ = o[14]! * far - tz;
  for (let n = from, v = from * 3; n < to; n++, v += 3) { const x = rest[v]!, y = rest[v + 1]!, z = rest[v + 2]!, k = t[n]!; now[v] = a * x + d * y + h * z + tx + (A * x + D * y + H * z + TX) * k; now[v + 1] = b * x + f * y + i * z + ty + (B * x + F * y + I * z + TY) * k; now[v + 2] = c * x + g * y + j * z + tz + (C * x + G * y + J * z + TZ) * k; }
}
/**
 * Every loose piece of a map that keeps its shape while it moves, drawn together: one mesh for each surface, however many pieces there are.
 * A piece that moves has its own few corners worked out again and sent. While they're all still nothing is, and the map's own big meshes are never touched.
 */
export class Movers {
  private skins: { id: SurfaceId; mesh: THREE.Mesh; pos: Track; nor: Track; /** where each piece's corners are */ at: [from: number, to: number][]; /** for cloth, how far down it each corner is, from 0 where it's held to 1 at its hem */ hang: Float32Array | null }[] = []; /** the surfaces each piece is drawn in, by their place in `skins` */ private worn: number[][]; private own = new Map<number, THREE.Matrix4>(); private lifts = new Map<number, THREE.Matrix4>(); private both = new THREE.Matrix4();
  constructor(readonly pieces: readonly ReadonlyMap<SurfaceId, Batch>[], group: THREE.Group, mesh: (id: SurfaceId, b: Batch) => THREE.Mesh) {
    const ids = [...new Set(pieces.flatMap((p) => [...p.keys()]))]; this.worn = pieces.map((p) => ids.flatMap((id, n) => (p.get(id)?.pos.length ? [n] : [])));
    for (const id of ids) {
      const all: Batch = { pos: [], nor: [], uv: [], col: [], idx: [] }, at: [number, number][] = [], fades = pieces.some((p) => p.get(id)?.fade), whole = surfaceOf(id).bound ? 1 : 2; if (fades) all.fade = []; if (pieces.some((p) => p.get(id)?.free)) all.free = []; const hang: number[] = [];
      for (const p of pieces) {
        const b = p.get(id), from = all.pos.length / 3; if (b) { for (const k of ["pos", "nor", "uv", "col"] as const) for (const v of b[k]) all[k].push(v); for (const v of b.idx) all.idx.push(v + from); if (all.fade) for (let i = 0; i < b.pos.length / 3; i++) all.fade.push(b.fade?.[i] ?? whole); }
        if (all.free) { const n = b ? b.pos.length / 3 : 0, free = Array.from({ length: n }, (_, i) => b!.free?.[i] ?? 0), long = Math.max(1e-6, ...free); for (const f of free) { all.free.push(f); hang.push(Math.max(0, f / long)); } }
        at.push([from, all.pos.length / 3]);
      }
      const o = mesh(id, all), track = (n: string) => new Track(o.geometry.getAttribute(n) as THREE.BufferAttribute); group.add(o); this.skins.push({ id, mesh: o, pos: track("position"), nor: track("normal"), at, hang: all.free ? Float32Array.from(hang) : null });
    }
  }
  /** What piece `i` is drawn with in one surface, and which of its corners is the piece's first. */
  shape(i: number, id: SurfaceId) { const s = this.skins.find((q) => q.id === id)!; return { geo: s.mesh.geometry, first: s.at[i]![0], rest: s.pos.rest }; }
  /** What moves piece `i` from where it was built to where it is, or null while it hasn't moved. */
  at(i: number) { return this.own.get(i) ?? null; }
  /** Moves piece `i` from where it was built by `m`, or puts it back there. With `hem`, cloth goes from the one where it's held to the other at its foot. */
  pose(i: number, m: THREE.Matrix4 | null, hem?: THREE.Matrix4) { this.keep(this.own, i, m, hem); }
  /** Moves all of piece `i`, however it's posed, for something that's let down while it swings. */
  lift(i: number, m: THREE.Matrix4 | null) { this.keep(this.lifts, i, m); }
  private keep(all: Map<number, THREE.Matrix4>, i: number, to: THREE.Matrix4 | null, hem?: THREE.Matrix4) {
    const was = all.get(i); if (to ? !hem && was?.equals(to) : !was) return; if (!to) all.delete(i); else if (was) was.copy(to); else all.set(i, to.clone());
    const own = this.own.get(i), lift = this.lifts.get(i), m = own && lift ? this.both.multiplyMatrices(lift, own) : (own ?? lift);
    for (const n of this.worn[i]!) {
      const { pos, nor, at, hang } = this.skins[n]!, from = at[i]![0], to = at[i]![1];
      if (m && hem && hang) { drape(pos.rest, pos.now, from, to, m.elements, hem.elements, hang, 1); drape(nor.rest, nor.now, from, to, m.elements, hem.elements, hang, 0); }
      else if (m) { spin(pos.rest, pos.now, from * 3, to * 3, m.elements, 1); spin(nor.rest, nor.now, from * 3, to * 3, m.elements, 0); }
      else { pos.now.set(pos.rest.subarray(from * 3, to * 3), from * 3); nor.now.set(nor.rest.subarray(from * 3, to * 3), from * 3); }
      pos.touch(from, to); nor.touch(from, to);
    }
  }
  /** Sends what moved to the graphics card. Call it once whoever moves things is done. */
  send() { for (const s of this.skins) { s.pos.send(); s.nor.send(); } }
}
