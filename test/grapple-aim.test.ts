import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { buildKit } from "../src/world/build";
import { land, TARGETS } from "../tools/grapple-aim";
import { HEIGHTS, ledge } from "../tools/grapple-ledge";
import { pick } from "../tools/pick";

const pad = () => { const down = new Set<string>(), hit = new Set<string>(); return { down, hit, take: (a: string) => hit.delete(a), axis: (n: string, p: string) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0) }; };

test("in Cold Halt, jumping just after firing at the roof of the brick house by the water tower lands you on its near slope, not over the ridge", async () => {
  // you stand on the tracks 13 m short of its end wall, crosshair on the roof below the ridge; the jump goes off a moment before the hook bites, so you ride the rope to its end and it drops you
  const [def] = await pick("coldhalt"), w = new Collision(buildKit(def!).soup);
  for (const z0 of [14, 16]) for (const forward of [false, true]) {
    const p = new Player(w), i = pad(), ground = w.cast(new THREE.Vector3(12.8, 30, z0), new THREE.Vector3(0, -1, 0), 40)!; p.legs = "flow"; p.place(new THREE.Vector3(12.8, ground.point.y + 0.02, z0), Math.PI, 0);
    for (let n = 0; n < 30; n++) p.update(1 / 60, i as never, 0, 1);
    const aim = new THREE.Vector3(12.8, 8, 31.4), look = () => { const d = aim.clone().sub(p.eyePos()); p.yaw = Math.atan2(-d.x, -d.z); p.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); }; look();
    const hit = w.cast(p.eyePos(), p.dir(), 64)!, to = hit.point.clone().addScaledVector(hit.normal, 0.05), flight = Math.ceil((p.eyePos().distanceTo(to) / 130) * 60); if (forward) i.down.add("forward");
    for (let n = 0; n < flight; n++) { if (n === flight - 2) i.hit.add("jump"); look(); p.update(1 / 60, i as never, 0, 1); } p.hook(to);
    let touch: THREE.Vector3 | null = null; for (let n = 0; n < 600 && !touch; n++) { look(); p.update(1 / 60, i as never, 0, 1); if (n > 5 && !p.airborne && (p.move.at as string) !== "mantle" && p.move.at !== "hook") touch = p.pos.clone(); }
    expect(touch!.y).toBeGreaterThan(7.5); expect(touch!.z).toBeLessThan(34.5); // on the roof, this side of the ridge's far end
  }
}, 30000);

test("wherever you look on a roof, a wall top or the ground, 5 to 30 m away, letting go never lands you more than a metre past it", () => {
  for (const t of TARGETS) for (const d of [5, 10, 20, 30]) for (const after of [-1, 0, 0.15, 0.3]) { const r = land(t, d, after, false); if (r) expect(r.past).toBeLessThan(1); }
}, 60000);

test("hooking the lip of a ledge 3 to 12 m up from 10 to 25 m back, a jump off the rope at the right moment gets you on top", () => {
  for (const h of HEIGHTS) for (const d of [10, 15, 20, 25]) expect((["early", "mid", "late"] as const).some((w) => ledge(Player, { h, under: 0.3 }, d, w)?.on)).toBe(true);
}, 60000);
