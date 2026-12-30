import { CAST, DIFFICULTY, LEVELS, type Difficulty } from "../game/config";
import { button, h } from "./dom";
import { heatBar, heatColour } from "./heat";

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
  const f = h("fieldset", "choice levels", `<legend>${title}</legend>`), row = h("div", "heat"), names = h("div", "stops"), note = h("p"), last = LEVELS.length - 1, place = () => LEVELS.indexOf(cur);
  // the slider you hold is real but unseen, and moves freely so that the drawn one can follow your hand between stops
  const bar = Object.assign(document.createElement("input"), { type: "range", min: "0", max: String(last), step: "0.01", value: String(place()), ariaLabel: title }), heat = heatBar(place(), mine ? LEVELS.indexOf(mine) : -1);
  const paint = () => { const d = DIFFICULTY[cur], at = place(); bar.ariaValueText = d.name; note.textContent = d.blurb; f.style.setProperty("--lv", heatColour(at)); f.dataset.level = cur; [...names.children].forEach((n, i) => n.classList.toggle("on", i === at)); };
  const pick = (i: number) => { const d = LEVELS[Math.min(last, Math.max(0, i))]!; if (d === cur) return; cur = d; paint(); set(d); };
  const settle = () => { bar.value = String(place()); heat.to(place(), false); }, go = (i: number) => { pick(i); settle(); };
  const KEYS: Record<string, () => number> = { ArrowRight: () => place() + 1, ArrowUp: () => place() + 1, PageUp: () => place() + 1, ArrowLeft: () => place() - 1, ArrowDown: () => place() - 1, PageDown: () => place() - 1, Home: () => 0, End: () => last };
  bar.onkeydown = (e) => { const to = KEYS[e.key]; if (to && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); heat.focus(true); go(to()); } }; bar.onpointerdown = () => heat.focus(false);
  bar.oninput = () => { heat.to(+bar.value, true); pick(Math.round(+bar.value)); }; bar.onchange = settle; bar.onfocus = () => heat.focus(bar.matches(":focus-visible")); bar.onblur = () => heat.focus(false);
  // the slider itself is what the keyboard and a screen reader use, so the names are only there to click
  LEVELS.forEach((d, i) => { const b = button(d === mine ? "mine" : "", `<span>${DIFFICULTY[d].name}</span>${d === mine ? "<em>your rank</em>" : ""}`, () => go(i)); b.tabIndex = -1; b.ariaHidden = "true"; names.append(b); });
  f.querySelector("legend")!.append(lineupMark()); row.append(heat.canvas, bar); f.append(row, names, note); paint(); return f;
}
