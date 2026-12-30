import * as THREE from "three";
import { BODY_RADIUS } from "./player";
import { ARM, CHEST, CLIPS, HIP, LEG, PEL, WIDE, blend, type Clip } from "./motion";

const { sin, cos, min, max, exp, hypot, abs, PI } = Math, clamp = (x: number, a: number, b: number) => min(b, max(a, x)), wrap = (a: number) => Math.atan2(sin(a), cos(a)), soft = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
/** Seconds one stride of both legs takes. Going faster is first longer strides and then quicker ones, the way people do it; sideways and backwards it's quicker, shorter ones all along. `ahead` is how much of it is straight on. */
export function cadence(speed: number, ahead = 1) { const on = 0.35 + 1.45 / (speed + 0.75), off = 0.33 + 0.38 / max(speed, 0.6); return off + (min(on, 1.25) - off) * ahead; }

/** Where in a clip a moment of the stride is, when the clip's feet lift at `off` and the stride's at `end`: walks and runs then mix with their feet down together. Both halves of a stride are alike, and it's smooth through every join. */
export function warp(u: number, end: number, off: number) {
  const half = u < 0.5 ? 0 : 0.5, x = u - half, a = off / end, b = (0.5 - off) / (0.5 - end), m = (2 * a * b) / (a + b), first = x < end, x0 = first ? 0 : end, h = first ? end : 0.5 - end, y0 = first ? 0 : off, y1 = first ? off : 0.5, t = (x - x0) / h, r = 1 - t;
  return half + y0 * r * r * (1 + 2 * t) + y1 * t * t * (3 - 2 * t) + m * h * t * r * (r - t);
}

/** A pose written by hand: hips, lean and turn of hips and chest, then a leg in front and one behind. */
interface Key { hip: [number, number, number]; pel: [number, number, number]; chest: [number, number, number]; lead: Foothold; trail: Foothold }
type Foothold = [x: number, y: number, z: number, pitch: number, yaw: number, knee?: [number, number, number]];
function key(k: Key, left: boolean): Float32Array {
  const r = new Float32Array(WIDE), m = left ? 1 : -1; r.set([k.hip[0] * m, k.hip[1], k.hip[2], k.pel[0], k.pel[1] * m, k.pel[2] * m, k.chest[0], k.chest[1] * m, k.chest[2] * m]);
  ([left ? k.lead : k.trail, left ? k.trail : k.lead] as const).forEach(([x, y, z, pitch, yaw, knee], i) => { const s = i ? 1 : -1, n = knee ?? [0.12, 0, -1]; r.set([x * s, y, z, n[0] * s, n[1], n[2], pitch, -yaw * s], LEG[i]!); r.set([0.09 * s, -0.4, -0.22, 0.45 * s, -0.7, 0.5], ARM[i]!); }); return r;
}
const both = (k: Key) => [key(k, true), key(k, false)] as const;
/** Leaving the ground, hanging, and reaching for it again. */
const RISE = both({ hip: [0, 0.01, 0.02], pel: [-0.1, -0.18, 0.05], chest: [-0.24, 0.14, 0], lead: [0.1, 0.5, -0.3, 0.35, 0.05], trail: [0.1, 0.1, 0.56, 1.1, 0.1] }), HANG = both({ hip: [0, 0.02, 0.02], pel: [0.04, -0.14, 0.03], chest: [-0.2, 0.1, 0], lead: [0.11, 0.44, -0.4, 0.2, 0.05], trail: [0.12, 0.42, 0.44, 1.35, 0.1] }), REACH = both({ hip: [0, -0.02, 0.05], pel: [0.05, -0.1, 0], chest: [-0.14, 0.06, 0], lead: [0.1, 0.06, -0.4, -0.22, 0.05], trail: [0.13, 0.3, 0.3, 0.75, 0.12] });
/** The same with nowhere to go: straight up and down. */
const UP = both({ hip: [0, 0.03, 0], pel: [0, 0, 0], chest: [-0.08, 0, 0], lead: [0.1, 0.12, -0.06, 0.9, 0.1], trail: [0.11, 0.1, 0.1, 1, 0.12] }), TUCK = both({ hip: [0, 0.02, 0.02], pel: [0.08, 0, 0], chest: [-0.2, 0, 0], lead: [0.12, 0.44, -0.2, 0.35, 0.1], trail: [0.14, 0.4, 0.1, 0.7, 0.15] }), DOWN = both({ hip: [0, -0.02, 0.02], pel: [0, 0, 0], chest: [-0.12, 0, 0], lead: [0.13, 0.05, -0.14, 0.15, 0.1], trail: [0.15, 0.08, 0.1, 0.35, 0.15] });
/** Stretched out, arms ahead and legs trailing. */
const DIVE = both({ hip: [0, -0.44, 0.12], pel: [-1.15, 0.1, 0], chest: [-1.2, 0.08, 0.1], lead: [0.13, 0.36, 1.12, 2.4, 0.05, [0.2, -1, -0.2]], trail: [0.16, 0.54, 1.07, 2.5, 0.1, [0.2, -1, -0.3]] });
/** Flat on the floor on its front, legs out behind and toes dug in. */
const PRONE = both({ hip: [0, -0.76, 0.2], pel: [-1.5, 0, 0], chest: [-1.3, 0, 0], lead: [0.15, 0.02, 1.4, 1.7, 0.1, [0, -1, 0]], trail: [0.2, 0.02, 1.35, 1.7, 0.15, [0, -1, 0]] });
/** Down on one hip: the front leg out along the floor, the other folded under it, leaning back. */
const SLIDE = both({ hip: [0.03, -0.75, 0.14], pel: [0.5, -0.35, 0.16], chest: [0.3, -0.12, 0.1], lead: [0.1, 0.03, -0.72, -0.42, 0.1, [0.1, 1, -0.2]], trail: [0.2, 0.05, -0.18, 0.75, 0.5, [0.9, 0.55, -0.4]] });
/** Going backwards there's nothing to slide on but a knee and a boot. */
const SKID = both({ hip: [0, -0.52, 0.14], pel: [-0.25, 0, 0], chest: [-0.42, 0, 0], lead: [0.14, 0, -0.3, 0.05, 0.15], trail: [0.16, 0.02, 0.5, 1.15, 0.1, [0.1, -1, -0.5]] });

/** Running along a wall: how far up it from the body's own feet they go, how far out from it a sole ends up, how much of a lifted foot goes away from it, and radians a sole turns to meet it. */
const WALL = { up: 0.27, gap: 0.02, off: 0.55, bank: 1 };
export interface Foot { /** radians it's rolled over to stand on a wall */ bank: number; /** where it belongs on the ground, in the world, and which way its toes go */ at: THREE.Vector3; yaw: number; pitch: number; /** it stands there and stays there */ down: boolean; /** how far that is from where the stride would have it, wearing off */ off: THREE.Vector3; turn: number; /** and how fast */ going: THREE.Vector3; turning: number; /** 0 to 1 through a step taken standing still */ step: number; /** heel up further than the stride has it, to let the leg reach back to it */ peel: number; /** it had to lift before its time and waits for its next turn */ early: boolean }
const foot = (): Foot => ({ bank: 0, at: new THREE.Vector3(), yaw: 0, pitch: 0, down: false, off: new THREE.Vector3(), turn: 0, going: new THREE.Vector3(), turning: 0, step: 1, peel: 0, early: false });
export interface Going { pos: THREE.Vector3; yaw: number; vel: THREE.Vector3; crouch: number; aim: number; air: number; slide?: number; dive?: number; prone?: number; tilt?: number; /** where it was in its stride, when that was written down: 0 to 1 */ phase?: number }

const STRIDES: readonly Clip[] = [CLIPS.walk, CLIPS.run, CLIPS.sprint, CLIPS.back, CLIPS.left, CLIPS.right];
/** Where the legs and hips are from one frame to the next. It keeps time for the stride, puts feet down and leaves them there until they're due to lift. */
export class Gait {
  readonly row = new Float32Array(WIDE); readonly feet = [foot(), foot()] as const; /** left foot down at 0, right at a half */ phase = 0;
  /** speed across the ground as the body feels it, to its right and behind it */ readonly go = new THREE.Vector2(); /** how far the speed is ahead of what the body has got used to, the same way round: what it leans against */ readonly drag = new THREE.Vector2(); /** 0 standing, 1 on the move */ moving = 0; /** which way the hips have turned to go */ hips = 0; /** how fast it's going up, from where it's been */ rise = 0; /** how far a landing has pushed it down */ dip = 0; /** seconds, for breathing by */ breath = Math.random() * 9;
  /** how far it's off the ground, down on a hip, flat out, lying on the floor, crouched or leaning along a wall, starting and ending gently however suddenly it's told */ readonly in = { air: 0, slide: 0, dive: 0, prone: 0, tilt: 0, crouch: 0 };
  private slow = new THREE.Vector2(); private last = new THREE.Vector3(); private sank = 0; private flying = false; private lead = 0; private other = new Float32Array(WIDE); private was = new Float32Array(WIDE); /** how far the pose was from the one that took over, wearing off */ private gap = new Float32Array(WIDE); private going = new Float32Array(WIDE); private share = new Float32Array(6); private cut = false; private want = new THREE.Vector3(); private idling = true; private ahead = true;

  update(p: Going, dt: number, fresh: boolean) {
    this.breath += dt; const jumped = this.cut; this.cut = false; const s = sin(p.yaw), c = cos(p.yaw), lx = p.vel.x * c - p.vel.z * s, lz = p.vel.x * s + p.vel.z * c, k = (r: number) => (fresh ? 1 : 1 - exp(-r * dt)), { row, go, slow, drag } = this;
    go.x += (lx - go.x) * k(20); go.y += (lz - go.y) * k(20); slow.x += (p.vel.x - slow.x) * k(5.5); slow.y += (p.vel.z - slow.y) * k(5.5);
    const dx = p.vel.x - slow.x, dz = p.vel.z - slow.y, D = hypot(dx, dz), cap = D > 4 ? 4 / D : 1; /* and even a push from nowhere takes a moment to tip it */ drag.x += ((dx * c - dz * s) * cap - drag.x) * k(16); drag.y += ((dx * s + dz * c) * cap - drag.y) * k(16); if (dt > 0 && !fresh) this.rise += (clamp((p.pos.y - this.last.y) / dt, -16, 16) - this.rise) * k(30); else if (fresh) { this.rise = p.vel.y; this.dip = this.sank = 0; } this.last.copy(p.pos);
    const now = this.in, soon = k(32); now.air += (p.air - now.air) * soon; now.slide += ((p.slide ?? 0) - now.slide) * soon; now.dive += ((p.dive ?? 0) - now.dive) * soon; now.prone += ((p.prone ?? 0) - now.prone) * soon; now.tilt += ((p.tilt ?? 0) - now.tilt) * soon; /* lying down sets its own height */ now.crouch += (p.crouch * (1 - (p.prone ?? 0)) - now.crouch) * soon;
    const sp = go.length(), th = sp > 0.05 ? Math.atan2(go.x, -go.y) : 0, { air, slide, tilt, prone } = now, wall = min(1, abs(tilt) / 0.25), up = max(air * (1 - wall), slide, prone) > 0.5;
    // the hips turn part of the way toward where it's going, so a diagonal is a run and not a shuffle
    this.moving += (soft(0.25, 0.9, sp) - this.moving) * k(sp > 0.9 ? 22 : 9); // going sideways at any speed is running with the hips turned that way and the chest held back. Behind that it runs backwards instead
    const across = 0.55 + 0.45 * soft(1.6, 3.6, sp), most = 1.02 - 0.3 * p.aim * +(th < 0); if (abs(th) > (this.ahead ? 1.95 : 1.65)) this.ahead = false; else this.ahead = true; const turned = -clamp(this.ahead ? th : wrap(th + PI), -1.2, 1.2) * across * this.moving * most * 0.8; this.hips += wrap(turned - this.hips) * k(12);
    const a = th + this.hips, ca = cos(a), sa = sin(a), all = abs(ca) + abs(sa), f = max(0, ca) / all, b = max(0, -ca) / all, l = max(0, -sa) / all, r = max(0, sa) / all;
    const jog = clamp((sp - 1.2) / 3.2, 0, 1), dash = clamp((sp - 4.8) / 3, 0, 1) * 0.6, { share } = this; share[0] = f * (1 - jog); share[1] = f * jog * (1 - dash); share[2] = f * jog * dash; share[3] = b; share[4] = l; share[5] = r;
    let end = 0, along = 1e-6, aside = 1e-6; row.fill(0); for (let i = 0; i < 6; i++) { const clip = STRIDES[i]!, w = share[i]!, off = clip.down[0]![1], far = clip.speed * clip.secs * off * w; end += off * w; if (i < 4) along += far; else aside += far; }
    // a foot that's down goes back exactly as fast as the body goes on, and it's only down for as far as a leg can follow
    const secs = cadence(sp, f), stride = sp * secs; end = max(0.1, min(end, 0.92 / max(stride, 0.1))); if (!up) this.phase = (this.phase + dt / secs) % 1; if (p.phase !== undefined && (fresh || !up)) { const by = wrap((p.phase - this.phase) * 2 * PI) / (2 * PI); this.phase = (this.phase + by * k(9) + 1) % 1; } for (let i = 0; i < 6; i++) if (share[i]! > 1e-4) blend(row, STRIDES[i]!, warp(this.phase, end, STRIDES[i]!.down[0]![1]), share[i]!);
    const far = min(3, (stride * end * abs(ca)) / along), wide = min(5, (stride * end * abs(sa)) / aside), ch = cos(this.hips), sh = sin(this.hips); LEG.forEach((o, i) => { const mid = (i ? 0.1 : -0.1) * (1 - 0.35 * f), x0 = mid + (row[o]! - mid) * (f + b) + (row[o]! - mid) * wide * (l + r), /* no further out than a leg goes */ x = abs(x0) < 0.35 ? x0 : Math.sign(x0) * (0.35 + 0.2 * Math.tanh((abs(x0) - 0.35) / 0.2)), z = row[o + 2]! * far; row[o] = x * ch + z * sh + /* along a wall it's the wall they push off */ tilt * 0.75; row[o + 2] = z * ch - x * sh; const kx = row[o + 3]!, kz = row[o + 5]!; row[o + 3] = kx * ch + kz * sh; row[o + 5] = kz * ch - kx * sh; row[o + 7]! += this.hips; const s = ((this.phase + i * 0.5) % 1 - end) / (1 - end); /* low down there's no room to kick a heel up */ const room = 1 - 0.6 * now.crouch; if (row[o + 6]! > 0) row[o + 6]! *= room; row[o + 1] = max(0, row[o + 1]!) * room * min(1, 0.35 + 0.65 * max(far * f, 1 - f)) + /* clear of the ground on the way, and set down gently */ (s > 0 ? sin(s * PI) * (1 - s) * (0.085 + f * dash * 0.24 * sin(s * PI)) * this.moving : 0); });
    row[PEL + 1]! += this.hips; row[HIP + 1]! *= 0.72; this.stand(now.crouch, p.aim); if (this.moving < 1) this.mix(this.other, 1 - this.moving);
    this.aloft(sp, th, dt); const { was, gap, going } = this, wear = exp(-26 * dt); for (let i = 0; i < WIDE; i++) { if (fresh) gap[i] = going[i] = 0; else if (jumped) { gap[i] = was[i]! - row[i]!; going[i] = 0; } else { /* a spring that never swings past, so it starts to give as gently as it ends */ const g = gap[i]!, v = going[i]! + 26 * g; gap[i] = (g + v * dt) * wear; going[i] = (going[i]! - 26 * v * dt) * wear; } was[i] = row[i]! += gap[i]!; }
    this.plant(p, dt, fresh, up, end, secs);
  }
  /** Feet apart, the left one ahead and the hips turned a little away, weight low. */
  private stand(c: number, aim: number) {
    const o = this.other; o.fill(0); o.set([0, -0.012, 0.01, -0.02 * aim, -0.22 - 0.12 * aim, 0, -0.03, 0, 0]);
    o.set([-0.13 - 0.02 * c, 0, -0.13 - 0.05 * aim - 0.1 * c, -0.16 - 0.2 * c, 0, -1, 0, 0.12], LEG[0]); o.set([0.14 + 0.02 * c, 0, 0.13 + 0.04 * aim + 0.13 * c, 0.3 + 0.2 * c, 0, -1, 0.7 * c, -0.5 + 0.2 * c], LEG[1]); for (const i of [0, 1] as const) o.set([i ? 0.08 : -0.08, -0.46, -0.12, i ? 0.3 : -0.3, -0.5, 0.8], ARM[i]);
  }
  private mix(to: Float32Array, w: number) { const r = this.row; for (let i = 0; i < WIDE; i++) r[i]! += (to[i]! - r[i]!) * w; }
  private three(a: Float32Array, m: Float32Array, b: Float32Array, u: number, w: number) { const o = this.other, p = max(0, u), q = max(0, -u), e = 1 - p - q; for (let i = 0; i < WIDE; i++) o[i]! += (a[i]! * p + m[i]! * e + b[i]! * q) * w; }
  /** Everything that isn't standing or running, laid over it by how far into it the body is. */
  private aloft(sp: number, th: number, dt: number) {
    const { other: o, phase, in: { air, slide, dive, prone } } = this, off = max(air, slide) > (this.flying ? 0.3 : 0.4); if (max(air, slide) < 0.02) this.lead = phase > 0.25 && phase < 0.75 ? 0 : 1; const lead = this.lead;
    // the foot in front when it lands is the one that carries the next stride
    if (!off && this.flying) { this.sank -= clamp(-this.rise, 0, 14) * 0.13; this.phase = lead ? 0.5 : 0; this.cut = true; } this.flying = off; this.sank += (-this.dip * 230 - this.sank * 24) * dt; this.dip = clamp(this.dip + this.sank * dt, -0.16, 0.05);
    if (air > 0.001) { const u = clamp(this.rise / 11, -1, 1), run = soft(1, 5, sp) * (0.4 + 0.6 * max(0, cos(th))); o.fill(0); this.three(RISE[lead]!, HANG[lead]!, REACH[lead]!, u, run * (1 - dive)); this.three(UP[lead]!, TUCK[lead]!, DOWN[lead]!, u, (1 - run) * (1 - dive)); if (dive) this.three(DIVE[lead]!, DIVE[lead]!, DIVE[lead]!, 0, dive); this.mix(o, /* what the slide will take isn't the ground's */ min(1, air / max(0.01, 1 - slide))); }
    if (prone > 0.001) { o.fill(0); this.three(PRONE[1]!, PRONE[1]!, PRONE[1]!, 0, 1); this.mix(o, prone); }
    if (slide > 0.001) { const back = soft(0.2, -0.5, cos(th)), way = clamp(-th * (1 - back), -1.2, 1.2), ch = cos(way), sh = sin(way); o.fill(0); this.three(SLIDE[1]!, SLIDE[1]!, SLIDE[1]!, 0, 1 - back); this.three(SKID[0]!, SKID[0]!, SKID[0]!, 0, back); for (const i of LEG) { for (const j of [i, i + 3]) { const x = o[j]!, z = o[j + 2]!; o[j] = x * ch + z * sh; o[j + 2] = z * ch - x * sh; } o[i + 7]! += way; } o[PEL + 1]! += way * 0.8; o[CHEST + 1]! += way * 0.3; this.mix(o, slide); }
  }
  /** Puts feet down where the stride does, keeps them there while the body goes over them, and takes a step when it has turned or drifted too far on the spot. */
  private plant(p: Going, dt: number, fresh: boolean, up: boolean, end: number, secs: number) {
    const s = sin(p.yaw), c = cos(p.yaw), idle = this.moving < 0.5 && !up, changed = idle !== this.idling, /* the wall is their floor: how much so, and which side it is */ on = up ? 0 : min(1, abs(this.in.tilt) / 0.25), side = Math.sign(this.in.tilt), foot = on * WALL.up; this.idling = idle;
    this.feet.forEach((f, i) => {
      const o = LEG[i]!, y = this.row[o + 1]!, x = this.row[o]! + (side * (BODY_RADIUS - WALL.gap - WALL.off * min(y, 0.4)) - this.row[o]!) * on, z = this.row[o + 2]!, w = this.want.set(p.pos.x + x * c + z * s, p.pos.y + y * (1 - 0.7 * on) + foot, p.pos.z + z * c - x * s), yaw = p.yaw + this.row[o + 7]!, mate = this.feet[1 - i]!; f.pitch = this.row[o + 6]!; f.bank = -side * on * WALL.bank; const since = (this.phase + i * 0.5) % 1;
      f.early &&= since < end; if (fresh) { f.peel = 0; f.early = false; f.at.copy(w); f.yaw = yaw; f.off.set(0, 0, 0); f.turn = 0; f.step = 1; f.down = !up && (idle || y < 0.03); return; }
      const behind = (f.at.x - p.pos.x) * p.vel.x + (f.at.z - p.pos.z) * p.vel.z < 0, due = !up && (idle || (since < end && !f.early)), slip = hypot(f.at.x - w.x, f.at.z - w.z), twist = wrap(f.yaw - yaw), loose = () => { f.down = false; f.off.subVectors(f.at, w); f.turn = twist; f.step = 0; f.going.set(0, 0, 0); f.turning = 0; };
      if (f.down) {
        if (!due || abs(p.pos.y + foot - f.at.y) > 0.45) loose(); else if (!idle && hypot(f.at.x - p.pos.x, f.at.z - p.pos.z) > (behind ? 0.62 : 0.66)) { f.early = true; loose(); } else if (idle && mate.down && mate.step >= 1 && (slip > 0.13 || abs(twist) > 0.5)) loose();
        if (f.down) { f.at.y += (p.pos.y + foot - f.at.y) * (1 - exp(-55 * dt)) * /* on a wall it stays put up and down as well */ (1 - on); return; }
      } else if (changed) { f.off.subVectors(f.at, w); f.turn = twist; f.step = 0.25; f.going.set(0, 0, 0); f.turning = 0; }
      if (idle) { f.step = min(1, f.step + dt / 0.27); const u = 1 - soft(0, 1, f.step), high = sin(f.step * PI) * min(0.09, 0.03 + hypot(f.off.x, f.off.z) * 0.25 + abs(f.turn) * 0.03); f.at.copy(w).addScaledVector(f.off, u); f.at.y += high; f.yaw = yaw + f.turn * u; f.pitch = high * 4; if (f.step >= 1) f.down = true; return; }
      // whatever it was out by when it lifted is made up for on the way
      const w0 = 8 / (secs * (1 - end)), wear = exp(-w0 * dt); f.going.addScaledVector(f.off, w0); f.off.addScaledVector(f.going, dt).multiplyScalar(wear); f.going.multiplyScalar(wear).addScaledVector(f.off, -w0); f.turning += f.turn * w0; f.turn = (f.turn + f.turning * dt) * wear; f.turning = f.turning * wear - f.turn * w0; f.at.copy(w).add(f.off); f.yaw = yaw + f.turn; f.step = 1; if (due && y < 0.08) f.down = true;
    });
  }
}
