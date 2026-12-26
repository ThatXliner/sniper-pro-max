/** The time of day and the weather, as one thing. Spread one into a map: `{ ...MOODS.golden, id: "orchard", … }`. Turn the sun with `lit("golden", 1.2)`. */
import type { Look, MapPlan, SkySpec } from "../kit";

export interface Mood { sky: SkySpec; look: Look; weather?: MapPlan["weather"]; water?: MapPlan["water"] }

/** Every one is set so that a person stands out from the ground at 60 m, in the sun or out of it. Change the sun's direction freely, but leave exposure and sky brightness alone unless you've looked. */
export const MOODS = {
  /** hard sun, short shadows, blue sky with cloud */
  highNoon: { sky: { hdr: "kloofendal_48d_partly_cloudy_puresky", sunAzimuth: 1.25, sunColor: [12, 11, 9.4], skyScale: 1.2 }, look: { exposure: 0.62, fogDensity: 0.003, fogHeight: 8, fogTint: [0.92, 0.98, 1.06], shafts: 0.8, lift: [0, 0.004, 0.01], gain: [1.01, 1, 0.99], saturation: 1.1, bloom: 0.06, haze: 0.0009 } },
  /** fresh, a little haze, long soft shadows */
  morning: { sky: { hdr: "kloofendal_38d_partly_cloudy_puresky", sunAzimuth: -0.9, sunColor: [11, 9.4, 7], skyScale: 1.25 }, look: { exposure: 0.76, fogDensity: 0.004, fogHeight: 7, fogTint: [1, 0.96, 0.9], shafts: 1, lift: [0, 0.005, 0.014], gain: [1.02, 1, 0.98], saturation: 1.08, bloom: 0.08, haze: 0.0016, drift: 1 } },
  /** the last hour of sun: everything rimmed in orange */
  golden: { sky: { hdr: "evening_road_01_puresky", sunAzimuth: 1.1, sunColor: [11, 6.9, 3.6], skyScale: 0.66 }, look: { exposure: 0.92, fogDensity: 0.005, fogHeight: 9, fogTint: [1.12, 0.95, 0.76], shafts: 1.1, lift: [0.002, 0.004, 0.014], gain: [1.04, 1, 0.95], saturation: 1.1, bloom: 0.09, haze: 0.0015 } },
  /** after sunset, blue above and rose at the edge. Light the windows */
  dusk: { sky: { hdr: "blue_hour", sunAzimuth: -1.57, sunColor: [3.4, 1.7, 1.1], skyScale: 1 }, look: { exposure: 1.16, fogDensity: 0.0035, fogHeight: 9, fogTint: [0.98, 1.02, 1], shafts: 0.8, lift: [0.004, 0.008, 0.01], gain: [0.98, 1.14, 0.88], saturation: 0.86, bloom: 0.1, haze: 0.0012 } },
  /** a bright moon: blue, crisp, and lit enough to shoot by */
  moonlit: { sky: { hdr: "qwantani_moonrise_puresky", sunAzimuth: 0.7, sunColor: [2.1, 2.9, 4.4], skyScale: 0.62 }, look: { exposure: 1.3, fogDensity: 0.004, fogHeight: 8, fogTint: [0.8, 0.95, 1.2], shafts: 1.1, lift: [0, 0.006, 0.018], gain: [0.98, 1, 1.05], saturation: 0.96, bloom: 0.1, haze: 0.001, drift: 1 } },
  /** flat grey light with no shadows to hide in */
  overcast: { sky: { hdr: "kloofendal_overcast_puresky", sunAzimuth: -2.3, sunColor: [1.3, 1.35, 1.4], skyScale: 0.4 }, look: { exposure: 1.12, fogDensity: 0.004, fogHeight: 12, fogTint: [0.95, 1, 1.04], shafts: 0.4, lift: [0, 0.004, 0.008], gain: [1.02, 1, 0.98], saturation: 1.12, bloom: 0.07, haze: 0.0018 } },
  /** driving rain under a torn sky. By the sea add `water: "rough"` */
  storm: { sky: { hdr: "overcast_soil_puresky", sunAzimuth: 2.4, sunColor: [0.8, 0.9, 1], skyScale: 0.33 }, look: { exposure: 1.5, fogDensity: 0.006, fogHeight: 14, fogTint: [0.86, 0.97, 1.06], shafts: 0.5, lift: [0, 0.006, 0.012], gain: [1, 1, 1], saturation: 1.1, bloom: 0.1, haze: 0.0026, drift: 1, wind: [3, 2] }, weather: { rain: 1, wind: [3, 2] } },
  /** big slow flakes and a white sky. Wants snow on the ground */
  snowfall: { sky: { hdr: "kloofendal_misty_morning_puresky", sunAzimuth: 0.5, sunColor: [1.9, 1.95, 2.1], skyScale: 0.36 }, look: { exposure: 1.06, fogDensity: 0.006, fogHeight: 16, fogTint: [0.96, 1, 1.06], shafts: 0.3, lift: [0, 0.003, 0.01], gain: [0.99, 1, 1.02], saturation: 1.08, bloom: 0.06, haze: 0.004, drift: 0.8, wind: [1.4, 0.8] }, weather: { rain: 0, snow: 1, wind: [1.4, 0.8] } },
  /** white morning fog that thins out as you climb. Ranges close to 90 m */
  mist: { sky: { hdr: "kloofendal_misty_morning_puresky", sunAzimuth: -1.2, sunColor: [3.6, 3.3, 2.8], skyScale: 0.36 }, look: { exposure: 1, fogDensity: 0.017, fogHeight: 7, fogTint: [1, 1, 1], shafts: 0.9, lift: [0, 0.003, 0.008], gain: [1.02, 1, 0.98], saturation: 1.06, bloom: 0.09, haze: 0.009, drift: 1 } },
  /** low sun through blown dust */
  desertHaze: { sky: { hdr: "syferfontein_18d_clear_puresky", sunAzimuth: 1.3, sunColor: [13.5, 10.2, 6.6], skyScale: 1.05 }, look: { exposure: 0.64, fogDensity: 0.003, fogHeight: 6, fogTint: [1.1, 0.98, 0.84], shafts: 0.7, lift: [0, 0.002, 0.008], gain: [1.02, 1, 0.98], saturation: 1.08, bloom: 0.06, haze: 0.0016, gusts: 0.7 } },
  /** sun straight overhead, deep blue, loud colour */
  tropical: { sky: { hdr: "kloppenheim_05_puresky", sunAzimuth: 0.9, sunColor: [11.5, 11, 9.8], skyScale: 1.35 }, look: { exposure: 0.62, fogDensity: 0.0028, fogHeight: 8, fogTint: [0.9, 1, 1.06], shafts: 0.6, lift: [0, 0.004, 0.01], gain: [1.02, 1.01, 0.98], saturation: 1.22, bloom: 0.07, haze: 0.0008 } },
  /** a city that never goes dark: violet sky, and your own signs and lamps for the rest */
  neonNight: { sky: { hdr: "qwantani_moonrise_puresky", sunAzimuth: -2, sunColor: [1.5, 1.3, 2.4], skyScale: 0.5 }, look: { exposure: 1.4, fogDensity: 0.0075, fogHeight: 10, fogTint: [1.18, 0.86, 1.16], shafts: 0.9, lift: [0.006, 0.003, 0.018], gain: [1.04, 0.98, 1.05], saturation: 1.16, bloom: 0.16, haze: 0.0014, drift: 1 } },
  /** under a roof with warm lamps and late sun at the windows */
  indoorWarm: { sky: { hdr: "evening_road_01_puresky", sunAzimuth: -1.2, sunColor: [9.5, 6.4, 3.8], skyScale: 0.42 }, look: { exposure: 1.02, fogDensity: 0.007, fogHeight: 9, fogTint: [1.08, 0.96, 0.82], shafts: 1.2, lift: [0.003, 0.004, 0.01], gain: [1.03, 1, 0.96], saturation: 1.08, bloom: 0.1, drift: 0.15, mist: 0, beyond: 0 } },
  /** under a roof with white tubes and a grey day outside */
  indoorCool: { sky: { hdr: "kloofendal_overcast_puresky", sunAzimuth: 1.15, sunColor: [1.6, 1.8, 2.1], skyScale: 0.4 }, look: { exposure: 1.3, fogDensity: 0.006, fogHeight: 9, fogTint: [0.9, 0.98, 1.08], shafts: 1, lift: [0, 0.005, 0.013], gain: [0.99, 1, 1.02], saturation: 1.06, bloom: 0.09, drift: 0.15, mist: 0, beyond: 0 } },
} satisfies Record<string, Mood>;
export type MoodId = keyof typeof MOODS;
/** A mood with the sun moved, or anything in its look changed. 0 has the sun over +z, 1.57 over +x. */
export const lit = (id: MoodId, sunAzimuth?: number, look: Partial<Look> = {}): Mood => { const m: Mood = MOODS[id]; return { ...m, sky: { ...m.sky, sunAzimuth: sunAzimuth ?? m.sky.sunAzimuth }, look: { ...m.look, ...look } }; };
