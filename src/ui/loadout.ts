import { at as file } from "../engine/files";
import { KNIVES, NADES, PACKS, PAINTS, PARTS, RIFLES, SIDEARMS, SLOTS, STOCK, TUNE_RANGE, fitted, harm, holdover, pace, partsFor, plain, rifleOf, saveSettings, slotsOf, takes, tuned, type Knife, type Loadout, type Nade, type Pack, type Rifle, type Settings, type Slot, type Tune } from "../game/config";
import { gunKey, gunOn, type Action } from "../engine/keys";
import { FAR } from "../game/range";
import { WALK } from "../game/player";
import { loose, pattern } from "../game/recoil";
import type { Game } from "../game/game";
import { takeFirst, takeSecond, tunable } from "../game/outfit";
import type { Bench } from "../game/viewmodel";
import { characterOf } from "../game/characters";
import { powerIcon } from "./character";
import { blastDamage, gunDamage } from "./damage";
import { bulletDrop } from "./drop";
import { button, h, slider } from "./dom";

/** The form for saying a gun is too strong, too weak or feels off. */
const BALANCE = "https://github.com/ThatXliner/sniper-pro-max/issues/new?template=gun-balance.yml";
import { tally } from "./record";
import { drawTarget, flip, verdict } from "./recoil";
import type { Totals } from "../game/totals";

/** One line of the comparison. `span` runs from the worst end of the bar to the best; without it neither end is better. */
interface Stat<T> { label: string; of(t: T): number; text(t: T): string; span?: [worst: number, best: number] }
const s2 = (n: number) => `${n.toFixed(2)} s`;
/** How many shots to the body put someone down from this far. */
export const hits = (r: Rifle, metres = 0) => Math.ceil(100 / harm(r, "torso", metres));
const ACTION: Record<Rifle["action"], string> = { bolt: "Bolt-action", pump: "Pump-action", lever: "Lever-action", semi: "Semi-auto", auto: "Full auto", burst: "Three-round burst", single: "Single shot", break: "Break-action" };
// ammunition and rate run from one round to seventy, so their bars grow by the root
const GUN: Stat<Rifle>[] = [
  { label: "Rounds", of: (r) => Math.sqrt(r.mag), text: (r) => `${r.mag}`, span: [0, 9] },
  { label: "Fires", of: (r) => Math.sqrt(pace(r)), text: (r) => `${Math.round(pace(r))} a minute`, span: [0, 32] },
  { label: "Aims in", of: (r) => r.ads, text: (r) => s2(r.ads), span: [0.42, 0.04] },
  { label: "Reloads", of: (r) => r.reload, text: (r) => s2(r.reload), span: [4, 0.6] },
  { label: "Moves", of: (r) => r.move, text: (r) => `${(r.move * WALK).toFixed(1)} m/s`, span: [0.78, 1.14] },
  { label: "Bullet", of: (r) => r.velocity, text: (r) => `${Math.round(r.velocity)} m/s`, span: [250, 1750] },
  // 1 of `power` is 10 cm of concrete
  { label: "Penetration", of: (r) => r.power, text: (r) => (r.power ? `${Math.round(r.power * 10)} cm of concrete` : "none"), span: [0, 6] },
  { label: "Zoom", of: (r) => r.zoom[1], text: (r) => { const [a, b] = r.zoom.map((z) => +z.toFixed(1)); return `${a === b ? `${a}×` : `${a}× to ${b}×`}${r.side ? `, side ${+r.side.zoom[0].toFixed(1)}×` : ""}`; } },
];
/** What a tuning slider means on this gun, in the units you'd feel. */
const UNITS: Record<keyof Tune, (r: Rifle) => string> = {
  cycle: (r) => `${Math.round(pace(r))} rpm`, ads: (r) => `${r.ads.toFixed(2)} s`, move: (r) => `${(r.move * WALK).toFixed(1)} m/s`, kick: (r) => `${flip(r).up.toFixed(1)}° a shot`,
  zoom: (r) => { const [a, b] = r.zoom.map((z) => +z.toFixed(1)); return a === b ? `${a}×` : `${a}× to ${b}×`; }, drop: (r) => (r.drop ? `${Math.round(Math.tan(holdover(r, 60)) * 6000)} cm at 60 m` : "none"),
};
const cuts = (n: number) => (n >= 100 ? "1 cut" : `${Math.ceil(100 / n)} cuts`);
const BLADE: Stat<Knife>[] = [
  { label: "Swings", of: (k) => k.swing, text: (k) => s2(k.swing), span: [0.9, 0.15] }, { label: "Reaches", of: (k) => k.reach, text: (k) => `${k.reach.toFixed(1)} m`, span: [1.4, 3.3] },
  { label: "Kills from the front", of: (k) => 1 / Math.ceil(100 / k.front), text: (k) => cuts(k.front), span: [0, 1] }, { label: "Kills at the head", of: (k) => 1 / Math.ceil(100 / (k.head ?? k.front)), text: (k) => cuts(k.head ?? k.front), span: [0, 1] }, { label: "Kills from behind", of: () => 1, text: (k) => cuts(k.back), span: [0, 1] },
  { label: "Hurts for", of: (k) => (k.window[1] - k.window[0]) * k.swing, text: (k) => s2((k.window[1] - k.window[0]) * k.swing), span: [0.1, 0.5] },
  { label: "Moves", of: (k) => k.move, text: (k) => `${(k.move * WALK).toFixed(1)} m/s`, span: [0.9, 1.3] },
];
const BOMB: Stat<Nade>[] = [
  { label: "Goes off", of: (n) => (n.touch ? 0 : n.fuse), text: (n) => (n.touch ? "on touch" : `after ${n.fuse} s`) }, { label: "Reaches", of: (n) => n.radius, text: (n) => `${n.radius} m`, span: [0, 16] },
  { label: "Kills within", of: (n) => (n.damage ? n.radius * (1 - 100 / n.damage) : 0), text: (n) => (n.damage ? `${(n.radius * (1 - 100 / n.damage)).toFixed(1)} m` : "doesn't"), span: [0, 6] }, { label: "You carry", of: (n) => n.carry, text: (n) => `${n.carry}`, span: [0, 3] },
];
/** What a can does for you, set beside whatever it replaces. */
const BUZZ: Stat<Pack>[] = [
  { label: "Lasts", of: (n) => ("lasts" in n ? (n.lasts as number) : 0), text: (n) => ("lasts" in n ? `${n.lasts} s` : "nothing"), span: [0, 16] }, { label: "Runs", of: (n) => ("speed" in n ? (n.speed as number) : 1), text: (n) => ("speed" in n ? `${Math.round(((n.speed as number) - 1) * 100)}% faster` : "as usual"), span: [1, 1.2] },
  { label: "You carry", of: (n) => n.carry, text: (n) => `${n.carry}`, span: [0, 3] },
];
const thrown = (id: Loadout["nade"]): Nade | null => (id === "drink" ? null : NADES[id]);
const row = <T>(s: Stat<T>, now: T, next: T) => {
  const at = (t: T) => (s.span ? Math.min(1, Math.max(0.02, (s.of(t) - s.span[0]) / (s.span[1] - s.span[0]))) * 100 : 0), a = at(now), b = at(next), changed = Math.abs(s.of(now) - s.of(next)) > 1e-4, side = !changed || !s.span ? "" : b > a ? "up" : "down";
  return `<div class="stat ${side}"><dt>${s.label}</dt><dd>${s.text(next)}</dd>${s.span ? `<i style="--a:${Math.min(a, b)}%;--b:${Math.max(a, b)}%"></i>` : ""}</div>`;
};

interface Card { id: string; name: string; note: string; img?: string | undefined }
const slotOf = (at: Bench) => SLOTS.find((s) => s.slot === at);
/** Which picture shows a part. Magazines have one for each gun. */
export const partPicture = (id: string, rifle: string) => (rifle === "musket" && id === "laser" ? "musket_laser" : id === "ironless" ? `ironless-${rifle}` : rifle === "mosin" ? ({ extended: "mosin_mag", quickmag: "mosin_clip" } as Record<string, string>)[id] : id === "straight" ? (rifle === "mosin" ? "mosin_mag" : `mag-${rifle}`) : id === "extended" || id === "quickmag" ? `mag-${rifle}-${id}` : undefined) ?? id;
const picture = (img: string | undefined) => (img ? `<img src="${file(`/ui/${img}.webp`)}" alt="" draggable="false"/>` : `<i class="bare"></i>`);
/** The guns by kind, each with where it stops in `RIFLES`. */
const SHELVES: [name: string, end: number][] = [["Heavy", 3], ["Light", 6], ["Rapid", 9], ["Single", 13]];
const knifeOf = (l: Loadout) => KNIVES.find((k) => k.id === l.knife) ?? KNIVES[0]!;

/** Everything you can carry on the left, what you're carrying on the right. Pressing a place on the gun turns the left into what fits there, and pointing at anything tries it on. */
export class LoadoutScreen {
  readonly root = h("section", "bench"); private at: Bench = "rifle"; /** it's the gun in slot 2 you're looking at */ private two = false; private title = h("div", "title"); private hole = h("div", "hole"); private slots = h("nav", "slots"); private facts = h("div", "facts"); private dots = new Map<Slot, HTMLElement>(); private drag: { x: number; y: number } | null = null; private caption = h("p", "tally"); private trying = 0;
  constructor(private game: Game, private s: Settings, /** opens the character screen, when there is one to open */ private who: () => (() => void) | null, private totals: () => Totals) { addEventListener("resize", () => this.measure()); }
  open(at: Bench = "rifle") { this.at = at; this.two = at === "second"; this.game.onBench = () => this.place(); this.render(); this.game.study(at); }
  close() { clearTimeout(this.trying); if (this.game.bench) this.game.study(null); }
  key(e: KeyboardEvent) { const n = gunOn(e.code); if (this.s.loadouts[n] && !this.two) this.choose(n); }
  /** One step out: from a part to its gun, then to all the guns. False when there's nowhere left to step. */
  back() { if (this.at === "rifle") return false; this.go(this.at === "second" ? "rifle" : this.home); return true; }

  private get l() { return this.two ? plain(this.s.second) : this.game.loadout; }
  private get home(): Bench { return this.two ? "second" : "rifle"; }
  private click() { this.game.audio.play("ui_click", { bus: "ui" }); }
  private go(at: Bench) { this.at = at; this.two = at === "second" || (this.two && at !== "rifle"); this.click(); this.render(); this.game.study(at, this.l); }
  private choose(n: number) { takeFirst(this.s, n); const slot = slotOf(this.at); if (slot && !slotsOf(rifleOf(this.l)).includes(slot)) this.at = "rifle"; this.click(); this.render(); this.game.study(this.at, this.l); }
  private change(l: Loadout) { if (this.two) takeSecond(this.s, l.rifle); else this.s.loadouts[this.s.loadouts.findIndex((q) => q.rifle === l.rifle)] = l; saveSettings(this.s); this.game.audio.play(this.at === "knife" ? "knife_draw" : this.at === "nade" ? "pin" : slotOf(this.at) ? "mag_in" : "ui_click", { bus: "ui" }); this.render(); this.game.study(this.at, this.l); }

  /** What you would be carrying with this card pressed. */
  private with(id: string): Loadout {
    const l = this.l, slot = slotOf(this.at)?.slot;
    if (slot) { const parts = { ...l.parts }; if (id) parts[slot] = id; else delete parts[slot]; return { ...l, parts }; }
    return this.at === "knife" ? { ...l, knife: id } : this.at === "nade" ? { ...l, nade: id as Loadout["nade"] } : plain(id);
  }
  private cards(): { now: string; list: Card[]; title: string } {
    const l = this.l, slot = slotOf(this.at), r = rifleOf(l).id;
    if (this.at === "knife") return { title: "Knife", now: l.knife, list: KNIVES.map((k) => ({ id: k.id, name: k.name, note: k.blurb, img: k.id })) };
    if (this.at === "nade") return { title: "Grenade", now: l.nade, list: (["frag", "impact", "stun", "drink"] as const).map((k) => ({ id: k, name: PACKS[k].name, note: PACKS[k].note, img: k })) };
    if (this.at === "second") return { title: "Second gun", now: l.rifle, list: SIDEARMS.map((q) => ({ id: q.id, name: q.name, note: q.blurb, img: q.id })) };
    if (!slot) return { title: tunable(this.s) ? "Paint and tuning" : "Paint", now: "", list: [] };
    return { title: slot.label, now: l.parts[slot.slot] ?? "", list: [{ id: "", name: slot.bare, note: slot.note, img: this.bare(slot.slot, r) }, ...PARTS.filter((p) => p.slot === slot.slot && takes(rifleOf(l), p)).map((p) => ({ id: p.id, name: p.name, note: p.note, img: partPicture(p.id, r) }))] };
  }
  private bare(slot: Slot, rifle: string) { return slot === "optic" ? `scope-${rifle}` : slot === "mag" && rifle !== "mosin" ? `mag-${rifle}` : undefined; }

  /** Fills the right side with `next`, set against what you carry now. */
  private compare(next = this.l) {
    const l = this.l, r = this.game.built(next), was = this.game.built(l), facts: (Node | null)[] = [], table = <T>(stats: Stat<T>[], now: T, then: T) => h("dl", "stats", stats.map((s) => row(s, now, then)).join(""));
    const [name, blurb] = this.at === "knife" ? [knifeOf(next).name, knifeOf(next).blurb] : this.at === "nade" ? [PACKS[next.nade].name, PACKS[next.nade].note] : [r.name, r.blurb]; this.title.innerHTML = `<h2>${name}</h2><p>${blurb}</p><p class="tally-of">${tally(this.totals(), name)}</p>`;
    if (this.at === "knife") facts.push(table(BLADE, knifeOf(l), knifeOf(next))); else if (this.at === "nade") { const was = thrown(l.nade), to = thrown(next.nade); if (to) facts.push(blastDamage(to, was), table(BOMB, was ?? to, to)); else facts.push(table(BUZZ, PACKS[l.nade], PACKS[next.nade])); } else facts.push(gunDamage(r, was), table(GUN, was, r), bulletDrop(r, was));
    this.facts.replaceChildren(...facts.filter((x) => x !== null)); this.fill(next, was, r);
  }
  /** The places on the gun, each showing what's there. */
  private fill(l: Loadout, was: Rifle, r: Rifle) {
    const focus = (document.activeElement as HTMLElement | null)?.dataset.key, here = this.slots.contains(document.activeElement); this.slots.replaceChildren(); this.slots.hidden = this.at === "knife" || this.at === "nade"; const parts = slotsOf(r);
    const tile = (at: Bench, label: string, art: string, value: string) => { const b = this.tag(button(at === this.at ? "on" : "", `${art}<span>${label}</span><b>${value}</b>`, () => this.go(at === this.at ? this.home : at)), `slot-${at}`), dot = () => this.dots.get(at as Slot); b.onpointerenter = () => dot()?.classList.add("lit"); b.onpointerleave = () => dot()?.classList.remove("lit"); this.slots.append(b); return b; };
    for (const s of parts) { const p = partsFor(r, l.parts).find((q) => q.slot === s.slot); tile(s.slot, s.label, picture(p ? partPicture(p.id, l.rifle) : this.bare(s.slot, l.rifle)), p?.name ?? s.bare); }
    const tunes = tunable(this.s), mine = (tunes && !!this.s.tunes[r.id]) || this.s.paints[r.id] !== undefined; if (parts.length && !r.flint && (tunes || r.id !== "mosin")) tile("paint", tunes ? "Paint, tuning" : "Paint", `<i class="swatch" style="background:#${this.game.paint(r).toString(16).padStart(6, "0")}"></i>`, mine ? "Yours" : "Stock");
    const canvas = tile("recoil", "Recoil", "<canvas></canvas>", "Try it").querySelector("canvas")!; canvas.title = verdict(r, true); if (here && focus) this.slots.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
    const same = JSON.stringify([was.kick, was.hipSpread, was.cycle]) === JSON.stringify([r.kick, r.hipSpread, r.cycle]), set = (q: Rifle, color: string) => ({ holes: pattern(q, true), color, join: !!q.auto, ring: loose(q) });
    requestAnimationFrame(() => { if (canvas.isConnected) drawTarget(canvas, same ? [set(r, "#f6eee0")] : [set(was, "#f6eee066"), set(r, "#ffcf5c")], true); });
  }

  private workshop() {
    const r = rifleOf(this.l), tunes = tunable(this.s), box = h("div", "workshop"), save = () => saveSettings(this.s), sliders = h("div", "sliders"), t = { ...STOCK, ...(this.s.tunes[r.id] ?? {}) };
    if (r.id !== "mosin") { const paints = h("div", "paints"); for (const p of PAINTS) { const b = button(this.game.paint(r) === p ? "on" : "", "", () => { this.s.paints[r.id] = p; save(); this.go("paint"); }); b.style.background = `#${p.toString(16).padStart(6, "0")}`; b.ariaLabel = `Paint ${p.toString(16)}`; paints.append(b); } box.append(paints); }
    if (tunes) for (const k of TUNE_RANGE) if (k.key !== "drop" || r.drop) sliders.append(slider(k.label, t[k.key], k.min, k.max, 0.05, (v) => { this.s.tunes[r.id] = { ...STOCK, ...(this.s.tunes[r.id] ?? {}), [k.key]: v }; this.compare(); }, (v) => { const say = UNITS[k.key], on = (x: number) => say(tuned(fitted(r, this.l.parts), { ...(this.s.tunes[r.id] ?? {}), [k.key]: x })); return on(v) + (Math.abs(v - 1) < 0.001 ? "" : ` <s>${on(1).replace(/ at .*/, "")}</s>`); }, save));
    box.append(h("p", "", `${tunes ? "You're in sandbox mode. Tuning only affects your guns here." : "You can tune how a gun handles in sandbox. Everywhere else it handles the same for everyone."} Got an idea for balancing the guns? <a href="${BALANCE}" target="_blank" rel="noopener">Open an issue on GitHub</a>.`)); if (tunes) box.append(sliders); box.append(button("link", "Back to stock", () => { if (tunes) delete this.s.tunes[r.id]; delete this.s.paints[r.id]; this.change(plain(r.id)); })); return box;
  }
  /** Shows a card on the right while you point at it. The gun itself waits a moment, so sweeping across doesn't swap ten of them. */
  private card(b: HTMLButtonElement, l: Loadout) {
    const on = () => { this.compare(l); clearTimeout(this.trying); this.trying = window.setTimeout(() => this.game.study(this.at, l), 70); }; b.onpointerenter = on; b.onfocus = () => { if (b.matches(":focus-visible")) on(); }; return b;
  }
  private arsenal() {
    const box = h("div", "arsenal"), l = this.l, col = (name: string, cells: HTMLElement[], low: boolean) => { const c = h("section", low ? "low" : "", `<h3>${name}</h3>`); c.style.setProperty("--n", `${cells.length}`); c.append(...cells); box.append(c); };
    SHELVES.forEach(([name, end], c) => { const first = SHELVES[c - 1]?.[1] ?? 0; col(name, RIFLES.slice(first, end).map((r, i) => { const n = first + i, set = this.s.loadouts[n]!, extra = partsFor(r, set.parts), b = this.tag(button(`cell ${set === l ? "on" : ""}`, `<kbd>${gunKey(n)}</kbd>${picture(r.id)}<b>${r.name}</b><span>${r.flint ? "Flintlock" : ACTION[r.action]}</span>${extra.length ? `<em title="${extra.map((p) => p.name).join(", ")}">${extra.map((p) => picture(partPicture(p.id, r.id))).join("")}</em>` : ""}`, () => this.choose(n)), `gun-${r.id}`); b.setAttribute("aria-pressed", String(set === l)); return this.card(b, set); }), c > 2); });
    const c = characterOf(this.s.tool), who = this.who(), gear = (at: Bench, img: string, name: string, what: string) => { const b = this.tag(button("cell", `${picture(img)}<b>${name}</b><span>${what}</span>`, () => this.go(at)), `gear-${at}`); return b; };
    const me = button("cell", `${powerIcon(c)}<b>${c.name}</b><span>${c.power}</span>`, () => { this.click(); who?.(); }); me.disabled = !who; const more = h("section", "more"), two = rifleOf(plain(this.s.second)); more.append(gear("second", two.id, two.name, "Second gun"), gear("knife", l.knife, knifeOf(l).name, "Knife"), gear("nade", l.nade, PACKS[l.nade].name, "Grenade"), me); box.append(more); return box;
  }

  render() {
    clearTimeout(this.trying); const focus = (document.activeElement as HTMLElement | null)?.dataset.key, side = h("div", "side"), pick = h("div", "pick"); this.root.innerHTML = ""; this.dots.clear();
    const stage = h("div", "stage"); stage.onpointerdown = (e) => { if (this.at === "recoil") { void this.game.audio.start(); void this.game.input.lock(); return; } this.drag = { x: e.clientX, y: e.clientY }; stage.setPointerCapture(e.pointerId); }; stage.onpointerup = stage.onpointercancel = () => (this.drag = null);
    stage.onpointermove = (e) => { if (!this.drag) return; const q = this.game.vm.spin; q.x += (e.clientX - this.drag.x) * 0.008; q.y += (e.clientY - this.drag.y) * 0.006; this.drag = { x: e.clientX, y: e.clientY }; };
    stage.onwheel = (e) => { const q = this.game.vm.spin; q.zoom = Math.min(1.35, Math.max(0.5, q.zoom * Math.exp(e.deltaY * 0.0012))); };
    for (const s of slotsOf(rifleOf(this.l))) { const d = button("dot", `<span>${s.label}</span>`, () => this.go(s.slot)); d.ariaLabel = s.label; d.tabIndex = -1; this.dots.set(s.slot, d); }
    this.root.classList.toggle("shooting", this.at === "recoil");
    if (this.at === "rifle") pick.append(this.arsenal()); else if (this.at !== "recoil") {
      const { now, list, title } = this.cards(), top = h("header"), tray = h("div", "tray"); top.append(this.tag(button("link", this.two && this.at !== "second" ? "Second gun" : "All guns", () => this.back()), "all"), h("h3", "", title)); if (this.at === "paint") tray.append(this.workshop());
      for (const c of list) { const b = this.tag(button(`card ${c.id === now ? "on" : ""}`, `${picture(c.img)}<b>${c.name}</b><p>${c.note}</p>`, () => this.change(this.with(c.id))), `card-${c.id}`); b.setAttribute("aria-pressed", String(c.id === now)); tray.append(this.card(b, this.with(c.id))); }
      pick.append(top, tray);
    }
    pick.onpointerleave = () => { if (this.at === "paint") return; clearTimeout(this.trying); this.compare(); this.game.study(this.at, this.l); };
    this.compare(); side.append(this.title, this.hole, this.slots, this.facts); this.root.append(stage, ...this.dots.values()); if (this.at === "recoil") this.root.append(button("link leave", this.two ? "Second gun" : "All guns", () => this.back()), this.caption); else this.root.append(pick, side); this.measure(); this.place();
    if (focus) this.root.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
  }
  private tag(b: HTMLButtonElement, key: string) { b.dataset.key = key; return b; }
  /** Tells the camera which part of the screen is free for the gun. */
  measure() { const b = this.hole.getBoundingClientRect(); if (b.width && b.height) Object.assign(this.game.vm.frame, { x: ((b.left + b.width / 2) / innerWidth) * 2 - 1, y: 1 - ((b.top + b.height / 2) / innerHeight) * 2, w: b.width / innerWidth, h: b.height / innerHeight }); }
  /** Keeps the dots on the gun as it turns. */
  private place() {
    this.root.classList.toggle("held", this.at === "recoil" && this.game.input.locked);
    if (this.at === "recoil") { const s = this.game.shots, cm = (m: number) => `${Math.round(m * 100)} cm`, k = (a: Action) => `<kbd>${this.game.key(a)}</kbd>`, html = s && (s.fired > 1 || s.wide > 0) ? `${s.fired} fired. ${cm(s.high)} high, ${cm(s.wide)} wide at ${FAR} m.` : this.game.input.locked ? `${k("ads")} aims, ${this.game.built(this.l).side ? `${k("sight")} swaps sights, ` : ""}${k("reload")} reloads onto a clean target. <kbd>Esc</kbd> puts it down.` : "Click to pick it up and shoot."; if (this.caption.innerHTML !== html) this.caption.innerHTML = html; }
    const spots = this.game.vm.spots(), show = this.at === this.home || this.at === "paint";
    for (const [slot, d] of this.dots) { d.classList.toggle("off", !show || !spots); if (show && spots) { const p = this.game.vm.onScreen(spots[slot]); d.style.transform = `translate(${p.x * innerWidth}px, ${p.y * innerHeight}px)`; } }
  }
}
