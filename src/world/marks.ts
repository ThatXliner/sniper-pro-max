/** Where everything that gets painted, cracked or dripped on a wall sits on its sheet: x, y, width, height in pixels from the top left, then its real width in metres. `tools/wear.ts` draws them. */
type Cells = Record<string, readonly [x: number, y: number, w: number, h: number, metres: number]>;
export const MARK_SHEET = 2048;

/** The `wear` sheet. Cells marked white take whatever colour they're given. */
export const MARKS = {
  // plaster off the brick
  flakeA: [0, 0, 512, 512, 2], flakeB: [512, 0, 768, 512, 3], flakeC: [1280, 0, 256, 512, 1], flakeLow: [1536, 0, 512, 256, 2],
  /** soft cloud, for paint the sun has got at. White */ blotch: [1536, 256, 512, 256, 4],
  // white
  crackA: [0, 512, 512, 512, 2.4], crackB: [512, 512, 256, 512, 1.2], crackC: [768, 512, 512, 256, 2.4], crackD: [768, 768, 512, 256, 2.2],
  streakA: [1280, 512, 256, 512, 1.1], streakB: [1536, 512, 256, 512, 1.1], streakC: [1792, 512, 256, 512, 1.1],
  // strips that join up with themselves end to end. White
  /** thickest along its bottom */ grime: [0, 1024, 2048, 192, 6], /** thickest along its top */ runoff: [0, 1216, 2048, 192, 6], /** a coat of paint, ragged along its top */ coat: [0, 1408, 2048, 128, 6],
  // fat letters in colours of their own
  snorp: [0, 1536, 512, 256, 2.6], bloof: [512, 1536, 512, 256, 2.6], gumbo: [1024, 1536, 512, 256, 2.6], wobble: [1536, 1536, 512, 256, 2.6],
  // one line, one colour. White
  skronk: [0, 1792, 256, 128, 1.3], mubble: [256, 1792, 256, 128, 1.3], ziplo: [512, 1792, 256, 128, 1.2], toof: [768, 1792, 256, 128, 1.1], glorp: [1024, 1792, 256, 128, 1.2], bopsy: [1280, 1792, 256, 128, 1.2], plumo: [1536, 1792, 256, 128, 1.2], kwib: [1792, 1792, 256, 128, 1.1],
  yolpo: [0, 1920, 256, 128, 1.2], frint: [256, 1920, 256, 128, 1.2], face: [512, 1920, 256, 128, 1.3], arrow: [768, 1920, 256, 128, 1.4], crown: [1024, 1920, 256, 128, 1.1], shroom: [1280, 1920, 256, 128, 1.3], snail: [1536, 1920, 256, 128, 1.3], cloud: [1792, 1920, 256, 128, 1.3],
} as const satisfies Cells;
export type MarkId = keyof typeof MARKS;

/** The `murals` sheet. */
export const MURALS = {
  /** a cat the size of a street, asleep with a town on its back */ cat: [0, 0, 2048, 720, 8.5],
  /** an octopus with its arms full */ octopus: [0, 720, 1024, 1328, 4.3],
  /** SOUP TOMORROW */ soup: [1024, 720, 1024, 664, 5],
  /** a chicken in running shoes, late for something */ chicken: [1024, 1384, 1024, 664, 5],
} as const satisfies Cells;
export type MuralId = keyof typeof MURALS;

/** The `books` sheet, which `tools/books.ts` paints. Spines fill its left side: a column for each binding, and four rows of it from well kept to falling apart. Each is as wide as its cell whatever the book's thickness. */
export const SPINE = { w: 128, h: 512, worn: 4 } as const;
/** One binding per column. The first eleven are leather or carry a title; what a binding has on it says where it belongs. */
export const BINDINGS = ["redLabel", "twoLabels", "blind", "ornate", "titled", "upright", "paperLabel", "greenLabel", "vellum", "banded", "faded", "ledger", "bare", "printed"] as const;
/** The rest of the sheet, as x, y, width, height in pixels. */
export const BOOK_PARTS = {
  // a closed book from above, spine at the bottom
  topA: [1792, 0, 128, 256], topB: [1920, 0, 128, 256], topC: [1792, 256, 128, 256], topD: [1920, 256, 128, 256],
  /** the board, spine at the left */ cover: [1792, 512, 256, 512],
  // the edge of the pages, for a book put back the wrong way round
  edgeA: [1792, 1024, 128, 512], edgeB: [1920, 1024, 128, 512],
  slipA: [1792, 1536, 64, 128], slipB: [1856, 1536, 64, 128], ribbon: [1920, 1536, 64, 128], ticket: [1984, 1536, 64, 128],
  // little cards for the front of a shelf
  cardA: [1792, 1664, 128, 64], cardB: [1920, 1664, 128, 64], cardC: [1792, 1728, 128, 64], cardD: [1920, 1728, 128, 64],
  /** marbled paper, for the side of a half-bound book */ marbled: [1792, 1792, 256, 256],
} as const satisfies Record<string, readonly [x: number, y: number, w: number, h: number]>;
export type BookPart = keyof typeof BOOK_PARTS;
