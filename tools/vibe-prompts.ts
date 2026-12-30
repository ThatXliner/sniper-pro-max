// Reads every map's words for smarter matching through the sound model's text side, once, here, so players only ever download its audio side.
// `bun tools/vibe-prompts.ts` after changing a prompt in src/engine/vibe.ts. Downloads the text model (about 130 MB) into transformers.js's cache.
import { AutoTokenizer, ClapTextModelWithProjection, type Tensor } from "@huggingface/transformers";
import { writeFileSync } from "node:fs";
import { EAR_MODEL } from "../src/engine/earmodel";
import { VIBES } from "../src/engine/vibe";

const words = [...new Set(Object.values(VIBES).flatMap((v) => v.prompts))];
const tokenizer = await AutoTokenizer.from_pretrained(EAR_MODEL), model = await ClapTextModelWithProjection.from_pretrained(EAR_MODEL, { dtype: "q8" });
const { text_embeds } = (await model(tokenizer(words, { padding: true, truncation: true }))) as { text_embeds: Tensor };
const [n, d] = text_embeds.dims as [number, number], all = text_embeds.data as Float32Array, prompts: Record<string, number[]> = {};
words.forEach((w, i) => { const v = [...all.subarray(i * d, (i + 1) * d)], len = Math.hypot(...v); prompts[w] = v.map((x) => +(x / len).toFixed(5)); });
writeFileSync("src/engine/prompts.json", JSON.stringify({ model: EAR_MODEL, prompts }) + "\n");
console.log(`${n} prompts, ${d} numbers each`);
