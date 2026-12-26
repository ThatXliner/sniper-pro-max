/** Waits until no other process on this machine is doing the same heavy job, then holds the place until this one ends. Several checkouts can share it. */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const running = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
export async function alone(job: string) {
  const dir = join(tmpdir(), `sniper-pro-max-${job}`), holder = join(dir, "pid");
  for (let said = false; ; ) {
    try { mkdirSync(dir); writeFileSync(holder, String(process.pid)); break; } catch { /* somebody has it */ }
    let pid = 0; try { pid = +readFileSync(holder, "utf8"); } catch { /* not written yet */ }
    // whoever had it is gone without giving it back
    if (pid && !running(pid)) { rmSync(dir, { recursive: true, force: true }); continue; }
    if (!said) { said = true; console.log(`waiting for another ${job}${pid ? ` (process ${pid})` : ""}`); } await Bun.sleep(700 + Math.random() * 600);
  }
  const give = () => rmSync(dir, { recursive: true, force: true }); process.on("exit", give); for (const s of ["SIGINT", "SIGTERM"] as const) process.on(s, () => process.exit(1));
}
