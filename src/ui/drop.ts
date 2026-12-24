import { holdover, type Rifle } from "../game/config";
import { h } from "./dom";

const W = 640, H = 84, L = 6, R = 58, FAR = 160, MEN = [50, 100, 150], TOP = 9, /** pixels to a metre of height */ TALL = 30, /** middle of a head, in metres off the ground, which is where the crosshair is */ EYE = 1.68;
const X = (m: number) => L + (m / FAR) * (W - L - R), Y = (up: number) => TOP + (EYE - up) * TALL, GROUND = Y(0);
/** Metres below the crosshair at `m`. */
const low = (r: Rifle, m: number) => Math.tan(holdover(r, m)) * m;
/** What a shot at the head finds after falling this far. */
const lands = (d: number) => (d < 0.14 ? "the head" : d < 0.62 ? "the chest" : d < 0.88 ? "the belly" : d < EYE ? "the legs" : "the dirt");
const cm = (d: number) => (d < 10 ? `${Math.round(d * 100)} cm` : `${Math.round(d)} m`);
const man = (m: number) => `<g class="soft" transform="translate(${X(m)} 0)"><circle cy="${Y(EYE)}" r="3.9"/><rect x="-6.5" y="${Y(1.5)}" width="13" height="${0.68 * TALL}" rx="2.5"/><rect x="-5.6" y="${Y(0.8)}" width="5" height="${0.8 * TALL}" rx="1.2"/><rect x=".6" y="${Y(0.8)}" width="5" height="${0.8 * TALL}" rx="1.2"/></g>`;
const path = (r: Rifle) => { let p = ""; for (let i = 0; i <= 160; i++) { const m = (i / 160) * FAR, y = Y(EYE - low(r, m)); p += `${p ? "L" : "M"}${X(m).toFixed(1)} ${Math.min(y, GROUND).toFixed(1)}`; if (y >= GROUND) break; } return p; };

/** Where a bullet goes when you put the crosshair on somebody's head. Heights are to scale. The dashed path is the gun you have now. */
export function bulletDrop(r: Rifle, was: Rifle) {
  const flat = !r.drop, other = was.drop !== r.drop || (r.drop && was.velocity !== r.velocity), rest = flat ? "None. It goes where you point it" : `Aim at the head at 100 m and it hits ${lands(low(r, 100))}`;
  const f = h("figure", "drop", `<figcaption><b>Bullet drop</b><span>${rest}</span></figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bullet drop. ${flat ? "None" : MEN.map((m) => `${cm(low(r, m))} at ${m} metres`).join(", ")}.">
    ${MEN.map(man).join("")}<path class="ground" d="M0 ${GROUND}H${W}"/><path class="sight" d="M${L} ${Y(EYE)}H${W}"/>
    ${other ? `<path class="was" d="${path(was)}"/>` : ""}<path class="shot" d="${path(r)}"/>
    ${/* the path only ever comes down, so on the near side of somebody it's above the label, unless it's about to land */ MEN.map((m) => { const d = low(r, m), hit = d < EYE, near = d < 1.15; return `${hit ? `<circle cx="${X(m)}" cy="${Y(EYE - d).toFixed(1)}" r="3.5"/>` : ""}<text x="${X(m) + (near ? -11 : 11)}" y="${GROUND - 7}" class="${hit ? "" : "miss"}" text-anchor="${near ? "end" : "start"}">${flat ? "" : cm(d)}</text><text class="dim" x="${X(m)}" y="${H - 4}" text-anchor="middle">${m} m</text>`; }).join("")}
    <g class="at"><path d="M0 0V${GROUND}"/><circle r="3.5"/></g></svg>`), svg = f.querySelector("svg")!, at = f.querySelector<SVGGElement>(".at")!, dot = at.querySelector("circle")!, note = f.querySelector("span")!;
  svg.onpointermove = (e) => { const b = svg.getBoundingClientRect(), m = Math.min(FAR, Math.max(1, (((e.clientX - b.left) / b.width) * W - L) / (W - L - R) * FAR)), d = low(r, m); at.style.opacity = "1"; at.style.transform = `translateX(${X(m)}px)`; dot.setAttribute("cy", `${Math.min(GROUND, Y(EYE - d))}`); note.textContent = `${Math.round(m)} m: ${d < 0.01 ? "dead on" : `${cm(d)} low, hits ${lands(d)}`}`; };
  svg.onpointerleave = () => { at.style.opacity = "0"; note.textContent = rest; }; return f;
}
