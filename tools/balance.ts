// Prints every gun's kill math side by side, then checks the two rules the roster is tuned to:
// every gun feels distinct, and the game stays fast (light on its feet, quick to scope and reload) apart from a few heavy guns.
// bun run balance
import { GUNS, SIDEARMS, blastOf, gap, harm, type Rifle } from "../src/game/config";

/** The guns allowed to be slow. Everything else has to stay inside the limits below. */
const HEAVY = new Set(["barrett", "bfg50"]);
const SLUGGISH = { move: 0.93, ads: 0.28, reload: 3 };
/** Closer than this across all axes and two guns read as the same gun. */
const TWINS = 0.35;
/** A gun needs to be among this many best on at least one axis, or nothing makes you pick it. */
const TOP = 3;
/** Arm's length, in metres. */
const POINT = 4;
const HP = 100, RANGES = [10, 40, 90], ZONES = ["head", "torso", "limb"] as const;
const silly = (r: Rifle) => !!(r.throws || r.bead || r.flint);
const hits = (r: Rifle, zone: (typeof ZONES)[number], m: number) => { const d = harm(r, zone, m); return d <= 0 ? Infinity : Math.ceil(HP / d - 1e-9); };
/** seconds from deciding to shoot to them being down: raise the sight, fire every shot it takes, and let the last one land */
const ttk = (r: Rifle, zone: (typeof ZONES)[number], m: number) => { const n = hits(r, zone, m); return n === Infinity ? Infinity : r.ads + (n - 1) * gap(r) + m / r.velocity; };

/** Each axis reads so that bigger is better for whoever holds the gun. */
const AXES: Record<string, (r: Rifle) => number> = {
  close: (r) => -ttk(r, "torso", 10),
  /** the most one pull can do to somebody at arm's length, counting the way a gun fires every barrel at once. Past the 100 it takes, this is what makes a gun scary rather than quicker */
  point: (r) => Math.max(harm(r, "torso", POINT), harm(blastOf(r) ?? r, "torso", POINT)),
  mid: (r) => -ttk(r, "torso", 40),
  far: (r) => -ttk(r, "torso", 90),
  forgive: (r) => -hits(r, "limb", 40),
  raise: (r) => -r.ads,
  followup: (r) => -gap(r),
  mobility: (r) => r.move,
  bullet: (r) => r.velocity,
  walls: (r) => r.power,
};

const fix = (v: number, d = 2) => (v === Infinity ? "—" : v.toFixed(d));
const row = (cells: string[], widths: number[]) => cells.map((c, i) => (i ? c.padStart(widths[i]!) : c.padEnd(widths[i]!))).join("  ");

const serious = GUNS.filter((r) => !silly(r));
// every axis turned into a rank from 0 (worst) to 1 (best) among the serious guns, ties sharing one, so neither units nor one wild outlier set the weight
const norm = Object.fromEntries(Object.entries(AXES).map(([k, f]) => {
  const vs = serious.map((r) => { const v = f(r); return Number.isFinite(v) ? v : -Infinity; });
  return [k, (r: Rifle) => { const v = f(r), x = Number.isFinite(v) ? v : -Infinity, below = vs.filter((w) => w < x).length, same = vs.filter((w) => w === x).length; return (below + (same - 1) / 2) / (vs.length - 1); }];
})) as Record<string, (r: Rifle) => number>;
const budget = (r: Rifle) => Object.values(norm).reduce((s, f) => s + f(r), 0);

const head = ["gun", ...RANGES.map((m) => `hits h/t/l @${m}m`), "ttk t@10", "ttk t@40", "ttk t@90", "ads", "rld", "next", "move", "m/s", "wall", "budget"];
const lines = GUNS.map((r) => [
  r.name + (silly(r) ? " *" : ""),
  ...RANGES.map((m) => ZONES.map((z) => fix(hits(r, z, m), 0)).join("/")),
  ...RANGES.map((m) => fix(ttk(r, "torso", m))),
  fix(r.ads), fix(r.reload, 1), fix(gap(r)), fix(r.move), String(r.velocity), String(r.power),
  silly(r) ? "" : fix(budget(r), 1),
]);
const widths = head.map((h, i) => Math.max(h.length, ...lines.map((l) => l[i]!.length)));
console.log(row(head, widths)); console.log(widths.map((w) => "-".repeat(w)).join("  "));
for (const l of lines) console.log(row(l, widths));
console.log(`\nhits: shots to kill at ${HP} hp, head/torso/limb. ttk: ads + follow-ups + travel, torso. budget: sum of ${Object.keys(AXES).length} axes (${Object.keys(AXES).join(", ")}), each a 0..1 rank among the guns without a *.`);

const pairs: { a: Rifle; b: Rifle; d: number; same: string[] }[] = [];
for (let i = 0; i < serious.length; i++) for (let j = i + 1; j < serious.length; j++) {
  const a = serious[i]!, b = serious[j]!, gaps = Object.entries(norm).map(([k, f]) => [k, Math.abs(f(a) - f(b))] as const);
  pairs.push({ a, b, d: Math.hypot(...gaps.map(([, g]) => g)), same: gaps.filter(([, g]) => g < 0.1).map(([k]) => k) });
}
pairs.sort((x, y) => x.d - y.d);
console.log("\nclosest pairs (distance across all axes, and the axes where they're within 10%):");
for (const p of pairs.slice(0, 6)) console.log(`  ${p.d < TWINS ? "✗" : " "} ${fix(p.d)}  ${p.a.name} ~ ${p.b.name}  [${p.same.join(", ")}]`);

const best = (r: Rifle) => Object.entries(norm).filter(([, f]) => serious.filter((o) => f(o) > f(r)).length < TOP).map(([k]) => k);
console.log(`\nwhat each gun is among the ${TOP} best at:`);
for (const r of serious) { const b = best(r); console.log(`  ${b.length ? " " : "✗"} ${r.name.padEnd(14)} ${b.join(", ") || "nothing"}`); }

// the second slot is a choice of its own: each sidearm has to be the one to take for something, against the others you could take instead
const seconds = SIDEARMS.filter((r) => !silly(r)), bestSecond = (r: Rifle) => Object.entries(AXES).filter(([, f]) => seconds.filter((o) => o !== r && f(o) >= f(r)).length === 0).map(([k]) => k);
console.log("\nwhat each second gun is the best of the second guns at (the ones with a * have a trick of their own):");
for (const r of seconds) { const b = bestSecond(r); console.log(`  ${b.length ? " " : "✗"} ${r.name.padEnd(14)} ${b.join(", ") || "nothing"}`); }

const slow = serious.filter((r) => !HEAVY.has(r.id)).flatMap((r) => [
  r.move < SLUGGISH.move && `${r.name} moves at ${r.move} (floor ${SLUGGISH.move})`,
  r.ads > SLUGGISH.ads && `${r.name} takes ${r.ads}s to scope (limit ${SLUGGISH.ads})`,
  r.reload > SLUGGISH.reload && `${r.name} takes ${r.reload}s to reload (limit ${SLUGGISH.reload})`,
].filter((x): x is string => !!x));
console.log(`\nsluggish outside ${[...HEAVY].join(" and ")}:`); console.log(slow.length ? slow.map((x) => `  ✗ ${x}`).join("\n") : "  none");

console.log("\n\nKNIFE SLOT\n"); (await import("./melee")).report();
