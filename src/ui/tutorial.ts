import { GROUPS, LESSONS, type Tutorial } from "../game/tutorial";
import { button, h } from "./dom";

export interface Shelf {
  /** ids of the lessons you've done */ done: readonly string[];
  /** ids ticked to play together */ picked: ReadonlySet<string>;
  /** plays these, in gallery order */ play: (ids: string[]) => void;
  /** ticks or unticks one */ pick: (id: string) => void;
  /** unticks the lot, or ticks every one in `ids` */ set: (ids: string[]) => void;
}

/** The tutorial's gallery: a card for each lesson, on the Movement and Guns shelves. A card plays its lesson on its own; ticked ones play back to back. */
export function gallery(s: Shelf) {
  const d = h("section", "sheet gallery", "<h2>Tutorial</h2>"), done = new Set(s.done), n = s.picked.size;
  d.append(h("p", "lead", "Each lesson is one move or one trick, on a quiet yard where nothing shoots back. Click a card to play it, or tick a few and play them in one go."));
  for (const g of GROUPS) {
    const shelf = h("div", "shelf", `<h3>${g}</h3>`), cards = h("div", "cards");
    for (const l of LESSONS) {
      if (l.group !== g) continue;
      const on = s.picked.has(l.id), card = h("div", `lesson${on ? " on" : ""}${done.has(l.id) ? " done" : ""}`);
      const go = button("open", `<b>${l.name}${l.flow ? "<i>Flow</i>" : ""}</b><span>${l.blurb}</span>`, () => s.play([l.id]));
      const tick = button("tickbox", "", () => s.pick(l.id)); tick.setAttribute("aria-pressed", String(on)); tick.setAttribute("aria-label", `Add ${l.name} to the lessons to play`); tick.title = on ? "Take it out" : "Play it with others";
      card.append(go, tick); cards.append(card);
    }
    shelf.append(cards); d.append(shelf);
  }
  const bar = h("div", "together"), left = LESSONS.filter((l) => !done.has(l.id)).map((l) => l.id);
  if (n) bar.append(button("solid", n === 1 ? "Play 1 lesson" : `Play ${n} lessons`, () => s.play([...s.picked])), button("link", "Clear", () => s.set([])));
  else bar.append(h("span", "", "Tick cards to play several in a row."), button("link", "Tick all", () => s.set(LESSONS.map((l) => l.id))), ...(left.length && left.length < LESSONS.length ? [button("link", "Tick the ones left", () => s.set(left))] : []));
  d.append(bar);
  return d;
}

/** The tutorial while it's paused: skip the lesson you're on, start it again, or go back to the gallery. `go` carries on playing. `done` ticks the ones you've done. */
export function paused(t: Tutorial, done: readonly string[], go: () => void, more: () => void) {
  const d = h("div", "lessons"), acts = h("div", "acts"), l = t.lesson, many = t.run.length > 1;
  d.append(h("p", "now", t.over ? "That's the end of the run." : `${many ? `Lesson ${t.at + 1} of ${t.run.length}: ` : ""}<b>${l.name}</b>`));
  if (!t.over) acts.append(button("solid", t.at + 1 < t.run.length ? "Skip to the next" : "Skip it", () => { t.skip(); go(); }), button("link", "Start it again", () => { t.again(); go(); }));
  acts.append(button(t.over ? "solid" : "link", "Pick other lessons", more));
  d.append(acts);
  if (many) d.append(h("ol", "list", t.run.map((r, i) => `<li class="${i === t.at && !t.over ? "on" : ""} ${done.includes(r.id) ? "done" : ""}">${r.name}</li>`).join("")));
  return d;
}
