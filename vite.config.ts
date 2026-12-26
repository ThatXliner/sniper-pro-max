import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
/** PORT and LIVE_PORT let several checkouts run side by side */
const port = Number(process.env.PORT ?? 5188), live = process.env.LIVE_PORT ?? "8102";
/** What each public file holds, for `src/engine/files.ts` */
const manifest = () => { const out = { hashes: {} as Record<string, string>, sizes: {} as Record<string, number> }; for (const f of readdirSync("public", { recursive: true, withFileTypes: true })) { if (!f.isFile()) continue; const p = `${f.parentPath}/${f.name}`, k = p.slice("public".length), b = readFileSync(p); out.hashes[k] = createHash("sha256").update(b).digest("base64url").slice(0, 8); out.sizes[k] = b.length; } return out; };
export default defineConfig(({ command }) => ({ define: command === "build" ? (({ hashes, sizes }) => ({ __FILES__: JSON.stringify(hashes), __SIZES__: JSON.stringify(sizes) }))(manifest()) : {}, server: { port, strictPort: true, proxy: { /* an object keeps the page's own host, which passkeys are tied to */ "/api": { target: `http://127.0.0.1:${live}` }, "/live": { target: `http://127.0.0.1:${live}`, ws: true }, "/ranked": { target: `http://127.0.0.1:${live}`, ws: true } } }, preview: { port }, /* found late, it would reload the page after your first match */ optimizeDeps: { include: ["mediabunny"] }, build: { target: "es2022", chunkSizeWarningLimit: 2000, /* the stats page is its own entry, so the game bundle stays as it was */ rollupOptions: { input: { main: resolve("index.html"), stats: resolve("stats/index.html") } } } }));
