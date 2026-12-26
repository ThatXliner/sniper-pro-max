import { pick } from "../tools/pick";

/** The six maps the game started with. Whole matches, random walks, long reels and rounds fired between every pair of posts are played on these alone, because they take seconds a map and what they test is the game. `tools/mapcheck.ts` plays the other maps, whenever one is made or changed, and `maps.test.ts` checks the shape of them all. */
export const MAPS = await pick("souk,annex,quarry,rooftops,freighter,dunes");
