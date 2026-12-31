import { bearing, type Threat } from "../game/alarm";
import * as THREE from "three";
import { screen } from "../engine/pipeline";
import type { Loadout, Rifle } from "../game/config";
import type { Award } from "../game/score";
import type { Action } from "../engine/keys";
import { at } from "../engine/files";
import type { Light, Meter, Note } from "../game/tutorial";
import { rack } from "./lobby";
import { holds } from "./holds";
import { WaveBars } from "./wavebars";
import type { WaveBar } from "../game/zombies";
import { RETICLE, crossShown, scopeShown } from "./reticle";

const el = (cls: string, html = "", tag = "div") => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** One big wet splat: a middle with nothing to see through it, a ragged edge, drips and drops. */
const FACE = (() => {
  let s = 5; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647, dot = (x: number, y: number, r: number) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>`;
  const edge = Array.from({ length: 46 }, (_, i) => { const a = (i / 46) * Math.PI * 2, k = 0.92 + rand() * 0.3; return dot(80 + Math.cos(a) * 66 * k, 45 + Math.sin(a) * 34 * k, 6 + rand() * 8); }), drops = Array.from({ length: 34 }, () => { const a = rand() * 6.28, k = 1.2 + rand() * 0.4; return dot(80 + Math.cos(a) * 66 * k, 45 + Math.sin(a) * 34 * k, 0.6 + rand() * 2.4); }), drips = [28, 47, 66, 91, 108, 131].map((x) => { const y = 72 + rand() * 14; return `<path d="M${x - 2.6} 50V${y}a2.6 2.6 0 0 0 5.2 0V50z"/>`; });
  return `<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><g fill="currentColor"><ellipse cx="80" cy="45" rx="70" ry="37"/>${edge.join("")}${drops.join("")}${drips.join("")}</g><g fill="#fff" opacity=".22">${[[52, 22, 12, 2.4], [104, 17, 7, 1.6], [33, 38, 2, 5], [118, 60, 9, 1.8]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>`).join("")}</g><radialGradient id="wet"><stop stop-opacity=".2"/><stop offset="1" stop-opacity="0"/></radialGradient><g fill="url(#wet)"><ellipse cx="72" cy="60" rx="62" ry="24"/><ellipse cx="116" cy="34" rx="32" ry="17"/><ellipse cx="38" cy="30" rx="26" ry="13"/></g></svg>`;
})();

export interface Marker { pos: THREE.Vector3; alpha: number; /** half a body's height as a share of half the screen height, for somebody seen through a wall */ body?: number; /** and the radius of their head */ skull?: number; /** power it takes to reach that head */ need?: number; /** which is more than your gun has */ out?: boolean; /** a firework caught them */ spark?: boolean; /** they just killed you */ killer?: boolean; /** you, as somebody else saw you */ self?: boolean; /** somewhere to go, with what to say of it. It waits at the edge of the screen while you look away */ here?: string; /** and it's a hole they're coming in by */ hole?: boolean; /** the share of its health something damaged has left, for a bar over it, and how far off it is */ left?: number; far?: number }
/** Power as the centimetres of stone it goes through, which is how players see it. */
const stone = (power: number) => `${Math.ceil(power * 10 - 0.01)} cm`;

export class Hud {
  readonly root = el("hud");
  private feed = el("feed"); private pops = el("pops"); private multi = el("multi"); private finale = el("finale"); private runEl = el("run"); private cross = el("cross", "<i></i><i></i><i></i><i></i><b></b>"); private hit = el("hit", "<i></i><i></i><i></i><i></i>"); private aims = el("aims"); private brace = el("brace", "Braced");
  private tape = el("tape"); private scope = el("scope"); private ammo = el("ammo"); private hp = el("hp", "<p><b></b><small></small></p><u><s></s><i></i></u>"); private life = 1; private score = el("score"); private kit = el("kit"); private buzz = el("buzz"); private arcs = el("arcs"); private name = el("nameplate"); private marks = el("marks"); private hint = el("hint"); private board = el("board"); private dead = el("dead"); private back = el("back"); private streak = el("chain", "<i></i>"); private stamina = el("stamina", "<i></i>"); private cook = el("cook"); private speedo = el("speedo"); private picker = el("picker", "<p></p><nav></nav>"); private red = el("reddot"); private white = el("white"); private face = el("face", FACE); private coachEl = el("coach"); private meter = el("gauge", `<div class="turn"><i class="l"><u></u></i><b></b><i class="r"><u></u></i></div><div class="rise"><s class="win"></s><s class="best"></s><i></i><b>Dive</b></div>`); private show = el("demo");
  private pool: HTMLElement[] = []; private pins: HTMLElement[] = []; private last: Record<string, string> = {}; private reticle = "";
  constructor() { /* paint hides whatever would help you aim, and nothing you need to stay in the game */ this.root.append(this.tape, this.marks, this.scope, this.red, this.cross, this.brace, this.aims, this.hit, this.name, this.face, this.white, this.cook, this.stamina, this.arcs, this.pops, this.finale, this.multi, this.runEl, this.streak, this.feed, this.score, this.ammo, this.kit, this.buzz, this.hp, this.speedo, this.hint, this.coachEl, this.show, this.meter, this.dead, this.back, this.picker, this.board); this.picker.inert = true; }
  private hordeEl = el("horde", "<p><b></b><time></time></p>"); private waves = new WaveBars(); private restEl = el("rest");
  /** A zombies run: the wave, how long you've lasted, how each defence stands, and who is down. Null for any other match. */
  zombies(z: { wave: number; clock: number; /** seconds until the next wave, 0 while one is on */ rest: number; /** how each wave that's on is going, oldest first */ bars: WaveBar[]; wards: { name: string; k: number }[]; downs: { name: string; left: number; lift: number; you: boolean }[]; /** what to press to help somebody up, when you can */ lift: string | null } | null) {
    this.root.classList.toggle("zombies", !!z); if (!z) { if (this.hordeEl.isConnected) { this.hordeEl.remove(); this.waves.show([]); } return; } if (!this.hordeEl.isConnected) { this.hordeEl.append(this.waves.root, this.restEl); this.root.append(this.hordeEl); }
    const t = Math.floor(z.clock), clock = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
    const title = this.hordeEl.firstElementChild!, on = z.bars.map((b) => b.n); this.waves.show(z.bars);
    this.set("wave", title.firstElementChild!, on.length || z.wave ? `Wave ${on.length ? on.join(", ") : z.wave}` : "Get ready"); this.set("ran", title.lastElementChild!, clock);
    this.set("horde", this.restEl, `${z.rest > 0 ? `<small>Next wave in ${Math.ceil(z.rest)}</small>` : ""}<ul>${z.wards.map((w) => `<li class="${w.k <= 0 ? "gone" : w.k < 0.34 ? "low" : ""}" title="${esc(w.name)}"><i style="--k:${w.k.toFixed(2)}"></i><span>${esc(w.name)}</span></li>`).join("")}</ul>${z.downs.map((d) => `<div class="downed ${d.you ? "you" : ""}"><b>${d.you ? "You're down" : `${esc(d.name)} is down`}</b><i style="--k:${(d.lift > 0 ? d.lift : d.left).toFixed(3)}" class="${d.lift > 0 ? "lift" : ""}"></i></div>`).join("")}${z.lift ? `<em>${z.lift}</em>` : ""}`);
  }
  private gazeEl = el("gaze", `<div class="pins"></div><div class="told"></div>`); private gazing = false;
  /** Something shown close up: what it is, what there is to know about it, what to do about it, and where to aim. The rest of the screen's clutter is away meanwhile. */
  gaze(g: { name: string; lore: string; say: string; on: string; there: boolean; pins: { at: THREE.Vector3; say: string }[]; cam: THREE.Camera } | null) {
    if (!g && !this.gazing) return; if (!this.gazeEl.isConnected) this.root.append(this.gazeEl); const [pins, told] = this.gazeEl.children as unknown as [HTMLElement, HTMLElement]; this.gazing = !!g; this.root.classList.toggle("gazing", !!g); this.gazeEl.classList.toggle("there", !!g?.there); if (!g) { this.set("gaze", told, ""); this.set("pins", pins, ""); return; }
    this.set("gaze", told, `<b>${g.name}</b><i>${g.lore}</i><p>${g.say}</p><small>${g.on}</small>`); const v = new THREE.Vector3();
    this.set("pins", pins, g.pins.map((p) => { v.copy(p.at).project(g.cam); return `<span style="left:${((v.x + 1) * 50).toFixed(2)}%;top:${((1 - v.y) * 50).toFixed(2)}%"><em>${p.say}</em></span>`; }).join(""));
  }
  private wonEl = el("cleared");
  /** A wave is over, in letters nobody misses. */
  cleared(wave: number, news = "") { if (!this.wonEl.isConnected) this.root.append(this.wonEl); this.wonEl.innerHTML = `<b>Wave cleared</b>${wave ? `<span>Wave ${wave} survived${news}</span>` : ""}`; this.replay(this.wonEl, "go"); }
  private breachEl = el("breached");
  /** They're in. */
  breached(how: string) { if (!this.breachEl.isConnected) this.root.append(this.breachEl); this.breachEl.innerHTML = `<b>Zombies have breached</b><span>${how}</span>`; this.replay(this.breachEl, "go"); }
  private ring = el("threats"); private ringed = 0;
  /** An arrow round the middle of the screen for each lot of them that's out of view, red for whoever is already inside. @param half how far to the side you can see, in radians */
  threats(list: readonly Threat[], yaw: number, half: number, you: THREE.Vector3, ads = 0) {
    let n = 0; for (const t of list) {
      const a = bearing(yaw, you, t.pos); if (Math.abs(a) < half * 0.96) continue; if (!this.ring.isConnected) this.root.append(this.ring);
      const e = (this.ring.children[n] ?? this.ring.appendChild(document.createElement("i"))) as HTMLElement, close = Math.max(0, 1 - t.far / 70); n++;
      const look = `transform: rotate(${a.toFixed(2)}rad) translateY(-33vmin) scale(${(0.75 + 0.6 * close).toFixed(1)}); opacity: ${((t.inside ? 1 : 0.7 + 0.3 * close) * (1 - 0.5 * ads)).toFixed(1)}`; if (e.dataset.look !== look) { e.dataset.look = look; e.style.cssText = look; } e.classList.toggle("in", t.inside);
    }
    for (let i = n; i < this.ringed; i++) { const e = this.ring.children[i] as HTMLElement; e.style.opacity = "0"; e.dataset.look = ""; } this.ringed = n;
  }
  private tunedEl = el("tuned");
  /** What Auto changed about the graphics. */
  tuned(t: string) { this.tunedEl.textContent = t; if (!this.tunedEl.isConnected) this.root.append(this.tunedEl); this.replay(this.tunedEl, "go"); }
  private ticker = el("fps"); private lapse = 0; private frames = 0; private shown = false;
  /** Frame rate from real frame times, rewritten twice a second and only while it's on, so it costs the DOM nothing in between. */
  fps(raw: number, on: boolean) {
    if (on !== this.shown) { this.shown = on; this.ticker.style.display = on ? "" : "none"; this.lapse = this.frames = 0; if (on && !this.ticker.isConnected) this.root.append(this.ticker); }
    if (!on) return;
    this.lapse += raw; this.frames++;
    if (this.lapse < 0.5) return;
    this.ticker.textContent = `${Math.round(this.frames / this.lapse)} fps · ${(this.lapse / this.frames * 1000).toFixed(1)} ms`; this.lapse = this.frames = 0;
  }
  private set(k: string, e: Element, html: string) { if (this.last[k] === html) return; this.last[k] = html; e.innerHTML = html; }
  private replay(e: HTMLElement, cls: string) { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
  reset() { this.feed.innerHTML = this.pops.innerHTML = this.multi.innerHTML = this.finale.innerHTML = this.runEl.innerHTML = this.arcs.innerHTML = this.hint.innerHTML = ""; this.wonEl.innerHTML = this.breachEl.innerHTML = ""; this.board.classList.remove("on"); this.dead.classList.remove("on"); this.last = {}; }

  /** A small diamond at each of `at`, the spot on screen to put the crosshair. Pooled, and any spare is put away. */
  aim(at: THREE.Vector3[], cam: THREE.Camera) {
    const v = new THREE.Vector3(); let n = 0;
    for (const p of at) {
      v.copy(p).project(cam); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) continue;
      let e = this.pins[n]; if (!e) { e = el("aim"); this.pins.push(e); this.aims.append(e); } n++;
      e.style.opacity = "1"; e.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px)`;
    }
    for (let i = n; i < this.pins.length; i++) this.pins[i]!.style.opacity = "0";
  }
  hitmark(head: boolean, kill: boolean) { this.hit.className = `hit ${head ? "head" : ""} ${kill ? "kill" : ""}`; this.replay(this.hit, "go"); }
  /** `unit` follows each number, to say the points also count toward your level. */
  awards(a: Award[], unit = "") {
    a.forEach((x, i) => { const p = el(`pop ${x.big ? "big" : ""} ${i ? "" : "first"}`, `${x.points ? `<em>[+${x.points}${unit}]</em>` : ""}<span>${esc(x.text)}</span>`); p.style.animationDelay = `${i * 55}ms`; this.pops.append(p); setTimeout(() => p.remove(), 1900 + i * 55); });
    while (this.pops.children.length > 7) this.pops.firstChild!.remove();
  }
  /** From four on the name stops saying how many, so the count goes with it. */
  /** When the multi-kill text and the run line will have faded, on `performance.now()`'s clock, matching their 2 s and 2.6 s animations. The level-up waits for it. */
  textUntil = 0;
  multikill(level: number, name: string) {
    this.textUntil = Math.max(this.textUntil, performance.now() + 2000);
    const many = level > 3; this.multi.innerHTML = `<span data-l="${Math.min(6, level)}">${[...name].map((c, i) => `<b style="animation-delay:${i * 13}ms">${c === " " ? "&nbsp;" : esc(c)}</b>`).join("")}${many ? `<em><b style="animation-delay:${name.length * 13 + 60}ms">×${level}</b></em>` : ""}</span>`;
    this.multi.classList.toggle("many", many); this.replay(this.multi, "go");
  }
  /** The last half-minute starts, and what it changes. */
  final(seconds: number) {
    const say = `${seconds} seconds left`;
    this.finale.innerHTML = `<p>${[...say].map((c, i) => `<b style="--d:${i * 22}ms">${c === " " ? "&nbsp;" : esc(c)}</b>`).join("")}</p><i></i><small>Faster cooldowns &amp; Double stamina</small>`;
    this.replay(this.finale, "go");
  }
  /** Whites the screen out, then lets it back in. `k` is how badly. */
  blind(k: number) { this.white.getAnimations().forEach((a) => a.cancel()); this.white.animate([{ opacity: Math.min(1, k * 1.3) }, { opacity: Math.min(1, k * 1.2), offset: 0.35 * k }, { opacity: 0 }], { duration: 600 + 2800 * k, easing: "ease-in" }); }
  /** Paint all over your view. It stays put for a moment, then runs down and off. */
  paint(ink: number, seconds: number) { const e = this.face, all = (seconds + 0.6) * 1000; e.style.color = `#${ink.toString(16).padStart(6, "0")}`; e.getAnimations().forEach((a) => a.cancel()); e.animate([{ opacity: 1, transform: "scale(1.08)" }, { opacity: 1, transform: "none", offset: 60 / all }, { opacity: 1, transform: "translateY(2%)", offset: (seconds * 1000) / all, easing: "ease-in" }, { opacity: 0, transform: "translateY(26%) scaleY(1.25)" }], all); }
  /** The red dot while you're recording, and how long it's been going. */
  taking(t: number | null) { this.set("tape", this.tape, t === null ? "" : `<i></i>${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`); }
  runText(t: string) { this.textUntil = Math.max(this.textUntil, performance.now() + 2600); this.runEl.textContent = t; this.replay(this.runEl, "go"); }
  /** `far` is how far the shot went in metres, or null when there's nothing to measure. */
  kill(a: { name: string; team: number; you?: boolean }, b: { name: string; team: number; you?: boolean }, gun: string, head: boolean, far: number | null = null) {
    const n = (p: typeof a) => `<span class="t${p.team} ${p.you ? "you" : ""}">${esc(p.name)}</span>`, r = el(`row ${a.you || b.you ? "mine" : ""}`, `${n(a)}<i>${esc(gun)}${head ? '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="3.4"/><path d="M6 0V4M6 8V12M0 6H4M8 6H12"/></svg>' : ""}</i>${n(b)}${far === null ? "" : `<small>${Math.max(1, Math.round(far))} m</small>`}`);
    this.feed.append(r); setTimeout(() => r.classList.add("out"), 4600); setTimeout(() => r.remove(), 5000); while (this.feed.children.length > 6) this.feed.firstChild!.remove();
  }
  hurtFrom(angle: number) { const a = el("arc"); a.style.rotate = `${angle}rad`; this.arcs.append(a); setTimeout(() => a.remove(), 900); }
  /** The tutorial's card at the top: where you are in it, what this one's called and what to do. It says so when you've done it. */
  /** `stages` are the parts of a lesson taught a bit at a time, ticked as you get them. `slow` while time's dipped for a key's moment, with what the card says of it: that it's slowed, or what to press while it's `stopped`. */
  coach(c: { head: string; name: string; say: string; state: "doing" | "done" | "over"; beats?: { name: string; keys: string[]; light: Light }[] | null; stages?: { name: string; done: boolean }[] | null; note?: Note | null; slow?: { say: string; stopped: boolean } | null } | null) {
    // the keys are drawn once and only their light changes, so it fades and pulses rather than starting over
    const beats = c?.beats ? `<div class="beats">${c.beats.map((b) => `<span class="beat">${b.keys.map((k) => `<kbd>${k}</kbd>`).join("")}<em>${b.name}</em></span>`).join("")}</div><div class="note"></div>` : "", stages = c?.stages ? `<ol class="stages">${c.stages.map((s) => `<li>${s.name}</li>`).join("")}</ol>` : "";
    this.set("coach", this.coachEl, c ? `<small>${c.head}</small><b>${c.name}${c.state === "done" ? "<i>Done</i>" : ""}</b><p>${c.say}</p>${stages}${beats}` : ""); this.coachEl.className = `coach ${c ? `on ${c.state}` : ""}${c?.slow ? ` slow${c.slow.stopped ? " stopped" : ""}` : ""}`; if (c?.slow) this.coachEl.dataset.slow = c.slow.say;
    c?.stages?.forEach((s, i) => { const e = this.coachEl.querySelectorAll(".stages li")[i]!, to = s.done ? "done" : c.stages!.findIndex((x) => !x.done) === i ? "now" : ""; if (e.className !== to) e.className = to; });
    if (!c?.beats) return; const keys = this.coachEl.querySelectorAll(".beat"), note = this.coachEl.querySelector(".note")!;
    c.beats.forEach((b, i) => { const k = keys[i]!, to = `beat ${b.light}`; if (k.className !== to) k.className = to; });
    const say = c.note?.say ?? "", kind = `note${c.note ? " on" : ""}${c.note?.miss ? " miss" : ""}`; if (note.textContent !== say && c.note) note.textContent = say; if (note.className !== kind) note.className = kind;
  }
  /** The tutorial's gauge by the crosshair: how you're turning into the key while carving, or how near the top of a jump you are for a dive. Built once, and only its numbers change. */
  gauge(m: Meter | null) {
    const e = this.meter, kind = m?.kind ?? ""; if (e.dataset.kind !== kind) e.dataset.kind = kind; if (!m) return;
    if (m.kind === "turn") {
      const [l, r] = [e.querySelector(".l") as HTMLElement, e.querySelector(".r") as HTMLElement], way = m.into >= 0 ? m.side : -m.side, f = Math.abs(m.into);
      // the bar fills on the side you're turning, toward the key's side when it's right
      l.style.setProperty("--f", way < 0 ? f.toFixed(3) : "0"); r.style.setProperty("--f", way > 0 ? f.toFixed(3) : "0");
      l.classList.toggle("want", m.side < 0); r.classList.toggle("want", m.side > 0);
      const state = m.carving ? "good" : m.side && m.into < 0 ? "bad" : ""; if (e.className !== `gauge ${state}`) e.className = `gauge ${state}`;
      this.set("gaugeText", e.querySelector(".turn b")!, m.say ?? (m.carving ? `+${Math.max(0, m.gain).toFixed(1)} m/s` : m.side ? `Turn ${m.side < 0 ? "left" : "right"}` : "Hold left or right"));
    } else {
      // up the bar as the jump slows toward its top; the gold is when a dive goes high
      const y = (v: number) => THREE.MathUtils.clamp((1 - v) / (1 - m.shuts), 0, 1), d = e.querySelector(".rise") as HTMLElement;
      d.style.setProperty("--y", y(m.at).toFixed(3)); d.style.setProperty("--open", y(m.opens).toFixed(3)); d.style.setProperty("--best", y(m.best).toFixed(3));
      const state = m.pressed ? (m.good ? "good" : "bad") : m.at <= m.opens && m.at > m.shuts ? "now" : ""; if (e.className !== `gauge ${state}`) e.className = `gauge ${state}`;
    }
  }
  /** A move done for real, beside the card, with its keys lit as they're pressed in it. `id` names the recording, null puts it away. */
  private showing = ""; private presses: { a: string; from: number; to: number }[] = [];
  demo(d: { id: string; key: (a: Action) => string } | null) {
    const e = this.show, id = d?.id ?? "";
    if (id !== this.showing) {
      this.showing = id; this.presses = []; e.innerHTML = ""; e.classList.toggle("on", !!d); if (!d) return;
      const v = document.createElement("video"); v.muted = v.loop = v.playsInline = v.autoplay = true; v.src = at(`/lessons/${id}.demo.webm`); e.append(el("", "How it goes", "small"), v, el("keys"));
      void fetch(at(`/lessons/${id}.demo.json`)).then((r) => r.json()).then((p: { a: string; from: number; to: number }[]) => {
        if (this.showing !== id) return; this.presses = p; const names = [...new Set([...p].sort((x, y) => x.from - y.from).map((x) => x.a))];
        e.querySelector(".keys")!.innerHTML = names.map((a) => `<kbd data-a="${a}">${a === "look-left" ? "Mouse ←" : a === "look-right" ? "Mouse →" : esc(d.key(a as Action))}</kbd>`).join("");
      }).catch(() => {});
      return;
    }
    if (!d || !this.presses.length) return; const t = (e.querySelector("video") as HTMLVideoElement).currentTime;
    e.querySelectorAll("kbd").forEach((k) => { const a = (k as HTMLElement).dataset.a, on = this.presses.some((p) => p.a === a && t >= p.from && t < p.to); if (k.classList.contains("on") !== on) k.classList.toggle("on", on); });
  }
  tip(lines: string[]) { this.hint.innerHTML = lines.map((l, i) => `<p style="animation-delay:${i * 90}ms">${l}</p>`).join(""); }
  /** The guns you can spawn with next, along the bottom: those at `row`, in that order. `say` is the line above them, or null to put them away. */
  /** `aimed` is the selector's card while you're dead, -1 when there isn't one; the gun you've picked is marked apart from it. */
  guns(say: string | null, all: Loadout[], now: number, row: number[], aimed = -1) {
    this.root.classList.toggle("picking", say !== null); if (say === null) return; this.set("say", this.picker.firstElementChild!, say);
    const nav = this.picker.lastElementChild!; if (this.last.guns !== `${row}`) { this.last.guns = `${row}`; nav.replaceWith(rack(all, now, () => {}, row)); }
    Array.from(this.picker.lastElementChild!.children).forEach((c, at) => { const picked = row[at] === now, on = aimed < 0 ? picked : at === aimed; c.classList.toggle("on", on); c.classList.toggle("kept", picked && !on); c.setAttribute("aria-pressed", String(picked)); });
  }
  /** How fast you're going, in a sandbox. The best turns gold once it beats the time before. */
  /** Your speed along the bottom, and with a `goal`, a bar that fills toward its mark and goes gold past it. */
  pace(s: { now: number; best: number; last: number; goal?: { at: number; say: string } | null } | null) {
    const g = s?.goal, past = !!g && s!.now >= g.at, bar = g ? `<i class="goal${past ? " past" : ""}"><u style="width:${Math.min(100, (s!.now / (g.at * 1.5)) * 100).toFixed(1)}%"></u><s></s><em>${g.say}</em></i>` : "";
    this.set("pace", this.speedo, s ? `<b>${s.now.toFixed(1)}</b> m/s<span class="${s.last && s.best > s.last ? "top" : ""}">best <b>${s.best.toFixed(1)}</b></span>${s.last ? `<span>last <b>${s.last.toFixed(1)}</b></span>` : ""}${bar}` : ""); this.speedo.classList.toggle("aimed", !!g);
  }
  scoreboard(on: boolean, html = "") { this.board.classList.toggle("on", on); if (on) this.set("board", this.board, html); }
  deadBy(t: string | null) { this.dead.classList.toggle("on", t !== null); if (t !== null) this.dead.innerHTML = t; }

  /** Only what matters to somebody watching from the air. */
  fly(on: boolean) { this.root.classList.toggle("flying", on); }
  /** How long until you may come back, then how, and how to fly. Null when there's nothing to say. */
  out(t: string | null, dead: boolean) { this.root.classList.toggle("out", dead); this.back.classList.toggle("on", !!t); if (t) this.set("back", this.back, t); }

  update(s: { rifle: Rifle; /** how much farther than usual people shoot here */ reach: number; ads: number; spread: number; /** a bipod is down */ braced: boolean; /** how far up the sight has to be for a shot to go true */ trueFrom: number; /** null for a knife */ ammo: number | null; /** how much quicker you run with this out, as a share */ faster: number; mag: number; stamina: number; /** share of the fuse burnt, 0 when nothing is cooking */ cook: number; reloading: number; /** the full magazine is in, so the rest can be skipped */ seated: boolean; /** what your hands are doing, for a reload with steps to it */ step: string; /** what your gun goes through, while sonar is showing you walls to shoot through */ through: number | null; /** what the sight key does, on a gun with two */ swap: string; hp: number; /** what full health is in this room, for the number */ most: number; you: number; them: number; goal: number; clock: string; /** time is nearly up */ hurry: boolean; tools: { key: string; name: string; n: number; max: number; fill: number; run?: number }[]; /** a drink in you: seconds left and the share of it, or null */ buzz: { left: number; share: number } | null; markers: Marker[]; /** what the markers are seen through, when it isn't `cam` */ markCam?: THREE.Camera; target: string | null; cam: THREE.PerspectiveCamera; canHook: boolean; dot: boolean; chain: number }) {
    const W = innerWidth, H = innerHeight, scoped = screen.scope;
    if (this.reticle !== s.rifle.scope) { this.reticle = s.rifle.scope; this.scope.innerHTML = `<svg viewBox="-100 -100 200 200">${RETICLE[s.rifle.scope]}<g></g></svg>`; this.last.hold = ""; }
    if (scoped > 0.5) this.set("hold", this.scope.querySelector("g")!, holds(s.rifle, s.cam.fov, s.reach));
    this.scope.style.opacity = String(scopeShown(scoped)); this.scope.style.transform = `translate(${screen.scopeX * H}px, ${-screen.scopeY * H}px)`;
    const shown = s.rifle.bare ? { ticks: 1, pin: s.dot ? 1 : 0 } : crossShown(s.rifle.scope, s.ads, scoped, s.dot, s.trueFrom); this.brace.classList.toggle("on", s.braced); this.cross.style.setProperty("--t", shown.ticks.toFixed(3)); this.cross.style.setProperty("--p", shown.pin.toFixed(3)); this.cross.style.setProperty("--s", `${Math.min(46, 5 + s.spread * (H / s.cam.fov) * 0.55)}px`); this.cross.classList.toggle("hook", s.canHook);
    this.set("ammo", this.ammo, `${s.ammo === null ? "" : `<b class="${s.ammo <= s.mag * 0.25 ? "low" : ""}">${s.reloading >= 0 && !s.seated ? "–" : s.ammo}</b>`}${s.faster > 0 ? `<em>${Math.round(s.faster * 100)}% faster</em>` : ""}${s.through !== null ? `<em class="through">Goes through ${stone(s.through)} of stone</em>` : ""}${s.step ? `<em>${s.step}</em>` : ""}<span>${esc(s.rifle.name)}</span>${s.swap ? `<small>${s.swap}</small>` : ""}`);
    this.stamina.style.opacity = s.stamina < 0.995 ? "1" : "0"; this.stamina.classList.toggle("low", s.stamina < 0.26); this.root.classList.toggle("rush", s.hurry); (this.stamina.firstChild as HTMLElement).style.scale = `${s.stamina} 1`;
    this.cook.style.opacity = s.cook > 0 ? "1" : "0"; this.cook.style.setProperty("--c", `${s.cook * 360}deg`); this.cook.classList.toggle("late", s.cook > 0.7); this.red.style.opacity = s.rifle.scope === "dot" && s.ads > 0.8 ? "1" : "0";
    this.ammo.style.setProperty("--r", String(Math.max(0, s.reloading)));
    this.ammo.classList.toggle("busy", s.reloading >= 0); this.ammo.classList.toggle("in", s.seated);
    this.set("kit", this.kit, s.tools.map((t) => `<div class="tool ${t.n ? "" : "none"} ${t.run ? "lit" : ""}"><kbd>${t.key}</kbd><span>${t.name}</span><u>${Array.from({ length: t.max }, (_, i) => `<i class="${i < t.n ? "on" : ""}" ${t.run && i === 0 ? `style="--f:${Math.min(1, t.run).toFixed(2)}"` : t.run && i < t.n ? 'style="--f:1"' : i === t.n ? `style="--f:${t.fill.toFixed(2)}"` : ""}></i>`).join("")}</u></div>`).join(""));
    this.buzz.classList.toggle("on", !!s.buzz); if (s.buzz) this.set("buzz", this.buzz, `<span>Energised</span><b>${Math.ceil(s.buzz.left)} s</b><i style="--f:${s.buzz.share.toFixed(3)}"></i>`);
    const life = Math.max(0, Math.min(1, s.hp / 100)), [nums, track] = this.hp.children as unknown as [HTMLElement, HTMLElement], [now, of] = nums.children as unknown as [HTMLElement, HTMLElement]; const [trail, bar] = track.children as unknown as [HTMLElement, HTMLElement]; bar.style.scale = `${life} 1`; /* the part just lost lingers and drains; healing takes the trail up with it */ trail.classList.toggle("up", life > this.life); trail.style.scale = `${life} 1`; if (life < this.life - 0.005) this.replay(this.hp, "hurt"); this.life = life; this.hp.classList.toggle("low", life > 0 && life < 0.25); this.hp.style.setProperty("--life-hue", String(Math.round(120 * life))); now.textContent = String(Math.ceil(life * s.most)); of.textContent = `/ ${s.most}`;
    this.set("score", this.score, `<div class="t0"><b>${s.you}</b><i style="--p:${s.you / s.goal}"></i></div><time class="${s.hurry ? "hurry" : ""}">${s.clock}</time><div class="t1"><i style="--p:${s.them / s.goal}"></i><b>${s.them}</b></div>`);
    (this.streak.firstChild as HTMLElement).style.scale = `${s.chain} 1`; this.streak.style.opacity = s.chain > 0 ? "1" : "0"; for (const e of [this.streak, this.name]) e.classList.toggle("over", scoped > 0.5 && s.rifle.scope === "ladder");
    this.set("name", this.name, s.target ? esc(s.target) : "");
    const v = new THREE.Vector3();
    s.markers.forEach((m, i) => { let e = this.pool[i]; if (!e) { e = el("mk"); this.pool.push(e); this.marks.append(e); } v.copy(m.pos).project(s.markCam ?? s.cam); e.classList.toggle("here", !!m.here); e.classList.toggle("hole", !!m.hole); e.dataset.here = m.here ?? ""; if (m.here) { if (v.z > 1) { v.x = v.x > 0 ? -0.94 : 0.94; v.y = 0; v.z = 0; } else if (Math.abs(v.x) > 0.94) v.y = 0; v.x = Math.max(-0.94, Math.min(0.94, v.x)); v.y = Math.max(-0.5, Math.min(0.7, v.y)); } if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) { e.style.opacity = "0"; return; } e.style.opacity = String(m.alpha); e.classList.toggle("body", !!m.body); if (m.body) e.style.setProperty("--w", `${Math.max(4, m.body * H / 2)}px`); const bar = m.left !== undefined; e.classList.toggle("health", bar); if (bar) { e.classList.toggle("low", m.left! < 0.34); e.style.setProperty("--k", m.left!.toFixed(2)); e.style.setProperty("--w", `${Math.round(Math.max(34, Math.min(84, 700 / m.far!)))}px`); } e.classList.toggle("spark", !!m.spark); e.classList.toggle("killer", !!m.killer); e.classList.toggle("self", !!m.self); e.classList.toggle("skull", !!m.skull); e.classList.toggle("out", !!m.out); e.dataset.need = m.need ? (m.need === Infinity ? "Too thick" : stone(m.need)) : ""; if (m.skull) e.style.setProperty("--w", `${Math.max(4, m.skull * H / 2)}px`); e.style.transform = `translate(${((v.x + 1) / 2) * W}px, ${((1 - v.y) / 2) * H}px)`; });
    for (let i = s.markers.length; i < this.pool.length; i++) this.pool[i]!.style.opacity = "0";
  }
}
