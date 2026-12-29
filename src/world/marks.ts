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

/** The `drinks` sheet, which `tools/drinks.ts` paints: labels, buttons, prices and everything else on a drinks machine. As x, y, width, height in pixels. */
export const DRINK_SHEET = 1024;
/** A label goes all the way round. The front of it is in the middle and what's in the drink is on the back. */
export const CANS = { nearMiss: [0, 0, 256, 160], flat: [256, 0, 256, 160], wet: [512, 0, 256, 160], beige: [768, 0, 256, 160], swamp: [0, 160, 256, 160], lag: [256, 160, 256, 160], camper: [512, 160, 256, 160], plum: [768, 160, 256, 160] } as const satisfies Record<string, DrinkCell>;
export const BOTTLES = { puddle: [0, 320, 256, 96], peril: [256, 320, 256, 96], yellow: [512, 320, 256, 96], tuesday: [768, 320, 256, 96] } as const satisfies Record<string, DrinkCell>;
export const DRINK_PARTS = {
  // lit from behind, over the window
  headA: [0, 416, 512, 128], headB: [512, 416, 512, 128], headC: [0, 544, 512, 128],
  advertA: [640, 544, 320, 256], advertB: [0, 672, 384, 256], coins: [512, 544, 128, 256],
  lid: [384, 672, 128, 128], base: [384, 800, 128, 128],
  outOfOrder: [512, 800, 192, 128], ateMyCoin: [704, 800, 128, 128], stickerA: [832, 800, 96, 64], stickerB: [928, 800, 96, 64], stickerC: [832, 864, 96, 64], stickerD: [928, 864, 96, 64],
  buttonLit: [960, 544, 64, 32], buttonSoldOut: [960, 576, 64, 32], buttonWorn: [960, 608, 64, 32], buttonDead: [960, 640, 64, 32],
  // these take the colour they're given
  plain: [960, 672, 32, 32], metal: [992, 672, 32, 32], gloss: [960, 704, 32, 32], matt: [992, 704, 32, 32], cap: [960, 736, 64, 64],
  // ten prices each, one under every column
  pricesA: [0, 940, 1024, 28], pricesB: [0, 968, 1024, 28], pricesC: [0, 996, 1024, 28],
} as const satisfies Record<string, DrinkCell>;
export type DrinkCell = readonly [x: number, y: number, w: number, h: number];
export type CanId = keyof typeof CANS;
export type BottleId = keyof typeof BOTTLES;
export type DrinkPart = keyof typeof DRINK_PARTS;

/** The `bills` sheet, which `tools/bills.ts` puts together: what's stuck to the walls of Last Orders. Rows of five, 5 by 7 each. */
export const BILL_SHEET = 2048;
export const BILLS = ["gig-tonight", "last-gig", "lost-cat", "lost-dog", "mime-act", "jazz", "free-hat", "twice-nightly", "no-singing", "karaoke", "last-train", "no-train", "cat-no", "found-cat", "count-twice", "count-dave", "not-even-dave", "especially-dave"] as const;
export type BillId = (typeof BILLS)[number];
export const billCell = (id: BillId): DrinkCell => { const i = BILLS.indexOf(id); return [(i % 5) * 409, Math.floor(i / 5) * 512, 350, 490]; };
