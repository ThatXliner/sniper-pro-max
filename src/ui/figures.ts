import { at as file } from "../engine/files";
import { characterOf, type Character } from "../game/characters";
import { FINAL, GUNS, HEAL, KNIVES, NADES, harm, healed, holdover, toKill, type Rifle, type Tool } from "../game/config";
import { noTags, type ShotTags } from "../game/actor";
import { DIVE_COST, DOUBLE_COST, KICK_COST, SLIDE_COST } from "../game/player";
import { Score, type KillInfo } from "../game/score";
import { RULES } from "../net/protocol";
import { h } from "./dom";

/** The pictures on the How to play page. Every number in one is worked out from the game's own rules, so a rebalance changes the picture too. */

const figure = (cls: string, html: string) => h("figure", `fig ${cls}`, html);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const line = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
/** Somebody standing with their feet at `x`, `y`. */
const man = (x: number, y: number, cls = "", k = 1) => `<g class="man ${cls}" transform="translate(${x} ${y}) scale(${k})"><circle cx="0" cy="-37" r="5"/><rect x="-7" y="-30" width="14" height="16" rx="4"/><rect x="-6.500" y="-13" width="5.500" height="13" rx="2"/><rect x="1" y="-13" width="5.500" height="13" rx="2"/></g>`;

/** Two sides racing to the goal, and the clock running under them. */
export function matchLine() {
  const { goal, limit, seats } = RULES.live, last = (FINAL.seconds / limit) * 100, side = (cls: string, name: string, share: number) => `<div class="team ${cls}"><span>${name}</span><i><u style="width:${share * 100}%"></u></i><b>${Math.round(goal * share)}</b></div>`;
  return figure("race", `${side("us", `Your side, ${seats} players`, 1)}${side("them", `Their side, ${seats} players`, 0.76)}<div class="time"><i><u style="width:${last}%"></u></i><p><span>${clock(0)}</span><span>Last ${FINAL.seconds} seconds</span><span>${clock(limit)}</span></p></div><figcaption>First to ${goal} wins. After ${clock(limit)}, whoever's ahead does.</figcaption>`);
}

/** What one shot of `r` does to each part of a body. */
export function whereItHits(r: Rifle) {
  const near = 15, d = (z: keyof Rifle["damage"]) => Math.floor(harm(r, z, near) + 1e-6), tone = (z: keyof Rifle["damage"]) => (toKill(r, z, near) === 1 ? "kill" : toKill(r, z, near) === 2 ? "two" : "more");
  const say = (z: keyof Rifle["damage"], name: string, y: number) => { const n = toKill(r, z, near); return `<path class="lead" d="M${z === "head" ? 71 : z === "torso" ? 80 : 74} ${y}H118"/><text x="124" y="${y - 2}">${name}</text><text class="dim" x="124" y="${y + 13}">${d(z)} damage, ${n === Infinity ? "harmless" : n === 1 ? "one shot" : `${n} shots`}</text>`; };
  return figure("hurt", `<svg viewBox="0 0 250 176" role="img" aria-label="Damage by body part with the ${r.name}"><circle class="${tone("head")}" cx="55" cy="22" r="14"/><rect class="${tone("torso")}" x="35" y="41" width="40" height="55" rx="9"/><g class="${tone("limb")}"><rect x="19" y="43" width="12" height="50" rx="6"/><rect x="79" y="43" width="12" height="50" rx="6"/><rect x="36" y="101" width="17" height="66" rx="7"/><rect x="57" y="101" width="17" height="66" rx="7"/></g>${say("head", "Head", 22)}${say("torso", "Body", 68)}${say("limb", "Arms and legs", 132)}</svg><figcaption>Your ${r.name}, up close.</figcaption>`);
}

/** Health after a bad hit, with nobody hitting you again. */
export function healing() {
  const W = 250, H = 150, T = 16, B = 128, L = 8, R = 242, from = 25; let hp = from, t = 0; const pts: [number, number][] = [[0, hp]];
  while (hp < 100 && t < 40) { t += 0.1; hp = healed(hp, 0.1, t); pts.push([t, hp]); }
  const X = (s: number) => L + (s / t) * (R - L), Y = (v: number) => B - (v / 100) * (B - T), up = line(pts.map(([s, v]) => [X(s), Y(v)]));
  return figure("heal", `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Health starts to come back ${HEAL.after} seconds after the last hit"><rect class="wait" x="${L}" y="${T}" width="${X(HEAL.after) - L}" height="${B - T}"/><path class="fill" d="${up}L${R} ${B}L${L} ${B}z"/><path class="up" d="${up}"/><path class="axis" d="M${L} ${B}H${R}"/><text x="${(L + X(HEAL.after)) / 2}" y="${T + 18}" text-anchor="middle">Hidden</text><text class="dim" x="${L}" y="${H - 6}">Hit</text><text class="dim" x="${X(HEAL.after)}" y="${H - 6}" text-anchor="middle">${HEAL.after} s</text><text class="dim" x="${R}" y="${H - 6}" text-anchor="end">Full at ${Math.round(t)} s</text></svg><figcaption>Your health after a bad hit.</figcaption>`);
}

/** What kills pay, by asking the score itself. */
export function points() {
  const kill = (tags: Partial<ShotTags> = {}, more: Partial<KillInfo> = {}) => new Score(true).kill({ zone: "torso", distance: 10, tags: { ...noTags(), ...tags }, revenge: false, saved: false, weapon: "", ...more }, 0).awards;
  const base = kill()[0]!, all = [base, kill({}, { zone: "head" })[0]!, ...[kill({ sinceScoped: 0.1 }), kill({ scoped: false }), kill({ sliding: true }), kill({ airborne: true }), kill({ walls: 1 }), kill({ bodies: 1 }), kill({}, { saved: true }), kill({}, { revenge: true })].map((a) => a.at(-1)!)];
  const s = new Score(true), chain: string[] = []; for (let i = 0; i < 4; i++) { const k = s.kill({ zone: "torso", distance: 10, tags: noTags(), revenge: false, saved: false, weapon: "" }, i); if (k.multi) chain.push(`<li class="streak"><b>${k.multi.name}</b><i>+${k.chain}</i></li>`); }
  return figure("pays", `<ul>${all.map((a, i) => `<li class="${i < 2 ? "main" : ""}"><b>${a.text}</b><i>${i < 2 ? "" : "+"}${a.points}</i></li>`).join("")}${chain.join("")}</ul>`);
}

/** How a full bar of stamina goes. */
export function stamina() {
  const row = (name: string, cost: number) => { const n = Math.floor(1 / cost + 1e-6); return `<li><span>${name}</span><i>${Array.from({ length: n }, () => `<u style="width:${cost * 100}%"></u>`).join("")}</i><b>${n} on a full bar</b></li>`; };
  return figure("breath", `<ul>${row("Slide", SLIDE_COST)}${row("Dive", DIVE_COST)}${row("Double jump", DOUBLE_COST)}${row("Same wall again", KICK_COST)}<li class="free"><span>Run, hop, climb</span><i><u style="width:100%"></u></i><b>Free</b></li></ul>`);
}

/** How far three bullets have fallen by the time they get there. */
export function drops() {
  const W = 620, H = 176, L = 46, R = 500, T = 26, far = 100, guns = ["intervention", "mosin", "sharps"].map((id) => GUNS.find((g) => g.id === id)!), fall = (r: Rifle, m: number) => Math.tan(holdover(r, m)) * m, most = Math.max(...guns.map((r) => fall(r, far))), X = (m: number) => L + (m / far) * (R - L), Y = (y: number) => T + (Math.max(0, y) / most) * 112;
  const cm = (v: number) => (v < 1 ? `${Math.round(v * 100)} cm` : `${v.toFixed(1)} m`), ends = guns.map((r) => ({ r, y: Y(fall(r, far)) })); ends.forEach((e, i) => { if (i) e.y = Math.max(e.y, ends[i - 1]!.y + 30); });
  return figure("drops", `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bullet drop at ${far} metres"><path class="aim" d="M${L} ${T}H${R}"/><text class="dim" x="${L}" y="${T - 10}">Where you aim</text>${guns.map((r, i) => `<path class="b${i}" d="${line(Array.from({ length: 51 }, (_, k) => [X(k * 2), Y(fall(r, k * 2))]))}"/><circle class="b${i}" cx="${R}" cy="${Y(fall(r, far))}" r="4"/><text x="${R + 14}" y="${ends[i]!.y + 1}">${r.name}</text><text class="dim" x="${R + 14}" y="${ends[i]!.y + 15}">${cm(fall(r, far))} low</text>`).join("")}${[25, 50, 75, 100].map((m) => `<text class="dim" x="${X(m)}" y="${H - 6}" text-anchor="middle">${m} m</text>`).join("")}</svg>`);
}

/** Every knife, and what it takes to put somebody down with it. */
export function knives() {
  const n = (d: number) => Math.ceil(100 / d - 1e-9), hits = (d: number) => `<i>${"<u></u>".repeat(n(d))}</i>`;
  return figure("blades", `<ul>${KNIVES.map((k) => `<li><img src="${file(`/ui/${k.id}.webp`)}" alt="" loading="lazy" draggable="false"/><b>${k.name}</b><p aria-label="${n(k.front)} from the front, ${n(k.back)} from behind"><span>Front ${hits(k.front)}</span><span>Behind ${hits(k.back)}</span></p></li>`).join("")}</ul><figcaption>A dot is a hit it takes to kill.</figcaption>`);
}

/** The things you throw, each with its reach drawn to the same scale. */
export function blasts() {
  const most = Math.max(...Object.values(NADES).map((n) => n.radius)), says = { frag: "Goes off on a timer", impact: "Goes off on touch", stun: "Blinds whoever faces it", smoke: "A cloud to hide in" };
  return figure("throws", `<ul>${Object.values(NADES).map((n) => `<li class="${n.id}"><div><s style="width:${(n.radius / most) * 100}%"></s><img src="${file(`/ui/${n.id}.webp`)}" alt="" loading="lazy" draggable="false"/></div><b>${n.name}</b><p>${says[n.id]}</p><small>Reaches ${n.radius} m</small></li>`).join("")}</ul><figcaption>The circles are to scale.</figcaption>`);
}

const SCENES: Record<Tool, string> = {
  grapple: `<path class="solid" d="M150 40h50v80h-50z"/>${man(40, 108)}<path class="hot dash" d="M48 82 150 44"/><circle class="dot" cx="150" cy="43" r="4"/><path class="way" d="M60 70Q104 34 146 26"/><path class="tip" d="m139 21 9 4-7 7"/>`,
  blink: `<path class="solid" d="M136 62h64v58h-64z"/>${man(40, 108, "gone")}${man(166, 62, "hot")}<path class="hot dash" d="M54 78Q96 20 150 36"/>`,
  wall: `<g class="ice"><path d="M92 108V52l14-8v64zM107 108V44l14-6v70zM122 108V50l14 6v52z"/></g>${man(34, 108)}${man(176, 108, "foe")}<path class="hot" d="M46 80H164"/><path class="tip" d="m157 75 8 5-8 5"/><path class="shot" d="M164 92H140"/><path class="shot" d="m137 88 6 8M143 88l-6 8"/>`,
  pulse: `<path class="solid" d="M104 36h16v72h-16z"/>${man(40, 108)}${man(166, 108, "seen")}<path class="hot" d="M58 66q10 14 0 28M70 58q16 22 0 44M82 50q22 30 0 60"/>`,
  updraft: `<path class="hot" d="M44 104V74M36 82l8-9 8 9M44 118v-6"/>${man(44, 62)}<path class="way" d="M60 34Q120 24 176 78"/><path class="tip" d="m167 76 10 4 1-10"/>`,
  none: `${man(60, 108)}<path class="solid" d="M92 74h88v12H92z"/><path class="bar" d="M94 76h84v8H94z"/><text class="dim" x="92" y="66">Stamina</text>`,
};
/** A power at work, over how many you carry and how long one takes to come back. */
export function scene(tool: Tool) {
  const c: Character = characterOf(tool), wait = c.carry ? `<p class="carry"><span>${"<i></i>".repeat(c.carry)}</span>${c.carry > 1 ? `Carry ${c.carry}. ` : ""}One back every ${c.refill} s</p>` : `<p class="carry">Nothing to wait for</p>`;
  return figure("scene", `<svg viewBox="0 0 216 122" aria-hidden="true"><path class="ground" d="M8 109H208"/>${SCENES[tool]}</svg>${wait}`);
}
