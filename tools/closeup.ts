/** A bot that has settled on you 2 m away, then you strafe hard side to side or slide past: how many of its rounds land. bun tools/closeup.ts [levels] [map] [trials]. Per level and gun, hits out of rounds fired in the 3 s after you start moving. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import { segSeg, type Actor, type Hit, type Person } from "../src/game/actor";
import { Squad, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, GROWN, seasoned, type Difficulty } from "../src/game/config";
import { Credit } from "../src/game/credit";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { SPRINT } from "../src/game/player";
import { Rig } from "../src/game/rig";
import { buildKit } from "../src/world/build";
import { pick } from "./pick";

const [levels = "chill,normal,normal30,sharp,sweaty", only = "killhouse", trials = "12"] = process.argv.slice(2), STEP = 1 / 40, GAP = 2;
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
const [map] = await pick(only), world = new Collision(buildKit(map!).soup), nav = new Nav(world, map!), rows: Record<string, unknown>[] = [];
/** Places with 4 m of clear floor to either side, so a strafe stays on it. */
const spots: { at: THREE.Vector3; side: THREE.Vector3; ahead: THREE.Vector3 }[] = [];
for (let i = 0; i < nav.x.length && spots.length < 40; i += 13) {
  const at = v(nav.x[i]!, nav.y[i]!, nav.z[i]!), a = (i * 2.399) % 6.283, ahead = v(Math.cos(a), 0, Math.sin(a)), side = v(-ahead.z, 0, ahead.x); let ok = true;
  for (let s = -4; s <= 4 && ok; s++) { const p = at.clone().addScaledVector(ahead, GAP).addScaledVector(side, s), y = nav.floor(p); ok = y !== null && Math.abs(y - at.y) < 0.3 && world.clear(at.clone().setY(at.y + 1.5), p.clone().setY(at.y + 1.5)); }
  if (ok) spots.push({ at, side, ahead });
}
for (const level of levels.split(",")) {
  const base = level.replace(/30$/, "") as Difficulty, skill = level.endsWith("30") ? seasoned(DIFFICULTY[base], GROWN) : DIFFICULTY[base], row: Record<string, unknown> = { level };
  for (const gun of ["ak47", "awp"]) for (const how of ["strafe", "slide"] as const) {
    let fired = 0, hit = 0;
    for (let k = 0; k < +trials; k++) {
      const { at, side, ahead } = spots[k % spots.length]!; let counting = false;
      const me = {
        id: 1, name: "You", team: 0 as const, human: true as const, alive: true, kills: 0, deaths: 0, heads: 0, assists: 0, credit: new Credit(), notice: 0, decoy: null, pos: at.clone().addScaledVector(ahead, GAP), vel: v(0, 0, 0),
        eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.17),
        trace(a: THREE.Vector3, b: THREE.Vector3, slack: number) { const top = how === "slide" ? 0.9 : 1.45, [d, t] = segSeg(a, b, me.pos.clone().setY(me.pos.y + 0.3), me.pos.clone().setY(me.pos.y + top)); return d < 0.3 + slack * 0.5 ? { zone: "torso" as const, t, point: a.clone().lerp(b, t) } : null; },
        hurt(_h: Hit) { if (counting) hit++; return false; },
      };
      const person = me as unknown as Person, hooks: SquadHooks = { shot: () => { if (counting) fired++; }, arm() {}, nade() {}, burst() {}, hit() {}, cue() {}, step() {}, smoked: () => false };
      const bullets: Bullets = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [...squad.bots, person] as Actor[], () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), squad: Squad = new Squad(map!, world, nav, skill, () => [person], bullets, hooks, () => new Bones(), [0, 0]);
      const bot = squad.put(1, at, Math.atan2(-ahead.x, -ahead.z)); bot.wear({ id: gun, parts: {}, paint: 0 });
      for (let t = 0; t < 2.5; t += STEP) { squad.update(STEP); bullets.update(STEP); }
      counting = true; const from = me.pos.clone();
      for (let t = 0; t < 3; t += STEP) {
        // a strafe flips every 0.35 s at a sprint; a slide goes straight across at a sprint and a half, then back
        if (how === "strafe") me.vel.copy(side).multiplyScalar(SPRINT * (Math.floor(t / 0.35) % 2 ? -1 : 1)); else me.vel.copy(side).multiplyScalar(SPRINT * 1.5 * (Math.floor(t / 0.6) % 2 ? -1 : 1));
        me.pos.addScaledVector(me.vel, STEP); if (me.pos.distanceTo(from) > 3.5) me.pos.copy(from).addScaledVector(side, 3.5 * Math.sign(me.vel.dot(side)));
        squad.update(STEP); bullets.update(STEP);
      }
    }
    row[`${gun} ${how}`] = `${hit}/${fired}`;
  }
  rows.push(row);
}
console.log(`${only}, ${trials} tries each: rounds that hit you out of rounds fired, 2 m off`); console.table(rows); process.exit(0);
