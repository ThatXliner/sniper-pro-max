/** Measures how bodies move, without drawing them: `bun tools/strides.ts [run,sprint] [--plot out.png]`. Prints how far planted feet slip, how much the head bobs, how hard joints jerk and what a pose costs. `--rig` measures some other version of the body. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import sharp from "sharp";
import { Rig, type Joint } from "../src/game/rig";
import { Actor, SCENES, soles } from "./scenes";

const args = process.argv.slice(2), opt = (n: string) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args[i + 1]; }, soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, other = opt("rig"), Body = other ? ((await import(`${process.cwd()}/${other}`)) as { Rig: typeof Rig }).Rig : Rig, HZ = 120;
type Frame = Record<Joint, THREE.Vector3> & { pos: THREE.Vector3 };
const film = (name: string): Frame[] => { const s = SCENES[name]!, a = new Actor(s, !!other), r = new Body(soldier), out: Frame[] = []; r.pose(a.step(0)); while (!a.done) { const p = a.step(1 / HZ); r.pose(p); if (a.now > (s.from ?? 0.2)) out.push({ ...(Object.fromEntries(Object.entries(r.j).map(([n, q]) => [n, q.clone()])) as Record<Joint, THREE.Vector3>), pos: p.pos }); } return out; };
const q = (a: number[], u: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * u))] ?? 0, names = (args[0] && !args[0].startsWith("--") ? args[0].split(",") : ["walk", "jog", "run", "sprint", "fast", "ramp", "startstop", "strafe", "side", "back", "diagonal", "curve", "turn", "crouchwalk"]);
console.log("move          planted foot, cm/s    farthest      head up/down  side   sharpest jerk of a joint, m/s²\n                  half     95%   under it, cm         cm       cm   foot   knee   hips   head   hand");
for (const n of names) {
  const f = film(n), slip: number[] = []; let sink = 0; for (let i = 1; i < f.length; i++) for (const s of ["L", "R"] as const) { const a = soles(f[i - 1]![`an${s}`], f[i - 1]![`to${s}`]), b = soles(f[i]![`an${s}`], f[i]![`to${s}`]), k = b[0].y < b[1].y ? 0 : 1; sink = Math.min(sink, b[k].y - f[i]!.pos.y); if (b[k].y - f[i]!.pos.y < 0.012 && a[k].y - f[i - 1]!.pos.y < 0.012) slip.push(Math.hypot(b[k].x - a[k].x, b[k].z - a[k].z) * HZ * 100); }
  // against the body and not the world, so going fast doesn't count
  const jerk = (j: Joint) => { const p = f.map((x) => x[j].clone().sub(x.pos)), out: number[] = []; for (let i = 2; i < p.length; i++) out.push(p[i]!.clone().addScaledVector(p[i - 1]!, -2).add(p[i - 2]!).length() * HZ * HZ); return q(out, 0.995); }, span = (g: (x: Frame) => number) => { const a = f.map(g); return (Math.max(...a) - Math.min(...a)) * 100; };
  console.log(n.padEnd(12), q(slip, 0.5).toFixed(1).padStart(9), q(slip, 0.95).toFixed(1).padStart(7), (-sink * 100).toFixed(1).padStart(12), span((x) => x.head.y - x.pos.y).toFixed(1).padStart(14), span((x) => x.head.x - x.pos.x).toFixed(1).padStart(8), ...(["anL", "knL", "pelvis", "head", "wrL"] as const).map((j) => jerk(j).toFixed(0).padStart(6)));
}
{ const a = new Actor(SCENES.sprint!, !!other), p = Array.from({ length: 280 }, () => a.step(1 / HZ)), r = new Body(soldier); let best = Infinity; for (let k = 0; k < 40; k++) { const t = performance.now(); for (const x of p) r.pose(x); best = Math.min(best, (performance.now() - t) / p.length); } console.log(`\na pose takes ${best.toFixed(4)} ms, so 16 take ${(best * 16).toFixed(3)}`); }

const out = opt("plot"); if (out) {
  const W = 1500, H = 380, svg: string[] = [], one = (name: string, row: number) => {
    const f = film(name).slice(0, Math.round(HZ * 1.3)), y0 = row * H, line = (pts: [number, number][], c: string, w = 2) => svg.push(`<polyline fill="none" stroke="${c}" stroke-width="${w}" points="${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}"/>`), text = (x: number, y: number, s: string, c = "#333") => svg.push(`<text x="${x}" y="${y}" font-family="Helvetica" font-size="15" fill="${c}">${s}</text>`);
    const X = (x: number) => 260 - x * 230, Y = (y: number) => y0 + H - 40 - y * 300, paths: [Joint, string][] = [["anL", "#d1495b"], ["knL", "#edae49"], ["pelvis", "#00798c"], ["wrL", "#7a5195"], ["head", "#444"]]; line([[20, Y(0)], [500, Y(0)]], "#bbb", 1); for (const [j, c] of paths) line(f.map((p) => [X(p[j].z - p.pos.z), Y(j === "head" ? p[j].y - 0.75 : p[j].y)]), c); text(20, y0 + 24, `${name}: paths from the side, running right`); paths.forEach(([j, c], i) => text(20, y0 + 46 + i * 18, { anL: "ankle", knL: "knee", pelvis: "hips", wrL: "wrist", head: "head (lowered)" }[j as string] ?? j, c));
    const T = (i: number) => 560 + (i / f.length) * 900, plot = (g: (p: Frame) => number, c: string, mid: number, scale: number, label: string) => { line(f.map((p, i) => [T(i), y0 + mid - g(p) * scale]), c); text(1300, y0 + mid + 20, label, c); };
    plot((p) => p.anL.y, "#d1495b", 120, 120, "left ankle, height"); plot((p) => p.anR.y, "#e8a0aa", 120, 120, ""); plot((p) => -(p.knL.z - p.pos.z), "#edae49", 190, 90, "left knee, ahead"); plot((p) => p.pelvis.y - 0.9, "#00798c", 260, 300, "hips, height x2.5"); plot((p) => p.hipR.z - p.hipL.z, "#5aa9a6", 305, 300, "hips, turn"); plot((p) => p.shR.z - p.shL.z, "#7a5195", 350, 300, "shoulders, turn");
  }; names.forEach(one); await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H * names.length}"><rect width="100%" height="100%" fill="#fff"/>${svg.join("")}</svg>`)).png().toFile(out); console.log(out);
}
