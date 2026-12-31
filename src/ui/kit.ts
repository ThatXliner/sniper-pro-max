import { at as file } from "../engine/files";
import { characterOf } from "../game/characters";
import { picked } from "../game/outfit";
import { carrying, kitOf, type Pack } from "../game/pack";
import { ARMORY_AFTER } from "../game/works";
import { KNIVES, PACKS, partsFor, rifleOf, slotsOf, weaponOf, type Settings } from "../game/config";
import type { Game } from "../game/game";
import type { Totals } from "../game/totals";
import type { Bench } from "../game/viewmodel";
import { powerIcon } from "./character";
import { button, h } from "./dom";
import { partPicture } from "./loadout";
import { tally } from "./record";

export interface CardHooks {
  game: Game; settings: Settings; totals: () => Totals;
  /** opens the loadout screen, at the part pressed or at all the guns */ open: (at?: Bench) => void;
  /** opens the character screen. Without it the character line isn't shown */ who?: () => void;
}
/** The four places a part goes, in the order the card shows them. It has room for three. */
const ORDER = ["optic", "mag", "muzzle", "under"] as const;

/** What you'll drop in with: the gun in slot 1, three of its parts, then your second gun, knife and throwable. Pressing a tile opens the loadout screen there; changing guns is done there too. Mount it anywhere with `mount`. */
export class LoadoutCard {
  readonly root = h("section", "lcard");
  constructor(private hooks: CardHooks) { this.root.ariaLabel = "Loadout"; }
  /** set on the way into a run of zombies: what the run was left with, if it's one being taken up */ siege: { pack: Pack | null } | null = null;
  /** Says that what you bring to a run of zombies is all you get for a good while. @param armed there's an armory @param held shows what that is as well */
  pledge(armed: boolean, on: boolean, held: Pack | null = null) {
    const d = h("section", "pledge"), c = characterOf("grapple");
    if (held) { const s = carrying(this.hooks.settings, held), l = picked(s), r = rifleOf(l); d.append(h("div", "with", `<img src="${file(`/ui/${r.id}.webp`)}" alt="" draggable="false"/><div><b>${r.name}</b><span>${[...partsFor(r, l.parts).map((p) => p.name), weaponOf(s.second)!.name, (KNIVES.find((k) => k.id === l.knife) ?? KNIVES[0]!).name, PACKS[l.nade].name].join(", ")}</span></div>`)); }
    d.append(h("p", "stuck", armed ? `<b>Change your gear at the armory.</b> Tap <kbd>${this.hooks.game.key("melee")}</kbd>when you're next to it.` : `<b>${on ? "You're stuck with this set for now." : "Choose carefully. You're stuck with this set."}</b> You can't change it until you've cleared wave ${ARMORY_AFTER} and built an armory.`), h("p", "all", `${powerIcon(c)}<span>Everybody plays as ${c.name}. <kbd>${this.hooks.game.key("tool")}</kbd>throws the grapple.</span>`)); return d;
  }
  /** Draws it again into `into`, for screens that have a place kept for it. */
  mount(into: Element) { into.replaceChildren(this.render()); }
  render() {
    const { game, settings, totals, open, who } = this.hooks, { siege } = this, fixed = !!siege?.pack, s = siege ? carrying(settings, siege.pack ?? kitOf(settings)) : settings, l = siege ? picked(s) : game.loadout, r = rifleOf(l), fitted = partsFor(r, l.parts), two = weaponOf(s.second)!, knife = KNIVES.find((k) => k.id === l.knife) ?? KNIVES[0]!, c = characterOf(s.tool), top = h("header", "", "<b>Loadout</b>");
    if (!fixed) top.append(button("edit", "Edit loadout", () => open()));
    const gun = button("pic", `<img src="${file(`/ui/${r.id}.webp`)}" alt="" draggable="false"/>`, () => open()); gun.ariaLabel = `${r.name}: edit loadout`;
    const tile = (at: Bench, label: string, img: string | undefined, name: string | null) => { const b = button(name ? "tile" : "tile empty", `${img ? `<img src="${file(`/ui/${img}.webp`)}" alt="" draggable="false"/>` : "<i></i>"}<small>${label}</small><b>${name ?? "+ Add"}</b>`, () => open(at)); b.ariaLabel = `${label}: ${name ?? "nothing"}. Change`; return b; };
    // a gun with all four slots shows the one of muzzle and under that has something on it
    let slots = ORDER.map((id) => slotsOf(r).find((q) => q.slot === id)).filter((q) => !!q); while (slots.length > 3) { const drop = slots.findLastIndex((q) => (q.slot === "muzzle" || q.slot === "under") && !l.parts[q.slot]); slots = slots.filter((_, i) => i !== (drop < 0 ? slots.length - 1 : drop)); }
    const parts = h("div", "tiles"); for (const q of slots) { const p = fitted.find((f) => f.slot === q.slot); parts.append(tile(q.slot, q.label, p ? partPicture(p.id, r.id) : undefined, p?.name ?? null)); }
    for (let i = slots.length; i < 3; i++) parts.append(h("span", "tile blank"));
    parts.append(tile("second", "2nd gun", two.id, two.name), tile("knife", "Knife", knife.id, knife.name), tile("nade", "Throw", l.nade, PACKS[l.nade].name));
    const body = [top, gun, h("h2", "", r.name), h("p", "tally-of", tally(totals(), r.name)), parts];
    if (who) { const b = button("char", `${powerIcon(c)}<span class="is"><small>Character</small><b>${c.name}</b></span><span class="does">${c.power}${c.carry ? `<kbd>${game.key("tool")}</kbd>` : ""}</span>`, who); b.ariaLabel = `${c.name}: change character`; b.disabled = !!siege; body.push(b); }
    if (fixed) for (const b of [gun, ...parts.querySelectorAll("button")]) (b as HTMLButtonElement).disabled = true;
    this.root.replaceChildren(...body); return this.root;
  }
}
