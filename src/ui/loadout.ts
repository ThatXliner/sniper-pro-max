import { at as file } from "../engine/files";
import { KNIVES, NADES, PAINTS, PARTS, RIFLES, SLOTS, STOCK, TUNE_RANGE, fade, fitted, holdover, leastDrop, pace, plain, rifleOf, saveSettings, tuned, type Knife, type Loadout, type Nade, type Rifle, type Settings, type Slot, type Tune } from "../game/config";
import type { Action } from "../engine/keys";
import { FAR } from "../game/range";
import { WALK } from "../game/player";
import { pattern, STILL } from "../game/recoil";
import type { Game } from "../game/game";
import type { Bench } from "../game/viewmodel";
import { button, h, slider } from "./dom";
import { drawTarget, flip, verdict } from "./recoil";

/** One line of the comparison. `span` runs from the worst end of the bar to the best; without it neither end is better. */
interface Stat<T> { label: string; of(t: T): number; text(t: T): string; span?: [worst: number, best: number] }
const s2 = (n: number) => `${n.toFixed(2)} s`;
/** How many rounds to the body put someone down at this range. */
export const hits = (r: Rifle, metres = 0) => Math.ceil(100 / (r.damage.torso * fade(r, metres)));
const ACTION: Record<Rifle["action"], string> = { bolt: "Bolt-action", semi: "Semi-auto", auto: "Full auto", burst: "Three-round burst" };
// ammunition and rate run from five rounds to seventy, so their bars grow by the root
const GUN: Stat<Rifle>[] = [
  { label: "Body shots to kill", of: (r) => 1 / hits(r), text: (r) => (hits(r, 60) > hits(r) ? `${hits(r)}, or ${hits(r, 60)} far off` : `${hits(r)}`), span: [0, 1] },
  { label: "Rounds", of: (r) => Math.sqrt(r.mag), text: (r) => `${r.mag}`, span: [0, 9] },
  { label: "Fires", of: (r) => Math.sqrt(pace(r)), text: (r) => `${Math.round(pace(r))} a minute`, span: [0, 32] },
  { label: "Aims in", of: (r) => r.ads, text: (r) => s2(r.ads), span: [0.42, 0.04] },
  { label: "Reloads", of: (r) => r.reload, text: (r) => s2(r.reload), span: [4, 0.6] },
  { label: "Moves", of: (r) => r.move, text: (r) => `${(r.move * WALK).toFixed(1)} m/s`, span: [0.78, 1.14] },
  { label: "Bullet", of: (r) => r.velocity, text: (r) => `${Math.round(r.velocity)} m/s`, span: [250, 1750] },
  { label: "They spot you", of: (r) => r.notice ?? 0, text: (r) => (r.notice ? `${s2(Math.abs(r.notice))} ${r.notice > 0 ? "later" : "sooner"}` : "as usual"), span: [-0.25, 0.5] },
  { label: "Zoom", of: (r) => r.zoom[1], text: (r) => { const [a, b] = r.zoom.map((z) => +z.toFixed(1)); return a === b ? `${a}×` : `${a}× to ${b}×`; } },
];
/** What a tuning slider means on this gun, in the units you'd feel. */
const UNITS: Record<keyof Tune, (r: Rifle) => string> = {
  cycle: (r) => `${Math.round(pace(r))} a minute`, ads: (r) => `${r.ads.toFixed(2)} s`, move: (r) => `${(r.move * WALK).toFixed(1)} m/s`, kick: (r) => `${flip(r).up.toFixed(1)}° a shot`,
  zoom: (r) => { const [a, b] = r.zoom.map((z) => +z.toFixed(1)); return a === b ? `${a}×` : `${a}× to ${b}×`; }, drop: (r) => (r.drop ? `${Math.round(Math.tan(holdover(r, 60)) * 6000)} cm at 60 m` : "none"),
};
const cuts = (n: number) => (n >= 100 ? "1 cut" : `${Math.ceil(100 / n)} cuts`);
const BLADE: Stat<Knife>[] = [
  { label: "Swings", of: (k) => k.swing, text: (k) => s2(k.swing), span: [0.9, 0.15] }, { label: "Reaches", of: (k) => k.reach, text: (k) => `${k.reach.toFixed(1)} m`, span: [1.4, 3.1] },
  { label: "Kills from the front", of: (k) => 1 / Math.ceil(100 / k.front), text: (k) => cuts(k.front), span: [0, 1] }, { label: "Kills from behind", of: () => 1, text: (k) => cuts(k.back), span: [0, 1] },
  { label: "Moves", of: (k) => k.move, text: (k) => `${(k.move * WALK).toFixed(1)} m/s`, span: [0.9, 1.3] },
];
const BOMB: Stat<Nade>[] = [
  { label: "Goes off", of: (n) => (n.touch ? 0 : n.fuse), text: (n) => (n.touch ? "on touch" : `after ${n.fuse} s`) }, { label: "Reaches", of: (n) => n.radius, text: (n) => `${n.radius} m`, span: [0, 16] },
  { label: "Kills within", of: (n) => (n.damage ? n.radius * (1 - 100 / n.damage) : 0), text: (n) => (n.damage ? `${(n.radius * (1 - 100 / n.damage)).toFixed(1)} m` : "doesn't"), span: [0, 6] }, { label: "You carry", of: (n) => n.carry, text: (n) => `${n.carry}`, span: [0, 3] },
];
const row = <T>(s: Stat<T>, now: T, next: T) => {
  const at = (t: T) => (s.span ? Math.min(1, Math.max(0.02, (s.of(t) - s.span[0]) / (s.span[1] - s.span[0]))) * 100 : 0), a = at(now), b = at(next), changed = Math.abs(s.of(now) - s.of(next)) > 1e-4, side = !changed || !s.span ? "" : b > a ? "up" : "down";
  return `<div class="stat ${side}"><dt>${s.label}</dt><dd>${s.text(next)}</dd>${s.span ? `<i style="--a:${Math.min(a, b)}%;--b:${Math.max(a, b)}%"></i>` : ""}</div>`;
};
const table = <T>(stats: Stat<T>[], now: T, next: T) => stats.map((s) => row(s, now, next)).join("");

interface Card { id: string; name: string; note: string; img?: string | undefined }
const slotOf = (at: Bench) => SLOTS.find((s) => s.slot === at);
/** Which picture shows a part. Magazines have one for each gun. */
export const partPicture = (id: string, rifle: string) => (rifle === "mosin" ? ({ extended: "mosin_mag", quickmag: "mosin_clip" } as Record<string, string>)[id] : id === "extended" || id === "quickmag" ? `mag-${rifle}-${id}` : undefined) ?? id;

/** Pick a gun, then a place on the gun, then what goes there. Pointing at a card tries it on. */
export class LoadoutScreen {
  readonly root = h("section", "bench"); private at: Bench = "rifle"; private stats = h("dl", "stats"); private dots = new Map<Slot, HTMLElement>(); private drag: { x: number; y: number } | null = null; private caption = h("p", "tally");
  constructor(private game: Game, private s: Settings, private leave: () => void, private play: () => void) {}
  open(at: Bench = "rifle") { this.at = at; this.game.onBench = () => this.place(); this.game.study(this.at); this.render(); }
  close() { if (this.game.bench) this.game.study(null); }
  key(e: KeyboardEvent) { const n = +e.key; if (n >= 1 && n <= this.s.loadouts.length) this.choose(n - 1); }

  private get l() { return this.game.loadout; }
  private click() { this.game.audio.play("ui_click", { bus: "ui" }); }
  private go(at: Bench) { this.at = at; this.click(); this.game.study(at); this.render(); }
  private choose(i: number) { this.s.pick = i; saveSettings(this.s); this.click(); this.game.study(this.at); this.render(); }
  private change(l: Loadout) { this.s.loadouts[this.s.pick] = l; saveSettings(this.s); this.game.audio.play(this.at === "knife" ? "knife_draw" : this.at === "nade" ? "pin" : slotOf(this.at) ? "mag_in" : "ui_click", { bus: "ui" }); this.game.study(this.at); this.render(); }

  /** What you would be carrying after pressing a card: another gun with its own gear, or this one with a part swapped in. */
  private with(id: string): Loadout {
    const l = this.l, slot = slotOf(this.at)?.slot;
    if (slot) { const parts = { ...l.parts }; if (id) parts[slot] = id; else delete parts[slot]; return { ...l, parts }; }
    return this.at === "knife" ? { ...l, knife: id } : this.at === "nade" ? { ...l, nade: id as Loadout["nade"] } : this.s.loadouts.find((q) => q.rifle === id) ?? l;
  }
  private cards(): { now: string; list: Card[] } {
    const l = this.l, slot = slotOf(this.at), r = rifleOf(l).id;
    if (this.at === "rifle") return { now: r, list: RIFLES.map((q) => ({ id: q.id, name: q.name, note: ACTION[q.action], img: q.id })) };
    if (this.at === "knife") return { now: l.knife, list: KNIVES.map((k) => ({ id: k.id, name: k.name, note: k.blurb, img: k.id })) };
    if (this.at === "nade") return { now: l.nade, list: (["frag", "impact", "stun"] as const).map((k) => ({ id: k, name: NADES[k].name, note: NADES[k].note, img: k })) };
    if (!slot) return { now: "", list: [] };
    const clip = r === "mosin", bare = slot.slot === "optic" ? `scope-${r}` : slot.slot === "mag" && !clip ? `mag-${r}` : undefined;
    return { now: l.parts[slot.slot] ?? "", list: [{ id: "", name: slot.bare, note: slot.note, img: bare }, ...PARTS.filter((p) => p.slot === slot.slot).map((p) => ({ id: p.id, name: p.name, note: p.note, img: partPicture(p.id, r) }))] };
  }

  private compare(next = this.l) {
    const l = this.l, knife = (q: Loadout) => KNIVES.find((k) => k.id === q.knife) ?? KNIVES[0]!, r = this.game.built(next);
    if (this.at === "knife") this.stats.innerHTML = `<h2>${knife(next).name}</h2><p>${knife(next).blurb}</p>${table(BLADE, knife(l), knife(next))}`;
    else if (this.at === "nade") this.stats.innerHTML = `<h2>${NADES[next.nade].name}</h2><p>${NADES[next.nade].note}</p>${table(BOMB, NADES[l.nade], NADES[next.nade])}`;
    else { const cm = Math.round(Math.tan(holdover(r, 60)) * 6000); this.stats.innerHTML = `<h2>${r.name}</h2><p>${r.blurb}${cm > 0 ? ` Drops ${cm} cm at 60 m.` : ""}</p>${table(GUN, this.game.built(l), r)}`; this.preview(this.game.built(l), r); }
  }

  /** A small target under the numbers: where this build puts its shots, and where the one you're pointing at would. */
  private preview(now: Rifle, next: Rifle) {
    const b = button("mini", `<span>Recoil</span><canvas></canvas><small>${verdict(next, true)}</small>`, () => this.go("recoil")); b.dataset.key = "mini"; b.tabIndex = -1; this.stats.append(b);
    const same = JSON.stringify([now.kick, now.hipSpread, now.cycle]) === JSON.stringify([next.kick, next.hipSpread, next.cycle]), set = (r: Rifle, color: string) => ({ holes: pattern(r, true), color, join: !!r.auto, ring: r.hipSpread * STILL });
    requestAnimationFrame(() => { const c = b.querySelector("canvas")!; if (c.isConnected) drawTarget(c, same ? [set(next, "#f6eee0")] : [set(now, "#f6eee066"), set(next, "#ffcf5c")], true); });
  }

  private workshop() {
    const r = rifleOf(this.l), t = { ...STOCK, ...(this.s.tunes[r.id] ?? {}) }, box = h("div", "workshop"), save = () => saveSettings(this.s), sliders = h("div", "sliders");
    if (r.id !== "mosin") { const paints = h("div", "paints"); for (const p of PAINTS) { const b = button(this.game.paint(r) === p ? "on" : "", "", () => { this.s.paints[r.id] = p; save(); this.go("paint"); }); b.style.background = `#${p.toString(16).padStart(6, "0")}`; b.ariaLabel = `Paint ${p.toString(16)}`; paints.append(b); } box.append(paints); }
    for (const k of TUNE_RANGE) sliders.append(slider(k.label, t[k.key], k.key === "drop" ? leastDrop(r) : k.min, k.max, 0.05, (v) => { this.s.tunes[r.id] = { ...STOCK, ...(this.s.tunes[r.id] ?? {}), [k.key]: v }; this.compare(); }, (v) => { const say = UNITS[k.key], on = (x: number) => say(tuned(fitted(r, this.l.parts), { ...(this.s.tunes[r.id] ?? {}), [k.key]: x })); return on(v) + (Math.abs(v - 1) < 0.001 ? "" : ` <s>${on(1)}</s>`); }, save));
    box.append(sliders); return box;
  }

  render() {
    const l = this.l, r = rifleOf(l), { now, list } = this.cards(), focus = (document.activeElement as HTMLElement | null)?.dataset.key;
    this.root.innerHTML = ""; this.dots.clear();
    const tabs = h("nav", "sets"); this.s.loadouts.forEach((q, i) => tabs.append(this.tag(button(i === this.s.pick ? "on" : "", `<kbd>${i + 1}</kbd>${rifleOf(q).name}`, () => this.choose(i)), `set${i}`)));
    const rail = h("nav", "rail"), item = (at: Bench, label: string, value: string) => { const b = this.tag(button(at === this.at ? "on" : "", `<span>${label}</span>${value}`, () => this.go(at)), `rail-${at}`); const dot = () => this.dots.get(at as Slot); b.onpointerenter = () => dot()?.classList.add("lit"); b.onpointerleave = () => dot()?.classList.remove("lit"); rail.append(b); };
    item("rifle", "Rifle", r.name); for (const s of SLOTS) item(s.slot, s.label, PARTS.find((p) => p.id === l.parts[s.slot])?.name ?? s.bare); item("recoil", "Recoil", "Test it"); item("paint", "Paint and tuning", this.s.tunes[r.id] || this.s.paints[r.id] ? "Yours" : "Stock"); item("knife", "Knife", KNIVES.find((k) => k.id === l.knife)?.name ?? ""); item("nade", "Grenade", NADES[l.nade].name);
    rail.append(button("link", "Back to stock", () => { delete this.s.tunes[r.id]; delete this.s.paints[r.id]; this.change(plain(r.id)); }));
    const stage = h("div", "stage"); stage.onpointerdown = (e) => { if (this.at === "recoil") { void this.game.audio.start(); void this.game.input.lock(); return; } this.drag = { x: e.clientX, y: e.clientY }; stage.setPointerCapture(e.pointerId); }; stage.onpointerup = stage.onpointercancel = () => (this.drag = null);
    stage.onpointermove = (e) => { if (!this.drag) return; const q = this.game.vm.spin; q.x += (e.clientX - this.drag.x) * 0.008; q.y += (e.clientY - this.drag.y) * 0.006; this.drag = { x: e.clientX, y: e.clientY }; };
    stage.onwheel = (e) => { const q = this.game.vm.spin; q.zoom = Math.min(1.35, Math.max(0.5, q.zoom * Math.exp(e.deltaY * 0.0012))); };
    for (const s of SLOTS) { const d = button("dot", `<span>${s.label}</span>`, () => this.go(s.slot)); d.ariaLabel = s.label; d.tabIndex = -1; this.dots.set(s.slot, d); }
    this.root.classList.toggle("shooting", this.at === "recoil"); const tray = h("div", "tray"); if (this.at === "paint") tray.append(this.workshop());
    for (const c of list) {
      const b = this.tag(button(`card ${c.id === now ? "on" : ""}`, `${c.img ? `<img src="${file(`/ui/${c.img}.webp`)}" alt="" draggable="false"/>` : `<div class="bare"></div>`}<b>${c.name}</b><p>${c.note}</p>`, () => (this.at === "rifle" ? this.choose(this.s.loadouts.indexOf(this.with(c.id))) : this.change(this.with(c.id)))), `card-${c.id}`); b.setAttribute("aria-pressed", String(c.id === now));
      const on = () => { this.compare(this.with(c.id)); if (this.at !== "rifle") this.game.study(this.at, this.with(c.id)); }; b.onpointerenter = on; b.onfocus = on; tray.append(b);
    }
    tray.onpointerleave = () => { this.compare(); this.game.study(this.at); };
    const top = h("header"); top.append(button("link", "Back", () => { this.click(); this.leave(); }), tabs, button("play", this.game.phase === "paused" ? "Resume" : "Play", this.play));
    this.compare(); this.root.append(stage, ...this.dots.values(), top, rail, this.stats, tray); if (this.at === "recoil") this.root.append(this.caption); this.place();
    if (focus) this.root.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
  }
  private tag(b: HTMLButtonElement, key: string) { b.dataset.key = key; return b; }
  /** Keeps the dots on the gun as it turns. */
  private place() {
    this.root.classList.toggle("held", this.at === "recoil" && this.game.input.locked);
    if (this.at === "recoil") { const s = this.game.shots, cm = (m: number) => `${Math.round(m * 100)} cm`, k = (a: Action) => `<kbd>${this.game.key(a)}</kbd>`, html = s && s.fired > 1 ? `${s.fired} fired. ${cm(s.high)} high, ${cm(s.wide)} wide at ${FAR} m.` : this.game.input.locked ? `${k("ads")} aims, ${k("reload")} reloads onto a clean target. <kbd>Esc</kbd> puts it down.` : "Click to pick it up and shoot."; if (this.caption.innerHTML !== html) this.caption.innerHTML = html; }
    const spots = this.game.vm.spots(), show = this.at === "rifle" || this.at === "paint";
    for (const [slot, d] of this.dots) { d.classList.toggle("off", !show || !spots); if (show && spots) { const p = this.game.vm.onScreen(spots[slot]); d.style.transform = `translate(${p.x * innerWidth}px, ${p.y * innerHeight}px)`; } }
  }
}
