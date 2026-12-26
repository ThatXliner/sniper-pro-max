import { at as file } from "../engine/files";
import { gunKey } from "../engine/keys";
import { rifleOf, type Loadout } from "../game/config";
import { button, h } from "./dom";

/** All the guns along the bottom, one place for each key. */
export function rack(all: Loadout[], now: number, set: (i: number) => void) {
  const n = h("nav", "rack"); n.ariaLabel = "Guns";
  all.forEach((l, i) => { const b = button(i === now ? "on" : "", `<kbd>${gunKey(i)}</kbd><img src="${file(`/ui/${l.rifle}.webp`)}" alt="" draggable="false"/><b>${rifleOf(l).name}</b>`, () => set(i)); b.setAttribute("aria-pressed", String(i === now)); n.append(b); }); return n;
}
