import { MOST } from "../game/rush";
import { at as file } from "../engine/files";
import { report } from "../engine/autotune";
import { buildLabel } from "../engine/build";
import { CONTROLS, GROUPS, PRESETS, presetOf, type Graphics, type Pins } from "../engine/graphics";
import { costliest, measuredOn, presetSaves } from "../engine/cost";
import { SLOTS, slotFor } from "../engine/own";
import { moodOf, type Mood } from "../engine/vibe";
import type { Song } from "../engine/mymusic";
import { ACTIONS, bind, gunOn, keyName, keysFrom, SLOTS_PER_ACTION, type Action } from "../engine/keys";
import { characterOf } from "../game/characters";
import { DIFFICULTY, LEVELS, levelOf, online, SENS, TURN, saveSettings, weaponOf, type Difficulty, type Settings } from "../game/config";
import type { Account } from "../net/account";
import type { Game, Phase, Result } from "../game/game";
import { levelFor } from "../game/level";
import { takeFirst } from "../game/outfit";
import { PRESETS as RUNS } from "../game/presets";
import { LESSONS, runOf } from "../game/tutorial";
import type { Bench } from "../game/viewmodel";
import { freshCode, readInvite, roomCode } from "../net/invite";
import { PLACED, label } from "../net/glicko";
import { RULES } from "../net/protocol";
import type { Found } from "../net/search";
import { CATALOGUE, YARD, cardOf } from "../world/catalogue";
import { HOME, openingOf } from "../game/bases";
import { placeOf } from "../game/works";
import { accountPanel } from "./account";
import { CharacterScreen, powerIcon } from "./character";
import { rank } from "./badge";
import { boot } from "./boot";
import { button, h, slider } from "./dom";
import { hideTip, info } from "./info";
import { levelPicker } from "./lineup";
import { gear, glance } from "./glance";
import { SearchCard, hex, ladder, placed, tierName, tiers } from "./ladder";
import { levelForRating } from "../game/botrank";
import { basicsLeft } from "../game/basics";
import { askBasics } from "./basics";
import { LoadoutCard } from "./kit";
import { LoadoutScreen } from "./loadout";
import { Lounge } from "./lounge";
import { howto, type Tab } from "./howto";
import { rack } from "./lobby";
import { MapPicker } from "./maps";
import { NOBODY, online as everyone, readStatus, roomSpot, roomTable, type Status } from "./rooms";
import { glimpse, far, line, record, tally } from "./record";
import type { Highlights, ReelScreen } from "./reel";
import { cap, crowd, switches, tools } from "./sandbox";
import { depot } from "../engine/depot";
import { connected, heard, kept } from "../engine/offline";
import { Downloads } from "./downloads";
import { gallery, paused as held } from "./tutorial";

const MOOD_NAMES: Record<Mood, string> = { calm: "Calm", mixed: "Mixed", intense: "Intense" };

type Opt<T> = { v: T; label: string; note?: string };
/** What each kind of legs can do, under its button. */
const LEGS = { classic: "Sprint, slide, dive, hop, climb.", flow: "Adds wall running, jumping off walls and a double jump." };
/** The parts of the Settings page. */
const PARTS = { game: "Game", controls: "Controls", graphics: "Graphics", sound: "Sound" } as const; type Part = keyof typeof PARTS;
type Page = "none" | "settings" | "credits" | "howto" | "stats" | "account" | "highlights" | "downloads" | "loadout" | "character" | "tutorial" | Drawer;
/** The pages that open beside the loadout card, over the home screen. */
const DRAWERS = ["bots", "ranked", "friends", "rooms"] as const; type Drawer = (typeof DRAWERS)[number];
const drawn = (p: Page): p is Drawer => (DRAWERS as readonly string[]).includes(p);
/** The matches against bots the home screen offers, each with a line on what it is. */
const ago = (at: number) => { const m = Math.max(0, Math.round((Date.now() - at) / 60000)), of = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`; return m < 1 ? "just now" : m < 60 ? of(m, "minute") : m < 1440 ? of(Math.round(m / 60), "hour") : of(Math.round(m / 1440), "day"); };
const AGAINST = { skirmish: `First to ${RULES.live.goal}`, endless: "Endless", zombies: "Zombies" } as const; type Against = keyof typeof AGAINST;
/** The run of lessons a newcomer plays before the home screen offers live matches. */
const BASICS = RUNS.find((p) => p.id === "basics")!;
/** Line drawings for the small cards under the rooms. */
const ICONS = { tutorial: '<path d="M12 5L2.5 9.5 12 14l9.5-4.5zM6.5 11.6V16c1.6 1.6 3.4 2.3 5.5 2.3s3.9-.7 5.5-2.3v-4.4M21.5 9.5V15"/>', ranked: '<path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0zM7.5 5.5H4.2c0 3 1.2 4.8 3.7 5.2M16.5 5.5h3.3c0 3-1.2 4.8-3.7 5.2M12 14v3.5M8.5 20h7M10 20c0-1.6.7-2.5 2-2.5s2 .9 2 2.5"/>', bots: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4M9 13h.01M15 13h.01M9.5 16.5h5"/><circle cx="12" cy="3.5" r="1"/>', friends: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14c2.3.2 4 1.7 4.5 4.5"/>', sandbox: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>' };
/** A card for one way to play. */
const way = (icon: keyof typeof ICONS, name: string, line: string, go: () => void) => button("way", `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg><b>${name}</b><span>${line}</span>`, go);
/** Seconds the card that says who you got stays up before the match loads. */
const FOUND = 3;

const CREDITS = `
<h2>Credits</h2>
<p>Music by Kevin MacLeod (incompetech.com), licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>: “Ibn Al-Noor”, “Desert City”, “Mesmerize”, “Beauty Flow”, “Bossa Antigua”, “Rising Tide”, “Finding the Balance”, “Tabuk”, “Desert of Lost Souls”, “Old Road”, “Return of the Mummy”, “Tenebrous Brothers Carnival – Snake Lady”, “Industrial Cinematic”, “Severe Tire Damage”, “Cut and Run”, “Spy Glass”, “Spy Groove”, “Dances and Dames”, “Crypto”, “Static Motion”, “Exit the Premises”, “Stormfront”, “Night on the Docks – Sax”, “Dark Fog”, “Floating Cities”, “Cipher”, “Orion 300XB”, “Echoes of Time”, “Spacial Winds”, and his recordings of Grieg’s “In the Hall of the Mountain King”, Saint-Saëns’s “Danse Macabre” and Satie’s “Gymnopédie No. 1”.</p>
<p>Holst’s “Mars, the Bringer of War” and “Uranus, the Magician” are played by the United States Air Force Band, his “Neptune, the Mystic” by the London Symphony Orchestra under Holst himself in 1923, and Mussorgsky’s “Night on Bald Mountain” comes from <a href="https://musopen.org" target="_blank" rel="noopener">Musopen</a>, all public domain. Bach’s Aria from the Goldberg Variations and Prelude in C major are played by Kimiko Ishizaka, from the Open Goldberg Variations and the Open Well-Tempered Clavier (CC0).</p>
<p>Scriabin’s Étude Op. 8 No. 12 is played by Awadagin Pratt at the White House and his Prelude Op. 67 No. 1 comes from Musopen, both public domain; his Étude Op. 2 No. 1 is played by Lena Selyanina (<a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>). Beethoven’s Fifth Symphony is played by the Skidmore College Orchestra, Mozart’s Symphony No. 40 and Tchaikovsky’s “Pathétique” by the Musopen Symphony, Beethoven’s “Moonlight” Sonata by Paul Pitman for Musopen, and Vivaldi’s “Summer” by the Modena Chamber Orchestra, all public domain. Debussy’s “Clair de lune” is played by Laurens Goedhart (<a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>).</p>
<p>The Brown Bess is real flintlocks, recorded by <a href="https://freesound.org/people/aaronsiler/sounds/128979/" target="_blank" rel="noopener">aaronsiler</a> and <a href="https://freesound.org/people/J8054/sounds/648749/" target="_blank" rel="noopener">J8054</a> and remixed, under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>
<p>The firework is remixed from “Fireworks, Crackle, A” by <a href="https://freesound.org/people/InspectorJ/sounds/328864/" target="_blank" rel="noopener">InspectorJ</a> under CC BY 4.0, and “Fireworks Rocket” by <a href="https://freesound.org/people/qubodup/sounds/238955/" target="_blank" rel="noopener">Iwan Gabovitch</a> under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>.</p>
<p>Skip’s teleport is real breaths, coats and thuds, recorded by abrmy, helhel, saturdaysoundguy, NIKOKnecht, Nic3_one, NenadSimic and ani_music on Freesound (CC0).</p>
<p>Wall’s ice is real ice being cracked, struck and broken, recorded by timbreknight, Mooe, ultraaxvii, jakubp.jp, itinerantmonk108, InMotionAudio and AugustSandberg on Freesound (CC0).</p>
<p>Most other gunshots are real recordings from the Free Firearm Sound Library (CC0). Foley from OpenGameArt and Freesound contributors (CC0): Kenney, Fantozzi, Wdomino, Eipeiknip, Shamewap, qubodup, FxKid2, SypherZent, minituffy, Harrisando, sgossner (VSCO 2 CE brass, kick and timpani), Macsat-Rd (celesta) and the Versilian Community Sample Library (the level-up chime) and others.</p>
<p>Hit marker, kill and headshot sounds from Phantom Forces by StyLiS Studios.</p>
<p>Scanned surfaces, props, skies, the Mosin-Nagant and the Walther P38 are from Poly Haven (CC0). The other rifles, the knives, the grenades, the attachments, the gloves and the soldiers were modelled for this game. The hands inside the gloves are from Blender Studio's Human Base Meshes (CC0).</p>
<p>People run the way real ones were recorded: walking and running from the <a href="https://accad.osu.edu/research/motion-lab/mocap-system-and-data" target="_blank" rel="noopener">Open Motion Project</a> by ACCAD, The Ohio State University, under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>, going sideways from <a href="https://www.ianxmason.com/100style/" target="_blank" rel="noopener">The 100STYLE Dataset</a> by Ian Mason under CC BY 4.0, and sprinting from Quaternius (CC0). All of it is adapted.</p>
<p>Built with three.js and three-mesh-bvh. Type is Archivo.</p>`;

/** The music player's buttons. */
const PLAYER = {
  play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>`,
  next: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6v12l8.5-6zM16 6h2.5v12H16z"/></svg>`,
  previous: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6v12l-8.5-6zM5.5 6H8v12H5.5z"/></svg>`,
  speaker: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="waves" d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
};
/** Minutes and seconds, like 3:07. */
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
/** Fills a range input's track up to its thumb. */
const paint = (i: HTMLInputElement) => i.style.setProperty("--p", `${((+i.value - +i.min) / (+i.max - +i.min || 1)) * 100}%`);

export class Menu {
  readonly root = h("div", "menu");
  private panel: Page = "none"; /** tutorial lessons ticked to play together */ private picked = new Set<string>(); /** the key slot waiting to be told its new key */ private asking: { action: Action; slot: number } | null = null; private said = ""; private stale = false; /** which page of How to play is open */ private lesson: Tab = "match";
  private phase: Phase = "menu"; private result: Result | null = null; private busy = false; private trouble = ""; /** a friend's room code, not used yet */ private typed = ""; /** who's in which open room */ private status: Status = NOBODY; /** the home was last drawn for a connection */ private plugged = connected(); /** the maps that are downloaded, looked up while there's no connection */ private here = new Set<string>(); /** the room picked from the list, for the next join */ private seat: string | undefined; private against: Against; private bench: LoadoutScreen; private cast: CharacterScreen; private card = new SearchCard(); /** the queue found somebody and the match is being set up */ private entering = false; /** a ranked match is loaded and waiting for a click to start */ private ready = false; /** made the first time there's something to show */ /** the lobby of the private room you're in */ private lounge: Lounge | null = null; private starting = false; private stock: Downloads | null = null; private reel: ReelScreen | null = null; private shelf: Highlights | null = null; private loading = false; /** whether the reel has the right-hand side */ private watching = false;
  private maps = new MapPicker((id) => { this.s.map = id; this.save(); this.click(); this.maps.show(id); const sum = this.root.querySelector(".drawer .sum"); if (sum) sum.textContent = this.summary(); });
  /** the maps in a paused sandbox, made the first time one is paused */ private grounds: MapPicker | null = null;
  /** your loadout as a card: the home screen's right side, and anywhere else that keeps a place for it, as `menu.kit.mount(el)` */ readonly kit: LoadoutCard;
  /** how to fly, along the bottom, while you look round a map */ private flight = h("p", "flight");
  constructor(private game: Game, private s: Settings, private account: Account) { game.onLand = () => this.landed(); game.onQuiet = () => void this.invite(); account.onChange = () => this.news(); game.reel.onChange = () => this.reeled(); this.bench = new LoadoutScreen(game, s, () => () => this.go("character"), () => account.totals); this.cast = new CharacterScreen(game, s); this.against = s.mode in AGAINST ? s.mode as Against : "skirmish"; this.kit = new LoadoutCard({ game, settings: s, totals: () => account.totals, open: (at) => { this.click(); this.go("loadout", at); }, who: () => { this.click(); this.go("character"); } }); game.onLost = (why) => { this.trouble = why; this.render(); }; game.onSearch = () => this.sought(); this.invited(); void this.count(); for (const t of ["online", "offline"]) addEventListener(t, () => void this.count()); setInterval(() => { if (this.phase === "menu" && !document.hidden) void this.count(); }, 10000); this.render(); window.addEventListener("keydown", (e) => { if (this.asking) this.answer(e.code, e); else this.key(e); }, true); window.addEventListener("mousedown", (e) => { if (this.asking) this.answer(`Mouse${e.button}`, e); }, true); setInterval(() => void this.freshen(), 120000); document.addEventListener("visibilitychange", () => { if (!document.hidden) { void this.freshen(); if (this.phase !== "playing") void account.pull(); } }); }
  /** Notices when a newer build has gone live while this tab sat open. */
  private async freshen() {
    if (this.stale || this.phase === "playing" || !import.meta.env.PROD) return;
    try { const mine = document.querySelector<HTMLScriptElement>("script[type=module][src]")?.getAttribute("src"), now = /<script[^>]+src="([^"]+)"/.exec(await (await fetch("/", { cache: "no-store" })).text())?.[1]; if (mine && now && mine !== now) { this.stale = true; if (this.panel === "none" && !this.busy) this.render(); } } catch { /* try again next time */ }
  }
  /** Opens the game a link points at. */
  private invited() { const at = new URLSearchParams(location.search).get("join"); if (at === null) return; history.replaceState(null, "", location.pathname); if (!this.enter(at)) this.trouble = "That link doesn't lead to a game."; else if (this.game.lobbied) setTimeout(() => void this.room()); }
  /** Sets up for the private game behind a code or link. False if it isn't one. */
  private enter(text: string) { const to = readInvite(text); if (!to || to.kind !== "live") return false; Object.assign(this.s, { mode: "private", map: to.map, code: to.code }); this.save(); return true; }
  private async count() {
    const was = this.plugged, had = this.here.size, ask = () => fetch("/live/status", { signal: AbortSignal.timeout(6000) }).catch(() => null); let r = navigator.onLine ? await ask() : null;
    // one lost request isn't a lost connection
    if (!r && navigator.onLine) { await new Promise((ok) => setTimeout(ok, 1500)); r = await ask(); }
    heard(!!r); if (r) this.status = await r.json().then(readStatus, () => this.status); else { this.status = NOBODY; await this.lookup(); }
    this.plugged = connected(); if ((this.plugged !== was || (!this.plugged && this.here.size !== had)) && this.phase !== "playing" && !this.busy && !this.asking && (this.panel === "none" || this.panel === "bots")) this.render(); else this.recount();
  }
  /** Finds out which maps are downloaded. The one that's loaded always counts. */
  private async lookup() { const has = await kept([...CATALOGUE.map((m) => m.id), YARD.id]), now = this.game.world?.def.id; if (now) has.add(now); this.here = has; }
  /** The downloaded maps, in the catalogue's order. */
  private get downloaded() { const now = this.game.world?.def.id; return CATALOGUE.filter((m) => this.here.has(m.id) || m.id === now); }
  /** This map, or with no connection and it not downloaded, one that is. */
  private near(id: string) { const all = this.downloaded; return connected() || !all.length || all.some((m) => m.id === id) ? id : all[0]!.id; }
  /** Puts the latest rooms on the page without drawing the rest again, so nothing you're doing is lost. */
  private recount() { for (const e of this.root.querySelectorAll<HTMLElement>("[data-live]")) { const now = this.rooms(e.dataset.live === "all"); if (now.outerHTML !== e.outerHTML) e.replaceWith(now); } for (const e of this.root.querySelectorAll(".searching")) e.textContent = this.searching(); }
  /** What the Ranked button says under its name. */
  private searching() { const n = this.status.ranked; return n ? `${n} searching` : `First to ${RULES.ranked.goal}`; }
  /** The open rooms: one on its own large, more as rows, the fullest three or all of them. With none, the home says nothing. */
  private rooms(all: boolean) {
    const d = h("div", "live-now"), n = everyone(this.status), list = this.status.rooms; d.dataset.live = all ? "all" : "top";
    if (!all && !list.length) return d; const cap = h("div", "cap", `<span class="lab"><i class="pulse${n ? " on" : ""}"></i>Live now · ${n} online</span>`); if (!all && list.length > 1) cap.append(button("link", "All rooms", () => { this.click(); this.go("rooms"); })); d.append(cap);
    if (!connected()) d.append(h("p", "quiet", "You're offline. Playing with people needs a connection, but bots and the sandbox work without one."));
    else if (!list.length) d.append(h("p", "quiet", "No rooms are open right now. Play online starts one."));
    else if (!all && list.length === 1) d.append(roomSpot(list[0]!, () => { this.click(); this.goLive(list[0]); }));
    else d.append(roomTable(all ? list : list.slice(0, 3), (r) => { this.click(); this.goLive(r); }, all));
    return d;
  }
  /** Turns to another page. */
  /** The loadout or character page is open. */
  get editing() { return this.panel === "loadout" || this.panel === "character"; }
  private go(to: Menu["panel"], at?: Bench) { this.asking = null; if (this.panel === "loadout" || this.panel === "character") this.bench.close(); if (this.panel === "highlights") this.shelf?.close(); if (this.panel === "none") this.reel?.stop(); /* another page opens at its top */ if (to !== this.panel) for (const e of this.root.querySelectorAll(".sheet, .drawer, main")) e.scrollTop = 0; this.panel = to; if (to === "bots" || to === "friends") void this.account.pull(); if (to === "tutorial" && !this.s.toured) { this.s.toured = true; this.save(); } if (to === "loadout") this.bench.open(at); if (to === "character") this.cast.open(); if (to === "downloads") { const d = depot(); if (d) { this.stock ??= new Downloads(d, () => this.click()); this.stock.open(); } } this.render(); }

  show(p: Phase, r?: Result) { if (r?.rated) this.account.rating = { r: r.rated.r, rd: r.rated.rd, wins: r.rated.wins, losses: r.rated.losses }; if (!this.game.search && !this.entering) this.card.show(null); this.asking = null; this.bench.close(); this.reel?.stop(); this.shelf?.close(); /* a public room's break has screens of its own */ /* picks that aren't kept are gone once you leave */ this.watching = this.s.showClips && (p === "over" || (p === "menu" && this.s.clips)) && !this.game.live?.room; this.phase = p; this.result = r ?? null; this.panel = "none"; this.root.dataset.phase = p; this.root.classList.toggle("on", p !== "playing"); this.render(); }
  /** The account has something new to say. Not worth losing what you're typing or doing over. */
  private news() { if (this.phase === "playing" || this.busy || this.asking || !["none", "stats", "account", "ranked", "bots"].includes(this.panel) || (this.panel !== "account" && document.activeElement?.tagName === "INPUT")) return; this.render(); }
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
  /** The click of the difficulty slider, higher the harder it gets. */
  private notch(d: Difficulty) { this.game.audio.play("ui_click", { bus: "ui", rate: 0.8 + LEVELS.indexOf(d) * 0.12, vary: 0 }); }

  private key(e: KeyboardEvent) {
    // Ctrl or Cmd with - or 0 is the browser's own zoom
    if (e.ctrlKey || e.metaKey) return;
    if (this.phase === "playing" || this.game.input.locked || (e.code === "Escape" && this.game.input.justFreed) || (e.target as HTMLElement).tagName === "INPUT") return;
    // among the posters they move between maps, not guns
    if (e.code.startsWith("Arrow") && (e.target as HTMLElement).closest(".wall")) return;
    if (e.code === "Escape" && this.panel !== "none") { if (this.panel !== "loadout" || !this.bench.back()) this.go("none"); return; }
    if (e.code === "Escape" && this.watching && this.reel?.root.isConnected) { this.skip(); return; }
    if (e.code === "Space") { e.preventDefault(); if (!e.repeat && this.panel === "tutorial") { if (this.picked.size && this.phase === "menu") this.learn([...this.picked]); } else if (!e.repeat && this.panel !== "settings") this.primary(); return; }
    if (this.panel === "loadout") { this.bench.key(e); return; } if (this.panel === "character") { this.cast.key(e); return; }
    // a gun is only picked from the card's loadout screen at home, where there's no row of them
    if (this.panel === "none" && this.phase !== "menu" && !this.game.fixed) { const n = this.s.loadouts.length, d = gunOn(e.code), by = e.code === "ArrowRight" ? 1 : e.code === "ArrowLeft" ? n - 1 : 0; if (this.s.loadouts[d]) this.pick(d); else if (by) { this.pick((this.s.pick + by) % n); e.preventDefault(); } }
    if (e.code === "Enter" && (e.target as HTMLElement).tagName !== "BUTTON") this.primary();
  }
  /** What Space and Enter do: the big button of the page you're on. */
  private primary() {
    if (this.phase !== "menu" || this.ready || this.lobbying) { void this.play(); return; }
    if (this.panel === "bots") this.startBots(); else if (this.panel === "ranked") this.findMatch(); else if (this.panel === "friends") void this.host(); else if (!connected()) this.goBots(); else if (this.basicsLeft().length) this.startBasics(); else this.goLive();
  }
  /** The lessons of The basics you haven't done yet. Until there are none, the home screen offers them before live matches. */
  private basicsLeft() { return basicsLeft(this.s); }
  /** Plays The basics: the lessons you haven't done, or all of them again. Anything that should happen before a newcomer's first lesson hooks in here. */
  startBasics(ids?: readonly string[]) { if (ids) { this.learn([...(ids.length ? ids : BASICS.lessons)]); return; } this.click(); askBasics(this.s, (left) => { this.save(); this.learn(left.length ? left : [...BASICS.lessons]); }, () => { this.save(); this.render(); this.goLive(); }); }
  /** Into an open live game: the one picked, or the one the server picks, which is the fullest. */
  /** Any map but the last one you were on, for a match nobody has started yet. */
  private fresh() { const others = CATALOGUE.filter((m) => m.id !== this.s.map); return others[Math.floor(Math.random() * others.length)]!.id; }
  private goLive(room?: { map: string; id?: string }) { const s = this.s; s.mode = "live"; s.map = room?.map ?? this.status.rooms[0]?.map ?? this.fresh(); this.seat = room?.id; this.save(); void this.play(); }
  /** A match against bots on a downloaded map: the one picked, or any but the last. */
  private goBots(map?: string) { const all = this.downloaded.map((m) => m.id), others = all.filter((id) => id !== this.s.map); this.against = "skirmish"; this.s.map = map ?? others[Math.floor(Math.random() * others.length)] ?? all[0] ?? this.s.map; this.startBots(); }
  private startBots(file = this.berth) { this.s.mode = this.against; if (this.against === "zombies") { this.s.map = HOME; this.game.file = file; this.slot = null; } this.save(); void this.play(); }
  private findMatch() { this.s.mode = "ranked"; this.save(); void this.play(); }
  /** Makes your private room and opens its lobby, where you pick the map and the rules. With one of your runs of zombies it's set up to go on with that, or to start it in an empty slot. */
  private async host(berth: number | null = null) {
    const s = this.s, zombies = berth !== null; s.mode = "private"; /* the last code may be a friend's, and a run of yours wants a room of yours */ if (!s.code || zombies) s.code = freshCode(); this.save(); this.click(); this.panel = "none"; await this.room(); if (!zombies) return;
    const live = this.game.live; if (this.lobbying && live) { live.berth = berth; live.ask({ t: "rules", p: { game: "zombies", map: HOME } }); return; }
    // nobody could be let in, so here is the run to play alone
    const why = this.trouble; s.mode = this.against = "zombies"; this.slot = berth; this.save(); this.go("bots"); this.trouble = why; this.render();
  }
  /** Lets your friends into the run you're in: puts it down, and opens a room that goes on with it. */
  private async invite() { const at = this.game.file; this.game.toMenu(); document.exitPointerLock?.(); await this.host(at); }
  /** The way to ask them in from a paused run. In the middle of a wave it waits for that to be over. */
  private inviting() {
    const g = this.game, d = h("div", "asks"); if (!g.asking) { d.append(button("solid", "Invite friends", () => { if (g.between) { void this.invite(); return; } this.click(); g.asking = true; this.render(); this.root.querySelector<HTMLElement>(".asks button")?.focus({ preventScroll: true }); })); return d; }
    d.append(h("p", "", "<b>Finish this wave first.</b> Your friends can come in once it's cleared."), button("link", "Never mind", () => { this.click(); g.asking = false; this.render(); })); return d;
  }
  /** Into a friend's room from its code or link. */
  private visit(text: string) { if (!this.enter(text)) { this.trouble = "That isn't a room code."; this.render(); return; } this.typed = ""; this.click(); this.panel = "none"; void this.room(); }
  /** Straight into the sandbox, on the map it was last played on. Everything else about it is changed from its pause menu. */
  private sandbox() { const s = this.s; s.mode = "sandbox"; if (!cardOf(s.sandboxMap)) s.sandboxMap = s.map; s.sandboxMap = this.near(s.sandboxMap); this.save(); this.click(); void this.play(); }
  /** Moves a paused sandbox to another map. */
  private resettle(id: string) { if (id === this.s.sandboxMap) return; this.s.sandboxMap = id; this.save(); this.click(); this.game.toMenu(); void this.play(); }
  /** The map the mode you've picked plays on. */
  private get ground() { return this.game.run ? YARD.id : this.s.mode === "sandbox" ? this.s.sandboxMap : this.s.mode === "zombies" ? this.game.runs.all[this.game.file]?.site ?? openingOf(this.s.map) : this.s.map; }
  private pick(i: number) { takeFirst(this.s, i); this.click(); this.game.hold(); this.render(); }

  /** `fresh` gives up the life you paused in for a new one, with whatever you've picked. */
  async play(fresh = false) {
    if (this.busy) return;
    const run = !!this.game.run; if (!run && this.s.mode === "ranked" && this.phase !== "paused" && !this.ready && !this.account.user) { this.trouble = "Ranked needs an account, so your rating follows you."; this.go("account"); return; }
    if (this.phase !== "paused" && !connected()) {
      if (!run && online(this.s.mode)) { this.trouble = "You're offline. Pick a match against bots, or the sandbox."; this.render(); return; }
      const map = this.ground; if (this.game.world?.def.id !== map && !(await kept([map])).has(map)) { this.trouble = run ? "The tutorial isn't downloaded yet. Open it once with a connection to keep it." : "That map isn't downloaded yet. Pick one you've played before."; this.game.run = null; this.render(); return; }
    }
    if (!run && this.game.lobbied && this.phase !== "paused") { await this.room(); return; }
    this.busy = true; this.reel?.stop(); this.shelf?.close();
    void this.game.audio.start().then(() => {});
    void this.game.input.lock(); this.trouble = ""; this.root.querySelector(".trouble")?.remove();
    try {
      if (this.phase === "paused") this.game.resume(fresh);
      else if (this.ready) { this.ready = false; this.card.show(null); this.game.start(); }
      else { this.game.leaveOther();
        // a public room is on whatever map it's on, and in its break the screens between matches take you in
        if (!run && this.s.mode === "live") { const go = this.root.querySelector(".play"); if (!this.game.live && go) go.textContent = "Joining"; const seat = this.seat; this.seat = undefined; await this.game.join(seat); if (this.game.live?.poll) return; }
        const map = !run && this.s.mode === "live" ? this.game.live!.map : this.ground; if (!this.game.has(map)) await boot.over(map, this.game.mode, (after) => this.game.load(map, after));
        if (run) { /* nothing to find or join */ } else if (this.s.mode === "ranked") { this.game.seek(); this.card.show(this.game.search); } else if (online(this.s.mode)) { const go = this.root.querySelector(".play"); if (!this.game.live && go) go.textContent = "Joining"; await this.game.join(); await this.nextRound(); }
        this.game.start(); }
    } catch (e) { this.trouble = (e as Error).message; document.exitPointerLock?.(); this.render(); } finally { this.busy = false; }
  }

  /** A run of zombies that teaches you from the start. */
  private learnZombies() { if (this.busy) return; this.click(); if (this.phase !== "menu") this.game.toMenu(); this.game.run = null; this.s.ropes = []; this.against = "zombies"; this.picked.clear(); this.panel = "none"; this.startBots(this.game.runs.empty); }
  /** Plays these tutorial lessons back to back, leaving whatever you're in for them. */
  private learn(ids: string[]) { if (this.busy) return; this.click(); if (this.phase !== "menu") this.game.toMenu(); this.game.run = runOf(ids); this.picked.clear(); this.panel = "none"; void this.play(); }

  /** You're in a private room, so its lobby is what the Play page shows. */
  private get lobbying() { return !!this.game.live?.rules; }
  /** Joins the private room the settings ask for, and shows its lobby. */
  private async room() {
    if (this.busy || this.lobbying) return; this.busy = true; this.trouble = ""; const go = this.root.querySelector(".play"); if (go) go.textContent = "Joining";
    try { this.game.leaveOther(); await this.game.join(); } catch (e) { this.trouble = (e as Error).message; } finally { this.busy = false; this.render(); }
  }
  /** Goes from the lobby into the match the room is playing. */
  private async begin() {
    const live = this.game.live; if (this.busy || !live?.rules || live.lobby) return; this.busy = true; this.starting = false; this.reel?.stop(); void this.game.audio.start().then(() => {}); void this.game.input.lock();
    try { const map = live.map; if (!this.game.has(map)) await boot.over(map, this.s.mode, (after) => this.game.load(map, after)); await this.nextRound(); this.game.start(); }
    catch (e) { this.trouble = (e as Error).message; document.exitPointerLock?.(); this.render(); } finally { this.busy = false; }
  }
  /** Puts the menu away and flies round the picked map until Esc. */
  private async look() {
    if (this.busy) return; this.busy = true; this.click(); this.reel?.stop(); this.shelf?.close(); void this.game.audio.start(); const g = this.game, asked = g.input.lock(), map = this.lobbying ? g.live!.starts : this.s.map, mode = this.lobbying ? this.s.mode : this.against;
    try {
      if (!g.has(map)) await boot.over(map, mode, (after) => g.load(map, after));
      // the mouse is only yours a moment after the browser has said yes. Without it, or after Esc while the map loaded, the menu stays
      await asked; for (let i = 0; i < 20 && !g.input.locked; i++) await new Promise((r) => setTimeout(r, 25)); if (!g.input.locked || this.phase === "playing") return;
      const k = (a: Action) => `<kbd>${g.key(a)}</kbd>`; this.flight.innerHTML = `${k("forward")}${k("left")}${k("back")}${k("right")}to fly, ${k("sprint")}for faster, <kbd>Esc</kbd>to go back`; this.root.after(this.flight); void this.flight.offsetWidth; this.flight.classList.add("on"); this.root.classList.add("away"); this.root.inert = true; g.tour();
    } catch (e) { this.trouble = (e as Error).message; document.exitPointerLock?.(); this.render(); } finally { this.busy = false; }
  }
  private landed() { this.root.classList.remove("away"); this.root.inert = false; this.flight.classList.remove("on"); }
  /** The private room's lobby, made once for each room you're in. */
  private lobby() {
    const live = this.game.live!, { runs } = this.game; if (this.lounge?.live !== live) { live.onKept = (run) => this.game.keep(live, run); this.lounge = new Lounge(live, { runs, code: () => this.code, click: () => this.click(), leave: () => { this.click(); this.game.toMenu(); }, look: () => void this.look(), join: () => void (this.phase === "paused" ? this.play() : this.begin()), start: () => { this.starting = true; setTimeout(() => (this.starting = false), 4000); void this.game.input.lock(); live.ask({ t: "start" }); }, change: () => { /* the match has begun without you, so here is the way in */ if (!live.lobby) this.game.endTour(); if (this.starting && !live.lobby) void this.begin(); } }); }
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
  private clear: ReturnType<typeof setTimeout> | undefined;
  /** Shows them off for a moment, with the picture behind a paused game sharp enough to see them on. */
  private showSpeed() { this.game.showSpeed(); this.root.classList.toggle("sharp", this.s.speedFx); clearTimeout(this.clear); this.clear = setTimeout(() => this.root.classList.remove("sharp"), 1200); }
  /** What becomes of the moments the game picks out: played back, kept, both or neither. */
  private clips() {
    const s = this.s, f = h("fieldset", "choice picks", "<legend>Highlights</legend>"), about = "Your best moments, picked out for you. With both off, the game doesn't pick any. Whatever you record yourself is always kept."; f.querySelector("legend")!.append(info(about, "Highlights"));
    f.append(this.toggle("Play them after a match", s.showClips, (v) => (s.showClips = v)), this.toggle("Keep them after I leave", s.clips, (v) => (s.clips = v), "Saves them to your Highlights page, on this device.")); return f;
  }
  /** How strong each of the Speed effects is, under their switch. Moving one shows them off behind the menu. */
  private speeds() {
    const m = this.s.speedMix, d = h("div", "speeds");
    for (const [k, label] of [["lines", "Action lines"], ["view", "Wider view"], ["blur", "Blur"], ["fringe", "Colour fringe"]] as const) d.append(this.slider(label, m[k], 0, MOST, 0.05, (v) => { m[k] = v; this.showSpeed(); }, (v) => (v ? `${Math.round(v * 100)}%` : "Off")));
    return d;
  }
  private toggle(label: string, v: boolean, set: (v: boolean) => void, tip?: string) { const l = h("label", "toggle", `<input type="checkbox" ${v ? "checked" : ""}/><span>${label}</span>`); l.querySelector("input")!.onchange = (e) => { set((e.target as HTMLInputElement).checked); this.save(); }; if (tip) l.append(info(tip, label)); return l; }

  /** Who you are and what you're holding, beside them. */
  private you() {
    if (this.game.fixed) return this.kit.pledge(this.game.armed, true, this.game.pack);
    const d = h("section", "yours"), r = this.game.primary, l = this.game.loadout, who = characterOf(this.s.tool), paused = this.phase === "paused", bench = (at?: Bench) => { this.click(); this.go("loadout", at); };
    if (paused) d.append(h("div", "gun", `<img src="${file(`/ui/${l.rifle}.webp`)}" alt="" draggable="false"/>`)); else d.append(button("whoami", `${powerIcon(who)}<b>${who.name}</b><span>${who.power}${who.carry ? ` on ${this.game.key("tool")}` : ""}</span>`, () => { this.click(); this.go("character"); }));
    const name = h("h2", ""), edit = button("", r.name, () => bench()); edit.ariaLabel = `${r.name}: edit loadout`; name.append(edit); d.append(name, h("p", "tally-of", tally(this.account.totals, r.name)), paused ? glance(r) : h("p", "", r.blurb), gear(l, bench), this.other(() => bench("second")), button("edit", "Edit loadout", () => bench())); return d;
  }
  /** The gun in slot 2, in one line. */
  private other(go: () => void) { const r = weaponOf(this.s.second)!, b = button("other", `<img src="${file(`/ui/${r.id}.webp`)}" alt="" draggable="false"/><span>Second gun</span><b>${r.name}</b>`, go); b.ariaLabel = `Second gun: ${r.name}. Change`; return b; }
  /** You're off the field of a live match, which doesn't stop for you: how it's going, and the way back in. */
  private off() {
    const d = h("section", "halt off", `<p class="going"></p><h1>Press <kbd>Space</kbd> to respawn</h1><p class="how">Or click anywhere. You'll have the <b>${this.game.primary.name}</b>.</p>`), n = this.game.reel.best.length, line = d.querySelector(".going")!;
    const tell = () => { const g = this.game.going; if (g) line.innerHTML = `<b class="us">${g.you}</b><b class="them">${g.them}</b><span>${Math.floor(g.left / 60)}:${String(g.left % 60).padStart(2, "0")} left</span>`; }; tell();
    const timer = setInterval(() => { if (d.isConnected) tell(); else clearInterval(timer); }, 500);
    if (n && !this.watching) d.append(button("edit", `Watch your highlights so far (${n})`, () => { this.click(); this.watching = true; this.render(); })); return d;
  }
  /** The music player: what's on, its buttons, and how loud it is. */
  private tune() {
    const d = h("section", "tune", `<span class="label"></span><div class="song"><b></b><span></span></div>`), label = d.querySelector(".label")!, title = d.querySelector("b")!, by = d.querySelector(".song span")!, a = this.game.audio, s = this.s, keys = h("div", "keys");
    const key = (name: string, icon: string, c: "toggle" | "next" | "previous") => { const b = button("", icon, () => { this.click(); a.control(c); }); b.ariaLabel = name; b.title = name; keys.append(b); return b; };
    const back = key("Previous song", PLAYER.previous, "previous"), toggle = key("Pause music", PLAYER.pause, "toggle"), next = key("Next song", PLAYER.next, "next");
    const tell = () => {
      if (!d.isConnected && d.dataset.shown) return false; d.dataset.shown = "1";
      const p = a.playback, on = p.kind !== "silent", held = p.kind === "paused";
      label.textContent = p.kind === "playing" ? "Now playing" : p.kind === "loading" ? "Starting" : held ? "Music paused" : "No music";
      title.textContent = on ? p.tune.title : "Nothing yet"; by.textContent = !on ? "" : p.tune.played ? `${p.tune.by} · played by ${p.tune.played}` : p.tune.by ?? "";
      toggle.innerHTML = held ? PLAYER.play : PLAYER.pause; toggle.ariaLabel = toggle.title = held ? "Play music" : "Pause music";
      for (const b of [back, toggle, next]) b.disabled = !on; d.classList.toggle("held", held);
    };
    tell(); a.onPlayback.add(tell);
    // how far into the song, which you can drag to move through it
    const bar = h("div", "progress", `<span>0:00</span><input type="range" min="0" max="1" step="0.1" value="0" aria-label="Song position"/><span></span>`), [at, end] = bar.querySelectorAll("span"), pos = bar.querySelector("input")!;
    let dragging = false; pos.onpointerdown = () => (dragging = true); pos.onchange = () => { dragging = false; a.seek(+pos.value); };
    pos.oninput = () => { at!.textContent = clock(+pos.value); paint(pos); };
    const move = () => {
      if (!d.isConnected) return; requestAnimationFrame(move); if (dragging) return; const t = a.songTime;
      pos.disabled = !t; pos.max = String(t?.length ?? 1); pos.value = String(t?.at ?? 0); at!.textContent = clock(t?.at ?? 0); end!.textContent = t ? clock(t.length) : "–:––"; paint(pos);
    };
    // the music's loudness, apart from the song
    const vol = h("label", "volume", `${PLAYER.speaker}<input type="range" min="0" max="1" step="0.01" value="${s.music}" aria-label="Music volume"/><output></output>`), lvl = vol.querySelector("input")!, out = vol.querySelector("output")!;
    const loud = () => { out.textContent = `${Math.round(+lvl.value * 100)}%`; paint(lvl); vol.classList.toggle("mute", +lvl.value === 0); }; loud(); vol.title = "Music volume";
    lvl.oninput = () => { s.music = +lvl.value; a.setVolume(s.volume, s.music); loud(); }; lvl.onchange = () => this.save();
    d.append(keys, bar, vol); requestAnimationFrame(move); return d;
  }
  /** What to give a friend to get into your room. */
  private get code() { return roomCode({ kind: "live", map: this.s.map, code: this.s.code }); }
  /** What a paused match says first: whether you'll come back with something else, and a way to start over from anywhere. */
  private halt() {
    if (this.game.live) return this.off();
    const d = h("section", "halt", "<h1>Paused</h1>"), { changed, name } = this.game.next, box = this.game.sandbox, n = this.game.reel.best.length; if (n && !box && !this.watching) d.append(button("edit", `Watch your highlights so far (${n})`, () => { this.click(); this.watching = true; this.render(); }));
    if (changed && !box) d.append(h("p", "", `Waiting for your next spawn: <b>${name}</b>.`)); if (this.game.zombies && this.game.file >= 0 && this.game.living && connected()) d.append(this.inviting()); if (this.game.living && !this.game.zombies) d.append(button("solid", "Respawn", () => void this.play(true))); return d;
  }
  /** The paused screen, or the one after a match: what happened, and what can be changed before going on. A paused sandbox has everything about it here, its map too. */
  private setup() {
    const s = this.s, k = h("section", "setup"), opts = h("div", "more"), paused = this.phase === "paused", tutor = paused ? this.game.tutorial : null, box = paused && !tutor ? this.game.sandbox : null, sandbox = s.mode === "sandbox";
    if (tutor) { k.append(h("h1", "", "Paused"), held(tutor, s.lessons, () => { this.click(); void this.play(); }, () => { this.click(); this.go("tutorial"); }), this.tune()); return k; }
    if (paused) { k.append(this.halt(), this.tune()); if (this.game.teaching) { const skip = h("div", "teach", "<p>The tutorial is on.</p>"); skip.append(button("solid", "Skip tutorial", () => { this.click(); this.game.skipTeaching(); void this.play(); })); k.append(skip); } } else if (this.result) k.append(this.report(this.result));
    if (this.phase === "over" && this.result?.rated) return k;
    if (!online(s.mode) && s.mode !== "zombies") opts.append(levelPicker(sandbox ? "How good they are" : "Bots", levelOf(s), null, (v) => { if (box) box.train(v); else if (sandbox) s.sandbox.level = v; else { s.difficulty = v; if (paused) this.game.train(); } this.save(); this.click(); }));
    if (sandbox) { const legs = this.choice("Legs", [{ v: "classic", label: "Classic", note: LEGS.classic }, { v: "flow", label: "Flow", note: LEGS.flow }], s.legs, (v) => { s.legs = v; });
      const redo = () => { this.save(); this.click(); this.render(); }; opts.prepend(crowd(box?.count ?? s.sandbox.bots, (n) => { if (box) box.crowd(n); else s.sandbox.bots = n; redo(); }, box ? cap(this.game, "clear") : ""), legs); if (box) opts.prepend(tools(this.game, () => void this.play())); opts.append(switches(this.game, s.sandbox, box, redo));
      if (box) { const g = this.grounds ??= new MapPicker((id) => this.resettle(id)); g.show(s.sandboxMap); k.append(opts, g.root); return k; } }
    k.append(opts); return k;
  }
  /** Which part of Settings is open. */ private part: Part = "game";
  private settings() {
    const s = this.s, g = this.game, d = h("section", "sheet settings", "<h2>Settings</h2>"), vol = () => g.audio.setVolume(s.volume, s.music), pct = (v: number) => `${Math.round(v * 100)}%`, tabs = h("div", "opts parts"); tabs.role = "group"; tabs.ariaLabel = "Settings"; d.append(tabs);
    for (const id of Object.keys(PARTS) as Part[]) {
      const b = button(id === this.part ? "on" : "", PARTS[id], () => { this.part = id; this.asking = null; this.said = ""; d.scrollTop = 0; this.click(); this.render(); this.root.querySelector<HTMLElement>(`[data-part="${id}"]`)?.focus(); }); b.dataset.part = id; b.ariaPressed = String(id === this.part); tabs.append(b);
    }
    const parts: Record<Part, () => HTMLElement[]> = {
      game: () => [
        this.choice("Legs", [{ v: "flow", label: "Flow", note: LEGS.flow }, { v: "classic", label: "Classic", note: LEGS.classic }], s.legs, (v) => { s.legs = v; }), this.named(),
        this.slider("Field of view", s.view, 60, 110, 1, (v) => (s.view = v), (v) => `${v}°`), this.slider("Camera shake", s.shake, 0, 1.5, 0.05, (v) => (s.shake = v), pct),
        this.toggle("Enemy markers", s.markers, (v) => (s.markers = v), "A mark over enemies you can see, offline only."), this.toggle("Centre dot", s.dot, (v) => (s.dot = v), "A dot in the middle of the screen when you aren't scoped."), this.toggle("Speed effects", s.speedFx, (v) => { s.speedFx = v; this.showSpeed(); }, "What you see in slides and big jumps. Set how strong each part is."), this.speeds(), this.clips()],
      controls: () => [
        this.slider("Mouse sensitivity", Math.log(s.sens), Math.log(SENS.min), Math.log(SENS.max), 0.005, (v) => (s.sens = +Math.exp(v).toPrecision(3)), (v) => `${Math.exp(v).toFixed(2)}, ${((TURN * Math.exp(v) * 180) / Math.PI).toFixed(3)}° per count`), this.matchTurn(), this.slider("Speed while aiming", s.scopeSens, 0.1, 2, 0.02, (v) => (s.scopeSens = v), pct),
        this.choice("Mouse wheel", [{ v: "kinetic", label: "Kinetic" }, { v: "discrete", label: "Discrete" }], s.wheel, (v) => { s.wheel = v; g.input.wheelMode = v; }, "Kinetic: one roll of the wheel swaps guns once, however many clicks it has. Let it rest a moment to swap back.\nDiscrete: every click of the wheel is a swap."),
        this.toggle("Toggle scope", s.toggleAds, (v) => (s.toggleAds = v), "Right click scopes in and out, so you don't have to hold it."), this.toggle("System pointer speed", s.systemMouse, (v) => { s.systemMouse = v; g.input.raw = !v; }, "Uses the pointer speed and acceleration set in your computer's settings. Off, the game reads your mouse directly."), this.toggle("Invert vertical look", s.invertY, (v) => (s.invertY = v)), this.keys()],
      graphics: () => [this.graphics(), this.toggle("FPS counter", s.fps, (v) => (s.fps = v))],
      sound: () => [this.slider("Sound", s.volume, 0, 1, 0.01, (v) => { s.volume = v; vol(); }, pct), this.tune(), this.songs(), this.sounds()],
    };
    d.append(...parts[this.part]()); return d;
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
  /** The player's own songs, which play in place of the built-in score. */
  private songs() {
    const m = this.game.audio.mine, a = this.game.audio, d = h("div", "own songs", "<h3>Your music</h3>"), say = h("p"), pick = document.createElement("input"); pick.type = "file"; pick.accept = "audio/*,.mp3,.ogg,.webm,.m4a,.wav"; pick.multiple = true; pick.hidden = true;
    d.querySelector("h3")!.append(info("Load songs from your computer, such as NCS downloads. They stay in this browser and are never uploaded.", "your music"));
    const attempt = async (f: () => Promise<unknown>) => { try { await f(); a.remix(); this.render(); } catch (e) { say.textContent = (e as Error).message; } };
    pick.onchange = () => { const files = [...(pick.files ?? [])]; void attempt(async () => { if (!(await m.add(files))) throw new Error("Those aren't songs this browser can play."); }); };
    d.append(this.toggle("Play my music instead", m.on, (v) => { m.on = v; a.remix(); this.render(); }, "While it's on, your songs play on a shuffle in place of the game's music, leaning toward the ones that fit the map. Nothing plays if you haven't added any."), say);
    // matching only matters while your songs are what plays
    const matching = m.active, hum = h("p"), autos = new Map<number, HTMLOptionElement>(), auto = (s: Song) => `Auto${s.intensity === undefined ? "" : ` · ${MOOD_NAMES[moodOf(s.intensity)]}`}`;
    hum.textContent = m.status; m.onStatus = (t) => { hum.textContent = t; }; m.onMeasured = (s) => { const o = autos.get(s.id); if (o) o.text = auto(s); };
    if (matching) d.append(this.toggle("Smarter matching", m.smart, (v) => { m.smart = v; }, "Also matches songs by how they sound, like desert music on desert maps. Turning it on downloads a sound-recognition model once (about 40 MB). Your songs never leave this browser."), hum);
    for (const s of m.songs) {
      const row = h("div"), name = h("small"); name.textContent = s.name; row.append(name);
      if (matching) {
        const mood = document.createElement("select"), first = new Option(auto(s), ""); autos.set(s.id, first); mood.className = "mood"; mood.title = "How this song feels. Auto goes by how it sounds.";
        mood.append(first, ...(Object.keys(MOOD_NAMES) as Mood[]).map((k) => new Option(MOOD_NAMES[k], k)));
        mood.value = s.mood ?? ""; mood.onchange = () => void m.tag(s.id, (mood.value || null) as Mood | null); row.append(mood);
      }
      row.append(button("link", "Remove", () => void attempt(() => m.remove(s.id)))); d.append(row);
    }
    d.append(button("link", m.songs.length ? "Add more songs" : "Add songs", () => pick.click()), pick); if (m.songs.length) d.append(button("link", "Remove all", () => void attempt(() => m.clear())));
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
  /** What other people see you called in live games. */
  private named() { const n = h("label", "called", "<span>Your name</span>"), i = Object.assign(document.createElement("input"), { spellcheck: false, autocomplete: "off", maxLength: 16, placeholder: this.account.user?.name ?? "Guest", value: this.s.name }); i.oninput = () => { this.s.name = i.value; this.save(); }; i.onkeydown = (e) => { if (e.key === "Enter") i.blur(); }; n.append(i); return n; }
  /** Copies the feel of another game: the distance that turns you once there turns you once here. */
  private matchTurn() {
    const d = h("div", "match"), b = h("button", "link", "Match my turn") as HTMLButtonElement; b.type = "button";
    b.onclick = async () => {
      this.click(); b.textContent = "Slide sideways, then click"; const n = await this.game.input.measure(b);
      if (n !== null && n >= 100) { this.s.sens = Math.min(SENS.max, Math.max(SENS.min, (Math.PI * 2) / (n * TURN))); this.save(); this.render(); } else b.textContent = n === null ? "Match my turn" : "Too short. Try again";
    }; d.append(b, info("To copy your favorite FPS game, find how far you slide the mouse there for one full turn. Then press this, slide it that far and click.", "matching your turn")); return d;
  }
  /** Every action and its keys. */
  private keys() {
    const d = h("div", "controls", "<h3>Keys</h3>"), keys = keysFrom(this.s.keys), list = h("div", "binds");
    for (const { id, label } of ACTIONS) {
      const row = h("div", "", `<span>${label}</span>`);
      for (let slot = 0; slot < SLOTS_PER_ACTION; slot++) { const mine = this.asking?.action === id && this.asking.slot === slot, code = keys[id][slot], b = button(`${mine ? "ask" : ""} ${code ? "" : "none"}`, mine ? "Press a key" : code ? keyName(code) : "add", () => { this.said = ""; this.asking = { action: id, slot }; this.render(); }); b.ariaLabel = `${label}, ${code ? keyName(code) : "no key"}. Change`; row.append(b); }
      list.append(row);
    }
    d.append(h("p", "say", this.asking ? "Press a key or mouse button. Esc cancels, Delete clears it." : this.said || "Click a key to change it."), list, h("p", "", "The wheel zooms when scoped and swaps guns otherwise."), button("link", "How the moves work", () => { this.click(); this.lesson = "movement"; this.go("howto"); }));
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
    const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    if (r.run) { const d = h("section", "report", `<h1>You lasted ${clock(r.time)}</h1><p class="line">${r.run.wave > 1 ? `Through ${r.run.wave - 1} ${r.run.wave === 2 ? "wave" : "waves"}, into wave ${r.run.wave}` : "The first wave got you"}</p>`), s = r.score; d.append(h("dl", "", [["Zombies killed", r.run.kills], ["Headshots", s.kills ? `${s.heads} (${Math.round((s.heads / s.kills) * 100)}%)` : 0], ["Accuracy", `${Math.round(s.accuracy * 100)}%`], ["Longest", far(s) || "–"]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join(""))); return d; }
    const s = r.score, d = h("section", r.rated ? "report ranked" : "report", `<h1${r.won ? "" : ' class="lost"'}>${r.won ? "You won" : `${r.foe ?? "They"} won`}</h1><p class="line">${r.you} to ${r.them} in ${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, "0")}</p>`);
    const x = r.rated; if (x) d.querySelector("h1")!.after(h("p", `rated ${x.change >= 0 ? "up" : "down"}`, `<b>${x.change > 0 ? "+" : x.change < 0 ? "−" : "±"}${Math.abs(x.change)}</b> · ${label(x.r, x.rd)}`), ...(x.why === "forfeit" ? [h("p", "why", x.won ? "They left the match, so it counts as a win." : "You left the match, so it counts as a loss.")] : []), ...(x.rd > PLACED ? [h("p", "why", "A few more matches to get a rank.")] : []));
    if (x) { d.append(button("link", "Back to the menu", () => { this.click(); this.game.toMenu(); })); return d; }
    d.append(h("dl", "", [["Kills", s.kills], ["Assists", s.assists], ["Headshots", s.kills ? `${s.heads} (${Math.round((s.heads / s.kills) * 100)}%)` : 0], ["Deaths", s.deaths], ["Accuracy", `${Math.round(s.accuracy * 100)}%`], ["Longest", far(s) || "–"], ["Best run", s.best], ["Points", s.points.toLocaleString("en")]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")));
    const used = Object.entries(s.guns).filter(([, g]) => g.kills || g.shots).sort((a, b) => b[1].kills - a[1].kills || b[1].shots - a[1].shots);
    if (used.length) d.append(h("ul", "used", used.map(([name, g]) => `<li><b>${name}</b> ${line(g, "No kills")}</li>`).join("")));
    if (!s.practice) d.append(rank(this.account.totals.xp, s.xp)); return d;
  }

  /** The strip along the top: pages on the left, everything else on the right, the rarer pages behind ⋯. */
  private bar() {
    const p = this.phase, a = this.account, bar = h("header", "bar", "<strong>Sniper Pro Max</strong>"), tabs = h("nav", "tabs"), rest = h("nav"), link = (to: HTMLElement, label: string, page: Page, cls = "") => { const b = button(`link ${cls} ${this.panel === page ? "on" : ""}`, "", () => { this.click(); this.go(this.panel === page && to !== tabs ? "none" : page); }); b.textContent = label; if (this.panel === page) b.setAttribute("aria-current", "page"); to.append(b); return b; };
    link(tabs, p !== "paused" ? "Play" : this.game.tutorial ? "Lesson" : this.game.sandbox ? "Sandbox" : "Match", "none"); if (!this.game.fixed) { link(tabs, "Loadout", "loadout"); link(tabs, "Character", "character"); } link(tabs, "Stats", "stats");
    if (this.stale && p !== "paused") { const b = button("link fresh", "Update ready. Reload", () => location.reload()); b.title = `You're on ${buildLabel().replace(/^B/, "b")}`; rest.append(b); } if (p !== "menu") rest.append(button("link", this.game.sandbox ? "Leave" : p === "over" && this.s.mode === "ranked" ? "Main menu" : "Leave match", () => { this.click(); this.game.toMenu(); }));
    link(rest, "Tutorial", "tutorial", this.s.toured ? "" : "beckon"); link(rest, "Settings", "settings");
    const pages = h("div", "pages"), rare: [string, Page][] = [["Highlights", "highlights"], ["How to play", "howto"], ...(depot() ? [["Downloads", "downloads"] as [string, Page]] : []), ["Credits", "credits"]], dots = button(`link dots ${rare.some(([, q]) => q === this.panel) ? "on" : ""}`, "⋯", () => {}); pages.popover = "auto"; dots.popoverTargetElement = pages; dots.ariaLabel = "More pages"; dots.title = rare.map(([name]) => name).join(", ");
    for (const [label, page] of rare) link(pages, label, page).addEventListener("click", () => pages.hidePopover());
    pages.addEventListener("toggle", (e) => { if ((e as ToggleEvent).newState !== "open") return; const b = dots.getBoundingClientRect(); Object.assign(pages.style, { top: `${b.bottom + 8}px`, right: `${innerWidth - b.right - 10}px` }); }); rest.append(dots, pages);
    // a level is a purple square that says Level; a ranked tier is a gold hexagon with its name
    const lv = button(`level ${this.panel === "stats" ? "on" : ""}`, `Level <b>${levelFor(a.totals.xp)}</b>`, () => { this.click(); this.go(this.panel === "stats" ? "none" : "stats"); }); lv.title = "Your level, from XP. Your stats"; rest.append(lv);
    if (placed(a)) { const rk = button("tier", tierName(a), () => { this.click(); this.go(p === "menu" ? "ranked" : "stats"); }); rk.title = `Your rank, from ranked matches: ${tierName(a)}`; rest.append(rk); }
    if (a.user || (a.known && connected())) link(rest, a.user?.name ?? "Sign in", "account", a.offer || a.setup ? "fresh" : ""); bar.append(tabs, rest); return bar;
  }
  /** The home screen: one big way into a live match, a card for each other mode, and the open rooms when there are any. Until The basics are done the big button plays them instead. */
  private home() {
    if (!connected()) return this.unplugged();
    const left = this.basicsLeft(), fresh = left.length > 0 && !this.ready, d = h("section", "home");
    const go = button("play cta", `${this.ready ? "Enter the match" : fresh ? "Play tutorial" : "Play online"}<small>Enter</small>`, () => this.primary());
    d.append(h("h1", "", fresh ? "Welcome to Sniper Pro Max" : "Drop into a live match"), go);
    if (fresh) { const done = BASICS.lessons.length - left.length, chips = h("div", "basics", `<span class="chips">${BASICS.lessons.map((id) => `<i${this.s.lessons.includes(id) ? ' class="done"' : ""}>${LESSONS.find((l) => l.id === id)?.name ?? id}</i>`).join("")}</span><span>${done} of ${BASICS.lessons.length} basics done</span>`); d.append(chips); }
    if (this.trouble) d.append(h("p", "trouble", this.trouble));
    const ways = h("div", "ways");
    ways.append(way("ranked", "Ranked 1v1", `<i class="searching">${this.searching()}</i>`, () => { this.click(); this.go("ranked"); }), way("bots", "Against bots", "Any map, any level", () => { this.click(); this.go("bots"); }), way("friends", "With friends", "Private room", () => { this.click(); this.go("friends"); }), way("sandbox", "Sandbox", "No rules, no score", () => this.sandbox()));
    d.append(ways); if (!fresh) d.append(this.rooms(false), glimpse(this.account.totals, placed(this.account) ? tierName(this.account) : "", () => { this.click(); this.go("stats"); })); return d;
  }
  /** The home screen with no connection: only what works without one. */
  private unplugged() {
    const d = h("section", "home unplugged"), maps = this.downloaded, ways = h("div", "ways"), wall = h("div", "local");
    d.append(h("p", "state", "You're offline"), h("h1", "", "Play against bots"), button("play cta", "Play offline<small>Enter</small>", () => this.primary())); if (this.trouble) d.append(h("p", "trouble", this.trouble));
    ways.append(way("bots", "Set up a match", "Pick the map and the bots", () => { this.click(); this.s.map = this.near(this.s.map); this.go("bots"); }), way("sandbox", "Sandbox", "No rules, no score", () => this.sandbox()));
    if (this.here.has(YARD.id)) ways.append(way("tutorial", "Tutorial", "Learn to move and shoot", () => { this.click(); this.go("tutorial"); }));
    for (const m of maps.slice(0, 4)) { const b = button("", `<img src="${file(`/ui/map-${m.id}.webp`)}" alt="" decoding="async" draggable="false"/><b>${m.name}</b>`, () => { this.click(); this.goBots(m.id); }); b.ariaLabel = `Play ${m.name} against bots`; wall.append(b); }
    const box = h("section", "stored", `<header><b>Downloaded maps</b><span>${maps.length} of ${CATALOGUE.length}</span></header>`); if (maps.length > 4) box.querySelector("header")!.append(button("link", "See them all", () => { this.click(); this.s.map = this.near(this.s.map); this.go("bots"); }));
    const more = h("p", "", "Any map you play is downloaded. "); if (depot()) more.append(button("link", "Manage downloads", () => { this.click(); this.go("downloads"); })); box.append(wall, more); d.append(ways, box); return d;
  }
  private drawer(p: Drawer) {
    const d = h("section", p === "bots" ? "drawer picking" : "drawer"), back = button("drawer-back", "← Back", () => { this.click(); this.go("none"); }), [title, body, foot] = p === "bots" ? this.bots() : p === "ranked" ? this.ranked() : p === "friends" ? this.friends() : (["All rooms", [h("p", "lede", "Pick one to join it mid-match."), this.rooms(true)], null] as const);
    d.append(back, h("h2", "", title), ...body); if (this.trouble) d.append(h("p", "trouble", this.trouble)); if (foot) { foot.classList.add("sticky"); d.append(foot); } return d;
  }
  /** the slot picked for a run of zombies, once you've picked one, and the one you're asked about before it's emptied */ private slot: number | null = null; private wiping = -1;
  private get berth() { return this.slot ?? this.game.runs.latest; }
  /** The runs you can go on with, and room for new ones. */
  private berths() {
    const box = h("fieldset", "choice berths", "<legend>Your runs</legend>"), row = h("div", "opts"), all = this.game.runs.all, at = this.berth, redraw = () => { this.click(); this.render(); this.root.querySelector<HTMLElement>(`[data-pick="run/${this.berth}"]`)?.focus({ preventScroll: true }); };
    all.forEach((r, i) => { const b = button(`berth${i === at ? " on" : ""}`, r ? `<b>${placeOf(r.works)}</b><span>Wave ${r.wave} cleared · $${Math.round(r.works.money).toLocaleString("en")}</span>` : "<b>New run</b><span>Start from a camp</span>", () => { this.slot = i; this.wiping = -1; redraw(); }); b.setAttribute("aria-pressed", String(i === at)); b.dataset.pick = `run/${i}`; row.append(b); });
    const r = all[at], note = h("p");
    if (!r) note.append("Saves after every wave, so you can leave and come back.");
    else if (this.wiping === at) note.append("Delete this run for good? ", button("link", "Delete it", () => { this.game.runs.put(at, null); this.slot = at; this.wiping = -1; redraw(); }), " ", button("link", "Keep it", () => { this.wiping = -1; redraw(); }));
    else note.append(`Saved ${ago(r.at)}. `, button("link", "Delete", () => { this.slot = this.wiping = at; redraw(); }));
    box.append(row, note); if (!this.account.user) box.append(this.where()); return box;
  }
  /** What you'll take into a run of zombies, and under it that it's all you get for a good while. */
  private geared() { const r = this.game.runs.all[this.berth], d = h("div", "geared"); d.append(this.kit.render(), this.kit.pledge(!!r?.works.built.some((b) => b[0] === "armory"), !!r)); return d; }
  /** What a match against bots will be, in a line. */
  private summary() { const s = this.s; if (this.against === "zombies") { const r = this.game.runs.all[this.berth]; return r ? `${placeOf(r.works)} · Wave ${r.wave + 1} is next` : `Zombies · ${cardOf(HOME)?.name ?? ""}`; } return `${AGAINST[this.against]} · ${DIFFICULTY[s.difficulty].name} · ${cardOf(s.map)?.name ?? ""}`; }
  private bots(): [string, HTMLElement[], HTMLElement] {
    const s = this.s, rated = this.account.user && this.account.rating && this.account.rating.rd <= PLACED ? this.account.rating : null, mine = rated ? levelForRating(rated.r) : null, sum = h("span", "sum", this.summary());
    const notes: Record<Against, string> = { skirmish: `You and seven bots against theirs. If nobody gets there in ${RULES.live.limit / 60} minutes, whoever's ahead wins.`, endless: "No score limit. Stay as long as you like.", zombies: "Hold out against wave after wave of the dead, and turn a camp into a castle. See how long you last." };
    const mode = this.choice("Match", (Object.keys(AGAINST) as Against[]).map((v) => ({ v, label: AGAINST[v], note: notes[v] })), this.against, (v) => { const was = this.against; this.against = v; if ((v === "zombies") !== (was === "zombies")) this.render(); }); mode.classList.add("kinds");
    if (this.against === "zombies") {
      const siege = h("div", "siege", `<img src="${file("/ui/zombies.webp")}" alt="" decoding="async" draggable="false"/><ul><li><b>Build it up</b>Start with a few tents. Every kill pays for walls, turrets and, one day, a castle.</li><li><b>Pick your shots</b>Hit a bomber's charge and it takes the crowd with it. Titans only feel it where they glow.</li><li><b>Stay up</b>When they get you, it's over. With friends, somebody can help you back up.</li></ul>`);
      const foot = h("div"); foot.append(button("play cta", this.game.runs.all[this.berth] ? "Continue" : "Start", () => this.startBots()), sum, button("link", "Play with friends", () => void this.host(this.berth))); return ["Against bots", [mode, this.berths(), siege], foot];
    }
    const bots = levelPicker("How good they are", s.difficulty, mine, (v) => { s.difficulty = v; this.save(); this.notch(v); sum.textContent = this.summary(); });
    this.maps.show(s.map); if (connected()) this.maps.away(null); else void kept(CATALOGUE.map((m) => m.id)).then((r) => { if (this.game.world) r.add(this.game.world.def.id); this.maps.away(r); });
    const foot = h("div"); foot.append(button("play cta", "Start", () => this.startBots()), sum, button("link", "Look around", () => void this.look())); return ["Against bots", [mode, bots, this.maps.root], foot];
  }
  private ranked(): [string, HTMLElement[], HTMLElement] {
    const a = this.account, card = h("div", "standing", hex(a, "big")), warm = h("p", "warm", "Warm up first? "); card.append(ladder(a, () => { this.click(); this.go("account"); }));
    warm.append(button("link", "Play against bots", () => { this.click(); this.go("bots"); }));
    const foot = h("div"); foot.append(button("play cta", a.user ? "Find a match" : "Sign in to play", () => this.findMatch()), h("span", "sum", `${this.status.ranked ? `<i class="pulse on"></i>${this.status.ranked} searching · ` : ""}the server picks one of all ${CATALOGUE.length} maps`));
    return ["Ranked", [h("p", "lede", `One on one against somebody near your rank. First to ${RULES.ranked.goal}, or ahead after ${RULES.ranked.limit / 60} minutes. Leaving for good counts as a loss.`), card, tiers(a), warm], foot];
  }
  private friends(): [string, HTMLElement[], null] {
    const make = h("div", "box", "<h3>Make a room</h3><p>A private match only people with the code can join. You're the host: pick the map and the rules, send the code, and press Start when your friends are in. Bots fill any empty seats.</p>"), join = h("div", "box", "<h3>Join one</h3><p>Got a code or a link from a friend?</p>");
    make.append(button("play cta", "Create room", () => void this.host()));
    const code = Object.assign(document.createElement("input"), { spellcheck: false, autocomplete: "off", placeholder: "Type the code", value: this.typed, className: "code" }); code.ariaLabel = "Room code"; code.oninput = () => { this.typed = code.value; }; code.onkeydown = (e) => { if (e.key === "Enter") this.visit(code.value); };
    join.append(code, button("solid", "Join", () => this.visit(code.value)));
    const two = h("div", "two"); two.append(make, join); return ["With friends", [two, this.named()], null];
  }
  render() {
    const r = this.root, p = this.phase, studio = this.panel === "loadout" || this.panel === "character", scroll = (r.querySelector(".sheet, .drawer") ?? r.querySelector("main"))?.scrollTop ?? 0, held = this.maps.root.contains(document.activeElement) ? document.activeElement as HTMLElement : null; hideTip(); r.innerHTML = ""; r.classList.toggle("studio", studio); r.classList.toggle("reading", !studio && this.panel !== "none"); r.classList.toggle("drawn", drawn(this.panel));
    const ranked = this.s.mode === "ranked", bar = this.bar(), go = button("play", this.ready ? "Enter the match" : p === "paused" ? (this.game.live ? "Respawn" : "Resume") : p === "over" ? (ranked ? "Find another match" : this.game.live ? "Next round" : "Again") : !connected() ? "Play offline" : this.basicsLeft().length ? "Play tutorial" : "Play online", () => this.primary()); go.title = "Space"; r.append(bar);
    if (studio) { bar.append(go); r.append(this.panel === "loadout" ? this.bench.root : this.cast.root); this.bench.measure(); return; }
    this.kit.siege = this.panel === "bots" && this.against === "zombies" ? { pack: this.game.runs.all[this.berth]?.kit ?? null } : null; const main = h("main"); main.append(...(this.panel === "stats" ? [record(this.account.totals, p === "menu" || this.game.score.practice ? null : this.game.score, this.where())] : this.panel === "account" ? [accountPanel(this.account, this.s.name, () => this.click())] : this.panel === "settings" ? [this.settings()] : this.panel === "howto" ? [howto({ key: (a) => this.game.key(a), legs: this.s.legs, toggleAds: this.s.toggleAds, tool: this.s.tool, gun: this.game.primary }, this.lesson, (t) => { this.lesson = t; this.click(); const e = this.root.querySelector(".sheet"); if (e) e.scrollTop = 0; this.render(); this.root.querySelector<HTMLElement>(`[data-tab="${t}"]`)?.focus(); }, (ids) => { if (ids.length) this.learn(ids); else { this.click(); this.go("tutorial"); } })] : this.panel === "tutorial" ? [gallery({ ropes: this.s.ropes, zombies: () => this.learnZombies(), done: this.s.lessons, picked: this.picked, play: (ids) => this.learn(ids), pick: (id) => { if (!this.picked.delete(id)) this.picked.add(id); this.click(); this.render(); }, set: (ids) => { this.picked = new Set(ids); this.click(); this.render(); } })] : this.panel === "credits" ? [h("section", "sheet credits", `${CREDITS}<p class="build">${buildLabel()}</p>`)] : this.panel === "highlights" ? this.kept() : this.panel === "downloads" && this.stock ? [this.stock.root] : drawn(this.panel) ? [this.drawer(this.panel), this.screening() ?? (this.kit.siege ? this.geared() : this.kit.render())] : this.lobbying ? [this.lobby()] : p === "menu" ? [this.home(), this.screening() ?? this.kit.render()] : [this.setup(), this.screening() ?? (p === "paused" && this.game.live && !this.game.fixed ? this.kit.render() : this.you())]));
    if (p === "paused" && this.game.live && this.panel === "none") main.onclick = (e) => { if (!(e.target as HTMLElement).closest("button, a, input, .lcard, .reel, .tune")) this.primary(); };
    // at home the card holds your loadout and the big button is on the left, so the footer is only for a match you're in or just played
    const lobby = this.panel === "none" && this.lobbying, foot = h("footer"); if (this.trouble && p !== "menu") foot.append(h("p", "trouble", this.trouble)); if (!lobby && p !== "menu") foot.append(...(this.game.fixed ? [] : [rack(this.s.loadouts, this.s.pick, (i) => this.pick(i))]), go); r.append(main); if (foot.childElementCount) r.append(foot); r.classList.toggle("lobby", lobby);
    (r.querySelector(".sheet, .drawer") ?? main).scrollTop = scroll; if (lobby) this.lounge?.settle(); for (const m of [this.maps, this.grounds]) if (m?.root.isConnected) m.settle(); if (this.maps.root.isConnected) held?.focus({ preventScroll: true });
  }
}
