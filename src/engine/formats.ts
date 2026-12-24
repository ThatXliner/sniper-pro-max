/** The size and pace clips are filmed at. */
export const FILM = { width: 1280, height: 720, rate: 30, bits: 6_000_000 };
/** How a clip is written. H.264 with AAC in an MP4 plays everywhere, so it comes first. */
export interface Format { video: VideoEncoderConfig; codec: "avc" | "vp9" | "vp8"; sound: "aac" | "opus"; file: "mp4" | "webm" }

const holds = async (c: VideoEncoderConfig) => { try { return !!(await VideoEncoder.isConfigSupported(c)).supported; } catch { return false; } };
async function probe(): Promise<Format | null> {
  if (![globalThis.VideoEncoder, globalThis.VideoFrame, globalThis.AudioEncoder, globalThis.OffscreenCanvas, globalThis.AudioWorkletNode, globalThis.indexedDB].every(Boolean)) return null;
  const hears = async (codec: string) => { try { return !!(await AudioEncoder.isConfigSupported({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 })).supported; } catch { return false; } }, aac = await hears("mp4a.40.2"); if (!aac && !(await hears("opus"))) return null;
  // real time means frames come out in the order they went in, so a clip can be cut and joined without unpicking them
  const base = { width: FILM.width, height: FILM.height, framerate: FILM.rate, bitrate: FILM.bits, latencyMode: "realtime" } as const;
  for (const hardwareAcceleration of ["prefer-hardware", "no-preference"] as const) for (const codec of ["avc1.64001f", "avc1.4d001f", "avc1.42001f"]) { const video: VideoEncoderConfig = { ...base, codec, hardwareAcceleration, avc: { format: "avc" } }; if (await holds(video)) return { video, codec: "avc", sound: aac ? "aac" : "opus", file: "mp4" }; }
  for (const [id, codec] of [["vp09.00.31.08", "vp9"], ["vp8", "vp8"]] as const) { const video: VideoEncoderConfig = { ...base, codec: id }; if ((await hears("opus")) && (await holds(video))) return { video, codec, sound: "opus", file: "webm" }; }
  return null;
}
let found: Promise<Format | null> | undefined;
/** What this browser can film with, or nothing. */
export const format = () => (found ??= probe());
