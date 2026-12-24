import { Career } from "./game/career";
import { keysFrom } from "./engine/keys";
import { loadSettings, onSettings, saveSettings, SIDEARMS } from "./game/config";
import { Account } from "./net/account";
import { Game } from "./game/game";
import { Stats } from "./net/stats";
import { Menu } from "./ui/menu";
import { MAPS } from "./world/build";

const ui = document.querySelector("#ui")!, settings = loadSettings();
if (!MAPS.some((m) => m.id === settings.map)) settings.map = MAPS[0]!.id;
const game = new Game(document.querySelector("#view")!, settings);
game.audio.setVolume(settings.volume, settings.music);
// until the loadout can choose one: ?slot2=r870, ?slot2=deagle or ?slot2=bb, on a developer's machine only
if (import.meta.env.DEV) game.sidearm = SIDEARMS.find((r) => r.id === new URLSearchParams(location.search).get("slot2")) ?? game.sidearm;
const career = new Career(), account = new Account(career, settings, (p) => { Object.assign(settings, p); saveSettings(settings); game.input.setKeys(keysFrom(settings.keys)); if (game.world) game.hold(); }), menu = new Menu(game, settings, account);
career.onBank = () => void account.sync(); onSettings.add(() => account.changed()); const signedIn = account.refresh();
ui.append(game.hud.root, menu.root);
const stats = new Stats(settings, () => game.score);
game.onScore = (s) => career.bank(s);
game.onPhase = (p, r) => { if (p !== "playing") career.bank(game.score, r?.won); menu.show(p, r); stats.phase(p); };
// most people leave by closing the tab
addEventListener("pagehide", () => { career.bank(game.score); stats.end(true); account.flush(); });

try {
  // your own gun and keys if they come quickly, without holding the game up for a slow server
  await Promise.race([signedIn, new Promise((r) => setTimeout(r, 1500))]);
  await game.load(settings.map);
  game.audio.playMusic("music_menu");
  menu.show("menu");
  addEventListener("pointerdown", () => void game.audio.start(), { once: true });
  let last = performance.now();
  const loop = (t: number) => { const dt = (t - last) / 1000; last = t; game.frame(dt); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector("#boot")!.classList.add("out")));
  Object.assign(window, { game, menu, ready: true });
} catch (e) {
  document.querySelector("#boot span")!.textContent = `Could not start: ${(e as Error).message}. This needs a browser with WebGL 2.`;
  throw e;
}
