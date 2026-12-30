import { NO_ROOM, ROOM, rollOf, shelf, sift, toss, type Kept } from "../engine/shelf";
import { savable } from "../engine/save";
import type { Action } from "../engine/keys";
import { ORDERS, saveSettings, type Settings } from "../game/config";
import type { Game } from "../game/game";
import type { Cut } from "../game/reel";
import { Gone, type Showing, type Theatre } from "../game/theatre";
import { cardOf } from "../world/catalogue";
import { button, h } from "./dom";

interface Item extends Showing { /** what goes beside its name */ note: string }
const mb = (n: number) => (n < 1e5 ? `${Math.max(1, Math.round(n / 1e3))} KB` : `${n >= 1e7 ? Math.round(n / 1e6) : (n / 1e6).toFixed(1)} MB`), day = (t: number) => new Date(t).toLocaleDateString("en", { day: "numeric", month: "short" }), clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`, place = (id: string) => cardOf(id)?.name ?? "";
const seconds = (c: { from: number; to: number }) => `${Math.round(c.to - c.from)} s`;

/** Hands somebody a file. It never leaves this computer unless they send it. */
function hand(file: Blob, name: string) { const a = document.createElement("a"), url = URL.createObjectURL(file); a.href = url; a.download = `${name.replace(/[^\p{L}\p{N} ,×-]/gu, "")}.${file.type.includes("mp4") ? "mp4" : "webm"}`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
/** A button that asks once more before it does something you can't take back. */
const sure = (label: string, act: () => void) => { const b = button("link", label, () => { if (b.dataset.sure) act(); else { b.dataset.sure = "1"; b.textContent = "Press again"; } }); b.onblur = () => { delete b.dataset.sure; b.textContent = label; }; return b; };

/** A screen with a bar under it, and the list of what's on. */
class Screen {
  readonly root = h("section", "reel"); readonly list = h("div", "beats"); readonly acts = h("nav", "acts"); items: Item[] = []; at = -1; /** what a click on a name does instead of playing it, and which are ticked */ pick: ((it: Item) => void) | null = null; picked = new Set<string>(); /** what the buttons are, when it isn't saving */ buttons: () => (HTMLElement | false)[] = () => [];
  private bar = document.createElement("input"); private clock = h("output"); private eyes = button("", "First person", () => this.t.look("eyes")); private film = button("", "Cinematic", () => this.t.look("film")); private ctl = h("div", "ctl"); private share = 0; private said = "";
  constructor(readonly t: Theatre, private onward: boolean, /** it can't be played any more */ private gone: (it: Item) => void) {
    Object.assign(this.bar, { type: "range", min: "0", max: "1", step: "any", ariaLabel: "Where in the clip" }); this.bar.oninput = () => this.t.seek(+this.bar.value); this.bar.onchange = () => this.bar.blur(); const line = h("label", "slider"), side = h("div", "opts"); line.append(this.bar); side.append(this.eyes, this.film); this.ctl.append(line, this.clock, side); this.root.append(this.ctl, this.acts);
  }
  /** what's on, even when the list has been narrowed down past it */
  get now() { return this.items[this.at] ?? (this.t.canvas.parentElement === this.root ? ((this.t.now as Item | null) ?? undefined) : undefined); }
  /** Takes a new list without disturbing what's playing. */
  set(items: Item[]) {
    const old = new Map(this.items.map((i) => [i.id, i])), on = this.now?.id; this.items = items.map((i) => old.get(i.id) ?? i); this.at = on ? this.items.findIndex((i) => i.id === on) : -1;
    const { pick, picked } = this; this.list.classList.toggle("picking", !!pick);
    this.list.replaceChildren(...this.items.map((it, i) => { const b = button(i === this.at ? "on" : "", "<b></b><small></small>", () => (pick ? pick(it) : void this.play(i))); if (pick) { b.classList.toggle("picked", picked.has(it.id)); b.ariaPressed = String(picked.has(it.id)); } b.firstElementChild!.textContent = it.caption; if (it.mine) b.firstElementChild!.append(h("i", "", "yours")); b.lastElementChild!.textContent = it.note; return b; }));
  }
  /** Has the picture, which only one screen can have at a time. */
  private take() { const { t } = this; if (t.canvas.parentElement !== this.root) this.root.prepend(t.canvas); t.canvas.onclick = () => t.toggle(); t.onTick = () => this.tick(); t.onEnd = () => { if (this.onward && this.at + 1 < this.items.length) void this.play(this.at + 1); }; }
  async play(i: number) {
    const it = this.items[i]; if (!it || this.t.saving) return; this.take(); this.at = i; [...this.list.children].forEach((b, n) => b.classList.toggle("on", n === i)); this.said = this.t.barred(it); this.draw(); if (this.said) return;
    try { await this.t.play(it); } catch (e) { if (e instanceof Gone) this.gone(it); else { console.warn("highlights", e); this.said = "That one won't play"; } } this.draw();
  }
  private tick() { const { at, long } = this.t.time, k = long ? at / long : 0, view = this.t.view; this.bar.value = String(k); this.bar.style.setProperty("--p", `${k * 100}%`); this.clock.textContent = `${clock(at)} / ${clock(long)}`; for (const [b, v] of [[this.eyes, "eyes"], [this.film, "film"]] as const) { b.className = view === v ? "on" : ""; b.ariaPressed = String(view === v); } this.list.querySelector<HTMLElement>(".on")?.style.setProperty("--p", `${k * 100}%`); this.t.canvas.classList.toggle("held", !this.t.playing && !this.t.saving && !!this.t.now); }
  /** Brings the buttons up to date. */
  draw() {
    this.ctl.classList.toggle("off", !this.t.now); const it = this.now, cut = it?.mine && this.t.now === it, note = this.said ? [h("p", "", this.said)] : [];
    if (this.t.saving) { this.acts.replaceChildren(h("p", "", `Making the video, ${Math.floor(this.share * 100)}%`), button("link", "Cancel", () => this.t.saving?.abort())); return; }
    // only what you recorded has loose ends. The game's own clips start and stop where they should
    const trim = cut ? [button("link", "Start here", () => { if (this.t.moment < it.to - 1) this.t.trim(this.t.moment, it.to); this.draw(); }), button("link", "End here", () => { if (this.t.moment > it.from + 1) this.t.trim(it.from, this.t.moment); this.draw(); })] : []; this.acts.replaceChildren(...trim, ...this.buttons().filter((b) => !!b), ...note);
  }
  /** Makes a file of these and hands it over. */
  async save(items: Item[], name: string) {
    this.said = ""; this.share = 0; const p = this.t.save(items, name, (k) => { if (Math.floor(k * 100) !== Math.floor(this.share * 100)) { this.share = k; const e = this.acts.querySelector("p"); if (e && this.t.saving) e.textContent = `Making the video, ${Math.floor(k * 100)}%`; } }); this.draw();
    try { const f = await p; if (f) hand(f, name); } catch (e) { console.warn("highlights", e); this.said = (e as Error).message.startsWith("This browser") ? (e as Error).message : "The video didn't work out"; } this.draw();
  }
  full() { void this.t.canvas.requestFullscreen?.().catch(() => {}); }
  stop() { if (this.t.canvas.parentElement === this.root) this.t.stop(); this.at = -1; this.said = ""; }
}

/** This match's reel, beside the results. It plays by itself, and nothing waits for it. */
export class ReelScreen {
  private p: Screen; private paused = false; private bad = new Set<string>();
  constructor(private game: Game, t: Theatre, private skip: () => void) {
    this.p = new Screen(t, true, (it) => { this.bad.add(it.id); this.update(this.paused); }); this.p.root.insertBefore(this.p.list, this.p.acts);
    this.p.buttons = () => { const { p } = this, it = p.now; return [savable() && !!it && button("link", "Save this clip", () => void p.save([it], it.caption)), savable() && p.items.length > 1 && button("link", "Save the reel", () => void p.save(p.items, "Sniper Pro Max reel")), button("link", "Full screen", () => p.full()), button("link skip", this.paused ? "Close" : "Skip", () => this.skip())]; };
  }
  get root() { return this.p.root; }
  /** Brings it up to date. Safe to call as often as you like. */
  update(paused: boolean) {
    const { p, game } = this, item = (c: Cut): Item => ({ id: c.id, caption: c.caption, note: seconds(c), kind: c.kind, mine: c.mine, map: c.map, from: c.from, to: c.to, roll: async () => c.roll }); this.paused = paused;
    p.set(game.reel.best.filter((c) => !this.bad.has(c.id)).map(item)); if (p.at < 0 && p.items.length && !game.winding) void p.play(0); else p.draw();
  }
  stop() { this.p.stop(); }
}

/** The best of every match and everything you recorded, on a page of its own: names on the left, the one you picked on the right. */
export class Highlights {
  readonly list = h("section", "sheet shelf"); private p: Screen; private all: Kept[] = [];
  private find = Object.assign(document.createElement("input"), { type: "search", placeholder: "Search", ariaLabel: "Search highlights", spellcheck: false, autocomplete: "off" }); private orders = h("div", "opts"); private tools = h("div", "find"); private none = h("p", "", "No highlights match."); private bulk = h("nav", "acts bulk"); private select = button("", "Select", () => this.choose(true)); /** about to delete what's ticked */ private sure = false;
  constructor(private game: Game, private s: Settings, t: Theatre) {
    this.orders.append(...ORDERS.map((o) => button("", { best: "Best", new: "Newest", old: "Oldest", name: "Name" }[o], () => { s.order = o; saveSettings(s); this.show(); })));
    this.find.oninput = () => this.show(); this.find.onkeydown = (e) => { if (e.key !== "Escape") return; if (this.find.value) { this.find.value = ""; this.show(); } else this.find.blur(); }; this.tools.append(this.find, this.orders, this.select);
    this.p = new Screen(t, false, (it) => void this.drop([it.id], `${place(it.map)} has changed since that clip, so it's gone`));
    this.p.buttons = () => { const { p } = this, it = p.now, k = this.all.find((c) => c.id === it?.id); return it && k ? [savable() && button("link", "Save video", () => void p.save([it], it.caption)), button("link", "Full screen", () => p.full()), sure("Delete", () => void this.drop([it.id])), h("small", "", `${seconds(it)}, ${mb(k.bytes)}`)] : []; };
  }
  get stage() { return this.p.root; }
  async open() { try { await this.game.reel.written; this.all = await shelf(); this.draw(); if (this.p.items.length && !this.p.now) void this.p.play(0); } catch (e) { console.warn("highlights", e); this.list.replaceChildren(h("h2", "", "Highlights"), h("p", "", "This browser won't let the game keep files, so there's nowhere to put them.")); this.stage.hidden = true; } }
  close() { this.p.stop(); this.choose(false); }
  private draw(said = "") {
    const { all, list } = this, say = (t: string) => h("p", "", t), top = list.scrollTop, k = (a: Action) => this.game.key(a), trouble = said || this.game.reel.trouble; this.stage.hidden = !all.length; this.show(false);
    list.replaceChildren(h("h2", "", "Highlights"), ...(trouble ? [h("p", "trouble", trouble)] : []), say(`${all.length ? `Your best moments, ${all.length === 1 ? "one clip" : `${all.length} clips`} kept on this device only.` : this.s.clips ? "Nothing here yet. Do something good in a match and it shows up." : "Nothing here yet."} Press ${k("record")} while you play to record something yourself, or ${k("keep")} to keep the last 20 seconds.`), ...(this.s.clips ? [] : [say("Only what you record is being kept. To keep your best moments too, turn that on in Settings.")]),
      ...(all.length > 1 ? [this.tools] : []), ...(this.p.pick ? [this.bulk] : []), ...(all.length ? [this.p.list, this.none, say(`${mb(all.reduce((n, c) => n + c.bytes, 0))} of ${mb(ROOM)}. When it's full, the weakest go, but never yours.`)] : [])); list.scrollTop = top; this.p.draw();
  }
  /** Lists the ones the search finds, in the order picked. */
  private show(draw = true) {
    const { p, s, all } = this, [...by] = this.orders.children; p.set(sift(all, all.length > 1 ? this.find.value : "", s.order).map((c) => ({ id: c.id, caption: c.caption, note: `${place(c.map)}, ${day(c.when)}`, kind: c.kind, mine: c.mine, map: c.map, from: c.from, to: c.to, roll: () => rollOf(c) })));
    const seen = new Set(p.items.map((it) => it.id)); for (const id of p.picked) if (!seen.has(id)) p.picked.delete(id); // only what you can see stays ticked
    this.none.hidden = !!p.items.length; this.select.hidden = !!p.pick; this.ticks(); by.forEach((b, i) => { b.className = s.order === ORDERS[i] ? "on" : ""; b.ariaPressed = String(s.order === ORDERS[i]); }); if (draw) p.draw();
  }
  /** Into or out of ticking clips to delete together. */
  private choose(on: boolean) { const { p } = this; p.picked.clear(); this.sure = false; p.pick = on ? (it) => { if (!p.picked.delete(it.id)) p.picked.add(it.id); this.sure = false; this.show(); } : null; if (this.list.isConnected) this.draw(); }
  /** The bar for what's ticked. Deleting asks once more, right there. */
  private ticks() {
    const { p } = this, n = p.picked.size, fine = (label: string, act: () => void) => button("link", label, () => { act(); this.show(); });
    this.bulk.replaceChildren(...(this.sure ? [h("p", "", `Delete ${n === 1 ? "this clip" : `these ${n}`}? You can't get ${n === 1 ? "it" : "them"} back.`), button("link", "Yes, delete", () => void this.drop([...p.picked])), fine("No", () => (this.sure = false))]
      : [h("small", "", `${n} selected`), fine("Select all", () => p.items.forEach((it) => p.picked.add(it.id))), fine("Clear", () => p.picked.clear()), Object.assign(fine("Delete", () => (this.sure = true)), { disabled: !n }), button("link skip", "Done", () => this.choose(false))]));
  }
  /** Throws these away. What's playing carries on, unless it's one of them; then the one after it in the list goes on. */
  private async drop(ids: string[], said = "") {
    const { p } = this, hit = !p.now || ids.includes(p.now.id), next = Math.max(0, p.at); await toss(ids); if (this.game.reel.trouble === NO_ROOM) this.game.reel.trouble = ""; if (hit) p.stop(); this.all = this.all.filter((c) => !ids.includes(c.id)); for (const id of ids) p.picked.delete(id); this.sure = false; if (this.all.length < 2) p.pick = null;
    this.draw(said); if (hit && p.items.length) void p.play(Math.min(next, p.items.length - 1));
  }
}
