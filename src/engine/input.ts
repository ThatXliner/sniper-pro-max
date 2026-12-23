export type Action = "forward" | "back" | "left" | "right" | "jump" | "sprint" | "slide" | "dive" | "reload" | "tool" | "smoke" | "primary" | "secondary" | "swap" | "scores" | "fire" | "ads";
const KEYS: Record<string, Action> = {
  KeyW: "forward", ArrowUp: "forward", KeyS: "back", ArrowDown: "back", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
  Space: "jump", ShiftLeft: "sprint", ShiftRight: "sprint", KeyC: "slide", ControlLeft: "slide", KeyX: "dive", KeyZ: "dive", KeyR: "reload", KeyE: "tool", KeyQ: "tool", KeyG: "smoke", KeyF: "smoke",
  Digit1: "primary", Digit2: "secondary", Tab: "scores",
};

export class Input {
  readonly down = new Set<Action>();
  private hit = new Set<Action>();
  dx = 0; dy = 0; wheel = 0;
  locked = false;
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
      // Chrome occasionally reports one absurd jump right after locking
      if (this.locked && Math.abs(e.movementX) < 600 && Math.abs(e.movementY) < 600) { this.dx += e.movementX; this.dy += e.movementY; }
    });
    window.addEventListener("blur", () => this.down.clear());
    document.addEventListener("pointerlockchange", () => { this.locked = document.pointerLockElement === el; if (!this.locked) this.down.clear(); this.onLock(this.locked); });
  }
  press(a: Action) { this.down.add(a); this.hit.add(a); }
  release(a: Action) { this.down.delete(a); }
  async lock() {
    // Chrome refuses to lock again for about a second after Escape, so keep asking for a moment.
    for (let i = 0; i < 6 && document.pointerLockElement !== this.el; i++) {
      try { await (this.el.requestPointerLock({ unadjustedMovement: i % 2 === 0 } as PointerLockOptions) as unknown as Promise<void>); return; }
      catch { await new Promise((r) => setTimeout(r, 300)); }
    }
  }
  /** True once per press. */
  take(a: Action) { return this.hit.delete(a); }
  axis(neg: Action, pos: Action) { return (this.down.has(pos) ? 1 : 0) - (this.down.has(neg) ? 1 : 0); }
  endFrame() { this.dx = this.dy = this.wheel = 0; this.hit.clear(); }
}
interface PointerLockOptions { unadjustedMovement?: boolean }
