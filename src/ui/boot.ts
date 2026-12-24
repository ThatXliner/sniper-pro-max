// The boot screen's aim trainer: one target at a time while the game loads. No imports and nothing to fetch, so it runs before the big bundle arrives.
const PINK = "#ff3b66", BONE = "#f6eee0", LIFE = 1600;
export interface Tally { shots: number; hits: number; /** ms from a target appearing to being hit */ reacts: number[] }
/** Progress only moves forward: the total grows as three.js finds more files, and the bar must not step back. */
export const advance = (seen: number, loaded: number, total: number) => Math.max(seen, total > 0 ? Math.min(loaded / total, 1) : 0);
export const summary = (t: Tally) => t.shots ? `${t.hits} hit · ${Math.round((100 * t.hits) / t.shots)}% accuracy${t.reacts.length ? ` · ${Math.round(t.reacts.reduce((a, b) => a + b, 0) / t.reacts.length)} ms` : ""}` : "";

class Boot {
  readonly tally: Tally = { shots: 0, hits: 0, reacts: [] };
  private root = document.querySelector<HTMLElement>("#boot")!; private label = this.root.querySelector("span")!; private fill = this.root.querySelector<HTMLElement>("#bar u")!; private files = this.root.querySelector<HTMLElement>("#files")!; private score = this.root.querySelector<HTMLElement>("#score")!;
  private canvas = document.createElement("canvas"); private g = this.canvas.getContext("2d")!; private w = 0; private h = 0; private dpr = 1;
  private target: { x: number; y: number; r: number; born: number; ready: boolean } | null = null; private ring: { x: number; y: number; at: number } | null = null; private next = 400;
  private seen = 0; private total = 0; private key = ""; private raf = 0; private over = false; private ready = false;
  private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor() {
    this.canvas.addEventListener("pointerdown", (e) => this.shoot(e)); this.root.prepend(this.canvas); addEventListener("resize", () => this.fit()); this.fit(); this.fraction(0.03);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  private fit() { this.dpr = Math.min(devicePixelRatio || 1, 2); this.w = innerWidth; this.h = innerHeight; this.canvas.width = this.w * this.dpr; this.canvas.height = this.h * this.dpr; }
  private fraction(p: number) { this.seen = Math.max(this.seen, p); this.fill.style.transform = `scaleX(${this.seen})`; }

  stage(text: string, floor = 0) { if (!this.ready) this.label.textContent = text; this.fraction(floor); }
  /** Last time this map loaded it took this many files; until three.js has found them all again, that is the better total to count against. */
  expect(map: string) { this.key = `sniper-pro-max-boot-${map}`; this.total = Number(localStorage.getItem(this.key)) || 0; }
  progress(loaded: number, total: number) { this.total = Math.max(this.total, total); this.fraction(0.08 + 0.9 * advance((this.seen - 0.08) / 0.9, loaded, this.total)); this.files.textContent = `${loaded} of ${this.total} files`; }
  fail(text: string) { this.label.textContent = text; this.root.classList.add("err"); }

  /** Loading is over. Someone mid-flick gets a last target to shoot or any key to press; someone who never touched the trainer just leaves. */
  done() {
    this.fraction(1); if (this.key && this.total) localStorage.setItem(this.key, String(this.total));
    if (!this.tally.shots) return this.leave();
    this.ready = true; this.label.textContent = "Ready. Shoot the target or press any key."; this.root.classList.add("ready");
    this.target = { x: this.w / 2, y: Math.max(70, this.h * 0.3), r: 44, born: performance.now(), ready: true };
    addEventListener("keydown", (e: KeyboardEvent) => { if (e.repeat || ["Shift", "Control", "Alt", "Meta"].includes(e.key)) return; e.stopImmediatePropagation(); e.preventDefault(); this.leave(); }, { capture: true });
  }
  private leave() { if (this.over) return; this.over = true; this.root.classList.add("out"); setTimeout(() => { cancelAnimationFrame(this.raf); this.canvas.remove(); }, 800); }

  private shoot(e: PointerEvent) {
    const now = performance.now(), t = this.target, x = e.clientX, y = e.clientY; this.tally.shots++;
    // a fingertip is bigger than a cursor, so touch gets some slack
    if (t && Math.hypot(t.x - x, t.y - y) <= t.r + (e.pointerType === "touch" ? 12 : 3)) { this.tally.hits++; if (!t.ready) this.tally.reacts.push(now - t.born); this.ring = { x: t.x, y: t.y, at: now }; this.target = null; this.next = now + 250 + Math.random() * 300; if (t.ready) this.leave(); }
    this.score.textContent = summary(this.tally);
  }
  private spawn(now: number) {
    const r = 26 + Math.random() * 12;
    for (let i = 0; i < 12; i++) {
      const x = r + 16 + Math.random() * (this.w - 2 * r - 32), y = r + 16 + Math.random() * (this.h - 2 * r - 32);
      // the title and the bar sit in the middle, the score along the bottom
      if (Math.abs(x - this.w / 2) < 190 && Math.abs(y - this.h / 2) < 90 || y > this.h - 60) continue;
      this.target = { x, y, r, born: now, ready: false }; return;
    }
  }

  private frame(t: number) {
    this.raf = requestAnimationFrame((n) => this.frame(n));
    // reduced motion keeps the target still, so it waits to be hit instead of shrinking away
    if (this.target && !this.target.ready && !this.calm && t - this.target.born > LIFE) { this.target = null; this.next = t + 300; }
    if (!this.target && !this.ready && !this.over && t >= this.next) this.spawn(t);
    const g = this.g; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.h);
    const o = this.target; if (o) {
      const age = Math.max(0, t - o.born), s = this.calm ? 1 : 1 - (1 - Math.min(1, age / 120)) ** 3, r = o.r * s;
      g.lineWidth = Math.max(2, o.r * 0.1); g.strokeStyle = PINK; g.fillStyle = "#17120d"; g.beginPath(); g.arc(o.x, o.y, r, 0, 6.283); g.fill(); g.stroke();
      g.strokeStyle = BONE; g.beginPath(); g.arc(o.x, o.y, r * 0.55, 0, 6.283); g.stroke(); g.fillStyle = PINK; g.beginPath(); g.arc(o.x, o.y, r * 0.22, 0, 6.283); g.fill();
      if (!o.ready && !this.calm) { g.strokeStyle = "#f6eee055"; g.lineWidth = 2; g.beginPath(); g.arc(o.x, o.y, r + 5 + 12 * Math.max(0, 1 - age / LIFE), 0, 6.283); g.stroke(); }
    }
    // a hit leaves a ring that opens and fades; under reduced motion it is just a still flash
    const k = this.ring && Math.max(0, t - this.ring.at) / 300; if (this.ring && k! < 1) { g.globalAlpha = 1 - k!; g.strokeStyle = PINK; g.lineWidth = 3; g.beginPath(); g.arc(this.ring.x, this.ring.y, this.calm ? 30 : 20 + 40 * k!, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
  }
}

export const boot = typeof document === "undefined" ? (null as unknown as Boot) : new Boot();
