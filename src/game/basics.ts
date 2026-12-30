import type { Answers, Settings } from "./config";
import { PRESETS } from "./presets";

/*
 * The two questions asked before a new player's first go at The basics. Each answer drops lessons they'd already know from other games.
 * Dive, ledge and window are this game's own, so no answer drops them.
 */

/** The basics' lessons, in the order they play. */
export const BASICS: readonly string[] = PRESETS.find((p) => p.id === "basics")!.lessons;

/** The lessons these answers skip. */
export function skipped(a: Answers): Set<string> {
  const out = new Set<string>();
  if (a.shooter !== "never") out.add("sprint");
  if (a.shooter === "lots") out.add("scope");
  if (a.moves === "yes") { out.add("slide"); out.add("hop"); }
  return out;
}

/** The basics still to play: neither done nor skipped by your answers. Empty means The basics are done. */
export function basicsLeft(s: Pick<Settings, "lessons" | "basics">): string[] {
  const done = new Set(s.lessons), skip = s.basics ? skipped(s.basics) : new Set<string>();
  return BASICS.filter((id) => !done.has(id) && !skip.has(id));
}

