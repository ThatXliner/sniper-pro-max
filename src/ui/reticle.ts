import { picture, type Rifle } from "../game/config";
import { AIMED } from "../game/recoil";

/** The lines in each scope, as SVG in a box 200 across. */
export const RETICLE: Record<Rifle["scope"], string> = {
  mildot: `<path d="M-100 0H-16M16 0H100M0 -100V-16M0 16V100"/><path class="thick" d="M-100 0H-46M46 0H100M0 46V100"/>${[-38, -31, -24, 24, 31, 38].map((x) => `<circle cx="${x}" cy="0" r=".7"/><circle cx="0" cy="${x}" r=".7"/>`).join("")}<circle class="dot" r=".62"/>`,
  duplex: `<path d="M-100 0H100M0 -100V100"/><path class="thick" d="M-100 0H-40M40 0H100M0 40V100"/>`,
  chevron: `<path class="hot" d="M-4.6 -5.4L0 0L4.6 -5.4"/><path d="M-100 0H-18M18 0H100M0 30V100"/>`,
  post: `<path d="M-15 0H15M0 -6V30"/><path class="post" d="M-1.5 100V32L0 29L1.5 32V100"/><path class="thick" d="M-100 0H-15M15 0H100"/>`,
  ladder: `<path d="M-100 0H100M0 -100V100"/><path class="thick" d="M-100 0H-58M58 0H100"/>`,
  dot: "", none: "",
};

/** How solid the scope picture is, from how far the view has gone into it. */
export const scopeShown = (scope: number) => Math.min(1, Math.max(0, (scope - 0.6) / 0.4));
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How solid the crosshair's four ticks and its middle dot are, with the sight `ads` of the way up. The ticks close in and fade as it comes up. From `from` (AIMED, or nothing with a bipod braced), when a shot goes true, a solid dot holds the middle until the sight takes over: the scope picture, or the gun's own sights. `dot` is the setting, which only rules the hip. */
export function crossShown(sight: Rifle["scope"], ads: number, scope: number, dot: boolean, from = AIMED) {
  const ticks = from > 0 ? Math.max(0, 1 - ads / from) : ads > 0 ? 0 : 1;
  if (ads <= 0 || ads < from) return { ticks, pin: dot ? ticks : 0 };
  return { ticks: 0, pin: 1 - (picture({ scope: sight }) ? scopeShown(scope) : ease(0.6, 0.94, ads)) };
}
