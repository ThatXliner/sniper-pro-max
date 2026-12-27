import { characterOf } from "./characters";
import { KNIVES, PISTOL, RIFLES, SIDEARMS, fitted, partsFor, plain, rifleOf, saveSettings, tuned, type Fitted, type Knife, type Loadout, type NadeSlot, type Rifle, type Settings, type Tool } from "./config";
import { allows, firstOf, ruled, type Rules } from "../net/rules";

export interface Carried { /** with its parts and tuning on */ gun: Rifle; parts: Fitted; paint: number }
/** What you carry for one life. It's a copy, so nothing you change in a menu reaches it until you next spawn. */
export interface Outfit {
  /** by slot */ guns: [Carried, Carried]; knife: Knife; /** null when the room lets nobody carry one */ nade: NadeSlot | null; smoke: boolean; tool: Tool;
  /** slots with nothing in them, a room having banned everything that could go there: the two guns, then the knife. A bare gun slot still holds a gun, which nothing ever takes out */ bare: [boolean, boolean, boolean];
}
/** Tuning is a sandbox toy. In every other mode a gun handles the same for everyone, apart from its parts. */
export const tunable = (s: Pick<Settings, "mode">) => s.mode === "sandbox";
/** A loadout's gun with its parts on, and its tuning where that counts. */
export const built = (s: Settings, l: Loadout): Rifle => { const r = rifleOf(l); return tuned(fitted(r, l.parts), tunable(s) ? s.tunes[r.id] : {}); };
export const picked = (s: Settings): Loadout => s.loadouts[s.pick] ?? s.loadouts[0]!;
/** Puts a rifle in slot 1. */
export function takeFirst(s: Settings, i: number) { if (!s.loadouts[i]) return; s.pick = i; saveSettings(s); }
/** Which loadouts the row of guns shows while you play, by index: the `most` you use most, most first, ties in loadout order. `now`, the one you'd come back with, is always among them. */
export function favourites(all: Loadout[], uses: (l: Loadout) => number, now: number, most = 10) {
  const top = all.map((l, i) => ({ i, n: uses(l) })).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, most).map((x) => x.i);
  if (all[now] && !top.includes(now)) top[top.length - 1] = now; return top;
}
/** Sideways mouse travel, in px, that moves the row's pick one card over. */
export const CARD_PX = 70;
/** Moves the pick `at` along `n` cards by `travel` px of sideways mouse, a card each `CARD_PX`, held at the ends. Returns the card and the travel still owed. */
export function snapAlong(at: number, n: number, travel: number): [at: number, travel: number] {
  const steps = Math.trunc(travel / CARD_PX), to = Math.min(n - 1, Math.max(0, at + steps)), left = travel - steps * CARD_PX;
  return [to, to !== at + steps || (to === 0 && left < 0) || (to === n - 1 && left > 0) ? 0 : left];
}
/** Puts a sidearm in slot 2. */
export function takeSecond(s: Settings, id: string) { if (!SIDEARMS.some((r) => r.id === id)) return; s.second = id; saveSettings(s); }
export function outfit(s: Settings, room?: Rules | null): Outfit {
  const l = picked(s), carried = (q: Loadout): Carried => { const r = rifleOf(q), gun = fitted(r, q.parts); return { gun: room ? ruled(gun, room, s.tunes[r.id]) : built(s, q), parts: Object.fromEntries(partsFor(r, q.parts).map((p) => [p.slot, p.id])), paint: s.paints[r.id] ?? r.paint }; };
  if (!room) return { guns: [carried(l), carried(plain(s.second))], knife: KNIVES.find((k) => k.id === l.knife) ?? KNIVES[0]!, nade: l.nade, smoke: true, tool: s.tool, bare: [false, false, false] };
  // what a room bans is swapped for the nearest thing it doesn't: the Intervention for a main gun, a pistol-ish for a second, and so on
  const main = allows(room, l.rifle) ? l.rifle : firstOf(room, [RIFLES[0]!.id, ...RIFLES.map((r) => r.id)]), second = allows(room, s.second) ? s.second : firstOf(room, SIDEARMS.map((r) => r.id)), knife = firstOf(room, [l.knife, ...KNIVES.map((k) => k.id)]);
  const mine: Loadout = { ...l, rifle: main ?? RIFLES[0]!.id, parts: main === l.rifle ? Object.fromEntries(Object.entries(l.parts).filter(([, id]) => allows(room, id))) : {}, knife: knife ?? KNIVES[0]!.id }, sec = plain(second ?? PISTOL.id);
  const nade = (allows(room, l.nade) ? l.nade : firstOf(room, ["frag", "impact", "stun", "drink"])) as NadeSlot | undefined, tool = allows(room, s.tool) ? s.tool : "none";
  return { guns: [carried(mine), carried(sec)], knife: KNIVES.find((k) => k.id === mine.knife)!, nade: nade ?? null, smoke: allows(room, "smoke"), tool, bare: [!main, !second, !knife] };
}
/** What `next` is called beside what you carry now, and whether it's any different. The second gun is only named when it changes. */
export function compare(now: Outfit, next: Outfit) {
  const { tool: a, ...had } = now, { tool: b, ...gets } = next, differ = (x: unknown, y: unknown) => JSON.stringify(x) !== JSON.stringify(y), [first, second] = gets.guns, edited = differ(had, gets), same = gets.guns.every((c, i) => c.gun.id === had.guns[i]!.gun.id);
  return { changed: edited || a !== b, name: `${first.gun.name}${differ(had.guns[1], second) ? ` and ${second.gun.name}` : ""}${edited && same ? " with your changes" : ""}${a !== b ? `, as ${characterOf(b).name}` : ""}` };
}
