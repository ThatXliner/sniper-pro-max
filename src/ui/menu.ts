import { at as file } from "../engine/files";
import { report } from "../engine/autotune";
import { buildLabel } from "../engine/build";
import { CONTROLS, GROUPS, PRESETS, presetOf, type Graphics, type Pins } from "../engine/graphics";
import { costliest, measuredOn, presetSaves } from "../engine/cost";
import { SLOTS, slotFor } from "../engine/own";
import { ACTIONS, bind, gunOn, keyName, keysFrom, SLOTS_PER_ACTION, type Action } from "../engine/keys";
import { characterOf } from "../game/characters";
import { DIFFICULTY, LEVELS, levelOf, online, SENS, TURN, saveSettings, weaponOf, type Mode, type Settings } from "../game/config";
import type { Account } from "../net/account";
import type { Game, Phase, Result } from "../game/game";
import { takeFirst } from "../game/outfit";
import type { Bench } from "../game/viewmodel";
import { freshCode, readInvite, roomCode } from "../net/invite";
import { PLACED, label } from "../net/glicko";
import { RULES } from "../net/protocol";
import type { Found } from "../net/search";
import { CATALOGUE, YARD, cardOf } from "../world/catalogue";
import { accountPanel } from "./account";
import { CharacterScreen, powerIcon } from "./character";
import { rank } from "./badge";
import { boot } from "./boot";
import { button, h, slider } from "./dom";
import { hideTip, info } from "./info";
import { lineupMark } from "./lineup";
import { gear, glance } from "./glance";
import { SearchCard, ladder } from "./ladder";
import { LoadoutScreen } from "./loadout";
import { Lounge } from "./lounge";
import { howto, type Tab } from "./howto";
import { rack } from "./lobby";
import { MapPicker } from "./maps";
import { far, line, record, tally } from "./record";
import type { Highlights, ReelScreen } from "./reel";
import { cap, crowd, switches, tools } from "./sandbox";
import { connected, kept } from "../engine/offline";
import { gallery, paused as held } from "./tutorial";
import { runOf } from "../game/tutorial";

type Opt<T> = { v: T; label: string; note?: string };
/** Seconds the card that says who you got stays up before the match loads. */
const FOUND = 3;

const CREDITS = `
<h2>Credits</h2>
<p>Music by Kevin MacLeod (incompetech.com), licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>: “Ibn Al-Noor”, “Desert City”, “Mesmerize”, “Beauty Flow”, “Bossa Antigua”, “Rising Tide”, “Finding the Balance”.</p>
<p>The Brown Bess is real flintlocks, recorded by <a href="https://freesound.org/people/aaronsiler/sounds/128979/" target="_blank" rel="noopener">aaronsiler</a> and <a href="https://freesound.org/people/J8054/sounds/648749/" target="_blank" rel="noopener">J8054</a> and remixed, under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>
<p>The firework is remixed from “Fireworks, Crackle, A” by <a href="https://freesound.org/people/InspectorJ/sounds/328864/" target="_blank" rel="noopener">InspectorJ</a> under CC BY 4.0, and “Fireworks Rocket” by <a href="https://freesound.org/people/qubodup/sounds/238955/" target="_blank" rel="noopener">Iwan Gabovitch</a> under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>.</p>
<p>Skip’s teleport is real breaths, coats and thuds, recorded by abrmy, helhel, saturdaysoundguy, NIKOKnecht, Nic3_one, NenadSimic and ani_music on Freesound (CC0).</p>
<p>Shift’s wall is real ice being cracked, struck and broken, recorded by timbreknight, Mooe, ultraaxvii, jakubp.jp, itinerantmonk108, InMotionAudio and AugustSandberg on Freesound (CC0).</p>
<p>Most other gunshots are real recordings from the Free Firearm Sound Library (CC0). Foley from OpenGameArt and Freesound contributors (CC0): Kenney, Fantozzi, Wdomino, Eipeiknip, Shamewap, qubodup, FxKid2, SypherZent, minituffy, Harrisando, sgossner (VSCO 2 CE brass, kick and timpani), Macsat-Rd (celesta) and the Versilian Community Sample Library (the level-up chime) and others.</p>
<p>Hit marker, kill and headshot sounds from Phantom Forces by StyLiS Studios.</p>
<p>Scanned surfaces, props, skies, the Mosin-Nagant and the Walther P38 are from Poly Haven (CC0). The other rifles, the knives, the grenades, the attachments, the gloves and the soldiers were modelled for this game. The hands inside the gloves are from Blender Studio's Human Base Meshes (CC0).</p>
<p>People run the way real ones were recorded: walking and running from the <a href="https://accad.osu.edu/research/motion-lab/mocap-system-and-data" target="_blank" rel="noopener">Open Motion Project</a> by ACCAD, The Ohio State University, under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>, going sideways from <a href="https://www.ianxmason.com/100style/" target="_blank" rel="noopener">The 100STYLE Dataset</a> by Ian Mason under CC BY 4.0, and sprinting from Quaternius (CC0). All of it is adapted.</p>
<p>Built with three.js and three-mesh-bvh. Type is Archivo.</p>`;

export class Menu {
  readonly root = h("div", "menu");
  private panel: "none" | "controls" | "settings" | "credits" | "howto" | "stats" | "account" | "highlights" | "loadout" | "character" | "tutorial" = "none"; /** tutorial lessons ticked to play together */ private picked = new Set<string>(); /** the key slot waiting to be told its new key */ private asking: { action: Action; slot: number } | null = null; private said = ""; private stale = false; /** which page of How to play is open */ private lesson: Tab = "movement";
  private phase: Phase = "menu"; private result: Result | null = null; private busy = false; private trouble = ""; /** a friend's room code, not used yet */ private typed = ""; private people: { rooms: { id: string; map: string; people: number; seats: number }[]; ranked: number } = { rooms: [], ranked: 0 }; private bench: LoadoutScreen; private cast: CharacterScreen; private card = new SearchCard(); /** the queue found somebody and the match is being set up */ private entering = false; /** a ranked match is loaded and waiting for a click to start */ private ready = false; /** made the first time there's something to show */ /** the lobby of the private room you're in, and whether it's what the Play page shows */ private lounge: Lounge | null = null; private lobbying = false; private starting = false; private reel: ReelScreen | null = null; private shelf: Highlights | null = null; private loading = false; /** whether the reel has the right-hand side */ private watching = false;
  private maps = new MapPicker((id) => { this.s.map = id; this.save(); this.click(); /* the room code and who's about depend on it, and nothing else does */ if (online(this.s.mode)) this.render(); else this.maps.show(id); }, () => void this.look());
  /** how to fly, along the bottom, while you look round a map */ private flight = h("p", "flight");
  constructor(private game: Game, private s: Settings, private account: Account) { game.onLand = () => this.landed(); account.onChange = () => this.news(); game.reel.onChange = () => this.reeled(); this.bench = new LoadoutScreen(game, s, () => () => this.go("character"), () => account.totals); this.cast = new CharacterScreen(game, s); game.onLost = (why) => { this.trouble = why; this.render(); }; game.onSearch = () => this.sought(); this.invited(); void this.count(); for (const t of ["online", "offline"]) addEventListener(t, () => { if (this.phase !== "playing" && this.panel === "none" && !this.busy) this.render(); }); setInterval(() => { if (this.phase === "menu" && online(s.mode)) void this.count(); }, 10000); this.render(); window.addEventListener("keydown", (e) => { if (this.asking) this.answer(e.code, e); else this.key(e); }, true); window.addEventListener("mousedown", (e) => { if (this.asking) this.answer(`Mouse${e.button}`, e); }, true); setInterval(() => void this.freshen(), 120000); document.addEventListener("visibilitychange", () => { if (!document.hidden) void this.freshen(); }); }
  /** Notices when a newer build has gone live while this tab sat open. */
  private async freshen() {
    if (this.stale || this.phase === "playing" || !import.meta.env.PROD) return;
    try { const mine = document.querySelector<HTMLScriptElement>("script[type=module][src]")?.getAttribute("src"), now = /<script[^>]+src="([^"]+)"/.exec(await (await fetch("/", { cache: "no-store" })).text())?.[1]; if (mine && now && mine !== now) { this.stale = true; if (this.panel === "none" && !this.busy) this.render(); } } catch { /* try again next time */ }
  }
  /** Opens the game a link points at. */
  private invited() { const at = new URLSearchParams(location.search).get("join"); if (at === null) return; history.replaceState(null, "", location.pathname); if (!this.enter(at)) this.trouble = "That link doesn't lead to a game."; else if (this.game.lobbied) setTimeout(() => void this.room()); }
  /** Sets up for the private game behind a code or link. False if it isn't one. */
  private enter(text: string) { const to = readInvite(text); if (!to || to.kind !== "live") return false; Object.assign(this.s, { mode: "private", map: to.map, code: to.code }); this.save(); return true; }
  private async count() { try { this.people = await (await fetch("/live/status")).json() as Menu["people"]; const e = this.root.querySelector(".online"), n = this.root.querySelector(".here"); if (e) e.textContent = this.playing(); if (n) n.textContent = this.here(); } catch { /* the number is a nicety */ } }
  /** Everyone playing with other people just now. */
  private here() { const n = this.people.rooms.reduce((t, r) => t + r.people, this.people.ranked); return `${n} online`; }
  private playing() { const r = this.people.rooms.reduce<Menu["people"]["rooms"][number] | null>((a, b) => (a && a.people >= b.people ? a : b), null); return r?.people ? `${r.people} ${r.people === 1 ? "person" : "people"} playing ${cardOf(r.map)?.name ?? r.map} now. You join them.` : "Nobody playing yet. Bots hold the seats until people come."; }
  /** The room code and the ways in to a private game, then your name. Live and ranked only have the name. */
  private live() {
    const s = this.s, out: HTMLElement[] = [], priv = s.mode === "private";
    if (priv) {
      const code = roomCode({ kind: "live", map: s.map, code: s.code }), f = h("fieldset", "choice live", "<legend>Your room</legend>"), row = h("div", "room", `<output>${code}</output>`), p = h("p", "", "Send friends this code. Bots fill the empty seats."), b = button("link", "Copy link", async () => { this.click(); const url = `${location.origin}/?join=${code}`; try { await navigator.clipboard.writeText(url); b.textContent = "Copied"; } catch { p.textContent = url; } }); row.append(b); f.append(row, p); out.push(f);
    }
    const field = (label: string, set: Partial<HTMLInputElement>, enter: (i: HTMLInputElement) => void) => { const n = h("label", "called", `<span>${label}</span>`), i = Object.assign(document.createElement("input"), { spellcheck: false, autocomplete: "off" }, set); i.onkeydown = (e) => { if (e.key === "Enter") enter(i); }; n.append(i); return n; };
    const n = h("div", "fields"); n.append(field("Your name", { maxLength: 16, placeholder: "Guest", value: s.name, oninput: (e) => { s.name = (e.target as HTMLInputElement).value; this.save(); } }, (i) => i.blur()));
    if (priv) n.append(field("Got a code?", { placeholder: "Type it here", className: "code", value: this.typed, oninput: (e) => { this.typed = (e.target as HTMLInputElement).value; } }, () => void this.play()));
    out.push(n); return out;
  }
  /** The row of modes, in the two groups it's split into, with a line about the one picked. */
  private modes() {
    const s = this.s, f = h("fieldset", "choice modes", "<legend>Match</legend>"), groups = h("div", "groups"), notes: Record<Mode, string> = {
      skirmish: `You and seven bots against theirs. If nobody gets there in ${RULES.live.limit / 60} minutes, whoever's ahead wins.`, endless: "No score limit. Stay as long as you like.", sandbox: "You, the map and as many bots as you like. No clock, no score, no way to lose. Set one bot for a 1v1.", watch: "Two full squads of bots go at it and you just watch, through one's eyes or over their shoulder, like a stream. Nobody can see you and nothing counts.", tutorial: "Lessons from the Tutorial, one move or trick at a time.",
      live: this.playing(), private: "Your own room, with a code to send. Bots fill the empty seats.", ranked: `One on one against somebody near your rank. First to ${RULES.ranked.goal}, or ahead after ${RULES.ranked.limit / 60} minutes. Leaving for good counts as a loss.`,
    };
    const group = (title: string, sub: string, list: [Mode, string][]) => {
      const g = h("div", "group", `<h4>${title}<i>${sub}</i></h4>`), row = h("div", "opts");
      for (const [v, name] of list) { const b = h("button", `${v === s.mode ? "on" : ""} ${v === "ranked" ? "ladderpick" : ""}`, name) as HTMLButtonElement; b.type = "button"; b.setAttribute("aria-pressed", String(v === s.mode)); b.onclick = () => { s.mode = v; if (v === "private" && !s.code) s.code = freshCode(); if (online(v)) void this.count(); this.save(); this.click(); this.render(); }; row.append(b); }
      g.append(row); return g;
    };
    groups.append(group("On your own", "against bots", [["skirmish", `First to ${RULES.live.goal}`], ["endless", "Endless"], ["sandbox", "Sandbox"], ["watch", "Watch"]]), group("With people", connected() ? `<span class="here">${this.here()}</span>` : "needs a connection", [["live", "Live"], ["private", "Private"], ["ranked", "Ranked"]]));
    if (!connected()) { groups.lastElementChild!.classList.add("away"); if (online(s.mode)) notes[s.mode] = "You're offline. Playing with people needs a connection, but bots and the sandbox work without one."; }
    const note = h("p", s.mode === "live" && connected() ? "online" : "", notes[s.mode]); f.append(groups, note);
    // until you've done a lesson, the tutorial is offered to you whatever you've picked
    return f;
  }
  /** Turns to another page. */
  private go(to: Menu["panel"], at?: Bench) { this.asking = null; if (this.panel === "loadout" || this.panel === "character") this.bench.close(); if (this.panel === "highlights") this.shelf?.close(); if (this.panel === "none") this.reel?.stop(); /* another page opens at its top */ if (to !== this.panel) for (const e of this.root.querySelectorAll(".sheet, main")) e.scrollTop = 0; this.panel = to; if (to === "tutorial" && !this.s.toured) { this.s.toured = true; this.save(); } if (to === "loadout") this.bench.open(at); if (to === "character") this.cast.open(); this.render(); }

  show(p: Phase, r?: Result) { if (r?.rated) this.account.rating = { r: r.rated.r, rd: r.rated.rd, wins: r.rated.wins, losses: r.rated.losses }; if (!this.game.search && !this.entering) this.card.show(null); this.asking = null; this.bench.close(); this.reel?.stop(); this.shelf?.close(); /* a public room's break has screens of its own */ this.watching = (p === "over" || p === "menu") && !this.game.live?.room; this.phase = p; this.result = r ?? null; this.panel = "none"; this.root.dataset.phase = p; this.root.classList.toggle("on", p !== "playing"); this.render(); }
  /** The account has something new to say. Not worth losing what you're typing or doing over. */
  private news() { if (this.phase === "playing" || this.busy || this.asking || !["none", "stats", "account"].includes(this.panel) || (this.panel !== "account" && document.activeElement?.tagName === "INPUT")) return; this.render(); }
  /** There's more of the reel than there was. */
  private reeled() { if (this.phase === "playing" || this.busy || this.asking) return; if (this.reel?.root.isConnected && this.game.reel.best.length) this.reel.update(this.phase === "paused"); else if (this.panel === "none" && document.activeElement?.tagName !== "INPUT") this.render(); }
  private skip() { this.watching = false; this.reel?.stop(); this.click(); this.render(); }
  /** The parts that show clips, fetched the first time they're wanted. */
  private async films() { if (this.loading) return; this.loading = true; try { const [m, { Theatre }] = await Promise.all([import("./reel"), import("../game/theatre")]), t = new Theatre(this.game); this.reel = new m.ReelScreen(this.game, t, () => this.skip()); this.shelf = new m.Highlights(this.game, this.s, t); this.render(); } catch { /* a newer build has gone live; the rest of the menu still works */ } finally { this.loading = false; } }
  /** The reel, when there is one and you haven't skipped it. */
  private screening() { if (!this.watching || !this.game.reel.best.length) return null; if (!this.reel) { void this.films(); return null; } this.reel.update(this.phase === "paused"); return this.reel.root; }
  private kept() { if (!this.shelf) { void this.films(); return [h("section", "sheet shelf", "<h2>Highlights</h2>")]; } void this.shelf.open(); return [this.shelf.list, this.shelf.stage]; }
  /** Where your stats are kept. */
  private where() { const u = this.account.user, p = h("p", "", u ? "Kept on your account, wherever you play." : "Kept in this browser only. "); if (!u) p.append(button("link", "Sign in to keep them", () => { this.click(); this.go("account"); })); return p; }
  private save() { saveSettings(this.s); }
  private click() { this.game.audio.play("ui_click", { bus: "ui" }); }

  private key(e: KeyboardEvent) {
    // Ctrl or Cmd with - or 0 is the browser's own zoom
    if (e.ctrlKey || e.metaKey) return;
    if (this.phase === "playing" || this.game.input.locked || (e.code === "Escape" && this.game.input.justFreed) || (e.target as HTMLElement).tagName === "INPUT") return;
    // among the posters they move between maps, not guns
    if (e.code.startsWith("Arrow") && (e.target as HTMLElement).closest(".wall")) return;
    if (e.code === "Escape" && this.panel !== "none") { if (this.panel !== "loadout" || !this.bench.back()) this.go("none"); return; }
    if (e.code === "Escape" && this.watching && this.reel?.root.isConnected) { this.skip(); return; }
    if (e.code === "Space") { e.preventDefault(); if (!e.repeat && this.panel === "tutorial") { if (this.picked.size && this.phase === "menu") this.learn([...this.picked]); } else if (!e.repeat && this.panel !== "controls") void this.play(); return; }
    if (this.panel === "loadout") { this.bench.key(e); return; } if (this.panel === "character") { this.cast.key(e); return; }
    if (this.panel === "none") { const n = this.s.loadouts.length, d = gunOn(e.code), by = e.code === "ArrowRight" ? 1 : e.code === "ArrowLeft" ? n - 1 : 0; if (this.s.loadouts[d]) this.pick(d); else if (by) { this.pick((this.s.pick + by) % n); e.preventDefault(); } }
    if (e.code === "Enter" && (e.target as HTMLElement).tagName !== "BUTTON") void this.play();
  }
  private pick(i: number) { takeFirst(this.s, i); this.click(); this.game.hold(); this.render(); }

  /** `fresh` gives up the life you paused in for a new one, with whatever you've picked. */
  async play(fresh = false) {
    if (this.busy) return;
    const run = !!this.game.run; if (!run && this.s.mode === "ranked" && this.phase !== "paused" && !this.ready && !this.account.user) { this.trouble = "Ranked needs an account, so your rating follows you."; this.go("account"); return; }
    if (this.phase !== "paused" && !connected()) {
      if (!run && online(this.s.mode)) { this.trouble = "You're offline. Pick a match against bots, or the sandbox."; this.render(); return; }
      const map = run ? YARD.id : this.s.map; if (this.game.world?.def.id !== map && !(await kept([map])).has(map)) { this.trouble = "That map isn't downloaded yet. Pick one you've played before."; this.render(); return; }
    }
    if (!run && this.typed.trim() && this.phase !== "paused" && online(this.s.mode)) { const ok = this.enter(this.typed); if (ok) this.typed = ""; this.trouble = ok ? "" : "That isn't a room code."; this.render(); if (!ok) return; }
    if (!run && this.game.lobbied && this.phase !== "paused") { await this.room(); return; }
    this.busy = true; this.reel?.stop(); this.shelf?.close();
    void this.game.audio.start().then(() => {});
    void this.game.input.lock(); this.trouble = ""; this.root.querySelector(".trouble")?.remove();
    try {
      if (this.phase === "paused") this.game.resume(fresh);
      else if (this.ready) { this.ready = false; this.card.show(null); this.game.start(); }
      else { this.game.leaveOther();
        // a public room is on whatever map it's on, and in its break the screens between matches take you in
        if (!run && this.s.mode === "live") { if (!this.game.live) this.root.querySelector(".play")!.textContent = "Joining"; await this.game.join(); if (this.game.live?.poll) return; }
        const map = run ? YARD.id : this.s.mode === "live" ? this.game.live!.map : this.s.map; if (!this.game.has(map)) await boot.over(map, this.game.mode, (after) => this.game.load(map, after));
        if (run) { /* nothing to find or join */ } else if (this.s.mode === "ranked") { this.game.seek(); this.card.show(this.game.search); } else if (online(this.s.mode)) { if (!this.game.live) this.root.querySelector(".play")!.textContent = "Joining"; await this.game.join(); await this.nextRound(); }
        this.game.start(); }
    } catch (e) { this.trouble = (e as Error).message; document.exitPointerLock?.(); this.render(); } finally { this.busy = false; }
  }

  /** Plays these tutorial lessons back to back, leaving whatever you're in for them. */
  private learn(ids: string[]) { if (this.busy) return; this.click(); if (this.phase !== "menu") this.game.toMenu(); this.game.run = runOf(ids); this.picked.clear(); this.panel = "none"; void this.play(); }

  /** Joins the private room the settings ask for, and shows its lobby. */
  private async room() {
    if (this.busy || this.lobbying) return; this.busy = true; this.trouble = ""; const go = this.root.querySelector(".play"); if (go) go.textContent = "Joining";
    try { this.game.leaveOther(); await this.game.join(); this.lobbying = true; } catch (e) { this.trouble = (e as Error).message; } finally { this.busy = false; this.render(); }
  }
  /** Goes from the lobby into the match the room is playing. */
  private async begin() {
    const live = this.game.live; if (this.busy || !live?.rules || live.lobby) return; this.busy = true; this.starting = false; this.reel?.stop(); void this.game.audio.start().then(() => {}); void this.game.input.lock();
    try { const map = live.rules.map; if (!this.game.has(map)) await boot.over(map, this.s.mode, (after) => this.game.load(map, after)); await this.nextRound(); this.game.start(); }
    catch (e) { this.trouble = (e as Error).message; document.exitPointerLock?.(); this.lobbying = !!this.game.live?.rules; this.render(); } finally { this.busy = false; }
  }
  /** Puts the menu away and flies round the picked map until Esc. */
  private async look() {
    if (this.busy) return; this.busy = true; this.click(); this.reel?.stop(); this.shelf?.close(); void this.game.audio.start(); const g = this.game, asked = g.input.lock(), map = (this.lobbying && g.live?.rules?.map) || this.s.map;
    try {
      if (!g.has(map)) await boot.over(map, this.s.mode, (after) => g.load(map, after));
      // the mouse is only yours a moment after the browser has said yes. Without it, or after Esc while the map loaded, the menu stays
      await asked; for (let i = 0; i < 20 && !g.input.locked; i++) await new Promise((r) => setTimeout(r, 25)); if (!g.input.locked || this.phase === "playing") return;
      const k = (a: Action) => `<kbd>${g.key(a)}</kbd>`; this.flight.innerHTML = `${k("forward")}${k("left")}${k("back")}${k("right")}to fly, ${k("sprint")}for faster, <kbd>Esc</kbd>to go back`; this.root.after(this.flight); void this.flight.offsetWidth; this.flight.classList.add("on"); this.root.classList.add("away"); this.root.inert = true; g.tour();
    } catch (e) { this.trouble = (e as Error).message; document.exitPointerLock?.(); this.render(); } finally { this.busy = false; }
  }
  private landed() { this.root.classList.remove("away"); this.root.inert = false; this.flight.classList.remove("on"); }
  /** The private room's lobby, made once for each room you're in. */
  private lobby() {
    const live = this.game.live!; if (this.lounge?.live !== live) this.lounge = new Lounge(live, { code: () => roomCode({ kind: "live", map: this.s.map, code: this.s.code }), click: () => this.click(), leave: () => { this.click(); this.game.toMenu(); }, look: () => void this.look(), join: () => void (this.phase === "paused" ? this.play() : this.begin()), start: () => { this.starting = true; setTimeout(() => (this.starting = false), 4000); void this.game.input.lock(); live.ask({ t: "start" }); }, change: () => { /* the match has begun without you, so here is the way in */ if (!live.lobby) this.game.endTour(); if (this.starting && !live.lobby) void this.begin(); } });
    return this.lounge.root;
  }

  /** Counts down the break between rounds, if you arrive in one. */
  private async nextRound() {
    const go = this.root.querySelector(".play"), live = this.game.live; let held = false;
    while (live && live.rest > 0) { if (document.pointerLockElement) held = true; else if (held) throw new Error(""); if (go) go.textContent = `Next round in ${Math.ceil(live.rest)}`; await new Promise((r) => setTimeout(r, 100)); }
    if (!this.game.live) throw new Error(this.trouble || "Lost the connection to that game.");
  }

  /** The queue has news: it found somebody, or it fell through. */
  private sought() { const s = this.game.search; this.card.show(s); if (s?.found && !this.entering) void this.matched(s.found); }
  /** Shows who you got for a moment, still warming up, then moves to the match on the map the server picked. */
  private async matched(f: Found) {
    this.entering = true; this.game.audio.play("ui_click", { bus: "ui" }); await new Promise((r) => setTimeout(r, FOUND * 1000));
    if (this.game.search?.found !== f) { this.entering = false; return; }
    this.busy = true; this.trouble = "";
    try { await (this.game.has(f.map) ? this.game.match(f) : boot.over(f.map, "ranked", () => this.game.match(f))); this.card.show(null); this.render(); if (this.game.input.locked) { this.game.start(); } else this.ready = true; }
    catch (e) { this.trouble = (e as Error).message; this.card.show(null); this.game.toMenu(); }
    finally { this.busy = false; this.entering = false; this.render(); }
  }

  /** With `tip`, the options are explained behind an ⓘ by the title instead of under them. */
  private choice<T extends string>(title: string, opts: Opt<T>[], cur: T, set: (v: T) => void, tip?: string) {
    const f = h("fieldset", "choice", `<legend>${title}</legend>`), row = h("div", "opts"); if (tip) f.querySelector("legend")!.append(info(tip, f.querySelector("legend")!.firstChild!.textContent!.trim()));
    for (const o of opts) { const b = h("button", o.v === cur ? "on" : "", o.label) as HTMLButtonElement; b.type = "button"; b.setAttribute("aria-pressed", String(o.v === cur)); b.dataset.pick = `${title}/${o.v}`; b.onclick = (e) => { set(o.v); this.save(); this.click(); this.render(); /* everything was drawn again, and somebody on the keyboard goes on from here */ if (!e.detail) this.root.querySelector<HTMLElement>(`[data-pick="${CSS.escape(b.dataset.pick!)}"]`)?.focus({ preventScroll: true }); }; row.append(b); }
    f.append(row); if (!tip) f.append(h("p", "", opts.find((o) => o.v === cur)?.note ?? "")); return f;
  }
  private slider(label: string, v: number, min: number, max: number, step: number, set: (v: number) => void, fmt: (v: number) => string) { return slider(label, v, min, max, step, set, fmt, () => this.save()); }
  private toggle(label: string, v: boolean, set: (v: boolean) => void, tip?: string) { const l = h("label", "toggle", `<input type="checkbox" ${v ? "checked" : ""}/><span>${label}</span>`); l.querySelector("input")!.onchange = (e) => { set((e.target as HTMLInputElement).checked); this.save(); }; if (tip) l.append(info(tip, label)); return l; }

  /** Who you are and what you're holding, beside them. */
  private you() {
    const d = h("section", "yours"), r = this.game.primary, l = this.game.loadout, who = characterOf(this.s.tool), paused = this.phase === "paused", bench = (at?: Bench) => { this.click(); this.go("loadout", at); };
    if (paused) d.append(h("div", "gun", `<img src="${file(`/ui/${l.rifle}.webp`)}" alt="" draggable="false"/>`)); else d.append(button("whoami", `${powerIcon(who)}<b>${who.name}</b><span>${who.power}${who.carry ? ` on ${this.game.key("tool")}` : ""}</span>`, () => { this.click(); this.go("character"); }));
    if (!paused && this.phase !== "over") d.prepend(this.s.mode === "ranked" ? ladder(this.account, () => { this.click(); this.go("account"); }) : rank(this.account.totals.xp)); const name = h("h2", ""), edit = button("", r.name, () => bench()); edit.ariaLabel = `${r.name}: edit loadout`; name.append(edit); d.append(name, h("p", "tally-of", tally(this.account.totals, r.name)), paused ? glance(r) : h("p", "", r.blurb), gear(l, bench), this.other(() => bench("second")), button("edit", "Edit loadout", () => bench())); return d;
  }
  /** The gun in slot 2, in one line. */
  private other(go: () => void) { const r = weaponOf(this.s.second)!, b = button("other", `<img src="${file(`/ui/${r.id}.webp`)}" alt="" draggable="false"/><span>Second gun</span><b>${r.name}</b>`, go); b.ariaLabel = `Second gun: ${r.name}. Change`; return b; }
  /** What a paused match says first: whether you'll come back with something else, and a way to start over from anywhere. */
  private halt() {
    const d = h("section", "halt", "<h1>Paused</h1>"), { changed, name } = this.game.next, live = !!this.game.live, box = this.game.sandbox, n = this.game.reel.best.length; if (n && !box && !this.watching) d.append(button("edit", `Watch your highlights so far (${n})`, () => { this.click(); this.watching = true; this.render(); }));
    if (changed && !box) d.append(h("p", "", live ? `You'll come back with <b>${name}</b>.` : `Waiting for your next spawn: <b>${name}</b>.`)); if (this.game.living) d.append(button("solid", "Respawn", () => void this.play(true))); return d;
  }
  private setup() {
    const s = this.s, k = h("section", "setup"), opts = h("div", "more"), paused = this.phase === "paused", tutor = paused ? this.game.tutorial : null, box = paused && !tutor ? this.game.sandbox : null, sandbox = s.mode === "sandbox";
    if (tutor) { k.append(h("h1", "", "Paused"), held(tutor, s.lessons, () => { this.click(); void this.play(); }, () => { this.click(); this.go("tutorial"); })); return k; }
    if (paused) k.append(this.halt()); else if (this.phase === "over" && this.result) k.append(this.report(this.result));
    const done = this.phase === "over" && !!this.result?.rated;
    if (!paused && !done) {
      const ranked = s.mode === "ranked"; this.maps.show(s.map); if (connected()) this.maps.away(null); else void kept(CATALOGUE.map((m) => m.id)).then((r) => { if (this.game.world) r.add(this.game.world.def.id); this.maps.away(r); }); k.append(this.modes(), ranked ? h("fieldset", "choice", `<legend>Map</legend><p>The server picks one of all ${CATALOGUE.length} when it finds you someone.</p>`) : this.maps.root); if (online(s.mode) && !ranked) opts.append(...this.live());
    }
    if (!online(s.mode) || (s.mode === "private" && !paused)) { const bots = this.choice(sandbox ? "How good they are" : "Bots", LEVELS.map((d) => ({ v: d, label: DIFFICULTY[d].name, note: DIFFICULTY[d].blurb })), levelOf(s), (v) => { if (box) box.train(v); else if (sandbox) s.sandbox.level = v; else { if (s.mode === "watch") s.watch = v; else s.difficulty = v; if (paused) this.game.train(); } }); bots.querySelector("legend")!.append(lineupMark()); opts.append(bots); }
    const legs = this.choice("Legs", [{ v: "classic", label: "Classic", note: "Sprint, slide, dive, hop, climb." }, { v: "flow", label: "Flow", note: "Adds wall running, jumping off walls and a double jump." }], s.legs, (v) => { s.legs = v; }); opts.append(legs);
    if (sandbox) { const redo = () => { this.save(); this.click(); this.render(); }; opts.prepend(crowd(box?.count ?? s.sandbox.bots, (n) => { if (box) box.crowd(n); else s.sandbox.bots = n; redo(); }, box ? cap(this.game, "clear") : ""), legs); if (box) opts.prepend(tools(this.game, () => void this.play())); opts.append(switches(this.game, s.sandbox, box, redo)); }
    if (!done) k.append(opts); return k;
  }
  private settings() {
    const s = this.s, g = this.game, d = h("section", "sheet", "<h2>Settings</h2>"), vol = () => g.audio.setVolume(s.volume, s.music), pct = (v: number) => `${Math.round(v * 100)}%`;
    d.append(this.slider("Mouse sensitivity", Math.log(s.sens), Math.log(SENS.min), Math.log(SENS.max), 0.005, (v) => (s.sens = +Math.exp(v).toPrecision(3)), (v) => `${Math.exp(v).toFixed(2)}, ${((TURN * Math.exp(v) * 180) / Math.PI).toFixed(3)}° per count`), this.matchTurn(), this.slider("Speed while aiming", s.scopeSens, 0.1, 2, 0.02, (v) => (s.scopeSens = v), pct), this.slider("Field of view", s.view, 60, 110, 1, (v) => (s.view = v), (v) => `${v}°`), this.slider("Sound", s.volume, 0, 1, 0.01, (v) => { s.volume = v; vol(); }, pct), this.slider("Music", s.music, 0, 1, 0.01, (v) => { s.music = v; vol(); }, pct), this.slider("Camera shake", s.shake, 0, 1.5, 0.05, (v) => (s.shake = v), pct),
      this.graphics(),
      this.choice("Mouse wheel", [{ v: "kinetic", label: "Kinetic" }, { v: "discrete", label: "Discrete" }], s.wheel, (v) => { s.wheel = v; g.input.wheelMode = v; }, "Kinetic: one roll of the wheel swaps guns once, however many clicks it has. Let it rest a moment to swap back.\nDiscrete: every click of the wheel is a swap."),
      this.toggle("Enemy markers", s.markers, (v) => (s.markers = v), "A mark over enemies you can see, offline only."), this.toggle("Centre dot", s.dot, (v) => (s.dot = v), "A dot in the middle of the screen when you aren't scoped."), this.toggle("Speed effects", s.speedFx, (v) => (s.speedFx = v), "Colour fringe, a wider view and action lines in slides and big jumps."), this.toggle("FPS counter", s.fps, (v) => (s.fps = v)), this.toggle("Toggle scope", s.toggleAds, (v) => (s.toggleAds = v), "Right click scopes in and out, so you don't have to hold it."), this.toggle("System pointer speed", s.systemMouse, (v) => { s.systemMouse = v; g.input.raw = !v; }, "Uses the pointer speed and acceleration set in your computer's settings. Off, the game reads your mouse directly."), this.toggle("Invert vertical look", s.invertY, (v) => (s.invertY = v)), this.toggle("Keep highlights", s.clips, (v) => (s.clips = v), "Keeps your best moments after a match."), this.sounds());
    return d;
  }
  /** Whether the controls under the graphics presets are out. */ private advanced = false;
  private graphics() {
    const s = this.s, own = presetOf(s.graphics), now = s.auto ? "auto" : own, set = (g: Graphics) => { s.auto = false; s.graphics = g; this.game.retune(); }, pin = (pins: Pins) => { s.pins = pins; this.game.retune(); }, d = h("div", "graphics");
    d.append(this.choice("Graphics", [{ v: "auto", label: "Auto" }, { v: "high", label: "High" }, { v: "medium", label: "Medium" }, { v: "low", label: "Low" }, ...(now === "custom" ? [{ v: "custom" as const, label: "Custom" }] : [])], now, (v) => { if (v === "auto") { s.auto = true; this.game.retune(); } else if (v !== "custom") set({ ...PRESETS[v] }); }, `Auto: tunes itself to your computer, and leaves alone what you pick in Advanced.\nHigh: everything on.\nMedium: a slightly softer picture. A frame takes about ${presetSaves("medium")} less time.\nLow: for laptops on battery. A frame takes about ${presetSaves("low")} less time.${now === "custom" ? "\nCustom: your own mix from Advanced." : ""}`));
    if (s.auto) {
      const { tuned } = this.game; d.append(h("p", "auto", report(tuned)));
      const row = h("div", "tuning"), act = (label: string, f: () => void) => button("link", label, () => { f(); this.save(); this.click(); this.render(); });
      row.append(act("Bake", () => set({ ...s.graphics })), info("Keeps the graphics as they are now, as your own mix, and turns Auto off.", "Bake")); if (tuned?.saved) row.append(act("Reset auto-tune", () => this.game.forget())); d.append(row);
    }
    const more = button("link", this.advanced ? "Hide advanced" : "Advanced", () => { this.advanced = !this.advanced; this.click(); this.render(); }); more.setAttribute("aria-expanded", String(this.advanced)); d.append(more); if (!this.advanced) return d;
    const first = h("p", "measured", "Costliest first"); first.append(info(measuredOn(), "the costs"));
    const costs = costliest(); d.append(first, ...GROUPS.flatMap((name) => [h("h3", "", name), ...costs.filter(({ id }) => CONTROLS[id].group === name).map(({ id, size, says }) => { const { label, note, levels } = CONTROLS[id], f = this.choice(`${label} <small${size === "Big cost" ? ' class="big"' : ""}>${size}</small>`, levels.map(([name], i) => ({ v: String(i), label: name })), String(s.graphics[id]), (v) => (s.auto ? pin({ ...s.pins, [id]: +v }) : set({ ...s.graphics, [id]: +v })), `${note}\n${says}`); f.classList.add("dial");
      if (s.auto && id in s.pins) f.append(button("link", "Let Auto pick", () => { const { [id]: _, ...rest } = s.pins; pin(rest); this.save(); this.click(); this.render(); })); return f; })]));
    return d;
  }
  private sounds() {
    const a = this.game.audio, d = h("div", "own", "<h3>Your own sounds</h3>"), say = h("p"), all = document.createElement("input"); all.type = "file"; all.accept = "audio/*"; all.multiple = true; all.hidden = true; all.dataset.slot = "all";
    all.onchange = async () => {
      const files = [...(all.files ?? [])], lost = files.filter((f) => !slotFor(f.name)); let said = lost.length ? `Put “hit marker”, “kill” or “headshot” in the name of ${lost.map((f) => f.name).join(", ")}, or choose it below.` : "";
      for (const f of files) { const slot = slotFor(f.name); if (slot) try { await a.adopt(slot, f); } catch (e) { said = `${f.name}: ${(e as Error).message}`; } }
      this.render(); if (said) this.root.querySelector(".own p")!.textContent = said; else { await a.start(); SLOTS.forEach(({ slot }, i) => a.hit(slot, i * 0.9)); }
    };
    d.querySelector("h3")!.append(info("Use your own files in place of the default hit marker, kill and headshot sounds. They stay in this browser.", "your own sounds")); d.append(say, button("link", "Choose all three at once", () => all.click()), all);
    for (const { slot, label } of SLOTS) {
      const mine = a.own.get(slot), row = h("div", "", `<span>${label}</span>`), name = h("small"), pick = document.createElement("input"); name.textContent = mine?.name ?? "Default"; pick.type = "file"; pick.accept = "audio/*"; pick.hidden = true; pick.dataset.slot = slot;
      const hear = async () => { await a.start(); a.hit(slot); }, attempt = async (f: () => Promise<void>) => { try { await f(); this.render(); return true; } catch (e) { say.textContent = (e as Error).message; return false; } };
      pick.onchange = async () => { const f = pick.files?.[0]; if (f && await attempt(() => a.adopt(slot, f))) void hear(); };
      row.append(name, button("link", "Play", () => void hear()), button("link", mine ? "Change" : "Choose", () => pick.click()), pick); if (mine) row.append(button("link", "Use default", () => void attempt(() => a.disown(slot)))); d.append(row);
    }
    return d;
  }
  /** Copies the feel of another game: the distance that turns you once there turns you once here. */
  private matchTurn() {
    const d = h("div", "match"), b = h("button", "link", "Match my turn") as HTMLButtonElement; b.type = "button";
    b.onclick = async () => {
      this.click(); b.textContent = "Slide sideways, then click"; const n = await this.game.input.measure(b);
      if (n !== null && n >= 100) { this.s.sens = Math.min(SENS.max, Math.max(SENS.min, (Math.PI * 2) / (n * TURN))); this.save(); this.render(); } else b.textContent = n === null ? "Match my turn" : "Too short. Try again";
    }; d.append(b, info("To copy your favorite FPS game, find how far you slide the mouse there for one full turn. Then press this, slide it that far and click.", "matching your turn")); return d;
  }
  private controls() {
    const d = h("section", "sheet controls", "<h2>Controls</h2>"), keys = keysFrom(this.s.keys), list = h("div", "binds");
    for (const { id, label } of ACTIONS) {
      const row = h("div", "", `<span>${label}</span>`);
      for (let slot = 0; slot < SLOTS_PER_ACTION; slot++) { const mine = this.asking?.action === id && this.asking.slot === slot, code = keys[id][slot], b = button(`${mine ? "ask" : ""} ${code ? "" : "none"}`, mine ? "Press a key" : code ? keyName(code) : "add", () => { this.said = ""; this.asking = { action: id, slot }; this.render(); }); b.ariaLabel = `${label}, ${code ? keyName(code) : "no key"}. Change`; row.append(b); }
      list.append(row);
    }
    d.append(h("p", "say", this.asking ? "Press a key or mouse button. Esc cancels, Delete clears it." : this.said || "Click a key to change it."), list, h("p", "", "The wheel zooms when scoped and swaps guns otherwise."), button("link", "How the moves work", () => { this.click(); this.go("howto"); }));
    if (Object.keys(this.s.keys).length) d.append(button("link", "Back to the default keys", () => { this.s.keys = {}; this.said = ""; this.save(); this.game.input.setKeys(keysFrom()); this.click(); this.render(); })); return d;
  }
  /** The key somebody pressed for the slot they clicked. */
  private answer(code: string, e: Event) {
    e.preventDefault(); e.stopPropagation(); const { action, slot } = this.asking!; this.asking = null;
    if (code !== "Escape") {
      const keys = keysFrom(this.s.keys), clear = code === "Delete" || code === "Backspace", lost = bind(keys, action, slot, clear ? null : code), name = (a: Action) => ACTIONS.find((x) => x.id === a)!.label.split(/[,.]/)[0]!;
      this.said = clear ? "" : lost ? `${keyName(code)} was ${name(lost)}.${keys[lost].length ? "" : " That has no key now."}` : ""; this.s.keys = keys; this.save(); this.game.input.setKeys(keys); this.click();
    }
    if (e.type === "mousedown") addEventListener("click", (c) => { c.preventDefault(); c.stopPropagation(); }, { capture: true, once: true }); setTimeout(() => this.render());
  }
  private report(r: Result) {
    const s = r.score, d = h("section", r.rated ? "report ranked" : "report", `<h1${r.won ? "" : ' class="lost"'}>${r.won ? "You won" : `${r.foe ?? "They"} won`}</h1><p class="line">${r.you} to ${r.them} in ${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, "0")}</p>`);
    const x = r.rated; if (x) d.querySelector("h1")!.after(h("p", `rated ${x.change >= 0 ? "up" : "down"}`, `<b>${x.change > 0 ? "+" : x.change < 0 ? "−" : "±"}${Math.abs(x.change)}</b> · ${label(x.r, x.rd)}`), ...(x.why === "forfeit" ? [h("p", "why", x.won ? "They left the match, so it counts as a win." : "You left the match, so it counts as a loss.")] : []), ...(x.rd > PLACED ? [h("p", "why", "A few more matches to get a rank.")] : []));
    if (x) { d.append(button("link", "Back to the menu", () => { this.click(); this.game.toMenu(); })); return d; }
    d.append(h("dl", "", [["Kills", s.kills], ["Assists", s.assists], ["Headshots", s.kills ? `${s.heads} (${Math.round((s.heads / s.kills) * 100)}%)` : 0], ["Deaths", s.deaths], ["Accuracy", `${Math.round(s.accuracy * 100)}%`], ["Longest", far(s) || "–"], ["Best run", s.best], ["Points", s.points.toLocaleString("en")]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")));
    const used = Object.entries(s.guns).filter(([, g]) => g.kills || g.shots).sort((a, b) => b[1].kills - a[1].kills || b[1].shots - a[1].shots);
    if (used.length) d.append(h("ul", "used", used.map(([name, g]) => `<li><b>${name}</b> ${line(g, "No kills")}</li>`).join("")));
    if (!s.practice) d.append(rank(this.account.totals.xp, s.xp)); return d;
  }

  /** The strip along the top: pages on the left, everything else on the right. */
  private bar() {
    const p = this.phase, a = this.account, bar = h("header", "bar", "<strong>Sniper Pro Max</strong>"), tabs = h("nav", "tabs"), rest = h("nav"), link = (to: HTMLElement, label: string, page: Menu["panel"], cls = "") => { const b = button(`link ${cls} ${this.panel === page ? "on" : ""}`, "", () => { this.click(); this.go(this.panel === page && to === rest ? "none" : page); }); b.textContent = label; if (this.panel === page) b.setAttribute("aria-current", "page"); to.append(b); };
    link(tabs, p !== "paused" ? "Play" : this.game.tutorial ? "Lesson" : this.game.sandbox ? "Sandbox" : "Match", "none"); link(tabs, "Loadout", "loadout"); link(tabs, "Character", "character"); link(tabs, "Stats", "stats"); link(tabs, "Highlights", "highlights");
    if (this.stale && p !== "paused") { const b = button("link fresh", "Update ready. Reload", () => location.reload()); b.title = `You're on ${buildLabel().replace(/^B/, "b")}`; rest.append(b); } if (p !== "menu") rest.append(button("link", this.game.sandbox ? "Leave" : p === "over" && this.s.mode === "ranked" ? "Main menu" : "Leave match", () => { this.click(); this.game.toMenu(); }));
    if (a.known) link(rest, a.user?.name ?? "Sign in", "account", a.offer || a.setup ? "fresh" : ""); link(rest, "Tutorial", "tutorial", this.s.toured ? "" : "beckon"); link(rest, "How to play", "howto"); link(rest, "Controls", "controls"); link(rest, "Settings", "settings"); link(rest, "Credits", "credits"); bar.append(tabs, rest); return bar;
  }
  render() {
    const r = this.root, p = this.phase, studio = this.panel === "loadout" || this.panel === "character", scroll = (r.querySelector(".sheet") ?? r.querySelector("main"))?.scrollTop ?? 0, held = this.maps.root.contains(document.activeElement) ? document.activeElement as HTMLElement : null; hideTip(); r.innerHTML = ""; r.classList.toggle("studio", studio); r.classList.toggle("reading", !studio && this.panel !== "none");
    const ranked = this.s.mode === "ranked", bar = this.bar(), go = button("play", this.ready ? "Enter the match" : p === "paused" ? "Resume" : p === "over" ? (ranked ? "Find another match" : this.game.live ? "Next round" : "Again") : ranked ? (this.account.user ? "Find a match" : "Sign in to play") : "Drop in", () => void this.play()); go.title = "Space"; r.append(bar);
    if (studio) { bar.append(go); r.append(this.panel === "loadout" ? this.bench.root : this.cast.root); this.bench.measure(); return; }
    const main = h("main"); main.append(...(this.panel === "stats" ? [record(this.account.totals, p === "menu" || this.game.score.practice ? null : this.game.score, this.where())] : this.panel === "account" ? [accountPanel(this.account, this.s.name, () => this.click())] : this.panel === "settings" ? [this.settings()] : this.panel === "controls" ? [this.controls()] : this.panel === "howto" ? [howto({ key: (a) => this.game.key(a), legs: this.s.legs, toggleAds: this.s.toggleAds, tool: this.s.tool }, this.lesson, (t) => { this.lesson = t; this.click(); this.render(); }, () => { this.click(); this.go("tutorial"); })] : this.panel === "tutorial" ? [gallery({ done: this.s.lessons, picked: this.picked, play: (ids) => this.learn(ids), pick: (id) => { if (!this.picked.delete(id)) this.picked.add(id); this.click(); this.render(); }, set: (ids) => { this.picked = new Set(ids); this.click(); this.render(); } })] : this.panel === "credits" ? [h("section", "sheet credits", `${CREDITS}<p class="build">${buildLabel()}</p>`)] : this.panel === "highlights" ? this.kept() : this.lobbying && this.game.live?.rules ? [this.lobby()] : [this.setup(), this.screening() ?? this.you()]));
    const lobby = this.panel === "none" && this.lobbying && !!this.game.live?.rules, foot = h("footer"); if (this.trouble) foot.append(h("p", "trouble", this.trouble)); if (!lobby) foot.append(rack(this.s.loadouts, this.s.pick, (i) => this.pick(i)), go); r.append(main, foot); r.classList.toggle("lobby", lobby);
    (r.querySelector(".sheet") ?? main).scrollTop = scroll; if (lobby) this.lounge?.settle(); if (this.maps.root.isConnected) { this.maps.settle(); held?.focus({ preventScroll: true }); }
  }
}
