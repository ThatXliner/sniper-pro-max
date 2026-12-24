import { characterOf } from "./characters";
import { KNIVES, fitted, partsOf, rifleOf, tuned, type Fitted, type Knife, type Loadout, type Rifle, type Settings, type Tool } from "./config";

/** What you carry for one life. It's a copy, so nothing you change in a menu reaches it until you next spawn. */
export interface Outfit { /** with its parts and tuning on */ gun: Rifle; parts: Fitted; paint: number; knife: Knife; nade: Loadout["nade"]; tool: Tool }
/** In an open live game everyone's rifles are stock, apart from their parts. */
export const stockOnly = (s: Pick<Settings, "mode" | "room">) => s.mode === "duel" || (s.mode === "live" && s.room === "open");
/** A loadout's rifle with its parts and tuning applied. */
export const built = (s: Settings, l: Loadout): Rifle => { const r = rifleOf(l); return tuned(fitted(r, l.parts), stockOnly(s) ? {} : s.tunes[r.id]); };
export const picked = (s: Settings): Loadout => s.loadouts[s.pick] ?? s.loadouts[0]!;
export function outfit(s: Settings): Outfit {
  const l = picked(s), r = rifleOf(l); return { gun: built(s, l), parts: Object.fromEntries(partsOf(l.parts).map((p) => [p.slot, p.id])), paint: s.paints[r.id] ?? r.paint, knife: KNIVES.find((k) => k.id === l.knife) ?? KNIVES[0]!, nade: l.nade, tool: s.tool };
}
/** What `next` is called beside what you carry now, and whether it's any different. */
export function compare(now: Outfit, next: Outfit) {
  const { tool: a, ...had } = now, { tool: b, ...gets } = next, edited = JSON.stringify(had) !== JSON.stringify(gets);
  return { changed: edited || a !== b, name: `${next.gun.name}${edited && had.gun.id === gets.gun.id ? " with your changes" : ""}${a !== b ? `, as ${characterOf(b).name}` : ""}` };
}
