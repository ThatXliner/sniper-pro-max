import { DIFFICULTY, PAINTS, RIFLES, STOCK, TUNE_RANGE, holdover, tuned, TURN, saveSettings, type Settings, type Tune } from "../game/config";
import type { Game, Phase, Result } from "../game/game";
import { MAPS } from "../world/build";

const h = (tag: string, cls = "", html = "") => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
type Opt<T> = { v: T; label: string; note: string };

const CREDITS = `
<h2>Credits</h2>
<p>Music by Kevin MacLeod (incompetech.com), licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>: “Ibn Al-Noor”, “Desert City”, “Mesmerize”.</p>
<p>Gunshots are real recordings from the Free Firearm Sound Library (CC0). Foley from OpenGameArt and Freesound contributors (CC0): Kenney, Fantozzi, Wdomino, Eipeiknip, Shamewap and others.</p>
<p>Scanned surfaces, props, skies, the Mosin-Nagant and the Walther P38 are from Poly Haven (CC0). The other rifles, the gloves and the soldiers were modelled for this game.</p>
<p>Built with three.js and three-mesh-bvh. Type is Archivo.</p>`;

export class Menu {
  readonly root = h("div", "menu");
  private panel: "none" | "controls" | "settings" | "credits" = "none";
  private phase: Phase = "menu"; private result: Result | null = null; private busy = false;
  constructor(private game: Game, private s: Settings) { this.render(); window.addEventListener("keydown", (e) => this.key(e)); }

  show(p: Phase, r?: Result) { this.phase = p; this.result = r ?? null; this.panel = "none"; this.root.dataset.phase = p; this.root.classList.toggle("on", p !== "playing"); this.render(); }
  private save() { saveSettings(this.s); }
  private click() { this.game.audio.play("ui_click", { bus: "ui" }); }

  private key(e: KeyboardEvent) {
    if (this.phase === "playing" || (e.target as HTMLElement).tagName === "INPUT") return;
    if (e.code === "Escape" && this.panel !== "none") { this.panel = "none"; this.render(); return; }
    if (this.phase === "menu" && this.panel === "none" && (e.code === "ArrowDown" || e.code === "ArrowUp")) { const i = RIFLES.findIndex((r) => r.id === this.s.rifle), n = (i + (e.code === "ArrowDown" ? 1 : RIFLES.length - 1)) % RIFLES.length; this.pickRifle(RIFLES[n]!.id); e.preventDefault(); }
    if (e.code === "Enter" && (e.target as HTMLElement).tagName !== "BUTTON") void this.play();
  }
  private pickRifle(id: string) { this.s.rifle = id; this.save(); this.click(); void this.game.vm.equip(this.game.base, this.game.paint()); this.render(); }

  async play() {
    if (this.busy) return; this.busy = true;
    void this.game.audio.start().then(() => {});
    const lock = this.game.input.lock();
    try {
      if (this.phase === "paused") this.game.resume();
      else { if (this.game.world?.def.id !== this.s.map) { this.root.classList.add("loading"); await this.game.load(this.s.map); this.root.classList.remove("loading"); } this.game.start(); }
      await lock;
    } finally { this.busy = false; }
  }

  private choice<T extends string>(title: string, opts: Opt<T>[], cur: T, set: (v: T) => void) {
    const f = h("fieldset", "choice", `<legend>${title}</legend>`), row = h("div", "opts");
    for (const o of opts) { const b = h("button", o.v === cur ? "on" : "", o.label) as HTMLButtonElement; b.type = "button"; b.setAttribute("aria-pressed", String(o.v === cur)); b.onclick = () => { set(o.v); this.save(); this.click(); this.render(); }; row.append(b); }
    f.append(row, h("p", "", opts.find((o) => o.v === cur)?.note ?? "")); return f;
  }
  private slider(label: string, v: number, min: number, max: number, step: number, set: (v: number) => void, fmt: (v: number) => string) {
    const l = h("label", "slider", `<span>${label}</span><output>${fmt(v)}</output><input type="range" min="${min}" max="${max}" step="${step}" value="${v}"/>`), i = l.querySelector("input")!, o = l.querySelector("output")!;
    const paint = () => i.style.setProperty("--p", `${((+i.value - min) / (max - min)) * 100}%`); paint();
    i.oninput = () => { set(+i.value); o.textContent = fmt(+i.value); paint(); }; i.onchange = () => this.save(); return l;
  }
  private toggle(label: string, v: boolean, set: (v: boolean) => void) { const l = h("label", "toggle", `<input type="checkbox" ${v ? "checked" : ""}/><span>${label}</span>`); l.querySelector("input")!.onchange = (e) => { set((e.target as HTMLInputElement).checked); this.save(); }; return l; }

  private rifles() {
    const box = h("section", "rifles"); const list = h("div", "list");
    for (const r of RIFLES) { const b = h("button", r.id === this.s.rifle ? "on" : "", r.name) as HTMLButtonElement; b.type = "button"; b.onclick = () => this.pickRifle(r.id); list.append(b); }
    const r = this.game.base, t: Tune = { ...STOCK, ...(this.s.tunes[r.id] ?? {}) }, flight = h("p", "flight"), shop = h("div", "shop", `<p class="blurb">${r.blurb}</p>`);
    const fly = () => { const q = tuned(r, this.s.tunes[r.id]), cm = Math.round(Math.tan(holdover(q, 60)) * 6000); flight.textContent = cm > 0 ? `Drops ${cm} cm at 60 m. Hold on the scope marks.` : "No bullet drop. Aim where they are."; }; fly(); shop.append(flight);
    for (const k of TUNE_RANGE) if (k.key !== "drop" || r.drop) shop.append(this.slider(k.label, t[k.key], k.min, k.max, 0.05, (v) => { this.s.tunes[r.id] = { ...STOCK, ...(this.s.tunes[r.id] ?? {}), [k.key]: v }; if (k.key === "drop") fly(); }, (v) => (v === 1 ? "stock" : v === 0 ? "none" : `×${v.toFixed(2)}`)));
    const paints = h("div", "paints"); if (r.id !== "mosin") for (const p of PAINTS) { const b = h("button", (this.s.paints[r.id] ?? r.paint) === p ? "on" : "") as HTMLButtonElement; b.type = "button"; b.style.background = `#${p.toString(16).padStart(6, "0")}`; b.ariaLabel = `Paint ${p.toString(16)}`; b.onclick = () => { this.s.paints[r.id] = p; this.save(); this.click(); void this.game.vm.equip(this.game.base, p); this.render(); }; paints.append(b); }
    const reset = h("button", "link", "Back to stock") as HTMLButtonElement; reset.type = "button"; reset.onclick = () => { delete this.s.tunes[r.id]; delete this.s.paints[r.id]; this.save(); this.click(); void this.game.vm.equip(this.game.base, this.game.paint()); this.render(); };
    paints.append(reset); shop.append(paints); box.append(list, shop); return box;
  }
  private kit() {
    const s = this.s, k = h("section", "kit-row");
    if (this.phase !== "paused") k.append(this.choice("Map", MAPS.map((m) => ({ v: m.id, label: m.name, note: m.blurb })), s.map, (v) => { s.map = v; }), this.choice("Match", [{ v: "skirmish", label: "First to 75", note: "Your six against their eight." }, { v: "endless", label: "Endless", note: "No score limit. Stay as long as you like." }], s.mode, (v) => { s.mode = v; }), this.choice("Bots", (["chill", "normal", "sharp"] as const).map((d) => ({ v: d, label: d[0]!.toUpperCase() + d.slice(1), note: DIFFICULTY[d].blurb })), s.difficulty, (v) => { s.difficulty = v; }));
    k.append(this.choice("Legs", [{ v: "classic", label: "Classic", note: "Sprint, slide, dive, hop, climb." }, { v: "flow", label: "Flow", note: "Adds wall running and a double jump." }], s.legs, (v) => { s.legs = v; }));
    if (this.phase !== "paused") k.append(this.choice("On Q", [{ v: "grapple", label: "Grapple", note: "Hook anything within 48 metres." }, { v: "blink", label: "Blink", note: "Shift 9 metres. They keep shooting where you were." }, { v: "none", label: "Nothing", note: "Just you and the rifle." }], s.tool, (v) => { s.tool = v; }));
    return k;
  }
  private settings() {
    const s = this.s, g = this.game, d = h("section", "sheet", "<h2>Settings</h2>"), vol = () => g.audio.setVolume(s.volume, s.music), pct = (v: number) => `${Math.round(v * 100)}`;
    d.append(this.slider("Mouse sensitivity", s.sens, 0.02, 4, 0.01, (v) => (s.sens = v), (v) => v.toFixed(2)), this.matchTurn(), this.slider("Scoped sensitivity", s.scopeSens, 0.3, 2, 0.02, (v) => (s.scopeSens = v), (v) => v.toFixed(2)), this.slider("Field of view", s.view, 60, 110, 1, (v) => (s.view = v), (v) => `${v}°`), this.slider("Sound", s.volume, 0, 1, 0.01, (v) => { s.volume = v; vol(); }, pct), this.slider("Music", s.music, 0, 1, 0.01, (v) => { s.music = v; vol(); }, pct), this.slider("Camera shake", s.shake, 0, 1.5, 0.05, (v) => (s.shake = v), pct),
      this.choice("Graphics", [{ v: "high", label: "High", note: "Everything on." }, { v: "medium", label: "Medium", note: "Slightly softer picture, thinner haze." }, { v: "low", label: "Low", note: "For laptops on battery." }], s.quality, (v) => { s.quality = v; g.pipe.setQuality(v); if (g.world) g.pipe.shadows.renderStatic(g.scene, g.world.bounds); }),
      this.toggle("Mark enemies I can see", s.markers, (v) => (s.markers = v)), this.toggle("Centre dot when not scoped", s.dot, (v) => (s.dot = v)), this.toggle("Right click toggles the scope", s.toggleAds, (v) => (s.toggleAds = v)), this.toggle("Raw mouse, ignoring the system pointer speed", s.rawMouse, (v) => { s.rawMouse = v; g.input.raw = v; }), this.toggle("Invert vertical look", s.invertY, (v) => (s.invertY = v)));
    return d;
  }
  /** Copies the feel of another game: the distance that turns you once there turns you once here. */
  private matchTurn() {
    const d = h("div", "match", "<p>To match Phantom Forces, find how far you slide the mouse there for one full turn. Then press this, slide it that far and click.</p>"), b = h("button", "link", "Match my turn") as HTMLButtonElement; b.type = "button";
    b.onclick = async () => {
      this.click(); b.textContent = "Slide sideways, then click"; const n = await this.game.input.measure(b);
      if (n !== null && n >= 100) { this.s.sens = Math.min(4, Math.max(0.02, (Math.PI * 2) / (n * TURN))); this.save(); this.render(); } else b.textContent = n === null ? "Match my turn" : "Too short. Try again";
    }; d.append(b); return d;
  }
  private controls() { const d = h("section", "sheet", "<h2>Controls</h2>"); d.append(h("div", "keys", [["WASD", "move"], ["Shift", "sprint, hold breath when scoped"], ["Space", "jump, vault, hold to keep hopping"], ["A D", "turn into them while hopping to build speed"], ["C", "slide from a sprint, otherwise crouch"], ["X", "dive, or super jump right after jumping"], ["Right click", "scope"], ["Wheel", "zoom when scoped, otherwise swap gun"], ["R", "reload"], ["1 2", "rifle, pistol"], ["Q", "grapple or blink"], ["G", "smoke"], ["Tab", "scores"]].map(([k, v]) => `<div><kbd>${k}</kbd>${v}</div>`).join(""))); return d; }
  private report(r: Result) {
    const s = r.score, d = h("section", "report", `<h1>${r.won ? "You won" : "They won"}</h1><p class="line">${r.you} to ${r.them} in ${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, "0")}</p>`);
    d.append(h("dl", "", [["Kills", s.kills], ["Headshots", s.kills ? `${s.heads} (${Math.round((s.heads / s.kills) * 100)}%)` : 0], ["Deaths", s.deaths], ["Accuracy", `${Math.round(s.accuracy * 100)}%`], ["Longest", `${Math.round(s.longest)} m`], ["Best run", s.best], ["Points", s.points.toLocaleString("en")]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join(""))); return d;
  }

  render() {
    const r = this.root, p = this.phase; const scroll = r.querySelector(".sheet")?.scrollTop ?? 0; r.innerHTML = "";
    const top = h("header", "", `<strong>Sniper Pro Max</strong>`), nav = h("nav");
    const link = (t: string, f: () => void, on = false) => { const b = h("button", `link ${on ? "on" : ""}`, t) as HTMLButtonElement; b.type = "button"; b.onclick = () => { this.click(); f(); }; nav.append(b); };
    const tog = (x: "controls" | "settings" | "credits") => () => { this.panel = this.panel === x ? "none" : x; this.render(); };
    if (p !== "menu") link("Leave match", () => { this.game.toMenu(); });
    link("Controls", tog("controls"), this.panel === "controls"); link("Settings", tog("settings"), this.panel === "settings"); link("Credits", tog("credits"), this.panel === "credits"); top.append(nav); r.append(top);
    const main = h("main"); if (this.panel === "settings") main.append(this.settings()); else if (this.panel === "controls") main.append(this.controls()); else if (this.panel === "credits") main.append(h("section", "sheet credits", CREDITS)); else { if (p === "over" && this.result) main.append(this.report(this.result)); else { if (p === "paused") main.append(h("h1", "", "Paused")); main.append(this.rifles()); } main.append(this.kit()); } r.append(main);
    const go = h("button", "play", p === "paused" ? "Resume" : p === "over" ? "Again" : "Play") as HTMLButtonElement; go.type = "button"; go.onclick = () => void this.play(); const foot = h("footer"); foot.append(go); r.append(foot, h("div", "loader", "Setting the light"));
    const sh = r.querySelector(".sheet"); if (sh) sh.scrollTop = scroll;
  }
}
