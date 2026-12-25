/** A clip on its way into a file: how many frames, what it sounds like, and a way to put one frame on the canvas. */
export interface Part { frames: number; sound(): Promise<AudioBuffer>; draw(i: number): void | Promise<void> }
export const SIZE = { width: 1920, height: 1080 }, RATE = 60; const BITS = 12_000_000, SOUND = 192_000;
/** Whether there's any way at all to make a video here. */
export const savable = () => "VideoEncoder" in globalThis || "MediaRecorder" in globalThis;
/** Lets the page breathe without waiting for the screen, which a hidden tab would never get. */
const breathe = () => new Promise<void>((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); });

/** Makes one file out of clips, back to back. Each frame is drawn, then written, however long that takes, so a slow computer makes the same video as a fast one. Stops with an error once `signal` says so. */
export async function save(canvas: HTMLCanvasElement, parts: (() => Promise<Part>)[], o: { title: string; credit: string; signal: AbortSignal; progress: (done: number) => void }): Promise<Blob> {
  const m = await import("mediabunny"), aac = await m.getFirstEncodableAudioCodec(["aac", "opus"], { numberOfChannels: 2, sampleRate: 48000, bitrate: SOUND }).catch(() => null), look = { ...SIZE, bitrate: BITS };
  // H.264 with AAC in an MP4 plays everywhere, so it comes first
  const avc = aac && (await m.getFirstEncodableVideoCodec(["avc"], look).catch(() => null)), other = aac && !avc ? await m.getFirstEncodableVideoCodec(["vp9", "vp8"], look).catch(() => null) : null, codec = avc || other; if (!codec) return live(canvas, parts, o);
  const target = new m.BufferTarget(), sound = avc ? aac! : "opus", out = new m.Output({ format: avc ? new m.Mp4OutputFormat({ fastStart: "in-memory" }) : new m.WebMOutputFormat(), target }), video = new m.CanvasSource(canvas, { codec, bitrate: BITS, keyFrameInterval: 2 }), audio = new m.AudioBufferSource({ codec: sound, bitrate: SOUND });
  out.addVideoTrack(video, { frameRate: RATE }); out.addAudioTrack(audio); let started = false, n = 0;
  try {
    for (const [k, part] of parts.entries()) {
      const p = await part(); o.signal.throwIfAborted(); if (!started) { out.setMetadataTags({ title: o.title, ...(o.credit ? { comment: o.credit } : {}) }); await out.start(); started = true; }
      let active = true, failure: { error: unknown } | undefined;
      // Draw the frames while the offline audio graph mixes this clip.
      const mixed = p.sound().then(async (buffer) => {
        if (active && !o.signal.aborted) await audio.add(buffer);
      }).catch((error) => { failure = { error }; });
      try {
        for (let i = 0; i < p.frames; i++) {
          o.signal.throwIfAborted();
          if (failure) throw failure.error;
          await p.draw(i); await video.add(n++ / RATE, 1 / RATE); if (i % 2) await breathe();
          o.progress((k + i / p.frames) / parts.length);
        }
        await mixed;
        o.signal.throwIfAborted();
        if (failure) throw failure.error;
      } finally { active = false; }
    }
    await out.finalize(); return new Blob([target.buffer!], { type: avc ? "video/mp4" : "video/webm" });
  } catch (e) { await out.cancel().catch(() => {}); throw e; }
}

/** For a browser that can only film what's on a canvas as it plays. It takes as long as the clip does, and a slow computer drops frames. */
async function live(canvas: HTMLCanvasElement, parts: (() => Promise<Part>)[], o: { signal: AbortSignal; progress: (done: number) => void }): Promise<Blob> {
  const type = "MediaRecorder" in globalThis && ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t)); if (!type) throw new Error("This browser can't make a video");
  const c = new AudioContext({ sampleRate: 48000 }), ear = c.createMediaStreamDestination(), film = canvas.captureStream(RATE), rec = new MediaRecorder(new MediaStream([...film.getVideoTracks(), ...ear.stream.getAudioTracks()]), { mimeType: type, videoBitsPerSecond: BITS, audioBitsPerSecond: SOUND }), got: Blob[] = []; rec.ondataavailable = (e) => { if (e.data.size) got.push(e.data); }; const over = new Promise((ok) => (rec.onstop = ok));
  try {
    await c.resume(); for (const [k, part] of parts.entries()) {
      const p = await part(), sound = await p.sound(); o.signal.throwIfAborted(); await p.draw(0); if (rec.state === "inactive") rec.start(1000); else rec.resume(); const s = c.createBufferSource(); s.buffer = sound; s.connect(ear); const t0 = c.currentTime + 0.02; s.start(t0);
      for (let i = 0; i < p.frames; i = Math.max(i + 1, Math.floor((c.currentTime - t0) * RATE))) { await p.draw(i); await new Promise(requestAnimationFrame); o.signal.throwIfAborted(); o.progress((k + i / p.frames) / parts.length); } rec.pause(); s.stop();
    }
    rec.stop(); await over; return new Blob(got, { type: type.split(";")[0]! });
  } finally { if (rec.state !== "inactive") rec.stop(); film.getTracks().forEach((t) => t.stop()); void c.close(); }
}
