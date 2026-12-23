import { Kit, type MapDef } from "./kit";
import { annex } from "./maps/annex";
import { souk } from "./maps/souk";

export const MAPS: MapDef[] = [souk, annex];
export const mapById = (id: string) => MAPS.find((m) => m.id === id) ?? MAPS[0]!;

export function buildKit(def: MapDef): Kit {
  const k = new Kit();
  def.build(k);
  return k;
}
