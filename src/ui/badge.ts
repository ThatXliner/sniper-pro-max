import { progress, tierOf } from "../game/level";
import { h } from "./dom";

/** One outline per tier, then the same five again with a second rim, then with wings: the shape says how far up you are even where colour can't. */
const SHAPES = ["M20 2a18 18 0 1 0 .01 0z", "M20 1 39 20 20 39 1 20z", "M20 2 35.6 11v18L20 38 4.4 29V11z", "M5 4h30v17c0 9-7 14-15 17C12 35 5 30 5 21z", "M12 2h16l10 10v16L28 38H12L2 28V12z"];
const WINGS = "M0 20 6 13v14zM40 20l-6-7v14z", CROWN = "M13 6 15 0l5 4 5-4 2 6z";
const size = (n: number) => (n < 10 ? 21 : n < 100 ? 18 : n < 1000 ? 14.5 : Math.min(11.5, 46 / String(n).length));

/** Your level as a small emblem, as HTML. Looks up every ten levels, then every hundred. */
export function badge(level: number) {
  const t = tierOf(level), shape = SHAPES[t % 5]!, fine = t >= 5, wings = t >= 10;
  return `<svg class="badge t${t}" viewBox="-2 ${wings ? -1 : 0} 44 ${wings ? 41 : 40}" role="img" aria-label="Level ${level}"><title>Level ${level}</title>${wings ? `<path class="wing" d="${WINGS}"/><path class="wing" d="${CROWN}"/>` : ""}<path class="rim" d="${shape}"/>${fine ? `<path class="inner" d="${shape}" transform="translate(20 20) scale(.8) translate(-20 -20)"/>` : ""}<text x="20" y="20.5" dy=".36em" font-size="${size(level)}">${level}</text></svg>`;
}

/** Your level, how far through it you are, and what's left. With `gain`, the bar starts where this match found it and fills. */
export function rank(xp: number, gain = 0) {
  const now = progress(xp), was = gain > 0 ? progress(Math.max(0, xp - gain)) : now, up = now.level > was.level, n = (v: number) => Math.ceil(v).toLocaleString("en");
  const d = h("div", `rank${gain > 0 ? " gained" : ""}${up ? " up" : ""}`, `${badge(now.level)}<div><b>Level ${now.level}</b>${gain > 0 ? `<span class="gain">+${n(gain)} XP${up ? `. Up from ${was.level}` : ""}</span>` : ""}<div class="xp" role="progressbar" aria-label="Progress to level ${now.level + 1}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.floor(now.frac * 100)}"><i style="--p:${up ? 0 : was.frac}"></i></div><small>${n(now.left)} XP to level ${now.level + 1}</small></div>`);
  if (gain > 0) requestAnimationFrame(() => requestAnimationFrame(() => d.querySelector<HTMLElement>(".xp i")?.style.setProperty("--p", String(now.frac))));
  else d.querySelector<HTMLElement>(".xp i")!.style.setProperty("--p", String(now.frac));
  return d;
}
