import { basicsLeft, BASICS, skipped } from "../game/basics";
import { MOVES, saveSettings, SHOOTER, type Answers, type Settings } from "../game/config";
import { LESSONS } from "../game/tutorial";
import { button, h } from "./dom";

const SAY: { [K in keyof Answers]: { ask: string; picks: Record<Answers[K], string> } } = {
  shooter: { ask: "Played a shooter on PC before?", picks: { never: "Never", bit: "A bit", lots: "Lots" } },
  moves: { ask: "Played games with wall running and sliding?", picks: { no: "No", yes: "Yes" } },
};
const nameOf = (id: string) => LESSONS.find((l) => l.id === id)?.name ?? id;

/**
 * Starts The basics for a new player. The first time, two questions pick out lessons they'd know from other games and skip them; after that it plays what's left straight away.
 * `play` gets the lessons to play, in order. `online` is called instead once there's nothing left, skipped ones counting as done.
 */
export function askBasics(s: Settings, play: (lessonIds: string[]) => void, online: () => void) {
  if (s.basics) { const left = basicsLeft(s); if (left.length) play(left); else online(); return; }
  const a: Answers = { shooter: "bit", moves: "no" };
  const d = h("dialog", "sheet quiz", `<p class="kicker">Before your first lesson</p><h2>A couple of questions</h2>`) as HTMLDialogElement;
  const list = h("div", "steps"), go = button("cta", "", () => {
    s.basics = { ...a }; saveSettings(s); d.close();
    const left = basicsLeft(s); if (left.length) play(left); else online();
  });
  const paint = () => {
    const skip = skipped(a), n = basicsLeft({ lessons: s.lessons, basics: a }).length;
    list.innerHTML = BASICS.map((id) => `<i class="${skip.has(id) ? "skip" : s.lessons.includes(id) ? "done" : ""}">${nameOf(id)}</i>`).join("");
    list.setAttribute("aria-label", `Skipping ${skip.size ? [...skip].map(nameOf).join(", ") : "nothing"}`);
    go.textContent = n ? `Start ${n} lesson${n === 1 ? "" : "s"}` : "Play online";
  };
  const ask = <K extends keyof Answers>(k: K, all: readonly Answers[K][]) => {
    const q = h("fieldset", "q", `<legend>${SAY[k].ask}</legend>`), row = h("div", "ch");
    for (const v of all) {
      const b = button(v === a[k] ? "on" : "", SAY[k].picks[v], () => { a[k] = v; for (const o of row.children) { o.classList.toggle("on", o === b); o.setAttribute("aria-pressed", String(o === b)); } paint(); });
      b.setAttribute("aria-pressed", String(v === a[k])); row.append(b);
    }
    q.append(row); return q;
  };
  const yours = h("div", "q", "<b>Your lessons</b>"); yours.append(list);
  const acts = h("div", "acts"); acts.append(go, button("link", "Not now", () => d.close()));
  d.append(ask("shooter", SHOOTER), ask("moves", MOVES), yours, acts); paint();
  // the menu has its own Escape and Space, which would go back a page or start a match as well
  d.onkeydown = (e) => e.stopPropagation(); d.onclick = (e) => { if (e.target === d) d.close(); }; d.onclose = () => d.remove();
  document.body.append(d); d.showModal(); go.focus({ preventScroll: true });
}
