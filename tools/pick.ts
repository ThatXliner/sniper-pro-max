import { loadMap } from "../src/world/build";
import { CATALOGUE } from "../src/world/catalogue";

/** The maps named on a command line, `souk` or `souk,dunes`, and every one when none is. Only those are loaded. */
export const pick = (names?: string) => Promise.all((names && names !== "all" ? names.split(",") : CATALOGUE.map((m) => m.id)).map(loadMap));
