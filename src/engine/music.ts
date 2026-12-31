// Which music plays where. Each place has a few tracks, and a match shuffles through them; see `Audio.playMusic`.
// The files are cut by `tools/audio/music.py` from the tracks pinned in `tools/audio/music.json`, which says who made each and under what licence.
import type { ScoreId } from "./space";

/** One piece of music: the file it streams from, and the name it goes by in `public/audio`. */
export interface Track { name: string; url: string }
/** The tracks one place shuffles through. The first is the one a downloaded map keeps for playing offline. */
export type Pool = readonly Track[];

const track = (name: string): Track => ({ name, url: `/audio/${name}.webm` });
const pool = (...names: string[]): Pool => names.map((n) => track(`music_${n}`));

/** Music a map can play: a score's, or one of a place's own over a score's bed and rooms, as Big Ear plays its own over the quarry's and Last Orders its neon over Blue Hour's. */
export type PlaceMusic = ScoreId | "bigear" | "lastorders";
/** Every map plays from the pool of its music. */
export const SCORES: Record<PlaceMusic, Pool> = {
  dunes: pool("finding_the_balance", "tabuk", "desert_of_lost_souls", "old_road", "summer", "clair_de_lune"),
  souk: pool("ibn_al_noor", "return_of_the_mummy", "snake_lady", "old_road"),
  quarry: pool("beauty_flow", "simulacra", "industrial_cinematic", "severe_tire_damage", "cut_and_run", "mars", "fifth_symphony"),
  rooftops: pool("bossa_antigua", "spy_glass", "spy_groove", "dances_and_dames", "danse_macabre", "symphony_40"),
  annex: pool("mesmerize", "crypto", "static_motion", "symmetry", "exit_the_premises", "mountain_king", "prelude_in_c", "scriabin_prelude_67_1"),
  lastorders: pool("electric_dreams", "cyborg_ninja", "voltaic"),
  bigear: pool("orion_300xb", "echoes_of_time", "spacial_winds", "uranus", "neptune"),
  freighter: pool("rising_tide", "stormfront", "night_on_the_docks", "dark_fog", "bald_mountain", "pathetique", "scriabin_etude_8_12"),
};
/** A run of zombies plays its own music, whatever map it's on: big and heroic at first, darker once the waves come as fast as they get, and the armory's while you're at its counter. */
export type RunMusic = "zombies" | "zombiesLate" | "armory";
/** A place's music, a run's, or the menu's. */
export type MusicId = PlaceMusic | RunMusic | "menu";
/** Every place's pool, a run's, and the menu's, whose first track is fetched with the game so the menu has music offline. */
export const POOLS: Record<MusicId, Pool> = {
  ...SCORES,
  zombies: pool("terminus", "vanguard", "goliath", "escape_velocity"),
  zombiesLate: pool("eyes_in_the_void", "juggernaut", "uprising"),
  armory: pool("robobozo"),
  menu: pool("desert_city", "floating_cities", "cipher", "gymnopedie", "goldberg_aria", "moonlight", "scriabin_etude_2_1"),
};


/** Deals a pool's tracks out in a shuffled run, then shuffles again, so each is heard before any comes round twice, and never the same one twice in a row. */
export class Shuffle {
  private left: number[] = []; private last = -1;
  constructor(private size: number, private random: () => number = Math.random, private storageKey?: string) {}

  private restore(key: string) {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (!Array.isArray(saved) || !saved.length || new Set(saved).size !== saved.length) return;
      if (!saved.every((i) => Number.isInteger(i) && i >= 0 && i < this.size)) return;
      [this.last, ...this.left] = saved;
    } catch { /* Play from memory if storage is blocked or unreadable. */ }
  }

  next(): number {
    const key = this.storageKey;
    // Read on each draw so another window can carry on from the latest pick too.
    if (key) this.restore(key);
    if (!this.left.length) {
      this.left = Array.from({ length: this.size }, (_, i) => i);
      for (let i = this.left.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [this.left[i], this.left[j]] = [this.left[j]!, this.left[i]!]; }
      // the new run starts where the last one ended, so it's dealt from the other end
      if (this.size > 1 && this.left[this.left.length - 1] === this.last) [this.left[0], this.left[this.left.length - 1]] = [this.left[this.left.length - 1]!, this.left[0]!];
    }
    this.last = this.left.pop()!;
    if (key) {
      try { localStorage.setItem(key, JSON.stringify([this.last, ...this.left])); }
      catch { this.storageKey = undefined; } // Keep dealing from memory if the saved bag can't be updated.
    }
    return this.last;
  }
}
