import { MAPS } from "../world/build";
import type { Kind } from "./protocol";

/** Letters and numbers nobody mixes up when reading a code out. */
const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789", KINDS: Kind[] = ["live", "ranked"];
/** A private game: which map, which kind, and the part that keeps strangers out. */
export interface Invite { kind: Kind; map: string; code: string }
export const freshCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => LETTERS[b % LETTERS.length]).join("");
/** The code to give a friend. Its first letter says which map and kind, so it works before anybody is in there. */
export const roomCode = ({ kind, map, code }: Invite) => (LETTERS[MAPS.findIndex((m) => m.id === map) * KINDS.length + KINDS.indexOf(kind)]! + code).toUpperCase();
/** Reads a room code however it was typed, or a whole invite link. Null if it's neither. */
export function readInvite(text: string): Invite | null {
  const t = (/[?&]join=([^&#\s]+)/.exec(text)?.[1] ?? text).trim().toLowerCase(), old = /^([a-z]+)-([a-z0-9]{4,12})(-1v1)?$/.exec(t);
  // links from before codes were short
  if (old && MAPS.some((m) => m.id === old[1])) return { kind: old[3] ? "ranked" : "live", map: old[1]!, code: old[2]! };
  const c = t.replace(/[\s-]/g, ""), at = LETTERS.indexOf(c[0] ?? "?"), map = MAPS[Math.floor(at / KINDS.length)]; return map && /^[a-hjkmnp-z2-9]{6,7}$/.test(c) ? { kind: KINDS[at % KINDS.length]!, map: map.id, code: c.slice(1) } : null;
}
