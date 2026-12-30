/** A public room, as far as finding somebody a seat goes. */
export interface Public { id: string; people: readonly unknown[]; full: boolean }

/** Where somebody playing in public goes: the room they asked for by its number, or else the fullest one with a seat, so a few people end up together.
 *  Null means a new room, because every one there is full of people. "full" means the room they asked for is. */
export function placeIn<R extends Public>(rooms: readonly R[], at = ""): R | "full" | null {
  const asked = at ? rooms.find((r) => r.id === at) : undefined; if (asked) return asked.full ? "full" : asked;
  return rooms.filter((r) => !r.full).sort((a, b) => b.people.length - a.people.length)[0] ?? null;
}

/** The lowest number no public room has. */
export function freeId(rooms: readonly Public[]) { for (let i = 1; ; i++) if (!rooms.some((r) => r.id === String(i))) return String(i); }
