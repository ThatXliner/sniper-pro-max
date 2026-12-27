/** Where everything on the `party` sheet sits: x, y, width, height in pixels from the top left. `tools/party.ts` paints it. */
export type Cell = readonly [x: number, y: number, w: number, h: number];
export const SHEET = [2048, 4096] as const;
const row = <const T extends readonly string[]>(names: T, x: number, y: number, w: number, h: number, across = 99) => Object.fromEntries(names.map((n, i) => [n, [x + (i % across) * w, y + Math.floor(i / across) * h, w, h]])) as unknown as Record<T[number], Cell>;
/** The games, in the order their machines stand in. Every fourth has a wheel, and the one before it is built for two. */
export const GAMES = ["honk", "moles", "pigeons", "turtle", "soup", "gran", "corgi", "moth"] as const;
export type Game = (typeof GAMES)[number];
export const CELLS = {
  side: row(GAMES, 0, 0, 192, 384), screen: { ...row(GAMES.slice(0, 6) as unknown as readonly ["honk", "moles", "pigeons", "turtle", "soup", "gran"], 0, 896, 320, 240), ...row(["corgi", "moth"], 0, 1136, 320, 240) }, sign: row([...GAMES, "claw", "stomp"] as const, 1408, 1376, 320, 96, 2),
  face: row(["pig", "elephant", "moon", "cat", "frog", "sun"], 0, 384, 256, 256), wear: row(["shirt", "denim", "band", "jersey", "ringmaster", "dress", "mac", "feathers"], 0, 640, 192, 256), toy: row(["duck", "robot", "bricks", "slime", "car", "bear", "puzzle", "rocket", "tea", "fish", "drum", "blank"], 768, 1376, 160, 160, 4),
  ball: row(["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15"], 896, 1888, 128, 64, 8), jar: row(["chilli", "eel", "salt", "tea", "beans", "sauce", "honey", "pickle"], 896, 2112, 64, 128), sticker: row(["a", "b", "c", "d"], 1408, 2112, 64, 64, 2), board: row(["pennies", "nearly", "slow", "change", "popcorn", "cold"], 0, 2016, 320, 96),
  desk: { sums: [960, 1136, 240, 120], duck: [960, 1256, 240, 120], keys: [1200, 1136, 240, 80], out: [1200, 1216, 120, 80], best: [1320, 1216, 120, 80], bingo: [1200, 1296, 120, 80], letter: [1320, 1296, 120, 80], minutes: [1440, 1136, 608, 240] },
  /* painted over a sign this map hasn't got */
  sash: row(["dark", "blind", "net", "drape", "plant", "lamp", "half", "cat"], 0, 2816, 128, 192), loft: row(["bare", "shade", "boxes"], 0, 3008, 256, 160), band: row(["bare", "blind", "desk"], 0, 3168, 256, 160),
  shop: { cone: [768, 3008, 128, 128], shut: [896, 3008, 64, 64], open: [960, 3008, 64, 64], fish: [896, 3072, 128, 64], cuts: [768, 3168, 128, 160], paper: [896, 3168, 128, 160], /* every other stripe takes the colour */ awning: [768, 3136, 256, 32] },
  part: {
    churchA: [1536, 0, 256, 384], churchB: [1792, 0, 256, 384], felt: [1536, 384, 512, 256], backA: [1536, 640, 256, 256], backB: [1792, 640, 256, 256], coins: [1920, 896, 128, 240], scores: [640, 1136, 320, 240], field: [512, 1376, 256, 512], cue: [768, 1856, 640, 32], tags: [1408, 1856, 640, 32],
    one: [0, 1888, 384, 128], two: [384, 1888, 512, 128], rack: [1920, 1888, 128, 128], hockey: [0, 2112, 256, 128], pad: [256, 2112, 128, 128], stool: [384, 2112, 128, 128], net: [512, 2112, 128, 128], grille: [640, 2112, 128, 128], coin: [768, 2112, 128, 128], polish: [1536, 2112, 256, 128], locker: [1792, 2112, 128, 128], clock: [1920, 2112, 128, 128],
    plain: [0, 2240, 64, 64], metal: [64, 2240, 64, 64], chrome: [128, 2240, 64, 64], gloss: [192, 2240, 64, 64], matt: [256, 2240, 64, 64], wood: [320, 2240, 512, 64], tape: [832, 2240, 128, 64], weave: [960, 2240, 64, 64], money: [1024, 2240, 128, 64], label: [1152, 2240, 128, 64], drawer: [1280, 2240, 128, 64], brass: [1408, 2240, 64, 64], glass: [1472, 2240, 64, 64], spines: [1536, 2240, 512, 64],
    /* where the borrowed signs left room */ tools: [1290, 3866, 480, 224], menu: [1800, 3720, 240, 370],
  },
} as const satisfies Record<string, Record<string, Cell>>;
/** Sheets other maps use, of which this one wants a little. Copies of them are on ours: how big theirs is, and where it went. */
export const BORROWED = { books: { from: [2048, 2048], to: [0, 1376, 512, 512] }, signs: { from: [2048, 1792], to: [0, 2304, 2048, 1792] } } as const satisfies Partial<Record<string, { from: readonly [number, number]; to: Cell }>>;
