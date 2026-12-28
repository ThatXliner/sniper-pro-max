import { CAST, DIFFICULTY, LEVELS } from "../game/config";
import { h } from "./dom";

/** The ⓘ by the bots' level picker. It opens a card saying who each level plays like. */
export function lineupMark() {
  const b = h("button", "info", "i") as HTMLButtonElement; b.type = "button"; b.ariaLabel = "About the bots";
  b.onclick = (e) => { e.preventDefault(); open(); };
  return b;
}
function open() {
  const d = h("dialog", "sheet lineup", "<h2>The bots</h2>") as HTMLDialogElement, list = h("dl");
  for (const l of LEVELS) list.append(h("dt", "", DIFFICULTY[l].name), h("dd", "", CAST[l]));
  const shut = h("button", "shut", "Close") as HTMLButtonElement; shut.type = "button"; shut.onclick = () => d.close();
  d.append(list, h("p", "note", "Normal and Sharp get better as you level up, until level 30. Every bot has your body, view and recoil. Only their choices differ."), shut);
  // the menu has its own Escape, which would go back a page as well
  d.onkeydown = (e) => e.stopPropagation(); d.onclick = (e) => { if (e.target === d) d.close(); }; d.onclose = () => d.remove();
  document.body.append(d); d.showModal(); shut.focus({ preventScroll: true });
}
