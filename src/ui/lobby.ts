import { at as file } from "../engine/files";
import { gunKey } from "../engine/keys";
import { rifleOf, type Loadout } from "../game/config";
import { CATALOGUE, cardOf } from "../world/catalogue";
import { button, h } from "./dom";

/** Every map as a poster. `tools/posters.ts` takes the pictures. */
export function posters(now: string, set: (id: string) => void) {
  const f = h("fieldset", "maps", "<legend>Map</legend>"), row = h("div", "posters");
  for (const m of CATALOGUE) { const b = button(m.id === now ? "on" : "", `<img src="${file(`/ui/map-${m.id}.webp`)}" alt="" draggable="false"/><b>${m.name}</b>`, () => set(m.id)); b.setAttribute("aria-pressed", String(m.id === now)); row.append(b); }
  f.append(row, h("p", "", cardOf(now)?.blurb ?? "")); return f;
}
/** All the guns along the bottom, one place for each key. */
export function rack(all: Loadout[], now: number, set: (i: number) => void) {
  const n = h("nav", "rack"); n.ariaLabel = "Guns";
  all.forEach((l, i) => { const b = button(i === now ? "on" : "", `<kbd>${gunKey(i)}</kbd><img src="${file(`/ui/${l.rifle}.webp`)}" alt="" draggable="false"/><b>${rifleOf(l).name}</b>`, () => set(i)); b.setAttribute("aria-pressed", String(i === now)); n.append(b); }); return n;
}
