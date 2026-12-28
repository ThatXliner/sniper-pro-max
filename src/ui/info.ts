/** One box for every info mark on the page. It lives on the body, so a scrolling panel can't cut it off. */
let tip: HTMLElement | null = null, over: HTMLElement | null = null;
const box = () => {
  if (tip) return tip;
  tip = document.createElement("div"); tip.className = "tip"; tip.id = "tip"; tip.setAttribute("role", "tooltip"); tip.hidden = true; document.body.append(tip);
  addEventListener("scroll", hideTip, { capture: true, passive: true }); addEventListener("resize", hideTip); addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Escape" && over) { e.stopPropagation(); hideTip(); } }, { capture: true });
  return tip;
};
/** Room kept between the box, the mark and the edges of the window. */
const GAP = 8;
/** A line each, and a short name before a colon in bold, so "Low: for laptops" reads as a list. */
const lines = (text: string) => text.split("\n").map((line) => {
  const p = document.createElement("p"), [, lead, rest] = /^([^:.]{1,20}):\s(.*)$/.exec(line) ?? [];
  if (lead) { const b = document.createElement("b"); b.textContent = `${lead}:`; p.append(b, ` ${rest}`); } else p.textContent = line; return p;
});
function show(mark: HTMLElement, text: string) {
  const t = box(); over = mark; t.replaceChildren(...lines(text)); t.hidden = false; t.style.left = t.style.top = "0"; mark.setAttribute("aria-describedby", t.id);
  const m = mark.getBoundingClientRect(), w = t.offsetWidth, tall = t.offsetHeight, below = m.bottom + GAP + tall <= innerHeight - GAP;
  t.style.left = `${Math.min(Math.max(GAP, m.left + m.width / 2 - w / 2), innerWidth - w - GAP)}px`;
  t.style.top = `${below ? m.bottom + GAP : Math.max(GAP, m.top - GAP - tall)}px`;
}
export function hideTip() { if (!tip || !over) return; over.removeAttribute("aria-describedby"); over = null; tip.hidden = true; }
/** A small ⓘ that says `text` while it's hovered or focused. Each line of `text` is a paragraph of its own. */
export function info(text: string, about: string) {
  const b = document.createElement("button"); b.type = "button"; b.className = "info"; b.textContent = "i"; b.ariaLabel = `About ${about}`;
  const on = () => show(b, text);
  b.onpointerenter = on; b.onfocus = on; b.onpointerleave = () => { if (document.activeElement !== b) hideTip(); }; b.onblur = hideTip;
  // it may sit in a label, which would flip the box beside it
  b.onclick = (e) => { e.preventDefault(); on(); };
  return b;
}
