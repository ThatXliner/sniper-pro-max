import { at as file } from "../engine/files";
import { gunFor, gunKey, SHARED } from "../engine/keys";
import { rifleOf, type Loadout } from "../game/config";
import { MAPS } from "../world/build";
import { button, h } from "./dom";

/** Every map as a poster. `tools/posters.ts` takes the pictures. */
export function posters(now: string, set: (id: string) => void) {
  const f = h("fieldset", "maps", "<legend>Map</legend>"), row = h("div", "posters");
  for (const m of MAPS) { const b = button(m.id === now ? "on" : "", `<img src="${file(`/ui/map-${m.id}.webp`)}" alt="" draggable="false"/><b>${m.name}</b>`, () => set(m.id)); b.setAttribute("aria-pressed", String(m.id === now)); row.append(b); }
  f.append(row, h("p", "", MAPS.find((m) => m.id === now)?.blurb ?? "")); return f;
}
/** All the guns along the bottom, one place for each key. The last place is for every silly gun, and pressing it again moves to the next. */
export function rack(all: Loadout[], now: number, set: (i: number) => void) {
  const n = h("nav", "rack"), silly = all.length - SHARED; n.ariaLabel = "Guns";
  all.slice(0, SHARED + 1).forEach((_, key) => { const last = key === SHARED, i = last ? Math.max(now, key) : key, l = all[i]!, b = button(i === now ? "on" : "", `<kbd>${gunKey(i)}</kbd>${last && silly > 1 ? `<i>${i - SHARED + 1}/${silly}</i>` : ""}<img src="${file(`/ui/${l.rifle}.webp`)}" alt="" draggable="false"/><b>${rifleOf(l).name}</b>`, () => set(gunFor(key, now, all.length))); b.setAttribute("aria-pressed", String(i === now)); n.append(b); }); return n;
}
