import { CAST, DIFFICULTY, LEVELS, type Difficulty } from "../game/config";
import { button, h } from "./dom";

/** The ⓘ by the bots' level picker. It opens a card saying who each level plays like. */
function lineupMark() {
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

/** How good the bots are, easiest to hardest, as a slider with a stop for each level. `mine` is the level that matches your rank. It redraws itself, since drawing the page again would let go of a drag. */
export function levelPicker(title: string, cur: Difficulty, mine: Difficulty | null, set: (d: Difficulty) => void) {
  const f = h("fieldset", "choice levels", `<legend>${title}</legend>`), names = h("div", "stops"), note = h("p"), last = LEVELS.length - 1;
  const bar = Object.assign(document.createElement("input"), { type: "range", min: "0", max: String(last), step: "1", value: String(LEVELS.indexOf(cur)), ariaLabel: title });
  const paint = () => { const d = DIFFICULTY[cur], at = LEVELS.indexOf(cur); bar.value = String(at); bar.style.setProperty("--p", String(at / last)); bar.ariaValueText = d.name; note.textContent = d.blurb; [...names.children].forEach((n, i) => n.classList.toggle("on", i === at)); };
  const go = (d: Difficulty) => { if (d === cur) return; cur = d; paint(); set(d); };
  // the slider itself is what the keyboard and a screen reader use, so the names are only there to click
  for (const d of LEVELS) { const b = button(d === mine ? "mine" : "", `${DIFFICULTY[d].name}${d === mine ? "<em>your rank</em>" : ""}`, () => go(d)); b.tabIndex = -1; b.ariaHidden = "true"; names.append(b); }
  bar.oninput = () => go(LEVELS[+bar.value]!); f.querySelector("legend")!.append(lineupMark()); f.append(bar, names, note); paint(); return f;
}
