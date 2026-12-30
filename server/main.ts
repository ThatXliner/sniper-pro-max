/** Serves the built game and runs its live matches. `bun server/main.ts [--port 8101] [--root dist] [--db data/accounts.db] [--stats-db data/stats.db] [--maps-db data/maps.db]` */
import { isMainThread } from "node:worker_threads";
import { serve } from "./serve";
import { survey } from "./surveyor";

// This file is also what a thread that builds a map runs, because it gets bundled into the one file that is deployed.
await (isMainThread ? serve() : survey());
