/** Stable for the match. The squad spreads nerve across each team when it adds bots. */
export class Personality {
  nerve = Math.random();
  /** Scales the delay between noticing an opponent and reacting. */
  readonly pace = 0.8 + Math.random() * 0.45;
  /** Seconds per strafe before fight and jitter adjust it. */
  readonly beat = 0.45 + Math.random() * 0.4;
}
