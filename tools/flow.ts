/** Sweep single movement presses with Flow legs: bun tools/flow.ts [source or source:target] [--json]. */
import { Vector3, Vector4 } from "three";
import type { Action } from "../src/engine/input";
import type { Pipeline } from "../src/engine/pipeline";
import { Collision } from "../src/engine/world";
import type { Physics } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Gadgets } from "../src/game/gadgets";
import { WALK, type MoveEvent, type Player } from "../src/game/player";
import { Kit } from "../src/world/kit";
import { rig } from "./core";

export const RATES = [60, 144] as const;
const MODES = ["core", "current"] as const;
const POST = 0.3, WATCH = 0.55, WALK_PACE = WALK * 0.95;
const FIXTURES = ["flat", "wall", "ledge", "high ledge", "hook"] as const;
type Fixture = (typeof FIXTURES)[number];
type Move = "walk" | "sprint" | "crouch" | "slide" | "jump" | "double" | "tuck" | "landing" | "prone" | "super" | "wall run" | "wall kick" | "mantle" | "fire" | "release" | "carve" | "stand";
export interface Join { from: Move; to: Move; fixture?: Fixture; variant?: "diagonal" | "tool" | "same wall" | "slow" | "slide hop" }

const flat: Partial<Record<Move, Move[]>> = {
  walk: ["sprint", "crouch", "slide", "jump", "prone"],
  sprint: ["walk", "slide", "jump", "prone", "carve"],
  crouch: ["walk", "sprint", "slide", "jump", "prone"],
  slide: ["crouch", "jump", "prone", "stand", "carve"],
  jump: ["double", "tuck", "super", "landing", "carve"],
  double: ["double", "tuck", "super", "landing", "carve"],
  tuck: ["tuck", "double", "super", "landing", "stand", "carve"],
  landing: ["sprint", "slide", "jump", "carve"],
  prone: ["crouch", "jump", "sprint"],
  super: ["double", "tuck", "super", "landing", "stand", "carve"],
  carve: ["double", "tuck", "super", "landing", "carve"],
  stand: ["slide", "jump", "prone", "carve"],
};
export const JOINS: Join[] = [
  ...Object.entries(flat).flatMap(([from, targets]) => targets.map((to) => ({ from: from as Move, to }))),
  { from: "sprint", to: "slide", variant: "diagonal" },
  { from: "jump", to: "tuck", variant: "diagonal" },
  { from: "jump", to: "tuck", variant: "slow" },
  { from: "jump", to: "sprint", variant: "slide hop" },
  { from: "jump", to: "wall run", fixture: "wall" },
  { from: "jump", to: "wall kick", fixture: "wall" },
  { from: "double", to: "wall run", fixture: "wall" },
  { from: "tuck", to: "wall run", fixture: "wall" },
  ...(["wall kick", "tuck", "super", "landing"] as const).map((to) => ({ from: "wall run", to, fixture: "wall" } as const)),
  ...(["double", "tuck", "super", "landing"] as const).map((to) => ({ from: "wall kick", to, fixture: "wall" } as const)),
  { from: "wall kick", to: "wall kick", fixture: "wall", variant: "same wall" },
  ...(["walk", "sprint", "slide"] as const).map((from) => ({ from, to: "mantle", fixture: "ledge" } as const)),
  { from: "jump", to: "mantle", fixture: "high ledge" },
  ...(["sprint", "slide", "jump", "prone", "carve"] as const).map((to) => ({ from: "mantle", to, fixture: "ledge" } as const)),
  ...(["walk", "sprint", "slide", "jump", "double", "tuck", "prone", "super", "landing", "carve"] as const).map((from) => ({ from, to: "fire", fixture: "hook" } as const)),
  { from: "fire", to: "release", fixture: "hook", variant: "tool" },
  ...(["release", "tuck", "super", "landing"] as const).map((to) => ({ from: "fire", to, fixture: "hook" } as const)),
  ...(["double", "tuck", "super", "landing", "fire", "carve"] as const).map((to) => ({ from: "release", to, fixture: "hook" } as const)),
];

function world(fixture: Fixture) {
  const k = new Kit();
  k.slab("cobble", -200, 200, -1, 0, -200, 200);
  if (fixture === "wall") k.slab("cobble", 5, 6, 0, 30, -150, 150);
  if (fixture === "ledge" || fixture === "high ledge") k.slab("cobble", -20, 20, 0, fixture === "ledge" ? 1.35 : 1.85, -130, 0);
  if (fixture === "hook") k.slab("cobble", -16, 16, 4, 20, -23, -22);
  return new Collision(k.soup);
}
const worlds = Object.fromEntries(FIXTURES.map((f) => [f, world(f)])) as Record<Fixture, Collision>;
const anchor = new Vector3(0, 9, -22), hand = new Vector3();
const pipe = { smoke: Array.from({ length: 4 }, () => new Vector4(0, -100, 0, 0)), room: new Float32Array(400) } as unknown as Pipeline;
const gadgets = new Gadgets(worlds.hook, pipe, { puff() {}, emit() {} } as unknown as Fx, "grapple");
type Event = MoveEvent | "shoot" | "miss" | "empty" | "bite";

/** Read only for diagnostics. Inputs and setup use the same public entry points as play. */
function internals(p: Player) {
  return p as unknown as { pace: number; jumps: number; slideReady: number; wallLock: number; c: { wall: boolean; ceil: boolean }; lastWall: Vector3 };
}

function driver(join: Join, physics: Physics, hz: number, tireless = false) {
  const fixture = join.fixture ?? "flat";
  const { p, down, tap, step } = rig(physics, worlds[fixture], "on", hz);
  p.tireless = tireless;
  const events: Event[] = [];
  let shooting = false;
  p.onEvent = (e) => { if (e !== "step") events.push(e); };
  if (fixture === "hook") {
    gadgets.rest(); gadgets.refill();
    gadgets.onEvent = (e) => {
      if (e === "shoot" || e === "miss" || e === "empty" || e === "bite") events.push(e);
      if (e === "shoot" || e === "bite") shooting = e === "shoot";
    };
  }
  function hold(...keys: Action[]) { down.clear(); for (const k of keys) down.add(k); }
  function aimHook() {
    const d = anchor.clone().sub(p.eyePos());
    p.yaw = Math.atan2(-d.x, -d.z);
    p.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
  }
  /** A frame of real keydown. Shift remains held for gait requests. */
  function press(key: Action) { down.add(key); tap(key); }
  function tick(tool = false) {
    events.length = 0;
    if (tool) gadgets.useTool(p);
    step();
    if (fixture === "hook") gadgets.update(1 / hz, p, hand);
    down.delete("jump"); down.delete("slide"); down.delete("dive");
    return read();
  }
  function read() {
    const { at } = p.move, i = internals(p);
    return {
      at, events: [...events], speed: p.speed, vx: p.vel.x, vy: p.vel.y, vz: p.vel.z, x: p.pos.x, y: p.pos.y, z: p.pos.z,
      prone: p.prone, ducked: p.ducked, sliding: p.sliding, grounded: p.grounded, shooting, sprint: down.has("sprint"),
      dived: p.move.at === "air" && p.move.dived, height: p.bodyHeight, stamina: p.stamina, jumps: i.jumps,
      runUp: Math.max(i.pace, p.speed) > WALK * 1.2, slideReady: i.slideReady, wallLock: i.wallLock, usedWall: i.lastWall.lengthSq() > 0,
      contact: i.c.wall || i.c.ceil, charges: fixture === "hook" ? gadgets.tool.n : 0,
    };
  }
  const seconds = (s: number) => { for (let f = 0; f < Math.round(s * hz); f++) tick(); };
  function until(ok: () => boolean, limit = 2) {
    for (let f = 0; !ok() && f < Math.ceil(limit * hz); f++) tick();
    if (!ok()) throw new Error(`${physics} ${hz} Hz ${joinName(join)}: source setup failed (${JSON.stringify(read())})`);
  }
  function carve() { hold("right"); p.yaw -= 2.5 / hz; }
  function prepare() {
    const from = join.from;
    const ledgeStart = from === "mantle" ? 8 : from === "slide" ? 10 : from === "walk" ? 3.2 : 6.3;
    const z = fixture === "ledge" || fixture === "high ledge" ? ledgeStart : fixture === "hook" ? 9 : 35;
    const wallX = join.to === "wall run" && (from === "double" || from === "tuck") ? 4.25 : 4.48;
    p.place(new Vector3(fixture === "wall" ? wallX : 0, 0, z), 0, 0);
    if (from === "crouch") { hold("forward"); press("slide"); return tick(); }
    if (from === "walk") { hold("forward"); return tick(); }
    hold("forward", "sprint");
    if (from === "sprint" || join.variant === "slow") hold("forward");
    // Every source except walk/crouch begins with walking or running at pace.
    if (from === "mantle") until(() => p.pos.z < 0.85);
    else seconds(0.65);
    if (from === "sprint") { press("sprint"); return tick(); }
    if (from === "slide" || from === "stand") {
      down.delete("sprint"); press("slide"); const start = tick();
      if (from === "slide") return start;
      seconds(0.14); press("sprint"); return tick();
    }
    if (from === "fire" || from === "release") {
      aimHook(); const start = tick(true);
      if (from === "fire") return start;
      until(() => p.move.at === "hook"); seconds(0.22); p.pitch = 0.22; press("jump"); return tick();
    }
    if (from === "prone") { down.delete("sprint"); press("dive"); return tick(); }
    if (join.variant === "slide hop") { press("slide"); tick(); seconds(0.14); }
    press("jump"); const start = tick();
    if (from === "jump" || from === "landing" || from === "carve" || from === "mantle") return start;
    if (from === "wall run" || from === "wall kick") {
      until(() => p.move.at === "wall");
      if (from === "wall run") return read();
      seconds(0.13); press("jump"); return tick();
    }
    if (join.to === "wall run") hold();
    seconds(0.13);
    press(from === "double" ? "jump" : from === "tuck" ? "slide" : "dive");
    return tick();
  }
  function continueSource() {
    if (join.from === "carve" && p.airborne) carve();
    if (join.variant === "same wall") { p.yaw = -Math.PI / 2; hold("forward"); }
  }
  function settleSource() {
    if (join.to === "stand" || join.to === "sprint") down.delete("sprint");
    if (join.to === "wall run") hold();
  }
  function startTarget() {
    switch (join.to) {
      case "walk":
        hold("forward"); if (p.ducked) press("slide"); break;
      case "sprint": case "stand": hold("forward"); press("sprint"); break;
      case "crouch": case "slide": case "tuck":
        if (join.variant === "diagonal") hold("forward", "right");
        press("slide"); break;
      case "jump": case "double": case "wall kick": case "mantle": case "carve": press("jump"); break;
      case "prone": case "super": press("dive"); break;
      case "wall run": hold("forward", "right", "sprint"); break;
      case "fire": aimHook(); return true;
      case "release":
        if (join.variant === "tool") return true;
        p.pitch = 0.22; press("jump"); break;
      case "landing": break;
    }
    return false;
  }
  return { p, press, hold, tick, read, seconds, until, aimHook, prepare, settleSource, continueSource, startTarget, carve };
}
type Frame = ReturnType<ReturnType<typeof driver>["read"]>;
const has = (f: Frame, e: Event) => f.events.includes(e);
const plainJump = (f: Frame) => has(f, "jump") && !has(f, "double") && !has(f, "walljump");
export const joinName = ({ from, to, variant }: Join) => `${from}→${to}${variant ? ` (${variant})` : ""}`;

function sourceComplete(join: Join, f: Frame, age: number) {
  switch (join.from) {
    case "walk": case "sprint": case "crouch": case "prone": case "stand": return age >= 0.45;
    case "jump": case "double": case "tuck": case "super": case "release": case "carve": case "wall kick": case "landing": return has(f, "land") || f.grounded;
    case "slide": return f.at !== "slide";
    case "wall run": return f.at !== "wall";
    case "mantle": return f.at !== "mantle";
    case "fire": return !f.shooting && f.at !== "hook";
  }
}

function targetStarted(join: Join, before: Frame, f: Frame, control: Frame) {
  switch (join.to) {
    case "walk":
      return f.grounded && !f.ducked && !f.sliding && (before.ducked ? control.ducked : f.speed < control.speed - 0.04);
    case "sprint":
      if (join.variant === "slide hop" && f.at === "air") return f.speed > control.speed + 0.25;
      return f.grounded && !f.ducked && !f.sliding && (control.ducked || f.speed > control.speed + 0.04);
    case "stand":
      return f.grounded && !f.prone && !f.sliding && (control.sliding || control.prone || before.sliding && before.grounded);
    case "crouch": return f.grounded && f.ducked && !f.prone && (!control.ducked || control.prone);
    case "slide": return has(f, "slide") && !has(control, "slide");
    case "jump": case "carve": return plainJump(f);
    case "double": return has(f, "double");
    case "tuck": return !before.sliding && f.sliding && (f.at === "air" || has(f, "land"));
    case "prone": return has(f, "dive") && f.grounded && f.prone;
    case "super": return has(f, "dive") && f.at === "air";
    case "wall run": return f.at === "wall" && control.at !== "wall";
    case "wall kick": return has(f, "walljump");
    case "mantle": return has(f, "mantle");
    case "fire": return has(f, "shoot");
    case "release": return before.at === "hook" && has(f, "unhook") && !has(control, "unhook");
    case "landing": return has(f, "land");
  }
}

function baseline(join: Join, physics: Physics, hz: number) {
  const d = driver(join, physics, hz), frames = [d.prepare()];
  const initial = frames[0]!;
  const sourceEvents: Partial<Record<Move, Event>> = { jump: "jump", double: "double", slide: "slide", super: "dive", prone: "dive", mantle: "mantle", fire: "shoot", release: "unhook", "wall kick": "walljump" };
  const event = sourceEvents[join.from];
  if (event && !has(initial, event) || join.from === "tuck" && !initial.sliding || join.from === "wall run" && initial.at !== "wall") {
    throw new Error(`Wrong source for ${physics} ${hz} Hz ${joinName(join)}: ${JSON.stringify(initial)}`);
  }
  d.settleSource();
  while (!sourceComplete(join, frames.at(-1)!, frames.length / hz) && frames.length < hz * 5) {
    d.continueSource(); frames.push(d.tick());
  }
  const last = frames.at(-1)!;
  if (!sourceComplete(join, last, frames.length / hz)) throw new Error(`No source end for ${physics} ${hz} Hz ${joinName(join)}`);
  const end = frames.length - 1;
  if (end === 0) throw new Error(`No source span for ${physics} ${hz} Hz ${joinName(join)}: ${JSON.stringify(last)}`);
  const next = () => { d.continueSource(); frames.push(d.tick()); };
  let contact = end;
  if (join.to === "landing") {
    while (!has(frames[contact]!, "land") && contact - end < 3 * hz) { next(); contact++; }
    if (!has(frames[contact]!, "land")) throw new Error(`No landing for ${physics} ${hz} Hz ${joinName(join)}`);
  }
  for (let f = 0; f < Math.ceil((POST + WATCH) * hz) + 2; f++) next();
  return { frames, end, contact };
}

function replay(join: Join, physics: Physics, hz: number, start: number, tireless = false) {
  const d = driver(join, physics, hz, tireless);
  d.prepare();
  d.settleSource();
  for (let f = 0; f < start; f++) { d.continueSource(); d.tick(); }
  d.continueSource();
  return d;
}

/** Clean B references start from their own minimum useful approach, with no previous trick or lock. */
function clean(join: Join, physics: Physics, hz: number) {
  const fixture = join.fixture === "high ledge" ? "ledge" : join.fixture;
  let source: Move = "sprint";
  switch (join.to) {
    case "walk": case "crouch": source = "walk"; break;
    case "double": case "tuck": case "super": case "landing": source = "jump"; break;
    case "wall run": source = "wall run"; break;
    case "wall kick": source = "wall run"; break;
    case "mantle": source = "mantle"; break;
    case "release": source = "release"; break;
    case "stand": source = "stand"; break;
  }
  if ((join.to === "jump" || join.to === "carve") && (join.from === "walk" || join.from === "crouch")) source = join.from;
  const r = driver({ ...join, from: source, fixture }, physics, hz);
  let f = r.prepare();
  if (join.to === "release" || join.to === "mantle" || join.to === "stand" || join.to === "wall run") return f.speed;
  if (join.to === "landing") { r.until(() => r.p.grounded); return r.p.speed; }
  if (source === "jump") r.seconds(0.13);
  if (source === "walk" || source === "sprint" || source === "crouch") r.seconds(0.55);
  const tool = r.startTarget();
  f = r.tick(tool);
  if (join.to === "sprint" || join.to === "walk") { r.seconds(0.2); return r.p.speed; }
  return f.speed;
}

type Reason = "stamina" | "lock" | "used" | "geometry" | "alternate";
type Attempt = {
  ms: number; afterEnd: number; state: string; result: string; reason?: Reason;
  position: [number, number, number]; stamina: number;
  delay?: number; speed?: number; entryLoss?: number; cleanLoss?: number; below?: number; belowCapped?: boolean;
  snap?: { ms: number; speed: number; degrees: number; vertical: number };
};
const ms = (seconds: number) => Math.round(seconds * 1000);
const powered = new Set<Move>(["slide", "double", "tuck", "super"]);
const lowPace = new Set<Move>(["crouch", "prone"]);
const impulses = new Set<Event>(["land", "dive", "walljump", "unhook", "jump", "hook"]);

function state(f: Frame) {
  if (f.prone) return f.grounded ? "prone" : "diving";
  if (f.shooting) return `${f.at}, hook in flight`;
  if (f.at === "air" && f.sliding) return "tucked";
  if (f.at === "ground" && f.ducked) return "crouched";
  return f.at;
}

function classify(join: Join, before: Frame, result: string): Reason {
  const { to } = join;
  if (before.at === "mantle" || before.shooting && to === "release" || before.at === "hook" && ["tuck", "super"].includes(to)) return "lock";
  if (to === "fire" && before.charges === 0 || result === "empty" || result === "already active") return "used";
  if (to === "double" && before.at === "air" && !before.jumps || to === "tuck" && (before.sliding && !before.grounded || before.dived) || to === "super" && before.dived) return "used";
  if (to === "wall kick" && before.usedWall && before.at === "air" && before.x > 4.25) return "used";
  if (to === "mantle" || to === "wall run" || to === "wall kick" && !before.grounded || result === "miss") return "geometry";
  if (to === "crouch" && before.runUp || (to === "slide" || to === "prone") && before.grounded && !before.runUp) return "lock";
  if (before.grounded && (to === "double" || to === "tuck" || to === "super" || to === "wall kick" || to === "release")) return "lock";
  if (to === "stand" || to === "sprint" || to === "walk" || before.prone || before.at === "wall" || to === "release" || result === "no response") return "lock";
  return "alternate";
}

function changed(a: Frame, b: Frame) {
  return a.at !== b.at || a.ducked !== b.ducked || a.prone !== b.prone || a.sliding !== b.sliding || a.shooting !== b.shooting
    || Math.hypot(a.vx - b.vx, a.vy - b.vy, a.vz - b.vz) > 0.025 || Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 0.002;
}

function response(before: Frame, trace: Frame[], sham: Frame[]) {
  for (let i = 0; i < trace.length; i++) {
    const a = trace[i]!, b = sham[i]!;
    const event = a.events.find((e) => !b.events.includes(e) && e !== "jump" && e !== "land");
    if (event) return event;
    if (plainJump(a) && !plainJump(b)) return "jump";
    if (a.prone !== b.prone && !a.prone) return "stood up";
    if (a.ducked !== b.ducked && a.ducked) return "crouched";
    if (a.sliding !== b.sliding && !a.sliding && before.sliding) return "left slide";
  }
  return trace.some((a, i) => changed(a, sham[i]!)) ? "motion only" : "no response";
}

function snap(trace: Frame[], sham: Frame[], first: number, through: number, hz: number, passive: boolean) {
  let worst: Attempt["snap"], score = 1;
  for (let end = first; end <= through; end++) {
    for (const width of [1, 2]) {
      const start = end - width;
      if (start < 0) continue;
      const a = trace[start]!, b = trace[end]!, range = trace.slice(start + 1, end + 1);
      if (a.contact || range.some((f) => f.contact || f.grounded && f.prone || f.events.some((e) => impulses.has(e)))) continue;
      if (!passive && !changed(b, sham[end]!)) continue;
      const speed = Math.abs(a.speed - b.speed), vertical = Math.abs(a.vy - b.vy);
      const degrees = Math.min(a.speed, b.speed) < WALK * 0.7 ? 0 : Math.acos(Math.max(-1, Math.min(1, (a.vx * b.vx + a.vz * b.vz) / (a.speed * b.speed)))) * 180 / Math.PI;
      const severity = Math.max(speed / 3, degrees / 30, vertical / 3.5);
      if (severity >= score) { score = severity; worst = { ms: ms((end - 1) / hz), speed, degrees, vertical }; }
    }
  }
  return worst;
}

function activeAlready(join: Join, before: Frame) {
  return join.to === "stand" && before.grounded && !before.prone && !before.sliding
    || join.to === "sprint" && before.sprint && before.grounded && !before.ducked && !before.sliding
    || join.to === "wall run" && before.at === "wall";
}

function trial(join: Join, physics: Physics, hz: number, start: number, control: ReturnType<typeof baseline>, reference: number, tireless = false, exhausted = false) {
  const d = replay(join, physics, hz, start, tireless);
  if (exhausted) d.p.stamina = 0;
  const before = d.read(), length = Math.ceil(WATCH * hz), sham = control.frames.slice(start, start + length + 1);
  const trace = [before];
  let first = -1;
  const tool = d.startTarget();
  for (let i = 1; i <= length; i++) {
    if (join.from === "carve" && join.to !== "carve" && join.to !== "fire") d.continueSource();
    if (join.to === "carve" && first >= 0 && d.p.airborne) d.carve();
    const f = d.tick(tool && i === 1);
    trace.push(f);
    if (first < 0 && (join.to !== "release" || i === 1) && targetStarted(join, before, f, sham[i]!)) first = i;
  }
  const attempt: Attempt = {
    ms: ms(start / hz), afterEnd: ms((start - control.end) / hz), state: state(before), result: "OK",
    position: [before.x, before.y, before.z], stamina: before.stamina,
  };
  if (first < 0) {
    attempt.result = activeAlready(join, before) ? "already active" : response(before, trace.slice(1), sham.slice(1));
    attempt.reason = classify(join, before, attempt.result);
    return attempt;
  }
  const speed = trace[first]!.speed;
  attempt.delay = ms((first - 1) / hz);
  attempt.speed = speed;
  attempt.entryLoss = Math.max(0, before.speed - speed);
  const gait = join.to === "walk" || join.to === "sprint";
  const measured = gait ? trace[Math.min(length, first + Math.round(0.2 * hz))]!.speed : speed;
  attempt.cleanLoss = Math.max(0, reference - measured);
  let below = 0, run = 0;
  for (let i = first; i <= length; i++) {
    const f = trace[i]!;
    // Crouching, lying down and flying into a surface deliberately give up pace.
    const expectsPace = join.to === "jump" || join.to === "carve" || reference >= WALK_PACE;
    const slow = !lowPace.has(join.to) && expectsPace && f.speed < WALK_PACE && !f.prone && !f.contact;
    run = slow ? run + 1 : 0; below = Math.max(below, run);
  }
  attempt.below = ms(below / hz);
  attempt.belowCapped = below > 0 && run === below;
  attempt.snap = snap(trace, sham, first, Math.min(length, first + Math.ceil(0.12 * hz)), hz, join.to === "landing");
  return attempt;
}

function samples(join: Join, hz: number, { end, contact }: ReturnType<typeof baseline>) {
  if (join.to === "landing") return [contact - 1];
  const first = join.from === "landing" ? Math.max(0, end - Math.round(0.15 * hz)) : 0;
  const last = end + Math.round(POST * hz);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

export function sweep(join: Join, physics: Physics, hz: number) {
  const control = baseline(join, physics, hz), reference = clean(join, physics, hz);
  const attempts = samples(join, hz, control).map((f) => {
    const a = trial(join, physics, hz, f, control, reference);
    if (a.reason && powered.has(join.to) && trial(join, physics, hz, f, control, reference, true).result === "OK") a.reason = "stamina";
    if (join.from === "landing") a.ms = a.afterEnd;
    return a;
  });
  // Once per powered row, also zero the bar immediately before a press that worked with normal stamina.
  const working = attempts.find((a) => a.result === "OK" && a.afterEnd < 0);
  let empty: Attempt | undefined;
  if (working && powered.has(join.to)) {
    const start = Math.round((join.from === "landing" ? working.afterEnd / 1000 + control.end / hz : working.ms / 1000) * hz);
    empty = trial(join, physics, hz, start, control, reference, false, true);
    if (join.from === "landing") empty.ms = empty.afterEnd;
    if (empty.result !== "OK") empty.reason = "stamina";
    if (empty.result === "OK" && working.speed! > empty.speed! + 0.2) empty.result = "accepted, less boost";
  }
  return { join: joinName(join), physics, hz, end: ms(control.end / hz), reference, attempts, empty };
}

type Sweep = ReturnType<typeof sweep>;
function noControl(join: Join, physics: Physics, hz: number, control: ReturnType<typeof baseline>, start: number) {
  const before = control.frames[start]!, next = control.frames[start + 1]!;
  if (before.prone || before.at === "air" && before.vy < 0) return false;
  const probe = (action: "strafe" | "back" | "jump" | "slide" | "sprint" | "dive" | "tool") => {
    const d = replay(join, physics, hz, start);
    if (action === "strafe") d.hold("forward", "right");
    else if (action === "back") d.hold("back");
    else if (action === "tool") d.aimHook();
    else d.press(action);
    const f = d.tick(action === "tool");
    if (changed(f, next)) return true;
    if (action !== "jump") return false;
    // A press buffered through a lock is usable control even when the first frame looks identical.
    for (let n = 2; n <= Math.ceil(0.14 * hz) + 1; n++) {
      const event = d.tick().events;
      if (event.some((e) => e === "jump" || e === "mantle" || e === "unhook") && !event.some((e) => control.frames[start + n]!.events.includes(e))) return true;
    }
    return false;
  };
  return !(probe("strafe") || probe("back") || probe("jump") || probe("slide") || probe("sprint") || probe("dive") || join.fixture === "hook" && probe("tool"));
}

function deadWindow(join: Join, physics: Physics, hz: number) {
  const control = baseline(join, physics, hz);
  let from = 0, frames = 0, best = { from: 0, ms: 0 };
  for (let f = 0; f <= control.end + Math.round(POST * hz); f++) {
    if (!noControl(join, physics, hz, control, f)) { frames = 0; continue; }
    if (frames === 0) from = f;
    frames++;
    if (ms(frames / hz) > best.ms) best = { from: ms((from - (join.from === "landing" ? control.end : 0)) / hz), ms: ms(frames / hz) };
  }
  return best;
}

function worstBy(attempts: Attempt[], value: (a: Attempt) => number) {
  return attempts.reduce<Attempt | undefined>((worst, a) => value(a) > (worst ? value(worst) : 0) ? a : worst, undefined);
}
const f1 = (n: number) => n.toFixed(1);
function summary(row: Sweep, dead: ReturnType<typeof deadWindow>) {
  const good = row.attempts.filter((a) => !a.reason), bad = row.attempts.filter((a) => a.reason && a.reason !== "stamina" && a.result !== "already active");
  const already = row.attempts.filter((a) => a.result === "already active").length;
  const stamina = row.attempts.filter((a) => a.reason === "stamina").length;
  const stall = worstBy(good, (a) => a.below ?? 0), loss = worstBy(good, (a) => a.cleanLoss ?? 0), entry = worstBy(good, (a) => a.entryLoss ?? 0);
  const wait = worstBy(good, (a) => a.delay ?? 0);
  const jump = worstBy(good, (a) => a.snap ? Math.max(a.snap.speed / 3, a.snap.degrees / 30, a.snap.vertical / 3.5) : 0);
  const byReason = Object.entries(Object.groupBy(bad, (a) => a.reason!)).map(([reason, a]) => `${reason} ${a!.length}`).join(", ");
  return [
    `${good.length}/${row.attempts.length} OK`, bad.length && `eaten ${bad.length} (${byReason})`, already && `already ${already}`, stamina && `stamina ${stamina}`,
    stall && stall.below! > 150 && `stall ${stall.belowCapped ? "≥" : ""}${stall.below}ms @${stall.ms}`,
    wait && wait.delay! > 0 && `wait ${wait.delay}ms @${wait.ms}`,
    loss && loss.cleanLoss! >= 0.5 && `clean −${f1(loss.cleanLoss!)}m/s @${loss.ms}`,
    entry && entry.entryLoss! >= 0.5 && `entry −${f1(entry.entryLoss!)}m/s @${entry.ms}`,
    jump?.snap && `snap ${f1(jump.snap.speed)}m/s ${f1(jump.snap.degrees)}° ${f1(jump.snap.vertical)}m/s vertical @${jump.ms}`,
    dead.ms > 150 && `dead ${dead.ms}ms @${dead.from}`,
    row.empty && row.empty.result !== "OK" && `empty: ${row.empty.result} @${row.empty.ms}`,
  ].filter(Boolean).join("; ");
}

if (import.meta.main) {
  const args = process.argv.slice(2), filter = args.find((a) => !a.startsWith("--"))?.replace(":", "→");
  const joins = JOINS.filter((j) => !filter || j.from === filter || joinName(j).startsWith(filter));
  if (!joins.length) throw new Error(`No joins match ${filter}`);
  const rows = [], dead = new Map<string, ReturnType<typeof deadWindow>>();
  const json = args.includes("--json");
  if (!json) console.log("Flow legs. Offsets in ms from the first frame of A (landing source: relative to contact). Each frame through A and 300 ms beyond. Landing as B is passive. Losses are horizontal.\n");
  for (const join of joins) for (const physics of MODES) for (const hz of RATES) {
    const row = sweep(join, physics, hz), key = [join.from, join.fixture, join.variant, join.to === "wall run", join.to === "stand" || join.to === "sprint", physics, hz].join("/");
    let window = dead.get(key);
    if (!window) { window = deadWindow(join, physics, hz); dead.set(key, window); }
    const metrics = summary(row, window);
    if (json) rows.push({ ...row, dead: window, summary: metrics });
    else console.log(`${row.join} | ${physics} ${hz}Hz | A ends ${row.end}ms | ${metrics}`);
  }
  if (json) console.log(JSON.stringify(rows));
  process.exit(0); // The world module's rehearsal message channel stays open.
}
