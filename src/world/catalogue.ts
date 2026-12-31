import { baseOf, partsOf } from "../game/bases";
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
  { id: "showhome", name: "Show Home", blurb: "Two model homes, one quiet street, and a third house still on the crane. Wipe your feet.", size: "small", load: () => import("./maps/showhome"), links: () => import("./links/showhome.json") },
  { id: "shortstack", name: "Short Stack", blurb: "Boxes piled high and a carrier parked over the lot. Jump the lids, or leap through its load.", size: "small", load: () => import("./maps/shortstack"), links: () => import("./links/shortstack.json") },
  { id: "coldhalt", name: "Cold Halt", blurb: "Two trains snowed in at a country station. Go through them, over them, or wait for the bell.", size: "medium", load: () => import("./maps/coldhalt"), links: () => import("./links/coldhalt.json") },
  { id: "derrick", name: "Dry Hole", blurb: "A drilling rig that never found a drop. Climb it a floor at a time, and mind which way each one faces.", size: "small", load: () => import("./maps/derrick"), links: () => import("./links/derrick.json") },
  { id: "deepend", name: "Deep End", blurb: "Municipal baths, drained years ago. Mind the slope, the cubicles and the duck.", size: "small", load: () => import("./maps/deepend"), links: () => import("./links/deepend.json") },
  { id: "toppingout", name: "Topping Out", blurb: "Two towers, one drop. Take the bridge like a grown-up, or run the crane.", size: "medium", load: () => import("./maps/toppingout"), links: () => import("./links/toppingout.json") },
  { id: "staredown", name: "Stare Down", blurb: "Two monasteries, one long bridge, nothing underneath. Somebody has to blink first.", size: "large", load: () => import("./maps/staredown"), links: () => import("./links/staredown.json") },
  { id: "drawbridge", name: "Drawbridge", blurb: "A castle halfway through being taken. Hold the wall, or roll your own tower up to it.", size: "large", load: () => import("./maps/drawbridge"), links: () => import("./links/drawbridge.json") },
  { id: "hothouse", name: "Hothouse", blurb: "Snow outside, jungle inside, and a lot of glass. Nobody has told the gardener.", size: "small", load: () => import("./maps/hothouse"), links: () => import("./links/hothouse.json") },
  { id: "thinice", name: "Thin Ice", blurb: "A frost fair on a frozen canal, and a barge jammed right across it. Mind the hole.", size: "small", load: () => import("./maps/thinice"), links: () => import("./links/thinice.json") },
  { id: "nightcrane", name: "Night Crane", blurb: "Two cranes, one ship, and nobody unloading it. Run the boxes, or climb and look down on them.", size: "large", load: () => import("./maps/nightcrane"), links: () => import("./links/nightcrane.json") },
  { id: "evensong", name: "Evensong", blurb: "An abbey with no roof and one good bell. Run up the buttresses, or walk the nave and pray.", size: "medium", load: () => import("./maps/evensong"), links: () => import("./links/evensong.json") },
  { id: "tollroad", name: "Toll Road", blurb: "A bridge in the mist, half painted and nobody moving. The cables go all the way up.", size: "huge", load: () => import("./maps/tollroad"), links: () => import("./links/tollroad.json") },
  { id: "longwayround", name: "Long Way Round", blurb: "A desert town with one straight road round it, and everything interesting going on in the middle.", size: "large", load: () => import("./maps/longwayround"), links: () => import("./links/longwayround.json") },
  { id: "rustbelt", name: "Rust Belt", blurb: "A steel mill round one great furnace. Fight through the casting hall, or climb the belts to the top.", size: "large", load: () => import("./maps/rustbelt"), links: () => import("./links/rustbelt.json") },
  { id: "offseason", name: "Off Season", blurb: "A theme park with nobody in it. The coaster still goes somewhere, if you run.", size: "large", load: () => import("./maps/offseason"), links: () => import("./links/offseason.json") },
  { id: "firstlift", name: "First Lift", blurb: "Two lodges, one piste, and a chairlift stopped for good. The benches are close enough to jump.", size: "huge", load: () => import("./maps/firstlift"), links: () => import("./links/firstlift.json") },
  { id: "combine", name: "Combine", blurb: "Two farms, one brook, and a wind turbine each. Climb it, then walk out along the blade.", size: "huge", load: () => import("./maps/combine"), links: () => import("./links/combine.json") },
  { id: "boneyard", name: "Boneyard", blurb: "Where airliners go to be forgotten. Run the wings, the cabins or the stack.", size: "huge", load: () => import("./maps/boneyard"), links: () => import("./links/boneyard.json") },
  { id: "boxcanyon", name: "Box Canyon", blurb: "Two film crews, one stone bridge. Take the ledge, the caves, or the hats in between.", size: "huge", load: () => import("./maps/boxcanyon"), links: () => import("./links/boxcanyon.json") },
  { id: "bigear", name: "Big Ear", blurb: "It was built to hear whispers from other stars. You'll be louder. Over it, under it, or along the wires.", size: "huge", load: () => import("./maps/bigear"), links: () => import("./links/bigear.json") },
  { id: "closingdown", name: "Closing Down", blurb: "A mall that shut, and the tree that moved in. Shops below, skylights above, everything must go.", size: "large", load: () => import("./maps/closingdown"), links: () => import("./links/closingdown.json") },
  { id: "crossingguard", name: "Crossing Guard", blurb: "One long street downhill, a side each, and trams in the way. Look both ways.", size: "large", load: () => import("./maps/crossingguard"), links: () => import("./links/crossingguard.json") },
  { id: "curtaincall", name: "Curtain Call", blurb: "An opera house mid-opera. Boxes on one side, a cardboard sea on the other, a chandelier over all of it.", size: "small", load: () => import("./maps/curtaincall"), links: () => import("./links/curtaincall.json") },
  { id: "fairground", name: "Fair Enough", blurb: "Last night of the fair. Run the tent tops, hold the slide, mind the dodgems.", size: "small", load: () => import("./maps/fairground"), links: () => import("./links/fairground.json") },
  { id: "finalcall", name: "Final Call", blurb: "An airport before the first flight. Down the concourse, over the wing or through the bags.", size: "large", load: () => import("./maps/finalcall"), links: () => import("./links/finalcall.json") },
  { id: "forts", name: "Good Neighbours", blurb: "Two forts, one bridge, no sugar to lend. Take the roof, or the sewer.", size: "medium", load: () => import("./maps/forts"), links: () => import("./links/forts.json") },
  { id: "goatpath", name: "Goat Path", blurb: "White houses stacked from a windmill to a tiny harbour. The goats know the quick way.", size: "medium", load: () => import("./maps/goatpath"), links: () => import("./links/goatpath.json") },
  { id: "harvest", name: "Harvest", blurb: "Vines from the villa to the farm, cypresses in a line, and an aqueduct with bits missing.", size: "large", load: () => import("./maps/harvest"), links: () => import("./links/harvest.json") },
  { id: "lamproom", name: "Lamp Room", blurb: "One lighthouse, two stairs that never meet, and nowhere to go but the sea.", size: "small", load: () => import("./maps/lamproom"), links: () => import("./links/lamproom.json") },
  { id: "lastorders", name: "Last Orders", blurb: "An alley of bars nobody fits in, under a train nobody caught. Climb the signs.", size: "small", load: () => import("./maps/lastorders"), links: () => import("./links/lastorders.json") },
  { id: "overburden", name: "Overburden", blurb: "They dug a hole you could lose a town in, then parked a machine the size of one in the bottom.", size: "huge", load: () => import("./maps/overburden"), links: () => import("./links/overburden.json") },
  { id: "readingroom", name: "Quiet Please", blurb: "A domed library with the heavens hung under it. Run the shelves, mind the clockwork, whisper.", size: "small", load: () => import("./maps/readingroom"), links: () => import("./links/readingroom.json") },
  { id: "stacked", name: "Stacked", blurb: "A hill of painted houses, where the roof below you is the next street. Mind the cable cars.", size: "medium", load: () => import("./maps/stacked"), links: () => import("./links/stacked.json") },
  { id: "stockfish", name: "Stockfish", blurb: "The tide's out and the trawler isn't going anywhere. Cross over her, through her, or high above.", size: "huge", load: () => import("./maps/stockfish"), links: () => import("./links/stockfish.json") },
  { id: "viaduct", name: "Viaduct", blurb: "The train stopped halfway over the valley. Walk the rails, the arches, or the river below.", size: "huge", load: () => import("./maps/viaduct"), links: () => import("./links/viaduct.json") },
  { id: "lowtide", name: "Low Tide", blurb: "An airstrip on a horseshoe of sand, and a ship that missed it. Cross the lagoon while you can.", size: "huge", load: () => import("./maps/lowtide"), links: () => import("./links/lowtide.json") },
  { id: "highwater", name: "High Water", blurb: "The canal has come up into the square again. Keep to the boards, the boats or the roofs.", size: "medium", load: () => import("./maps/highwater"), links: () => import("./links/highwater.json") },
  { id: "spillway", name: "Spillway", blurb: "A dam in a dry year. Drive along it, walk through it, or jump down the giant steps to the river.", size: "large", load: () => import("./maps/spillway"), links: () => import("./links/spillway.json") },
  { id: "paperlanterns", name: "Paper Lanterns", blurb: "Festival night in the old quarter. Run the tiles, cut through the flats, mind the washing.", size: "medium", load: () => import("./maps/paperlanterns"), links: () => import("./links/paperlanterns.json") },
  { id: "greenstone", name: "Green Stone", blurb: "Two pyramids and the jungle that kept them. Run the trees, play the ball court, or go under it all.", size: "large", load: () => import("./maps/greenstone"), links: () => import("./links/greenstone.json") },
  { id: "blockparty", name: "Block Party", blurb: "Six blocks, one avenue, and a very large duck. Everybody went home but you.", size: "huge", load: () => import("./maps/blockparty"), links: () => import("./links/blockparty.json") },
];
/** The training yard. It's only for Training, so it isn't in the list you pick from, nor in room codes. */
export const YARD: Card = { id: "yard", name: "The Yard", blurb: "Where the Tutorial's lessons happen: a field, a wall to climb, an alley and a range, and nobody shooting back.", size: "small", load: () => import("./maps/yard"), links: () => import("./links/yard.json") };
/** What stands on Drawbridge's ground before there's a castle there. Only a run of zombies goes through them, so they aren't in the list you pick from either. */
const site = (id: string, blurb: string, load: Card["load"]): Card => ({ id, name: "Drawbridge", blurb, size: "large", load });
const EARLY: readonly Card[] = [
  site("drawbridge-camp", "A few tents round a fire.", () => import("./maps/drawbridge/campsite")),
  site("drawbridge-logs", "Logs across the front of the camp.", () => import("./maps/drawbridge/logs").then((m) => ({ default: m.front }))),
  site("drawbridge-ring", "Logs all the way round the tents.", () => import("./maps/drawbridge/logs").then((m) => ({ default: m.ring }))),
  site("drawbridge-fort", "A wall of logs round the tents.", () => import("./maps/drawbridge/fort")),
  site("drawbridge-front", "Stone across the front, logs behind.", () => import("./maps/drawbridge/walls").then((m) => ({ default: m.front }))),
  site("drawbridge-stone", "Stone all the way round, and nothing much in it.", () => import("./maps/drawbridge/walls").then((m) => ({ default: m.round }))),
  site("drawbridge-walls", "Stone all the way round.", () => import("./maps/drawbridge/walls")),
  site("drawbridge-outer", "A castle's walls with a camp inside.", () => import("./maps/drawbridge/rising").then((m) => ({ default: m.outer }))),
  site("drawbridge-towers", "A gatehouse, and towers at the corners.", () => import("./maps/drawbridge/rising").then((m) => ({ default: m.towers }))),
  site("drawbridge-moat", "Water all round.", () => import("./maps/drawbridge/rising").then((m) => ({ default: m.moated }))),
];
/** Any map by its id, the ones outside the list too. A place with ruins repaired is the same map with those built whole. */
export function cardOf(id: string): Card | undefined {
  const { map, ruins } = partsOf(id), card = [...CATALOGUE, YARD, ...EARLY].find((m) => m.id === map); if (!ruins.length) return card?.id === id ? card : undefined; if (!card || !baseOf(id)) return undefined;
  return { ...card, id, links: undefined, load: async () => { const { default: plan } = await card.load(); return { default: { ...plan, id, build: (k) => { k.mended = new Set(ruins); plan.build(k); } } }; } };
}
