import { CHARACTERS, characterOf, type Character } from "../game/characters";
import { saveSettings, type Settings } from "../game/config";
import type { Game } from "../game/game";
import { button, h } from "./dom";

export const powerIcon = (c: Character) => `<svg class="power" viewBox="0 0 24 24" aria-hidden="true">${c.icon}</svg>`;
const wait = (c: Character) => (c.carry ? `${c.carry === 1 ? "One charge" : `${c.carry} charges`}, back in ${c.refill} s` : "Always on");

/** Pick who you play as. Pointing at a name puts them under the light. */
export class CharacterScreen {
  readonly root = h("section", "bench cast"); private card = h("div", "stats who"); private drag = 0;
  constructor(private game: Game, private s: Settings, private leave: () => void, private play: () => void) {}
  open() { this.game.meet(this.s.tool); this.render(); }
  key(e: KeyboardEvent) {
    const i = CHARACTERS.findIndex((c) => c.tool === this.s.tool), n = CHARACTERS.length, d = +e.key;
    if (e.code === "ArrowDown") this.choose(CHARACTERS[(i + 1) % n]!); else if (e.code === "ArrowUp") this.choose(CHARACTERS[(i + n - 1) % n]!); else if (d >= 1 && d <= n) this.choose(CHARACTERS[d - 1]!); else return;
    e.preventDefault();
  }
  private choose(c: Character) { this.s.tool = c.tool; saveSettings(this.s); this.game.audio.play(c.tool === "none" ? "ui_click" : c.tool === "grapple" ? "hook_shoot" : c.tool === "blink" || c.tool === "shift" ? "blink" : `power_${c.tool}`, { bus: "ui", gain: 0.6 }); this.game.meet(c.tool); this.render(); }
  private show(c: Character) { this.card.innerHTML = `${powerIcon(c)}<h2>${c.power}</h2>${c.carry ? `<p class="on">Press <kbd>${this.game.key("tool")}</kbd></p>` : ""}<p>${c.does}</p><p>${c.also}</p><p class="wait">${wait(c)}</p>`; }
  render() {
    const at = document.activeElement as HTMLElement | null, focus = at && this.root.contains(at) ? at.dataset.key : undefined;
    this.root.innerHTML = ""; const stage = h("div", "stage"), list = h("nav", "names");
    stage.onpointerdown = (e) => { this.drag = e.clientX; stage.setPointerCapture(e.pointerId); }; stage.onpointermove = (e) => { if (!stage.hasPointerCapture(e.pointerId)) return; this.game.turnCast((e.clientX - this.drag) * 0.01); this.drag = e.clientX; };
    for (const c of CHARACTERS) {
      const b = button(c.tool === this.s.tool ? "on" : "", `<b>${c.name}</b><span>${c.plain}</span>`, () => this.choose(c)); b.dataset.key = c.tool; b.setAttribute("aria-pressed", String(c.tool === this.s.tool));
      b.onpointerenter = b.onfocus = () => { this.show(c); this.game.meet(c.tool); }; list.append(b);
    }
    list.onpointerleave = () => { this.show(characterOf(this.s.tool)); this.game.meet(this.s.tool); };
    const top = h("header"); top.append(button("link", "Back", this.leave), h("strong", "", "Choose your character"), button("play", "Play", this.play));
    this.show(characterOf(this.s.tool)); this.root.append(stage, top, list, this.card); if (focus) this.root.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
  }
}
