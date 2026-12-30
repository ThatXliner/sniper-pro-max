// The sound model, in a worker of its own so neither it nor transformers.js touches the page's load or frames.
// Only the model's files come from the model host; the runtime is the game's own (plain WebAssembly: `vite.config.ts` points transformers.js's WebGPU build at it), and both are kept for offline once fetched.
import { AutoProcessor, ClapAudioModelWithProjection, env, type Processor, type PreTrainedModel, type ProgressInfo, type Tensor } from "@huggingface/transformers";
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import mjs from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";
import { EAR_MODEL, type FromEar, type ToEar } from "./earmodel";

env.allowLocalModels = false;
env.backends.onnx.wasm!.wasmPaths = { wasm: new URL(wasm, location.href).href, mjs: new URL(mjs, location.href).href };

const say = (m: FromEar) => postMessage(m);
let ready: Promise<[Processor, PreTrainedModel]> | null = null;
function load() {
  const got = new Map<string, [number, number]>();
  const progress = (p: ProgressInfo) => { if (p.status !== "progress") return; got.set(p.file, [p.loaded, p.total]); let a = 0, b = 0; for (const [l, t] of got.values()) { a += l; b += t; } /* the small files come first and would read as done */ if (b > 1e6) say({ kind: "progress", share: b ? a / b : 0 }); };
  return (ready ??= Promise.all([AutoProcessor.from_pretrained(EAR_MODEL, { progress_callback: progress }), ClapAudioModelWithProjection.from_pretrained(EAR_MODEL, { dtype: "q8", device: "wasm", progress_callback: progress })]));
}

onmessage = async ({ data }: MessageEvent<ToEar>) => {
  try {
    const [processor, model] = await load();
    if (data.kind === "load") return say({ kind: "ready" });
    // each clip on its own, then their average, so one quiet bridge doesn't decide the song
    const sum = new Float32Array(512);
    for (const clip of data.clips) { const out = (await model(await processor(clip))) as { audio_embeds: Tensor }, v = out.audio_embeds.data as Float32Array; for (let i = 0; i < sum.length; i++) sum[i]! += v[i]!; }
    let n = 0; for (const v of sum) n += v * v; n = Math.sqrt(n) || 1; for (let i = 0; i < sum.length; i++) sum[i]! /= n;
    say({ kind: "heard", id: data.id, sound: sum });
  } catch (e) { ready = null; say({ kind: "failed", id: data.kind === "hear" ? data.id : undefined, why: String((e as Error)?.message ?? e) }); }
};
