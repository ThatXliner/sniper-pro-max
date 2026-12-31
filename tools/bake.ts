/**
 * Offline light bake. Traces sun, sky and lamp light with colour bounces into a grid of L1 spherical-harmonic probes.
 *   bun tools/bake.ts [map,map] [--rays 160] [--step 0.75]
 * A place with one ruin repaired, like `drawbridge-camp+tower`, only gives the piece of light round that ruin, which every step of the way there shares.
 * With --needs it only writes down what each map has to download.
 * Without --step the probes stand 0.75 m apart, or as far as it takes to keep a big map to PROBES of them. One bake runs at a time, whoever asks.
 */
import { writeFileSync } from "node:fs";
import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { buildKit, loadMap } from "../src/world/build";
import { pick } from "./pick";
import { unpackSky } from "../src/engine/skyfile";
import { alone } from "./alone";
import { needsOf } from "../src/world/needs";
import { cut, patchOf } from "../src/world/patches";
import { partsOf } from "../src/game/bases";
import { SURFACES, SURFACE_IDS, hexLinear } from "../src/world/surfaces";

declare const self: Worker;
const isWorker = !Bun.isMainThread;
const BOUNCES = 3, PROBES = 130_000;
/** The least light shade in the open gets, as a share of the open sky's. An alley's true light is so far below the street's that the picture makes it black, where an eye would get used to it. */
const SHADE = 0.18;
const arg = (n: string, d: number) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? +process.argv[i + 1]! : d; };

interface Job { map: string; step: number; rays: number; shared: SharedArrayBuffer; prev: SharedArrayBuffer; valid: SharedArrayBuffer; seen: SharedArrayBuffer }

async function sky(file: string, azimuth: number, skyScale: number) {
  const buf = await unpackSky(await Bun.file(`public/tex/${file}.bin`).arrayBuffer());
  const loader = new HDRLoader();
  loader.setDataType(THREE.FloatType);
  const t = loader.parse(buf) as unknown as { data: Float32Array; width: number; height: number };
  let best = 0, bi = 0;
  for (let i = 0; i < t.data.length; i += 4) { const l = t.data[i]! + t.data[i + 1]! + t.data[i + 2]!; if (l > best) { best = l; bi = i / 4; } }
  const row = Math.floor(bi / t.width), col = bi % t.width;
  const elev = Math.PI / 2 - ((row + 0.5) / t.height) * Math.PI;
  // three.js equirect: u = atan(z, x) / 2pi + 0.5
  const phi = ((col + 0.5) / t.width - 0.5) * Math.PI * 2;
  const sun = [Math.sin(azimuth) * Math.cos(elev), Math.sin(elev), Math.cos(azimuth) * Math.cos(elev)] as const;
  const want = Math.atan2(sun[2], sun[0]);
  const turn = phi - want; // add to a world-space angle to get the picture angle
  const W = 64, H = 32, low = new Float32Array(W * H * 3);
  const sx = t.width / W, sy = t.height / H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 3;
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
      const p = ((y * sy + j) * t.width + x * sx + i) * 4;
      const m = Math.min(1, 6 / Math.max(t.data[p]!, t.data[p + 1]!, t.data[p + 2]!, 1e-6)); // the sun is traced separately
      for (let c = 0; c < 3; c++) low[o + c]! += (t.data[p + c]! * m * skyScale) / (sx * sy);
    }
  }
  const sample = (dx: number, dy: number, dz: number, out: Float32Array) => {
    const u = (((Math.atan2(dz, dx) + turn) / (2 * Math.PI) + 0.5) % 1 + 1) % 1, v = 0.5 - Math.asin(Math.max(-1, Math.min(1, dy))) / Math.PI;
    const o = (Math.min(H - 1, Math.floor(v * H)) * W + Math.min(W - 1, Math.floor(u * W))) * 3;
    out[0] = low[o]!; out[1] = low[o + 1]!; out[2] = low[o + 2]!;
  };
  return { sun, elev, turn, sample };
}

async function scene(id: string, step: number) {
  const def = await loadMap(id), kit = buildKit(def);
  const keep: number[] = [];
  kit.soup.solid.forEach((s, i) => { if (s !== 2) keep.push(i); });
  const pos = new Float32Array(keep.length * 9), albedo = new Float32Array(keep.length * 3), glow = new Float32Array(keep.length * 3), nrm = new Float32Array(keep.length * 3);
  const cloth = new Uint8Array(keep.length), leaf = new Uint8Array(keep.length);
  keep.forEach((t, k) => {
    for (let i = 0; i < 9; i++) pos[k * 9 + i] = kit.soup.pos[t * 9 + i]!;
    for (let i = 0; i < 3; i++) albedo[k * 3 + i] = Math.min(0.85, kit.soup.albedo[t * 3 + i]!);
    const s = SURFACES[SURFACE_IDS[kit.soup.surface[t]!]!] as { emissive?: number; glow?: number; impact: string; leaf?: boolean };
    cloth[k] = s.impact === "cloth" && kit.soup.solid[t] === 0 ? 1 : 0; leaf[k] = s.leaf ? 1 : 0;
    if (s.emissive !== undefined) hexLinear(s.emissive).forEach((c, i) => (glow[k * 3 + i] = Math.min(1.2, c * (s.glow ?? 1))));
    const p = pos.subarray(k * 9, k * 9 + 9);
    const u = [p[3]! - p[0]!, p[4]! - p[1]!, p[5]! - p[2]!] as const, v = [p[6]! - p[0]!, p[7]! - p[1]!, p[8]! - p[2]!] as const;
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const, l = Math.hypot(...n) || 1;
    nrm.set([n[0] / l, n[1] / l, n[2] / l], k * 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const bvh = new MeshBVH(geo, { indirect: true });
  const { min, max } = def.bounds;
  const dim = [0, 1, 2].map((i) => Math.ceil((max[i]! - min[i]!) / step) + 1) as [number, number, number];
  return { def, kit, bvh, albedo, glow, nrm, cloth, leaf, dim, min };
}

function sampler(data: Float32Array, dim: number[], min: readonly number[], step: number) {
  const [nx, ny, nz] = dim as [number, number, number];
  return (x: number, y: number, z: number, n: readonly number[], out: Float32Array) => {
    const fx = Math.max(0, Math.min(nx - 1.001, (x - min[0]!) / step)), fy = Math.max(0, Math.min(ny - 1.001, (y - min[1]!) / step)), fz = Math.max(0, Math.min(nz - 1.001, (z - min[2]!) / step));
    const ix = fx | 0, iy = fy | 0, iz = fz | 0, tx = fx - ix, ty = fy - iy, tz = fz - iz;
    out[0] = out[1] = out[2] = 0;
    for (let c = 0; c < 8; c++) {
      const dx = c & 1, dy = (c >> 1) & 1, dz = c >> 2;
      const w = (dx ? tx : 1 - tx) * (dy ? ty : 1 - ty) * (dz ? tz : 1 - tz);
      const o = ((iz + dz) * ny * nx + (iy + dy) * nx + ix + dx) * 12;
      for (let k = 0; k < 3; k++) out[k]! += w * (data[o + k * 4]! + data[o + k * 4 + 1]! * n[0]! + data[o + k * 4 + 2]! * n[1]! + data[o + k * 4 + 3]! * n[2]!);
    }
    for (let k = 0; k < 3; k++) out[k] = Math.max(0, out[k]!);
  };
}

if (isWorker) {
  let ctx: Awaited<ReturnType<typeof scene>> | null = null, sk: Awaited<ReturnType<typeof sky>>;
  self.onmessage = async (e: MessageEvent<Job & { from: number; to: number; bounce: number }>) => {
    const j = e.data;
    if (!ctx) { ctx = await scene(j.map, j.step); sk = await sky(ctx.def.sky.hdr, ctx.def.sky.sunAzimuth, ctx.def.sky.skyScale); }
    const { bvh, albedo, glow, nrm, cloth, leaf, dim, min, kit, def } = ctx;
    const out = new Float32Array(j.shared), prev = new Float32Array(j.prev), valid = new Uint8Array(j.valid), seen = new Uint8Array(j.seen);
    const probe = sampler(prev, dim, min, j.step);
    const ray = new THREE.Ray(), sunRay = new THREE.Ray();
    const sun = new THREE.Vector3(...sk.sun), sunE = def.sky.sunColor, L = new Float32Array(3), tmp = new Float32Array(3);
    const lampRay = new THREE.Ray();
    let sown = 0;
    /** The first thing a ray meets. A card of leaves is mostly holes, so half the rays go on through it. Moves the ray up to the last leaf it went through. */
    const meet = (r: THREE.Ray, far = Infinity) => {
      for (let near = 0.002, gone = 0; ; near = 0.01) {
        const h = bvh.raycastFirst(r, THREE.DoubleSide, near, far - gone); if (!h) return null;
        if (!leaf[h.faceIndex!] || (sown = (sown + 0.618034) % 1) < 0.5) { h.distance += gone; return h; }
        gone += h.distance; r.origin.copy(h.point);
      }
    };
    const blocked = (r: THREE.Ray, far: number) => !!meet(r, far);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = j.from; i < j.to; i++) {
      const ix = i % dim[0], iy = Math.floor(i / dim[0]) % dim[1], iz = Math.floor(i / (dim[0] * dim[1]));
      const px = min[0] + ix * j.step, py = min[1] + iy * j.step, pz = min[2] + iz * j.step;
      const acc = new Float64Array(12);
      let back = 0, behind = 0, sees = 0; sown = (i * 0.754877) % 1;
      const jitter = ((i * 0.754877 + j.bounce * 0.37) % 1) * Math.PI * 2;
      for (let r = 0; r < j.rays; r++) {
        const y = 1 - (2 * (r + 0.5)) / j.rays, rad = Math.sqrt(1 - y * y), a = golden * r + jitter;
        const dx = Math.cos(a) * rad, dz = Math.sin(a) * rad;
        ray.origin.set(px, py, pz); ray.direction.set(dx, y, dz);
        const h = meet(ray);
        if (!h) { sk.sample(dx, y, dz, L); if (y > 0) sees++; }
        else {
          const t = h.faceIndex!, isCloth = cloth[t] === 1;
          let nx = nrm[t * 3]!, ny = nrm[t * 3 + 1]!, nz = nrm[t * 3 + 2]!;
          const facing = nx * dx + ny * y + nz * dz;
          if (facing > 0) { if (!isCloth) { behind++; if (h.distance < 1.2) back++; } nx = -nx; ny = -ny; nz = -nz; }
          const hx = h.point.x + nx * 0.01, hy = h.point.y + ny * 0.01, hz = h.point.z + nz * 0.01;
          probe(hx + nx * 0.3, hy + ny * 0.3, hz + nz * 0.3, [nx, ny, nz], tmp);
          const nl = nx * sun.x + ny * sun.y + nz * sun.z;
          // sunlit cloth glows through to its shaded side
          const lit = isCloth ? Math.abs(nl) * (nl > 0 ? 1 : 0.55) : nl;
          if (lit > 0) {
            const s = isCloth && nl < 0 ? -1 : 1;
            sunRay.origin.set(hx + (s < 0 ? -nx * 0.03 : 0), hy + (s < 0 ? -ny * 0.03 : 0), hz + (s < 0 ? -nz * 0.03 : 0)); sunRay.direction.copy(sun);
            if (!blocked(sunRay, 200)) { tmp[0]! += sunE[0] * lit; tmp[1]! += sunE[1] * lit; tmp[2]! += sunE[2] * lit; }
          }
          for (const lp of kit.lamps) {
            const lx = lp.pos[0] - hx, ly = lp.pos[1] - hy, lz = lp.pos[2] - hz, d2 = lx * lx + ly * ly + lz * lz;
            if (d2 > lp.radius * lp.radius) continue;
            const d = Math.sqrt(d2), c = (nx * lx + ny * ly + nz * lz) / d;
            if (c <= 0) continue;
            lampRay.origin.set(hx, hy, hz); lampRay.direction.set(lx / d, ly / d, lz / d);
            if (blocked(lampRay, d - 0.3)) continue;
            const f = (lp.power * c) / Math.max(d2, 0.2) * (1 - (d / lp.radius) ** 4);
            for (let k = 0; k < 3; k++) tmp[k]! += lp.color[k]! * f;
          }
          for (let k = 0; k < 3; k++) L[k] = (albedo[t * 3 + k]! * tmp[k]!) / Math.PI + glow[t * 3 + k]!;
        }
        const w = (4 * Math.PI) / j.rays;
        for (let k = 0; k < 3; k++) {
          const e2 = L[k]! * w;
          acc[k * 4]! += 0.25 * e2; acc[k * 4 + 1]! += 0.5 * e2 * dx; acc[k * 4 + 2]! += 0.5 * e2 * y; acc[k * 4 + 3]! += 0.5 * e2 * dz;
        }
      }
      for (const lp of kit.lamps) {
        const lx = lp.pos[0] - px, ly = lp.pos[1] - py, lz = lp.pos[2] - pz, d2 = lx * lx + ly * ly + lz * lz;
        if (d2 > lp.radius * lp.radius) continue;
        const d = Math.sqrt(d2) || 1e-3;
        lampRay.origin.set(px, py, pz); lampRay.direction.set(lx / d, ly / d, lz / d);
        if (d > 0.35 && blocked(lampRay, d - 0.3)) continue;
        const f = (lp.power / Math.max(d2, 0.5)) * (1 - (d / lp.radius) ** 4);
        for (let k = 0; k < 3; k++) { const e2 = lp.color[k]! * f; acc[k * 4]! += 0.25 * e2; acc[k * 4 + 1]! += (0.5 * e2 * lx) / d; acc[k * 4 + 2]! += (0.5 * e2 * ly) / d; acc[k * 4 + 3]! += (0.5 * e2 * lz) / d; }
      }
      // inside a house nobody can go into there's nothing but the backs of its walls, however far off they are
      valid[i] = back / j.rays > 0.22 || behind / j.rays > 0.5 ? 0 : 1;
      seen[i] = Math.round((255 * sees) / (j.rays / 2)); for (let k = 0; k < 12; k++) out[i * 12 + k] = acc[k]!;
    }
    self.postMessage("done");
  };
} else {
  await alone(process.argv.includes("--step") ? "bake a draft" : "bake", process.argv.includes("--step") ? 3 : 1);
  // what each map needs, without baking it again
  if (process.argv.includes("--needs")) { for (const def of await pick()) { const f = `public/bake/${def.id}.json`; writeFileSync(f, JSON.stringify({ ...await Bun.file(f).json(), needs: needsOf(buildKit(def)) })); } process.exit(0); }
  const only = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : undefined;
  const threads = Math.max(2, navigator.hardwareConcurrency - 1);
  for (const def of await pick(only)) {
    const t0 = performance.now();
    const [w, h, d] = [0, 1, 2].map((i) => def.bounds.max[i]! - def.bounds.min[i]!) as [number, number, number], step = arg("step", Math.max(0.75, Math.round(Math.cbrt((w * h * d) / PROBES) * 20) / 20)), rays = arg("rays", 160);
    const { dim, kit } = await scene(def.id, step), n = dim[0] * dim[1] * dim[2];
    const workers = Array.from({ length: threads }, () => new Worker(import.meta.url));
    let cur = new SharedArrayBuffer(n * 48), prev = new SharedArrayBuffer(n * 48);
    const valid = new SharedArrayBuffer(n), seen = new SharedArrayBuffer(n), sk = await sky(def.sky.hdr, def.sky.sunAzimuth, def.sky.skyScale), open = new Float32Array(3), tmp = new Float32Array(3);
    for (let i = 0; i < 400; i++) { const y = (i + 0.5) / 400, r = Math.sqrt(1 - y * y), a = i * 2.39996; sk.sample(Math.cos(a) * r, y, Math.sin(a) * r, tmp); for (let k = 0; k < 3; k++) open[k]! += (tmp[k]! * y * 2 * Math.PI) / 400; }
    for (let b = 0; b < BOUNCES; b++) {
      let next = 0; const chunk = 512;
      await Promise.all(workers.map((w) => new Promise<void>((res, rej) => {
        const go = () => { if (next >= n) return res(); const from = next; next += chunk; w.postMessage({ map: def.id, step, rays, shared: cur, prev, valid, seen, from, to: Math.min(n, from + chunk), bounce: b }); };
        w.onmessage = go; w.onerror = (e) => rej(e); go();
      })));
      if (b === BOUNCES - 1) lift(new Float32Array(cur), new Uint8Array(seen), open);
      dilate(new Float32Array(cur), new Uint8Array(valid), dim);
      [cur, prev] = [prev, cur];
      console.log(`${def.id} bounce ${b + 1}/${BOUNCES} ${((performance.now() - t0) / 1000).toFixed(1)}s`);
    }
    workers.forEach((w) => w.terminate());
    const final = new Float32Array(prev), half = new Uint16Array(n * 12);
    for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(Math.max(-60000, Math.min(60000, final[i]!)));
    // planar: all red coefficients, then green, then blue
    const planar = new Uint16Array(n * 12);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) for (let k = 0; k < 4; k++) planar[(c * n + i) * 4 + k] = half[i * 12 + c * 4 + k]!;
    const [ruin] = partsOf(def.id).ruins; if (ruin) { const { piece, ...patch } = cut(planar, dim, def.bounds.min, step, ruin), to = `public/bake/${patchOf(ruin)}`; writeFileSync(`${to}.bin`, Bun.gzipSync(new Uint8Array(piece.buffer as ArrayBuffer))); writeFileSync(`${to}.json`, JSON.stringify({ ...patch, needs: needsOf(kit) })); console.log(to, patch.dim); continue; }
    writeFileSync(`public/bake/${def.id}.bin`, Bun.gzipSync(new Uint8Array(planar.buffer)));
    writeFileSync(`public/bake/${def.id}.json`, JSON.stringify({ dim, step, min: def.bounds.min, sun: sk.sun, skyTurn: sk.turn, openSky: [...open], needs: needsOf(kit) }));
    console.log(def.id, { dim, probes: n, sunElevationDeg: +((sk.elev * 180) / Math.PI).toFixed(1), openSky: [...open].map((x) => +x.toFixed(2)), seconds: +((performance.now() - t0) / 1000).toFixed(1) });
  }
  process.exit(0);
}

/** Brings shade that can see some sky up to SHADE, with light the colour of the sky and mostly from above. Rooms keep the dark they have. */
function lift(d: Float32Array, seen: Uint8Array, open: Float32Array) {
  const lum = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b, sky = lum(open[0]!, open[1]!, open[2]!);
  for (let i = 0; i < seen.length; i++) {
    const o = i * 12, short = SHADE * sky - lum(d[o]!, d[o + 4]!, d[o + 8]!), t = Math.min(1, Math.max(0, (seen[i]! / 255 - 0.01) / 0.05)); if (short <= 0 || !t) continue;
    for (let k = 0; k < 3; k++) { const add = (short * t * t * (3 - 2 * t) * open[k]!) / sky; d[o + k * 4]! += add; d[o + k * 4 + 2]! += add * 0.5; }
  }
}

/** Probes buried in walls copy their open neighbours so interpolation does not bleed darkness. */
function dilate(d: Float32Array, valid: Uint8Array, dim: readonly number[]) {
  const [nx, ny, nz] = dim as [number, number, number], ok = Uint8Array.from(valid);
  for (let pass = 0; pass < 3; pass++) {
    const was = Uint8Array.from(ok);
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const i = (z * ny + y) * nx + x;
      if (was[i]) continue;
      const sum = new Float64Array(12); let c = 0;
      for (const [a, b, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
        const X = x + a, Y = y + b, Z = z + e;
        if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
        const o = (Z * ny + Y) * nx + X;
        if (!was[o]) continue;
        c++; for (let k = 0; k < 12; k++) sum[k]! += d[o * 12 + k]!;
      }
      if (c) { ok[i] = 1; for (let k = 0; k < 12; k++) d[i * 12 + k] = sum[k]! / c; }
    }
  }
}
