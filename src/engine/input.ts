import { numberOn, keysFrom, type Action, type Keys } from "./keys";
export type { Action } from "./keys";

/** Pixels a browser reports for one notch of a wheel. */
const NOTCH = 100;

export class Input {
  readonly down = new Set<Action>();
  private hit = new Set<Action>();
  dx = 0; dy = 0; wheel = 0;
  locked = false;
  /** Read the mouse before macOS or Windows applies its pointer curve. */
  raw = false;
  /** Smooth: the wheel counts how far it rolled, a notch's worth a step. Off, every tick is one step whatever distance it claims. */
  smoothWheel = false;
  private rolled = 0; private rolledAt = 0;
  /** Takes the number keys away from their usual jobs for as long as it's set. */
  onGun: ((key: number) => void) | null = null;
  private lockedAt = 0; private jobs = new Map<string, Action>();
  onLock: (locked: boolean) => void = () => {};
  /** Hands every key its job. */
  setKeys(keys: Keys) { this.down.clear(); this.jobs = new Map(Object.entries(keys).flatMap(([a, codes]) => codes.map((c) => [c, a as Action] as const))); }
  constructor(private el: HTMLElement, keys = keysFrom()) {
    this.setKeys(keys);
    window.addEventListener("keydown", (e) => {
      const n = numberOn(e.code); if (n >= 0 && this.onGun && this.locked) { e.preventDefault(); if (!e.repeat) this.onGun(n); return; }
      const a = this.jobs.get(e.code);
      if (!a || !this.locked) return;
      e.preventDefault();
      if (!e.repeat) this.press(a);
    });
    window.addEventListener("keyup", (e) => { const a = this.jobs.get(e.code); if (a) this.down.delete(a); });
    el.addEventListener("mousedown", (e) => { if (!this.locked) { void this.lock(); return; } e.preventDefault(); const a = this.jobs.get(`Mouse${e.button}`); if (a) this.press(a); });
    window.addEventListener("mouseup", (e) => { if (this.locked && e.button > 2) e.preventDefault(); const a = this.jobs.get(`Mouse${e.button}`); if (a) this.down.delete(a); });
    window.addEventListener("contextmenu", (e) => e.preventDefault());
    window.addEventListener("wheel", (e) => { if (this.locked) this.roll(e); }, { passive: true });
    window.addEventListener("mousemove", (e) => {
      // Chrome can report one absurd jump right after locking. Later on, big numbers are real flicks.
      const settling = performance.now() - this.lockedAt < 150, big = Math.max(Math.abs(e.movementX), Math.abs(e.movementY)) > 300;
      if (this.locked && !(settling && big)) { this.dx += e.movementX; this.dy += e.movementY; }
    });
    window.addEventListener("blur", () => this.down.clear());
    document.addEventListener("pointerlockchange", () => { this.locked = document.pointerLockElement === el; this.lockedAt = performance.now(); if (!this.locked) this.down.clear(); this.onLock(this.locked); });
  }
  private roll(e: WheelEvent) {
    if (!this.smoothWheel) { this.wheel += Math.sign(e.deltaY); return; }
    // a pause starts a new roll, so half a notch left from the last one doesn't tip the next
    if (e.timeStamp - this.rolledAt > 200) this.rolled = 0;
    this.rolledAt = e.timeStamp; this.rolled += e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1);
    const n = Math.trunc(this.rolled / NOTCH); this.wheel += n; this.rolled -= n * NOTCH;
  }
  /** Escape both frees the mouse and reaches the page in some browsers, and it should only do the first. */
  get justFreed() { return !this.locked && performance.now() - this.lockedAt < 300; }
  press(a: Action) { this.down.add(a); this.hit.add(a); }
  release(a: Action) { this.down.delete(a); }
  async lock(el = this.el) {
    // Chrome refuses to lock again for about a second after Escape, so keep asking for a moment.
    let raw = this.raw;
    for (let i = 0; i < 6 && document.pointerLockElement !== el; i++) {
      try { await (el.requestPointerLock({ unadjustedMovement: raw } as PointerLockOptions) as unknown as Promise<void>); return; }
      catch (e) { if ((e as DOMException).name === "NotSupportedError") raw = false; else await new Promise((r) => setTimeout(r, 300)); }
    }
  }
  /** Counts sideways mouse travel, read the same way as in play, until the next click. Null if cancelled. */
  async measure(el: HTMLElement): Promise<number | null> {
    await this.lock(el); if (document.pointerLockElement !== el) return null;
    return new Promise((done) => {
      let sum = 0; const off = new AbortController(), end = (v: number | null) => { off.abort(); if (document.pointerLockElement === el) document.exitPointerLock(); done(v); };
      document.addEventListener("mousemove", (e) => { sum += e.movementX; }, off);
      document.addEventListener("mousedown", () => end(Math.abs(sum)), off);
      document.addEventListener("pointerlockchange", () => { if (document.pointerLockElement !== el) end(null); }, off);
    });
  }
  /** True once per press. */
  take(a: Action) { return this.hit.delete(a); }
  /** Whether it was just pressed, leaving it for whoever takes it. */
  has(a: Action) { return this.hit.has(a); }
  axis(neg: Action, pos: Action) { return (this.down.has(pos) ? 1 : 0) - (this.down.has(neg) ? 1 : 0); }
  private kept = new Set<Action>();
  /** Leaves presses for the next frame, when it's too soon to act on them. */
  keep(...as: Action[]) { for (const a of as) if (this.hit.has(a)) this.kept.add(a); }
  endFrame() { this.dx = this.dy = this.wheel = 0; this.hit.clear(); for (const a of this.kept) this.hit.add(a); this.kept.clear(); }
}
interface PointerLockOptions { unadjustedMovement?: boolean }
