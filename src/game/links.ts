import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Physics } from "./config";
import type { MapDef } from "../world/kit";
import type { Nav } from "./nav";
import { FLICK, Pad, facing, turned } from "./pad";
import { Player } from "./player";

/** Ways to get somewhere that walking can't: over a sill or a crate, up on top of something, through a window, off an edge, across a gap, across a wide one with a slide in the air, up a tall wall with a super jump, and up one with Flow's second jump. */
export const KINDS = ["vault", "climb", "window", "drop", "gap", "leap", "super", "double"] as const;
export type LinkKind = (typeof KINDS)[number];
export interface Link { kind: LinkKind; from: THREE.Vector3; to: THREE.Vector3; /** metres past `from` where jump is pressed */ at: number; /** seconds it takes from standing */ secs: number }
/** One spot on the way somewhere. `via` is what to do from there to get to the next. */
export type Way = THREE.Vector3 & { via?: Link };
/** The jumps a search may take from each cell, and which cut-off places they lead into and back out of. */
export interface Leaps { from: Map<number, { to: number; cost: number; link: Link }[]>; open: Set<number> }

/** Seconds after a jump when a dive makes it a super jump, when a slide gives Current's push, and when Flow's second jump goes highest. */
const SUPER = 0.17, PUSH = 0.1, AGAIN = 0.19, RUN = 7;
/** Metres short of the take-off where a jump across drops into the slide it jumps out of. */
const SLIDE_AHEAD = 1.2;
/** Seconds on its feet after a jump before it has missed, long enough to turn back from overrunning the landing. */
const LANDED = 0.6;
/** Seconds before a move that hasn't landed has failed, while it's being looked for. Once it's known, a little more than it takes. */
const LATE = 2.6, SPARE = 0.6;

/** Does it, a tick at a time, pressing keys as it goes. The same keys that proved the link when it was found. Says whether it got there. */
export function* perform(l: Link, p: Player, pad: Pad, look: (yaw: number) => void, dt: () => number): Generator<void, boolean> {
  const dx = l.to.x - l.from.x, dz = l.to.z - l.from.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, mounts = l.kind !== "drop" && l.kind !== "gap" && l.kind !== "leap"; let up = -1, slid = false, twice = false, climbed = false, still = 0;
  // Current's air steers enough to jump from anywhere, and gives a wide jump its push in the air. Core's doesn't, so the push comes from a slide first
  const core = p.physics === "core";
  for (let t = 0; t < (l.secs ? l.secs + SPARE : LATE); t += dt()) {
    const on = (p.pos.x - l.from.x) * ux + (p.pos.z - l.from.z) * uz, gone = up >= 0 || climbed || p.airborne;
    // before the jump it follows the line, after it the landing
    const ax = gone ? l.to.x - p.pos.x : l.from.x + ux * (on + 0.9) - p.pos.x, az = gone ? l.to.z - p.pos.z : l.from.z + uz * (on + 0.9) - p.pos.z, left = L - on, want = facing(...((gone && left > 0.4) || !gone ? [ax, az] : [ux, uz]) as [number, number]);
    look(want); const off = Math.abs(turned(want - p.yaw)); if (p.move.at === "mantle") climbed = true;
    if (gone && p.grounded && Math.hypot(l.to.x - p.pos.x, l.to.z - p.pos.z) < 1 && Math.abs(l.to.y - p.pos.y) < 0.5) return true;
    if (gone && p.grounded && (still += dt()) > LANDED) return false;
    if (off < 1.1 && left > 0.1) { pad.steer(ax, az, p.yaw); pad.hold("sprint"); if (off > 0.5 && !gone) pad.down.delete("sprint"); }
    // past the landing, or down short of it, whichever key points at it, so coming in too fast it presses back the way you would
    else if (gone && (left < 0 || p.grounded) && Math.hypot(ax, az) > 0.3) pad.steer(ax, az, p.yaw);
    // the air only bends a jump a little, so a jump up onto something waits until it's there
    const near = !core || !mounts || on > l.at + 1.5 || reach(p, ux, uz);
    // a slide goes the way the keys point, so it holds the line's, not the ones still steering back onto it
    if (core && l.kind === "leap" && !slid && up < 0 && p.move.at === "ground" && on >= l.at - SLIDE_AHEAD && off < 0.35) { slid = true; for (const k of ["forward", "back", "left", "right"] as const) pad.down.delete(k); pad.steer(ux, uz, p.yaw); pad.tap("slide"); }
    else if (l.kind !== "drop" && up < 0 && !climbed && on >= l.at && near && off < 0.35 && p.grounded) { pad.tap("jump"); up = 0; }
    else if (up >= 0) {
      up += dt();
      if (l.kind === "super" && !slid && up >= SUPER) { slid = true; pad.tap("dive"); } if (!core && l.kind === "leap" && !slid && up >= PUSH) { slid = true; pad.tap("slide"); } if (l.kind === "double" && !twice && up >= AGAIN) { twice = true; pad.tap("jump"); }
    }
    // held, jump grabs a ledge as soon as there's one in reach
    if (mounts && up >= 0 && !climbed) pad.hold("jump");
    yield;
  } return false;
}
/** A wall in front close enough to get up before the jump comes down. */
function reach(p: Player, ux: number, uz: number) { const far = 0.45 + p.speed * 0.1; return [0.5, 1].some((h) => p.world.cast(AT.set(p.pos.x, p.pos.y + h, p.pos.z), ALONG.set(ux, 0, uz), far)); }
const AT = new THREE.Vector3(), ALONG = new THREE.Vector3();
/** Tries it for real from a little off to one side, at this speed, with a gun this heavy. Where they end up, or null. */
export function attempt(world: Collision, l: Link, { aside = 0, speed = 0, skew = 0, weight = 1, flow = l.kind === "double", hz = 60, physics = "current" as Physics } = {}): { at: THREE.Vector3; secs: number; ok: boolean } {
  const p = new Player(world), pad = new Pad(), d = new THREE.Vector3().subVectors(l.to, l.from).setY(0).normalize(), yaw = facing(d.x, d.z), dt = 1 / hz; let to = yaw, secs = 0;
  p.legs = flow ? "flow" : "classic"; p.physics = physics; p.place(new THREE.Vector3(l.from.x - d.z * aside, l.from.y + 0.02, l.from.z + d.x * aside), yaw + skew, 0); p.vel.set(d.x * speed, 0, d.z * speed);
  const run = perform(l, p, pad, (y) => (to = y), () => dt); let r = run.next(); for (; !r.done && secs < LATE + 1; r = run.next()) { p.yaw += turned(to - p.yaw) * (1 - Math.exp(-FLICK * dt)); p.update(dt, pad.input, 0, weight); pad.clear(); secs += dt; }
  return { at: p.pos.clone(), secs, ok: !!r.done && !!r.value };
}
/** Everything that might be different when a bot gets there. A link is only kept if all of these come off. */
export const TRIALS = [{}, { aside: 0.22, speed: 4 }, { aside: -0.22, speed: RUN, weight: 1.12 }, { speed: 10.5 }, { speed: 5, skew: 1.1, weight: 0.86 }, { aside: 0.1, speed: RUN, skew: -0.9, hz: 40 }, { aside: -0.12, speed: 3, flow: true, hz: 144 }];

export type Row = [kind: number, fx: number, fy: number, fz: number, tx: number, ty: number, tz: number, at: number, secs: number];
/** The moves found on a map by `tools/links.ts`. None once the map has changed much: a bot would rather walk than jump at a wall that isn't there. `test/footwork.test.ts` tells you when they need finding again. */
export function linksOf({ links }: Pick<MapDef, "links">, nav: Nav): Link[] {
  if (!links || Math.abs(links.cells / nav.size - 1) > 0.01) return [];
  return (links.rows as Row[]).map(([k, fx, fy, fz, tx, ty, tz, at, secs]) => ({ kind: KINDS[k]!, from: new THREE.Vector3(fx, fy, fz), to: new THREE.Vector3(tx, ty, tz), at, secs }));
}
/** Ties links to the cells they join. Somewhere you can only jump into is left out unless you can jump out of it again. */
export function leaps(nav: Nav, links: Link[]): Leaps {
  const ends = links.map((link) => ({ link, a: nav.nearest(link.from, 2, true), b: nav.nearest(link.to, 2, true) })).filter((e) => e.a >= 0 && e.b >= 0 && e.a !== e.b), hops = ends.map((e) => [nav.region[e.a]!, nav.region[e.b]!] as const);
  const spread = (i: 0 | 1) => { const s = new Set([nav.main]); for (let n = -1; n !== s.size; ) { n = s.size; for (const h of hops) if (s.has(h[i]!)) s.add(h[1 - i]!); } return s; }, back = spread(1), open = new Set([...spread(0)].filter((r) => back.has(r))), from: Leaps["from"] = new Map();
  for (const { link, a, b } of ends) if (open.has(nav.region[a]!) && open.has(nav.region[b]!)) from.set(a, [...(from.get(a) ?? []), { to: b, cost: link.secs * RUN, link }]);
  return { from, open };
}
