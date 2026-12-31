/** The weak place in each stretch of wall round a base, where it gives once enough of them have been at it. The map leaves a hole there, and what fills it belongs to whoever runs the zombies. With nothing in here but numbers, both can read it. */
export type Stuff = "logs" | "stone";
/** Half as wide as one is, how high, and half as thick as the wall. */
export const SEAM: Record<Stuff, { wide: number; tall: number; deep: number }> = { logs: { wide: 1.1, tall: 3.1, deep: 0.2 }, stone: { wide: 1.15, tall: 2.6, deep: 1.3 } };
/** One of them: the way its wall runs, the middle of that wall, where along it the place is, and where the stretch it stands for starts and ends. */
export interface Seam { id: string; name: string; of: Stuff; run: "x" | "z"; line: number; at: number; from: number; to: number }
const seam = (id: string, name: string, of: Stuff, run: "x" | "z", line: number, at: number, from: number, to: number): Seam => ({ id: `${of}-${id}`, name, of, run, line, at, from, to });

/** Logs across the front, and the rest of the way round, close in and once the front has moved. */
export const LOG_FRONT = [seam("front-w", "West front wall", "logs", "x", 2, -16, -21, -1.85), seam("front-e", "East front wall", "logs", "x", 2, 16, 1.85, 21)];
const sides = (x: number, back: number, from: number) => [seam("w", "West wall", "logs", "z", -x, 36, from, back), seam("e", "East wall", "logs", "z", x, 12, from, back), seam("back", "Back wall", "logs", "x", back, 1, -x, x)];
export const LOG_RING = [...LOG_FRONT, ...sides(21, 47, 2)];
export const LOG_REST = sides(25.7, 50, 2.7);
/** The same in stone. */
export const STONE_FRONT = [seam("front-w", "West front wall", "stone", "x", 1.3, -23.2, -27, -6.4), seam("front-e", "East front wall", "stone", "x", 1.3, 23.2, 6.4, 27)];
export const STONE_ROUND = [...STONE_FRONT, seam("w", "West wall", "stone", "z", -25.7, 32, 0, 53), seam("e", "East wall", "stone", "z", 25.7, 23.5, 0, 53), seam("back", "Back wall", "stone", "x", 51.7, 14, -27, 27)];
/** The walls farther out are others, and start whole. */
export const STONE_OUTER = [seam("outer-w", "West front wall", "stone", "x", 1.3, -24, -36, -6.4), seam("outer-e", "East front wall", "stone", "x", 1.3, 29.7, 26.6, 36), seam("far-w", "West wall", "stone", "z", -34.7, 34, 0, 78), seam("far-e", "East wall", "stone", "z", 34.7, 30, 0, 78), seam("far-back", "Back wall", "stone", "x", 76.7, 8, -36, 36)];
/** Where along a wall its weak places are. */
export const along = (all: readonly Seam[], run: "x" | "z", line: number) => all.flatMap((s) => (s.run === run && Math.abs(s.line - line) < 0.1 ? [s.at] : []));
