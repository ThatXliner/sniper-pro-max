import * as THREE from "three";
import type { Batch, Pane } from "../world/kit";
import type { SurfaceId } from "../world/surfaces";
import { pose, type Loose, type Panes } from "../game/panes";
import { lit } from "./lighting";

/** Triangles kept ready for each broken pane. It cracks into about 150. */
const ROOM = 164;
/** What isn't lit from inside once the light has gone: past 1 is light of its own, see `bound`. */
const dark = (fade: number, level: number) => (fade <= 1 ? fade : THREE.MathUtils.lerp(0.13 + (fade - 1) * 0.07, fade, level));
/** Two changes with this many still corners between them are sent one by one. */
const APART = 1500;
/** Some of a mesh's numbers, as they were built and as they are now. */
export class Track {
  private low = Infinity; private high = -1; readonly rest: Float32Array;
  constructor(readonly attr: THREE.BufferAttribute) { attr.setUsage(THREE.DynamicDrawUsage); this.rest = (attr.array as Float32Array).slice(); }
  get now() { return this.attr.array as Float32Array; }
  touch(from: number, to: number) { if (this.high >= 0 && (from > this.high + APART || to < this.low - APART)) this.range(); this.low = Math.min(this.low, from); this.high = Math.max(this.high, to); }
  /** Sends only what changed. The renderer forgets the ranges once it has sent them, so any left from before are still to go. */
  send() { if (this.high < 0) return; this.range(); this.attr.needsUpdate = true; }
  private range() { const n = this.attr.itemSize; this.attr.addUpdateRange(this.low * n, (this.high - this.low) * n); this.low = Infinity; this.high = -1; }
}
interface Skin { pos: Track; nor: Track; fade: Track; /** where each pane's corners are */ at: [from: number, to: number][]; /** the far side of each pane's things, which only a broken one draws */ far: number[][]; geo: THREE.BufferGeometry; near: number }

/** Which triangles can't be seen until their can moves: they face the back of the case, or belong to one the machine still has inside. */
function unseen(p: Pane, surf: SurfaceId, { pos, idx }: Batch) {
  const out = new Uint8Array(idx.length / 3), who = new Map<number, Pane["goods"][number]>(); for (const g of p.goods) if (g.surf === surf) for (let v = g.from; v < g.to; v++) who.set(v, g);
  for (let t = 0; t < out.length; t++) {
    const g = who.get(idx[t * 3]!); if (!g) continue; if (g.spare) { out[t] = 1; continue; } const a = idx[t * 3]! * 3, b = idx[t * 3 + 1]! * 3, c = idx[t * 3 + 2]! * 3;
    const ux = pos[b]! - pos[a]!, uy = pos[b + 1]! - pos[a + 1]!, uz = pos[b + 2]! - pos[a + 2]!, vx = pos[c]! - pos[a]!, vy = pos[c + 1]! - pos[a + 1]!, vz = pos[c + 2]! - pos[a + 2]!, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, long = Math.sqrt(x * x + y * y + z * z);
    if (x * p.out[0] + y * p.out[1] + z * p.out[2] < -0.03 * long || (!g.slumped && x * g.up[0] + y * g.up[1] + z * g.up[2] < -0.9 * long)) out[t] = 1;
  }
  return out;
}

/** Every pane on a map, whole or broken, and what stands behind them: three meshes however many there are. Nothing is worked out or sent while nothing moves. */
export class Glazing {
  private glass = new Map<SurfaceId, Skin>(); private behind = new Map<SurfaceId, Skin>(); private shards: { pos: Track; nor: Track; geo: THREE.BufferGeometry } | null = null; private shown: { who: Panes; turns: number[]; goods: string[][]; /** the break it last drew, or null for whole glass */ glass: (Panes["state"][number]["broken"] | undefined)[]; level: number[]; done: boolean[] } | null = null; private frames: THREE.Quaternion[] = [];
  constructor(readonly list: readonly Pane[], group: THREE.Group, mesh: (id: SurfaceId, b: Batch) => THREE.Mesh) {
    if (!list.length) return; for (const [into, of] of [[this.glass, "glass"], [this.behind, "behind"]] as const) for (const id of new Set(list.flatMap((p) => [...p.drawn[of].keys()]))) {
      const all: Required<Omit<Batch, "free" | "piece">> = { pos: [], nor: [], uv: [], col: [], idx: [], fade: [] }, at: Skin["at"] = [], far: number[][] = [];
      for (const p of list) {
        const b = p.drawn[of].get(id), from = all.pos.length / 3, back: number[] = []; far.push(back);
        if (b) {
          for (const k of ["pos", "nor", "uv", "col"] as const) { const to = all[k], has = b[k]; for (let i = 0; i < has.length; i++) to.push(has[i]!); } for (let i = 0; i < b.pos.length / 3; i++) all.fade.push(b.fade?.[i] ?? 1);
          const away = of === "behind" ? unseen(p, id, b) : null; for (let i = 0; i < b.idx.length; i++) (away?.[(i / 3) | 0] ? back : all.idx).push(b.idx[i]! + from);
        }
        at.push([from, all.pos.length / 3]);
      }
      const near = all.idx.length; for (const f of far) for (let i = 0; i < f.length; i++) all.idx.push(f[i]!); const o = mesh(id, all), track = (n: string) => new Track(o.geometry.getAttribute(n) as THREE.BufferAttribute); into.set(id, { pos: track("position"), nor: track("normal"), fade: track("fade"), at, far, geo: o.geometry, near }); o.geometry.setDrawRange(0, near); o.geometry.index!.setUsage(THREE.DynamicDrawUsage); group.add(o);
    }
    // light runs along the cut edges, or a flat sheet of it can't be told from the air. Each corner says which it is, so the middle knows how far off the edges are
    const n = list.length * ROOM * 3, g = new THREE.BufferGeometry(), uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) uv.set([+(i % 3 === 0), +(i % 3 === 1)], i * 2);
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.577), 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    // one empty triangle of it is drawn while everything's whole, so the first one to break doesn't wait for the graphics card to learn how. Drawn once and hidden, it was learnt again with the sky's light in place: 0.4 s
    const m = lit(new THREE.MeshStandardMaterial({ color: 0xd4ecf0, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.26, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }), "prop", { extraFragment: `float pnIn = min( vUv.x, min( vUv.y, 1.0 - vUv.x - vUv.y ) ), pnEdge = 1.0 - smoothstep( 0.0, max( 1.6 * fwidth( pnIn ), 0.025 ), pnIn ); diffuseColor.a = mix( diffuseColor.a, 0.85, pnEdge ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.62, 1.0, 0.95 ), pnEdge );` }), o = new THREE.Mesh(g, m); (m.defines ??= {}).USE_UV = ""; o.frustumCulled = o.matrixAutoUpdate = false; g.setDrawRange(0, 3); group.add(o);
    this.shards = { geo: g, pos: new Track(g.getAttribute("position") as THREE.BufferAttribute), nor: new Track(g.getAttribute("normal") as THREE.BufferAttribute) };
  }
  /** Draws them as they are now. A match and a clip of it each have their own, and whoever is about to draw shows theirs. */
  show(who: Panes) {
    if (!this.list.length) return; if (this.shown?.who !== who) { this.shown = { who, turns: this.list.map(() => -1), goods: this.list.map((p) => p.goods.map(() => "")), glass: this.list.map(() => undefined), level: this.list.map(() => -1), done: this.list.map(() => false) }; this.frames = this.list.map((_, i) => who.frame(i)); }
    const { shown } = this; let any = false; who.state.forEach((s, i) => { if (shown.turns[i] === s.turn) return; shown.turns[i] = s.turn; any = true; this.one(who, i); }); if (!any) return;
    if (this.shown!.glass.some((g, i) => !!g !== !!this.open[i])) this.reveal();
    for (const s of [...this.glass.values(), ...this.behind.values()]) { s.pos.send(); s.nor.send(); s.fade.send(); } this.shards!.pos.send(); this.shards!.nor.send();
  }
  private open: boolean[] = [];
  /** Draws all the way round what stands behind broken glass, and only the front of the rest. */
  private reveal() {
    this.open = this.shown!.glass.map(Boolean); this.shards!.geo.setDrawRange(0, Math.max(3, (this.open.lastIndexOf(true) + 1) * ROOM * 3));
    for (const { geo, near, far } of this.behind.values()) { const idx = geo.index!; let n = near; far.forEach((f, i) => { if (this.open[i]) { idx.array.set(f, n); n += f.length; } }); geo.setDrawRange(0, n); if (n > near) { idx.addUpdateRange(near, n - near); idx.needsUpdate = true; } }
  }
  private one(who: Panes, i: number) {
    const s = who.state[i]!, pane = this.list[i]!, shown = this.shown!, broken = !!s.broken;
    if (shown.glass[i] !== s.broken) { shown.glass[i] = s.broken; shown.done[i] = false; for (const { pos, at } of this.glass.values()) { const [a, b] = at[i]!; if (broken) for (let v = a * 3; v < b * 3; v++) pos.now[v] = pos.rest[a * 3 + (v % 3)]!; else pos.now.set(pos.rest.subarray(a * 3, b * 3), a * 3); pos.touch(a, b); } if (!broken) this.blank(i); }
    if (s.broken && !shown.done[i]) { this.pieces(who, i, s.broken.age); shown.done[i] = !s.shards.some((q) => s.broken!.age < q.wait + q.t2); }
    if (shown.level[i] !== s.level) { shown.level[i] = s.level; for (const { fade, at } of this.behind.values()) { const [a, b] = at[i]!; for (let v = a; v < b; v++) fade.now[v] = dark(fade.rest[v]!, s.level); fade.touch(a, b); } shown.goods[i]!.fill(""); }
    pane.goods.forEach((good, j) => {
      const g = s.goods[j]!, key = g.at === "rock" || g.at === "fly" ? `${s.turn}` : g.at + g.dent; if (shown.goods[i]![j] === key) return; shown.goods[i]![j] = key; const skin = this.behind.get(good.surf)!, base = skin.at[i]![0]; this.place(skin, base + good.from, base + good.to, good.at, g, good.high, s.level);
    });
  }
  private blank(i: number) { const { pos } = this.shards!, a = i * ROOM * 3; pos.now.fill(0, a * 3, (a + ROOM * 3) * 3); pos.touch(a, a + ROOM * 3); }
  private p = new THREE.Vector3(); private q = new THREE.Quaternion(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3(); private n = new THREE.Vector3(); private side = new THREE.Vector3();
  private pieces(who: Panes, i: number, age: number) {
    const { pos, nor } = this.shards!, start = i * ROOM * 3, { p, q, a, b, c, n } = this;
    who.state[i]!.shards.slice(0, ROOM).forEach((s, k) => {
      const size = pose(s, age, this.frames[i]!, p, q), at = start + k * 3; [a, b, c].forEach((v, m) => v.set(s.pts[m]!.x * size, s.pts[m]!.y * size, 0).applyQuaternion(q).add(p).toArray(pos.now, (at + m) * 3)); n.set(0, 0, 1).applyQuaternion(q); for (let m = 0; m < 3; m++) n.toArray(nor.now, (at + m) * 3);
    });
    pos.touch(start, start + ROOM * 3); nor.touch(start, start + ROOM * 3);
  }
  /** Puts one can or bottle where it is. Out of the case it's lit by the street, and not from in there. */
  private place({ pos, nor, fade }: Skin, from: number, to: number, rest: readonly number[], g: Loose, high: number, level: number) {
    const { p, n, side } = this, away = g.at === "gone" || g.at === "wait", out = THREE.MathUtils.clamp(Math.hypot(g.c.x - rest[0]!, g.c.y - rest[1]!, g.c.z - rest[2]!) / 0.4, 0, 1); side.set(0.8, 0, 0.6);
    for (let v = from; v < to; v++) {
      if (away) { g.c.toArray(pos.now, v * 3); continue; } p.fromArray(pos.rest, v * 3); p.x -= rest[0]!; p.y -= rest[1]!; p.z -= rest[2]!; n.fromArray(nor.rest, v * 3);
      // flattened most in the middle, where it was hit
      if (g.dent < 1) { const k = (1 - g.dent) * (1 - 0.6 * Math.min(1, (2 * Math.abs(p.y)) / high)); p.addScaledVector(side, -k * p.dot(side)); }
      p.applyQuaternion(g.q).add(g.c).toArray(pos.now, v * 3); n.applyQuaternion(g.q).toArray(nor.now, v * 3); const f = dark(fade.rest[v]!, level); fade.now[v] = f + (Math.min(1, fade.rest[v]!) * 0.95 - f) * out;
    }
    pos.touch(from, to); nor.touch(from, to); fade.touch(from, to);
  }
}
