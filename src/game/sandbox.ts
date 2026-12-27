import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Bot, Squad } from "./bots";
import { DIFFICULTY, FIELD, type Difficulty, type Rifle, type SandboxSetup } from "./config";
import type { Nav } from "./nav";
import type { Player } from "./player";

/** Health stops falling here while you can't die. You still feel the hits, but the screen doesn't stay red. */
const FLOOR = 45;
/** How fast time runs in slow motion. */
export const SLOWMO = 0.3;
/** How far off you can stand a bot, and how far from there it may have to shuffle to find its feet, in metres. */
const SIGHT = 90, SHUFFLE = 2.5;

/** Where the marker is, and which way you were looking. */
export interface Spot { at: THREE.Vector3; yaw: number; pitch: number }

/** One go in the sandbox, from dropping in to leaving. */
export class Sandbox {
  slow = false; /** fastest you've been since you were last at the marker, and the time before that */ best = 0; last = 0;
  readonly group = new THREE.Group();
  constructor(readonly set: SandboxSetup, private world: Collision, private nav: Nav, private squad: Squad, /** markers outlive a go, one for each map */ private spots: Map<string, Spot>, private map: string, /** takes away the body of a bot that's gone */ private free: (b: Bot) => void) {
    const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffcf5c).multiplyScalar(1.4), side: THREE.DoubleSide });
    this.group.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.014, 6, 40).rotateX(Math.PI / 2), gold), new THREE.Mesh(new THREE.CircleGeometry(0.11, 3, Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0, -0.6), gold)); this.show();
  }
  get spot() { return this.spots.get(this.map); }
  private show() { const s = this.spot; this.group.visible = !!s; if (s) { this.group.position.copy(s.at).setY(s.at.y + 0.03); this.group.rotation.y = s.yaw; } }
  /** Puts the marker under your feet. In the air that's the floor below you, and with none below it stays where it was. */
  save(p: Player) {
    const at = p.pos.clone(); if (!p.grounded) { const h = this.world.cast(at.clone().setY(at.y + 0.3), new THREE.Vector3(0, -1, 0), 60); if (!h || h.normal.y < 0.7) return false; at.y = h.point.y + 0.01; }
    this.spots.set(this.map, { at, yaw: p.yaw, pitch: p.pitch }); this.show(); return true;
  }
  /** Puts the marker somewhere, facing `yaw`, without anybody standing there. */
  mark(at: THREE.Vector3, yaw: number) { this.spots.set(this.map, { at: at.clone(), yaw, pitch: 0 }); this.show(); }
  /** One more of them, stood at `at` facing `yaw`. */
  stand(at: THREE.Vector3, yaw: number) { if (this.count < FIELD) this.squad.put(1, at, yaw); }
  /** Where every life in here starts: on the marker. The first time that's wherever you came in, looking down the longest view there is. */
  enter(p: Player) {
    if (!this.spot) { let far = 0; const eye = p.eyePos(); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, d = this.world.cast(eye, new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)), 200)?.distance ?? 0; if (d > far) { far = d; p.yaw = a; } } if (!this.save(p)) return; }
    this.back(p);
  }
  /** Back on the marker, standing still. */
  back(p: Player) { const s = this.spot; if (!s) return; p.place(s.at, s.yaw, s.pitch); if (this.best > 1) this.last = this.best; this.best = 0; }
  /** Your health never goes below this. */
  get least() { return this.set.safe ? FLOOR : -Infinity; }
  /** The magazine never runs down. A gun that holds one round still gets loaded, since that's half of what it is. */
  endless(r: Pick<Rifle, "mag">) { return this.set.ammo && r.mag > 1; }
  track(p: Player) { this.best = Math.max(this.best, p.speed); }

  get count() { return this.squad.enemies.length; }
  /** This many bots, whoever put them there. */
  crowd(n: number) { this.set.bots = n; while (this.count > n) { const b = this.squad.drop(1)!; b.alive = false; this.free(b); } while (this.count < n) this.squad.add(1); }
  /** Stands one where you're looking, facing you. Says why when it can't. */
  put(p: Player): "stood" | "full" | "nowhere" | "taken" {
    if (this.count >= FIELD) return "full"; const to = p.point(SIGHT)?.to, n = to ? this.nav.nearest(to) : -1; if (!to || n < 0) return "nowhere";
    const at = new THREE.Vector3(this.nav.x[n]!, this.nav.y[n]!, this.nav.z[n]!); if (at.distanceTo(to) > SHUFFLE || at.distanceTo(p.pos) < 1) return "nowhere";
    if (this.squad.enemies.some((b) => (b.home?.at ?? b.pos).distanceTo(at) < 0.8)) return "taken";
    this.squad.put(1, at, Math.atan2(-(p.pos.x - at.x), -(p.pos.z - at.z))); return "stood";
  }
  train(level: Difficulty) { this.set.level = level; this.squad.train(DIFFICULTY[level]); }
}
