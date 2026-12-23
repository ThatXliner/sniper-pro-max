import { defineConfig } from "vite";
/** PORT and LIVE_PORT let several checkouts run side by side */
const port = Number(process.env.PORT ?? 5188), live = process.env.LIVE_PORT ?? "8102";
export default defineConfig({ server: { port, strictPort: true, proxy: { "/live": { target: `http://127.0.0.1:${live}`, ws: true } } }, preview: { port }, build: { target: "es2022", chunkSizeWarningLimit: 2000 } });
