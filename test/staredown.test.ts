import { expect, test } from "bun:test";
import * as THREE from "three";
import { Belfry } from "../src/engine/bells";
import { Movers } from "../src/engine/movers";
import { Bells } from "../src/game/bells";
import { buildKit, loadMap, stamp } from "../src/world/build";
import type { Batch, Cry, Hung, Wire } from "../src/world/kit";
import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("staredown", [
  { name: "gallery onto the guest house roof", from: [8, 8, 57.3], toward: "x+", edge: 11.95, lands: 8, past: 14.65 },
  { name: "guest house roof back to the gallery", from: [19, 8, 57.3], toward: "x-", edge: 14.65, lands: 8, past: 11.95 },
  { name: "terrace onto the kitchen roof", from: [-8.5, 4, 62], toward: "x-", edge: -11.95, lands: 4, past: -14.65 },
  { name: "kitchen roof back to the terrace", from: [-18.5, 4, 62], toward: "x+", edge: -14.65, lands: 4, past: -11.95 },
  { name: "causeway to the first stone", from: [6, 0, 30], toward: "x+", edge: 10.1, lands: -0.65, past: 12.45 },
  { name: "first stone to the second", from: [12.8, -0.65, 30], toward: "x+", edge: 16.15, lands: -1.25, past: 18.65 },
  { name: "second stone to the third", from: [19, -1.25, 30], toward: "x+", edge: 22.35, lands: -1.85, past: 24.85 },
  { name: "third stone to the pillar", from: [25.2, -1.85, 30], toward: "x+", edge: 28.55, lands: -2.5, past: 31 },
  { name: "pillar back to the third stone", from: [33, -2.5, 30], toward: "x-", edge: 31, lands: -1.85, past: 28.55 },
  { name: "third stone back to the second", from: [28.2, -1.85, 30], toward: "x-", edge: 24.85, lands: -1.25, past: 22.35 },
  { name: "second stone back to the first", from: [22, -1.25, 30], toward: "x-", edge: 18.65, lands: -0.65, past: 16.15 },
  { name: "first stone back to the causeway", from: [15.8, -0.65, 30], toward: "x-", edge: 12.45, lands: 0, past: 10.1 },
]);

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), k = buildKit(await loadMap("staredown")), clear = () => true;
const on = (w: Wire) => k.hung.flatMap((h, i) => (h.strung?.wire === w ? [{ h, i }] : [])), wires = [...new Set(k.hung.flatMap((h) => (h.strung ? [h.strung.wire] : [])))];
/** The flags from one tower roof to the other, south to north, and the ropes of both rope bridges. */
const line = on(wires.reduce((a, b) => (b.holds.at(-1)! > a.holds.at(-1)! ? b : a))).filter(({ h }) => h.sway.cloth).sort((a, b) => b.h.pivot[2] - a.h.pivot[2]), ropes = wires.map(on).filter((all) => !all.some(({ h }) => h.sway.cloth));
const wheels = k.hung.flatMap((h, i) => (h.sway.spins ? [{ h, i }] : [])), lean = (b: Bells, i: number) => Math.hypot(b.state[i]!.x, b.state[i]!.z);
const shoot = (b: Bells, { h, i }: { h: Hung; i: number }) => b.strike(i, V(h.pivot[0], h.pivot[1] - 0.2, h.pivot[2]), V(0.25, 0, -0.1));
/** When each flag first streams, and how far it goes. */
function ripple(b: Bells) { const when = line.map(() => Infinity), most = line.map(() => 0); let secs = 0; for (; b.moving && secs < 60; secs += 1 / 60) { b.update(1 / 60); line.forEach(({ i }, n) => { const l = lean(b, i); if (l > 0.05) when[n] = Math.min(when[n]!, secs); most[n] = Math.max(most[n]!, l); }); } return { when, most, secs }; }

test("a shot at one end of the prayer flags runs down every flag to the other tower, later and weaker as it goes, and then they hang still", () => {
  expect(line[0]!.h.pivot[2]).toBeGreaterThan(55); expect(line.at(-1)!.h.pivot[2]).toBeLessThan(-55);
  for (const all of [line, [...line].reverse()]) {
    const heard: Cry[] = [], b = new Bells(k.hung, () => {}, (c) => heard.push(c)); shoot(b, all[3]!); const { when, most, secs } = ripple(b), at = (n: number) => line.indexOf(all[n]!);
    for (const l of most) expect(l).toBeGreaterThan(0.15); const steps = [10, 50, 90, 130].map((n) => ({ when: when[at(n)]!, most: most[at(n)]! })); for (let i = 1; i < steps.length; i++) { expect(steps[i]!.when).toBeGreaterThan(steps[i - 1]!.when + 0.5); expect(steps[i]!.most).toBeLessThan(steps[i - 1]!.most); }
    expect(steps[0]!.most).toBeGreaterThan(0.6); expect(secs).toBeLessThan(25); for (const { i } of line) expect(lean(b, i)).toBe(0); expect(heard.length).toBeGreaterThan(10); expect(heard.length).toBeLessThan(45);
  }
});
test("a blast on the flags is one knock with one ripple, and not one from every flag it caught", () => {
  const heard: Cry[] = [], b = new Bells(k.hung, () => {}, (c) => heard.push(c)), [x, y, z] = line[40]!.h.pivot; b.blast(V(x, y - 1, z), 1, 6, clear); const { most } = ripple(b); expect(Math.min(...most)).toBeGreaterThan(0.1); expect(heard.length).toBeLessThan(60);
});
test("running, landing or walking under the flags never starts the ripple, so it can't point at anybody", () => {
  const b = new Bells(k.hung); for (const { h: { pivot: [x, y, z] } } of line) { const pos = V(x, Math.max(0, y - 2), z); b.stir({ alive: true, pos, vel: V(0, 0, -9) }, clear); b.thud(pos); b.update(1 / 60); }
  for (const { i } of line) expect(lean(b, i)).toBe(0);
});
test("the ropes of a rope bridge shake from end to end when one is shot, and what holds you up never moves", () => {
  const b = new Bells(k.hung), all = ropes.find((r) => r.length > 10)!; shoot(b, all[2]!); const most = all.map(() => 0); for (let t = 0; t < 3; t += 1 / 60) { b.update(1 / 60); all.forEach(({ h }, n) => { for (const at of [h.strung!.from, h.strung!.to]) most[n] = Math.max(most[n]!, Math.abs(b.heave(h.strung!.wire, at))); }); }
  expect(Math.max(...most)).toBeGreaterThan(0.03); expect(Math.max(...most)).toBeLessThan(0.15); expect(Math.min(...most)).toBeGreaterThan(0.002);
  for (const h of k.hung) { expect(h.seat).toBeNull(); if (h.strung) expect(h.solid).toBe(false); } expect(stamp(k)).toBe(1811164165);
});
test("a prayer wheel goes round and round when it's shot, and only rocks a little for somebody running by, without a sound", () => {
  expect(wheels.length).toBe(14); const { h, i } = wheels[1]!, [x, , z] = h.pivot, turned = (b: Bells) => { let lo = 0, hi = 0, secs = 0; const from = b.state[i]!.turn; for (; b.moving && secs < 60; secs += 1 / 60) { b.update(1 / 60); lo = Math.min(lo, b.state[i]!.turn - from); hi = Math.max(hi, b.state[i]!.turn - from); } expect(lean(b, i)).toBe(0); return { far: hi - lo, secs }; };
  const shot = new Bells(k.hung); shot.strike(i, V(x, 1, z), V(0, 0, 0.3)); expect(turned(shot).far).toBeGreaterThan(Math.PI * 4);
  let heard = 0; const by = (speed: number, off: number) => { const b = new Bells(k.hung, () => heard++, () => heard++); b.stir({ alive: true, pos: V(x, 0, z - off), vel: V(speed, 0, 0) }, clear); return b; };
  const ran = by(8, 1); expect(ran.state[i]!.moving).toBe(true); const { far, secs } = turned(ran); expect(far).toBeGreaterThan(0.1); expect(far).toBeLessThan(0.8); expect(secs).toBeLessThan(4); expect(heard).toBe(0);
  expect(by(3, 1).state[i]!.moving).toBe(false); expect(by(8, 2.4).state[i]!.moving).toBe(false);
});
test("the picture of the flags streams, its hems coming after the rest, and goes back to exactly how it hung", () => {
  const group = new THREE.Group(), geo = (_: never, b: Batch) => { const g = new THREE.BufferGeometry(); for (const [n, a] of [["position", b.pos], ["normal", b.nor]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial()); }, list = line.map(({ h }) => h);
  const movers = new Movers(list.map((h) => h.drawn.body), group, geo as never), bel = new Belfry(list, movers, group, geo as never, () => {}), b = new Bells(list), all = () => (group.children as THREE.Mesh[]).map((m) => Float32Array.from(m.geometry.getAttribute("position").array)), rest = all();
  shoot(b, { h: list[3]!, i: 3 }); let moved = 0; for (let t = 0; t < 1; t += 1 / 60) { b.update(1 / 60); bel.show(b); all().forEach((p, m) => p.forEach((v, j) => { moved = Math.max(moved, Math.abs(v - rest[m]![j]!)); })); } expect(moved).toBeGreaterThan(0.15); expect(moved).toBeLessThan(1);
  while (b.moving) b.update(1 / 60); bel.show(b); bel.show(b); expect(all()).toEqual(rest);
});
test("a clip taken half way down the ripple goes on just as the match did, and a new round has everything still", () => {
  const b = new Bells(k.hung); shoot(b, line[3]!); for (let i = 0; i < 90; i++) b.update(1 / 60); const c = new Bells(k.hung); c.load(b.save()); for (let i = 0; i < 90; i++) { b.update(1 / 60); c.update(1 / 60); }
  for (const { i } of line) { expect(c.state[i]!.x).toBeCloseTo(b.state[i]!.x, 1); expect(c.state[i]!.z).toBeCloseTo(b.state[i]!.z, 1); } expect(lean(c, line[70]!.i) + lean(c, line[90]!.i)).toBeGreaterThan(0.05);
  b.clear(); expect(b.moving).toBe(false); b.update(1); for (const { i } of line) expect(lean(b, i)).toBe(0);
});
