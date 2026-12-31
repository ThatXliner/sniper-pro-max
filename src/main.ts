import { DefaultLoadingManager } from "three";
import { boot } from "./ui/boot";
import { connected, heard, install, kept, remember } from "./engine/offline";
import { tend } from "./engine/depot";
import { Career } from "./game/career";
import { plus } from "./game/totals";
import { keyName, keysFrom } from "./engine/keys";
import { loadSettings, onSettings, saveSettings } from "./game/config";
import { Account } from "./net/account";
import { Game } from "./game/game";
import { Stats } from "./net/stats";
import { Menu } from "./ui/menu";
import { Between } from "./ui/between";
import { levelUp } from "./ui/levelup";
import { GAP } from "./ui/hold";
import { levelFor } from "./game/level";
import { loadMap } from "./world/build";
import { begin } from "./engine/raise";
import { fetchLight } from "./engine/world";
import { CATALOGUE, cardOf } from "./world/catalogue";

remember();
const ui = document.querySelector("#ui")!, settings = loadSettings();
if (!cardOf(settings.map)) settings.map = CATALOGUE[0]!.id;
/** With no network, a map that's downloaded: the one asked for, or else any. Null when there are none. */
const stored = async () => { const has = await kept(CATALOGUE.map((m) => m.id)); return has.has(settings.map) ? settings.map : [...has][0] ?? null; };
if (!connected()) settings.map = (await stored()) ?? settings.map;
// a small file that everything about the map waits for, and then the biggest ones. If any fails, loading the map says so
loadMap(settings.map).then(fetchLight).catch(() => {}); begin(settings.map);
const game = new Game(document.querySelector("#view")!, settings);
game.audio.setVolume(settings.volume, settings.music);
// before the menu, so the screens between public matches hear the keyboard first
const between = new Between(game);
const career = new Career(), account = new Account(career, settings, (p) => { Object.assign(settings, p); saveSettings(settings); game.input.setKeys(keysFrom(settings.keys)); if (game.world) game.hold(); }, undefined, undefined, game.runs), menu = new Menu(game, settings, account);
game.xp = () => account.totals.xp + career.pending(game.score); game.uses = () => plus(account.totals, career.unbanked(game.score)).guns; const up = levelUp(game.xp, () => game.score.xp, () => account.user?.name ?? null, (small) => game.audio.play("levelup", { bus: "ui", gain: small ? 0.55 : 1, vary: 0 }), () => Math.max(game.felt + GAP, game.hud.textUntil)), told = account.onChange; account.onChange = () => { up.rebase(); told(); };
const moved = () => { up.watch.bank(); game.live?.level(levelFor(game.xp())); };
career.onBank = () => { moved(); void account.sync(); }; game.onXp = moved; onSettings.add(() => account.changed()); const signedIn = account.refresh();
between.card = (into) => menu.kit.mount(into); between.editing = () => menu.editing;
ui.append(game.hud.root, menu.root, between.root, up.root);
const stats = new Stats(settings, () => game.score, () => levelFor(game.xp()));
game.onScore = (s) => career.bank(s);
game.onPhase = (p, r) => { if (p !== "playing") career.bank(game.score, r?.won); menu.show(p, r); stats.phase(p, r?.won); };
// most people leave by closing the tab
addEventListener("pagehide", () => { career.bank(game.score); stats.end(true); account.flush(); });

// every file three.js loads counts, by its size, and so do the bake fetches in world.ts; the total grows as the map reveals what it needs
const unwatch = boot.watch(DefaultLoadingManager);
boot.keyed = (a) => keyName(keysFrom(settings.keys)[a][0]); boot.expect(settings.map); boot.stage("Signing in", 0.06);
try {
  // your own gun and keys if they come quickly, without holding the game up for a slow server
  await Promise.race([signedIn, new Promise((r) => setTimeout(r, 1500))]);
  boot.stage("Setting the light", 0.08);
  game.onStage = (t, part, share) => part ? boot.work(t, part, share) : boot.stage(t); try { await game.load(settings.map, unwatch, true); }
  catch (e) {
    // the browser can think it's online when nothing gets through, so a map that didn't come is tried again from what's kept
    const map = await stored(); if (!map || map === settings.map) throw connected() || map ? e : new Error("You're offline and no map is downloaded yet. Open the game once with a connection");
    heard(false); settings.map = map; boot.expect(map); await game.load(map, unwatch, true);
  }
  game.audio.playMusic("menu");
  menu.show("menu");
  addEventListener("pointerdown", () => void game.audio.start(), { once: true });
  let last = performance.now();
  // the next frame is asked for first, so one that goes wrong is a frame lost and not the end of the game
  const loop = (t: number) => { requestAnimationFrame(loop); const dt = (t - last) / 1000; last = t; game.frame(dt); };
  requestAnimationFrame(loop);
  requestAnimationFrame(() => requestAnimationFrame(() => boot.done()));
  Object.assign(window, { game, menu, ready: true });
  // everything offline play keeps is half as much again as a map, so on a first visit it waits until there's a match to play
  void game.load(game.world!.def.id).finally(() => { install(); tend(); });
} catch (e) {
  boot.fail(`Could not start: ${(e as Error).message}. This needs a browser with WebGL 2.`);
  throw e;
}
