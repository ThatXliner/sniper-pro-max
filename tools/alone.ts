/** Waits until fewer than `places` processes on this machine are doing the same heavy job, then holds a place until this one ends. Several checkouts can share it. */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const running = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
export async function alone(job: string, places = 1) {
  const dirs = Array.from({ length: places }, (_, i) => join(tmpdir(), `sniper-pro-max-${job.replaceAll(" ", "-")}${i ? `-${i}` : ""}`)); let mine = "";
  for (let said = false; !mine; ) {
    for (const dir of dirs) {
      try { mkdirSync(dir); writeFileSync(join(dir, "pid"), String(process.pid)); mine = dir; break; } catch { /* somebody has it */ }
      let pid = 0; try { pid = +readFileSync(join(dir, "pid"), "utf8"); } catch { /* not written yet */ }
      // whoever had it is gone without giving it back
      if (pid && !running(pid)) rmSync(dir, { recursive: true, force: true });
    }
    if (mine) break;
    if (!said) { said = true; console.log(`waiting for a turn to ${job}`); } await Bun.sleep(700 + Math.random() * 600);
  }
  process.on("exit", () => rmSync(mine, { recursive: true, force: true })); for (const s of ["SIGINT", "SIGTERM"] as const) process.on(s, () => process.exit(1));
}
