import { defineConfig } from "vite";
export default defineConfig({ server: { port: 5188 }, preview: { port: 5188 }, build: { target: "es2022", chunkSizeWarningLimit: 2000 } });
