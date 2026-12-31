import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Hit, Person } from "../game/actor";
import { Bot, animate, collapse, type Cast, type SquadHooks } from "../game/bots";
import type { Start } from "../game/reload";
import { Manner, OWN, type Act, type Deed, type Own } from "../game/manner";
import type { MoveEvent } from "../game/player";
import { Crossing, over, type Trip } from "../game/passage";
import { partHit } from "../game/giants";
import type { Rig } from "../game/rig";
import { shatters, type Held, type Tool } from "../game/config";
import type { Chip } from "../game/wall";
import { startsOn, strike, type Rules } from "./rules";
import type { Saved } from "../game/runs";
import type { Poll, Thumb } from "./poll";
import { r2, r3, unherd, type Body, type Down, type Ended, type Keeping, type Kind, type Run, type Seat, type Team, type Up, type V } from "./protocol";
import { ZOMBIES, onCharge, type ZombieKind } from "../game/zombies";
import type { Job, WorkEvent } from "../game/works";

/** Something that happened in a zombies run, as the server tells it. */
export type Zed = { t: "boom"; by: Bot | undefined; at: THREE.Vector3 } | { t: "armed"; b: Bot } | { t: "wave"; n: number } | { t: "breached"; at: THREE.Vector3 } | { t: "lull"; rest: number } | { t: "heap"; w: number; at: THREE.Vector3 } | { t: "down" | "up" | "bled"; id: number; you: boolean; name: string };

/** What everybody else is told of something your legs or your power just did, if anything. A double jump is a jump to them, and a tuck is part of the slide they already heard. */
export const cueOf = (e: MoveEvent | "pulse"): Own | null => (e === "double" ? "jump" : OWN.includes(e as Own) ? (e as Own) : null);
/** Seconds the picture runs behind the server, so there is always a next one to glide toward. */
const BEHIND = 0.1;
/** Seconds a dropped match is tried for. The server holds a ranked seat for twenty, and is back from an update well before that. */
const REJOIN = 18;
/** `room` is a private room's code, or "open" for public; `at` is a public room's number, or "" for the fullest. */
type Query = { kind: Kind; map: string; room: string; at: string; name: string; bots: string; lv: string };
/** What this browser is known by, so a run knows somebody who left it from somebody new. */
const me = (() => { let id = ""; return () => { try { id ||= localStorage.getItem("sniper-pro-max-me") ?? ""; if (!id) localStorage.setItem("sniper-pro-max-me", (id = crypto.randomUUID())); } catch { id ||= String(Math.random()); } return id; }; })();
const flat = (v: THREE.Vector3): V => [r2(v.x), r2(v.y), r2(v.z)], unit = (v: THREE.Vector3): V => [r3(v.x), r3(v.y), r3(v.z)];
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** Someone in the match who is simulated elsewhere. Hitting them here takes effect at once, and the server is told. */
const gone = (b: Puppet): Body => [b.id, b.life, 0, 0, b.pos.x, b.pos.y, b.pos.z, b.yaw, 0, 0, 0, 0, 0, 0, 0, 0, 0];
class Puppet extends Bot {
  override readonly puppet = true;
  /** when this screen last hurt them, and whether the server has agreed they're dead */ struck = -9; sure = true; /** the life that ended */ over = -1; /** its hands have been given something */ armed = false; /** which kind of zombie it is this life, counted as the server counts them */ breed = 0; /** whose clothes it has on, if anybody's */ tool?: Tool; /** its way through the dark, if it's on one */ away: Crossing | null = null; /** what its hands were on last frame, and how far into it */ hand: Act = "idle"; handAt = 0;
  constructor(seat: Seat, team: Team, rig: Rig, private claim: (p: Puppet, h: Hit) => void) { super(seat.id, seat.name, team, rig); this.real = seat.real; this.manner = new Manner(seat.real); this.kills = seat.kills; this.assists = seat.assists; this.deaths = seat.deaths; }
  override hurt(h: Hit) { if (!this.alive) return false; this.claim(this, h); const dead = super.hurt(h); if (dead) this.over = this.life; return dead; }
}

export interface Stage {
  world: Collision; hooks: SquadHooks; rig(team: Team): Rig; free(team: Team, r: Rig): void;
  /** somebody is a character now, or with no `tool` is nobody again */ dress(b: Bot, tool?: Tool): void;
  /** somebody else fired */ round(b: Bot, m: Extract<Down, { t: "shot" }>): void;
  /** a body is a zombie of this kind now */ breed(b: Bot, kind: ZombieKind): void; /** something happened in a zombies run */ zed(e: Zed): void; /** and to what's built in it */ work(e: WorkEvent): void;
  /** the server says you were hit and what's left of you */ hurt(from: Bot, m: Extract<Down, { t: "hurt" }>): void;
  /** somebody else's hit landed on somebody, there, going that way, or killed them: blood, and a body falling */ struck(v: Bot, at: THREE.Vector3, dir: THREE.Vector3, head: boolean, killed: boolean): void;
  /** somebody's hands just started on something: a cut, a thrust, a pin, a drink */ did(b: Bot, d: Deed): void;
  /** somebody's hands are still at it, from share `was` to share `at` of it: a reload, a bolt worked, a drink going down */ hands(b: Bot, act: Act, was: number, at: number): void;
  /** somebody else finished someone you hurt: an assist, or a kill of yours too if you did most of it */ helped(v: Bot, gun: string, kill: boolean, damage: number): void;
  /** the feed: ids already turned into names, sides as you see them */ kill(k: { name: string; team: Team; you: boolean }, v: { name: string; team: Team; you: boolean }, gun: string, head: boolean, /** where it happened, and which way the blow went */ at: THREE.Vector3, dir: THREE.Vector3, /** how far the shot went, when the killer can be placed */ far: number | null): void;
  nade(key: string, m: Extract<Down, { t: "nade" }>, by: Bot | undefined): void; burst(key: string, m: Extract<Down, { t: "burst" }>, foe: boolean, by: Bot | undefined): void; smoke(at: THREE.Vector3, age: number): void; wall(key: string, at: THREE.Vector3, yaw: number, age?: number, gone?: number): void; chip(c: Chip): void;
  /** a pane of glass went, just now or before you came */ pane(i: number, p: THREE.Vector3, push: THREE.Vector3, old: boolean): void;
  /** something somebody threw has landed, your own too: that one only says who sparkles */ splat(by: Bot | null, m: Extract<Down, { t: "splat" }>): void;
  /** somebody on their way through the dark, as far as they've got, or null once it's over */ trip(b: Bot, t: Trip | null, now?: "gone" | "here"): void;
  /** somebody's hook bit something there, so their rope runs to it, or it's no longer where it was */ hook(b: Bot, to: THREE.Vector3, on: number): void;
  /** somebody let go of the rope, with this share of a full throw left in it: the rope goes, and a small enough throw has no gas */ unhook(b: Bot, k: number): void; /** somebody's body goes back to the pool: their rope and gas with it */ left(b: Bot): void; /** everybody has moved: whatever hangs off them moves too */ drift(dt: number): void;
  away(): void; over(): void; round0(): void; /** a private room's match is over for good and everybody is back in the lobby */ lobby(): void; /** the connection dropped, or came back */ link(up: boolean): void; /** you have a seat again, in a match that knows nothing of the one you were in */ back(): void; /** a look at everyone, because it's been quiet */ ping(): void; lost(why: string): void;
}

/** A seat in a live game. Stands in for the bots a solo match would run itself. */
export class Live implements Cast {
  bots: Puppet[] = []; score: [number, number] = [0, 0]; clock = 0; /** how the zombies run stands, when the room is playing one, and how the last one ended */ run: Run | null = null; ended: Ended | null = null;
  /** what a ranked match did to your rating, once it has */ rated: Extract<Down, { t: "rated" }> | null = null;
  private stage: Stage | null = null; private early: Down[] = []; private snaps: { at: number; /** the ones in a horde that aren't in it are dead */ horde: boolean; b: Map<number, Body> }[] = []; private ahead = -Infinity; private t = 0; private sent = 0; private born = 0; private said = 0; private who: Person | null = null; private closed = false; /** when the next round starts, on this machine's clock */ private next = 0;
  /** a private room's rules and who holds them, and whether it's in the lobby; none of it for an open game */ rules: Rules | null = null; owner = 0; lobby = false; /** the map the rules ask for is built, so a match can start */ ready = false; /** whether the next run of zombies is saved, and where it goes on from */ keeps: Keeping | null = null; /** which of your runs this room plays when it's yours, -1 for one that isn't kept, or null until that's settled */ berth: number | null = null; /** the run you're keeping has moved on, or is over */ onKept: ((run: Saved | null) => void) | null = null; /** the lobby has something new to show */ onRoom: (() => void) | null = null;
  /** the map a run is about to go to, and the last one that's ready on this screen */ grows: string | null = null; built: string | null = null;
  /** how you were when you left the zombies run you're back in */ as: { out: boolean; hp: number } | null = null;
  /** the map the room is on, and a public room's number, "" for any other */ map = ""; room = "";
  /** how a public room's vote stands, between matches, and your own say in it */ poll: Poll | null = null; thumbs: { rate: Thumb; picks: Record<string, Thumb> } = { rate: 0, picks: {} }; /** the break or the vote moved on */ onPoll: (() => void) | null = null;
  private constructor(private ws: WebSocket, public id: number, /** which end of the map you're on */ public side: Team, public roster: Seat[], private clouds: [...V, number][], private walls: Extract<Down, { t: "welcome" }>["walls"], /** glass that had gone by then */ private panes: Extract<Down, { t: "welcome" }>["panes"], /** the game it belongs to */ readonly game: string, private q: Query, /** a ranked match, which holds your seat for a while if you drop */ private ranked: boolean) {}

  /** Takes a seat, or says in plain words why it couldn't. */
  static join(q: Query, game: string, ranked = false): Promise<Live> {
    return new Promise((ok, no) => {
      const ws = Live.open(q); let live: Live | null = null;
      /* the first person on a map waits a few seconds while the server builds it */ const late = setTimeout(() => ws.close(), 15_000);
      ws.onmessage = (e) => { const m = JSON.parse(e.data as string) as Down; if (live) { live.hear(m); return; } if (m.t === "full") { no(new Error("That game is full.")); return; } if (m.t !== "welcome") return; clearTimeout(late); live = new Live(ws, m.id, m.team, m.seats, m.smoke, m.walls, m.panes, game, q, ranked); live.begin(m); ok(live); };
      ws.onclose = (e) => { clearTimeout(late); if (live) live.dropped(e.code); else no(new Error("Couldn't reach the live server.")); };
    });
  }
  private static open(q: Query) { return new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/live?${new URLSearchParams({ ...q, me: me() })}`); }
  /** Where to ask for a seat again. A ranked or private match is where it was. A public room goes on to the map its vote picked, or in a break without one, anywhere. */
  private get again(): Query { return this.ranked ? this.q : { ...this.q, at: this.room, map: this.poll ? this.poll.next ?? "" : this.map }; }
  /** The connection went, most likely because the server is being updated, so it tries to get back in. Not if the server hung up on purpose. */
  private dropped(code: number) {
    if (this.closed) return; if (this.rated || code === 1008 || code === 1011) { this.closed = true; this.stage?.lost("Lost the connection to that game."); return; }
    this.stage?.link(false); this.retry(performance.now() + REJOIN * 1000);
  }
  private retry(until: number) {
    if (this.closed) return; const ws = Live.open(this.again), give = () => { if (this.closed) return; if (performance.now() < until) setTimeout(() => this.retry(until), 1000); else { this.closed = true; this.stage?.lost("Lost the connection to that game."); } };
    ws.onmessage = (e) => { if (this.closed) { ws.close(); return; } const m = JSON.parse(e.data as string) as Down; if (m.t !== "welcome") { if (m.t === "full") { ws.onclose = null; ws.close(); this.closed = true; this.stage?.lost("That match is over."); } return; } ws.onmessage = (x) => this.hear(JSON.parse(x.data as string) as Down); ws.onclose = (x) => this.dropped(x.code); this.ws = ws; if (!this.ranked) { const s = this.stage; this.id = m.id; this.begin(m); s?.back(); this.onRoom?.(); this.onPoll?.(); return; } this.seat(m.seats); this.panes = m.panes; if (this.stage) this.glaze(this.stage); this.stage?.link(true); };
    ws.onclose = give;
  }
  /** A welcome: the first one when you arrive, and for a private room another each time its match starts. */
  private begin(m: Extract<Down, { t: "welcome" }>) {
    if (this.stage) this.leaveStage(); this.map = m.map; this.grows = this.built = null; this.room = m.room ?? ""; this.vote(m.poll ?? null);
    this.side = m.team; this.roster = m.seats; this.clouds = m.smoke; this.walls = m.walls; this.panes = m.panes; this.next = m.rest ? performance.now() + m.rest * 1000 : 0; this.snaps = []; this.early = []; this.ahead = -Infinity; this.score = [0, 0]; this.clock = 0; this.run = this.ended = null; this.as = m.as ?? null;
    if (m.priv) { this.rules = m.priv.rules; this.owner = m.priv.owner; this.lobby = m.priv.lobby; this.ready = m.priv.ready; this.keeps = m.priv.keeps; }
  }
  private vote(p: Poll | null) { if (p?.played !== this.poll?.played) this.thumbs = { rate: 0, picks: {} }; this.poll = p; }
  /** What you thought of the map just played. */
  rate(v: Thumb) { this.thumbs.rate = v; this.send({ t: "rate", v }); this.onPoll?.(); }
  /** What you think of a map on offer for the next match. */
  pick(map: string, v: Thumb) { this.thumbs.picks[map] = v; this.send({ t: "pick", map, v }); this.onPoll?.(); }
  /** The connection went, for good. */
  get gone() { return this.closed; }
  /** Whether this screen is the owner's, who can change a private room's rules. */
  get owns() { return this.owner === this.id; }
  /** Whether what's played in the room is a run of yours, which goes back in its slot. */
  get keeping() { return this.owns && !!this.keeps?.on && this.berth !== null && this.berth >= 0; }
  /** Asks to change the rules, or to start. The server only listens to the owner, in the lobby. */
  ask(m: Extract<Up, { t: "rules" | "move" | "start" | "keep" }>) { this.send(m); }
  /** The map the room's next match starts on. */
  get starts() { return this.keeps?.wave ? this.keeps.site : startsOn(this.rules!); }
  get enemies() { return this.bots.filter((b) => b.team === 1); }
  /** Seconds until the next round, 0 while one is on. */
  get rest() { return this.closed ? 0 : Math.max(0, (this.next - performance.now()) / 1000); }
  /** Sides as you see them: yours is always 0. */
  mine(team: Team): Team { return team === this.side ? 0 : 1; }
  /** Somebody's side as you see it, yours included. Undefined for somebody who isn't in the room. */
  sideOf(id: number): Team | undefined { if (id === this.id) return 0; const x = this.roster.find((o) => o.id === id); return x && this.mine(x.team); }
  private send(m: Up) { if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }
  /** The match is over and the field is empty, but you're still in the room. */
  leaveStage() { if (this.stage) for (const b of this.bots) this.drop(b); this.bots = []; this.stage = null; this.who = null; this.snaps = []; }
  close() { this.closed = true; this.ws.close(); if (this.stage) for (const b of this.bots) this.drop(b); this.bots = []; }
  /** Puts everyone on the field. */
  enter(stage: Stage, me: Person) { this.who = me; this.stage = stage; this.bots = []; this.seat(this.roster); for (const [x, y, z, age] of this.clouds) stage.smoke(new THREE.Vector3(x, y, z), age); this.clouds = []; for (const [key, x, y, z, yaw, age, gone] of this.walls.splice(0)) stage.wall(key, new THREE.Vector3(x, y, z), yaw, age, gone); this.glaze(stage); for (const m of this.early.splice(0)) this.hear(m); }

  private glaze(s: Stage) { for (const [i, x, y, z, a, b, c] of this.panes.splice(0)) s.pane(i, new THREE.Vector3(x, y, z), new THREE.Vector3(a, b, c), true); }
  private seat(list: Seat[]) {
    this.roster = list; const s = this.stage; if (!s) return; const here = new Map(list.map((x) => [x.id, x]));
    this.bots = this.bots.filter((b) => { if (here.has(b.id)) return true; this.drop(b); return false; });
    for (const x of list) { if (x.id === this.id) { if (this.who) { this.who.kills = x.kills; this.who.assists = x.assists; this.who.deaths = x.deaths; } continue; } let b = this.bots.find((o) => o.id === x.id); if (b) { b.kills = x.kills; b.assists = x.assists; b.deaths = x.deaths; } else { b = new Puppet(x, this.mine(x.team), s.rig(this.mine(x.team)), (p, h) => this.claim(p, h)); const r = this.rules; if (r) b.strike = (h) => strike(r, h.zone, h.weapon, h.damage); this.bots.push(b); } this.arm(b, x.held); this.clothe(b, x.tool); }
  }
  private arm(b: Puppet, h: Held) { if (JSON.stringify(b.held) === JSON.stringify(h) && b.armed) return; b.armed = true; b.wear(h); this.stage!.hooks.arm(b); }
  private clothe(b: Puppet, tool?: Tool) { if (b.tool === tool) return; b.tool = tool; this.stage!.dress(b, tool); }
  /** Takes someone off the field, and hands their body back as it came. */
  private drop(b: Puppet) { this.lost(b); this.stage!.left(b); b.rig.setVisible(false); this.clothe(b); this.stage!.free(b.team, b.rig); }
  private lost(b: Puppet) { if (b.away) { b.away = null; this.stage!.trip(b, null); } }
  private claim(p: Puppet, h: Hit) { if (!h.from.human) return; p.struck = this.t; p.sure = false; this.send({ t: "hit", v: p.id, life: p.life, zone: h.zone, damage: r2(h.damage), gun: h.weapon, p: flat(h.point), n: unit(h.dir), part: partHit(p, h) ?? (onCharge(p, h) ? "charge" : undefined) }); }

  private hear(m: Down) {
    if (m.t === "over") this.next = performance.now() + m.rest * 1000; else if (m.t === "round") this.next = 0;
    if (m.t === "poll") { this.next = performance.now() + m.rest * 1000; this.vote(m.poll); this.onPoll?.(); return; }
    if (m.t === "welcome") { this.begin(m); this.onRoom?.(); this.onPoll?.(); return; }
    if (m.t === "rules") { this.rules = m.rules; this.owner = m.owner; this.ready = m.ready; this.keeps = m.keeps; this.onRoom?.(); return; }
    if (m.t === "kept") { this.onKept?.(m.run); return; }
    if (m.t === "grow") { this.grows = m.map; return; } if (m.t === "site") { this.map = m.map; this.grows = null; return; }
    if (m.t === "lobby") { this.lobby = true; this.next = 0; const s = this.stage; if (s) s.lobby(); this.onRoom?.(); return; }
    if (m.t === "seats" && !this.stage) { this.roster = m.seats; this.onRoom?.(); return; }
    const s = this.stage; if (!s) { this.early.push(m); if (this.early.length > 400) this.early.shift(); return; }
    const by = (id: number) => this.bots.find((b) => b.id === id);
    const who = (id: number) => ({ id, you: id === this.id, name: this.roster.find((x) => x.id === id)?.name ?? "Somebody" });
    if (m.t === "boom") s.zed({ t: "boom", by: by(m.id), at: new THREE.Vector3(...m.p) }); else if (m.t === "armed") { const b = by(m.id); if (b) s.zed({ t: "armed", b }); } else if (m.t === "wave") s.zed(m); else if (m.t === "heap") s.zed({ t: "heap", w: m.w, at: new THREE.Vector3(...m.p) }); else if (m.t === "breached") s.zed({ t: "breached", at: new THREE.Vector3(...m.p) }); else if (m.t === "lull") s.zed(m); else if (m.t === "down" || m.t === "up" || m.t === "bled") s.zed({ t: m.t, ...who(m.id) });
    if (m.t === "work") s.work({ e: m.e, i: m.i, by: m.by }); else if (m.t === "strike" || m.t === "shell") s.work({ e: m.t, at: new THREE.Vector3(...m.p), by: m.by });
    else if (m.t === "defense") s.work({ e: "defense", kind: m.kind, i: m.i, at: new THREE.Vector3(...m.p), by: m.by });
    if (m.t === "snap") { this.score = m.score; this.clock = m.clock; this.run = m.z ?? null; const last = this.snaps.at(-1); this.snaps.push({ at: m.at, horde: m.h !== undefined, b: new Map([...m.b, ...(m.h ? unherd(m.h, last?.b, m.at - (last?.at ?? m.at)) : [])].map((x) => [x[0], x])) }); if (this.snaps.length > 24) this.snaps.shift(); const gap = m.at - this.t; this.ahead = !Number.isFinite(this.ahead) || Math.abs(gap - this.ahead) > 0.5 ? gap : Math.max(gap, this.ahead - 0.002); }
    else if (m.t === "seats") { this.seat(m.seats); this.onRoom?.(); } else if (m.t === "rated") this.rated = m;
    else if (m.t === "shot") { const b = by(m.id); if (b?.alive) { b.recoil = 1; b.manner.fired(m.left); s.round(b, m); } }
    else if (m.t === "act") { const b = by(m.id); if (b?.alive) { b.manner.did(m.a, b.gun, { had: m.had, from: m.from, full: null }); s.did(b, m.a); } }
    else if (m.t === "level") { const x = this.roster.find((q) => q.id === m.id); if (x) x.level = m.n; }
    else if (m.t === "hold") { const x = this.roster.find((q) => q.id === m.id), b = by(m.id); if (x) x.held = m.held; if (b) this.arm(b, m.held); }
    else if (m.t === "wear") { const x = this.roster.find((q) => q.id === m.id), b = by(m.id); if (x) x.tool = m.tool; if (b) this.clothe(b, m.tool); }
    else if (m.t === "fade") { const b = by(m.id); if (b?.alive) { b.away = new Crossing(b.pos, BEHIND); s.trip(b, b.away.trip, "gone"); } }
    else if (m.t === "hook") { const b = by(m.id); if (b?.alive) s.hook(b, new THREE.Vector3(...m.p), m.on); }
    else if (m.t === "unhook") { const b = by(m.id); if (b) s.unhook(b, m.k); }
    else if (m.t === "hurt") { const b = by(m.from); if (b) s.hurt(b, m); }
    else if (m.t === "struck") { const b = by(m.v); if (b?.alive) { b.flinch = 1; s.struck(b, new THREE.Vector3(...m.p), new THREE.Vector3(...m.n), m.head, false); } }
    else if (m.t === "kill") {
      const k = by(m.k), v = by(m.v), name = (b: Puppet | undefined, id: number) => { const x = this.roster.find((q) => q.id === id); return { name: b?.stands ? b.name : x?.name ?? "Someone", team: b?.team ?? (0 as Team), you: id === this.id }; };
      if (k) { k.kills = m.kills; if (shatters(m.gun)) k.manner.broken = true; } else if (m.k === this.id && this.who) this.who.kills = m.kills;
      // a death this screen didn't deal: it falls here as it did there
      if (v) { if (v.alive && v.life === m.life) { v.over = v.life; const point = new THREE.Vector3(...m.p), dir = new THREE.Vector3(...m.n); Bot.prototype.hurt.call(v, { zone: m.head ? "head" : "torso", point, dir, damage: 9999, from: { human: true, pos: k?.pos ?? this.who!.pos } as Person, weapon: m.gun, distance: 0, tags: null! }); s.struck(v, point, dir, m.head, true); } v.sure = true; v.deaths = m.deaths; }
      // the server counted you out over something this screen thought you lived through
      else if (m.v === this.id && k && this.who?.alive && this.t - this.born > 1) s.hurt(k, { t: "hurt", from: m.k, hp: 0, damage: 0, gun: m.gun, head: m.head });
      for (const h of m.help) { const x = by(h.id), me = h.id === this.id && this.who; if (x) { if (h.kill) x.kills = h.n; else x.assists = h.n; } else if (me) { if (h.kill) me.kills = h.n; else me.assists = h.n; } if (me && v) s.helped(v, m.gun, h.kill, h.damage); }
      const at = new THREE.Vector3(...m.p), from = k?.pos ?? (m.k === this.id ? this.who?.pos : undefined); s.kill(name(k, m.k), name(v, m.v), m.gun, m.head, at, new THREE.Vector3(...m.n), from && m.k !== m.v ? from.distanceTo(at) : null);
    }
    else if (m.t === "nade") { by(m.id)?.manner.throws(); s.nade(`${m.id}:${m.n}`, m, by(m.id)); } else if (m.t === "burst") { if (m.n === 0) by(m.id)?.manner.burst(); s.burst(`${m.id}:${m.n}`, m, by(m.id)?.team !== 0, by(m.id)); }
    else if (m.t === "wall") s.wall(`${m.id}:${m.n}`, new THREE.Vector3(...m.p), m.yaw); else if (m.t === "chip") s.chip({ key: m.key, i: m.i, damage: m.damage }); else if (m.t === "pane") s.pane(m.i, new THREE.Vector3(...m.p), new THREE.Vector3(...m.d), false);
    else if (m.t === "cue") { const b = by(m.id); if (b?.alive && m.kind === "pin") b.manner.pulls(); if (b?.alive) s.hooks.cue(b, m.kind, new THREE.Vector3(...m.p)); }
    else if (m.t === "splat") { const b = by(m.id); if (b || m.id === this.id) s.splat(b ?? null, m); }
    else if (m.t === "away") s.away(); else if (m.t === "over") { this.score = m.score; this.ended = m.run ?? null; s.over(); } else if (m.t === "round") s.round0(); else if (m.t === "ping") s.ping(); else if (m.t === "idle") { this.closed = true; this.ws.close(); s.lost("You were away for a while, so your seat went to a bot."); }
  }

  update(dt: number) {
    this.t += dt; const s = this.stage; if (!s || !this.snaps.length) return;
    const now = this.t + this.ahead - BEHIND; while (this.snaps.length > 2 && this.snaps[1]!.at <= now) this.snaps.shift();
    const a = this.snaps[0]!, z = this.snaps[1] ?? a, k = z.at > a.at ? THREE.MathUtils.clamp((now - a.at) / (z.at - a.at), 0, 1) : 1;
    for (const b of this.bots) {
      const q = z.b.get(b.id) ?? (z.horde && !b.real ? gone(b) : undefined), p = a.b.get(b.id) ?? q; if (!p || !q) continue; const [, life, alive, hp] = q;
      if (q[17] && q[17] !== b.breed && alive) { b.breed = q[17]; s.breed(b, ZOMBIES[q[17] - 1] ?? "walker"); }
      if (!b.alive) {
        // back for a new life, or never dead: this screen called a kill the server didn't
        if (alive && (life !== b.over || (!b.sure && this.t - b.struck > 1))) { b.alive = true; b.life = life; b.manner = new Manner(b.real); b.over = -1; b.sure = true; b.hp = hp; b.recoil = b.flinch = 0; b.pos.set(q[4], q[5], q[6]); b.rig.setVisible(true); }
        else { if (b.rig.root.visible) collapse(b, dt, s.world); continue; }
      }
      // gone without a kill: they paused or dropped out
      if (!alive && life === b.life) { b.alive = false; b.over = life; b.sure = true; b.rig.setVisible(false); continue; }
      if (life !== b.life) { b.life = life; b.manner = new Manner(b.real); } if (this.t - b.struck > 0.5) b.hp = hp;
      const jump = Math.hypot(q[4] - p[4], q[5] - p[5], q[6] - p[6]) > (b.away && !b.away.here ? 1.5 : 4) || p[1] !== q[1], u = jump ? 1 : k, mix = (i: 4 | 5 | 6 | 8 | 9 | 10 | 11 | 12 | 13 | 16) => p[i] + (q[i] - p[i]) * u;
      b.pos.set(mix(4), mix(5), mix(6)); b.vel.set(mix(9), mix(10), mix(11)); b.yaw = turn(p[7], q[7], u); b.pitch = mix(8); b.crouch = mix(12); b.prone = mix(16); b.aim = mix(13); const was = b.air; b.air += (q[14] - b.air) * (1 - Math.exp(-14 * dt)); if (!b.real && was > 0.6 && b.air <= 0.6) s.hooks.cue(b, "land", b.pos);
      b.target = q[15] === this.id ? this.who : null; b.seen = !!b.target; if (b.target) b.lastSeen = this.t;
      animate(b, dt, s.hooks.step, s.world); if (b.real) this.busy(b, s);
    }
    s.drift(dt);
    for (const b of this.bots) { const a = b.away; if (!a) continue; const was = a.here; a.step(b.alive ? b.pos : null, dt); if (over(a.trip)) this.lost(b); else s.trip(b, a.trip, a.here && !was ? "here" : undefined); }
  }
  /** Hands that carry on at something heard as it goes, a reload, a bolt or a drink, are told how far they've got. */
  private busy(b: Puppet, s: Stage) { const { act, at } = b.manner, was = act === b.hand && at >= b.handAt ? b.handAt : b.manner.from; if (act !== "idle" && at > was) s.hands(b, act, was, at); b.hand = act; b.handAt = at; }
  scare(at: THREE.Vector3) { this.send({ t: "land", p: flat(at) }); }
  blind() { /* the server blinds its own bots when it hears the bang */ }
  fog() { /* and sees the smoke go up */ }
  stagger() { /* and shoves them about */ }
  heard() { /* the server hears it too, from the shot itself */ }
  did(_: Person, a: Deed, s: Start) { this.send({ t: "act", a, had: s.had, from: s.from }); }
  hold(held: Held) { this.send({ t: "hold", held }); }
  /** Says what level you are now. */
  level(n: number) { this.q.lv = String(n); this.send({ t: "lv", n }); }
  /** What somebody says their level is, or 0 for a bot or somebody who doesn't. */
  levelOf(id: number) { return this.roster.find((x) => x.id === id)?.level ?? 0; }
  wear(tool: Tool) { this.send({ t: "wear", tool }); }
  dropDecoy(_: Person, p: THREE.Vector3) { this.send({ t: "decoy", p: flat(p) }); }

  /** Where you are, at most thirty times a second. */
  me(p: { pos: THREE.Vector3; vel: THREE.Vector3; yaw: number; pitch: number; tall: number; aim: number; air: boolean; notice: number }) { if (this.t - this.sent < 1 / 31) return; this.sent = this.t; this.send({ t: "me", p: flat(p.pos), v: flat(p.vel), yaw: r3(p.yaw), pitch: r3(p.pitch), tall: r2(p.tall), aim: r2(p.aim), air: p.air, notice: r2(p.notice) }); }
  /** You are dead and still at it, so your seat should wait for you. */
  here() { if (this.t - this.said < 10) return; this.said = this.t; this.send({ t: "here" }); }
  spawn(p: THREE.Vector3) { this.born = this.t; this.send({ t: "spawn", p: flat(p) }); }
  fade() { this.send({ t: "fade" }); }
  /** Your hook bit something there. */
  hook(to: THREE.Vector3, on: number) { this.send({ t: "hook", p: flat(to), on }); }
  /** You let go of the rope with `k` of a full throw left in it. */
  unhook(k: number) { this.send({ t: "unhook", k: r2(k) }); }
  /** Your legs or your power did something, which everybody else hears about if it's worth it. */
  cue(e: MoveEvent | "pulse") { const kind = cueOf(e); if (kind) this.send({ t: "cue", kind }); }
  /** Your hand goes on whoever is down beside you, or comes off. */
  lift(on: boolean) { this.send({ t: "lift", on }); }
  build(i: number, level: number, what: Job["what"]) { this.send({ t: "build", i, level, what }); }
  sit(i: number, on: boolean) { this.send({ t: "sit", i, on }); }
  /** The place the run goes to next is ready here. */
  raised(map: string) { this.built = map; this.send({ t: "raised", map }); }
  bench(i: number) { this.send({ t: "bench", i }); }
  buy(i: number, item: string) { this.send({ t: "buy", i, item }); }
  callDown(p: THREE.Vector3) { this.send({ t: "call", p: [r2(p.x), r2(p.y), r2(p.z)] }); }
  /** Gives up this life for a new one. */
  respawn() { this.send({ t: "respawn" }); }
  leaveField() { this.send({ t: "away" }); }
  shot(o: THREE.Vector3, d: THREE.Vector3, r: { id: string; velocity: number; drop: number; suppressed?: boolean }, left: number) { this.send({ t: "shot", o: flat(o), d: unit(d), speed: r.velocity, w: r.id, left, drop: r.drop, quiet: !!r.suppressed }); }
  splat(w: string, p: THREE.Vector3, n: THREE.Vector3, on: number) { this.send({ t: "splat", w, p: flat(p), n: unit(n), on }); }
  ouch(h: Hit, dead: boolean) { this.send({ t: "ouch", from: h.from.id, damage: r2(h.damage), gun: h.weapon, head: h.zone === "head", dead }); }
  nade(n: number, kind: Extract<Up, { t: "nade" }>["kind"], p: THREE.Vector3, v: THREE.Vector3) { this.send({ t: "nade", n, kind, p: flat(p), v: flat(v) }); }
  wall(n: number, at: THREE.Vector3, yaw: number) { this.send({ t: "wall", n, p: flat(at), yaw }); }
  chip(c: Chip) { this.send({ t: "chip", ...c }); }
  /** You broke a pane. Gives back where and how as everybody else will hear it, so it breaks the same way here. */
  pane(i: number, p: THREE.Vector3, push: THREE.Vector3): [p: THREE.Vector3, push: THREE.Vector3] { const at = unit(p), d = unit(push); this.send({ t: "pane", i, p: at, d }); return [new THREE.Vector3(...at), new THREE.Vector3(...d)]; }
  burst(n: number, kind: Extract<Up, { t: "burst" }>["kind"], p: THREE.Vector3, cooked: number) { this.send({ t: "burst", n, kind, p: flat(p), cooked: r2(cooked) }); }
}
