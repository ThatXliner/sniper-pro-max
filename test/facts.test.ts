import { expect, test } from "bun:test";
import * as THREE from "three";
import { baseOf } from "../src/game/bases";
import { closer, faced, hurtOf } from "../src/game/facts";
import { BENCH, WORKS, Works } from "../src/game/works";
import { Defenses } from "../src/game/zombies";

const camp = (map = "drawbridge-walls") => { const base = baseOf(map)!, w = new Works(base, new Defenses(base.wards)); return { w, plot: (kind: string) => w.plots.findIndex((p) => p.kind === kind) }; };
const put = (w: Works, i: number, level: number) => { w.levels[i] = level; const { hp } = w.tier(i)!; w.wards.build(i, hp); w.wards.set(i, hp); };
const open = { clear: () => true }, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

test("a bench says what it's for, and what the next step does to your rounds", () => {
  const { w, plot } = camp(), i = plot("bench"); put(w, i, 1); const c = closer(w, i); expect(c.about).toContain("hit harder"); expect(c.next?.name).toBe(WORKS.bench.tiers[1]!.name); expect(c.facts.find((f) => f.name === "Your damage")).toEqual({ name: "Your damage", now: null, next: `${BENCH[1].times}x` });
  put(w, i, 2); expect(closer(w, i).facts.find((f) => f.name === "Lasts")).toEqual({ name: "Lasts", now: `${BENCH[1].secs} s`, next: `${BENCH[2].secs} s` });
});
test("a heavy gun shows the automation upgrade and the unmanned stats after it's built", () => {
  const { w, plot } = camp(), i = plot("gun");
  put(w, i, 2);
  const heavy = closer(w, i);
  expect(heavy.next?.name).toBe("Automated heavy gun");
  expect(heavy.facts).toContainEqual({ name: "Unmanned reach", now: null, next: "46 m" });
  put(w, i, 3);
  const automated = closer(w, i);
  expect(automated.about).toContain("while the seat is empty");
  expect(automated.facts).toContainEqual({ name: "Unmanned reach", now: "46 m", next: null });
  expect(automated.next).toBeNull();
});
test("everything has something to say at every step, and the last one has nothing after it", () => {
  const { w } = camp(); w.plots.forEach((p, i) => { if (p.kind === "flag") return; const { tiers } = WORKS[p.kind]; for (let l = 0; l <= tiers.length; l++) { if (l) put(w, i, l); else w.levels[i] = 0; const c = closer(w, i); expect(c.about.length).toBeGreaterThan(10); expect(c.next?.name).toBe(tiers[l]?.name); expect(JSON.stringify(c)).not.toMatch(/NaN|undefined|Infinity/); } });
});
test("what's damaged says so", () => { const { w, plot } = camp(), i = plot("sentry"); put(w, i, 1); expect(closer(w, i).state).toBeNull(); w.wards.set(i, w.wards.list[i]!.full / 2); expect(closer(w, i).state).toBe("Damaged, 50% left"); w.wards.set(i, 0); expect(closer(w, i).state).toBe("Broken"); });
test("you have to be looking at it, near enough, with nothing in between", () => {
  const { w, plot } = camp(), i = plot("medbay"), at = w.plots[i]!.at, eye = V(at.x, at.y + 1.6, at.z + 6), to = V(0, -0.1, -1).normalize(); put(w, i, 1);
  expect(faced(w, open, eye, to)).toBe(i); expect(faced(w, open, eye, V(0, 1, 0))).toBe(-1); expect(faced(w, { clear: () => false }, eye, to)).toBe(-1); expect(faced(w, open, eye.clone().setZ(at.z + 30), V(0, 0, -1))).not.toBe(i);
});
test("only what has lost health has a bar, over the top of it, until it's whole again", () => {
  const { w, plot } = camp(), eye = V(0, 1.6, 20), all = ["sentry", "bench", "barricade", "stone"].map(plot); for (const i of all) put(w, i, 1); expect(hurtOf(w, eye)).toEqual([]);
  for (const i of all) { const { full } = w.wards.list[i]!, q = w.plots[i]!, by = q.at.clone().add(V(0, 1.6, 4)); w.wards.set(i, full / 4); const [h, ...more] = hurtOf(w, by); expect(more).toEqual([]); expect(h!.left).toBeCloseTo(0.25); expect(h!.at.y).toBeGreaterThan(q.at.y + 1); expect(hurtOf(w, by.clone().setX(200))).toEqual([]); w.wards.set(i, 0); expect(hurtOf(w, by)[0]!.left).toBe(0); w.wards.set(i, full); }
  expect(hurtOf(w, eye)).toEqual([]);
});
