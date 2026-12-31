import { at as file } from "../engine/files";
import { DIFFICULTY, GUNS, LEVELS, STOCK, TUNE_RANGE, type Tune } from "../game/config";
import type { Runs } from "../game/runs";
import { placeName, placeOf } from "../game/works";
import { copyInvite } from "../net/invite";
import type { Live } from "../net/live";
import { ARMORY, GAMES, HITSCAN, LIVE, PRESETS, playable, preset, type Rules } from "../net/rules";
import type { Seat, Team } from "../net/protocol";
import { ARMORY_AFTER } from "../game/works";
import { cardOf } from "../world/catalogue";
import { button, h, slider } from "./dom";
import { MapPicker } from "./maps";

type Tab = "match" | "weapons" | "world";
type Choice = { label: string; on: boolean; set: () => void };
/** What a row of choices ends with: a box for any number of your own. `value` is what's shown, in `unit`s. */
interface Own { on: boolean; value: number; unit: string; min: number; max: number; step?: number; set: (v: number) => void }
const GOALS = [7, 25, 50, 100, 0], TIMES = [180, 300, 600, 0], RESPAWNS = [0, 2, 4, 8];
const GRAVITIES: [string, number][] = [["Moon", 17], ["Low", 50], ["Normal", 100], ["Heavy", 200]], SPEEDS: [string, number][] = [["Slow", 50], ["Normal", 100], ["Hitscan", HITSCAN]], HEALTHS: [string, number][] = [["One shot", 1], ["100", 100], ["200", 200]];

/** The lobby of a private room: who is on which side, and the rules its owner sets. Everyone else sees the same page and can't change a thing. */
export class Lounge {
  readonly root = h("section", "lounge");
  private tab: Tab = "match"; private gun = "intervention"; private maps = new MapPicker((map) => this.ask({ map }), () => this.hooks.look());
  constructor(readonly live: Live, private hooks: { /** what to give a friend */ code: () => string; start: () => void; join: () => void; leave: () => void; /** flies round the room's map */ look: () => void; click: () => void; /** your own runs, one of which the room can play */ runs: Runs; /** the room changed */ change: () => void }) { live.onRoom = () => { this.offer(); this.update(); hooks.change(); }; this.offer(); this.update(); }
  /** what the room was last told of the run you've picked for it, and whether you're being asked about deleting that */ private told = ""; private wiping = false;
  /** Which of your runs the room plays. A room opened without one starts a new run in a free slot. */
  private get berth() { return this.live.berth ??= this.hooks.runs.empty; }
  /** The run there, or null for a new one. */
  private get mine() { return this.hooks.runs.all[this.berth] ?? null; }
  /** Tells the room about it, when it's your room and that isn't what it last heard. */
  private offer() {
    if (!this.owns || this.r.game !== "zombies") { this.told = ""; return; } const run = this.mine, now = `${this.berth} ${run?.at ?? ""}`; if (this.told === now && this.live.keeps) return;
    this.told = now; this.live.ask({ t: "keep", on: this.berth >= 0, run: run && { ...run, kit: undefined } });
  }
  private take(berth: number) { this.hooks.click(); this.live.berth = berth; this.wiping = false; this.offer(); this.update(); }
  /** Whose run it is and how far it has come, and for whoever that is, their others. */
  private saving() {
    const k = this.live.keeps, note = h("p", "note"), stands = k?.wave ? `${placeName(k.raised)}, wave ${k.wave} cleared, $${k.money.toLocaleString("en")}` : "";
    if (!this.owns) { const row = h("div", "r", "<span>Run</span>"), who = this.live.roster.find((s) => s.id === this.live.owner)?.name ?? "the owner", on = !this.live.lobby, whose = this.live.owns ? "Your run" : `${who}'s run`; /* what it began from says nothing once it's on */ note.textContent = !k?.on ? "A new run, just this once." : on ? `${whose}. It saves after every wave.` : stands ? `${whose}: ${stands}.` : `A new run, which ${who} keeps.`; row.append(note); return row; }
    const { all, empty } = this.hooks.runs, at = this.berth, spare = at >= 0 && !all[at] ? at : empty;
    const row = this.opts("Run", [...all.flatMap((r, i) => (r ? [{ label: `${placeOf(r.works)}, wave ${r.wave}`, on: i === at, set: () => this.take(i) }] : i === spare ? [{ label: "New run", on: i === at, set: () => this.take(i) }] : [])), { label: "Just this once", on: at < 0, set: () => this.take(-1) }]);
    if (at < 0) note.append("A new run from the camp. Nothing is saved.");
    else if (!this.mine) note.append("A new run from the camp. It's yours: it saves after every wave, and stops when you leave.");
    else if (this.wiping) note.append("Delete this run for good? ", button("link", "Delete it", () => { this.hooks.runs.put(at, null); this.take(at); }), " ", button("link", "Keep it", () => { this.hooks.click(); this.wiping = false; this.update(); }));
    else note.append(`${k ? `$${k.money.toLocaleString("en")} to spend. ` : ""}It saves after every wave, and stops when you leave. `, button("link", "Delete", () => { this.hooks.click(); this.wiping = true; this.update(); }));
    row.append(note); return row;
  }
  private get r(): Rules { return this.live.rules!; }
  private ask(p: Partial<Rules> | Record<string, unknown>) { this.hooks.click(); this.live.ask({ t: "rules", p }); }
  private get owns() { return this.live.owns && this.live.lobby; }
  /** Blue is always your own side in a match and red the other, so the lobby says which is which the same way. */
  private ours(t: Team) { return t === (this.live.roster.find((s) => s.id === this.live.id)?.team ?? this.live.side); }
  private named(t: Team) { return this.ours(t) ? "Your team" : "Other team"; }
  private people(team: Team): Seat[] { return this.live.roster.filter((s) => s.real && s.team === team); }

  /** Draws it again, unless somebody is typing a number in. */
  update() {
    if (!this.live.rules) return; if (this.root.contains(document.activeElement) && (document.activeElement as HTMLElement).tagName === "INPUT" && (document.activeElement as HTMLInputElement).type === "number") return;
    const keep = this.root.querySelector(".pane")?.scrollTop ?? 0, left = this.root.scrollTop, held = this.maps.root.contains(document.activeElement) ? document.activeElement as HTMLElement : null; this.root.innerHTML = ""; this.root.classList.toggle("locked", !this.owns);
    const pane = h("div", "pane"); pane.append(...(this.tab === "match" ? this.match() : this.tab === "weapons" ? this.weapons() : this.world()));
    this.root.append(this.who(), h("div", "rules", ""), this.foot()); const side = this.root.querySelector(".rules")!; side.append(this.tabs(), pane); pane.scrollTop = keep; this.root.scrollTop = left; this.settle(); held?.focus({ preventScroll: true });
  }

  /** Call once it's on the page, since the posters lose their place off it. */
  settle() { if (this.maps.root.isConnected) this.maps.settle(); }

  // the left side: the room, and the two teams
  private who() {
    const r = this.r, n = this.live.roster.filter((s) => s.real).length, bots = r.sides.some((s) => s.bots), d = h("div", "lgwho");
    const top = h("div", "lgtop", `<h1>${this.owns ? "Your room" : "Private room"}</h1><output>${this.hooks.code()}</output>`); const copy = button("link", "Copy link", async () => { this.hooks.click(); if (await copyInvite(this.hooks.code())) copy.textContent = "Copied"; }); top.append(copy); d.append(top, h("p", "sub", `${n} ${n === 1 ? "person" : "people"} in. ${bots ? "Bots fill the empty seats on the sides that want them." : "Empty seats stay empty."}${this.live.lobby ? "" : " A match is on."}`));
    if (r.game === "zombies") { top.nextElementSibling!.textContent = `${n} ${n === 1 ? "person" : "people"} in. Everybody is on the same side.${this.live.lobby ? "" : " A run is on."}`; const last = this.live.ended, over = !this.live.lobby && this.live.rest > 0, t = Math.floor(last?.clock ?? 0), lasted = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; if (last && over) { top.firstElementChild!.textContent = `You lasted ${lasted}`; top.nextElementSibling!.textContent = last.left ? `${last.left} left, and it was their run. It got to wave ${last.wave}.` : last.wave > 1 ? `Into wave ${last.wave}, together.` : "The first wave got you."; } else if (last && this.live.lobby) top.nextElementSibling!.textContent += last.left ? ` The last run stopped when ${last.left} left.` : ` Last run: ${lasted}, into wave ${last.wave}.`;
      const box = h("div", "team ours", "<h3><span>Holding out</span></h3>"); for (const s of this.live.roster.filter((x) => x.real)) { const row = h("div", "p", `<span>${s.name.replace(/[<&]/g, "")}${s.id === this.live.id ? " (you)" : ""}</span>`); if (s.id === this.live.owner) row.append(h("em", "", "owner")); box.append(row); } d.append(box); return d; }
    const teams = h("div", "teams"); for (const t of [0, 1] as const) teams.append(this.team(t)); d.append(teams); return d;
  }
  private team(t: Team) {
    const r = this.r, side = r.sides[t], people = this.people(t), box = h("div", `team ${this.ours(t) ? "ours" : "theirs"}`), you = (s: Seat) => s.id === this.live.id;
    const head = h("h3", "", `<span>${this.named(t)}</span>`), step = h("span", "step"), seats = (v: number) => this.ask({ sides: t ? [null, { seats: v }] : [{ seats: v }, null] });
    const less = button("", "−", () => seats(side.seats - 1)), more = button("", "+", () => seats(side.seats + 1)); less.disabled = !this.owns || side.seats <= Math.max(1, people.length); more.disabled = !this.owns || side.seats >= 8; less.ariaLabel = `Fewer ${this.named(t)} seats`; more.ariaLabel = `More ${this.named(t)} seats`;
    step.append(less, h("b", "", `${side.seats} ${side.seats === 1 ? "seat" : "seats"}`), more); head.append(step);
    const fill = h("label", "fill", "<span>Bots fill empty seats</span>"), tog = h("input") as HTMLInputElement; tog.type = "checkbox"; tog.checked = side.bots; tog.disabled = !this.owns; tog.onchange = () => this.ask({ sides: t ? [null, { bots: tog.checked }] : [{ bots: tog.checked }, null] }); fill.append(tog, h("i", "tog"));
    box.append(head, fill);
    for (const s of people) {
      const row = h("div", "p", `<span>${s.name.replace(/[<&]/g, "")}${you(s) ? " (you)" : ""}</span>`); if (s.id === this.live.owner) row.append(h("em", "", "owner"));
      if (this.owns) { const to = button("mv", "⇄", () => { this.hooks.click(); this.live.ask({ t: "move", id: s.id, team: t ? 0 : 1 }); }); to.title = `Move to ${this.named(t ? 0 : 1).toLowerCase()}`; to.ariaLabel = `Move ${s.name} to ${this.named(t ? 0 : 1).toLowerCase()}`; to.disabled = r.sides[t ? 0 : 1].seats <= this.people(t ? 0 : 1).length; row.append(to); row.draggable = true; row.ondragstart = (e) => { e.dataTransfer?.setData("text/plain", String(s.id)); row.classList.add("drag"); }; row.ondragend = () => row.classList.remove("drag"); }
      box.append(row);
    }
    const empty = Math.max(0, side.seats - people.length); for (let i = 0; i < empty; i++) box.append(h("div", `p ${side.bots ? "bot" : "none"}`, side.bots ? "Bot" : "Empty seat"));
    if (this.owns) { box.ondragover = (e) => { e.preventDefault(); box.classList.add("over"); }; box.ondragleave = () => box.classList.remove("over"); box.ondrop = (e) => { e.preventDefault(); box.classList.remove("over"); const id = Number(e.dataTransfer?.getData("text/plain")); if (id && !people.some((s) => s.id === id)) this.live.ask({ t: "move", id, team: t }); }; }
    return box;
  }

  // the right side: tabs and the rows in them
  private tabs() {
    const n = h("nav", "lgtabs"); for (const [id, label] of [["match", "Match"], ["weapons", "Weapons"], ["world", "World"]] as const) { const b = button(id === this.tab ? "on" : "", label, () => { this.hooks.click(); this.tab = id; this.update(); }); b.setAttribute("aria-pressed", String(id === this.tab)); n.append(b); }
    if (this.owns) n.append(button("reset", "Reset to Live rules", () => this.ask({ ...structuredClone(LIVE), map: this.r.map, skill: this.r.skill, tunes: Object.fromEntries(Object.keys(this.r.tunes).map((k) => [k, null])) }))); else n.append(h("span", "sp", "Only the owner changes the rules"));
    return n;
  }
  private opts(label: string, choices: Choice[], own?: Own) {
    const row = h("div", "r", `<span>${label}</span>`), o = h("div", "opts");
    for (const c of choices) { const b = button(c.on ? "on" : "", c.label, c.set); b.disabled = !this.owns; b.setAttribute("aria-pressed", String(c.on)); o.append(b); }
    if (own) { const w = h("label", `lgown ${own.on ? "on" : ""}`, "<span>Custom</span>"), i = h("input") as HTMLInputElement; Object.assign(i, { type: "number", min: own.min, max: own.max, step: own.step ?? 1, value: String(own.value), disabled: !this.owns }); i.onchange = () => { const v = Number(i.value); if (Number.isFinite(v)) own.set(Math.min(own.max, Math.max(own.min, v))); else this.update(); }; i.onkeydown = (e) => { if (e.key === "Enter") i.blur(); }; w.append(i, h("u", "", own.unit)); o.append(w); }
    row.append(o); return row;
  }
  private match() {
    const r = this.r, game = this.opts("Game", GAMES.map((g) => ({ label: g === "zombies" ? "Zombies" : "Teams", on: r.game === g, set: () => this.ask({ game: g }) })));
    if (r.game === "zombies") { game.append(h("p", "note", `Everybody defends the same place on ${cardOf(r.map)?.name ?? "the map"} and builds it up together. Waves of the dead come faster every time. Somebody who goes down can be helped back up, and the run ends when nobody is left standing.`), h("p", "note", `Everybody has the grapple. The set you bring is the one you're stuck with until wave ${ARMORY_AFTER} is cleared and there's an armory to change it at. Nobody heals by themselves: stand by the campfire, or build a med bay.`)); return this.live.lobby || this.live.keeps ? [game, this.saving()] : [game]; }
    const out: HTMLElement[] = [game, this.maps.root]; this.maps.show(r.map); this.maps.lock(!this.owns);
    out.push(this.opts("Win at", [...GOALS.map((g) => ({ label: g ? String(g) : "No limit", on: r.goal === g, set: () => this.ask({ goal: g }) }))], { on: r.goal > 0 && !GOALS.includes(r.goal), value: r.goal || 50, unit: "kills", min: 1, max: 999, set: (v) => this.ask({ goal: v }) }));
    out.push(this.opts("Time", TIMES.map((t) => ({ label: t ? `${t / 60} min` : "No limit", on: r.limit === t, set: () => this.ask({ limit: t }) })), { on: r.limit > 0 && !TIMES.includes(r.limit), value: Math.round((r.limit || 300) / 6) / 10, unit: "min", min: 0.5, max: 120, step: 0.5, set: (v) => this.ask({ limit: Math.round(v * 60) }) }));
    if (r.sides.some((s) => s.bots)) out.push(this.opts("Bot skill", LEVELS.map((d) => ({ label: DIFFICULTY[d].name, on: r.skill === d, set: () => this.ask({ skill: d }) }))));
    out.push(this.opts("Respawn", RESPAWNS.map((s) => ({ label: s ? `${s} s` : "Instant", on: r.respawn === s, set: () => this.ask({ respawn: s }) })), { on: !RESPAWNS.includes(r.respawn), value: r.respawn, unit: "s", min: 0, max: 60, step: 0.5, set: (v) => this.ask({ respawn: v }) }));
    out.push(this.opts("Look around while dead", [true, false].map((v) => ({ label: v ? "On" : "Off", on: r.freecam === v, set: () => this.ask({ freecam: v }) }))));
    out.push(this.opts("Gun tuning", [["off", "Off"], ["own", "Each player's own"], ["room", "Room sets it"]].map(([v, label]) => ({ label: label!, on: r.tuning === v, set: () => this.ask({ tuning: v }) }))));
    out[out.length - 1]!.append(h("p", "note", r.tuning === "off" ? "Every gun handles as it comes." : r.tuning === "own" ? "Whatever each player tuned in their sandbox applies to their guns." : "You tune every gun here, for everybody."));
    if (r.tuning === "room") out.push(this.tuning()); return out;
  }
  private tuning() {
    const r = this.r, box = h("div", "tune"), guns = h("div", "opts"), set = (key: keyof Tune, v: number) => this.ask({ tunes: { [this.gun]: { ...STOCK, ...r.tunes[this.gun], [key]: v } } });
    for (const g of GUNS) { const b = button(g.id === this.gun ? "on" : "", `${g.name}${r.tunes[g.id] ? " •" : ""}`, () => { this.hooks.click(); this.gun = g.id; this.update(); }); guns.append(b); }
    box.append(guns); const now = { ...STOCK, ...r.tunes[this.gun] };
    for (const t of TUNE_RANGE) { const s = slider(t.label, now[t.key], t.min, t.max, 0.05, () => {}, (v) => `${v.toFixed(2)}×`, () => set(t.key, +s.querySelector("input")!.value)); s.querySelector("input")!.disabled = !this.owns; box.append(s); }
    box.append(button("link", `Put the ${GUNS.find((g) => g.id === this.gun)?.name} back to stock`, () => this.ask({ tunes: { [this.gun]: null } }))); return box;
  }
  private weapons() {
    const r = this.r, out: HTMLElement[] = [], pre = h("div", "presets"); pre.append(h("span", "", "Presets"));
    for (const p of PRESETS) { const b = button("", p.name, () => this.ask({ banned: preset(r, p.id) })); b.disabled = !this.owns; pre.append(b); }
    out.push(pre);
    for (const g of ARMORY) {
      const ids = g.items.map((i) => i.id), left = ids.filter((i) => !r.banned.includes(i)).length, sec = h("section", "sec"), head = h("h4", "", `<span>${g.name}</span><small>${left === ids.length ? (ids.length === 1 ? "Allowed" : "All allowed") : left === 0 ? "None allowed" : `${left} of ${ids.length} allowed`}</small>`);
      const all = button("bt", "Allow all", () => this.ask({ banned: r.banned.filter((b) => !ids.includes(b)) })), none = button("bt", "Ban all", () => this.ask({ banned: [...new Set([...r.banned, ...ids])] })); all.disabled = !this.owns || left === ids.length; none.disabled = !this.owns || left === 0; head.append(all, none);
      const grid = h("div", "grid"), pics = g.id !== "tools";
      for (const i of g.items) { const off = r.banned.includes(i.id), b = button(`w ${off ? "off" : ""} ${pics ? "" : "text"}`, `${pics ? `<img src="${file(`/ui/${i.id}.webp`)}" alt="" draggable="false" onerror="this.remove()"/>` : ""}<span>${i.name}</span>`, () => this.ask({ banned: off ? r.banned.filter((x) => x !== i.id) : [...r.banned, i.id] })); b.disabled = !this.owns; b.setAttribute("aria-pressed", String(!off)); b.title = `${i.name}: ${off ? "banned" : "allowed"}`; grid.append(b); }
      sec.append(head, grid); out.push(sec);
    }
    return out;
  }
  private world() {
    const r = this.r, out: HTMLElement[] = [];
    out.push(this.opts("Gravity", GRAVITIES.map(([label, v]) => ({ label, on: r.gravity === v, set: () => this.ask({ gravity: v }) })), { on: !GRAVITIES.some(([, v]) => v === r.gravity), value: r.gravity, unit: "%", min: 5, max: 400, set: (v) => this.ask({ gravity: v }) }));
    out.push(this.opts("Bullet speed", SPEEDS.map(([label, v]) => ({ label, on: r.speed === v, set: () => this.ask({ speed: v }) })), { on: !SPEEDS.some(([, v]) => v === r.speed), value: Math.min(1000, r.speed), unit: "%", min: 10, max: 1000, set: (v) => this.ask({ speed: v }) }));
    out.push(this.opts("Health", HEALTHS.map(([label, v]) => ({ label, on: r.health === v, set: () => this.ask({ health: v }) })), { on: !HEALTHS.some(([, v]) => v === r.health), value: r.health, unit: "hp", min: 1, max: 1000, set: (v) => this.ask({ health: v }) }));
    out.push(this.opts("Headshots only", [false, true].map((v) => ({ label: v ? "On" : "Off", on: r.headshots === v, set: () => this.ask({ headshots: v }) }))));
    out.push(this.opts("Movement", [["own", "Each player's own legs"], ["classic", "Classic for all"], ["flow", "Flow for all"]].map(([v, label]) => ({ label: label!, on: r.feet === v, set: () => this.ask({ feet: v }) })))); return out;
  }

  // the bottom: what the one button does
  private foot() {
    const f = h("div", "start"), l = this.live, zed = l.rules?.game === "zombies", what = zed ? "run" : "match"; let go: HTMLButtonElement;
    if (!l.lobby && l.rest > 0) { go = button("solid", `Back in the lobby in ${Math.ceil(l.rest)}`, () => {}); go.disabled = true; f.append(go, h("p", "", `The ${what} is over. Everyone comes back here.`)); setTimeout(() => this.root.isConnected && this.update(), 500); }
    else if (!l.lobby) { go = button("solid", `Join the ${what}`, () => this.hooks.join()); f.append(go, h("p", "", zed ? "A run is on. You come in beside everybody else." : "A match is on. You take a seat on the smaller side.")); }
    else if (l.owns) { const ok = !l.rules || playable(l.rules), map = cardOf(l.rules?.map ?? "")?.name; go = button("solid", l.ready ? `Start ${what}` : `Getting ${map} ready`, () => { this.hooks.click(); this.hooks.start(); }); go.disabled = !ok || !l.ready; f.append(go, h("p", ok ? "" : "warn", ok ? l.ready ? `Rules lock when the ${what} starts. You come back here after it ends.` : "This takes a few seconds. You can set the rules and send the code while you wait." : "Allow at least one weapon to start.")); }
    else { go = button("solid", "Waiting for the owner", () => {}); go.disabled = true; f.append(go, h("p", "", `The owner, ${this.live.roster.find((s) => s.id === l.owner)?.name ?? "who made the room"}, starts the ${what}.`)); }
    f.append(button("link", "Leave room", () => this.hooks.leave())); return f;
  }
}
