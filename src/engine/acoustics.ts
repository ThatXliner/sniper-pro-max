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

/** Metres within which a sound is as loud as it gets; past it, it falls away. The panner's reference distance. */
export const NEAR = 5;
/** Metres from your ears to the sounds you make yourself: the muzzle, your hands, your feet. */
export const ON_YOU = 1;
/** How loud the room rings beside a sound `metres` off, as a share of how it rings for one at `NEAR` or beyond. A room rings about as loud wherever you stand in it, while the sound itself grows as it nears you, so up close the room is the smaller part: a sound twice as close rings half as much beside it. Past `NEAR` the two fall away together, as the rooms' levels were set for. */
export const ringBeside = (metres: number) => Math.min(NEAR, Math.max(ON_YOU, metres)) / NEAR;
