export const SOUND_SPEED = 343;
/** Closer than this a wall between you can't be told from the sound itself. */
export const OCCLUDE_FROM = 2;

/** Seconds a sound takes to cross `metres` of air. */
export const travel = (metres: number) => Math.max(0, metres) / SOUND_SPEED;

/** What a wall between you and the source does: it dulls the sound (`muffle`, 0 clear to 1 dull) and takes some off the volume. */
export function shade(muffle: number, gain: number, blocked: boolean) {
  if (!blocked) return { muffle, gain };
  return { muffle: 1 - (1 - muffle) * 0.4, gain: gain * 0.55 };
}

/** Playback rates a bullet's whiz starts and ends at as it goes by: up while it comes, down once it has gone. Slow things bend less, and the swing is held to what still sounds natural. */
export function bend(speed: number): [number, number] {
  const k = Math.min(1, Math.max(0, speed) / SOUND_SPEED);
  return [1 + 0.12 * k, 1 - 0.1 * k];
}
