import * as THREE from "three";
import type { Collision } from "../engine/world";
import { segSeg } from "./actor";
import { MOUNTED } from "./config";
import { ARM, BENCH, BENCH_REST, CALLED, GRADES, GRENADE_TURRET, MEDBAY, MOUNT, STRIKE, TRENCH_BUCKET, WORKS, isRuin, isWall, pivotOf, reaching, type WorkKind, type Works } from "./works";

/** One line of what something does at a step. `now` is null for what only the next step has, and `next` where it stays as it is. */
export interface Fact { name: string; now: string | null; next: string | null }
/** Everything there is to say about something in a base that you're looking at. */
export interface Closer { name: string; about: string; /** what's wrong with it */ state: string | null; facts: Fact[]; /** the step after the one it's at: what it adds, what it costs, and what has to come first */ next: { name: string; gain: string; price: number; first: string | null } | null }

const ABOUT: Record<WorkKind, string> = {
  barricade: "Boards up a way in. They have to break it before they can walk through.",
  logs: "Part of your wall. If it breaks, they come in through the hole.",
  stone: "Part of your wall. If it breaks, they come in through the hole.",
  sentry: "Shoots whatever is nearest by itself. You can also climb on and fire it yourself, and it does more that way.",
  gun: "Climb on and fire it yourself. It never runs out, but it has to cool down.",
  bucket: "Dumps a bucket of water on the small zombies below this wall, making them stop for a moment.",
  grenade: "Lobs grenades at zombies it can see. Each blast catches the crowd around it.",
  bench: "Tap it to fill your ammo and grenades. Once it's upgraded, your rounds also hit harder for a while after you've used it.",
  horn: "Blow it when you're ready and the next wave comes early.",
  armory: "The one place to change what you carry. It sells guns and attachments, and can make your guns hit harder for good.",
  medbay: "Stand by it and you heal.",
  flag: "Raise it to make the whole place bigger. Everything you've built comes with you.",
  tower: "A ruin you can repair and make part of your fortress.",
  farm: "A ruin you can repair and make part of your fortress.",
  radio: "Calls strikes down from orbit on the crowd.",
};
const n = (x: number) => (Math.round(x * 10) / 10).toLocaleString("en-US");
/** What something does at step `l`, by name, in the same order at every step. */
function does(kind: WorkKind, l: number): [string, string][] {
  const out: [string, string][] = [], k = l - 1, tier = WORKS[kind].tiers[k]; if (!tier) return out;
  if (kind === "sentry") { const s = MOUNT.sentry[k]!.auto!; out.push(["Damage a second", n(s.damage * s.rate)], ["Reach", `${s.reach} m`]); }
  if (kind === "gun") {
    const m = MOUNT.gun[k]!;
    out.push(["Damage a second", n((MOUNTED.damage.torso * m.damage) / m.cycle)], ["Fires for", `${n(m.heat)} s`], ["Cools down in", `${n(m.cool)} s`]);
    if (m.auto) out.push(["Unmanned damage a second", n(m.auto.damage * m.auto.rate)], ["Unmanned reach", `${m.auto.reach} m`]);
  }
  if (kind === "bucket") out.push(["Splash radius", `${n(TRENCH_BUCKET.radius)} m`], ["Stalls for", `${n(TRENCH_BUCKET.daze)} s`], ["Refills in", `${TRENCH_BUCKET.rest} s`]);
  if (kind === "grenade") out.push(["Blast radius", `${GRENADE_TURRET.radius} m`], ["Reach", `${GRENADE_TURRET.reach} m`], ["Reloads in", `${n(1 / GRENADE_TURRET.rate)} s`]);
  if (kind === "bench") { const b = BENCH[k]!; if (b.secs) out.push(["Your damage", `${n(b.times)}x`], ["Lasts", `${b.secs} s`]); out.push(["Ready again in", `${BENCH_REST} s`]); }
  if (kind === "horn") out.push(["Money from that wave", `+${Math.round((CALLED - 1) * 100)}%`]);
  if (kind === "armory") out.push(["Best your guns get", `${n(GRADES[l]!.times)}x damage`]);
  if (kind === "medbay") { const m = MEDBAY[k]!; out.push(["Heals", `${m.rate} a second`], ["Reach", `${m.reach} m`]); if (m.all) out.push(["Anywhere else", `${m.all} a second`]); }
  if (kind === "radio") { const s = STRIKE[k]!; out.push(["Shells", `${s.shells}`], ["Damage each", `${s.damage}`], ["Ready again in", `${s.rest} s`]); }
  if (tier.hp > 1) out.push(["Strength", n(tier.hp)]);
  return out;
}
/** What there is to know about plot `i` as it stands. */
export function closer(w: Works, i: number): Closer {
  const { kind, name } = w.plots[i]!, l = w.levels[i]!, here = w.tier(i), to = WORKS[kind].tiers[l] ?? null, ward = w.wards.list[i]!, job = w.job(i), fixing = job?.what === "repair", was = new Map(does(kind, l)), will = new Map(to ? does(kind, l + 1) : []);
  const facts = [...new Set([...will.keys(), ...was.keys()])].map((f): Fact => { const a = was.get(f) ?? null, b = will.get(f) ?? null; return { name: f, now: a, next: a === b ? null : b }; }), left = Math.ceil((100 * ward.hp) / Math.max(1, ward.full));
  const state = !l || kind === "flag" || isRuin(kind) || left >= 100 ? null : left <= 0 ? "Broken" : `Damaged, ${left}% left`;
  const first = job && !fixing ? (job.wave ? `Once you've cleared wave ${job.wave}` : job.needs ? `After ${reaching(job.needs).name.toLowerCase()}` : null) : null;
  const about = kind === "gun" && w.mount(i)?.auto ? "Covers you while the seat is empty. Climb on to take over and fire faster." : ABOUT[kind];
  return { name: kind === "flag" ? "Flag" : kind === "barricade" || isWall(kind) ? name : (here ?? to)!.name, about, state, facts, next: to && (kind !== "flag" || job) ? { name: to.name, gain: to.gain, price: to.price, first } : null };
}

/** How far off (m) the health of something damaged starts to fade, and where it's gone. */
const PLAIN = 28, LOST = 48;
/** Something damaged: where its health goes, just over it, the share it has left and how plain to show it from here. */
export interface Hurt { /** its plot */ i: number; at: THREE.Vector3; left: number; plain: number }
/** Everything that has lost some of its health and is near enough to `eye` to say so. Something broken stays, with nothing left, until it's repaired. */
export function hurtOf(w: Works, eye: THREE.Vector3): Hurt[] {
  const out: Hurt[] = []; w.plots.forEach((q, i) => {
    const { hp, full, safe, slight, plan, block: b } = w.wards.list[i]!; if (safe || !w.levels[i] || full <= 0 || hp > full * 0.995 || q.kind === "flag" || isRuin(q.kind)) return; const far = q.at.distanceTo(eye); if (far >= LOST) return;
    const at = q.over ? pivotOf(q, new THREE.Vector3()) : q.at.clone(); at.y += slight ? (q.over ? ARM.up : WORKS[q.kind].size[1] + 0.6) : plan.tall + 0.35;
    /* the middle of a wall is stone, so it goes out to whichever face you're on */ if (!slight) { const clear = plan.wall ? plan.wall.deep + 0.3 : 1.7, side = Math.sign((eye.z - at.z) * b.ux - (eye.x - at.x) * b.uz) || 1; at.x -= b.uz * clear * side; at.z += b.ux * clear * side; }
    out.push({ i, at, left: Math.max(0, hp / full), plain: Math.min(1, (LOST - far) / (LOST - PLAIN)) });
  }); return out;
}

/** Metres off that something can be looked into: what stands, and a spot where something could. */
const FAR = 14, SPOT = 8;
const A = new THREE.Vector3(), B = new THREE.Vector3(), E = new THREE.Vector3(), H = new THREE.Vector3();
/** The plot somebody has right in front of their eyes, or -1. Walls are everywhere you look, so one only counts with something wrong with it. */
export function faced(w: Works, world: Pick<Collision, "clear">, eye: THREE.Vector3, dir: THREE.Vector3): number {
  let best = -1, bd = Infinity; E.copy(eye).addScaledVector(dir, FAR);
  w.plots.forEach((q, i) => {
    const l = w.levels[i]!; if ((isRuin(q.kind) && l) || (isWall(q.kind) && w.job(i)?.what !== "repair")) return; const { plan, block, slight } = w.wards.list[i]!, far = l ? FAR : SPOT; let r: number;
    if (slight) { const [wide, tall] = WORKS[q.kind].size; r = wide + 0.1; A.copy(q.at).setY(q.at.y + Math.min(r, tall / 2)); B.copy(q.at).setY(q.at.y + Math.max(tall / 2, Math.min(tall, 2.6) - r)); }
    else { r = Math.min(plan.tall, 3) / 2; const half = Math.max(0.1, plan.wide - r); A.set(q.at.x - block.ux * half, q.at.y + r, q.at.z - block.uz * half); B.set(q.at.x + block.ux * half, q.at.y + r, q.at.z + block.uz * half); }
    const [d, t] = segSeg(eye, E, A, B), off = t * FAR; if (d > r || off > far || off - d >= bd) return;
    /* it's no way to see what's behind a wall, though the thing itself is allowed to be in the way */ H.copy(eye).addScaledVector(dir, Math.max(0, off - r - 0.5)); if (!world.clear(eye, H, -1, 0)) return; bd = off - d; best = i;
  });
  return best;
}
