import * as THREE from "three";
import { screen } from "../engine/pipeline";
import { holdover, type Loadout, type Rifle } from "../game/config";
import type { Award } from "../game/score";
import { rack } from "./lobby";

const el = (cls: string, html = "", tag = "div") => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const RETICLE: Record<Rifle["scope"], string> = {
  mildot: `<path d="M-100 0H-16M16 0H100M0 -100V-16M0 16V100"/><path class="thick" d="M-100 0H-46M46 0H100M0 46V100"/>${[-38, -31, -24, 24, 31, 38].map((x) => `<circle cx="${x}" cy="0" r=".7"/><circle cx="0" cy="${x}" r=".7"/>`).join("")}<circle class="dot" r=".62"/>`,
  duplex: `<path d="M-100 0H100M0 -100V100"/><path class="thick" d="M-100 0H-40M40 0H100M0 40V100"/>`,
  chevron: `<path class="hot" d="M-4.6 -5.4L0 0L4.6 -5.4"/><path d="M-100 0H-18M18 0H100M0 30V100"/>`,
  post: `<path d="M-15 0H15M0 -6V30"/><path class="post" d="M-1.5 100V32L0 29L1.5 32V100"/><path class="thick" d="M-100 0H-15M15 0H100"/>`,
  dot: "", none: "",
};

/** `veil` marks a visor glowing through smoke; it holds the visor's half-width as a share of half the screen height. */
export interface Marker { pos: THREE.Vector3; alpha: number; veil?: number; /** half a body's height the same way, for somebody seen through a wall */ body?: number; /** and the radius of their head */ skull?: number; /** power it takes to reach that head */ need?: number; /** which is more than your gun has */ out?: boolean }
/** Power as the centimetres of stone it goes through, which is how players see it. */
const stone = (power: number) => `${Math.ceil(power * 10 - 0.01)} cm`;

/** Range marks under the crosshair, placed where this round lands at each distance. Flat rifles get none. */
function holds(r: Rifle, fov: number, reach: number) {
  if (!r.drop) return "";
  const unit = (100 * 0.5) / 0.43 / Math.tan((fov * Math.PI) / 360), marks = reach > 1.5 ? [80, 120, 160] : [40, 60, 80], y = marks.map((d) => Math.tan(holdover(r, d)) * unit), roomy = y[1]! - y[0]! > 3.2;
  return y.map((v, i) => `<path d="M${i - 4} ${v.toFixed(1)}H${4 - i}"/>${roomy ? `<text x="6" y="${(v + 1.1).toFixed(1)}">${marks[i]}</text>` : ""}`).join("");
}

export class Hud {
  readonly root = el("hud");
  private feed = el("feed"); private pops = el("pops"); private multi = el("multi"); private runEl = el("run"); private cross = el("cross", "<i></i><i></i><i></i><i></i><b></b>"); private hit = el("hit", "<i></i><i></i><i></i><i></i>");
  private scope = el("scope"); private ammo = el("ammo"); private hp = el("hp", "<i></i>"); private score = el("score"); private kit = el("kit"); private arcs = el("arcs"); private name = el("nameplate"); private marks = el("marks"); private hint = el("hint"); private board = el("board"); private dead = el("dead"); private streak = el("chain", "<i></i>"); private stamina = el("stamina", "<i></i>"); private cook = el("cook"); private picker = el("picker", "<p></p><nav></nav>"); private red = el("reddot"); private white = el("white");
  private pool: HTMLElement[] = []; private last: Record<string, string> = {}; private reticle = "";
  constructor() { this.root.append(this.marks, this.scope, this.red, this.white, this.cook, this.stamina, this.cross, this.hit, this.arcs, this.name, this.pops, this.multi, this.runEl, this.streak, this.feed, this.score, this.ammo, this.kit, this.hp, this.hint, this.dead, this.picker, this.board); this.picker.inert = true; }
  private set(k: string, e: Element, html: string) { if (this.last[k] === html) return; this.last[k] = html; e.innerHTML = html; }
  private replay(e: HTMLElement, cls: string) { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
  reset() { this.feed.innerHTML = this.pops.innerHTML = this.multi.innerHTML = this.runEl.innerHTML = this.arcs.innerHTML = this.hint.innerHTML = ""; this.board.classList.remove("on"); this.dead.classList.remove("on"); this.last = {}; }

  hitmark(head: boolean, kill: boolean) { this.hit.className = `hit ${head ? "head" : ""} ${kill ? "kill" : ""}`; this.replay(this.hit, "go"); }
  awards(a: Award[]) {
    a.forEach((x, i) => { const p = el(`pop ${x.big ? "big" : ""}`, `<span>${esc(x.text)}</span><em>+${x.points}</em>`); p.style.animationDelay = `${i * 55}ms`; this.pops.append(p); setTimeout(() => p.remove(), 1900 + i * 55); });
    while (this.pops.children.length > 7) this.pops.firstChild!.remove();
  }
  /** From four on the name stops saying how many, so the count goes with it. */
  multikill(level: number, name: string) {
    const many = level > 3; this.multi.innerHTML = `<span data-l="${Math.min(6, level)}">${[...name].map((c, i) => `<b style="animation-delay:${i * 13}ms">${c === " " ? "&nbsp;" : esc(c)}</b>`).join("")}${many ? `<em><b style="animation-delay:${name.length * 13 + 60}ms">×${level}</b></em>` : ""}</span>`;
    this.multi.classList.toggle("many", many); this.replay(this.multi, "go");
  }
  /** Whites the screen out, then lets it back in. `k` is how badly. */
  blind(k: number) { this.white.getAnimations().forEach((a) => a.cancel()); this.white.animate([{ opacity: Math.min(1, k * 1.3) }, { opacity: Math.min(1, k * 1.2), offset: 0.35 * k }, { opacity: 0 }], { duration: 600 + 2800 * k, easing: "ease-in" }); }
  runText(t: string) { this.runEl.textContent = t; this.replay(this.runEl, "go"); }
  kill(a: { name: string; team: number; you?: boolean }, b: { name: string; team: number; you?: boolean }, gun: string, head: boolean) {
    const n = (p: typeof a) => `<span class="t${p.team} ${p.you ? "you" : ""}">${esc(p.name)}</span>`, r = el(`row ${a.you || b.you ? "mine" : ""}`, `${n(a)}<i>${esc(gun)}${head ? '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="3.4"/><path d="M6 0V4M6 8V12M0 6H4M8 6H12"/></svg>' : ""}</i>${n(b)}`);
    this.feed.append(r); setTimeout(() => r.classList.add("out"), 4600); setTimeout(() => r.remove(), 5000); while (this.feed.children.length > 6) this.feed.firstChild!.remove();
  }
  hurtFrom(angle: number) { const a = el("arc"); a.style.rotate = `${angle}rad`; this.arcs.append(a); setTimeout(() => a.remove(), 900); }
  tip(lines: string[]) { this.hint.innerHTML = lines.map((l, i) => `<p style="animation-delay:${i * 90}ms">${l}</p>`).join(""); }
  /** The guns you can spawn with next, along the bottom. `say` is the line above them, or null to put them away. */
  guns(say: string | null, all: Loadout[], now: number) {
    this.root.classList.toggle("picking", say !== null); if (say === null) return; this.set("say", this.picker.firstElementChild!, say);
    if (this.last.guns !== `${now}`) { this.last.guns = `${now}`; this.picker.lastElementChild!.replaceWith(rack(all, now, () => {})); }
  }
  scoreboard(on: boolean, html = "") { this.board.classList.toggle("on", on); if (on) this.set("board", this.board, html); }
  deadBy(t: string | null) { this.dead.classList.toggle("on", t !== null); if (t !== null) this.dead.innerHTML = t; }

  update(s: { rifle: Rifle; /** how much farther than usual people shoot here */ reach: number; ads: number; spread: number; /** null for a knife */ ammo: number | null; /** how much quicker you run with this out, as a share */ faster: number; mag: number; stamina: number; /** share of the fuse burnt, 0 when nothing is cooking */ cook: number; reloading: number; /** the full magazine is in, so the rest can be skipped */ seated: boolean; /** what your gun goes through, while sonar is showing you walls to shoot through */ through: number | null; /** what the sight key does, on a gun with two */ swap: string; hp: number; you: number; them: number; goal: number; clock: string; /** time is nearly up */ hurry: boolean; tools: { key: string; name: string; n: number; max: number; fill: number; run?: number }[]; markers: Marker[]; target: string | null; cam: THREE.PerspectiveCamera; canHook: boolean; dot: boolean; chain: number }) {
    const W = innerWidth, H = innerHeight, scoped = screen.scope;
    if (this.reticle !== s.rifle.scope) { this.reticle = s.rifle.scope; this.scope.innerHTML = `<svg viewBox="-100 -100 200 200">${RETICLE[s.rifle.scope]}<g></g></svg>`; this.last.hold = ""; }
    if (scoped > 0.5) this.set("hold", this.scope.querySelector("g")!, holds(s.rifle, s.cam.fov, s.reach));
    this.scope.style.opacity = String(scoped > 0.6 ? (scoped - 0.6) / 0.4 : 0); this.scope.style.transform = `translate(${screen.scopeX * H}px, ${-screen.scopeY * H}px)`;
    this.cross.style.opacity = String(Math.max(0, 1 - s.ads * 2.2)); this.cross.style.setProperty("--s", `${Math.min(46, 5 + s.spread * (H / s.cam.fov) * 0.55)}px`); this.cross.classList.toggle("hook", s.canHook); this.cross.classList.toggle("nodot", !s.dot);
    this.set("ammo", this.ammo, `${s.ammo === null ? "" : `<b class="${s.ammo <= s.mag * 0.25 ? "low" : ""}">${s.reloading >= 0 && !s.seated ? "–" : s.ammo}</b>`}${s.faster > 0 ? `<em>${Math.round(s.faster * 100)}% faster</em>` : ""}${s.through !== null ? `<em class="through">Goes through ${stone(s.through)} of stone</em>` : ""}<span>${esc(s.rifle.name)}</span>${s.swap ? `<small>${s.swap}</small>` : ""}`);
    this.stamina.style.opacity = s.stamina < 0.995 ? "1" : "0"; this.stamina.classList.toggle("low", s.stamina < 0.26); (this.stamina.firstChild as HTMLElement).style.scale = `${s.stamina} 1`;
    this.cook.style.opacity = s.cook > 0 ? "1" : "0"; this.cook.style.setProperty("--c", `${s.cook * 360}deg`); this.cook.classList.toggle("late", s.cook > 0.7); this.red.style.opacity = s.rifle.scope === "dot" && s.ads > 0.8 ? "1" : "0";
    this.ammo.style.setProperty("--r", String(Math.max(0, s.reloading)));
    this.ammo.classList.toggle("busy", s.reloading >= 0); this.ammo.classList.toggle("in", s.seated);
    this.set("kit", this.kit, s.tools.map((t) => `<div class="tool ${t.n ? "" : "none"} ${t.run ? "lit" : ""}"><kbd>${t.key}</kbd><span>${t.name}</span><u>${Array.from({ length: t.max }, (_, i) => `<i class="${i < t.n ? "on" : ""}" ${t.run && i === 0 ? `style="--f:${Math.min(1, t.run).toFixed(2)}"` : i === t.n ? `style="--f:${t.fill.toFixed(2)}"` : ""}></i>`).join("")}</u></div>`).join(""));
    this.hp.style.opacity = s.hp < 99.5 ? "1" : "0"; (this.hp.firstChild as HTMLElement).style.scale = `${Math.max(0, s.hp / 100)} 1`;
    this.set("score", this.score, `<div class="t0"><b>${s.you}</b><i style="--p:${s.you / s.goal}"></i></div><time class="${s.hurry ? "hurry" : ""}">${s.clock}</time><div class="t1"><i style="--p:${s.them / s.goal}"></i><b>${s.them}</b></div>`);
    (this.streak.firstChild as HTMLElement).style.scale = `${s.chain} 1`; this.streak.style.opacity = s.chain > 0 ? "1" : "0";
    this.set("name", this.name, s.target ? esc(s.target) : "");
    const v = new THREE.Vector3();
    s.markers.forEach((m, i) => { let e = this.pool[i]; if (!e) { e = el("mk"); this.pool.push(e); this.marks.append(e); } v.copy(m.pos).project(s.cam); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) { e.style.opacity = "0"; return; } e.style.opacity = String(m.alpha); e.classList.toggle("veil", m.veil !== undefined); e.classList.toggle("body", !!m.body); if (m.body) e.style.setProperty("--w", `${Math.max(4, m.body * H / 2)}px`); e.classList.toggle("skull", !!m.skull); e.classList.toggle("out", !!m.out); e.dataset.need = m.need ? (m.need === Infinity ? "Too thick" : stone(m.need)) : ""; if (m.skull) e.style.setProperty("--w", `${Math.max(4, m.skull * H / 2)}px`); if (m.veil) e.style.setProperty("--w", `${Math.max(7, m.veil * H)}px`); e.style.transform = `translate(${((v.x + 1) / 2) * W}px, ${((1 - v.y) / 2) * H}px)`; });
    for (let i = s.markers.length; i < this.pool.length; i++) this.pool[i]!.style.opacity = "0";
  }
}
