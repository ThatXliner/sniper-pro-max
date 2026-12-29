/** One stock of paper and one set of tired inks, so posters by very different hands belong on the same street: cream for white, a warm dark grey for black, and the strongest colours faded most. Takes and gives raw RGB, or RGBA with its alpha left alone. */
export function onPaper(b: Buffer, channels: 3 | 4 = 3) {
  const LO = [38, 34, 36], HI = [236, 226, 202], out = Buffer.from(new Uint8Array(b));
  for (let i = 0; i < b.length; i += channels) { const r = b[i]!, g = b[i + 1]!, u = b[i + 2]!, grey = 0.3 * r + 0.59 * g + 0.11 * u, keep = 0.86 - (0.28 * (Math.max(r, g, u) - Math.min(r, g, u))) / 255; for (let c = 0; c < 3; c++) out[i + c] = Math.max(0, Math.min(255, Math.round(LO[c]! + ((HI[c]! - LO[c]!) * (grey + (b[i + c]! - grey) * keep)) / 255))); }
  return out;
}
