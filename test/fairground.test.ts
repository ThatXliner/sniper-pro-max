import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { Bells } from "../src/game/bells";
import { Bullets } from "../src/game/bullets";
import { GUNS } from "../src/game/config";
import { Fixtures, type Board } from "../src/game/fixtures";
import type { Fx } from "../src/game/fx";
import { LooseThings } from "../src/game/loose";
import { Tape, read, type Me } from "../src/game/tape";
import { buildKit, loadMap } from "../src/world/build";
import { lightsOf } from "../src/world/lights";
import { jumps } from "./jumps";

/** The run across the tops, drawn at the south end. The north end is its mirror. */
await jumps("fairground", [
  { name: "arcade to the dodgems", from: [-14.2, 3.8, 15], toward: "z-", edge: 10.6, lands: 4.2, past: 8 },
  { name: "dodgems to the arcade", from: [-14.2, 4.2, 3], toward: "z+", edge: 8, lands: 3.8, past: 10.6 },
  { name: "dodgems onto the horses", from: [-12.4, 4.2, 0], toward: "x+", edge: -7.4, lands: 3.5, past: -4.65 },
  { name: "horses back to the dodgems", from: [-0.8, 5, 0.6], toward: "x-", edge: -4.6, lands: 4.2, past: -7.4 },
  { name: "tea tent to the hoopla", from: [0, 4.6, 17], toward: "z-", edge: 13, lands: 2.65, past: 10.55 },
  { name: "hoopla onto the horses", from: [0.3, 2.9, 10], toward: "z-", edge: 6.3, lands: 3.5, past: 4.65 },
  { name: "horses to the pay box", from: [0.8, 5, 0], toward: "x+", edge: 4.6, lands: 2.7, past: 6.1 },
  { name: "pay box onto the slide", from: [6.35, 2.75, 0], toward: "x+", edge: 8.05, lands: 2.8, past: 9.45 },
  { name: "off the top of the helter-skelter onto the horses", from: [12.7, 8.4, -1.1], toward: "x-", edge: 8.6, lands: 3.5, past: 4.6 },
]);

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), of = (p: readonly number[]) => V(p[0]!, p[1]!, p[2]!), DT = 1 / 60;
/** The two strongmen, ready to be shot at. */
async function towers() {
  const k = buildKit(await loadMap("fairground")), pieces = k.hung.map((h) => h.drawn.body), board: Board = { lights: lightsOf(k.batches, pieces), works: k.works, batches: k.batches, hung: pieces }, heard: string[] = [], bells = new Bells(k.bells, (_, i) => heard.push(`bell ${i}`)), f = new Fixtures(board, null, (cue) => heard.push(cue), (i, hard) => bells.dong(i, hard));
  const works = k.works.map((w, i) => { const puck = w.parts.find((p) => p.move === "leap")!; return { i: board.lights.length + i, puck, pad: of(puck.pivot) }; }), up = (n = 0) => { const { puck } = works[n]!; return f.where(puck)?.elements[13] ?? 0; };
  const world = new Collision(k.soup), me = { id: 1, human: true, team: 0, alive: true, pos: V(0, 0, 0) } as unknown as Actor, q = new Bullets(world, { impact() {}, peck() {}, whiz() {}, tracer() {}, puff() {}, trail() {}, streak() {}, bead() {} } as unknown as Fx, () => [], () => V(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, fixtures: f });
  const step = (secs: number, each = () => {}) => { for (let t = 0; t < secs - 1e-9; t += DT) { q.update(DT); f.update(DT); bells.update(DT); each(); } };
  /** Shoots a pad from in front and above, and says how far up from where it was built the puck got, and where it ended. */
  const shoot = (id: string, n = 0) => { const gun = GUNS.find((g) => g.id === id)!, { pad } = works[n]!, bell = of(k.bells[works[n]!.puck.rings!]!.at), front = pad.clone().sub(bell).setY(0).normalize(), from = pad.clone().addScaledVector(front, 2).add(V(0, 1.4, 0)); heard.length = 0; q.fire({ origin: from, muzzle: from, dir: pad.clone().setY(0.27).sub(from).normalize(), speed: gun.velocity, drop: 0, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0 }); let most = -99; step(6, () => { most = Math.max(most, up(n)); }); return { most, ends: up(n), rang: heard.filter((h) => h.startsWith("bell")).length }; };
  return { k, f, bells, works, shoot, step, up, heard };
}
test("shoot the strongman's pad and the puck goes as high as the round hits hard: a pistol falls short, a big rifle rings the bell once", async () => {
  const { k, f, works, shoot, up } = await towers(); expect(works.length).toBe(2); expect(up()).toBe(0);
  for (const n of [0, 1]) {
    const bell = k.bells[works[n]!.puck.rings!]!; expect(bell.toll).toBe("chapel"); expect(Math.hypot(bell.at[0] - works[n]!.pad.x, bell.at[2] - works[n]!.pad.z)).toBeLessThan(1);
    // the first knocks it loose from where it stuck, and from then on it starts at the bottom
    const first = shoot("bb", n); expect(first.most).toBeGreaterThan(0.1); expect(first.rang).toBe(0); expect(first.ends).toBeCloseTo(-2.2, 5);
    const heights = ["bb", "pistol", "scout"].map((id) => shoot(id, n)); for (let i = 1; i < 3; i++) expect(heights[i]!.most).toBeGreaterThan(heights[i - 1]!.most + 0.3); for (const h of heights) { expect(h.rang).toBe(0); expect(h.most).toBeLessThan(2.8); expect(h.ends).toBeCloseTo(-2.2, 5); }
    for (const id of ["awp", "barrett"]) { const h = shoot(id, n); expect(h.rang).toBe(1); expect(h.most).toBeLessThan(2.93); expect(h.most).toBeGreaterThan(2.6); expect(h.ends).toBeCloseTo(-2.2, 5); }
  } expect(f.moving).toBe(false); f.clear(); expect(up()).toBe(0);
}, 60_000);
test("a puck in the air can't be hit again, it never jumps, and a blast by the pad sends it up too", async () => {
  const { f, works, step, up, heard } = await towers(), { i, pad } = works[0]!, OUT = V(0, 1, 0); f.knock(i, pad, OUT, 0.1); step(0.3); const was = up(); f.knock(i, pad, OUT, 0.5); expect(up()).toBe(was); let last = up(), jump = 0; step(5, () => { jump = Math.max(jump, Math.abs(up() - last)); last = up(); }); expect(jump).toBeLessThan(0.2); expect(heard).not.toContain("bell 0");
  f.clear(); f.blast(pad.clone().add(V(9, 0, 0)), 4, () => true); expect(f.hits[i]).toBeNull(); f.blast(pad.clone().add(V(0.5, 0, 0)), 4, () => false); expect(f.hits[i]).toBeNull(); f.blast(pad.clone().add(V(0.5, 0, 0)), 4, () => true); expect(f.hits[i]).not.toBeNull();
}, 60_000);
test("a clip shows the puck where it was, how hard it was hit and all, rings the bell by itself, and starts with one that's already loose", async () => {
  const a = await towers(), b = await towers(), { i, pad } = a.works[0]!, tape = new Tape(() => []), me = {} as Me, go = (secs: number) => a.step(secs, () => { tape.tick(DT); tape.frame(me); }); tape.watch({ fixtures: a.f, bells: a.bells }); tape.begin(); go(0.5); a.f.knock(i, pad, V(0, 1, 0), 0.4); go(0.3); const mid = a.up(); go(0.5);
  const { events } = read({ map: "", shape: 0, format: 0, who: "", ...tape.cut(0, 1.3)! }), mine = events.filter((e) => /^(bells|fixtures)/.test(e.op)); expect(mine.map((e) => e.op)).toEqual(["fixtures.slam"]); expect(a.heard).toContain(`bell ${a.works[0]!.puck.rings}`);
  b.f.slam(...(mine[0]!.args as [number, THREE.Vector3, THREE.Vector3, number])); b.step(0.3); expect(b.up()).toBeCloseTo(mid, 1); b.step(0.5); expect(b.bells.moving).toBe(true); a.step(6); b.f.load(JSON.parse(JSON.stringify(a.f.save()))); expect(b.up()).toBeCloseTo(-2.2, 5); b.f.slam(i, pad, V(0, 1, 0), 0.01); b.step(0.05); expect(b.up()).toBeLessThan(-1.8);
}, 60_000);
test("prizes come off their shelves forwards and end up on something, balloons pop one at a time, and every duck squeaks", async () => {
  const k = buildKit(await loadMap("fairground")), world = new Collision(k.soup), l = new LooseThings(k.looseThings, world); for (const p of k.props) if (p.id === "rubber_duck_toy") expect(k.bells.some((b) => b.prop === p && b.toll === "duck")).toBe(true);
  const kinds = new Set(k.looseThings.map((t) => t.kind.off![0])); for (const cue of ["hit_cloth", "can_clank", "bottle_break", "balloon_pop", "pot_smash", "hit_wood"]) expect(kinds.has(cue)).toBe(true); let far = 0, toys = 0, lost = 0;
  k.looseThings.forEach((t, i) => { if (t.kind.leaves !== "whole") return; l.clear(); l.shed(i, of(t.at), V(0.2, 0, 0), 0); for (let n = 0; n < 60 * 9; n++) l.update(DT); const rest = l.falls.get(i)!.way!.rest; if (!rest) { lost++; return; } if (t.kind.off![0] === "hit_cloth") { toys++; far += Math.hypot(rest.x - t.at[0], rest.z - t.at[2]); } expect(rest.y).toBeLessThan(t.at[1] + 0.05); expect(rest.y).toBeGreaterThan(-0.05); }); expect(lost).toBe(0); expect(toys).toBeGreaterThan(20); expect(far / toys).toBeGreaterThan(0.4);
}, 60_000);
test("a stack of cans doesn't leave any hanging in the air", async () => {
  const k = buildKit(await loadMap("fairground")), l = new LooseThings(k.looseThings, new Collision(k.soup)), cans = k.looseThings.flatMap((t, i) => (t.kind.off![0] === "can_clank" ? [i] : [])), at = (i: number) => k.looseThings[i]!.at;
  // from one lying under it, however the dice fall
  const under = (j: number) => cans.filter((i) => Math.abs(at(j)[1] - at(i)[1] - 0.15) < 0.02 && Math.hypot(at(j)[0] - at(i)[0], at(j)[2] - at(i)[2]) < 0.1); expect(cans.filter((j) => under(j).length === 2).length).toBeGreaterThan(10);
  for (const i of cans) { l.clear(); l.strike(i, of(at(i)), V(0.3, 0, 0)); for (const j of cans) if (under(j).some((n) => !l.whole(n))) expect(l.whole(j)).toBe(false); }
  l.clear(); const alone = k.looseThings.findIndex((t) => t.kind.off![0] === "hit_cloth"); l.shed(alone, of(at(alone)), V(0.3, 0, 0), 0); expect(l.falls.size).toBe(1);
}, 60_000);
