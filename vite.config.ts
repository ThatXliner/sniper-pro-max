import { defineConfig } from "vite";
export default defineConfig({ server: { port: 5188, proxy: { "/live": { target: "http://127.0.0.1:8102", ws: true } } }, preview: { port: 5188 }, build: { target: "es2022", chunkSizeWarningLimit: 2000 } });
