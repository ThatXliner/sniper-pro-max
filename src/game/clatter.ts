import { boltRate, STRIP } from "./acts";
import { clipFed, type Fitted, type Rifle, type Throw } from "./config";
import { boltTime, clacks } from "./manner";
import { BREAK, LEVER_UP, OUT, POUR, READY, SEAT, SHELLS, SHUT, THROWN, chambered, type Start } from "./reload";

/** How one sound of a gun being worked is played. */
export interface Clank { gain?: number; rate?: number; vary?: number; delay?: number }
export type Play = (cue: string, o?: Clank) => void;

/** What you hear through a musket's drill, by share of the reload. Each comes a little after its step begins, so picking up again part way plays it. */
const DRILL_CUES: [at: number, cue: string][] = [[0.07, "bite"], [0.16, "prime"], [0.245, "frizzen"], [0.29, "pour"], [0.43, "rod_out"], [0.51, "rod_ram"], [0.6, "rod_ram"], [0.725, "rod_out"], [0.81, "rod_home"], [0.885, "cock"]];
/** What you hear while a silly gun is stuffed, poured or lit, by share of the reload. */
const STUFF: Record<Throw["what"], [at: number, cue: string][]> = { potato: [[0.3, "potato_in"], [0.62, "hairspray"], [0.8, "igniter"]], paint: [[0.1, "lid_open"], [0.23, "paint_pour"], [0.66, "lid_close"]], firework: [[0.3, "rocket_in"], [0.66, "lighter"]] };
/** BBs run in this many times over a whole reload. */
const TRICKLE = 18;

/** The sounds a gun makes being worked by hand, from share `was` to share `t` of the bolt or the reload that follows a shot. Yours and everybody else's come from here, and only from what the gun and its fitted `parts` say, so they can't differ. `eject` is when a case leaves it, `start` how the reload began: a round still chambered, and BBs pouring stop once the gun is full. */
export function clatter(r: Rifle, parts: Fitted | undefined, kind: "bolt" | "reload", was: number, t: number, start: Start, play: Play, eject: () => void) {
  const at = (k: number) => was < k && t >= k, reload = kind === "reload", dur = reload ? r.reload : boltTime(r), o = { strip: clipFed(r, parts), warm: chambered(r, start.had) };
  if (kind === "bolt" && r.action === "bolt") { if (at(0.2)) play("bolt_open", { rate: boltRate(dur) }); if (at(0.42)) eject(); if (at(0.56)) play("bolt_close", { rate: boltRate(dur) }); }
  // a semi-auto .50 still throws a heavy bolt back and slams it home, so the gap after each shot is heard, not just felt
  else if (kind === "bolt" && clacks(r) && at(0.05)) { play("fifty_open", { gain: 0.55, rate: 1.25, vary: 0.03 }); play("fifty_close", { gain: 0.6, rate: 1.2, vary: 0.03, delay: 0.09 }); }
  if (r.action === "pump") {
    const racking = kind === "bolt" ? [0.24, 0.38, 0.66] : [0.62, 0.7, 0.77]; if (reload && SHELLS.some(at)) play("shell_in", { vary: 0.05 });
    if (at(racking[0]!)) play("pump_back"); if (at(racking[1]!) && !(reload && o.warm)) eject(); if (at(racking[2]!)) play("pump_fwd");
  }
  if (reload && r.action === "break") {
    const works = r.sound.works ?? "break"; if (at(BREAK.open)) play(`${works}_open`, { vary: 0.02 });
    for (const k of BREAK.out) if (at(k)) { play(`${works}_out`, { vary: 0.04 }); eject(); }
    for (const k of BREAK.in) if (at(k)) play(`${works}_in`, { vary: 0.04 }); if (at(BREAK.shut)) play(`${works}_close`, { vary: 0.02 });
  }
  if (r.action === "lever") { if (!reload) { if (at(0.08)) play("bb_open", { vary: 0.03 }); if (at(0.6)) play("bb_close", { vary: 0.03 }); } else { trickle(was, t, start.full, play); if (at(POUR[1] + 0.06)) play("bb_close", { gain: 0.7 }); } }
  if (!reload) return;
  if (r.flint) { for (const [k, cue] of DRILL_CUES) if (at(k)) play(cue, { vary: 0.03 }); }
  else if (r.throws) { for (const [k, cue] of STUFF[r.throws.what]) if (at(k)) play(cue, { vary: 0.03 }); }
  else if (r.turnbolt) { const bolt = r.sound.works ?? "bolt"; if (at(THROWN)) play(`${bolt}_open`, { vary: 0.02 }); if (at(THROWN + 0.04)) eject(); if (at(SEAT)) play("round_in"); if (at(SHUT)) play(`${bolt}_close`, { vary: 0.02 }); }
  else if (r.action === "single") { if (at(0.1)) play("lever_open"); if (at(OUT + 0.04)) eject(); if (at(SEAT)) play("round_in"); if (at(LEVER_UP)) play("lever_close"); }
  else if (r.action !== "pump" && r.action !== "lever" && r.action !== "break") {
    const own = r.sound.works, bolt = own ?? "bolt", mag = own ?? "mag"; if (!o.strip && at(OUT)) play(`${mag}_out`); if (at(SEAT)) play(o.strip ? "round_in" : `${mag}_in`);
    /* an M16 is only slapped shut */ if (r.id !== "m16" && at(o.strip ? STRIP : r.action === "bolt" ? 0.7 : 0.72)) play(`${bolt}_open`, { gain: 0.8 }); if (at(READY)) play(`${bolt}_close`, { gain: 0.9 });
  }
}

/** BBs running in, a trickle all the way through the pour, or up to where the gun filled. */
function trickle(was: number, t: number, full: number | null, play: Play) { const to = Math.min(t, full ?? 1); if (to > was && to > POUR[0] && was < POUR[1] && Math.floor(to * TRICKLE) !== Math.floor(was * TRICKLE)) play("bb_pour", { vary: 0.06 }); }
