import { expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import type { Audio } from "../src/engine/audio";
import cues from "../src/engine/cues.json";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { Bullets } from "../src/game/bullets";
import { GUNS, type Settings } from "../src/game/config";
import { Cracks, FARTHEST, front, MANY } from "../src/game/cracks";
import type { Fx } from "../src/game/fx";
import { Reel } from "../src/game/reel";
import { FLAG, pack, read, unpack, type Me } from "../src/game/tape";
import { buildKit, loadMap } from "../src/world/build";
import { type Ice, Kit } from "../src/world/kit";
import { CATALOGUE } from "../src/world/catalogue";

setDefaultTimeout(60_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), gun = GUNS.find((g) => g.id === "barrett")!;
const POND: Ice = { x: [-5, 5], z: [-5, 5], y: 0, holes: [[3, 3, 1]] };
const run = (c: Cracks, secs: number, hz = 60) => { for (let i = 0; i < Math.round(secs * hz); i++) c.update(1 / hz); };
const far = (c: Cracks) => c.all.map((o) => +front(o).toFixed(3));
/** Fires at each spot from above, with the pond there or not, and says what was marked and heard. */
const shoot = (ice: Cracks | null, spots: THREE.Vector3[]) => {
  const k = new Kit(); k.slab("packIce", -9, 9, -0.5, 0, -9, 9); const marks: [string, ...number[]][] = [], heard: string[] = [], me = { id: 1, human: true, team: 0, alive: true, pos: V(0, 0, 0) } as unknown as Actor, fx = { impact: (q: THREE.Vector3, _n: unknown, kind: string) => marks.push([kind, ...q.toArray()]), trail() {} } as unknown as Fx;
  const b = new Bullets(new Collision(k.soup), fx, () => [], () => V(0, 999, 0), { onHit() {}, onImpact: (_p, kind) => heard.push(kind), onNearMiss() {}, smokeOnLine: () => false, ...(ice && { cracks: ice }) });
  for (const p of spots) { const o = V(p.x, 5, p.z + 3); b.fire({ origin: o, muzzle: o, dir: p.clone().sub(o).normalize(), speed: gun.velocity, drop: 0, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 10; i++) b.update(1 / 60); } return { marks, heard };
};

test("a round cracks thin ice and stops just where it always did, and leaves no black hole in it", () => {
  const ice = new Cracks([POND]), at = [V(0, 0, 0)], plain = shoot(null, at), now = shoot(ice, at); expect(ice.all.length).toBe(1); expect(ice.all[0]!.p.distanceTo(at[0]!)).toBeLessThan(0.01);
  expect(now.marks.map((m) => m.slice(1))).toEqual(plain.marks.map((m) => m.slice(1))); expect(now.marks[0]![0]).toBe("ice"); expect(now.heard).toEqual(["ice"]);
});
test("neither the bank beside it nor a hole in it cracks", () => { const ice = new Cracks([POND]); shoot(ice, [V(7, 0, 0), V(3.2, 0, 2.8)]); expect(ice.all.length).toBe(0); });
test("cracks run out at once, creep on, stop, and stay until a new round", () => {
  const ice = new Cracks([POND]); ice.strike(V(0, 0, 0), 0.3); run(ice, 0.15); const [soon] = far(ice); run(ice, 3); const [end] = far(ice); expect(soon!).toBeGreaterThan(end! * 0.6); expect(soon!).toBeLessThan(end!);
  const { turn } = ice; run(ice, 60); expect(far(ice)).toEqual([end!]); expect(ice.turn).toBe(turn); ice.clear(); expect(ice.all.length).toBe(0); expect(ice.turn).not.toBe(turn);
});
test("a heavier hit runs further, a second one in the same place drives it on, and none ever runs across the whole pond", () => {
  const ice = new Cracks([POND]); ice.strike(V(-3, 0, 0), 0.05); ice.strike(V(0, 0, -3), 0.5); run(ice, 3); const [light, heavy] = far(ice); expect(heavy!).toBeGreaterThan(light!);
  ice.strike(V(-2.9, 0, 0), 0.05); expect(ice.all.length).toBe(2); expect(far(ice)[0]).toBeCloseTo(light!, 2); run(ice, 3); expect(far(ice)[0]).toBeGreaterThan(light!); for (let i = 0; i < 40; i++) ice.strike(V(-3, 0, 0), 0.5); run(ice, 3); expect(far(ice)[0]).toBeLessThanOrEqual(FARTHEST);
});
test("however much is shot at it, there's an end to how many cracks are drawn", () => { const ice = new Cracks([{ x: [-50, 50], z: [-50, 50], y: 0 }]); for (let i = 0; i < 400; i++) ice.strike(V((i % 20) * 2 - 20, 0, Math.floor(i / 20) * 2 - 20), 0.1); expect(ice.all.length).toBe(MANY); });
test("a grenade on the ice or just over it cracks it, and one up on the quay doesn't", () => { const ice = new Cracks([POND]); ice.blast(V(0, 2.4, 0), 0.45); ice.blast(V(0, 0.2, 0), 0); expect(ice.all.length).toBe(0); ice.blast(V(0, 0.2, 0), 0.45); expect(ice.all.length).toBe(1); });
test("it gives under your feet, more where it's cracked, and leaves nothing to follow you by", () => {
  const ice = new Cracks([POND]), at = V(0, 0.02, 0); expect(ice.gives(V(7, 0, 0))).toBe(0); expect(ice.gives(V(3, 0, 3).setY(2.4))).toBe(0); const whole = ice.gives(at); expect(whole).toBeGreaterThan(0); expect(ice.all.length).toBe(0); ice.strike(V(0.3, 0, 0), 0.3); expect(ice.gives(at)).toBeGreaterThan(whole);
});
test("a clip cracks the ice as the match did, one that starts late too", async () => {
  const ice = new Cracks([POND]), reel = new Reel({} as Audio, { clips: true, tool: "none", name: "" } as Settings, () => []), me = new Proxy({} as Me, { get: (_, n) => (n === "flags" ? FLAG.alive : 0) }); reel.begin("thinice", 7); reel.tape.watch({ cracks: ice }); let now = 0;
  for (let i = 0; i < 60 * 9; i++) { if (i === 60) ice.strike(V(0, 0, 0), 0.3); if (i === 60 * 7) ice.strike(V(2, 0, -2), 0.1); reel.tape.tick(1 / 60); reel.tape.frame(me); ice.update(1 / 60); now += 1 / 60; }
  for (const from of [0, now - 4]) {
    const { roll, events } = read(await unpack(await pack({ map: "thinice", shape: 7, format: 0, who: "", ...reel.tape.cut(from, now)! }))), clip = new Cracks([POND]); let t = roll.pieces[0]!.from; clip.load(roll.pieces[0]!.start.cracks ?? []); expect(clip.all.length).toBe(from ? 1 : 0);
    for (const e of events) if (e.op === "cracks.strike") { clip.update(e.t - t); t = e.t; clip.strike(...(e.args as [THREE.Vector3, number])); } clip.update(now - t); expect(far(clip)[0]).toBeCloseTo(far(ice)[0]!, 2); expect(far(clip)[1]).toBeCloseTo(far(ice)[1]!, 1);
  }
});
test("both of its sounds are recordings that ship", () => { for (const cue of ["ice_crack", "ice_creak"]) expect((cues as string[]).filter((c) => c.replace(/\d+$/, "") === cue).length).toBeGreaterThan(1); });
test("wherever a map says its ice is thin, there's ice to stand on, and room on the card for its holes", async () => {
  let any = 0; for (const { id } of CATALOGUE) { const def = await loadMap(id); if (!def.ice) continue; any++; const world = new Collision(buildKit(def).soup); expect(def.ice.flatMap((s) => s.holes ?? []).length).toBeLessThanOrEqual(8);
    for (const { x, z, y } of def.ice) { let bare = 0; for (let i = 1; i < 12; i++) for (let j = 1; j < 24; j++) { const p = V(x[0] + ((x[1] - x[0]) * i) / 12, y + 0.02, z[0] + ((z[1] - z[0]) * j) / 24), h = world.cast(p, V(0, -1, 0), 0.05); expect([id, i, j, !!h]).toEqual([id, i, j, true]); if (h!.surface === "packIce") bare++; } expect(bare).toBeGreaterThan(200); } } expect(any).toBeGreaterThan(0);
});
