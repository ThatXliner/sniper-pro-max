/** The sound model behind smarter matching: CLAP, its audio side only, 8-bit. The words it's matched against were read by its text side ahead of time, into `prompts.json`, by `tools/vibe-prompts.ts`. */
export const EAR_MODEL = "Xenova/clap-htsat-unfused";
/** Stored beside a song's sound, so a change of model hears it again. */
export const EAR_ID = `${EAR_MODEL}:q8`;
export type ToEar = { kind: "load" } | { kind: "hear"; id: number; clips: Float32Array[] };
export type FromEar = { kind: "progress"; share: number } | { kind: "ready" } | { kind: "heard"; id: number; sound: Float32Array } | { kind: "failed"; id?: number; why: string };
