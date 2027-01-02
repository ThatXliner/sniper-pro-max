// Which music plays where. Each place has a few tracks, and a match shuffles through them; see `Audio.playMusic`.
// The files are cut by `tools/audio/music.py` from the tracks pinned in `tools/audio/music.json`, which says who made each and under what licence.
import type { ScoreId } from "./space";
import type { Difficulty } from "../game/config";

/** One piece of music: the file it streams from, and the name it goes by in `public/audio`. */
export interface Track { name: string; url: string }
/** The tracks one place shuffles through. The first is the one a downloaded map keeps for playing offline. */
export type Pool = readonly Track[];

const track = (name: string): Track => ({ name, url: `/audio/${name}.webm` });
const pool = (...names: string[]): Pool => names.map((n) => track(`music_${n}`));

/** A rare extra for Quiet Please, outside its regular shuffle. */
export const LIBRARY_MARS = track("music_mars");

export function libraryMarsChance(you: number, them: number, { goal, limit }: { goal: number; limit: number }, clock: number) {
  const lead = Math.max(you, them);
  const nearGoal = lead > 0 && goal > 0 && goal - lead <= Math.ceil(goal / 10);
  const nearTime = limit > 0 && limit - clock <= Math.min(60, limit / 5);
  return Math.abs(you - them) <= 2 && (nearGoal || nearTime) ? 0.15 : 0.01;
}

/** Music a map can play over its own bed and rooms. */
export type PlaceMusic = ScoreId | "bigear" | "lastorders" | "readingroom" | "curtaincall" | "evensong"
  | "siege" | "alpine" | "country" | "coast" | "harbor" | "fairground" | "lanterns" | "ruins";
/** Every map plays from the pool of its music. */
export const SCORES: Record<PlaceMusic, Pool> = {
  dunes: pool("finding_the_balance", "tabuk", "return_of_the_mummy", "old_road", "mars"),
  souk: pool("ibn_al_noor", "return_of_the_mummy", "desert_city", "old_road"),
  quarry: pool("beauty_flow", "simulacra", "industrial_cinematic", "severe_tire_damage", "cut_and_run", "mars"),
  rooftops: pool("bossa_antigua", "spy_glass", "spy_groove", "dances_and_dames"),
  annex: pool("mesmerize", "crypto", "static_motion", "exit_the_premises", "desert_of_lost_souls"),
  lastorders: pool("electric_dreams", "cyborg_ninja", "voltaic"),
  bigear: pool("orion_300xb", "echoes_of_time", "spacial_winds", "symmetry", "uranus", "neptune"),
  readingroom: pool("beauty_flow", "prelude_in_c", "clair_de_lune", "goldberg_aria", "scriabin_prelude_67_1", "fifth_symphony"),
  curtaincall: pool("gymnopedie", "clair_de_lune", "goldberg_aria", "prelude_in_c", "danse_macabre", "symphony_40", "summer", "scriabin_etude_8_12"),
  evensong: pool("beauty_flow", "moonlight", "prelude_in_c", "gymnopedie", "scriabin_etude_2_1", "bald_mountain"),
  freighter: pool("rising_tide", "stormfront", "cut_and_run", "dark_fog", "industrial_cinematic"),
  siege: pool("old_road", "dark_fog", "moonlight", "mars", "fifth_symphony", "bald_mountain"),
  alpine: pool("beauty_flow", "floating_cities", "mesmerize", "finding_the_balance"),
  country: pool("finding_the_balance", "old_road", "gymnopedie", "goldberg_aria", "clair_de_lune"),
  coast: pool("bossa_antigua", "night_on_the_docks", "dances_and_dames", "floating_cities"),
  harbor: pool("dark_fog", "finding_the_balance", "night_on_the_docks", "beauty_flow", "stormfront"),
  fairground: pool("bossa_antigua", "dances_and_dames", "robobozo", "snake_lady", "spy_groove"),
  lanterns: pool("mesmerize", "floating_cities", "old_road", "beauty_flow"),
  ruins: pool("old_road", "dark_fog", "cipher", "floating_cities", "bald_mountain"),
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
  menu: pool("desert_city", "floating_cities", "cipher", "bossa_antigua", "dances_and_dames", "night_on_the_docks", "gymnopedie", "electric_dreams"),
};

const DRAMATIC_TRACKS = new Set(pool(
  "mars", "fifth_symphony", "summer", "bald_mountain", "scriabin_etude_8_12", "danse_macabre",
  "symphony_40", "uranus", "industrial_cinematic", "simulacra", "stormfront",
).map((t) => t.name));

// Several maps share a score. Give the bigger cues to the places that suit them.
const DRAMATIC_MAPS = new Set(["drawbridge", "staredown", "freighter", "nightcrane", "rustbelt", "overburden"]);

export function playsDramaticMusic(map: string, level?: Difficulty) {
  return level === "sweaty" || level === "promax" || DRAMATIC_MAPS.has(map);
}

export function poolFor(id: MusicId, dramatic = false): Pool {
  return dramatic ? POOLS[id] : POOLS[id].filter((t) => !DRAMATIC_TRACKS.has(t.name));
}

/** Deals each track once per bag and keeps at least two other tracks between repeats when the pool allows. */
export class Shuffle {
  private left: number[] = [];
  private recent: number[] = [];
  private readonly gap: number;

  constructor(private size: number, private random: () => number = Math.random, private storageKey?: string) {
    this.gap = Math.min(2, size - 1);
  }

  private restore(key: string) {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (!Array.isArray(saved) || saved.length !== 2) return;
      const [recent, left] = saved;
      const valid = (tracks: unknown): tracks is number[] => Array.isArray(tracks) && new Set(tracks).size === tracks.length &&
        tracks.every((i) => Number.isInteger(i) && i >= 0 && i < this.size);
      if (!valid(recent) || recent.length > this.gap || !valid(left)) return;
      this.recent = recent;
      this.left = left;
    } catch { /* Play from memory if storage is blocked or unreadable. */ }
  }

  private refill() {
    const unpicked = Array.from({ length: this.size }, (_, i) => i);
    const order: number[] = [];
    while (unpicked.length) {
      // Each new pick moves the previous bag's tracks one step further back.
      const blocked = this.recent.slice(Math.max(0, this.recent.length + order.length - this.gap));
      const eligible = unpicked.filter((i) => !blocked.includes(i));
      const pick = eligible[Math.floor(this.random() * eligible.length)]!;
      order.push(pick);
      unpicked.splice(unpicked.indexOf(pick), 1);
    }
    this.left = order.reverse();
  }

  next(): number {
    const key = this.storageKey;
    // Read on each draw so another window can carry on from the latest pick too.
    if (key) this.restore(key);
    if (!this.left.length) this.refill();
    const pick = this.left.pop()!;
    this.recent.push(pick);
    if (this.recent.length > this.gap) this.recent.shift();
    if (key) {
      try { localStorage.setItem(key, JSON.stringify([this.recent, this.left])); }
      catch { this.storageKey = undefined; } // Keep dealing from memory if the saved bag can't be updated.
    }
    return pick;
  }
}
