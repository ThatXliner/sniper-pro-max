import { AudioSample, AudioSampleSource, BufferTarget, EncodedPacket, EncodedVideoPacketSource, Mp4OutputFormat, Output, WebMOutputFormat } from "mediabunny";
import { FILM, type Format } from "./formats";

/** One encoded frame. `at` is in seconds. */
export interface Pic { at: number; key: boolean; data: Uint8Array }
/** A clip on its own: frames that start with a whole one, and the sound under them as pairs of samples. */
export interface Take { pics: Pic[]; pcm: Int16Array<ArrayBuffer>; rate: number }

const /** seconds of sound handed over at a time */ PIECE = 0.5;
/** Which thirtieth of a second each frame is shown in. A game draws a little early or late, and two frames can't share one. */
export function slots(pics: Pick<Pic, "at">[]) { let last = -1; return pics.map((p) => (last = Math.max(last + 1, Math.round((p.at - pics[0]!.at) * FILM.rate)))); }
/** Writes takes back to back as one video file. The pictures go in as they were filmed, and only the sound is encoded here. */
export async function mux(takes: Take[], f: Format, meta: EncodedVideoChunkMetadata): Promise<Blob> {
  const target = new BufferTarget(), out = new Output({ format: f.file === "mp4" ? new Mp4OutputFormat({ fastStart: "in-memory" }) : new WebMOutputFormat(), target });
  const video = new EncodedVideoPacketSource(f.codec), sound = new AudioSampleSource({ codec: f.sound, bitrate: 160_000, transform: { sampleRate: 48000 } });
  out.addVideoTrack(video, { frameRate: FILM.rate }); out.addAudioTrack(sound); await out.start(); let from = 0, first = true;
  for (const t of takes) {
    const slot = slots(t.pics), long = slot.at(-1)! + 1, step = Math.round(PIECE * t.rate), pcm = new Int16Array(Math.round((long / FILM.rate) * t.rate) * 2); pcm.set(t.pcm.subarray(0, pcm.length));
    for (let i = 0, p = 0; i * 2 < pcm.length; i += step) {
      for (const until = (i + step) / t.rate; p < slot.length && slot[p]! / FILM.rate < until; p++) { const { key, data } = t.pics[p]!; await video.add(new EncodedPacket(data, key ? "key" : "delta", (from + slot[p]!) / FILM.rate, ((slot[p + 1] ?? long) - slot[p]!) / FILM.rate), first ? meta : undefined); first = false; }
      const s = new AudioSample({ data: pcm.slice(i * 2, (i + step) * 2), format: "s16", numberOfChannels: 2, sampleRate: t.rate, timestamp: from / FILM.rate + i / t.rate }); await sound.add(s); s.close();
    }
    from += long;
  }
  await out.finalize(); return new Blob([target.buffer!], { type: f.file === "mp4" ? "video/mp4" : "video/webm" });
}
