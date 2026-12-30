/** The break between two matches in a public room: the results, then a vote on the map just played and on where to go next, then a countdown on the winner. */
export type Step = "results" | "vote" | "next";
/** Seconds each step lasts. The countdown waits longer if the next map isn't built yet. */
export const STEPS: Record<Step, number> = { results: 8, vote: 15, next: 6 };
/** Seconds from the end of one match to the start of the next. */
export const BETWEEN = STEPS.results + STEPS.vote + STEPS.next;
/** Which step it is, with `rest` seconds to go until the next match. */
export const stepAt = (rest: number): Step => (rest > STEPS.vote + STEPS.next ? "results" : rest > STEPS.next ? "vote" : "next");
/** Seconds left of the step it is, with `rest` seconds to go until the next match. */
export const leftOf = (rest: number) => Math.max(0, stepAt(rest) === "results" ? rest - STEPS.vote - STEPS.next : stepAt(rest) === "vote" ? rest - STEPS.next : rest);

/** Up, down, or left alone. */
export type Thumb = -1 | 0 | 1;
export const isThumb = (v: unknown): v is Thumb => v === -1 || v === 0 || v === 1;
export interface Count { up: number; down: number }
/** A map on offer for the next match, and what it has had so far. */
export interface Pick extends Count { map: string }
/** How the vote stands. `picks` is empty until the vote opens, and `next` is null until it closes. */
export interface Poll { played: string; rated: Count; picks: Pick[]; next: string | null }
/** 👍 less 👎. */
export const net = (c: Count) => c.up - c.down;
