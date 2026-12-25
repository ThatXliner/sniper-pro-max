import { characterOf } from "./characters";
import { KNIVES, SIDEARMS, fitted, partsFor, plain, rifleOf, saveSettings, tuned, type Fitted, type Knife, type Loadout, type Rifle, type Settings, type Tool } from "./config";

export interface Carried { /** with its parts and tuning on */ gun: Rifle; parts: Fitted; paint: number }
/** What you carry for one life. It's a copy, so nothing you change in a menu reaches it until you next spawn. */
export interface Outfit { /** by slot */ guns: [Carried, Carried]; knife: Knife; nade: Loadout["nade"]; tool: Tool }
/** In an open live game everyone's guns are stock, apart from their parts. */
export const stockOnly = (s: Pick<Settings, "mode" | "room">) => s.mode === "duel" || (s.mode === "live" && s.room === "open");
/** A loadout's gun with its parts and tuning applied. */
export const built = (s: Settings, l: Loadout): Rifle => { const r = rifleOf(l); return tuned(fitted(r, l.parts), stockOnly(s) ? {} : s.tunes[r.id]); };
export const picked = (s: Settings): Loadout => s.loadouts[s.pick] ?? s.loadouts[0]!;
/** Puts a rifle in slot 1. */
export function takeFirst(s: Settings, i: number) { if (!s.loadouts[i]) return; s.pick = i; saveSettings(s); }
/** Puts a sidearm in slot 2. */
export function takeSecond(s: Settings, id: string) { if (!SIDEARMS.some((r) => r.id === id)) return; s.second = id; saveSettings(s); }
export function outfit(s: Settings): Outfit {
  const l = picked(s), carried = (q: Loadout): Carried => { const r = rifleOf(q); return { gun: built(s, q), parts: Object.fromEntries(partsFor(r, q.parts).map((p) => [p.slot, p.id])), paint: s.paints[r.id] ?? r.paint }; };
  return { guns: [carried(l), carried(plain(s.second))], knife: KNIVES.find((k) => k.id === l.knife) ?? KNIVES[0]!, nade: l.nade, tool: s.tool };
}
/** What `next` is called beside what you carry now, and whether it's any different. The second gun is only named when it changes. */
export function compare(now: Outfit, next: Outfit) {
  const { tool: a, ...had } = now, { tool: b, ...gets } = next, differ = (x: unknown, y: unknown) => JSON.stringify(x) !== JSON.stringify(y), [first, second] = gets.guns, edited = differ(had, gets), same = gets.guns.every((c, i) => c.gun.id === had.guns[i]!.gun.id);
  return { changed: edited || a !== b, name: `${first.gun.name}${differ(had.guns[1], second) ? ` and ${second.gun.name}` : ""}${edited && same ? " with your changes" : ""}${a !== b ? `, as ${characterOf(b).name}` : ""}` };
}
