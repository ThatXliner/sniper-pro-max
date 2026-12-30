import { execFileSync, execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { POOLS } from "./src/engine/music";
/** PORT and LIVE_PORT let several checkouts run side by side */
const port = Number(process.env.PORT ?? 5188), live = process.env.LIVE_PORT ?? "8102";
/** What each public file holds, for `src/engine/files.ts` */
const manifest = () => { const out = { hashes: {} as Record<string, string>, sizes: {} as Record<string, number> }; for (const f of readdirSync("public", { recursive: true, withFileTypes: true })) { if (!f.isFile()) continue; const p = `${f.parentPath}/${f.name}`, k = p.slice("public".length), b = readFileSync(p); out.hashes[k] = createHash("sha256").update(b).digest("base64url").slice(0, 8); out.sizes[k] = b.length; } return out; };
/** The commit being built and when it was made, shown in the menu so you can tell which build a page is; null outside a git checkout. */
const built = () => { try { const [commit, at] = execSync("git log -1 --format=%h%n%cI", { encoding: "utf8" }).trim().split("\n"); return { commit, at }; } catch { return null; } };
/** Which of them each map is made of, for `src/engine/depot.ts`. Asked of Bun, since reading that means loading every map. */
const maps = () => execFileSync("bun", ["tools/map-files.ts"], { encoding: "utf8", maxBuffer: 1e8 });
/** What only smarter matching for your own songs loads (the sound model's worker and runtime, and the words it matches), kept by the service worker as it's first fetched instead of fetched by everybody at install. */
const LAZY = /\/(ear\.worker|ort-wasm|prompts)-/;
/** Fills in what the service worker (`src/sw.ts`) fetches when a build installs: the page, everything built, and from public/ the posters, icons and every sound but the music past the menu's first track (the rest is kept as it streams), each named so it changes when it does. */
const shell = (files: Record<string, string>): Plugin => ({ name: "shell", apply: "build", closeBundle() {
  const assets = readdirSync("dist/assets").map((f) => `/assets/${f}`), lazy = assets.filter((f) => LAZY.test(f));
  const list = ["/", "/manifest.webmanifest", ...assets.filter((f) => !LAZY.test(f)), ...Object.keys(files).filter((k) => /^\/(ui|icons|audio)\//.test(k) && (!k.startsWith("/audio/music_") || k === POOLS.menu[0]!.url)).map((k) => `${k}?v=${files[k]}`)];
  const version = createHash("sha256").update(list.join("\n")).update(readFileSync("dist/index.html")).digest("base64url").slice(0, 10), sw = readFileSync("dist/sw.js", "utf8");
  const out = sw.replace(/(["'`])__SHELL__\1/, JSON.stringify(JSON.stringify(list))).replace(/(["'`])__LAZY__\1/, JSON.stringify(JSON.stringify(lazy))).replaceAll("__VERSION__", version); if (out.includes("__SHELL__") || out.includes("__LAZY__") || out.includes("__VERSION__")) throw new Error("sw.js lost its placeholders");
  writeFileSync("dist/sw.js", out);
} });
export default defineConfig(({ command }) => ({ /* a map is loaded by a worker too, and only this kind can load anything */ worker: { format: "es" }, ...(command === "build" ? (({ hashes, sizes }) => ({ define: { __FILES__: JSON.stringify(hashes), __SIZES__: JSON.stringify(sizes), __BUILD__: JSON.stringify(built()), __MAPS__: maps() }, plugins: [shell(hashes)] }))(manifest()) : {}), /* the sound model runs on plain WebAssembly, so the worker carries that runtime and not the WebGPU one */ resolve: { alias: [{ find: /^onnxruntime-web\/webgpu$/, replacement: "onnxruntime-web/wasm" }] }, server: { port, strictPort: true, proxy: { /* an object keeps the page's own host, which passkeys are tied to */ "/api": { target: `http://127.0.0.1:${live}` }, "/live": { target: `http://127.0.0.1:${live}`, ws: true }, "/ranked": { target: `http://127.0.0.1:${live}`, ws: true } } }, preview: { port }, /* found late, it would reload the page after your first match */ optimizeDeps: { include: ["mediabunny"] }, build: { target: "es2022", chunkSizeWarningLimit: 2000, /* the stats page is its own entry, so the game bundle stays as it was */ rollupOptions: { input: { main: resolve("index.html"), stats: resolve("stats/index.html"), /* at the root, so it looks after the whole site */ sw: resolve("src/sw.ts") }, output: { entryFileNames: (c) => c.name === "sw" ? "sw.js" : "assets/[name]-[hash].js" } } } }));
