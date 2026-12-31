import type { Totals } from "../game/totals";
import { excuse, type Account } from "../net/account";
import { cleanUser } from "../net/protocol";
import { button, h } from "./dom";

const n = (v: number, one: string) => `${Math.round(v).toLocaleString("en")} ${one}${Math.round(v) === 1 ? "" : "s"}`;
const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a.at(-1)}` : a[0] ?? "");
const hours = (s: number) => (s < 3600 ? n(Math.max(1, s / 60), "minute") : n(s / 3600, "hour"));
const sum = (t: Totals) => (t.kills ? `${n(t.kills, "kill")} from ${hours(t.seconds)} of play` : `${hours(t.seconds)} of play`);

/** Signing in, and what your account wants to know once you have. `name` is what you go by in live games. */
export function accountPanel(a: Account, name: string, click: () => void) {
  const d = h("section", "sheet account"), can = !!window.PublicKeyCredential, oops = h("p", "oops"); oops.setAttribute("role", "alert");
  const run = (f: () => Promise<void>) => async () => { click(); oops.textContent = ""; d.inert = true; try { await f(); } catch (e) { oops.textContent = excuse(e); } finally { d.inert = false; } };
  const ask = (title: string, text: string, yes: [string, () => Promise<void>], other: [string, () => Promise<void>]) => { const q = h("div", "ask", `<h3>${title}</h3>`), p = h("p"); p.textContent = text; const row = h("div", "acts"); row.append(button("solid", yes[0], run(yes[1])), button("link", other[0], run(other[1]))); q.append(p, row); return q; };
  if (a.user) {
    const u = a.user, title = h("h2"), row = h("div", "acts"); title.textContent = u.name; d.append(title);
    if (a.offer) d.append(ask("Add this browser's stats?", `It has ${sum(a.offer)} that your account doesn't.`, ["Add them", () => a.answer(true)], ["Leave them out", () => a.answer(false)]));
    if (a.setup) d.append(ask("Which setup do you want?", `Your account and this browser have different ${list(a.differs)}.`, ["Use my account's", () => a.settle(true)], ["Keep this browser's", () => a.settle(false)]));
    d.append(h("p", "", "You're signed in. Your stats, zombie runs, loadouts, keys and settings follow you. Volume, picture quality and your own sounds stay with each computer."));
    if (can) row.append(button("link", "Add another passkey", run(() => a.another()))); row.append(button("link", "Sign out", run(() => a.leave())));
    d.append(h("p", "", u.passkeys === 1 ? "You have one passkey. If you lose it you lose the account, so it's worth adding a spare." : `You have ${u.passkeys} passkeys.`), row, oops); return d;
  }
  d.append(h("h2", "", "Keep your stats"), h("p", "", "Sign in and your stats, zombie runs, loadouts and settings follow you to any computer. There's no email or password, just a passkey: your fingerprint, face or screen lock."));
  if (!can) { d.append(h("p", "oops", "This browser can't use passkeys.")); return d; }
  const f = document.createElement("form"), i = document.createElement("input"); i.maxLength = 16; i.spellcheck = false; i.autocomplete = "username"; i.placeholder = "Pick a name"; i.ariaLabel = "Account name"; i.value = name.replace(/ /g, "_").replace(/[^A-Za-z0-9_-]/g, "");
  const go = h("button", "link", "Make an account") as HTMLButtonElement; go.type = "submit"; f.onsubmit = (e) => { e.preventDefault(); void run(async () => { if (!cleanUser(i.value)) throw new Error("Names are 3 to 16 letters, numbers, - or _."); await a.create(i.value); })(); }; f.append(i, go);
  d.append(button("solid", "Sign in with a passkey", run(() => a.enter())), h("h3", "", "New here?"), f, oops); return d;
}
