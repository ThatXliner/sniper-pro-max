// The knife slot side by side, checked against the same two rules as the guns: every weapon feels distinct, and the game stays fast.
// Each weapon has to be among the best at something, and pay for it somewhere; none may be a twin of another, or beaten on every count by one.
// bun tools/melee.ts, or the end of bun run balance
import { GUNS, KNIVES, type Knife } from "../src/game/config";

const HP = 100;
/** Closer than this across all axes and two weapons read as the same weapon. */
export const TWINS = 0.35;
/** A weapon needs to be among this many best on at least one axis, or nothing makes you pick it. */
const TOP = 3;
/** Pulling the knife never slows you down: whatever is in the slot runs at least as fast as the quickest gun you could hold instead. */
export const FLOOR = Math.max(...GUNS.map((r) => r.move));
/** The longest a swing may take before it feels like waiting. */
export const LONGEST = 0.8;

const hits = (dmg: number) => Math.ceil(HP / dmg - 1e-9);
/** seconds from pressing to them being down, swinging again as soon as the last swing is over, when every cut lands on `dmg` */
const kill = (k: Knife, dmg: number) => (hits(dmg) - 1) * k.swing + k.window[0] * k.swing;

/** Each axis reads so that bigger is better for whoever holds it. */
export const AXES: Record<string, (k: Knife) => number> = {
  /** how fast you run with it out */
  run: (k) => k.move,
  /** how soon you can swing again */
  tempo: (k) => -k.swing,
  reach: (k) => k.reach,
  /** how wide the arc is, which is how much aim it forgives */
  width: (k) => k.arc,
  /** whether one swing takes everyone in the arc */
  crowd: (k) => (k.cleave ? 1 : 0),
  /** seconds to put somebody down from the front, through the body */
  front: (k) => -kill(k, k.front),
  /** seconds a hit to the head saves over one to the body: what aiming is worth */
  aim: (k) => kill(k, k.front) - kill(k, k.head ?? k.front),
  /** kills a second, from the front, against people coming at you one after another, counting a drink between each for a weapon that breaks */
  chain: (k) => 1 / (hits(k.front) * k.swing + (k.breaks ? (k.reload ?? 0) : 0)),
  /** seconds the arc stays open, so somebody who steps in late still gets hit */
  open: (k) => (k.window[1] - k.window[0]) * k.swing,
  /** how hard it shoves them back, out of their swing and away from you */
  push: (k) => k.push ?? 0,
  /** whether it's still in your hand after a kill */
  keeps: (k) => (k.breaks ? 0 : 1),
};

/** Every axis as a rank from 0 (worst) to 1 (best) among the roster, ties sharing one, so neither units nor one outlier set the weight. */
export function ranks(list: Knife[] = KNIVES) {
  return Object.fromEntries(Object.entries(AXES).map(([a, f]) => {
    const vs = list.map(f);
    return [a, (k: Knife) => { const x = f(k), below = vs.filter((v) => v < x).length, same = vs.filter((v) => v === x).length; return (below + (same - 1) / 2) / (list.length - 1); }];
  })) as Record<string, (k: Knife) => number>;
}
/** The axes it is among the best at: fewer than `TOP` others are as good there. Something most of the roster shares is nobody's reason to pick it. */
export const bestAt = (k: Knife, list: Knife[] = KNIVES) => Object.entries(AXES).filter(([, f]) => list.filter((o) => o !== k && f(o) >= f(k)).length < TOP).map(([a]) => a);
/** The axes it pays on: fewer than `TOP` others are as bad there. */
export const paysWith = (k: Knife, list: Knife[] = KNIVES) => Object.entries(AXES).filter(([, f]) => list.filter((o) => o !== k && f(o) <= f(k)).length < TOP).map(([a]) => a);
/** Everything it has, added up: the sum of its ranks. Not a rule, but a weapon far below the rest is a weak pick whatever it's best at. */
export const budget = (k: Knife, list: Knife[] = KNIVES) => Object.values(ranks(list)).reduce((s, f) => s + f(k), 0);
/** Who is at least as good at everything and better at something, if anybody. */
export const beatenBy = (k: Knife, list: Knife[] = KNIVES) => list.filter((o) => o !== k && Object.values(AXES).every((f) => f(o) >= f(k)) && Object.values(AXES).some((f) => f(o) > f(k)));
/** Every pair, closest first, with how far apart they are across all axes and the axes they're within 10% on. */
export function pairs(list: Knife[] = KNIVES) {
  const norm = ranks(list), out: { a: Knife; b: Knife; d: number; same: string[] }[] = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i]!, b = list[j]!, gaps = Object.entries(norm).map(([n, f]) => [n, Math.abs(f(a) - f(b))] as const);
    out.push({ a, b, d: Math.hypot(...gaps.map(([, g]) => g)), same: gaps.filter(([, g]) => g < 0.1).map(([n]) => n) });
  }
  return out.sort((x, y) => x.d - y.d);
}
/** What's too slow: running slower with the knife out than with a gun, or a swing that drags. */
export const sluggish = (list: Knife[] = KNIVES) => list.flatMap((k) => [
  k.move < FLOOR && `${k.name} runs at ${k.move} (floor ${FLOOR}, the quickest gun)`,
  k.swing > LONGEST && `${k.name} takes ${k.swing}s to swing (limit ${LONGEST})`,
].filter((x): x is string => !!x));

export function report() {
  const fix = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "—"), row = (cells: string[], w: number[]) => cells.map((c, i) => (i ? c.padStart(w[i]!) : c.padEnd(w[i]!))).join("  ");
  const head = ["weapon", "move", "swing", "reach", "arc", "cleave", "front/back/head", "hits f/h", "kill f", "kill h", "kills/s", "open", "push", "breaks", "budget"];
  const lines = KNIVES.map((k) => [k.name, fix(k.move), fix(k.swing), fix(k.reach), String(k.arc), k.cleave ? "yes" : "", `${k.front}/${k.back}/${k.head ?? k.front}`, `${hits(k.front)}/${hits(k.head ?? k.front)}`, fix(-AXES.front!(k)), fix(kill(k, k.head ?? k.front)), fix(AXES.chain!(k)), fix(AXES.open!(k)), k.push ? String(k.push) : "", k.breaks ? "yes" : "", fix(budget(k), 1)]);
  const w = head.map((h, i) => Math.max(h.length, ...lines.map((l) => l[i]!.length)));
  console.log(row(head, w)); console.log(w.map((n) => "-".repeat(n)).join("  "));
  for (const l of lines) console.log(row(l, w));
  console.log(`\nkill f/h: seconds to put down ${HP} hp from the front, body/head. kills/s: one after another from the front. open: seconds the arc stays open. ${Object.keys(AXES).length} axes: ${Object.keys(AXES).join(", ")}. budget: the sum of its ranks, each 0..1.`);

  console.log("\nclosest pairs (distance across all axes, and the axes where they're within 10%):");
  for (const p of pairs().slice(0, 6)) console.log(`  ${p.d < TWINS ? "✗" : " "} ${fix(p.d)}  ${p.a.name} ~ ${p.b.name}  [${p.same.join(", ")}]`);
  console.log(`\nwhat each is among the ${TOP} best at, and what it pays with:`);
  for (const k of KNIVES) { const b = bestAt(k), p = paysWith(k); console.log(`  ${b.length && p.length ? " " : "✗"} ${k.name.padEnd(14)} ${(b.join(", ") || "nothing").padEnd(34)} pays: ${p.join(", ") || "nothing"}`); }
  const beaten = KNIVES.flatMap((k) => beatenBy(k).map((o) => `${k.name} is beaten on every count by ${o.name}`));
  console.log("\nbeaten on every count:"); console.log(beaten.length ? beaten.map((x) => `  ✗ ${x}`).join("\n") : "  none");
  const slow = sluggish();
  console.log("\nsluggish:"); console.log(slow.length ? slow.map((x) => `  ✗ ${x}`).join("\n") : "  none");
}

if (import.meta.main) report();
