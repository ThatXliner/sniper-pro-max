import { at as file } from "../engine/files";
import { KNIVES, NADES, gap, holdover, partsFor, rifleOf, slotsOf, sweet, type Loadout, type Rifle } from "../game/config";
import { loose, pattern } from "../game/recoil";
import type { Bench } from "../game/viewmodel";
import { button, h } from "./dom";
import { hits, partPicture } from "./loadout";
import { drawTarget } from "./recoil";

const SPAN = 2, W = 96, H = 52;
/** When each round leaves if you hold or mash the trigger, in seconds, for the first `SPAN` of them. */
export function beats(r: Rifle) {
  const out: number[] = [], n = r.auto?.burst; let t = 0, shots = 0;
  while (t < SPAN - 1e-6 && (shots < r.mag || r.action === "single")) { out.push(t); shots++; t += n && shots % n === 0 ? r.auto!.pause! : gap(r); }
  return out;
}
const svg = (inner: string) => `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${inner}</svg>`;
// laid out like the pips on a die, so the number of hits reads without counting: how many holes sit in each row
const PIPS = [[1], [1, 1], [1, 2], [2, 2], [2, 1, 2], [2, 2, 2], [2, 3, 2], [3, 2, 3], [3, 3, 3]];
const body = (n: number) => {
  const rows = PIPS[Math.min(n, PIPS.length) - 1], r = n === 1 ? 2.7 : 2.2;
  const holes = rows.flatMap((k, y) => Array.from({ length: k }, (_, x) => `<circle class="hole" cx="${48 + (x - (k - 1) / 2) * (k === 2 ? 11 : 6.5)}" cy="${25.5 + (y - (rows.length - 1) / 2) * 6.5}" r="${r}"/>`)).join("");
  return svg(`<g class="soft"><circle cx="48" cy="7" r="5.500"/><rect x="37" y="14" width="22" height="23" rx="4"/><rect x="39" y="38.500" width="8" height="13" rx="2"/><rect x="49" y="38.500" width="8" height="13" rx="2"/></g>${holes}`);
};
const rhythm = (r: Rifle) => { const all = beats(r), thick = Math.min(2.4, (90 / all.length) * 0.45).toFixed(2); return svg(`<path class="soft-line" d="M2 44H94"/>${all.map((t) => `<rect x="${(2 + (t / SPAN) * 90).toFixed(1)}" y="12" width="${thick}" height="32" rx=".6"/>`).join("")}`); };
const magazine = (n: number) => {
  const cols = n <= 10 ? n : n <= 40 ? 15 : 24, rows = Math.ceil(n / cols), w = Math.min(7, 92 / cols), tall = Math.min(26, 46 / rows), top = (H - rows * tall) / 2, left = (W - cols * w) / 2;
  return svg(Array.from({ length: n }, (_, i) => { const x = left + (i % cols) * w, y = top + Math.floor(i / cols) * tall, a = w * 0.7, b = tall * 0.84; return `<path d="M${x.toFixed(1)} ${(y + b).toFixed(1)}v${(-b * 0.66).toFixed(1)}q0 ${(-b * 0.2).toFixed(1)} ${(a / 2).toFixed(1)} ${(-b * 0.34).toFixed(1)}q${(a / 2).toFixed(1)} ${(b * 0.14).toFixed(1)} ${(a / 2).toFixed(1)} ${(b * 0.34).toFixed(1)}v${(b * 0.66).toFixed(1)}z"/>`; }).join(""));
};
const flight = (cm: number) => { const d = Math.min(30, cm * 0.42); return svg(`<path class="soft-line dash" d="M4 13H92"/><path class="line" d="M4 13Q50 13 92 ${(13 + d).toFixed(1)}"/><circle class="hole" cx="92" cy="${(13 + d).toFixed(1)}" r="3"/>`); };
const hands = (r: Rifle) => { const bar = (y: number, share: number, say: string) => `<text x="2" y="${y}">${say}</text><rect class="soft" x="2" y="${y + 4}" width="92" height="4" rx="2"/><rect x="2" y="${y + 4}" width="${(92 * Math.min(1, share)).toFixed(1)}" height="4" rx="2"/>`; return svg(bar(15, r.ads / 0.42, `Aim ${r.ads.toFixed(2)} s`) + bar(40, r.reload / 4, `Reload ${r.reload.toFixed(1)} s`)); };

/** What's on a gun and goes with it, in pictures. Pointing at one says what it is; pressing one takes you to where you change it. */
export function gear(l: Loadout, go: (at: Bench) => void) {
  const box = h("div", "gear"), item = (at: Bench, label: string, img: string | undefined, name: string) => { const b = button(img ? "" : "empty", img ? `<img src="${file(`/ui/${img}.webp`)}" alt="" draggable="false"/>` : "<i></i>", () => go(at)); b.ariaLabel = `${label}: ${name}. Change`; b.dataset.say = name; box.append(b); };
  for (const s of slotsOf(rifleOf(l))) { const p = partsFor(rifleOf(l), l.parts).find((q) => q.slot === s.slot); item(s.slot, s.label, p && partPicture(p.id, l.rifle), p?.name ?? `Add ${s.slot === "optic" ? "an optic" : s.slot === "muzzle" ? "a muzzle" : s.slot === "under" ? "an attachment" : "a magazine"}`); }
  item("knife", "Knife", l.knife, KNIVES.find((k) => k.id === l.knife)?.name ?? ""); item("nade", "Grenade", l.nade, NADES[l.nade].name); return box;
}
/** How a gun behaves, in pictures. */
export function glance(r: Rifle) {
  const dials = h("div", "dials"), near = hits(r), n = hits(r, 300), best = sweet(r), from = Array.from({ length: 300 }, (_, m) => m).find((m) => hits(r, m) === n), upto = Array.from({ length: 300 }, (_, m) => m).find((m) => hits(r, m) > near), shots = beats(r).length, cm = Math.max(0, Math.round(Math.tan(holdover(r, 60)) * 6000));
  const dial = (art: string, say: string) => { const f = h("figure", "", `${art}${say ? `<figcaption>${say}</figcaption>` : ""}`); dials.append(f); return f; };
  const kills = (k: number, where = "") => dial(body(k), `Kills in ${k} shot${k > 1 ? "s" : ""}${where}`);
  if (best) kills(hits(r, best[0]), ` from ${best[0]} to ${best[1]} m`); else if (n < near) kills(n, ` past ${from} m`); else kills(near, upto ? ` up to ${upto - 1} m` : ""); dial(rhythm(r), `${shots} shot${shots > 1 ? "s" : ""} in ${SPAN} s`); dial(magazine(r.mag), `${r.mag} round${r.mag > 1 ? "s" : ""}`);
  const kick = dial("<canvas></canvas>", "Recoil").querySelector("canvas")!; dial(flight(cm), cm ? `Drops ${cm < 1000 ? `${cm}&nbsp;cm` : `${Math.round(cm / 100)}&nbsp;m`} at&nbsp;60&nbsp;m` : "No bullet drop"); dial(hands(r), "");
  requestAnimationFrame(() => { if (kick.isConnected) drawTarget(kick, [{ holes: pattern(r, true), color: "#ffcf5c", join: !!r.auto, ring: loose(r) }], true); });
  return dials;
}
