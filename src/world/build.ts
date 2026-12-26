import { SPACES } from "../engine/space";
import { cardOf } from "./catalogue";
import { Kit, type MapDef, type MapPlan } from "./kit";

const asked = new Map<string, Promise<MapDef>>();
/** Fetches a map: its plan, its line in the catalogue and its bots' jumps. Only the first time anybody asks. */
export function loadMap(id: string): Promise<MapDef> {
  let p = asked.get(id); if (p) return p;
  p = fetchMap(id); asked.set(id, p); /* a download that failed is worth another go */ p.catch(() => asked.delete(id)); return p;
}
async function fetchMap(id: string): Promise<MapDef> {
  const card = cardOf(id); if (!card) throw new Error(`There's no map called ${id}`);
  const [plan, links] = await Promise.all([card.load(), card.links?.()]), { sound } = plan.default;
  return { ...plan.default, name: card.name, blurb: card.blurb, size: card.size, sound: { ...sound, space: sound.space ?? SPACES[sound.bed] }, links: links?.default ?? null };
}

/** Stands for the shape of a map, so whatever was made between its walls can tell when they've moved. */
export function stamp({ soup: { pos, solid } }: Kit) { let h = pos.length; for (let i = 0; i < pos.length; i++) h = Math.imul(h ^ Math.round(pos[i]! * 100), 0x01000193); for (const s of solid) h = Math.imul(h ^ s, 0x01000193); return h >>> 0; }

export function buildKit(def: Pick<MapPlan, "build">): Kit {
  const k = new Kit();
  def.build(k);
  return k;
}
