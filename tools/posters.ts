/** Photographs each map for the front page: `bun tools/posters.ts [map,map]` with `bun run dev` going, and the same PORT if you gave that one. Run it after changing how a map looks. */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { pick } from "./pick";

const dir = mkdtempSync(join(tmpdir(), "posters-")), b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const { id } of await pick(process.argv[2])) {
  const p = await b.newPage({ viewport: { width: 440, height: 680 } }); await p.addInitScript(`localStorage.setItem("sniper-pro-max", '{"map":"${id}","auto":false}')`); await p.goto(`http://localhost:${process.env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 90000 });
  // nobody in the picture, and no menu over it
  await p.evaluate("game.stand = () => game.dismiss(); game.dismiss(); document.querySelector('#ui').style.display = 'none'"); await p.waitForTimeout(1500);
  const png = join(dir, `${id}.png`); await p.screenshot({ path: png }); await p.close(); const r = Bun.spawnSync(["cwebp", "-quiet", "-q", "82", png, "-o", `public/ui/map-${id}.webp`]); if (r.exitCode) throw new Error(r.stderr.toString()); console.log(id);
}
await b.close();
