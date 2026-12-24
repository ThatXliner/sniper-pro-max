import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { defineConfig } from "vite";
/** PORT and LIVE_PORT let several checkouts run side by side */
const port = Number(process.env.PORT ?? 5188), live = process.env.LIVE_PORT ?? "8102";
/** What each public file holds, for `src/engine/files.ts` */
const hashes = () => Object.fromEntries(readdirSync("public", { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => { const p = `${f.parentPath}/${f.name}`; return [p.slice("public".length), createHash("sha256").update(readFileSync(p)).digest("base64url").slice(0, 8)]; }));
export default defineConfig(({ command }) => ({ define: command === "build" ? { __FILES__: JSON.stringify(hashes()) } : {}, server: { port, strictPort: true, proxy: { /* an object keeps the page's own host, which passkeys are tied to */ "/api": { target: `http://127.0.0.1:${live}` }, "/live": { target: `http://127.0.0.1:${live}`, ws: true } } }, preview: { port }, /* so a worker can load a part of itself later */ worker: { format: "es" }, /* found late, it would reload the page after your first match */ optimizeDeps: { include: ["mediabunny"] }, build: { target: "es2022", chunkSizeWarningLimit: 2000 } }));
