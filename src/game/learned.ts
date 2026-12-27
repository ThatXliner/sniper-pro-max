/** Things a player has shown they know how to do, kept on this device so a hint about them stops coming up. */
export type Lesson = "glide" | "drop";
const KEY = (l: Lesson) => `sniper-pro-max-learned-${l}`;
export function learned(l: Lesson, store: Pick<Storage, "getItem"> | null = globalThis.localStorage ?? null) { try { return store?.getItem(KEY(l)) === "1"; } catch { return false; /* private window */ } }
export function learn(l: Lesson, store: Pick<Storage, "setItem"> | null = globalThis.localStorage ?? null) { try { store?.setItem(KEY(l), "1"); } catch { /* private window */ } }
