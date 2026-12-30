/** Prints which files in public/ each map is made of, for the build (`vite.config.ts`): `{ files, maps }`, where a map is a list of places in `files`. The downloads page works from it. */
import { existsSync, readFileSync } from "node:fs";
import { CATALOGUE, YARD } from "../src/world/catalogue";
import { buildKit } from "../src/world/build";
import { needsOf, type Needs } from "../src/world/needs";
import { SURFACES, type SurfaceId } from "../src/world/surfaces";
import { SCORES } from "../src/engine/music";

/** What every map is drawn with whatever it's built of: guns, clothes, sparks, and the sheets a map's own things are mixed from. */
const ALWAYS: SurfaceId[] = ["concrete", "cloth", "woodLight", "leaves", "books", "winWarm"];
const files: string[] = [], at = new Map<string, number>(), maps: Record<string, number[]> = {};
const place = (f: string) => { let i = at.get(f); if (i === undefined) { at.set(f, (i = files.length)); files.push(f); } return i; };
for (const card of [...CATALOGUE, YARD]) {
  const plan = (await card.load()).default, { sky, sound } = plan, meta = JSON.parse(readFileSync(`public/bake/${card.id}.json`, "utf8")) as { needs?: Needs };
  // one baked before the list was kept with the light has to be built to know
  const needs = meta.needs ?? needsOf(buildKit(plan));
  const pictures = new Set([...ALWAYS, ...needs.surfaces].map((id) => SURFACES[id].tex));
  const all = [`/bake/${card.id}.json`, `/bake/${card.id}.bin`, `/tex/${sky.hdr}.bin`, /* the first of its music, for playing offline */ SCORES[sound.music][0]!.url, /* the ripples on all water */ "/tex/water_nor.webp", ...[...pictures].flatMap((t) => ["diff", "nor", "arm"].map((k) => `/tex/${t}_${k}.webp`)), ...needs.props.map((p) => `/models/${p}.glb`)];
  maps[card.id] = all.filter((f) => existsSync(`public${f}`)).map(place);
}
console.log(JSON.stringify({ files, maps }));
