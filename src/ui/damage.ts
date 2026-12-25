import { blastAt, harm, type Nade, type Rifle } from "../game/config";
import { h } from "./dom";

const W = 380, H = 206, L = 58, R = 74, T = 6, B = 24, FAR = 100, MOST = 400;
/** One line on the graph. `cls` picks its colour. */
interface Line { name: string; cls: "head" | "body" | "limb" | "was"; at(metres: number): number }
/** Whole damage, rounded down so that 100 on screen always means a kill. */
const whole = (d: number) => Math.floor(d + 1e-6);
/** Damage by distance. Height goes by doubling, so weak guns and strong ones both have room. The shaded part kills in one. */
function graph(lines: Line[], far: number, least: number, say: (m: number) => string, rest: string, title: string) {
  const X = (m: number) => L + (m / far) * (W - L - R), Y = (d: number) => T + (1 - Math.log(Math.min(MOST, Math.max(least, d)) / least) / Math.log(MOST / least)) * (H - T - B), path = (l: Line) => { let p = ""; for (let i = 0; i <= 100; i++) { const m = (i / 100) * far, d = l.at(m); if (d < least) { if (p) p += `L${X(m).toFixed(1)} ${Y(least).toFixed(1)}`; break; } p += `${p ? "L" : "M"}${X(m).toFixed(1)} ${Y(d).toFixed(1)}`; } return p; };
  const edges = [MOST, 200, 100, 50, 25, least], step = far / 4, end = lines.filter((l) => l.cls !== "was").map((l) => ({ l, y: Y(l.at(far)) })).sort((a, b) => a.y - b.y);
  // names sit at the ends of their lines, and make room for each other
  end.forEach((e, i) => { e.y = Math.max(e.y, i ? end[i - 1]!.y + 27 : T + 9); }); for (let i = end.length - 1, low = H - B - 10; i >= 0; i--, low = end[i + 1]!.y - 27) end[i]!.y = Math.min(end[i]!.y, low);
  const f = h("figure", "damage", `<figcaption><b>${title}</b><span>${rest}</span></figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}. ${lines.filter((l) => l.cls !== "was").map((l) => `${l.name}: ${whole(l.at(0))} up close, ${whole(l.at(far))} at ${far} metres`).join(". ")}.">
    ${edges.slice(1).map((d, i) => `<rect class="band${d >= 100 ? " kill" : ""}" x="${L}" y="${Y(edges[i]!).toFixed(1)}" width="${W - L - R}" height="${(Y(d) - Y(edges[i]!)).toFixed(1)}"/><text class="dim" x="${L - 7}" y="${(Y(edges[i]!) + 4).toFixed(1)}" text-anchor="end">${edges[i]}</text>`).join("")}
    ${[0, 1, 2, 3, 4].map((i) => `<text class="dim" x="${X(i * step)}" y="${H - 7}" text-anchor="middle">${+(i * step).toFixed(1)}${i === 4 ? " m" : ""}</text>`).join("")}
    ${[...lines].reverse().map((l) => `<path class="${l.cls}" d="${path(l)}"/>`).join("")}
    ${end.map(({ l, y }) => `<text x="${W - R + 9}" y="${y.toFixed(1)}">${l.name}</text><text class="dim" x="${W - R + 9}" y="${(y + 11.5).toFixed(1)}">${Math.abs(l.at(0) - l.at(far)) > 0.5 ? `${whole(l.at(0))} to ${whole(l.at(far))}` : whole(l.at(0))}</text>`).join("")}
    <g class="at"><path d="M0 ${T}V${H - B}"/>${lines.map((l) => `<circle class="${l.cls}" r="3.5"/>`).join("")}</g></svg>`), svg = f.querySelector("svg")!, at = f.querySelector<SVGGElement>(".at")!, note = f.querySelector("span")!, dots = [...f.querySelectorAll("circle")];
  svg.onpointermove = (e) => { const b = svg.getBoundingClientRect(), k = Math.min(b.width / W, b.height / H), x = (e.clientX - b.left - (b.width - W * k) / 2) / k, m = Math.min(far, Math.max(0, ((x - L) / (W - L - R)) * far)); at.style.opacity = "1"; at.style.transform = `translateX(${X(m)}px)`; dots.forEach((c, i) => { c.setAttribute("cy", `${Y(lines[i]!.at(m))}`); c.style.opacity = lines[i]!.at(m) < least ? "0" : "1"; }); note.textContent = say(m); };
  svg.onpointerleave = () => { at.style.opacity = "0"; note.textContent = rest; }; return f;
}
const zone = (r: Rifle, z: keyof Rifle["damage"]) => (m: number) => harm(r, z, m);
/** What a gun does to a head, a body and a limb from here to the far end of a map. The dashed line is the body damage of the one you have now. */
/** How a falloff reads in words: weak up close and full farther out, full in a band, or full and then weaker. */
function falls(f: NonNullable<Rifle["falloff"]>) {
  const top = Math.max(...f.map(([, s]) => s)), from = f.find(([, s]) => s === top)![0], to = f.findLast(([, s]) => s === top)![0];
  if (f[0]![1] < top && f.at(-1)![1] < top) return `Full from ${from} to ${to} m`;
  return f[0]![1] < top ? `Weak up close, full past ${from} m` : `Weaker past ${to} m`;
}
export function gunDamage(r: Rifle, was: Rifle | null) {
  // a firework hurts the same however far it flew. What counts is how near it goes off
  const t = r.throws; if (t?.what === "firework") { const at = (m: number) => r.damage.torso * Math.max(0, 1 - m / t.burst); return graph([{ name: r.name, cls: "head", at }], 8, 6, (m) => `${m.toFixed(1)} m: ${at(m) ? `${whole(at(m))} damage, and they sparkle` : "safe"}`, `Lights up everyone within ${t.burst} m`, "Damage from the burst"); }
  const lines: Line[] = [{ name: "Head", cls: "head", at: zone(r, "head") }, { name: "Body", cls: "body", at: zone(r, "torso") }, { name: "Limbs", cls: "limb", at: zone(r, "limb") }]; if (was && was.id !== r.id) lines.push({ name: was.name, cls: "was", at: zone(was, "torso") });
  const f = r.falloff, rest = lines[3] ? `Dashed: ${was!.name}, body` : f ? falls(f) : "The same at any distance";
  return graph(lines, FAR, 6, (m) => { const [a, b, c] = lines.map((l) => whole(l.at(m))); return `${Math.round(m)} m: ${a} head / ${b} body / ${c} limb`; }, rest, "Damage over range");
}
export function blastDamage(n: Nade, was: Nade | null) {
  if (!n.damage) return null; const lines: Line[] = [{ name: n.name, cls: "head", at: (m) => blastAt(n, m) }]; if (was && was.id !== n.id && was.damage) lines.push({ name: was.name, cls: "was", at: (m) => blastAt(was, m) });
  return graph(lines, 10, 6, (m) => { const d = blastAt(n, m); return `${m.toFixed(1)} m: ${d ? `${whole(d)} damage` : "safe"}`; }, lines[1] ? `Dashed: ${was!.name}` : `Reaches ${n.radius} m`, "Damage over range");
}
