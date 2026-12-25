import * as THREE from "three";

/** Seconds a flight stays drawn, the last second of it fading. */
export const LINGER = 6;
const FADE = 1.5, MOST = 6, /** how thick the line is at the gun, and how much thicker each metre makes it, so it still shows a long way off */ WIDTH = 0.018, SWELL = 0.005;

/** What a ball did, recorded as it flew: every spot it was at, ending where it came down. */
export interface Flown { path: THREE.Vector3[]; /** the way you aimed */ aim: THREE.Vector3 }
/** Metres from where the ball started to where it landed, and how far under your line of sight it came down at that distance. */
export function landing({ path, aim }: Flown) {
  const from = path[0]!, end = path[path.length - 1]!, flat = new THREE.Vector3(aim.x, 0, aim.z), run = flat.length() || 1; flat.divideScalar(run);
  const along = new THREE.Vector3().subVectors(end, from).dot(flat);
  return { metres: from.distanceTo(end), low: from.y + (along * aim.y) / run - end.y };
}
const say = ({ metres, low }: ReturnType<typeof landing>) => `${Math.round(metres)} m${Math.abs(low) < 0.05 ? ", on your line" : `, ${Math.abs(low).toFixed(1)} m ${low > 0 ? "low" : "high"}`}`;

interface Shown { group: THREE.Group; age: number; mats: THREE.Material[]; label: THREE.Sprite }

/** The Ballistic tracker: draws where each ball you fire really went, and where it came down, so you can learn how far it drops. Only you see it, and it shows nothing before you shoot. */
export class Tracker {
  readonly group = new THREE.Group(); private shown: Shown[] = [];
  /** Starts recording a shot. Add to `path` as the ball moves, and call `done` when it lands. */
  follow(muzzle: THREE.Vector3, aim: THREE.Vector3): Flown & { done(): void } {
    const flown: Flown = { path: [muzzle.clone()], aim: aim.clone() };
    return { ...flown, done: () => this.draw(flown) };
  }
  private draw(f: Flown) {
    if (f.path.length < 2) return;
    const group = new THREE.Group(), tube = new THREE.MeshBasicMaterial({ color: 0xffb54a, transparent: true, depthWrite: false, fog: false }), ball = new THREE.MeshBasicMaterial({ color: 0xff5a2a, transparent: true, depthWrite: false, depthTest: false, fog: false });
    // a stick between each pair of spots, so it reads from any side
    const thick = (metres: number) => { const w = WIDTH + SWELL * metres; return new THREE.Vector3(w, 1, w); }, stick = new THREE.CylinderGeometry(0.5, 0.5, 1, 5, 1, true), sticks = new THREE.InstancedMesh(stick, tube, f.path.length - 1), at = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
    f.path.slice(1).forEach((b, i) => { const a = f.path[i]!, d = new THREE.Vector3().subVectors(b, a), len = d.length() || 1e-3; q.setFromUnitVectors(up, d.divideScalar(len)); sticks.setMatrixAt(i, at.compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, len, 1).multiply(thick(f.path[0]!.distanceTo(a))))); });
    sticks.frustumCulled = false; sticks.renderOrder = 8;
    const end = f.path[f.path.length - 1]!, mark = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), ball); mark.position.copy(end); mark.renderOrder = 9;
    const label = text(say(landing(f))); label.position.copy(end);
    group.add(sticks, mark, label); this.group.add(group); this.shown.push({ group, age: 0, mats: [tube, ball, label.material], label });
    while (this.shown.length > MOST) this.drop(this.shown.shift()!);
  }
  private drop(s: Shown) { s.group.removeFromParent(); s.group.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.InstancedMesh) o.geometry.dispose(); }); for (const m of s.mats) { (m as THREE.SpriteMaterial).map?.dispose(); m.dispose(); } }
  /** Keeps each label a readable size from where you stand. */
  update(dt: number, eye: THREE.Vector3) {
    this.shown = this.shown.filter((s) => {
      s.age += dt; if (s.age > LINGER) { this.drop(s); return false; }
      const o = Math.min(1, (LINGER - s.age) / FADE); s.mats.forEach((m, i) => (m.opacity = i === 0 ? 0.85 * o : o));
      const mark = s.group.children[1]!, at = mark.position, far = Math.max(6, at.distanceTo(eye)); mark.scale.setScalar(Math.max(1, far * 0.2)); s.label.scale.set(far * 0.3, far * 0.075, 1); s.label.position.set(at.x, at.y + 0.3 + far * 0.02, at.z); return true;
    });
  }
  clear() { for (const s of this.shown) this.drop(s); this.shown = []; }
}

/** A line of words that always faces you, and shows through walls. */
function text(words: string): THREE.Sprite {
  if (typeof document === "undefined") return new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false }));
  const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d")!;
  g.font = "bold 62px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 12; g.strokeStyle = "rgba(10,8,6,0.85)"; g.strokeText(words, 256, 64); g.fillStyle = "#ffe2b0"; g.fillText(words, 256, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false })); s.renderOrder = 10; return s;
}
