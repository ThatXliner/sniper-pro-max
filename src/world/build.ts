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

/** Stands for the shape of a map, so whatever was made between its walls can tell when they've moved. */
export function stamp({ soup: { pos, solid } }: Kit) { let h = pos.length; for (let i = 0; i < pos.length; i++) h = Math.imul(h ^ Math.round(pos[i]! * 100), 0x01000193); for (const s of solid) h = Math.imul(h ^ s, 0x01000193); return h >>> 0; }

export function buildKit(def: MapDef): Kit {
  const k = new Kit();
  def.build(k);
  return k;
}
