import type { Rifle } from "../game/config";

/** The lines in each scope, as SVG in a box 200 across. */
export const RETICLE: Record<Rifle["scope"], string> = {
  mildot: `<path d="M-100 0H-16M16 0H100M0 -100V-16M0 16V100"/><path class="thick" d="M-100 0H-46M46 0H100M0 46V100"/>${[-38, -31, -24, 24, 31, 38].map((x) => `<circle cx="${x}" cy="0" r=".7"/><circle cx="0" cy="${x}" r=".7"/>`).join("")}<circle class="dot" r=".62"/>`,
  duplex: `<path d="M-100 0H100M0 -100V100"/><path class="thick" d="M-100 0H-40M40 0H100M0 40V100"/>`,
  chevron: `<path class="hot" d="M-4.6 -5.4L0 0L4.6 -5.4"/><path d="M-100 0H-18M18 0H100M0 30V100"/>`,
  post: `<path d="M-15 0H15M0 -6V30"/><path class="post" d="M-1.5 100V32L0 29L1.5 32V100"/><path class="thick" d="M-100 0H-15M15 0H100"/>`,
  ladder: `<path d="M-100 0H100M0 -100V100"/><path class="thick" d="M-100 0H-58M58 0H100"/>`,
  dot: "", none: "",
};
