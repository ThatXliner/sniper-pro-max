export const h = (tag: string, cls = "", html = "") => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
export const button = (cls: string, html: string, onclick: () => void) => { const b = h("button", cls, html) as HTMLButtonElement; b.type = "button"; b.onclick = onclick; return b; };
export function slider(label: string, v: number, min: number, max: number, step: number, set: (v: number) => void, fmt: (v: number) => string, done: () => void) {
  const l = h("label", "slider", `<span>${label}</span><output>${fmt(v)}</output><input type="range" min="${min}" max="${max}" step="${step}" value="${v}"/>`), i = l.querySelector("input")!, o = l.querySelector("output")!;
  const paint = () => i.style.setProperty("--p", `${((+i.value - min) / (max - min)) * 100}%`); paint();
  i.oninput = () => { set(+i.value); o.textContent = fmt(+i.value); paint(); }; i.onchange = done; return l;
}
