import { at as file } from "../engine/files";
import type { Game } from "../game/game";
import { progress } from "../game/level";
import type { Live } from "../net/live";
import { STEPS, leftOf, net, stepAt, type Count, type Poll, type Thumb } from "../net/poll";
import { cardOf } from "../world/catalogue";
import { button, h } from "./dom";

const nameOf = (id: string) => cardOf(id)?.name ?? id;
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
/** The length of the countdown ring's circle, as its `pathLength`. */
const RING = 100;

/** What the screen is showing: the results, the vote, the countdown on the next map, or that map's match under way without you yet. */
type Screen = "results" | "vote" | "next" | "on";

/** The screens between two matches in a public room: the results, the vote on the map you played and on where to go next, then the next map with a countdown.
 *  They come up when a public match ends, or when you join a room during its break, and go when you drop into the next match.
 *  The right-hand slot, `.break-loadout`, holds the loadout card, drawn by `card`. */
export class Between {
  readonly root = h("div", "between");
  /** where the loadout card goes */ readonly loadout = h("aside", "break-loadout");
  /** Draws the loadout card into its slot; set by whoever owns the card. */ card: (into: Element) => void = () => {};
  /** Whether the loadout or character page is open over the break, which then steps aside for it. */ editing: () => boolean = () => false;
  private aside = false;
  private main = h("div", "bw-main");
  /** the room whose break this is, if one is on */ private held: Live | null = null;
  /** what was last built, so the screen is only built again when it changes */ private built = "";
  /** you asked to drop in, so the next match starts for you as soon as it can */ private going = false; /** how the vote ended, kept once the match it picked has begun */ private last: Poll | null = null;
  /** the map being loaded for the next match, and whether it's all in */ private loading = ""; private loaded = false; private failed = "";

  constructor(private game: Game) {
    this.root.append(this.main, this.loadout);
    setInterval(() => this.tick(), 100);
    // ahead of the menu, which would take Space for a round on the old map
    window.addEventListener("keydown", (e) => { if (!this.held || this.aside) return; if (e.code === "Space" && (e.target as HTMLElement).tagName !== "INPUT") { e.preventDefault(); if (!e.repeat) this.drop(); } e.stopImmediatePropagation(); }, true);
  }

  private get screen(): Screen { const l = this.held!; return !l.poll ? "on" : l.poll.next ? "next" : stepAt(l.rest) === "results" ? "results" : "vote"; }

  private tick() {
    const l = this.game.live, phase = this.game.phase;
    if (!l?.room || phase === "playing") { this.close(); return; }
    // the break is on, or it was and the next match has begun without you
    if (l.poll) { this.held = l; this.last = l.poll; } if (this.held !== l) { this.close(); return; }
    if (!this.root.classList.contains("on")) this.open(l);
    // the loadout page takes the screen while it's open, and the card shows what it changed after
    const aside = this.editing(); if (aside !== this.aside) { this.aside = aside; this.root.classList.toggle("away", aside); if (!aside) this.card(this.loadout); } if (!aside && !this.loadout.childElementCount) this.card(this.loadout); /* the home took the card back */
    // the mouse is yours to vote with until you ask to drop in
    if (!this.going && !aside && document.pointerLockElement) document.exitPointerLock();
    if (l.gone) { this.close(); this.game.toMenu(); return; }
    const next = l.poll ? l.poll.next : l.map;
    if (next && this.loading !== next) this.fetch(l, next);
    if (!l.poll && this.going && this.here) { this.going = false; this.close(); this.game.start(); return; }
    this.paint();
  }
  private open(l: Live) { this.root.classList.add("on"); this.card(this.loadout); this.built = ""; this.going = false; this.loading = ""; this.failed = ""; document.exitPointerLock?.(); l.onPoll = () => this.paint(); }
  private close() { if (!this.held && !this.root.classList.contains("on")) return; if (this.held) this.held.onPoll = null; this.held = null; this.root.classList.remove("on"); this.main.replaceChildren(); this.built = ""; }
  /** Loads the next map behind the screen, so it's there when the match starts. The old field goes first, unless it's the same map. */
  private fetch(l: Live, map: string) {
    this.loading = map; this.failed = ""; this.loaded = this.game.has(map); if (this.loaded) return; l.leaveStage();
    this.game.load(map).then(() => { if (this.loading === map) this.loaded = true; }, (e: Error) => { if (this.loading === map) this.failed = e.message; }).finally(() => this.paint());
  }
  /** The next match's map is in. */
  private get here() { const l = this.held!; return this.loading === (l.poll?.next ?? l.map) && this.loaded; }
  /** Into the next match: now if it's on and its map is here, or as soon as it is. Asks for the mouse while the click still counts. */
  private drop() { if (!this.held || this.going || this.screen === "results" || this.screen === "vote") return; this.going = true; void this.game.audio.start(); void this.game.input.lock(); this.paint(); }
  private leave() { this.game.audio.play("ui_click", { bus: "ui" }); this.close(); this.game.toMenu(); }
  private click() { this.game.audio.play("ui_click", { bus: "ui" }); }

  /** Builds the screen when what it shows has changed, and fills in its numbers every time. */
  private paint() {
    const l = this.held; if (!l) return; const s = this.screen, key = `${s}|${l.poll?.played}|${l.poll?.picks.map((p) => p.map)}|${l.poll?.next}|${l.map}`;
    if (key !== this.built) { this.built = key; this.root.dataset.screen = s; this.main.replaceChildren(...(s === "results" ? this.results(l) : s === "vote" ? this.vote(l) : this.next(l))); }
    this.fill(l, s);
  }

  private results(l: Live) {
    const [mine, theirs] = [l.score[l.side], l.score[l.side ? 0 : 1]], won = mine >= theirs, played = this.game.phase === "over", xp = this.game.score.xp, after = progress(this.game.xp()), before = progress(this.game.xp() - xp);
    const side = l.roster.filter((x) => x.team === l.side).sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    const rows = side.map((x) => `<tr class="${x.id === l.id ? "me" : ""} ${x.real ? "" : "bot"}"><td>${esc(x.name)}${x.real ? (x.level ? ` <span class="tag">${x.level}</span>` : "") : ' <span class="tag">BOT</span>'}</td><td>${x.kills}</td><td>${x.assists}</td><td>${x.deaths}</td></tr>`).join("");
    const share = (p: ReturnType<typeof progress>) => (p.level === after.level ? p.frac * 100 : 0);
    return [
      h("p", "k", `${esc(nameOf(l.poll!.played))} · Match over`),
      h("div", "bw-score", `<b class="pal">${mine}</b><i>–</i><b class="foe">${theirs}</b>${played ? `<span class="${won ? "won" : "lost"}">${won ? "You won" : "You lost"}</span>` : ""}`),
      h("table", "bw-side", `<thead><tr><th>Your side</th><th>Kills</th><th>Assists</th><th>Deaths</th></tr></thead><tbody>${rows}</tbody>`),
      ...(played ? [] : [h("p", "k", "You came in at the end of this one. The vote on the next map is coming up.")]),
      h("div", `bw-xp ${played ? "" : "none"}`, `<p><b>+${xp.toLocaleString("en")} XP</b><span>${before.level === after.level ? `Level ${after.level}` : `Level ${before.level} → ${after.level}`}</span></p><u><s style="width:${share(before)}%"></s><i style="width:${Math.max(0, after.frac * 100 - share(before))}%"></i></u>`),
      this.foot(h("p", "bw-foot", `Map vote in <b class="left"></b>`)),
    ];
  }

  private vote(l: Live) {
    const p = l.poll!, rate = this.thumbs(l.thumbs.rate, (v) => l.rate(v)), head = h("header", "bw-head"), says = h("div", "");
    const r = h("div", "bw-rate", `<span class="k">1 · You just played ${esc(nameOf(p.played))}</span><b>How was it?</b>`); r.append(rate); rate.dataset.of = "rate";
    says.append(r, h("p", "k bw-voting", `2 · <span class="pulse"></span><span class="voting"></span>`), h("h2", "", "Where next?"));
    head.append(says, h("div", "bw-ring", `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" pathLength="${RING}"/><circle class="arc" cx="18" cy="18" r="16" pathLength="${RING}" stroke-dasharray="${RING}"/></svg><span class="left"></span>`));
    const list = h("div", "bw-picks");
    for (const { map } of p.picks) {
      const c = cardOf(map), row = h("div", "vc", `<img class="thumb" alt="" src="${file(`/ui/map-${map}.webp`)}"><div class="body"><h3>${esc(nameOf(map))}</h3><p class="blurb">${esc(c?.blurb ?? "")}</p><div class="meter"><i class="u"></i><i class="d"></i></div></div>`), th = this.thumbs(l.thumbs.picks[map] ?? 0, (v) => l.pick(map, v));
      row.dataset.map = map; th.append(h("span", "net")); row.querySelector(".body")!.append(th); list.append(row);
    }
    return [head, list, this.foot(h("p", "bw-foot", "Three maps at random each time, and one you just played sits out a few. 👍 counts for, 👎 against. Most net 👍 wins."))];
  }

  private next(l: Live) {
    const go = button("play", "Drop in", () => { this.click(); this.drop(); }); go.title = "Space";
    return [h("p", "k bw-why"), h("h1", "bw-big", esc(nameOf(l.poll?.next ?? l.map))), h("p", "bw-count"), h("p", "k bw-load"), go, this.foot(h("p", "bw-foot", ""))];
  }

  /** A 👍 and a 👎 for one thing. Pressing the one you've already pressed takes it back. */
  private thumbs(now: Thumb, set: (v: Thumb) => void) {
    const d = h("div", "th"), up = button("up", `👍 <span class="n"></span>`, () => { this.click(); set(d.classList.contains("is-up") ? 0 : 1); }), down = button("down", `👎 <span class="n"></span>`, () => { this.click(); set(d.classList.contains("is-down") ? 0 : -1); });
    up.ariaLabel = "Thumbs up"; down.ariaLabel = "Thumbs down"; d.classList.toggle("is-up", now > 0); d.classList.toggle("is-down", now < 0); d.append(up, down); return d;
  }
  private foot(p: HTMLElement) { p.append(...(p.textContent ? [" · "] : []), button("link", "Leave", () => this.leave())); return p; }

  /** The numbers: countdowns, votes, and whose thumbs are down. */
  private fill(l: Live, s: Screen) {
    const q = <T extends Element>(sel: string) => this.main.querySelector<T>(sel), all = (sel: string) => this.main.querySelectorAll<HTMLElement>(sel), p = l.poll, rest = l.rest;
    const left = Math.ceil(s === "next" || s === "on" ? rest : leftOf(rest)); for (const e of all(".left")) e.textContent = String(left);
    const show = (th: HTMLElement | null, c: Count, mine: Thumb) => { if (!th) return; const [u, d] = th.querySelectorAll(".n"); u!.textContent = String(c.up); d!.textContent = String(c.down); th.classList.toggle("is-up", mine > 0); th.classList.toggle("is-down", mine < 0); };
    if (s === "vote" && p) {
      show(q('.th[data-of="rate"]'), p.rated, l.thumbs.rate);
      const people = l.roster.filter((x) => x.real).length, arc = q<SVGCircleElement>(".arc"); q(".voting")!.textContent = `${people} ${people === 1 ? "person" : "people"} voting`;
      if (arc) arc.style.strokeDashoffset = String(RING * (1 - Math.min(1, leftOf(rest) / STEPS.vote)));
      const top = Math.max(...p.picks.map(net));
      for (const c of p.picks) {
        const row = this.main.querySelector<HTMLElement>(`.vc[data-map="${c.map}"]`); if (!row) continue; const mine = l.thumbs.picks[c.map] ?? 0, all = c.up + c.down;
        show(row.querySelector(".th"), c, mine); row.querySelector(".net")!.textContent = signed(net(c)); row.classList.toggle("mine", mine > 0); row.classList.toggle("lead", all > 0 && net(c) === top);
        row.querySelector<HTMLElement>(".u")!.style.width = `${all ? (c.up / all) * 100 : 0}%`; row.querySelector<HTMLElement>(".d")!.style.width = `${all ? (c.down / all) * 100 : 0}%`;
      }
    }
    if (s === "next" || s === "on") {
      const v = p ?? this.last, won = v?.picks.find((c) => c.map === v.next), tied = !!v && !!won && v.picks.filter((c) => net(c) === net(won)).length > 1, why = q(".bw-why");
      if (why) why.textContent = !v?.next ? "Next map" : !won ? "Staying here" : tied ? `A tie at net ${signed(net(won))}, so the one that's waited longest` : `Most 👍, net ${signed(net(won))}`;
      const here = this.here, load = q(".bw-load")!, count = q(".bw-count")!, go = q<HTMLButtonElement>(".play")!;
      count.textContent = s === "on" ? "Match on" : left > 0 ? String(left) : "Starting"; count.classList.toggle("on", s === "on");
      load.textContent = this.failed ? `Couldn't load it: ${this.failed}` : here ? "" : "Loading the map";
      go.textContent = this.going ? (here ? "Get ready" : "Dropping in once it loads") : "Drop in"; go.disabled = this.going;
    }
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&${({ "&": "amp", "<": "lt", ">": "gt", '"': "quot" } as Record<string, string>)[c]};`);
