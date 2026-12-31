// Which music plays where. Each place has a few tracks, and a match shuffles through them; see `Audio.playMusic`.
// The files are cut by `tools/audio/music.py` from the tracks pinned in `tools/audio/music.json`, which says who made each and under what licence.
import type { ScoreId } from "./space";

/** One piece of music: the file it streams from, and the name it goes by in `public/audio`. */
export interface Track { name: string; url: string }
/** The tracks one place shuffles through. The first is the one a downloaded map keeps for playing offline. */
export type Pool = readonly Track[];

const track = (name: string): Track => ({ name, url: `/audio/${name}.webm` });
const pool = (...names: string[]): Pool => names.map((n) => track(`music_${n}`));

/** Music a map can play: a score's, or one of a place's own over a score's bed and rooms, as Big Ear plays its own over the quarry's. */
export type PlaceMusic = ScoreId | "bigear";
/** Every map plays from the pool of its music. */
export const SCORES: Record<PlaceMusic, Pool> = {
  dunes: pool("finding_the_balance", "tabuk", "desert_of_lost_souls", "old_road", "summer", "clair_de_lune"),
  souk: pool("ibn_al_noor", "return_of_the_mummy", "snake_lady", "old_road"),
  quarry: pool("beauty_flow", "industrial_cinematic", "severe_tire_damage", "cut_and_run", "mars", "fifth_symphony"),
  rooftops: pool("bossa_antigua", "spy_glass", "spy_groove", "dances_and_dames", "danse_macabre", "symphony_40"),
  annex: pool("mesmerize", "crypto", "static_motion", "exit_the_premises", "mountain_king", "prelude_in_c", "scriabin_prelude_67_1"),
  bigear: pool("orion_300xb", "echoes_of_time", "spacial_winds", "uranus", "neptune"),
  freighter: pool("rising_tide", "stormfront", "night_on_the_docks", "dark_fog", "bald_mountain", "pathetique", "scriabin_etude_8_12"),
};
/** A place's music or the menu's. */
export type MusicId = PlaceMusic | "menu";
/** Every place's pool, and the menu's, whose first track is fetched with the game so the menu has music offline. */
export const POOLS: Record<MusicId, Pool> = { ...SCORES, menu: pool("desert_city", "floating_cities", "cipher", "gymnopedie", "goldberg_aria", "moonlight", "scriabin_etude_2_1") };


/** Deals a pool's tracks out in a shuffled run, then shuffles again, so each is heard before any comes round twice, and never the same one twice in a row. */
export class Shuffle {
  private left: number[] = []; private last = -1;
  constructor(private size: number, private random: () => number = Math.random) {}
  next(): number {
    if (!this.left.length) {
      this.left = Array.from({ length: this.size }, (_, i) => i);
      for (let i = this.left.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [this.left[i], this.left[j]] = [this.left[j]!, this.left[i]!]; }
      // the new run starts where the last one ended, so it's dealt from the other end
      if (this.size > 1 && this.left[this.left.length - 1] === this.last) [this.left[0], this.left[this.left.length - 1]] = [this.left[this.left.length - 1]!, this.left[0]!];
    }
    return (this.last = this.left.pop()!);
  }
}
