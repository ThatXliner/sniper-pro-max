import { CATALOGUE, cardOf } from "../world/catalogue";
import type { Kind } from "./protocol";

/** Letters and numbers nobody mixes up when reading a code out. */
const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789", KINDS: Kind[] = ["live", "ranked"];
/** A private game: which map, which kind, and the part that keeps strangers out. */
export interface Invite { kind: Kind; map: string; code: string }
export const freshCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => LETTERS[b % LETTERS.length]).join("");
/** The code to give a friend. Its first two letters say which map and kind, so it works before anybody is in there. */
export const roomCode = ({ kind, map, code }: Invite) => { const n = CATALOGUE.findIndex((m) => m.id === map) * KINDS.length + KINDS.indexOf(kind); return (LETTERS[Math.floor(n / LETTERS.length)]! + LETTERS[n % LETTERS.length]! + code).toUpperCase(); };
/** Puts a link that leads into that room on the clipboard. False if the browser won't, and the code is still on the screen. */
export const copyInvite = async (code: string) => { try { await navigator.clipboard.writeText(`${location.origin}/?join=${code}`); return true; } catch { return false; } };
/** Reads a room code however it was typed, or a whole invite link. Null if it's neither. */
export function readInvite(text: string): Invite | null {
  const t = (/[?&]join=([^&#\s]+)/.exec(text)?.[1] ?? text).trim().toLowerCase(), old = /^([a-z]+)-([a-z0-9]{4,12})(-1v1)?$/.exec(t);
  // links from before codes were short
  if (old && cardOf(old[1]!)) return { kind: old[3] ? "ranked" : "live", map: old[1]!, code: old[2]! };
  const c = t.replace(/[\s-]/g, ""); if (!/^[a-hjkmnp-z2-9]{7,8}$/.test(c)) return null;
  const n = LETTERS.indexOf(c[0]!) * LETTERS.length + LETTERS.indexOf(c[1]!), map = CATALOGUE[Math.floor(n / KINDS.length)]; return map ? { kind: KINDS[n % KINDS.length]!, map: map.id, code: c.slice(2) } : null;
}
