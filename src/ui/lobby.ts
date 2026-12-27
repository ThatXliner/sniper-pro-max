import { at as file } from "../engine/files";
import { gunKey } from "../engine/keys";
import { rifleOf, type Loadout } from "../game/config";
import { button, h } from "./dom";

/** The guns along the bottom, one place for each key: every one, or only those at `show`, in that order. */
export function rack(all: Loadout[], now: number, set: (i: number) => void, show = all.map((_, i) => i)) {
  const n = h("nav", "rack"); n.ariaLabel = "Guns";
  show.forEach((i, at) => { const l = all[i]!, b = button(i === now ? "on" : "", `<kbd>${gunKey(at)}</kbd><img src="${file(`/ui/${l.rifle}.webp`)}" alt="" draggable="false"/><b>${rifleOf(l).name}</b>`, () => set(i)); b.setAttribute("aria-pressed", String(i === now)); n.append(b); }); return n;
}
