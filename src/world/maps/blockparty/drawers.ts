/** Things filed by the squares of a grid they reach into. Two squares can share a drawer, so what's in one is only worth a closer look. */
export class Drawers {
  private readonly start: Int32Array; private readonly mask: number; private at: number[] = []; private who: number[] = []; 
  constructor(readonly size: number, bits: number) { this.mask = (1 << bits) - 1; this.start = new Int32Array((1 << bits) + 1); }
  drawer(x: number, y: number, z: number) { const s = this.size; return ((Math.floor(x / s) * 73856093) ^ (Math.floor(y / s) * 19349663) ^ (Math.floor(z / s) * 83492791)) & this.mask; }
  /** Files `id` under everything from one corner to the other, unless that's `most` squares or more. */
  file(id: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, most = Infinity) {
    const s = this.size, a = Math.floor(x0 / s), b = Math.floor(x1 / s), c = Math.floor(y0 / s), d = Math.floor(y1 / s), e = Math.floor(z0 / s), f = Math.floor(z1 / s); if ((b - a + 1) * (d - c + 1) * (f - e + 1) >= most) return;
    for (let x = a; x <= b; x++) for (let y = c; y <= d; y++) for (let z = e; z <= f; z++) { const h = ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & this.mask; this.at.push(h); this.who.push(id); this.start[h]!++; }
  }
  /** Drawer h holds list[start[h]] up to list[start[h + 1]]. */
  shut() { const { start, at, who } = this, list = new Int32Array(who.length); let sum = 0; for (let h = 0; h < start.length; h++) { sum += start[h]!; start[h] = sum; } for (let i = who.length - 1; i >= 0; i--) list[--start[at[i]!]!] = who[i]!; this.at = []; this.who = []; return { start, list }; }
}
