import type { Cell } from "../../parts/painted";

/** Where everything on Blue Hour's own sheet sits, in pixels from the top left. `tools/bluehour.ts` paints it. */
export const SHEET = [2048, 2048] as const;
const row = <const T extends readonly string[]>(names: T, x: number, y: number, w: number, h: number, across = 99) => Object.fromEntries(names.map((n, i) => [n, [x + (i % across) * w, y + Math.floor(i / across) * h, w, h]])) as unknown as Record<T[number], Cell>;
/** Solid things: what's in the shops, and what's screwed to the walls. */
export const ART = {
  keys: [0, 0, 512, 384], suit: [512, 0, 256, 384], washer: [768, 0, 256, 384],
  /* these take the colour they're given */
  ...row(["paper", "boards", "tiles", "peg"], 1024, 0, 256, 256), wood: [1536, 256, 256, 64], ...row(["weave", "plain", "metal", "gloss", "matt", "brass"], 1536, 320, 64, 64), pinstripe: [1920, 256, 64, 64], check: [1984, 256, 64, 64], leather: [1920, 320, 64, 64], spokes: [1984, 320, 64, 64],
  loaf: [1024, 256, 256, 128], stick: [1280, 256, 256, 128],
  ...row(["clockA", "clockB", "clockC", "clockD", "clockE", "clockF", "clockG", "clockH"], 0, 384, 128, 128), ...row(["tvCard", "tvSnow", "tvMoth", "tvNews"], 1024, 384, 160, 128), ...row(["radioA", "radioB", "radioC"], 1664, 384, 128, 128),
  ...row(["cutKeys", "oneShoe", "noToday", "toast", "minutes", "noonish", "alterations", "holes", "mended", "warranty", "better", "queue", "socks", "noCoins", "rain", "closed"], 0, 512, 256, 128, 8),
  ...row(["labelA", "labelB", "labelC", "labelD", "labelE", "labelF", "labelG", "labelH"], 0, 768, 128, 64, 4), ...row(["nameA", "nameB", "nameC", "nameD", "nameE", "nameF", "nameG", "nameH"], 512, 768, 128, 64, 4), junk: [1024, 768, 128, 128], grate: [1152, 768, 256, 128], vent: [1408, 768, 128, 128], dial: [1536, 768, 128, 128], news: [1664, 768, 192, 128], buzzers: [1856, 768, 96, 128], notice: [1952, 768, 96, 128],
  ...row(["clocks", "tailor", "radio", "pharmacy"], 0, 896, 1024, 160, 2),
} as const satisfies Record<string, Cell>;
/** Paint, dirt and shine, with whatever's behind showing through. */
export const INK = {
  ...row(["lastCoffee", "matches"], 0, 1216, 1024, 512), ...row(["removals", "ice", "noParking", "carpenter", "wine", "bicycles", "piano", "wedding"], 0, 1728, 512, 128, 4),
  ...row(["n0", "n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8", "n9"], 0, 1984, 64, 64), blob: [640, 1984, 64, 64], sheen: [704, 1984, 256, 64], streak: [960, 1984, 64, 64], heart: [1024, 1984, 256, 64], arrow: [1280, 1984, 256, 64],
} as const satisfies Record<string, Cell>;
