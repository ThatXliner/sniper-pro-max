import * as THREE from "three";

/** How far off a bot's eyes sit from where it means to look, in radians, the way Counter-Strike's bots aim: the aim wanders toward a fresh spot every so often, inside a circle that narrows while the bot holds still and opens again when it moves or turns. */
export class Focus {
  /** the circle now, and the widest it was since it last started over */ wide = 0; from = 1e-9;
  /** where in it the aim sits, across and up */ x = 0; y = 0; private gx = 0; private gy = 0; private next = 0;
  constructor(private rand: () => number = Math.random) {}
  /** 0 when it has only just started, 1 once the circle has closed all the way. */
  get settled() { return 1 - this.wide / this.from; }
  /** Starts again at `wide`, already `ahead` of the way to settled. */
  reset(wide: number, ahead = 0) { this.from = wide; this.wide = wide * (1 - ahead); this.pick(); this.x = this.gx; this.y = this.gy; }
  /** Throws `share` of what it had settled away. */
  shake(share: number) { this.wide += (this.from - this.wide) * share; }
  /** `least` is as narrow as it can get while things stay as they are. Below that it closes by `rate` a second; above it, it opens fast. */
  step(dt: number, rate: number, least: number) {
    this.wide = this.wide > least ? least + (this.wide - least) * Math.exp(-rate * dt) : this.wide + (least - this.wide) * (1 - Math.exp(-8 * dt)); this.from = Math.max(this.from, this.wide);
    if ((this.next -= dt) <= 0) this.pick();
    const e = 1 - Math.exp(-5 * dt); this.x += (this.gx - this.x) * e; this.y += (this.gy - this.y) * e;
    const L = Math.hypot(this.x, this.y); if (L > this.wide) { this.x *= this.wide / L; this.y *= this.wide / L; }
  }
  private pick() { this.next = 0.25 + this.rand() * 0.75; const a = this.rand() * Math.PI * 2, r = Math.sqrt(this.rand()) * this.wide; this.gx = Math.cos(a) * r; this.gy = Math.sin(a) * r; }
}

/** The last second or so of somebody's chest, so a bot can only act on where they were a reaction time ago. */
export class Past {
  private at = Array.from({ length: 72 }, () => ({ t: -99, p: new THREE.Vector3(), v: new THREE.Vector3() })); private i = 0;
  note(t: number, p: THREE.Vector3, v: THREE.Vector3) { if (t - this.at[this.i]!.t < 1 / 60) return; const s = this.at[(this.i = (this.i + 1) % this.at.length)]!; s.t = t; s.p.copy(p); s.v.copy(v); }
  /** Where they were and how they were going at `t`, or the oldest it has. */
  when(t: number, p: THREE.Vector3, v: THREE.Vector3) {
    const n = this.at.length; let s = this.at[this.i]!;
    for (let k = 0; k < n; k++) { const o = this.at[(this.i - k + n) % n]!; if (o.t < -98) break; s = o; if (o.t <= t) break; }
    p.copy(s.p); v.copy(s.v); return p;
  }
}
