import type { MapPlan } from "./kit";

/** How far it is from one end to the other, in words. */
export const SIZES = ["small", "medium", "large", "huge"] as const;
export type Size = (typeof SIZES)[number];
/** What the menu, the lobby and the server know about a map before anybody has asked for it. */
export interface Card {
  id: string; name: string; blurb: string; size: Size;
  /** its plan */ load: () => Promise<{ default: MapPlan }>;
  /** the ways round it that can't be walked, once `bun tools/links.ts` has found them. Bots walk everywhere without it */ links?: () => Promise<{ default: { cells: number; rows: number[][] } }>;
}
/** Every map, a line each. Nothing here may import a map outright, or the game would load all of them to show the menu. Room codes count on the order, so new maps go at the end. */
export const CATALOGUE: readonly Card[] = [
  { id: "souk", name: "Saffron Row", blurb: "One long market street, doors on both sides. Watch the arches.", size: "medium", load: () => import("./maps/souk"), links: () => import("./links/souk.json") },
  { id: "annex", name: "Night Shift", blurb: "Rooms off one long corridor, a metro platform, a cold yard.", size: "medium", load: () => import("./maps/annex"), links: () => import("./links/annex.json") },
  { id: "quarry", name: "White Noon", blurb: "A marble quarry in full sun. Long shots from the rims, close fights in the stone.", size: "medium", load: () => import("./maps/quarry"), links: () => import("./links/quarry.json") },
  { id: "rooftops", name: "Blue Hour", blurb: "Jump the roofs, cut through the flats, race the last light.", size: "medium", load: () => import("./maps/rooftops"), links: () => import("./links/rooftops.json") },
  { id: "freighter", name: "Dirty Weather", blurb: "Container canyons, an open hold, and a sea that wants you.", size: "medium", load: () => import("./maps/freighter"), links: () => import("./links/freighter.json") },
  { id: "dunes", name: "Empty Quarter", blurb: "A desert town between two dunes. Hold a roof, run the trench, or shoot over all of it.", size: "huge", load: () => import("./maps/dunes"), links: () => import("./links/dunes.json") },
  { id: "killhouse", name: "Plywood", blurb: "A training house with no ceilings, a range beside it, and one very large duck. The walls stop nothing.", size: "small", load: () => import("./maps/killhouse"), links: () => import("./links/killhouse.json") },
];
export const cardOf = (id: string) => CATALOGUE.find((m) => m.id === id);
