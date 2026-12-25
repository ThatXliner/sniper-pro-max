/** Fetches real impulse responses from OpenAIR (University of York) and packs them for the web convolver. Idempotent: finished files are skipped. */
import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { $ } from "bun";

const BASE = "https://webfiles.york.ac.uk/OPENAIR/IRs";
const RATE = 48000;

interface Spec { file: string; from: string; /** seconds kept after the direct sound */ keep: number; /** the peak is expected within this many ms, or the file isn't what it claims */ peakBy: number; rate: number; seconds: number }
/** name in public/audio -> where it was recorded */
export const IRS: Record<string, Spec> = {
  ir_open: { from: "trollers-gill/mono", file: "dales_site2_1way_mono.wav", keep: 1.1, peakBy: 40, rate: 96000, seconds: 5 },
  ir_room: { from: "falkland-palace-royal-tennis-court/mono", file: "falkland_tennis_court_omni.wav", keep: 1.5, peakBy: 40, rate: 48000, seconds: 4.8 },
  ir_hall: { from: "r1-nuclear-reactor-hall/mono", file: "r1_omni_48k.wav", keep: 2, peakBy: 120, rate: 48000, seconds: 19.94 },
};

/** The convolver gets the room without its direct sound, which the dry path already carries; the gap before the first reflection stays. */
export function trim(x: Float32Array, rate: number, keep: number) {
  let pk = 0, at = 0; x.forEach((v, i) => { if (Math.abs(v) > pk) { pk = Math.abs(v); at = i; } });
  const out = x.slice(at, at + Math.round(keep * rate)), n = out.length, fade = Math.floor(n * 0.4);
  out.fill(0, 0, Math.round(0.006 * rate));
  for (let i = 0; i < fade; i++) out[n - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fade);
  const top = Math.max(...out.map(Math.abs)); for (let i = 0; i < n; i++) out[i] /= top;
  return { out, peakAt: at / rate, peak: pk };
}

async function make(name: string, s: Spec) {
  const dest = `public/audio/${name}.webm`; if (existsSync(dest)) return;
  const raw = `assets-src/openair/${s.file}`;
  if (!existsSync(raw)) { mkdirSync("assets-src/openair", { recursive: true }); const r = await fetch(`${BASE}/${s.from}/${s.file}`); if (!r.ok) throw new Error(`${r.status} ${s.file}`); writeFileSync(raw, new Uint8Array(await r.arrayBuffer())); }
  const info = (await $`ffprobe -v error -show_entries stream=sample_rate,channels,duration -of csv=p=0 ${raw}`.text()).trim().split(",");
  if (+info[0]! !== s.rate || +info[1]! !== 1 || Math.abs(+info[2]! - s.seconds) > 0.1) throw new Error(`${s.file} is not what OpenAIR lists: ${info}`);
  const x = new Float32Array(await $`ffmpeg -v error -i ${raw} -ac 1 -ar ${RATE} -f f32le -`.arrayBuffer());
  const { out, peakAt, peak } = trim(x, RATE, s.keep);
  if (peakAt * 1000 > s.peakBy || peak < 0.05) throw new Error(`${s.file}: the direct sound should come early and loud, got ${(peakAt * 1000).toFixed(0)} ms at ${peak.toFixed(3)}`);
  await $`ffmpeg -v error -y -f f32le -ar ${RATE} -ac 1 -i - -c:a libopus -b:a 40k ${dest} < ${new Response(out.buffer)}`;
  console.log(name, `${(out.length / RATE).toFixed(2)} s, ${(readFileSync(dest).length / 1024).toFixed(1)} KB, direct at ${(peakAt * 1000).toFixed(0)} ms`);
}

if (import.meta.main) for (const [n, s] of Object.entries(IRS)) await make(n, s);
