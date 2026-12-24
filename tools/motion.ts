/** Turns recorded motion into the small table the bodies move by: `bun tools/motion.ts`. The recordings belong in assets-src/motion, see CREDITS.md. */
import * as THREE from "three";
import { BVHLoader } from "three/examples/jsm/loaders/BVHLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const RAW = "assets-src/motion", N = 32, SIDES = ["L", "R"] as const;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = v(0, 1, 0);
/** our own body, from tools/blender/models.py, and how far behind the ankle a heel is, for a foot of 1 */
const LEG = 0.845, ARM = 0.53, HEEL = 0.4;

interface Frame { hip: THREE.Vector3; pel: THREE.Quaternion; chest: THREE.Quaternion; legs: { at: THREE.Vector3; knee: THREE.Vector3; pitch: number; yaw: number }[]; arms: { wrist: THREE.Vector3; elbow: THREE.Vector3 }[] }
type Names = Record<"hips" | "spine" | "neck" | "thigh" | "shin" | "foot" | "toe" | "arm" | "fore" | "hand", string>;
const side = (n: string, l: boolean) => n.replace("$Left", l ? "Left" : "Right").replace("$L", l ? "L" : "R");
const UAL1: Names = { hips: "DEF-hips", spine: "DEF-spine001", neck: "DEF-neck", thigh: "DEF-thigh$L", shin: "DEF-shin$L", foot: "DEF-foot$L", toe: "DEF-toe$L", arm: "DEF-upper_arm$L", fore: "DEF-forearm$L", hand: "DEF-hand$L" };
const STYLE: Names = { hips: "Hips", spine: "Chest", neck: "Neck", thigh: "$LeftHip", shin: "$LeftKnee", foot: "$LeftAnkle", toe: "$LeftToe", arm: "$LeftShoulder", fore: "$LeftElbow", hand: "$LeftWrist" };
const ACCAD: Names = { hips: "Hips", spine: "Spine", neck: "Neck", thigh: "$LeftUpLeg", shin: "$LeftLeg", foot: "$LeftFoot", toe: "$LeftToeBase", arm: "$LeftArm", fore: "$LeftForeArm", hand: "$LeftHand" };

/** Joints of one moment, in metres, wherever and whichever way they were recorded. */
type Joints = Record<"hips" | "spine" | "neck" | "hipL" | "hipR" | "knL" | "knR" | "anL" | "anR" | "toL" | "toR" | "shL" | "shR" | "elL" | "elR" | "wrL" | "wrR", THREE.Vector3>;
interface Take { frames: Joints[]; dt: number; rest: Joints; /** how high the ball of the foot is over the ground when it stands on it */ sole: number }

function joints(root: THREE.Object3D, n: Names, scale: number): Joints {
  root.updateMatrixWorld(true); const g = (name: string) => { const o = root.getObjectByName(name); if (!o) throw new Error(`no ${name}`); return o.getWorldPosition(v()).multiplyScalar(scale); }, two = (k: keyof Names) => [g(side(n[k], true)), g(side(n[k], false))] as const;
  const [hipL, hipR] = two("thigh"), [knL, knR] = two("shin"), [anL, anR] = two("foot"), [toL, toR] = two("toe"), [shL, shR] = two("arm"), [elL, elR] = two("fore"), [wrL, wrR] = two("hand");
  return { hips: g(n.hips), spine: g(n.spine), neck: g(n.neck), hipL, hipR, knL, knR, anL, anR, toL, toR, shL, shR, elL, elR, wrL, wrR };
}
function takes(root: THREE.Object3D, clip: THREE.AnimationClip, n: Names, scale: number, dt: number, rest: Joints, sole = 0.012): Take {
  const mix = new THREE.AnimationMixer(root); mix.clipAction(clip).play(); const frames: Joints[] = []; for (let t = 0; t < clip.duration - 1e-4; t += dt) { mix.setTime(t); frames.push(joints(root, n, scale)); } mix.stopAllAction(); return { frames, dt, rest, sole };
}
async function bvh(file: string, n: Names, scale: number, cut?: [number, number], upright?: Joints): Promise<Take> {
  const r = new BVHLoader().parse(await Bun.file(`${RAW}/${file}`).text()), root = r.skeleton.bones[0]!; r.clip.tracks = r.clip.tracks.map((t) => { (t as unknown as { name: string }).name = t.name.replace(/^\.bones\[(.+?)\]/, "$1"); return t; });
  const rest = upright ?? joints(root, n, scale), dt = r.clip.duration / (r.clip.tracks[0]!.times.length - 1), all = takes(root, r.clip, n, scale, dt, rest, 0.025); return cut ? { ...all, frames: all.frames.slice(...cut) } : all;
}
const files = new Map<string, Promise<{ scene: THREE.Object3D; animations: THREE.AnimationClip[] }>>();
async function glb(file: string, clip: string, n: Names, rate = 60): Promise<Take> {
  if (!files.has(file)) files.set(file, Bun.file(`${RAW}/${file}`).arrayBuffer().then((b) => new GLTFLoader().parseAsync(b, "")));
  const g = await files.get(file)!, find = (s: string) => { const c = g.animations.find((a) => a.name === s); if (!c) throw new Error(`no clip ${s}`); return c; }, rest = takes(g.scene, find("A_TPose"), n, 1, 1, null!).frames[0]!; return takes(g.scene, find(clip), n, 1, 1 / rate, rest);
}

const basis = (x: THREE.Vector3, y: THREE.Vector3) => { const Y = y.clone().normalize(), X = x.clone().addScaledVector(Y, -x.dot(Y)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, v().crossVectors(X, Y))); };
/** Which way a body faces, as a turn from facing -z. */
const facing = (j: Joints) => { const a = v().subVectors(j.hipR, j.hipL).normalize().add(v().subVectors(j.shR, j.shL).normalize()); return Math.atan2(-a.z, a.x); };
/** Rewrites one moment as numbers our own body can use: everything from the point `at` on the ground under it, facing -z, to our own size. `face` is the way it's looking. */
function read(j: Joints, rest: Joints, at: THREE.Vector3, face: number, sole: number): Frame {
  const back = new THREE.Quaternion().setFromAxisAngle(UP, -face), home = new THREE.Quaternion().setFromAxisAngle(UP, -facing(rest)), leg = legOf(rest), arm = rest.shL.distanceTo(rest.elL) + rest.elL.distanceTo(rest.wrL), k = LEG / leg, ground = rest.toL.y - sole;
  const p = (q: THREE.Vector3) => q.clone().sub(at).applyQuaternion(back), turned = (a: THREE.Vector3, b: THREE.Vector3) => v().subVectors(b, a).applyQuaternion(back), still = (a: THREE.Vector3, b: THREE.Vector3) => v().subVectors(b, a).applyQuaternion(home), mid = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().lerp(b, 0.5);
  const rel = (now: THREE.Quaternion, was: THREE.Quaternion) => now.multiply(was.invert()), across = (a: THREE.Vector3, b: THREE.Vector3) => v().subVectors(b, a);
  const pel = rel(basis(turned(j.hipL, j.hipR), turned(mid(j.hipL, j.hipR), j.spine)), basis(still(rest.hipL, rest.hipR), still(mid(rest.hipL, rest.hipR), rest.spine)));
  const chest = rel(basis(turned(j.shL, j.shR), turned(j.spine, j.neck)), basis(still(rest.shL, rest.shR), still(rest.spine, rest.neck))), unchest = chest.clone().invert();
  const hip = p(mid(j.hipL, j.hipR)); hip.y -= mid(rest.hipL, rest.hipR).y - ground; hip.multiplyScalar(k);
  const legs = SIDES.map((s) => {
    const h = p(j[`hip${s}`]), kn = p(j[`kn${s}`]), an = p(j[`an${s}`]), to = p(j[`to${s}`]), foot = across(an, to), flat = still(rest[`an${s}`], rest[`to${s}`]), long = Math.hypot(flat.x, flat.z), high = rest[`an${s}`].y - ground;
    // a heel kicked right up tips the foot past straight down, so its turn is how far it leaves the leg's own plane
    const yaw = Math.atan2(-foot.x, Math.hypot(foot.y, foot.z)), pitch = Math.atan2(-foot.y, -foot.z) - Math.atan2(-flat.y, long), out = v(-Math.sin(yaw), 0, -Math.cos(yaw)), top = out.clone().multiplyScalar(Math.sin(pitch)).setY(Math.cos(pitch)), ahead = out.clone().multiplyScalar(Math.cos(pitch)).setY(-Math.sin(pitch));
    // where the ankle would be over the ground if the foot were flat: worked back from the ball while the heel is up, and from the heel while the toes are
    const ref = pitch > 0 ? to.clone().addScaledVector(top, -sole).addScaledVector(out, -long) : an.clone().addScaledVector(top, -high).addScaledVector(ahead, -long * HEEL).addScaledVector(out, long * HEEL);
    return { at: ref.multiplyScalar(k), knee: pole(h, kn, an, v(0, 0, -1)), pitch, yaw };
  });
  const arms = SIDES.map((s) => { const sh = p(j[`sh${s}`]), el = p(j[`el${s}`]), wr = p(j[`wr${s}`]); return { wrist: across(sh, wr).multiplyScalar(ARM / arm).applyQuaternion(unchest), elbow: pole(sh, el, wr, v(0, -1, 0)).applyQuaternion(unchest) }; });
  return { hip, pel, chest, legs, arms };
}
/** Which way the middle of a limb sticks out. */
function pole(a: THREE.Vector3, m: THREE.Vector3, b: THREE.Vector3, else_: THREE.Vector3) { const line = v().subVectors(b, a), o = v().subVectors(m, a); o.addScaledVector(line, -o.dot(line) / line.lengthSq()); return o.length() > 0.012 ? o.normalize() : else_; }
const legOf = (r: Joints) => r.hipL.distanceTo(r.knL) + r.knL.distanceTo(r.anL);

const turnOf = (q: THREE.Quaternion) => { const s = q.w < 0 ? -1 : 1, a = v(q.x * s, q.y * s, q.z * s), L = a.length(); return L < 1e-6 ? v() : a.multiplyScalar((2 * Math.atan2(L, Math.abs(q.w))) / L); };
/** One moment as a row, in the order `src/game/motion.ts` reads it. */
const row = (f: Frame) => [...f.hip.toArray(), ...turnOf(f.pel).toArray(), ...turnOf(f.chest).toArray(), ...f.legs.flatMap((l) => [...l.at.toArray(), ...l.knee.toArray(), l.pitch, l.yaw]), ...f.arms.flatMap((a) => [...a.wrist.toArray(), ...a.elbow.toArray()])];
/** The same row seen in a mirror. */
function mirror(r: number[]) {
  const flip = (a: number[]) => [-a[0]!, a[1]!, a[2]!], spin = (a: number[]) => [a[0]!, -a[1]!, -a[2]!], leg = (o: number) => [...flip(r.slice(o, o + 3)), ...flip(r.slice(o + 3, o + 6)), r[o + 6]!, -r[o + 7]!], arm = (o: number) => [...flip(r.slice(o, o + 3)), ...flip(r.slice(o + 3, o + 6))];
  return [...flip(r.slice(0, 3)), ...spin(r.slice(3, 6)), ...spin(r.slice(6, 9)), ...leg(17), ...leg(9), ...arm(31), ...arm(25)];
}
/** Halfway between moments of a loop, on a curve through them. */
const at = (rows: number[][], i: number) => { const n = rows.length, a = Math.floor(i), k = i - a, get = (q: number) => rows[((q % n) + n) % n]!, [p0, p1, p2, p3] = [get(a - 1), get(a), get(a + 1), get(a + 2)]; return p1.map((b, c) => { const m0 = (p2[c]! - p0[c]!) / 2, m1 = (p3[c]! - b) / 2, d = p2[c]! - b; return b + k * (m0 + k * (3 * d - 2 * m0 - m1 + k * (m0 + m1 - 2 * d))); }); };
const mean = (all: number[][][]) => all[0]!.map((r, i) => r.map((_, c) => all.reduce((s, a) => s + a[i]![c]!, 0) / all.length));
/** Keeps the first few waves of a loop, which is where a stride lives. What it drops is marker noise. */
function waves(rows: number[][], keep: number) {
  const n = rows.length; return rows.map((_, i) => rows[0]!.map((_, c) => { let s = 0; for (let h = 0; h <= keep; h++) { let a = 0, b = 0; for (let q = 0; q < n; q++) { const w = (2 * Math.PI * h * q) / n; a += rows[q]![c]! * Math.cos(w); b += rows[q]![c]! * Math.sin(w); } const w = (2 * Math.PI * h * i) / n; s += ((h ? 2 : 1) / n) * (a * Math.cos(w) + b * Math.sin(w)); } return s; }));
}

interface Strides { rows: number[][]; /** seconds, and metres a second */ period: number; speed: number; n: number }
/** Moments a foot comes down after being well clear of the ground. */
function strikes(t: Take, floor: number, s: "L" | "R") {
  const ground = t.rest.toL.y - t.sole, low = t.frames.map((j) => Math.min(j[`an${s}`].y - (t.rest[`an${s}`].y - ground), j[`to${s}`].y - t.sole) - floor), out: number[] = []; let up = false;
  low.forEach((y, i) => { if (y > 0.03) up = true; else if (up && y < 0.015) { out.push(i); up = false; } }); return out;
}
/** Every clean stride in a recording that goes the way asked for, averaged into one. Real people wander and look about; the mean of a few strides doesn't. */
function strides(t: Take, way: "F" | "B" | "S", o: { pace?: [number, number]; sym?: boolean; most?: number } = {}): Strides {
  const low = t.frames.flatMap((j) => [j.toL.y, j.toR.y]).sort((a, b) => a - b), floor = low[Math.floor(low.length * 0.1)]! - t.sole, found: { rows: number[][]; period: number; speed: number }[] = [];
  for (const foot of SIDES) {
    const hits = strikes(t, floor, foot); hits.slice(1).forEach((z, i) => {
      const a = hits[i]!, n = z - a, period = n * t.dt, first = t.frames[a]!, end = t.frames[z]!, go = v().subVectors(end.hips, first.hips).setY(0), speed = (go.length() / period) * (LEG / legOf(t.rest)); if (period < 0.35 || period > 1.6 || speed < (o.pace?.[0] ?? 0.3) || speed > (o.pace?.[1] ?? 99)) return;
      let fx = 0, fz = 0; for (let q = a; q < z; q++) { const h = facing(t.frames[q]!); fx += Math.sin(h); fz += Math.cos(h); } const face = Math.atan2(fx, fz), local = go.clone().applyAxisAngle(UP, -face).normalize(); if ((way === "F" ? -local.z : way === "B" ? local.z : Math.abs(local.x)) < 0.94) return;
      const turned = facing(end) - facing(first); if (Math.abs(Math.atan2(Math.sin(turned), Math.cos(turned))) > 0.2) return;
      // a stride that starts on the right foot, or goes to the right, is the same thing in a mirror
      const flip = way === "S" ? local.x > 0 : foot === "R"; if (way === "S" && (foot === "R") !== flip) return;
      const mid = v(); for (let q = a; q < z; q++) mid.add(t.frames[q]!.hips.clone().addScaledVector(go, -(q - a) / n)); mid.divideScalar(n).setY(floor);
      let rows = Array.from({ length: n + 1 }, (_, q) => row(read(t.frames[a + q]!, t.rest, mid.clone().addScaledVector(go, q / n), face, t.sole))); if (flip) rows = rows.map(mirror);
      // whatever didn't quite meet at the ends is spread over the whole stride
      const [s0, s1] = [rows[0]!, rows[n]!]; rows = rows.slice(0, n).map((r, q) => r.map((x, c) => x - (s1[c]! - s0[c]!) * (q / n - 0.5)));
      found.push({ rows: Array.from({ length: N }, (_, q) => at(rows, (q / N) * n)), period, speed });
    });
  }
  if (!found.length) throw new Error(`no strides going ${way}`);
  const mid = [...found].sort((a, b) => a.speed - b.speed)[Math.floor(found.length * 0.6)]!, off = (f: (typeof found)[0]) => Math.abs(f.speed - mid.speed) + Math.abs(f.period - mid.period) * 3, near = [...found].sort((a, b) => off(a) - off(b)).slice(0, o.most ?? 10), avg = (k: "period" | "speed") => near.reduce((s, f) => s + f[k], 0) / near.length;
  const rows = mean(near.map((f) => f.rows)); return { rows: o.sym ? even(rows) : rows, period: avg("period"), speed: avg("speed"), n: near.length };
}
/** Left and right made the same, half a stride apart. */
const even = (rows: number[][]) => mean([rows, rows.map((_, i) => mirror(rows[(i + rows.length / 2) % rows.length]!))]);
/** A loop somebody keyed on the spot. Its speed is however fast its feet are carried back while they're down. */
function keyed(t: Take, o: { sym?: boolean } = {}): Strides {
  const n = t.frames.length, face = facing(t.rest); let rows = t.frames.map((j) => row(read(j, t.rest, v(), face, t.sole)));
  rows = Array.from({ length: N }, (_, q) => at(rows, (q / N) * n)); const from = strike(rows, 9); rows = Array.from({ length: N }, (_, q) => at(rows, q + from)); if (o.sym) rows = even(rows); const period = n * t.dt, down = held(rows, 9); let s = 0, m = 0; for (let i = 0; i < N; i++) if (down[i] && down[(i + 1) % N]) { s += rows[(i + 1) % N]![11]! - rows[i]![11]!; m++; } return { rows, period, speed: (s / m) * N / period, n: 1 };
}
const held = (rows: number[][], o: number) => rows.map((r) => r[o + 1]! < 0.03);
const strike = (rows: number[][], o: number) => { const d = held(rows, o); for (let i = 0; i < rows.length; i++) if (d[i] && !d[(i + rows.length - 1) % rows.length] ) { let run = 0; while (d[(i + run) % rows.length] && run < rows.length) run++; if (run > 3) return i; } return 0; };


/** When a foot is down, as shares of the loop, to finer than a frame. */
function span(rows: number[][], o: number): [number, number] {
  const n = rows.length, y = (i: number) => at(rows, i)[o + 1]!, low = Math.min(...rows.map((r) => r[o + 1]!)), LIFT = low + 0.022, on = (i: number) => y(i) < LIFT, best = [0, 0]; const fine = n * 8;
  for (let i = 0; i < fine; i++) if (on(i / 8) && !on((i - 1) / 8)) { let k = 0; while (k < fine && on((i + k) / 8)) k++; if (k > best[1]!) { best[0] = i; best[1] = k; } }
  return [best[0]! / fine, (best[0]! + best[1]!) / fine];
}
/** Starts the loop where the left foot comes down. */
const fromLeft = (s: Strides): Strides => { const by = span(s.rows, 9)[0] * N; return { ...s, rows: s.rows.map((_, i) => at(s.rows, i + by)) }; };
/** Feet that are down stay level with the ground. */
const settle = (s: Strides): Strides => { const low = [9, 17].map((o) => Math.min(...s.rows.map((r) => r[o + 1]!))); return { ...s, rows: s.rows.map((r) => r.map((x, c) => (c === 10 ? x - low[0]! : c === 18 ? x - low[1]! : x))) }; };
const flipped = (s: Strides): Strides => fromLeft({ ...s, rows: s.rows.map(mirror) });
/** Going sideways one foot chases the other, down at 0 and 0.75. Each leg is retimed by itself, smoothly, so they come down half a loop apart like all the others and mix with them. */
function pace(s: Strides, stay = 0.45): Strides {
  const legs = [9, 17].map((o, i) => { const [a, b] = span(s.rows, o); return { o, from: a, was: b - a, to: i * 0.5 }; }), when = (u: number, was: number) => { const a = was / stay, b = (1 - was) / (1 - stay), m = (2 * a * b) / (a + b), first = u < stay, h = first ? stay : 1 - stay, t = (first ? u : u - stay) / h, y0 = first ? 0 : was, y1 = first ? was : 1, r = 1 - t; return y0 * r * r * (1 + 2 * t) + y1 * t * t * (3 - 2 * t) + m * h * t * r * (r - t); };
  return { ...s, rows: s.rows.map((r, q) => { const out = [...r]; for (const l of legs) { const u = (((q / N - l.to) % 1) + 1) % 1, leg = at(s.rows, (l.from + when(u, l.was)) * N); for (let c = l.o; c < l.o + 8; c++) out[c] = leg[c]!; } return out; }) };
}

if (import.meta.main) {
  const cuts = (await Bun.file(`${RAW}/style100/Frame_Cuts.csv`).text()).split(/\r?\n/).map((l) => l.split(",")), cut = (style: string, k: string) => ["START", "STOP"].map((e) => +cuts.find((r) => r[0] === style)![cuts[0]!.indexOf(`${k}_${e}`)]!) as [number, number], style = (s: string, k: string) => bvh(`style100/${s}_${k}.bvh`, STYLE, 0.01, cut(s, k)), /* that skeleton's own zero is no way to stand, so what they're measured from is the man himself at ease */ upright = (await bvh("accad/Male1_A1_Stand.bvh", ACCAD, 0.01)).frames[20]!, accad = (f: string) => bvh(`accad/${f}.bvh`, ACCAD, 0.01, undefined, upright);
  const side = settle(fromLeft({ ...strides(await style("Neutral", "SR"), "S") })), loops: Record<string, Strides> = {
    walk: strides(await accad("Male1_B3_Walk"), "F", { sym: true }), run: strides(await accad("Male1_C03_Run"), "F", { sym: true }), sprint: keyed(await glb("ual1.glb", "Sprint_Loop", UAL1), { sym: true }), back: strides(await accad("Male1_C07_RunBack"), "B", { sym: true }), left: side, right: flipped(side),
  };
  const out: Record<string, unknown> = {}, put = (rows: number[][], rest: object) => ({ ...rest, rows: Buffer.from(Int16Array.from(rows.flat(), (x) => Math.max(-32767, Math.min(32767, Math.round(x * 8192)))).buffer).toString("base64") }), round = (x: number) => Math.round(x * 1000) / 1000;
  for (const [name, s0] of Object.entries(loops)) { const even = { ...s0, rows: waves(s0.rows, 7) }, s = settle(fromLeft(name === "left" || name === "right" ? pace(even) : even)), down = [9, 17].map((o) => span(s.rows, o).map(round)); /* as fast as its feet really go back while they're down, which is what has to match the ground */ const sweep = [9, 17].reduce((sum, o, i) => { const [a, b] = down[i]!, p = at(s.rows, a! * N), q = at(s.rows, b! * N); return sum + Math.hypot(q[o]! - p[o]!, q[o + 2]! - p[o + 2]!) / (b! - a!) / s.period / 2; }, 0); out[name] = put(s.rows, { n: N, secs: round(s.period), speed: round(sweep), down }); console.log(name.padEnd(8), `${s.n} strides, ${s.period.toFixed(2)} s, ${s.speed.toFixed(2)} m/s, feet sweeping at ${sweep.toFixed(2)}, down`, JSON.stringify(down)); }
  await Bun.write("src/game/motion.json", JSON.stringify(out) + "\n"); console.log(`${(JSON.stringify(out).length / 1024).toFixed(0)} KB`);
}
