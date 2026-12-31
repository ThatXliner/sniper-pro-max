import type { Head, WaveBar } from "../game/zombies";

/** What a head looks like, by its size: one of the crowd with a bite out of its skull, a titan that's all jaw, and a behemoth with horns. */
const LOOKS = [
  `<path fill="currentColor" stroke="#17130f" stroke-width="1.8" stroke-linejoin="round" d="M4 11C4 5 7 2 11 2l2 3 2.5-2.2C18.5 4 20 7 20 11c0 2.5-.8 4-2 5v3.5l-2.6 2.5H8.6L6 19.5V16c-1.2-1-2-2.5-2-5z"/><circle class="eye" cx="8.7" cy="11" r="2.6"/><circle class="eye" cx="15.6" cy="11.4" r="1.9"/><path stroke="#17130f" stroke-width="1.7" fill="none" d="M8.5 17.5h7M10.8 16v3.2M13.4 16v3.2"/>`,
  `<path fill="currentColor" stroke="#17130f" stroke-width="1.5" stroke-linejoin="round" d="M5.5 9C5.5 4 8 1.5 12 1.5S18.5 4 18.5 9l2.5 4.5-1.5 7L15.5 23h-7l-4-2.5L3 13.5z"/><path fill="#17130f" d="M6.5 7.5l4.7 2.2v1.6H7zM17.5 7.5l-4.7 2.2v1.6H17z"/><circle class="eye" cx="9.2" cy="10.2" r="1.2"/><circle class="eye" cx="14.8" cy="10.2" r="1.2"/><path fill="#17130f" d="M6 14.5h12l-1 5H7z"/><path stroke="currentColor" stroke-width="1.5" d="M8.5 14.5v2M11 14.5v2M13.4 14.5v2M15.8 14.5v2M9.6 19.5v-1.8M12.2 19.5v-1.8M14.6 19.5v-1.8"/>`,
  `<path fill="currentColor" stroke="#17130f" stroke-width="1.4" stroke-linejoin="round" d="M6 7C3 7 1.5 4.5 1.5 1 4 3.5 6 3.5 8.5 3h7C18 3.5 20 3.5 22.5 1c0 3.5-1.5 6-4.5 6l1.5 6-2 7L14 23h-4l-3.5-3-2-7z"/><path fill="#17130f" d="M6.5 8.5l4.7 2.3-.4 2L7 11.8zM17.5 8.5l-4.7 2.3.4 2 3.8-1z"/><circle class="eye" cx="9.3" cy="11" r="1.2"/><circle class="eye" cx="14.7" cy="11" r="1.2"/><path fill="#17130f" d="M7.5 15.5h9l-1.5 5H9z"/><path stroke="currentColor" stroke-width="1.4" d="M9.5 15.5v2.2M12 15.5v2.2M14.5 15.5v2.2"/>`,
];
/** The share of a bar two heads have to be apart, or the smaller one is left out. */
const CLEAR = 0.05;
/** The heads worth drawing on a bar of this many. A lot that comes up right beside a giant goes without its own, since the giant's says it. */
export const drawn = (heads: readonly Head[], of: number) => heads.filter(([at, size]) => size || !heads.some(([b, s]) => s && Math.abs(b - at) < of * CLEAR));

/** One wave's bar on the page, and what it shows just now. */
class Row {
  readonly root = document.createElement("div"); private up = -1; private dead = -1; private left: readonly Head[] | null = null; private heads: { head: Head; svg: Element }[]; private come: HTMLElement; private gone: HTMLElement; private count: HTMLElement;
  constructor(b: WaveBar) {
    this.root.className = "wavebar"; const heads = drawn(b.heads, b.of);
    this.root.innerHTML = `<b>${b.n}</b><div class="lane"><div class="fill"><i></i><i></i></div>${heads.map(([at, size]) => `<svg class="head s${size}" viewBox="0 0 24 24" style="left:${((at / b.of) * 100).toFixed(2)}%">${LOOKS[size]}</svg>`).join("")}</div><span><b></b> of ${b.of}</span>`;
    [this.come, this.gone] = this.root.querySelectorAll(".fill i") as unknown as [HTMLElement, HTMLElement]; this.count = this.root.querySelector("span b")!; const all = this.root.querySelectorAll(".head"); this.heads = heads.map((head, i) => ({ head, svg: all[i]! }));
  }
  show(b: WaveBar) {
    if (b.up !== this.up) { this.up = b.up; this.come.style.translate = `${((b.up / b.of - 1) * 100).toFixed(2)}%`; for (const { head, svg } of this.heads) svg.classList.toggle("up", b.up > head[0]); }
    if (b.dead !== this.dead) { this.dead = b.dead; this.gone.style.translate = `${((b.dead / b.of - 1) * 100).toFixed(2)}%`; this.count.textContent = `${b.dead}`; this.root.classList.toggle("done", b.dead >= b.of); }
    // a live game hands over a new list with every picture, so it's how many there are that tells whether a giant stayed away
    if (b.heads.length !== this.left?.length) { this.left = b.heads; for (const { head, svg } of this.heads) svg.classList.toggle("gone", !b.heads.some((h) => h[0] === head[0] && h[1] === head[1])); }
  }
}

/** A bar for each wave that's on. Nothing on the page is touched unless what it shows has changed. */
export class WaveBars {
  readonly root = document.createElement("div"); private rows = new Map<string, Row>();
  constructor() { this.root.className = "waves"; }
  show(bars: readonly WaveBar[]) {
    const on = new Set<string>(); for (const b of bars) { const key = `${b.n}/${b.of}`; on.add(key); let row = this.rows.get(key); if (!row) { row = new Row(b); this.rows.set(key, row); this.root.append(row.root); } row.show(b); }
    if (this.rows.size > on.size) for (const [key, row] of this.rows) if (!on.has(key)) { row.root.remove(); this.rows.delete(key); }
  }
}
