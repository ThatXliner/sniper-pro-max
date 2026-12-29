// Runs every test file in its own `bun test` process, several at once, slowest first.
// Each file's time is kept in .git/sniper-test-times.json, so the next run starts the slow ones first.
// Usage: bun tools/test-parallel.ts [--jobs N] [file ...]
import { availableParallelism } from "node:os";
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const at = args.indexOf("--jobs");
const jobs = at >= 0 ? Number(args.splice(at, 2)[1]) : Math.max(2, availableParallelism() - 2);
const common = Bun.spawnSync(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"]).stdout.toString().trim();
const timesFile = join(common, "sniper-test-times.json");
const times: Record<string, number> = existsSync(timesFile) ? JSON.parse(readFileSync(timesFile, "utf8")) : {};

const files = args.length ? args : readdirSync("test").filter((f) => f.endsWith(".test.ts")).map((f) => `test/${f}`);
// unknown files go first: they might be slow, and starting them late could leave one straggler at the end
const queue = [...files].sort((a, b) => (times[b] ?? Infinity) - (times[a] ?? Infinity));

type Result = { file: string; ok: boolean; seconds: number; output: string };
const results: Result[] = [];
const start = performance.now();

async function worker() {
  for (let file = queue.shift(); file; file = queue.shift()) {
    const t = performance.now();
    const proc = Bun.spawn(["bun", "test", "--timeout", "60000", file], { stdout: "pipe", stderr: "pipe", env: { ...process.env, FORCE_COLOR: "0" } });
    const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
    const seconds = (performance.now() - t) / 1000;
    const ok = code === 0;
    results.push({ file, ok, seconds, output: out + err });
    times[file] = seconds;
    console.log(`${ok ? "pass" : "FAIL"} ${seconds.toFixed(1).padStart(6)}s ${file}`);
  }
}

await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, worker));
writeFileSync(timesFile, JSON.stringify(times, null, 1));

const failed = results.filter((r) => !r.ok);
for (const r of failed) {
  console.log(`\n===== ${r.file} =====`);
  // bun prints every passing test too; keep the failures and the summary
  console.log(r.output.split("\n").filter((l) => !l.startsWith("(pass)")).join("\n").trim());
}
const wall = (performance.now() - start) / 1000;
const slowest = [...results].sort((a, b) => b.seconds - a.seconds).slice(0, 5).map((r) => `${r.file.replace("test/", "")} ${r.seconds.toFixed(0)}s`);
console.log(`\n${results.length - failed.length}/${results.length} files passed in ${wall.toFixed(0)}s with ${jobs} jobs. Slowest: ${slowest.join(", ")}`);
process.exit(failed.length ? 1 : 0);
