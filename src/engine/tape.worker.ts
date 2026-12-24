import { draw, type Look } from "./overlay";
import { FILM, type Format } from "./formats";
import type { Pic, Take } from "./mux";

/** What the page asks for. Times are seconds on the sound's clock, which the pictures share. */
export type Ask =
  /** wakes the encoder, which can take seconds the first time */ | { t: "warm"; format: Format }
  | { t: "begin"; format: Format; rate: number; font: string; ear: MessagePort }
  | { t: "frame"; frame: VideoFrame; at: number; look: Look; /** nothing before this will be wanted */ since: number }
  | { t: "cut"; id: string; from: number; to: number }
  /** drops every clip but these */ | { t: "keep"; ids: string[] }
  /** no more frames are coming, or none until a gap has passed */ | { t: "pause" }
  | { t: "end" }
  /** writes these clips as one file */ | { t: "write"; job: number; ids: string[] };
export type Tell = { t: "cut"; id: string; seconds: number; bytes: number } | { t: "lost"; id: string } | { t: "wrote"; job: number; file: Blob | null } | { t: "state"; dropped: number; bytes: number } | { t: "broke"; why: string };

const say = (m: Tell) => postMessage(m), canvas = new OffscreenCanvas(FILM.width, FILM.height), ink = canvas.getContext("2d", { alpha: false, desynchronized: true })!;
/** Seconds between frames that stand on their own, which are the only places a clip can start. */
const KEY = 1, /** frames that may wait for the encoder before one is let go */ QUEUE = 4, /** milliseconds an unfinished cut waits for the encoder's last frames */ LATE = 1500;
let format!: Format, enc: VideoEncoder | null = null, meta: EncodedVideoChunkMetadata | null = null, rate = 48000, ear: MessagePort | null = null, lastKey = -9, dropped = 0, told = 0, /** the encoder has given something back, so from here on a frame it can't take is one it was too slow for */ awake = false, /** no sound has come yet, and none may */ deaf = true, /** between a break and the next frame, when sound is worth nothing */ asleep = true;
let pics: Pic[] = [], sound: { at: number; pcm: Int16Array }[] = [], cuts: { id: string; from: number; to: number; force: boolean }[] = []; const clips = new Map<string, Take>();
const seconds = (b: { pcm: Int16Array }) => b.pcm.length / 2 / rate;

function open() {
  lastKey = -9; enc = new VideoEncoder({
    output: (chunk, m) => { awake = true; if (m?.decoderConfig) meta ??= m; const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); pics.push({ at: chunk.timestamp / 1e6, key: chunk.type === "key", data }); settle(); },
    error: (e) => { enc = null; say({ t: "broke", why: e.message }); },
  });
  enc.configure(format.video);
}
function film({ frame, at, look, since }: Extract<Ask, { t: "frame" }>) {
  try {
    if (enc?.state !== "configured" || enc.encodeQueueSize > QUEUE) { if (awake) dropped++; return; } asleep = false;
    draw(ink, frame, frame.displayWidth, frame.displayHeight, look, at); const keyFrame = at - lastKey >= KEY - 0.01; if (keyFrame) lastKey = at;
    const out = new VideoFrame(canvas, { timestamp: Math.round(at * 1e6), duration: Math.round(1e6 / FILM.rate) }); try { enc.encode(out, { keyFrame }); } finally { out.close(); }
  } finally { frame.close(); forget(cuts.reduce((m, c) => Math.min(m, c.from), since)); if (at - told > 0.5 || at < told) { told = at; say({ t: "state", dropped, bytes: weight() }); } }
}
/** Lets go of whatever is too old to end up in a clip. */
function forget(since: number) { let n = 0; for (let i = 1; i < pics.length && pics[i]!.at <= since; i++) if (pics[i]!.key) n = i; if (n) pics.splice(0, n); n = 0; while (n < sound.length && sound[n]!.at + seconds(sound[n]!) < since - KEY) n++; if (n) sound.splice(0, n); }
const weight = () => { let n = 0; const add = (p: { data: Uint8Array }) => { n += p.data.byteLength; }; pics.forEach(add); for (const b of sound) n += b.pcm.byteLength; for (const c of clips.values()) { c.pics.forEach(add); n += c.pcm.byteLength; } return n; };

/** Makes any cut whose last frame and sound have both arrived. */
function settle() {
  cuts = cuts.filter((c) => {
    const heard = sound.at(-1), whole = (pics.at(-1)?.at ?? -1) >= c.to - 0.05 && (deaf || (!!heard && heard.at + seconds(heard) >= c.to)); if (!whole && !c.force && (pics.at(-1)?.at ?? 0) < c.to + 3) return true;
    const start = pics.findIndex((p) => p.key && p.at >= c.from), end = pics.findLastIndex((p) => p.at <= c.to), mine = start < 0 ? [] : pics.slice(start, end + 1); if (mine.length < FILM.rate / 2) { say({ t: "lost", id: c.id }); return false; }
    const take = { pics: mine, pcm: under(mine[0]!.at, mine.at(-1)!.at + 1 / FILM.rate), rate }; clips.set(c.id, take); say({ t: "cut", id: c.id, seconds: mine.at(-1)!.at - mine[0]!.at, bytes: mine.reduce((s, p) => s + p.data.byteLength, 0) }); return false;
  });
}
/** The sound between two times, silent where there was none, eased in and out so a cut doesn't click. */
function under(from: number, to: number) {
  const n = Math.round((to - from) * rate), out = new Int16Array(n * 2);
  for (const b of sound) { const at = Math.round((b.at - from) * rate) * 2, skip = Math.max(0, -at), room = out.length - Math.max(0, at); if (room <= 0 || skip >= b.pcm.length) continue; out.set(b.pcm.subarray(skip, skip + room), Math.max(0, at)); }
  const ease = (i: number, k: number) => { for (const c of [0, 1]) out[i * 2 + c] = out[i * 2 + c]! * k; }, rise = Math.min(n, Math.round(0.02 * rate)), fall = Math.min(n, Math.round(0.18 * rate)); for (let i = 0; i < rise; i++) ease(i, i / rise); for (let i = 0; i < fall; i++) ease(n - 1 - i, i / fall); return out;
}
/** Gets the last frames out of the encoder and makes every cut still waiting, whole or not. */
async function flush() { const e = enc; if (e?.state === "configured") await Promise.race([e.flush().catch(() => {}), new Promise((r) => setTimeout(r, LATE))]); lastKey = -9; cuts.forEach((c) => (c.force = true)); settle(); }
function clear() { pics = []; sound = []; asleep = true; }

/** Each of these can wait on the encoder, so they go one at a time and in order. */
let line = Promise.resolve();
async function answer(m: Exclude<Ask, { t: "frame" }>) {
  if (m.t === "warm") { ({ format } = m); if (enc) return; open(); const f = new VideoFrame(canvas, { timestamp: 0 }); enc!.encode(f, { keyFrame: true }); f.close(); await enc!.flush(); clear(); }
  else if (m.t === "begin") {
    ({ format, rate } = m); if (enc && enc.state !== "closed") enc.close(); clear(); clips.clear(); cuts = []; meta = null; dropped = 0; told = 0; deaf = true; if (ear !== m.ear) { ear?.close(); ear = m.ear; }
    ear.onmessage = ({ data }: MessageEvent<{ at: number; pcm: Int16Array }>) => { if (asleep) return; deaf = false; sound.push(data); if (cuts.length) settle(); };
    if (!fonts.size) { const f = new FontFace("Archivo", `url(${m.font})`, { weight: "100 900", stretch: "62% 125%" }); fonts.add(f); void f.load().catch(() => {}); } open();
  } else if (m.t === "cut") { cuts.push({ ...m, force: false }); settle(); }
  else if (m.t === "keep") { for (const id of clips.keys()) if (!m.ids.includes(id)) clips.delete(id); }
  else if (m.t === "pause") { await flush(); clear(); }
  else if (m.t === "end") { await flush(); clear(); if (enc && enc.state !== "closed") enc.close(); enc = null; }
  else if (m.t === "write") {
    const takes = m.ids.flatMap((id) => clips.get(id) ?? []); let file: Blob | null = null;
    try { if (takes.length && meta) file = await (await import("./mux")).mux(takes, format, meta); } catch (e) { console.warn("clip", e); } say({ t: "wrote", job: m.job, file });
  }
}
const fonts = (globalThis as unknown as { fonts: FontFaceSet }).fonts;
onmessage = ({ data }: MessageEvent<Ask>) => { if (data.t === "frame") film(data); else line = line.then(() => answer(data)).catch((e) => say({ t: "broke", why: String(e) })); };
