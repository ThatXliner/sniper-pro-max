import albedo from "./albedo.json";

export type Impact = "stone" | "wood" | "metal" | "cloth" | "sand" | "tile" | "ice";

/** How much of a gunshot a wall of it soaks up instead of sending back, from 0 for a mirror to 1 for none at all. Rooms of hard stuff ring long and bright; rooms of soft stuff ring less and duller. By what a round hits, then the surfaces that sound unlike the rest of their kind. See src/engine/space.ts */
const ABSORB: Record<Impact, number> = { metal: 0.04, ice: 0.04, tile: 0.08, stone: 0.15, wood: 0.5, sand: 0.75, cloth: 0.9 };
const ABSORB_OWN: Partial<Record<SurfaceId, number>> = {
  plaster: 0.35, clay: 0.35, ochre: 0.35, blue: 0.35, limewash: 0.35, rosePlaster: 0.35, flakedPlaster: 0.35, mud: 0.45,
  water: 0.05, sea: 0.05, river: 0.05, snow: 0.9, carpet: 0.95, thatch: 0.85, books: 0.85, siding: 0.45,
};

export interface Surface {
  /** texture set in public/tex */
  tex: keyof typeof albedo;
  /** metres covered by one texture repeat */
  tile: number;
  tint?: number;
  /** brightens a scan that is darker than the material should be */
  gain?: number;
  rough?: number;
  impact: Impact;
  /** metres of this material one unit of bullet power can cross */
  soft: number;
  emissive?: number;
  glow?: number;
  doubleSide?: boolean;
  /** outdoor walls collect dust near the ground */
  grime?: boolean;
  /** drifts of it: the scan's ripples give way to broad patches before they can be seen to repeat */
  dune?: boolean;
  /** gets wet in the rain and rusts. Higher is rustier; 0 is freshly painted */
  weathered?: number;
  /** faded, scuffed and dusty, from 0 for new to 1. For paint that has no scan of its own */
  worn?: number;
  /** open ground: a second lie of the scan breaks up the first, and both give way to broad patches far off, so no repeat shows. It needs a `deep` */
  land?: boolean;
  /** hills are made of it, so where it's steep the scan comes from the side. From 0 to 1, how far a cliff of it breaks into beds, stains and cracks. It needs a `deep` */
  slopes?: number;
  /** only the shape of a leaf is drawn. The mask is the scan's `arm` picture */
  leaf?: boolean;
  /** laid over a wall that's already there: paint, dirt and cracks. The mask is the scan's `arm` picture, and "relief" has a `nor` one too. It casts no shadow */
  decal?: "flat" | "relief";
  /** a sheet that takes the colour it's given in some places and not in others: its `arm` picture's red says how much. `Batch.fade` is how much light gets to each corner, and past 1 how much it gives off, for things with a light behind them */
  bound?: boolean; /** with no dust on it: for a bound surface that is in use */ clean?: boolean;
  /** metres from the top of the scan to the bottom of its cracks and joints. Its heights go where metal would in `arm`, so none of it can be metal, and a scan's first `deep` means packing it again. The eye sees them sink in up close. See src/engine/relief.ts */
  deep?: number;
  /** one even colour, with only a hint of the scan's bumps: sprayed paint, moulded rubber, glass */
  even?: boolean;
  /** too thin to cast a shadow */
  airy?: boolean;
}

/** How far up from its deepest crack to its highest bump the usual face of a scan lies. That face is where the triangles are, so feet and bullet marks sit on it. */
export const LEVEL = 0.6;

const def = <T extends Record<string, Surface>>(t: T) => t;

export const SURFACES = def({
  plaster: { tex: "plaster", tile: 2.6, tint: 0xe6f0ff, gain: 1.65, impact: "stone", soft: 0.12, grime: true },
  clay: { tex: "plaster", tile: 3.1, tint: 0xf0ecea, gain: 1.35, impact: "stone", soft: 0.12, grime: true },
  ochre: { tex: "ochre", tile: 2.4, tint: 0xf4f0ff, gain: 2.0, impact: "stone", soft: 0.12, grime: true },
  blue: { tex: "blue", tile: 2.2, tint: 0xfff6f0, gain: 1.3, impact: "stone", soft: 0.12, grime: true },
  sandstone: { tex: "sandstone", tile: 2.0, deep: 0.035, tint: 0xf4f6ff, gain: 1.25, impact: "stone", soft: 0.1, grime: true },
  blocks: { tex: "blocks", tile: 3.0, deep: 0.04, tint: 0xfff2e8, gain: 1.7, impact: "stone", soft: 0.1, grime: true },
  cobble: { tex: "cobble", tile: 2.4, deep: 0.045, tint: 0xfff0dc, gain: 1.15, impact: "stone", soft: 0.05 },
  gravel: { tex: "gravel", tile: 2.5, deep: 0.03, slopes: 0.5, tint: 0xe0ecff, gain: 1.4, impact: "sand", soft: 0.05 },
  wood: { tex: "wood", tile: 1.6, deep: 0.014, gain: 1.9, impact: "wood", soft: 0.5 },
  woodLight: { tex: "woodLight", tile: 1.6, deep: 0.012, tint: 0xf0f4ff, gain: 1.5, impact: "wood", soft: 0.5 },
  shutter: { tex: "shutter", tile: 1.8, impact: "metal", soft: 0.2 },
  corrugated: { tex: "corrugated", tile: 1.6, gain: 2.4, impact: "metal", soft: 0.3 },
  roof: { tex: "roof", tile: 1.8, deep: 0.05, impact: "tile", soft: 0.2 },
  floorTile: { tex: "floorTile", tile: 1.8, impact: "tile", soft: 0.1 },
  cloth: { tex: "cloth", tile: 0.7, impact: "cloth", soft: 5, doubleSide: true },
  concrete: { tex: "concrete", tile: 3.2, deep: 0.014, tint: 0xe2ecff, gain: 1.25, impact: "stone", soft: 0.1 },
  slab: { tex: "slab", tile: 3.0, deep: 0.007, gain: 1.35, rough: 0.5, impact: "stone", soft: 0.1 },
  whiteTile: { tex: "whiteTile", tile: 1.5, impact: "tile", soft: 0.12 },
  panel: { tex: "panel", tile: 2.4, gain: 1.6, impact: "metal", soft: 0.2 },
  enamel: { tex: "concrete", tile: 7, tint: 0xfffaf0, gain: 2.34, rough: 0.5, impact: "metal", soft: 0.2, worn: 0.8 },
  tread: { tex: "tread", tile: 1.0, tint: 0xd8e2f0, impact: "metal", soft: 0.2 },
  rubber: { tex: "rubber", tile: 2.0, gain: 2.6, impact: "tile", soft: 0.2 },
  granite: { tex: "granite", tile: 2.4, rough: 0.6, impact: "tile", soft: 0.1 },
  profile: { tex: "profile", tile: 1.6, deep: 0.03, gain: 1.9, impact: "metal", soft: 0.3 },
  water: { tex: "plaster", tile: 9, tint: 0x3f8f96, rough: 0.06, impact: "sand", soft: 0.05 },
  lampWarm: { tex: "plaster", tile: 1, impact: "metal", soft: 1, emissive: 0xffb469, glow: 9 },
  lampCool: { tex: "plaster", tile: 1, impact: "metal", soft: 1, emissive: 0xcfe6ff, glow: 7 },
  lampTeal: { tex: "plaster", tile: 1, impact: "metal", soft: 1, emissive: 0x3fe0d0, glow: 5 },
  lampAmber: { tex: "plaster", tile: 1, impact: "metal", soft: 1, emissive: 0xff9a3c, glow: 6 },
  // quarry
  marble: { tex: "marble", tile: 5, gain: 1.08, impact: "stone", soft: 0.08 },
  marbleRaw: { tex: "marbleRaw", tile: 5.5, tint: 0xd2e2ff, gain: 1.45, impact: "stone", soft: 0.08 },
  rubble: { tex: "rubble", tile: 3.2, deep: 0.03, slopes: 0.7, tint: 0xeef0ff, gain: 1.85, impact: "sand", soft: 0.05 },
  // Blue Hour
  oldBrick: { tex: "oldBrick", tile: 2.4, deep: 0.014, tint: 0xd8f0ff, gain: 2.5, impact: "stone", soft: 0.12, grime: true },
  tanBrick: { tex: "tanBrick", tile: 2.6, deep: 0.016, tint: 0xf4f0ff, gain: 1.5, impact: "stone", soft: 0.12, grime: true },
  sea: { tex: "plaster", tile: 260, tint: 0x4f7f96, rough: 0.2, impact: "sand", soft: 0.05 },
  limewash: { tex: "concrete", tile: 5.5, deep: 0.01, tint: 0xf6f2ff, gain: 2.3, impact: "stone", soft: 0.12, grime: true },
  rosePlaster: { tex: "rosePlaster", tile: 2.8, tint: 0xfff4f4, gain: 1.5, impact: "stone", soft: 0.12, grime: true },
  flakedPlaster: { tex: "flakedPlaster", tile: 3.0, deep: 0.02, tint: 0xf4f4ff, gain: 1.6, impact: "stone", soft: 0.12, grime: true },
  tarRoof: { tex: "tarRoof", tile: 2.6, deep: 0.014, tint: 0xf0f2ff, gain: 3.0, impact: "stone", soft: 0.05 },
  asphalt: { tex: "asphalt", tile: 3.2, deep: 0.05, tint: 0xf0f2ff, gain: 1.7, rough: 0.8, impact: "stone", soft: 0.05 },
  parquet: { tex: "parquet", tile: 1.7, gain: 1.2, rough: 0.8, impact: "wood", soft: 0.4 },
  terracotta: { tex: "terracotta", tile: 1.8, deep: 0.012, tint: 0xf0f4ff, gain: 3.2, impact: "tile", soft: 0.1 },
  zinc: { tex: "zinc", tile: 1.6, deep: 0.022, tint: 0xe4ecf8, gain: 1.5, impact: "metal", soft: 0.3 },
  signs: { tex: "signs", tile: 1, gain: 1.7, impact: "metal", soft: 0.3 },
  pane: { tex: "plaster", tile: 9, tint: 0x1c2430, rough: 0.07, impact: "tile", soft: 1 },
  winWarm: { tex: "plaster", tile: 1, impact: "tile", soft: 1, emissive: 0xffa04e, glow: 2.6 },
  winDim: { tex: "plaster", tile: 1, impact: "tile", soft: 1, emissive: 0xe0743a, glow: 0.9 },
  winBlue: { tex: "plaster", tile: 1, impact: "tile", soft: 1, emissive: 0x6f9cff, glow: 1.8 },
  neonRose: { tex: "plaster", tile: 1, impact: "tile", soft: 1, emissive: 0xff3f6c, glow: 8 },
  // Empty Quarter
  sand: { tex: "sand", tile: 4.2, deep: 0.02, slopes: 0.15, tint: 0xf9d8b0, gain: 2.1, rough: 2, impact: "sand", soft: 0.05, dune: true },
  grit: { tex: "grit", tile: 3.4, deep: 0.016, slopes: 0.6, tint: 0xf2f0f4, gain: 1.55, rough: 2, impact: "sand", soft: 0.05, dune: true },
  cracked: { tex: "cracked", tile: 3.2, deep: 0.05, slopes: 0.4, tint: 0xf4ecec, gain: 1.6, impact: "sand", soft: 0.05 },
  cliff: { tex: "cliff", tile: 4.6, deep: 0.16, slopes: 0.8, tint: 0xb6daff, gain: 3.5, impact: "stone", soft: 0.05 },
  butte: { tex: "cliff", tile: 95, tint: 0xc8d8ff, gain: 3.4, impact: "stone", soft: 0.05 },
  mud: { tex: "mud", tile: 2.8, deep: 0.03, slopes: 0.7, tint: 0xc6dfff, gain: 1.62, impact: "stone", soft: 0.12 },
  // freighter
  shipPaint: { tex: "shipPaint", tile: 3.4, gain: 11, impact: "metal", soft: 0.3, weathered: 0 },
  deckPaint: { tex: "plating", tile: 5.2, tint: 0xaee2ff, gain: 2.1, impact: "metal", soft: 0.1, weathered: 0 },
  plating: { tex: "plating", tile: 3.6, gain: 1.5, impact: "metal", soft: 0.1, weathered: 0.01 },
  stained: { tex: "stained", tile: 3.8, tint: 0xf0f4ff, gain: 1.15, impact: "metal", soft: 0.2, weathered: -0.1 },
  chequer: { tex: "tread", tile: 1.0, tint: 0xa8c4ff, gain: 1.6, impact: "metal", soft: 0.2, weathered: -0.02 },
  // Shift's wall, which no map is built from. Nothing goes through it: it has to be shot down
  ice: { tex: "plaster", tile: 1, impact: "ice", soft: 0.002 },
  // the outdoors, for src/world/parts
  leaves: { tex: "leaves", tile: 1, gain: 1.05, rough: 0.72, impact: "cloth", soft: 5, doubleSide: true, leaf: true },
  snow: { tex: "snow", tile: 3.6, deep: 0.04, slopes: 0, tint: 0xf6f9ff, gain: 2.05, rough: 1.1, impact: "sand", soft: 0.4, land: true },
  packIce: { tex: "marbleRaw", tile: 7, tint: 0xa9d4f4, gain: 1.7, rough: 0.3, impact: "tile", soft: 0.08 },
  grass: { tex: "grass", tile: 2.6, deep: 0.03, slopes: 0.35, tint: 0xc2ecd6, gain: 0.74, rough: 1.3, impact: "sand", soft: 0.05, land: true },
  meadow: { tex: "meadow", tile: 3.4, deep: 0.03, slopes: 0.35, tint: 0xd8ecf0, gain: 1.2, rough: 1.3, impact: "sand", soft: 0.05, land: true },
  leafLitter: { tex: "leafLitter", tile: 2.4, deep: 0.04, slopes: 0.2, tint: 0xeefcff, gain: 3, rough: 1.2, impact: "sand", soft: 0.05, land: true },
  needles: { tex: "needles", tile: 2.6, deep: 0.04, slopes: 0.2, tint: 0xe2ecff, gain: 1.15, rough: 1.3, impact: "sand", soft: 0.05, land: true },
  jungle: { tex: "jungle", tile: 3, deep: 0.04, slopes: 0.35, tint: 0xd6f2ff, gain: 4.2, rough: 1.2, impact: "sand", soft: 0.05, land: true },
  soil: { tex: "soil", tile: 2.8, deep: 0.03, slopes: 0.7, tint: 0xd8e4ff, gain: 1.6, rough: 1.3, impact: "sand", soft: 0.05, land: true },
  mossRock: { tex: "mossRock", tile: 3.4, deep: 0.13, slopes: 0.8, gain: 1.6, impact: "stone", soft: 0.05 },
  greyRock: { tex: "greyRock", tile: 4.4, deep: 0.13, slopes: 1, tint: 0xf4f6ff, gain: 1.35, impact: "stone", soft: 0.05 },
  massif: { tex: "greyRock", tile: 90, tint: 0xeef2ff, gain: 1.4, impact: "stone", soft: 0.05 },
  thatch: { tex: "thatch", tile: 1.8, deep: 0.06, tint: 0xf0d49a, gain: 4.4, rough: 1.3, impact: "cloth", soft: 1.2 },
  slate: { tex: "slate", tile: 2.2, deep: 0.025, gain: 1.15, impact: "tile", soft: 0.1 },
  rust: { tex: "rust", tile: 2.4, gain: 2, impact: "metal", soft: 0.2 },
  // boards nailed up as a wall, not a crate: they stop a round about as well as plaster does
  siding: { tex: "siding", tile: 2.4, deep: 0.03, gain: 11, impact: "wood", soft: 0.12 },
  rubbleWall: { tex: "rubbleWall", tile: 2.6, deep: 0.07, tint: 0xf4f6ff, gain: 1.45, impact: "stone", soft: 0.08 },
  castle: { tex: "castle", tile: 2.8, deep: 0.07, tint: 0xf2f6ff, gain: 1.6, impact: "stone", soft: 0.08 },
  carpet: { tex: "carpet", tile: 1.1, gain: 11, rough: 1.4, impact: "cloth", soft: 1 },
  tarmac: { tex: "tarmac", tile: 3.6, deep: 0.01, gain: 1.7, impact: "stone", soft: 0.05, land: true },
  bark: { tex: "bark", tile: 1.5, gain: 2.1, impact: "wood", soft: 0.4 },
  paint: { tex: "concrete", tile: 3, tint: 0xeef4ff, gain: 2.5, rough: 0.42, impact: "metal", soft: 0.2, even: true, worn: 1 },
  glass: { tex: "concrete", tile: 3, tint: 0x3a4854, gain: 0.55, rough: 0.12, impact: "tile", soft: 1, even: true },
  tyre: { tex: "concrete", tile: 0.7, tint: 0x565656, gain: 0.8, impact: "tile", soft: 0.2, even: true },
  river: { tex: "plaster", tile: 9, tint: 0x5f6c50, rough: 0.08, impact: "sand", soft: 0.05 },
  // what people and weather do to a wall, for src/world/parts/wear.ts
  wear: { tex: "wear", tile: 1, rough: 0.92, impact: "stone", soft: 0.12, decal: "relief" },
  murals: { tex: "murals", tile: 1, rough: 0.88, impact: "stone", soft: 0.12, decal: "flat" },
  // a light that says stop
  lampRed: { tex: "plaster", tile: 1, impact: "tile", soft: 1, emissive: 0xff2410, glow: 7 },
  // falling water, which only src/world/parts/falls.ts draws. See src/engine/falls.ts
  falls: { tex: "plaster", tile: 1, impact: "sand", soft: 5, airy: true },
  // the covers of lamps, and the glow and moths round them, which only src/world/parts/lamps.ts draws. See src/engine/lens.ts
  lens: { tex: "plaster", tile: 1, impact: "tile", soft: 1 },
  lampAir: { tex: "plaster", tile: 1, impact: "cloth", soft: 5, airy: true },
  // old books, for src/world/parts/books.ts
  books: { tex: "books", tile: 1, gain: 1.7, impact: "cloth", soft: 5, bound: true },
  // cans, bottles and the machines that sell them, for src/world/parts/drinks.ts
  drinks: { tex: "drinks", tile: 1, gain: 1.25, impact: "metal", soft: 0.4, bound: true },
  // everything painted that stands in the rooms of Block Party, for src/world/maps/blockparty/pieces.ts
  party: { tex: "party", tile: 1, gain: 1.15, impact: "wood", soft: 0.4, bound: true, clean: true },
  // its painted lettering, and the three of the murals it has
  partyink: { tex: "partyink", tile: 1, rough: 0.8, impact: "stone", soft: 0.12, decal: "flat" },
  // what the shops of Blue Hour sell and what is screwed to its walls, and the paint and shadows laid over both, for src/world/maps/rooftops/
  wares: { tex: "bluehour", tile: 1, gain: 1.15, impact: "wood", soft: 0.4, bound: true, clean: true },
  daubs: { tex: "bluehour", tile: 1, rough: 0.9, impact: "stone", soft: 0.12, decal: "flat" },
  // the posters in Last Orders, for src/world/maps/lastorders/rooms.ts
  bills: { tex: "bills", tile: 1, impact: "cloth", soft: 5, bound: true, clean: true },
});

export type SurfaceId = keyof typeof SURFACES;
export const SURFACE_IDS = Object.keys(SURFACES) as SurfaceId[];
export const surfaceOf = (id: SurfaceId): Surface => SURFACES[id];
export const absorbOf = (id: SurfaceId): number => ABSORB_OWN[id] ?? ABSORB[surfaceOf(id).impact];

/** Scans that carry their heights, whichever surface asked. */
export const RAISED = new Set<string>(SURFACE_IDS.filter((id) => surfaceOf(id).deep).map((id) => surfaceOf(id).tex));

const lin = (c: number) => ((c / 255) <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
export const hexLinear = (h: number): [number, number, number] => [lin((h >> 16) & 255), lin((h >> 8) & 255), lin(h & 255)];
export const surfaceAlbedo = (id: SurfaceId): [number, number, number] => {
  const s = surfaceOf(id);
  const a = albedo[s.tex] as number[];
  const t = hexLinear(s.tint ?? 0xffffff);
  const g = s.gain ?? 1;
  return [a[0]! * t[0] * g, a[1]! * t[1] * g, a[2]! * t[2] * g];
};
