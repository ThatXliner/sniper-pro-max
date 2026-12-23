export type Action = "forward" | "back" | "left" | "right" | "jump" | "sprint" | "slide" | "dive" | "reload" | "tool" | "smoke" | "nade" | "melee" | "primary" | "secondary" | "knife" | "swap" | "scores" | "fire" | "ads";
const KEYS: Record<string, Action> = {
  KeyW: "forward", ArrowUp: "forward", KeyS: "back", ArrowDown: "back", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
  Space: "jump", ShiftLeft: "sprint", ShiftRight: "sprint", KeyC: "slide", ControlLeft: "slide", KeyX: "dive", KeyZ: "dive", KeyR: "reload", KeyQ: "tool", KeyE: "smoke", KeyG: "nade", KeyF: "melee", KeyV: "melee",
  Digit1: "primary", Digit2: "secondary", Digit3: "knife", Tab: "scores",
};

export class Input {
  readonly down = new Set<Action>();
  private hit = new Set<Action>();
  dx = 0; dy = 0; wheel = 0;
  locked = false;
  /** Read the mouse before macOS or Windows applies its pointer curve. */
  raw = false;
  private lockedAt = 0;
  onLock: (locked: boolean) => void = () => {};
  constructor(private el: HTMLElement) {
    window.addEventListener("keydown", (e) => {
      const a = KEYS[e.code];
      if (!a || !this.locked) return;
      e.preventDefault();
      if (!e.repeat) this.press(a);
    });
    window.addEventListener("keyup", (e) => { const a = KEYS[e.code]; if (a) this.down.delete(a); });
    el.addEventListener("mousedown", (e) => { if (!this.locked) { void this.lock(); return; } if (e.button === 0) this.press("fire"); if (e.button === 2) this.press("ads"); if (e.button === 1) { e.preventDefault(); this.press("tool"); } });
    window.addEventListener("mouseup", (e) => { if (e.button === 0) this.down.delete("fire"); if (e.button === 2) this.down.delete("ads"); if (e.button === 1) this.down.delete("tool"); });
    window.addEventListener("contextmenu", (e) => e.preventDefault());
    window.addEventListener("wheel", (e) => { if (this.locked) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    window.addEventListener("mousemove", (e) => {
      // Chrome can report one absurd jump right after locking. Later on, big numbers are real flicks.
      const settling = performance.now() - this.lockedAt < 150, big = Math.max(Math.abs(e.movementX), Math.abs(e.movementY)) > 300;
      if (this.locked && !(settling && big)) { this.dx += e.movementX; this.dy += e.movementY; }
    });
    window.addEventListener("blur", () => this.down.clear());
    document.addEventListener("pointerlockchange", () => { this.locked = document.pointerLockElement === el; this.lockedAt = performance.now(); if (!this.locked) this.down.clear(); this.onLock(this.locked); });
  }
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
  axis(neg: Action, pos: Action) { return (this.down.has(pos) ? 1 : 0) - (this.down.has(neg) ? 1 : 0); }
  endFrame() { this.dx = this.dy = this.wheel = 0; this.hit.clear(); }
}
interface PointerLockOptions { unadjustedMovement?: boolean }
