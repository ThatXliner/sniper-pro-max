import { DefaultLoadingManager } from "three";
import { boot } from "./ui/boot";
import { Career } from "./game/career";
import { keysFrom } from "./engine/keys";
import { loadSettings, onSettings, saveSettings } from "./game/config";
import { Account } from "./net/account";
import { Game } from "./game/game";
import { Stats } from "./net/stats";
import { Menu } from "./ui/menu";
import { levelUp } from "./ui/levelup";
import { GAP } from "./ui/hold";
import { levelFor } from "./game/level";
import { MAPS } from "./world/build";

const ui = document.querySelector("#ui")!, settings = loadSettings();
if (!MAPS.some((m) => m.id === settings.map)) settings.map = MAPS[0]!.id;
const game = new Game(document.querySelector("#view")!, settings);
game.audio.setVolume(settings.volume, settings.music);
const career = new Career(), account = new Account(career, settings, (p) => { Object.assign(settings, p); saveSettings(settings); game.input.setKeys(keysFrom(settings.keys)); if (game.world) game.hold(); }), menu = new Menu(game, settings, account);
game.xp = () => account.totals.xp + career.pending(game.score); const up = levelUp(game.xp, () => game.score.xp, () => account.user?.name ?? null, (small) => game.audio.play("levelup", { bus: "ui", gain: small ? 0.55 : 1, vary: 0 }), () => Math.max(game.felt + GAP, game.hud.textUntil)), told = account.onChange; account.onChange = () => { up.rebase(); told(); showLevel(); };
const showLevel = () => game.hud.level(game.levelling ? game.xp() : null), moved = () => { up.watch.bank(); game.live?.level(levelFor(game.xp())); showLevel(); };
career.onBank = () => { moved(); void account.sync(); }; game.onXp = moved; onSettings.add(() => account.changed()); const signedIn = account.refresh();
ui.append(game.hud.root, menu.root, up.root);
const stats = new Stats(settings, () => game.score, () => levelFor(game.xp()));
game.onScore = (s) => career.bank(s);
game.onPhase = (p, r) => { if (p !== "playing") career.bank(game.score, r?.won); menu.show(p, r); stats.phase(p, r?.won); if (p === "playing") showLevel(); };
// most people leave by closing the tab
addEventListener("pagehide", () => { career.bank(game.score); stats.end(true); account.flush(); });

// every file three.js loads counts, by its size, and so do the bake fetches in world.ts; the total grows as the map reveals what it needs
const unwatch = boot.watch(DefaultLoadingManager);
boot.expect(settings.map); boot.stage("Signing in", 0.06);
try {
  // your own gun and keys if they come quickly, without holding the game up for a slow server
  await Promise.race([signedIn, new Promise((r) => setTimeout(r, 1500))]);
  boot.stage("Setting the light", 0.08);
  game.onStage = (t, last) => last ? boot.build(t) : boot.stage(t); await game.load(settings.map, unwatch);
  game.audio.playMusic("music_menu");
  menu.show("menu");
  addEventListener("pointerdown", () => void game.audio.start(), { once: true });
  let last = performance.now();
  const loop = (t: number) => { const dt = (t - last) / 1000; last = t; game.frame(dt); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  requestAnimationFrame(() => requestAnimationFrame(() => boot.done()));
  Object.assign(window, { game, menu, ready: true });
} catch (e) {
  boot.fail(`Could not start: ${(e as Error).message}. This needs a browser with WebGL 2.`);
  throw e;
}
