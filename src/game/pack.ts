import { PARTS, SIDEARMS, partsFor, plain, rifleOf, takes, type Fitted, type NadeSlot, type Settings } from "./config";
import { picked } from "./outfit";

/** What you took into a run of zombies. It's what you've got until there's an armory to change it at. */
export interface Pack { rifle: string; second: string; knife: string; nade: NadeSlot; /** what's on each gun you've had in your hands, by gun */ on: Record<string, Fitted>; /** ids of the guns and attachments you came with, which are yours anyway */ own: string[] }
/** The set you'd start with just now. */
export const kitOf = (s: Settings): Pack => { const l = picked(s), parts = Object.fromEntries(partsFor(rifleOf(l), l.parts).map((p) => [p.slot, p.id])); return { rifle: l.rifle, second: s.second, knife: l.knife, nade: l.nade, on: { [l.rifle]: parts }, own: [l.rifle, s.second, ...Object.values(parts)] }; };
/** Your settings with that set in them, and the grapple everybody has in a run. */
export const carrying = (s: Settings, k: Pack): Settings => ({ ...s, tool: "grapple", second: k.second, pick: 0, loadouts: [{ ...plain(k.rifle), knife: k.knife, nade: k.nade, parts: k.on[k.rifle] ?? {} }] });
/** Puts an attachment on the gun in your hands, or takes it off if it's on there. */
export function attach(k: Pack, id: string): Pack {
  const p = PARTS.find((q) => q.id === id), on = { ...k.on[k.rifle] }; if (!p || !takes(rifleOf(plain(k.rifle)), p)) return k;
  if (on[p.slot] === id) delete on[p.slot]; else on[p.slot] = id; return { ...k, on: { ...k.on, [k.rifle]: on } };
}
/** The set with something you've just bought in use: a gun in your hands, or an attachment on the one that's there. */
export const using = (k: Pack, id: string): Pack => { const p = PARTS.find((q) => q.id === id); return p ? (k.on[k.rifle]?.[p.slot] === id ? k : attach(k, id)) : SIDEARMS.some((r) => r.id === id) ? { ...k, second: id } : { ...k, rifle: id }; };
/** What was read from storage, if it's a set there still is. */
export function soundKit(x: unknown): Pack | undefined {
  const k = x as Pack | undefined; if (!k || typeof k !== "object" || !k.on || typeof k.on !== "object" || !Array.isArray(k.own)) return undefined;
  return rifleOf(plain(k.rifle)).id === k.rifle && SIDEARMS.some((r) => r.id === k.second) && typeof k.knife === "string" && typeof k.nade === "string" ? { ...k, own: [...new Set([...k.own, /* what's in your hands is yours, however it got there */ k.rifle, k.second])] } : undefined;
}
