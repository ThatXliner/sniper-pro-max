/** Ranked bot duels on real maps. Run with `bun tools/bot-ladder.ts --help`. */
import { availableParallelism } from "node:os";
import { parseArgs } from "node:util";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Room } from "../server/room";
import { Collision } from "../src/engine/world";
import { LEVELS, type Difficulty } from "../src/game/config";
import { Nav } from "../src/game/nav";
import { START, duel, tier, type Rating } from "../src/net/glicko";
import { RULES, TICKS, type Team } from "../src/net/protocol";
import { buildKit, loadMap } from "../src/world/build";
import { cardOf } from "../src/world/catalogue";
import { dice } from "../src/world/parts/wear";

const MAPS = ["showhome", "shortstack", "souk", "quarry", "staredown", "nightcrane", "dunes", "firstlift"];
const PAIRS = LEVELS.flatMap((a, i) => LEVELS.slice(i + 1).map((b) => [a, b] as const));
const REPEATS = 20;
const REPLAYS = 32;
// Ranked ties go on until someone scores. Give headless stalemates another full clock before censoring them.
const MAX_TICKS = RULES.ranked.limit * 2 * TICKS;
const ANCHOR: Difficulty = "normal";

interface Task { map: string; seed: number; repeats: number }
interface Match {
  levels: readonly [Difficulty, Difficulty];
  round: number;
  score: [number, number];
  winner: Team | null;
  seconds: number;
}

async function play({ map, seed, repeats }: Task): Promise<Match[]> {
  const def = await loadMap(map);
  const kit = buildKit(def);
  const collision = new Collision(kit.soup);
  const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene;
  const ground = { def, collision, nav: new Nav(collision, def), soldier, panes: kit.panes };
  const results: Match[] = [];
  const random = Math.random;
  try {
    for (let round = 0; round < repeats; round++) for (const [a, b] of PAIRS) {
      for (const levels of [[a, b], [b, a]] as const) {
        Math.random = dice("bot-ladder", seed, map, ...levels, round);
        const room = Room.botMatch(ground, levels);
        for (let tick = 0; tick < MAX_TICKS && !room.done; tick++) room.tick(1 / TICKS);
        const score = room.score;
        const winner = room.done ? (score[0] > score[1] ? 0 : 1) : null;
        results.push({ levels, round, score, winner, seconds: room.clock });
      }
    }
  } finally {
    Math.random = random;
  }
  return results;
}

async function runMap(task: Task): Promise<Match[]> {
  const worker = new Worker(new URL(import.meta.url), { workerData: task });
  try {
    return await new Promise<Match[]>((resolve, reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);
      worker.once("exit", (code) => reject(new Error(`${task.map} worker exited before returning results (${code})`)));
    });
  } finally {
    await worker.terminate();
  }
}

function fit(matches: Match[], seed: number) {
  const scored = matches.flatMap(({ levels, winner }) => winner === null ? [] : [[levels[winner], levels[1 - winner]!] as const]);
  const totals = new Map(LEVELS.map((level) => [level, { r: 0, rd: 0 }]));
  // Each replay uses every decided match once, in a different order, with one Glicko period per match.
  for (let pass = 0; pass < REPLAYS; pass++) {
    const order = [...scored], roll = dice("rating order", seed, pass);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    const ratings = new Map<Difficulty, Rating>(LEVELS.map((level) => [level, START]));
    for (const [winner, loser] of order) {
      const [w, l] = duel(ratings.get(winner)!, ratings.get(loser)!);
      ratings.set(winner, w);
      ratings.set(loser, l);
    }
    const offset = START.r - ratings.get(ANCHOR)!.r;
    for (const [level, rating] of ratings) {
      const total = totals.get(level)!;
      total.r += rating.r + offset;
      total.rd += rating.rd;
    }
  }
  return new Map([...totals].map(([level, { r, rd }]) => [level, { r: r / REPLAYS, rd: rd / REPLAYS }]));
}

function positive(value: string, name: string) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw new Error(`${name} must be a positive integer`);
  return n;
}

async function main() {
  const { values } = parseArgs({
    options: {
      maps: { type: "string" },
      repeats: { type: "string" },
      seed: { type: "string" },
      jobs: { type: "string" },
      help: { type: "boolean" },
    },
  });
  if (values.help) {
    console.log(`bun tools/bot-ladder.ts [--maps id,id] [--repeats ${REPEATS}] [--seed 1] [--jobs N]`);
    console.log("Every pairing plays each map once on each side per repeat.");
    return;
  }
  const maps = values.maps?.split(",") ?? MAPS;
  if (new Set(maps).size !== maps.length || maps.some((map) => !cardOf(map))) throw new Error("Provide unique map IDs from the catalogue");
  const repeats = values.repeats === undefined ? REPEATS : positive(values.repeats, "--repeats");
  const seed = positive(values.seed ?? "1", "--seed");
  const jobs = Math.min(maps.length, values.jobs === undefined ? Math.max(1, availableParallelism() - 2) : positive(values.jobs, "--jobs"));
  const start = performance.now();
  console.log(`Seed ${seed}. ${maps.join(", ")}. ${repeats * maps.length * 2} matches per pairing, ${jobs} jobs.`);
  const byMap: Match[][] = [];
  let nextMap = 0;
  await Promise.all(Array.from({ length: jobs }, async () => {
    while (nextMap < maps.length) {
      const index = nextMap++;
      const map = maps[index]!, started = performance.now();
      const matches = await runMap({ map, repeats, seed });
      byMap[index] = matches;
      console.log(`${map} finished ${matches.length} matches in ${((performance.now() - started) / 1000).toFixed(1)}s`);
    }
  }));

  const matches = byMap.flat(), ratings = fit(matches, seed);
  const halves = [0, 1].map((side) => fit(matches.filter(({ round }) => round % 2 === side), seed));
  console.log(`Absolute anchor assumption: ${ANCHOR} = Glicko START (${START.r}). Ratings and RD are means across ${REPLAYS} shuffled replays.`);
  console.table(LEVELS.map((level) => {
    const own = matches.filter(({ levels }) => levels.includes(level));
    const wins = own.filter(({ levels, winner }) => winner !== null && levels[winner] === level).length;
    const unfinished = own.filter(({ winner }) => winner === null).length;
    const { r, rd } = ratings.get(level)!;
    return { level, rating: Math.round(r), RD: Math.round(rd), tier: tier(Math.max(0, r), rd), played: own.length, wins, losses: own.length - wins - unfinished, unfinished,
      ...(repeats >= 2 ? { "odd repeat rating": Math.round(halves[0]!.get(level)!.r), "even repeat rating": Math.round(halves[1]!.get(level)!.r) } : {}) };
  }));
  console.table(PAIRS.map(([a, b]) => {
    const games = matches.filter(({ levels }) => levels.includes(a) && levels.includes(b));
    const wins = games.filter(({ levels, winner }) => winner !== null && levels[winner] === a).length;
    const losses = games.filter(({ levels, winner }) => winner !== null && levels[winner] === b).length;
    return { a, b, wins, losses, unfinished: games.length - wins - losses };
  }));
  const unfinished = matches.filter(({ winner }) => winner === null).length;
  const overtime = matches.filter(({ seconds }) => seconds > RULES.ranked.limit + 1 / TICKS).length;
  const reachedGoal = matches.filter(({ score }) => Math.max(...score) >= RULES.ranked.goal).length;
  console.log(`${matches.length} matches, ${reachedGoal} reached the kill goal, ${overtime} went into overtime, ${unfinished} were still tied at ${MAX_TICKS / TICKS}s and excluded from the fit. Wall time ${((performance.now() - start) / 1000).toFixed(1)}s.`);
}

if (!isMainThread) parentPort!.postMessage(await play(workerData as Task));
else if (import.meta.main) {
  await main();
  // Browser-side imports keep a MessageChannel open in Bun.
  process.exit(0);
}
