import { LESSONS } from "./tutorial";

/** A run of lessons with a name, for the row at the top of the gallery. The first is where a newcomer should start. */
export interface Preset { id: string; name: string; /** what it's for, on its card */ blurb: string; /** lesson ids, in the order they play */ lessons: readonly string[] }

export const PRESETS: readonly Preset[] = [
  { id: "basics", name: "The basics", blurb: "Run, slide, climb and look down a scope. Start here.", lessons: ["sprint", "slide", "hop", "dive", "ledge", "window", "scope"] },
  { id: "fast", name: "Going fast", blurb: "Keep your speed and build more.", lessons: ["chain", "carve", "super", "slidesuper"] },
  { id: "flow", name: "Flow legs", blurb: "Walls are floors now.", lessons: ["wallrun", "walljump", "double", "climb"] },
  { id: "sniping", name: "Sniping", blurb: "Hit what you aim at, near or far.", lessons: ["scope", "flat", "drop", "bolt", "cancel", "wall"] },
  { id: "all", name: "Everything", blurb: "Every lesson, one after another.", lessons: LESSONS.map((l) => l.id) },
];
