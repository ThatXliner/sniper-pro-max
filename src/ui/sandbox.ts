import type { Tweak } from "../engine/keys";
import { FIELD, type SandboxSetup } from "../game/config";
import type { Game } from "../game/game";
import type { Sandbox } from "../game/sandbox";
import { button, h } from "./dom";

const icon = (inner: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
const MAN = '<svg viewBox="0 0 14 26" aria-hidden="true"><circle cx="7" cy="4" r="3.200"/><path d="M2 9.500q0-1.500 1.500-1.500h7q1.500 0 1.500 1.500v7h-2V26H7.700v-7.500H6.300V26H4v-9.500H2z"/></svg>';
/** Everything that can be switched in a sandbox, with a drawing and what it does. */
const SWITCHES: { id: "safe" | "ammo" | "stamina" | "power" | "speed" | "slow"; label: string; note: string; art: string }[] = [
  { id: "safe", label: "Can't die", note: "Shots still sting. That's all they do.", art: '<path d="M12 20 4.500 12.200a4.500 4.500 0 0 1 7.500-4.700 4.500 4.500 0 0 1 7.500 4.700z"/>' },
  { id: "ammo", label: "Endless ammo", note: "The magazine never runs down. Reload anyway if you like the sound.", art: '<path d="M4 20v-9q0-4.500 2-7 2 2.500 2 7v9zM10 20v-9q0-4.500 2-7 2 2.500 2 7v9zM16 20v-9q0-4.500 2-7 2 2.500 2 7v9zM4 16.500h4M10 16.500h4M16 16.500h4"/>' },
  { id: "stamina", label: "Endless stamina", note: "Slide, dive and double jump as often as you like.", art: '<circle cx="15.500" cy="4.500" r="1.900"/><path d="M13 8.500 9.500 12.500l4 3L11.500 21M13 8.500l3 3.200h3.500M13 8.500 8.500 8 6 11.500M8.500 16 4 17.500"/>' },
  { id: "power", label: "No cooldowns", note: "Your power and your grenades are always ready.", art: '<path d="M7 3.500h10M7 20.500h10M8.500 3.500c0 5 7 6 7 8.500s-7 3.500-7 8.500M15.500 3.500c0 5-7 6-7 8.500s7 3.500 7 8.500"/>' },
  { id: "speed", label: "Speed", note: "How fast you're going, and the best since you were last at the marker.", art: '<path d="M5 18a9 9 0 1 1 14 0M12 13.500l4.500-5M12 4v2M4 11.500l1.800.500M20 11.500l-1.800.500"/>' },
  { id: "slow", label: "Slow motion", note: "Everything at a third of the pace, you included.", art: '<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4.200l3 1.800M9.500 2.500h5M12 2.500v3"/>' },
];

/** One little person for each bot. Press the fourth and there are four. */
export function crowd(now: number, set: (n: number) => void, /** a key that does the same as None */ key = "") {
  const f = h("fieldset", "choice crowd", "<legend>Bots</legend>"), row = h("div", "men"), none = button(now ? "" : "on", `None${key}`, () => set(0)); none.setAttribute("aria-pressed", String(!now)); row.append(none);
  for (let n = 1; n <= FIELD; n++) { const b = button(n <= now ? "man on" : "man", MAN, () => set(n)); b.ariaLabel = `${n} ${n === 1 ? "bot" : "bots"}`; b.setAttribute("aria-pressed", String(n === now)); row.append(b); }
  f.append(row); return f;
}
/** What you'd stop for: the marker, and standing a bot somewhere. */
const TOOLS: { id: Tweak; label: string; art: string }[] = [
  { id: "return", label: "Back to the marker", art: '<ellipse cx="12" cy="18" rx="8.500" ry="3.200"/><path d="M12 3v11.500M7.800 10.500 12 14.700l4.200-4.200"/>' },
  { id: "spot", label: "Move the marker here", art: '<ellipse cx="12" cy="19" rx="7" ry="2.500"/><path d="M12 18.500c-3.800-4-5.500-6.700-5.500-9.500a5.500 5.500 0 0 1 11 0c0 2.800-1.700 5.500-5.500 9.500z"/><circle cx="12" cy="9" r="1.800"/>' },
  { id: "bot", label: "Put a bot where I look", art: '<path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5"/><circle cx="12" cy="8.200" r="2"/><path d="M8.800 17v-2.700q0-2 2-2h2.400q2 0 2 2V17"/>' },
];
/** The key that does the same thing without stopping, if it has one. */
export const cap = (game: Game, t: Tweak) => { const k = game.key(t); return k === "none" ? "" : `<kbd>${k}</kbd>`; };
/** Those, as buttons. `go` drops you straight back in, and one that can't be done says why instead. */
export function tools(game: Game, go: () => void) {
  const row = h("div", "tools"); for (const t of TOOLS) { const b = button("", `${icon(t.art)}<b role="status">${t.label}</b>${cap(game, t.id)}`, () => { const no = game.tweak(t.id); if (no) b.querySelector("b")!.textContent = no; else go(); }); row.append(b); } return row;
}
/** What can be switched, before you drop in or while it's paused. Slow motion only once you're in. `redo` saves and draws the screen again. */
export function switches(game: Game, set: SandboxSetup, box: Sandbox | null, redo: () => void) {
  const on = (id: (typeof SWITCHES)[number]["id"]) => (id === "slow" ? !!box?.slow : set[id]), flips = h("fieldset", "choice flips", "<legend>Switches</legend>"), row = h("div", "flip-row"), note = h("p");
  for (const s of SWITCHES) { if (s.id === "slow" && !box) continue; const b = button(on(s.id) ? "on" : "", `${icon(s.art)}<b>${s.label}</b>${s.id === "slow" ? cap(game, "slow") : ""}`, () => { if (s.id === "slow") box!.slow = !box!.slow; else set[s.id] = !set[s.id]; redo(); }); b.setAttribute("aria-pressed", String(on(s.id))); b.onpointerenter = b.onfocus = () => { note.textContent = s.note; }; row.append(b); }
  row.onpointerleave = () => { note.textContent = ""; }; flips.append(row, note); return flips;
}
/** What the corner of the screen says when you drop in. */
export const TIPS = ["To change the bots, the rules or the map, open the pause menu with <kbd>Esc</kbd>."];
