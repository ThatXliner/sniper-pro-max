import { ROOM, shelf, toss, type Kept } from "../engine/shelf";
import type { Game } from "../game/game";
import type { Settings } from "../game/config";
import { MAPS } from "../world/build";
import { button, h } from "./dom";

interface Item { id: string; caption: string; /** what goes beside it */ note: string; /** not written yet */ file: Blob | null }
const mb = (n: number) => `${n >= 1e7 ? Math.round(n / 1e6) : (n / 1e6).toFixed(1)} MB`, day = (t: number) => new Date(t).toLocaleDateString("en", { day: "numeric", month: "short" });

/** Hands somebody a file. It never leaves this computer unless they send it. */
function save(file: Blob, name: string) { const a = document.createElement("a"), url = URL.createObjectURL(file); a.href = url; a.download = `${name.replace(/[^\p{L}\p{N} ,×-]/gu, "")}.${file.type.includes("mp4") ? "mp4" : "webm"}`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
/** A button that asks once more before it does something you can't take back. */
const sure = (label: string, act: () => void) => { const b = button("link", label, () => { if (b.dataset.sure) act(); else { b.dataset.sure = "1"; b.textContent = "Press again to delete"; } }); b.onblur = () => { delete b.dataset.sure; b.textContent = label; }; return b; };

/** A screen, and the list of what's on. */
class Projector {
  readonly video = document.createElement("video"); readonly list = h("div", "beats"); items: Item[] = []; at = -1; private url = "";
  constructor(private volume: () => number, /** go on to the next one by itself */ private onward: boolean, private picked: () => void = () => {}) {
    const v = this.video; v.playsInline = true; v.onclick = () => { if (v.paused) void v.play(); else v.pause(); }; v.onended = () => { if (this.onward) this.play(this.at + 1); };
    v.ontimeupdate = () => this.list.querySelector<HTMLElement>(".on")?.style.setProperty("--p", `${(v.currentTime / (v.duration || 1)) * 100}%`);
  }
  get now() { return this.items[this.at]; }
  /** Takes a new list without disturbing the one that's playing. */
  set(items: Item[]) {
    const on = this.now?.id, waited = this.at >= 0 && !this.now?.file; this.items = items; if (on) this.at = items.findIndex((i) => i.id === on);
    this.list.replaceChildren(...items.map((it, i) => { const b = button(i === this.at ? "on" : "", "<b></b><small></small>", () => this.play(i)); b.firstElementChild!.textContent = it.caption; b.lastElementChild!.textContent = it.note; b.disabled = !it.file; return b; })); if (waited && this.now?.file) this.play(this.at);
  }
  play(i: number) {
    const it = this.items[i]; if (!it) return; this.at = i; [...this.list.children].forEach((b, n) => b.classList.toggle("on", n === i)); this.picked(); if (!it.file) return;
    this.free(); this.video.src = this.url = URL.createObjectURL(it.file); this.video.volume = this.volume(); void this.video.play().catch(() => { /* the browser wants a click first, and it's right there to click */ });
  }
  private free() { if (this.url) URL.revokeObjectURL(this.url); this.url = ""; }
  stop() { this.video.pause(); this.video.removeAttribute("src"); this.video.load(); this.free(); this.at = -1; }
  full() { void this.video.requestFullscreen?.().catch(() => {}); }
}

/** This match's reel, beside the results. It plays by itself, and nothing waits for it. */
export class ReelScreen {
  readonly root = h("section", "reel"); private p: Projector; private acts = h("nav", "acts"); private match = "";
  constructor(private game: Game, s: Settings, private skip: () => void) { this.p = new Projector(() => s.volume, true); this.root.append(this.p.video, this.p.list, this.acts); }
  /** Brings it up to date. Safe to call as often as you like. */
  update(paused: boolean) {
    const best = this.game.reel.best, first = best[0]?.id.slice(0, 36) ?? ""; if (first && first !== this.match) { this.p.stop(); this.match = first; }
    this.p.set(best.map((c) => ({ id: c.id, caption: c.caption, note: `${Math.round(c.seconds)} s`, file: c.file }))); this.root.classList.toggle("wait", !best.some((c) => c.file)); if (this.p.at < 0 && best[0]?.file) this.p.play(0);
    if (!this.acts.childElementCount) {
      const whole = button("link", "Save the reel", async () => { whole.disabled = true; whole.textContent = "Making the video"; const f = await this.game.reel.whole(); whole.disabled = false; whole.textContent = f ? "Save the reel" : "That didn't work"; if (f) save(f, "Sniper Pro Max reel"); });
      this.acts.append(button("link", "Save this clip", () => { const c = this.p.now; if (c?.file) save(c.file, c.caption); }), whole, button("link", "Full screen", () => this.p.full()), button("link skip", "", () => this.skip()));
    }
    this.acts.lastElementChild!.textContent = paused ? "Close" : "Skip"; (this.acts.children[1] as HTMLElement).hidden = best.length < 2;
  }
  stop() { this.p.stop(); }
}

/** The best of every match, on a page of its own: names on the left, the one you picked on the right. */
export class Highlights {
  readonly list = h("section", "sheet shelf"); readonly stage = h("section", "reel"); private p: Projector; private all: Kept[] = []; private acts = h("nav", "acts");
  constructor(private game: Game, private s: Settings) { this.p = new Projector(() => s.volume, false, () => this.act()); this.stage.append(this.p.video, this.acts); }
  async open() { try { this.all = await shelf(); this.draw(); if (this.all.length && this.p.at < 0) this.p.play(0); } catch { this.list.replaceChildren(h("h2", "", "Highlights"), h("p", "", "This browser won't let the game keep files, so there's nowhere to put them.")); this.stage.hidden = true; } }
  close() { this.p.stop(); }
  private draw() {
    const { all, list } = this, k = this.game.reel.kind, say = (t: string) => h("p", "", t), top = list.scrollTop; this.stage.hidden = !all.length; this.p.set(all.map((c) => ({ id: c.id, caption: c.caption, note: `${MAPS.find((m) => m.id === c.map)?.name ?? ""}, ${day(c.when)}`, file: c.file })));
    list.replaceChildren(h("h2", "", "Highlights"), ...(!this.s.clips ? [say("Filming is off. You can turn it on in Settings.")] : this.game.reel.dear ? [say("Filming slowed the game down in this browser, so it's off until you reload.")] : []), ...(all.length ? [say(`Your best clips, on this device only. ${mb(all.reduce((n, c) => n + c.bytes, 0))} of ${mb(ROOM)}. When it's full, the weakest go.`), this.p.list] : this.s.clips ? [say("Nothing here yet. Do something good in a match and it shows up.")] : []),
      ...(all.length && k?.file === "webm" ? [say("This browser can't make MP4s. It saves WebM, which some chat apps won't play.")] : all.length && k?.sound === "opus" ? [say("This browser can't make the usual kind of MP4 sound, so saved clips may be silent in some apps.")] : []), ...(all.length > 1 ? [sure("Delete all", () => void this.drop(all.map((c) => c.id)))] : [])); list.scrollTop = top; this.act();
  }
  private act() { const c = this.all[this.p.at]; this.acts.replaceChildren(...(c ? [button("link", "Save video", () => save(c.file, c.caption)), button("link", "Full screen", () => this.p.full()), sure("Delete", () => void this.drop([c.id])), h("small", "", `${Math.round(c.seconds)} s, ${mb(c.bytes)}`)] : [])); }
  private async drop(ids: string[]) { const next = Math.max(0, this.p.at); await toss(ids); this.p.stop(); this.all = this.all.filter((c) => !ids.includes(c.id)); this.draw(); if (this.all.length) this.p.play(Math.min(next, this.all.length - 1)); }
}
