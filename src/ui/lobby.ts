import { at as file } from "../engine/files";
import { rifleOf, type Loadout } from "../game/config";
import { MAPS } from "../world/build";
import { button, h } from "./dom";

/** Every map as a poster. `tools/posters.ts` takes the pictures. */
export function posters(now: string, set: (id: string) => void) {
  const f = h("fieldset", "maps", "<legend>Map</legend>"), row = h("div", "posters");
  for (const m of MAPS) { const b = button(m.id === now ? "on" : "", `<img src="${file(`/ui/map-${m.id}.webp`)}" alt="" draggable="false"/><b>${m.name}</b>`, () => set(m.id)); b.setAttribute("aria-pressed", String(m.id === now)); row.append(b); }
  f.append(row, h("p", "", MAPS.find((m) => m.id === now)?.blurb ?? "")); return f;
}
/** Which gun a number key picks, or -1. The tenth is on 0. */
export const KEYS = "1234567890";
export const gunOn = (key: string, guns: number) => { const i = key.length === 1 ? KEYS.indexOf(key) : -1; return i < guns ? i : -1; };
/** All the guns along the bottom, on the number keys. */
export function rack(all: Loadout[], now: number, set: (i: number) => void) {
  const n = h("nav", "rack"); n.ariaLabel = "Guns";
  all.forEach((l, i) => { const b = button(i === now ? "on" : "", `<kbd>${KEYS[i]}</kbd><img src="${file(`/ui/${l.rifle}.webp`)}" alt="" draggable="false"/><b>${rifleOf(l).name}</b>`, () => set(i)); b.setAttribute("aria-pressed", String(i === now)); n.append(b); }); return n;
}
