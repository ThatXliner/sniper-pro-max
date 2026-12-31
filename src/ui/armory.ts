import { at as file } from "../engine/files";
import { KNIVES, PACKS, PARTS, RIFLES, SIDEARMS, SLOTS, plain, rifleOf, takes, type NadeSlot } from "../game/config";
import type { Pack } from "../game/pack";
import { GRADES, GUN_PRICE, PART_PRICE } from "../game/works";
import { button, h } from "./dom";
import { partPicture } from "./loadout";

/** How the armory stands for you. */
export interface Counter { kit: Pack; money: number; /** the guns and attachments you've bought, and how hard your guns have been made to hit */ bought: ReadonlySet<string>; grade: number; /** how far up the armory itself is */ level: number }
export interface Clerk { see(): Counter; /** carries something else from now on */ carry(k: Partial<Pack>): void; /** puts an attachment you own on the gun you hold, or takes it off */ fit(id: string): void; buy(item: string): void; close(): void }
const NADES: NadeSlot[] = ["frag", "impact", "stun", "drink"];

/** The armory's counter: everything you could carry, what your gun can take, and what it costs. */
export class ArmoryPanel {
  readonly root = h("div", "armory"); private was = ""; private off = new AbortController();
  constructor(into: HTMLElement, private clerk: Clerk, private keys: readonly string[]) {
    this.root.setAttribute("role", "dialog"); this.root.ariaLabel = "Armory"; into.append(this.root); this.update();
    // ahead of the menus, which would take these keys for their own
    window.addEventListener("keydown", (e) => { if (e.code === "Escape" || this.keys.includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.clerk.close(); } else if (e.code === "Space") { e.stopImmediatePropagation(); } }, { capture: true, signal: this.off.signal });
  }
  /** Draws it again if anything on it has changed. */
  update() {
    const c = this.clerk.see(), key = JSON.stringify([c.kit, c.money, [...c.bought], c.grade, c.level]); if (key === this.was) return; this.was = key;
    const { kit } = c, gun = rifleOf(plain(kit.rifle)), on = kit.on[kit.rifle] ?? {}, top = this.root.querySelector(".counter")?.scrollTop ?? 0, counter = h("div", "counter"), head = h("header", "", `<h1>Armory</h1><b class="purse">$${c.money.toLocaleString("en-US")}</b>`); head.append(button("solid", "Done <kbd>Esc</kbd>", () => this.clerk.close()));
    const row = (label: string, note: string, list: { id: string; name: string }[], now: string, set: (id: string) => void, cls = "", sold = false) => { const s = h("section", cls, `<h2>${label}</h2><p>${note}</p>`), d = h("div", "goods"); for (const q of list) { const mine = !sold || c.bought.has(q.id) || kit.own.includes(q.id), price = GUN_PRICE[q.id] ?? 0, b = button(`good${q.id === now ? " on" : ""}`, `<img src="${file(`/ui/${q.id}.webp`)}" alt="" draggable="false"/><b>${q.name}</b>${sold ? `<small>${q.id === now ? "In use" : mine ? "Yours" : `$${price.toLocaleString("en-US")}`}</small>` : ""}`, () => (mine ? set(q.id) : this.clerk.buy(q.id))); b.disabled = !mine && price > c.money; b.setAttribute("aria-pressed", String(q.id === now)); d.append(b); } s.append(d); return s; };
    const parts = h("section", "", `<h2>Attachments for the ${gun.name}</h2><p>Once you've bought one it's yours for the rest of the run, on any gun it fits.</p>`), shelf = h("div", "goods small");
    for (const { slot, label } of SLOTS) for (const p of PARTS.filter((q) => q.slot === slot && takes(gun, q))) {
      const mine = c.bought.has(p.id) || kit.own.includes(p.id), fitted = on[p.slot] === p.id, price = PART_PRICE[p.slot], b = button(`good${fitted ? " on" : ""}`, `<img src="${file(`/ui/${partPicture(p.id, gun.id)}.webp`)}" alt="" draggable="false"/><b>${p.name}</b><small>${fitted ? "Fitted" : mine ? "Yours" : `$${price}`}</small>`, () => (mine ? this.clerk.fit(p.id) : this.clerk.buy(p.id))); b.title = `${label}. ${p.note}`; b.disabled = !mine && price > c.money; b.setAttribute("aria-pressed", String(fitted)); shelf.append(b);
    }
    parts.append(shelf); const next = GRADES[c.grade + 1], more = next && c.grade < c.level, up = h("section", "grade", `<h2>Harder hits</h2><p>${c.grade ? `Your guns hit ${Math.round((GRADES[c.grade]!.times - 1) * 100)}% harder.` : "Has every gun you carry worked on."}${next && !more ? " Upgrade the armory for the next step." : ""}</p>`);
    if (more) { const b = button("solid", `Hit ${Math.round((next.times - 1) * 100)}% harder <b>$${next.price.toLocaleString("en-US")}</b>`, () => this.clerk.buy("grade")); b.disabled = next.price > c.money; up.append(b); }
    counter.append(row("Main gun", "Once you've bought one it's yours for the rest of the run.", RIFLES, kit.rifle, (rifle) => this.clerk.carry({ rifle }), "", true), parts, up, row("Second gun", "", SIDEARMS, kit.second, (second) => this.clerk.carry({ second }), "small", true), row("Knife", "", KNIVES, kit.knife, (knife) => this.clerk.carry({ knife }), "small"), row("Throw", "", NADES.map((id) => ({ id, name: PACKS[id].name })), kit.nade, (nade) => this.clerk.carry({ nade: nade as NadeSlot }), "small"));
    this.root.replaceChildren(head, counter); counter.scrollTop = top;
  }
  drop() { this.off.abort(); this.root.remove(); }
}
