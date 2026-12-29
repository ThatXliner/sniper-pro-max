import { holdover, strays, type Rifle } from "../game/config";
import { h } from "./dom";

const W = 640, H = 84, L = 6, R = 58, FAR = 212, MEN = [50, 100, 150, 200], TOP = 9, /** pixels to a metre of height */ TALL = 30, /** middle of a head, in metres off the ground, which is where the crosshair is */ EYE = 1.68;
const X = (m: number) => L + (m / FAR) * (W - L - R), Y = (up: number) => TOP + (EYE - up) * TALL, GROUND = Y(0);
/** Metres below the crosshair at `m`. */
const low = (r: Rifle, m: number) => Math.tan(holdover(r, m)) * m;
/** What a shot at the head finds after falling this far. */
const lands = (d: number) => (d < 0.14 ? "the head" : d < 0.62 ? "the chest" : d < 0.88 ? "the belly" : d < EYE ? "the legs" : "the dirt");
const cm = (d: number) => (d < 1.5 ? `${Math.round(d * 100)} cm` : d < 10 ? `${d.toFixed(1)} m` : `${Math.round(d)} m`);
const man = (m: number) => `<g class="soft man" transform="translate(${X(m)} 0)"><circle cy="${Y(EYE)}" r="3.9"/><rect x="-6.5" y="${Y(1.5)}" width="13" height="${0.68 * TALL}" rx="2.5"/><rect x="-5.6" y="${Y(0.8)}" width="5" height="${0.8 * TALL}" rx="1.2"/><rect x=".6" y="${Y(0.8)}" width="5" height="${0.8 * TALL}" rx="1.2"/></g>`;
/** How far above the crosshair a bullet is at `m` when the gun is tipped up so it falls onto the head at `at`. */
const rise = (r: Rifle, m: number, at = 0) => (at ? (low(r, at) / at) * m : 0) - low(r, m);
/** How far a flintlock's ball can stray, in metres up or down for every metre it flies. */
const wander = (r: Rifle) => (r.flint && strays(r) ? Math.tan((r.flint.wander * Math.PI) / 180) : 0);
/** Everywhere the ball can go when it wanders, as a band around the path. */
const band = (r: Rifle, at = 0) => { const up: string[] = [], down: string[] = []; for (let i = 0; i <= 160; i++) { const m = (i / 160) * FAR, c = Y(EYE + rise(r, m, at)), w = wander(r) * m * TALL, x = X(m).toFixed(1); if (c - w >= GROUND) break; up.push(`${x} ${(c - w).toFixed(1)}`); down.unshift(`${x} ${Math.min(c + w, GROUND).toFixed(1)}`); } return `M${[...up, ...down].join("L")}Z`; };
const path = (r: Rifle, at = 0) => { let p = ""; for (let i = 0; i <= 160; i++) { const m = (i / 160) * FAR, y = Y(EYE + rise(r, m, at)); p += `${p ? "L" : "M"}${X(m).toFixed(1)} ${Math.min(y, GROUND).toFixed(1)}`; if (y >= GROUND) break; } return p; };

/** How to put this gun's bullet on a head at `m`, in terms you can find in the scope. */
const hold = (r: Rifle, m: number) => {
  const d = low(r, m), people = Math.round((d / 1.8) * 2) / 2, tall = d < 1.3 ? "" : `, about ${people === 1 ? "one person" : `${people} people`} tall`;
  return `At ${m} m, ${r.scope === "ladder" ? `put the scope's ${m} m mark on their head` : `aim ${cm(d)} over their head${tall}`}${strays(r) ? `. The ball still strays up to ${cm(wander(r) * m)}` : ""}`;
};

/** Where a bullet goes when you put the crosshair on somebody's head. Heights are to scale. The dashed path is the gun you have now. */
export function bulletDrop(r: Rifle, was: Rifle) {
  const flat = !r.drop, other = was.drop !== r.drop || (r.drop && was.velocity !== r.velocity), rest = flat ? "None. It goes where you point it" : `Aim at the head at 100 m and it hits ${lands(low(r, 100))}`;
  const f = h("figure", "drop", `<figcaption><b>Bullet drop</b><span>${rest}</span></figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bullet drop. ${flat ? "None" : MEN.map((m) => `${cm(low(r, m))} at ${m} metres`).join(", ")}.">
    ${MEN.map(man).join("")}<path class="ground" d="M0 ${GROUND}H${W}"/><path class="sight" d="M${L} ${Y(EYE)}H${W}"/>
    ${other ? `<path class="was" d="${path(was)}"/>` : ""}${strays(r) ? `<path class="band" d="${band(r)}"/><path class="band aim"/>` : ""}<path class="shot" d="${path(r)}"/><path class="head"/>
    ${/* the path only ever comes down, so on the near side of somebody it's above the label, unless it's about to land */ MEN.map((m) => { const d = low(r, m), hit = d < EYE, near = d < 1.15; return `${hit ? `<circle class="hit" cx="${X(m)}" cy="${Y(EYE - d).toFixed(1)}" r="3.5"/>` : ""}<text x="${X(m) + (near ? -11 : 11)}" y="${GROUND - 7}" class="cm ${hit ? "" : "miss"}" text-anchor="${near ? "end" : "start"}">${flat ? "" : cm(d)}</text><text class="dim" x="${X(m)}" y="${H - 4}" text-anchor="middle">${m} m</text>`; }).join("")}
    <circle class="at" r="3.5"/></svg>`), svg = f.querySelector("svg")!, dot = f.querySelector<SVGCircleElement>(".at")!;
  const men = f.querySelectorAll(".man"), labels = f.querySelectorAll(".cm"), head = f.querySelector<SVGPathElement>(".head")!, spread = f.querySelector<SVGPathElement>(".band.aim"), caption = f.querySelector("figcaption span")!;
  /** Hovering somebody shows the shot that lands on their head: the label already says how far over to aim. */
  const pick = (i: number) => { men.forEach((g, j) => g.classList.toggle("on", j === i)); labels.forEach((t, j) => t.classList.toggle("on", j === i)); f.classList.toggle("aiming", i >= 0); caption.textContent = i < 0 ? rest : hold(r, MEN[i]!); if (i >= 0) { head.setAttribute("d", path(r, MEN[i])); spread?.setAttribute("d", band(r, MEN[i])); } };
  svg.onpointermove = (e) => {
    const b = svg.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * W, m = Math.min(FAR, Math.max(1, (x - L) / (W - L - R) * FAR)), i = flat ? -1 : MEN.findIndex((n) => Math.abs(X(n) - x) < 14), at = i < 0 ? 0 : MEN[i];
    pick(i); dot.style.opacity = "1"; dot.setAttribute("cx", `${X(m)}`); dot.setAttribute("cy", `${Math.min(GROUND, Y(EYE + rise(r, m, at)))}`);
  };
  svg.onpointerleave = () => { dot.style.opacity = "0"; pick(-1); }; return f;
}
