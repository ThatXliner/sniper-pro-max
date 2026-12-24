import { Kit, type MapDef } from "./kit";
import { annex } from "./maps/annex";
import { dunes } from "./maps/dunes";
import { freighter } from "./maps/freighter";
import { rooftops } from "./maps/rooftops";
import { souk } from "./maps/souk";
import { quarry } from "./maps/quarry";

/** New maps go at the end, because room codes count on the order. */
export const MAPS: MapDef[] = [souk, annex, quarry, rooftops, freighter, dunes];
export const mapById = (id: string) => MAPS.find((m) => m.id === id) ?? MAPS[0]!;

export function buildKit(def: MapDef): Kit {
  const k = new Kit();
  def.build(k);
  return k;
}
