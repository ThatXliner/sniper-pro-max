import { describe, expect, test } from "bun:test";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import type { Collision } from "../src/engine/world";
import { SHOWN, Spotting } from "../src/game/spotting";
import { STRIKE_REACH, type Works } from "../src/game/works";

const STEP = 1 / 60, FIELD = new THREE.Box3(new THREE.Vector3(-150, 0, -400), new THREE.Vector3(150, 20, 400));
/** Somebody on a flat field facing `yaw`, with a radio up and the key in reach. */
const post = (yaw = 0, bounds = FIELD, works = { radio: 1, rest: 0 }) => {
  const hit = new Set<Action>(), down = new Set<Action>(), calls: THREE.Vector3[] = [], heard: string[] = [], pos = new THREE.Vector3();
  const input = { down, dx: 0, dy: 0, wheel: 0, take: (a: Action) => hit.delete(a), has: (a: Action) => hit.has(a), release: (a: Action) => void down.delete(a) };
  const world = { cast: (o: THREE.Vector3, d: THREE.Vector3, most: number) => { const t = -o.y / d.y; return t > 0 && t <= most ? { point: o.clone().addScaledVector(d, t) } : null; } } as unknown as Collision;
  const s = new Spotting(works as unknown as Works, { player: { pos, yaw, eyePos: () => pos.clone().setY(1.6) }, input: input as unknown as Input, world, aim: () => new THREE.Vector3(-Math.sin(yaw), -0.001, -Math.cos(yaw)).normalize(), bounds: () => bounds, sens: () => 1, call: (p) => { calls.push(p); works.rest = 75; }, heard: (e) => heard.push(e) });
  const press = (a: Action) => { down.add(a); hit.add(a); }, wait = (t: number, able = true) => { for (let k = 0; k < t; k += STEP) s.step(STEP, able); }, push = (dx: number, dy: number) => { input.dx = dx; input.dy = dy; s.step(STEP, true); };
  return { s, input, hit, down, calls, heard, works, press, wait, push };
};

describe("aiming a strike", () => {
  test("the trigger calls one where the reticle is, and only one", () => {
    const p = post(); p.press("strike"); p.wait(0.3); expect(p.s.up).toBe(true); p.push(200, 0); const { x, y } = p.s.at; p.press("fire"); p.wait(0.05); expect(p.calls.length).toBe(1); expect(p.calls[0]!.x).toBeCloseTo(x, 5); expect(p.calls[0]!.z).toBeCloseTo(y, 5); expect(p.calls[0]!.y).toBeCloseTo(0, 5);
    p.press("fire"); p.wait(1); expect(p.calls.length).toBe(1); expect(p.s.up).toBe(false);
  });
  test.each(["let go", "scope"] as const)("%s puts it away and calls nothing", (how) => {
    const p = post(); p.press("strike"); p.wait(0.3); if (how === "scope") p.press("ads"); else p.down.delete("strike"); p.wait(0.5); expect(p.s.up).toBe(false); expect(p.calls.length).toBe(0); expect(p.works.rest).toBe(0);
    p.down.delete("strike"); p.wait(0.05); p.press("strike"); p.wait(0.05); expect(p.s.up).toBe(true);
  });
  test.each([0, 1.1, Math.PI / 2, -2.4])("facing %p, the mouse goes to your right and away from you", (yaw) => {
    const p = post(yaw); p.press("strike"); p.wait(0.3); const was = p.s.at.clone(), right = new THREE.Vector2(Math.cos(yaw), -Math.sin(yaw)), away = new THREE.Vector2(-Math.sin(yaw), -Math.cos(yaw));
    p.push(100, 0); let went = p.s.at.clone().sub(was); expect(went.dot(right)).toBeGreaterThan(1); expect(went.dot(away)).toBeCloseTo(0, 5); was.copy(p.s.at); p.push(0, -100); went = p.s.at.clone().sub(was); expect(went.dot(away)).toBeGreaterThan(1); expect(went.dot(right)).toBeCloseTo(0, 5);
  });
  test("however far it's pushed, it stays on the map, on the picture and in reach", () => {
    for (const [dx, dy] of [[900, 0], [-900, 0], [0, -900], [0, 900], [700, -700]] as const) { const p = post(0.4); p.press("strike"); p.wait(0.3); for (let k = 0; k < 40; k++) { p.push(dx, dy); const { at } = p.s, on = p.s.shown(at.x, at.y); expect(FIELD.containsPoint(new THREE.Vector3(at.x, 1, at.y))).toBe(true); expect(at.length()).toBeLessThan(STRIKE_REACH); expect(Math.abs(on.right)).toBeLessThan(SHOWN.wide); expect(Math.abs(on.up)).toBeLessThan(SHOWN.high); } }
  });
  test("your view and your gun get none of it while it's up", () => {
    const p = post(); p.press("strike"); p.wait(0.3); p.press("fire"); p.press("reload"); p.input.wheel = 1; p.push(50, 50); expect(p.hit.has("fire") || p.hit.has("reload") || p.down.has("fire")).toBe(false); expect([p.input.dx, p.input.dy, p.input.wheel]).toEqual([0, 0, 0]);
  });
  test("it stays down with no radio, while one recharges, and with your hands full", () => {
    for (const works of [{ radio: 0, rest: 0 }, { radio: 1, rest: 9 }]) { const p = post(0, FIELD, works); p.press("strike"); p.wait(0.3); expect(p.s.up).toBe(false); expect(p.heard).toEqual(["no"]); }
    const p = post(); p.press("strike"); p.wait(0.3, false); expect(p.s.up).toBe(false); p.wait(0.05); expect(p.s.up).toBe(true); p.wait(0.05, false); expect(p.s.up).toBe(false); expect(p.calls.length).toBe(0);
  });
});
