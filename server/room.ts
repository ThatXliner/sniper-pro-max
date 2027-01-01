import * as THREE from "three";
import type { Collision } from "../src/engine/world";
import type { Hit, Person } from "../src/game/actor";
import { Credit } from "../src/game/credit";
import { cleanLevel } from "../src/game/level";
import { Bot, Squad } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, FINAL, LOBBY, HEAL, MOUNTED, NADES, RIFLES, earshot, healed, seasoned, typicalLevel, weaponOf, type Difficulty, type Held, type NadeId, type Tool } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import type { Nav } from "../src/game/nav";
import { blown, nearest, type Sheet } from "../src/game/panes";
import { soonest } from "../src/game/respawn";
import { Rig, type Zone } from "../src/game/rig";
import { Smoke } from "../src/game/smoke";
import { blinds, caught, SHOVE, thrower } from "../src/game/throws";
import { FALL, WALL, Walls, owner } from "../src/game/wall";
import { pack, standOf } from "../src/game/giants";
import { AGAIN, BREAK, EVERY, GRACE, herd, IDLE, MOST, QUIET, most, RULES, r2, r3, settled, type Body, type Down, type Keeping, type Kind, type Run, type Seat, type Team, type Up, type V } from "../src/net/protocol";
import { LIVE, botsFor, startsOn, fresh, mend, playable, strike, type Rules } from "../src/net/rules";
import { BETWEEN, stepAt } from "../src/net/poll";
import { Lull, settledAt, wanted } from "../src/game/settle";
import { BREEDS, Downs, Horde, REVIVE, ZOMBIES, baseOf } from "../src/game/zombies";
import { MINE, readRun, type Saved } from "../src/game/runs";
import { Works, flagOf, skyward, type Job, type Kept } from "../src/game/works";
import { cardOf } from "../src/world/catalogue";
import type { MapDef } from "../src/world/kit";
import type { Rated } from "../src/net/glicko";
import { Ledger, judge, record } from "./verify";
import { Ballots, type Closed, type Rotation } from "./rotation";

/** Somebody's number in a save, from what they're known by. Their number in a room is new every time they come in, and nobody else's computer should hold the rest. */
const tagOf = (known: string) => parseInt(new Bun.CryptoHasher("sha256").update(known).digest("hex").slice(0, 12), 16);

/** A map as the server needs it. Shared by every room that plays on it. */
export interface Ground { def: MapDef; collision: Collision; nav: Nav; soldier: THREE.Object3D; /** glass that can be broken */ panes?: readonly Sheet[] }
const vec = (v: V) => new THREE.Vector3(...v), flat = (v: THREE.Vector3): V => [r2(v.x), r2(v.y), r2(v.z)], unit = (v: THREE.Vector3): V => [r3(v.x), r3(v.y), r3(v.z)];
/** Metres a splat may be from where its shot could have got to, for a slow line. */
const STRAY = 6;
/** Seconds of quiet left when a run stops waiting for the screens that can't show the next map yet. */
const SLOW = 5;
/** Seconds without a word before someone counts as away. */
const SILENT = 3;
/** Seconds a run waits for whoever it belongs to when their connection drops. Their screen tries for eighteen. */
const AWAIT = 20;
/** Seconds for both to turn up at the start of a ranked match. */
const ARRIVE = 60;
/** Metres a spawn may be from one of the map's own. */
const SPOT = 2.5;
/** Settles a ranked match in the ratings, once however often it's asked. */
export type Rate = (winner: number, loser: number) => { winner: Rated; loser: Rated };
/** What a public room needs to go from one map to the next by a vote between matches. */
export interface Loop { /** the number people see */ id: string; grounds: (map: string) => Promise<Ground>; rotation: Rotation; /** keeps a finished vote */ save: (c: Closed) => void }
/** Seconds between telling everyone how a vote stands, however fast the votes come. */
const TALLY = 0.25;

/** The most one message may take off a wall: a whole part, which a grenade beside it does. */
const DENT = WALL.hp;

/** Seconds back that something a player did may have broken a pane, and how many panes one of them can break in a second. */
const FLY = 3, PANES = 6;
/** How hard each grenade pushes glass right beside it, as on the screens. */
const PUSH: Record<NadeId, number> = { frag: 0.45, impact: 0.35, stun: 0.15, smoke: 0 };

/** Cues somebody may send at once, and in each second after that however long they keep at it: a flat-out run off a wall and down into a slide makes about five. */
export const CUES = 8;

/** Joints for aiming and hit tests, with nobody to look at them. */
export class Bones extends Rig { constructor(src: THREE.Object3D) { super(src); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }

/** A person in a room. Where they are is their word; whether they live is the room's. */
export class Guest implements Person {
  readonly human = true; /** the last map their screen said it had ready for a run to go to */ raised = ""; /** on the floor in a zombies run, waiting for a hand up */ down = false; /** bled out, and out of this run */ out = false; /** what they're known by if they leave and come back: their account, and their browser */ me: readonly string[] = []; level = 0; /** the level their rank is worth, or null if they have none. The bots go by this before `level` */ rank: number | null = null; alive = false; hp = 100; kills = 0; deaths = 0; heads = 0; assists = 0; readonly credit = new Credit(); life = 0; notice = 0; decoy: Person["decoy"] = null;
  pos = new THREE.Vector3(); vel = new THREE.Vector3(); yaw = 0; pitch = 0; tall = 1.78; aim = 0; air = false; heard = 0; /** when they last stood on the field */ played = 0; hitAt = -9; /** when somebody last killed them in this match */ diedAt = -Infinity; /** they paused in the middle of a life, which they may still give up */ paused = false; /** when they raised their last two walls, the older first */ walled: [number, number] = [-9, -9]; /** when they were last told to come back */ told = -9; /** what they've thrown that hasn't landed yet */ thrown: { w: string; at: number; o: THREE.Vector3 }[] = []; /** shots and blasts of theirs that could still break a pane, and when they last broke some */ sent: { at: number; o: V; d: V }[] = []; blasts: { at: number; p: V; kind: NadeId }[] = []; broke: number[] = []; held: Held = { id: RIFLES[0]!.id, parts: {}, paint: RIFLES[0]!.paint }; /** whose clothes they have on, once they've said */ tool?: Tool;
  /** what this room makes of a hit on them */ strike: (h: Hit) => number = (h) => h.damage;
  /** cues they may still send, and when that was worked out */ private cues = CUES; private cued = 0;
  /** Whether a cue of theirs goes out now, or they've sent more than any pair of legs could. */
  cue(now: number) { this.cues = Math.min(CUES, this.cues + (now - this.cued) * CUES); this.cued = now; if (this.cues < 1) return false; this.cues--; return true; }
  /** whose account they play for, in a ranked match */ user = 0; /** when they dropped out, if they have */ gone: number | null = null; readonly ledger = new Ledger();
  constructor(readonly id: number, readonly name: string, public team: Team, public send: (m: Down) => void) {}
  eye(o: THREE.Vector3) { return o.set(this.pos.x, this.pos.y + this.tall - 0.16, this.pos.z); }
  head(o: THREE.Vector3) { return this.eye(o); }
  chest(o: THREE.Vector3) { return o.set(this.pos.x, this.pos.y + this.tall * 0.66, this.pos.z); }
  /** Rounds are tested on the screen of whoever they're aimed at, never here. */
  trace() { return null; }
  hurt(h: Hit) { if (!this.alive) return false; const dealt = this.strike(h); this.hp -= dealt; this.credit.hurt(this, h.from, dealt, h.weapon); if (this.hp > 0) return false; this.alive = false; this.deaths++; return true; }
}

export class Room {
  people: Guest[] = []; squad!: Squad; /** the zombies, when that's what the room is playing. The squad is empty then */ horde: Horde | null = null; private downs = new Downs(); /** who left in the middle of this run, by what they're known by, and how they were */ private left = new Map<string, { out: boolean; hp: number }>(); /** what they've built, beside the horde */ works: Works | null = null; score: [number, number] = [0, 0]; clock = 0; /** seconds of the break left, 0 while playing */ rest = 0;
  /** what the owner of a private room has set, or what an open one always is */ rules: Rules; /** who holds a private room's rules: whoever has been in it longest */ owner: Guest | null = null; /** a private room's people are in the lobby, not a match */ lobby: boolean;
  private bullets!: Bullets; private smoke!: Smoke; private walls!: Walls; /** the map and this room's walls on it */ private world!: Collision; /** panes that have gone since the round began, where each was hit and which way */ private panes = new Map<number, [V, V]>(); /** seconds this room has run */ now = 0; private ticks = 0; /** seconds since anyone fired */ private quiet = 0; private nextId = 1000; /** the two who play a ranked match, and what settles it */ private match: { users: [number, number]; rate: Rate; born: number } | null = null; /** both have arrived and it has begun */ private begun = false; /** it has been settled */ done = false; /** a map for the lobby is being built */ private laying = false; /** the map a run goes to next, and what the server needs of it once it's built */ private grows: { map: string; ground: Ground | null } | null = null; private quietly = new Lull();
  /** whether the next run is saved and what it goes on from, as the owner has it */ private plan: { on: boolean; run: Saved | null } | null = null; /** whose run is being played, what they're known by if they drop out and come back, and when they dropped out if they have */ private keeper: { g: Guest; me: readonly string[]; gone: number | null } | null = null;
  /** a public room's say on the maps, between matches */ private ballots: Ballots | null = null; /** the map the vote picked, once it's built */ private coming: Ground | null = null; /** when everyone was last told how the vote stands */ private tallied = 0;
  /** the map that's laid out. Only a new private room has none, until its first one is built */ private laid: Ground | null;
  /** There is one whenever a match is on. */
  get ground() { return this.laid!; }
  set ground(g: Ground) { this.laid = g; }
  /** `grounds` makes it private: a lobby where the owner picks the map and the rules, and starts the match. It can open on just the name of a map, which is built while people come in. */
  constructor(readonly key: string, on: Ground | string, difficulty: Difficulty = "normal", readonly kind: Kind = "live", private grounds?: (map: string) => Promise<Ground>, readonly loop?: Loop, private botLevels?: readonly [Difficulty, Difficulty]) {
    this.laid = typeof on === "string" ? null : on; const map = typeof on === "string" ? on : on.def.id;
    const k = RULES[kind], side = { seats: k.seats, bots: kind !== "ranked" || !!botLevels };
    this.rules = grounds ? fresh(map, difficulty) : { ...structuredClone(LIVE), map, skill: difficulty, sides: [{ ...side }, { ...side }], goal: k.goal, limit: k.limit };
    this.lobby = !!grounds; if (!this.lobby) this.arena(); loop?.rotation.play(map);
  }
  /** An offline bot duel with the ranked room's scoring and clock. */
  static botMatch(ground: Ground, levels: readonly [Difficulty, Difficulty]) {
    return new Room("bot-match", ground, "normal", "ranked", undefined, undefined, levels);
  }
  /** Builds the map's world and everybody in it who isn't a person, from the rules as they stand. */
  private arena() {
    const { def, nav, soldier } = this.ground, collision = this.world = this.ground.collision.apart(), still = { impact() {}, trail() {} } as unknown as Fx;
    this.panes.clear(); this.walls = new Walls(collision, undefined, (key) => this.people.find((p) => p.id === owner(key))?.team); this.smoke = new Smoke(collision, Array.from({ length: 6 }, () => new THREE.Vector4()));
    this.bullets = new Bullets(collision, still, () => this.bots, () => new THREE.Vector3(0, -999, 0), {
      onHit: (b, v, zone, p, killed) => { const n = new THREE.Vector3().subVectors(p, b.from.pos).normalize(); if (killed) this.kill(b.from as Bot, v as Bot, b.gun.name, zone === "head", p, n); else this.struck(v as Bot, p, n, zone === "head"); },
      onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, onBlock: (b, damage) => { const c = this.walls.hurt(b, damage); if (c) this.tell({ t: "chip", ...c }); },
      panes: { list: this.ground.panes ?? [], onPane: (c, dir, hard) => this.smash(c.i, c.point, dir.clone().multiplyScalar(hard)) },
    });
    const levels = this.botLevels;
    this.squad = new Squad(def, collision, nav, levels ? [DIFFICULTY[levels[0]], DIFFICULTY[levels[1]]] : this.skill, () => this.people, this.bullets, {
      shot: (b, round) => { this.quiet = 0; this.tell({ t: "shot", id: b.id, o: flat(round.origin), d: unit(round.dir), speed: r2(round.speed), drop: b.gun.drop, w: b.gun.id, left: b.mag, ...(b.gun.suppressed ? { quiet: true } : {}) }); },
      arm: (b) => this.tell({ t: "hold", id: b.id, held: b.held }),
      nade: (b, n, kind, p, v) => this.tell({ t: "nade", id: b.id, n, kind, p: flat(p), v: flat(v) }),
      burst: (b, n, kind, at, damage) => { this.tell({ t: "burst", id: b.id, n, kind, p: flat(at), cooked: 0, damage }); if (kind === "smoke") this.smoke.add(at); else { for (const c of this.walls.blast(at, (m) => damage * Math.max(0, 1 - m / NADES[kind].radius))) this.tell({ t: "chip", ...c }); const from = at.clone().setY(at.y + 0.3); for (const b of blown(this.ground.panes ?? [], at, PUSH[kind], NADES[kind].radius * 1.4, (p) => this.world.clear(from, p))) this.smash(b.i, b.point, b.push); } },
      hit: (b, v, killed, at) => { const n = new THREE.Vector3().subVectors(at, b.pos).normalize(); if (killed) this.kill(b, v, NADES.frag.name, false, at, n); else this.struck(v, at, n, false); },
      // a dive goes out as the jump it starts with. Screens work out landings for themselves
      cue: (b, kind, at) => { if (kind !== "land" && kind !== "mantle") this.tell({ t: "cue", id: b.id, kind: kind === "dive" ? "jump" : kind, p: flat(at) }); },
      step() {}, smoked: (a, b) => this.smoke.blocks(a, b),
    }, () => new Bones(soldier), [botsFor(this.rules, 0, this.count(0)), botsFor(this.rules, 1, this.count(1))], levels ? "nobody" : "both sides", this.open ? LOBBY.map(({ level, share }) => ({ skill: DIFFICULTY[level], share })) : []);
    this.squad.rule(this.rules); this.horde = this.works = this.grows = null; this.downs.clear(); this.left.clear(); const base = this.rules.game === "zombies" ? baseOf(def.id) : undefined; if (!base) return;
    this.horde = new Horde(base, collision, nav, () => this.people.filter((p) => p.alive), () => new Bones(soldier), {
      boom: (at, _breed, by) => this.tell({ t: "boom", id: by.id, p: flat(at) }), armed: (z) => this.tell({ t: "armed", id: z.id }), wave: (n) => this.tell({ t: "wave", n }), lull: (rest) => { this.tell({ t: "lull", rest }); this.keep(); }, ward() {}, step() {}, came() {}, over: (at) => this.tell({ t: "breached", p: flat(at) }), heaped: (w, at) => this.tell({ t: "heap", w, p: flat(at) }),
      fell: (z, at, dir, by, weapon) => this.kill(by instanceof Guest ? by : z, z, weapon, false, at, dir), paid: (z, kind, by, soft, called) => this.works?.earn(kind, BREEDS[kind].hp, by, soft, by.team === 1, called),
      mauled: (z, who, h, dead) => { const g = who as Guest; g.hitAt = this.now; this.downs.jolt(g.id); g.send({ t: "hurt", from: z.id, hp: Math.max(0, r2(g.hp)), damage: r2(h.damage), gun: h.weapon, head: false }); if (dead) this.kill(z, g, h.weapon, false, h.point, h.dir); else this.struck(g, h.point, h.dir, false, g); },
    }, Math.random, false);
    this.works = new Works(base, this.horde.wards, this.horde, (e) => {
      if (e.e === "defense") this.tell({ t: "defense", kind: e.kind, i: e.i, p: flat(e.at), by: e.by });
      else if (e.e === "strike" || e.e === "shell") this.tell({ t: e.e, p: flat(e.at), by: e.by });
      else this.tell({ t: "work", ...e });
      if (e.e === "built" || e.e === "upgraded" || e.e === "repaired") this.keep();
    }, skyward(collision));
  }
  /** Everybody on the field who isn't a person: the zombies in a run of them, or the bots. */
  private get bots(): Bot[] { return this.horde?.bots ?? this.squad.bots; }
  /** How good the room's bots are: its own level, grown as far as the people in it have. */
  private get skill() { return seasoned(DIFFICULTY[this.rules.skill], typicalLevel(this.people.map((p) => p.rank ?? p.level))); }
  /** Somebody came, went or got better, so the bots keep up. */
  private reseason() { if (!this.lobby && !this.botLevels) this.squad.season(this.skill); }
  /** Seats nobody has yet on this team. */
  private free(team: Team) { if (this.rules.game === "zombies" && team) return 0; return this.rules.sides[team].seats - this.count(team); }
  get full() { return this.free(0) <= 0 && this.free(1) <= 0; }
  /** The map the rules ask for is the one that's laid out. In a lobby it takes a moment after the owner picks another. */
  get ready() { return this.laid?.def.id === this.starts; }
  /** The map the next match starts on: where a saved run left off, or what the rules say. */
  private get starts() { return this.rules.game === "zombies" && this.plan?.on && this.plan.run ? this.plan.run.site : startsOn(this.rules); }
  /** What the lobby is told of the save. */
  private get keeps(): Keeping | null { const p = this.plan, r = p?.on ? p.run : null; return p && { on: p.on, site: r?.site ?? "", wave: r?.wave ?? 0, money: Math.round(r?.works.money ?? 0), raised: r ? flagOf(r.works) : 0 }; }
  /** Whether it plays on a map, or is about to. */
  on(map: string) { return [this.laid?.def.id, this.starts, this.grows?.map, this.rules.map].includes(map); }
  get ranked() { return this.kind === "ranked"; }
  /** A public room's number, or "" for any other. */
  get id() { return this.loop?.id ?? ""; }
  /** Open to anyone: its bots are a lobby of Normal players with a few sweats, not one level. */
  get open() { return this.kind === "live" && !this.grounds; }
  /** How many people a restart would cost something. In the last seconds of a public break the votes are in and the next match hasn't begun, so nobody would lose a thing: they come straight back to the map they picked. */
  get busy() { return this.done || (this.ballots && stepAt(this.rest) === "next") ? 0 : this.people.length; }
  /** Nobody is coming and nobody is left, so the room can go. */
  get dead() { return this.ranked && !this.people.length && (this.done || !this.match || this.now - this.match.born > ARRIVE); }
  /** Sets a ranked match for these two accounts, to be settled by `rate`. Nobody else gets in. */
  reserve(users: [number, number], rate: Rate) { this.match = { users, rate, born: this.now }; }
  /** Somebody's account takes its seat in a ranked match, or comes back to it. Null for anyone it isn't for. */
  arrive(user: number, name: string, send: (m: Down) => void, level = 0): Guest | null {
    const m = this.match, i = m ? m.users.indexOf(user) : -1; if (!m || i < 0 || this.done) return null;
    const was = this.people.find((p) => p.user === user);
    if (was) { was.send = send; was.gone = null; was.heard = this.now; this.welcome(was); this.tell({ t: "seats", seats: this.seats() }, was); this.recall(was); return was; }
    const g = this.join(name, send, i as Team, level); g.user = user; return g;
  }
  private tell(m: Down, but?: Guest) { for (const p of this.people) if (p !== but) p.send(m); }
  private seats(): Seat[] { return [...this.people, ...(this.lobby ? [] : this.bots)].map((a) => ({ id: a.id, name: a.name, team: a.team, real: a.human, kills: a.kills, assists: a.assists, deaths: a.deaths, held: a.held, ...(a instanceof Guest && a.level ? { level: a.level } : {}), ...(a instanceof Guest && a.tool ? { tool: a.tool } : {}) })); }
  private count(team: Team) { return this.people.filter((p) => p.team === team).length; }
  /** Gives a team as many bots as its empty seats and its rules call for. */
  private fill(team: Team) {
    if (this.lobby) return; const want = botsFor(this.rules, team, this.count(team)); let have = this.bots.filter((b) => b.team === team).length;
    while (have > want && this.squad.drop(team)) have--; while (have < want) { this.squad.add(team); have++; }
  }

  join(name: string, send: (m: Down) => void, want?: Team, level = 0, rank: number | null = null, me: readonly string[] = []): Guest {
    const a = this.count(0), b = this.count(1), open = [this.free(0) > 0, this.free(1) > 0], even: Team = open[0] && (!open[1] || a <= b) ? 0 : 1, team = this.horde ? 0 : want !== undefined && open[want] ? want : even;
    const taken = new Set(this.seats().map((s) => s.name)); let n = name || "Guest"; for (let i = 2; taken.has(n); i++) n = `${name || "Guest"} ${i}`;
    const g = new Guest(this.nextId++, n, team, send); g.strike = (h) => strike(this.rules, h.zone, h.weapon, h.damage); g.level = cleanLevel(level); g.rank = rank; g.heard = g.played = this.now; g.me = me; this.people.push(g); const k = this.keeper, home = !!k && k.gone !== null && me.some((x) => k.me.includes(x)); if (home) { /* whoever the run belongs to is back, and it's their room again */ Object.assign(k, { g, gone: null }); this.owner = g; this.plan = { on: true, run: null }; } this.owner ??= g; const was = this.horde && me.map((k) => this.left.get(k)).find((w) => w); if (was) { g.hp = was.hp; if (was.out) { g.out = true; this.downs.gone.add(g.id); } } this.claim(g); this.reseason(); this.fill(team);
    this.welcome(g); if (home) this.post(); if (this.grows) g.send({ t: "grow", map: this.grows.map }); this.tell({ t: "seats", seats: this.seats() }, g); if (this.lobby && !this.ready) void this.lay();
    if (this.ranked && this.full && !this.begun) { this.begun = true; this.fresh(); }
    return g;
  }
  private hello(g: Guest): Down { return { t: "welcome", id: g.id, ...(this.horde && (g.out || g.hp < 100) ? { as: { out: g.out, hp: r2(g.hp) } } : {}), team: g.team, seats: this.seats(), smoke: this.lobby ? [] : this.smoke.clouds.map((c) => [...flat(c.at), r2(c.t)]), walls: this.lobby ? [] : this.walls.list.map((w) => [w.key, ...flat(w.plan.at), w.plan.yaw, r2(w.t), this.walls.gone(w)]), panes: this.lobby ? [] : [...this.panes].map(([i, [p, d]]) => [i, ...p, ...d]), rest: r2(this.rest === Infinity ? 0 : this.rest), map: this.laid?.def.id ?? this.starts, ...(this.loop ? { room: this.loop.id } : {}), ...(this.ballots ? { poll: this.ballots.poll } : {}), ...(this.grounds ? { priv: { rules: this.rules, owner: this.owner!.id, lobby: this.lobby, ready: this.ready, keeps: this.keeps } } : {}) }; }
  private welcome(g: Guest) { g.send(this.hello(g)); }
  /** @param dropped only their connection went, so they may be back */
  leave(g: Guest, dropped = false) {
    const i = this.people.indexOf(g); if (i < 0) return;
    // somebody in a ranked match who drops out keeps their seat for a while
    if (this.match && !this.done) { g.gone = this.now; g.send = () => {}; this.away(g); return; }
    // a run is one life, so going out of the door isn't a way to get another: whoever is down or out when they leave is out when they come back
    if (this.horde && !this.lobby) for (const k of g.me) this.left.set(k, { out: g.out || g.down, hp: g.hp });
    const k = this.keeper?.g === g ? this.keeper : null; if (k) k.gone = this.now; if (this.works && g.me[0]) this.pass(g.id, tagOf(g.me[0]));
    this.people.splice(i, 1); this.reseason(); this.ballots?.drop(g.id); if (!this.lobby) for (const b of this.bots) if (b.target === g) { b.target = null; b.seen = false; } this.fill(g.team); this.tell({ t: "seats", seats: this.seats() });
    if (g === this.owner) { this.owner = this.people[0] ?? null; /* the next owner has a save of their own */ this.plan = null; if (this.grounds) { this.post(); if (this.lobby && !this.ready) void this.lay(); } }
    if (k && !dropped) this.stop(g.name);
  }
  /** Tells everyone how a private room stands. */
  private post() { if (this.owner) this.tell({ t: "rules", rules: this.rules, owner: this.owner.id, ready: this.ready, keeps: this.keeps }); }
  /** Gets the map the owner has picked, one at a time however many they go through. The old one stays until the new one is there, and is picked again if it never is. A new room with no old one goes to the usual map, and if that fails too it waits for another pick. */
  private async lay() {
    if (this.laying) return; this.laying = true;
    while (!this.ready && this.people.length) { const map = this.starts; try { const g = await this.grounds!(map); if (this.starts === map) this.ground = g; } catch (e) { console.error(map, e); if (this.starts !== map) continue; const back = this.laid?.def.id ?? LIVE.map; if (back === map) break; this.rules = { ...this.rules, game: "match", map: back }; } }
    this.laying = false; this.post();
  }
  /** What the owner asks of a lobby: other rules, somebody on the other team, or the match to begin. Nobody else's word counts, and not while a match is on. */
  private manage(g: Guest, m: Extract<Up, { t: "rules" | "move" | "start" | "keep" }>) {
    if (!this.grounds || g !== this.owner || !this.lobby || (m.t === "keep" && this.rules.game !== "zombies")) return;
    if (m.t === "rules") { const next = mend(this.rules, m.p, { known: (id) => !!cardOf(id), held: [this.count(0), this.count(1)] }); if (JSON.stringify(next) !== JSON.stringify(this.rules)) { const other = next.game !== this.rules.game; this.rules = next; if (other) { this.people.forEach((p, i) => (p.team = next.game === "zombies" || i % 2 === 0 ? 0 : 1)); this.tell({ t: "seats", seats: this.seats() }); } this.post(); if (!this.ready) void this.lay(); } }
    else if (m.t === "keep") { this.plan = { on: m.on, run: m.run }; this.post(); if (!this.ready) void this.lay(); }
    else if (m.t === "move") { const who = this.people.find((p) => p.id === m.id), team = m.team === 1 ? 1 : 0; if (who && who.team !== team && this.free(team) > 0) { who.team = team; this.tell({ t: "seats", seats: this.seats() }); } }
    else this.start();
  }
  /** Lays out the map the room has picked, puts bots in the empty seats, and welcomes everyone to it. */
  private start() {
    if (!this.lobby || !this.people.length || !playable(this.rules) || !this.ready) return; this.lobby = false; this.score = [0, 0]; this.clock = this.quiet = this.rest = 0; this.arena();
    for (const g of this.people) { g.kills = g.assists = g.deaths = g.heads = 0; g.alive = g.paused = g.down = g.out = false; g.diedAt = -Infinity; g.hp = 100; g.heard = g.played = this.now; g.thrown = []; g.decoy = null; }
    this.keeper = this.horde && this.plan?.on ? { g: this.owner!, me: this.owner!.me, gone: null } : null; const run = this.keeper && this.plan!.run; if (run) { this.horde!.resume(run.wave, run.clock, run.killed, run.giants); this.works!.restore(run.works); this.pass(MINE, this.owner!.id); for (const g of this.people) this.claim(g); this.owner!.kills = run.score.kills; this.owner!.heads = run.score.heads; }
    for (const g of this.people) this.welcome(g);
  }
  /** Hands what one number has bought at the armory to another. */
  private pass(from: number, to: number) { const w = this.works, g = w?.gear.get(from); if (g) { w!.gear.delete(from); w!.gear.set(to, g); } }
  /** Gives somebody back what they bought in this run before they left it, or before it was put down. */
  private claim(g: Guest) { for (const k of g.me) this.pass(tagOf(k), g.id); }
  /** Sends the run as it stands to whoever keeps it, in the quiet between waves. The middle of a wave is never kept: that goes back to how things were before it. */
  private keep() {
    const h = this.horde, w = this.works, k = this.keeper; if (!k || k.gone !== null || !h?.wave || !w || this.rest || h.phase.at !== "rest") return;
    k.g.send({ t: "kept", run: readRun({ site: this.ground.def.id, wave: h.wave, clock: h.clock, killed: h.killed, giants: h.keptGiants, works: { ...w.kept, gear: (w.kept.gear ?? []).flatMap(([id, grade, parts]): NonNullable<Kept["gear"]> => { const g = this.people.find((p) => p.id === id); return !g ? [[id, grade, parts]] : g === k.g ? [[MINE, grade, parts]] : g.me[0] ? [[tagOf(g.me[0]), grade, parts]] : []; }) }, score: { kills: k.g.kills, heads: k.g.heads, shots: 0, hits: 0, longest: 0 }, at: Date.now() })! });
  }
  /** The match is over and the break has run out: everyone goes back to deciding what the next one is. */
  private toLobby() { this.horde?.close(); this.horde = this.works = null; this.lobby = true; this.rest = 0; this.bullets.clear(); for (const g of this.people) g.alive = false; this.tell({ t: "lobby" }); this.tell({ t: "seats", seats: this.seats() }); /* a run ends somewhere else than the next one begins */ if (!this.ready) { this.post(); void this.lay(); } }
  /** Everything back to nothing. */
  private settle() {
    if (this.horde) return;
    if (this.rest || !settled(this.rules, ...this.score, this.clock)) return;
    if (this.botLevels) { this.done = true; this.rest = Infinity; this.bullets.clear(); return; }
    if (this.ranked) { this.conclude(this.match!.users[this.score[0] > this.score[1] ? 0 : 1], "score"); return; }
    this.rest = this.loop ? BETWEEN : BREAK; this.bullets.clear(); this.tell({ t: "over", score: this.score, rest: this.rest }); this.tell({ t: "seats", seats: this.seats() }); for (const g of this.people) g.alive = false;
    if (this.loop) { this.ballots = new Ballots(this.ground.def.id); this.coming = null; this.vote(); }
  }
  private begin() { this.panes.clear(); this.rest = this.clock = this.quiet = 0; this.score = [0, 0]; for (const a of [...this.people, ...this.bots]) a.kills = a.assists = a.deaths = 0; for (const g of this.people) { g.diedAt = -Infinity; g.paused = false; } this.tell({ t: "round" }); this.tell({ t: "seats", seats: this.seats() }); }
  /** A ranked match is over, and `winner`, an account, took it. The rating moves, each player is told what it did, and nothing more is played. */
  private conclude(winner: number, why: "score" | "forfeit") {
    const m = this.match!, loser = m.users.find((u) => u !== winner)!, out = m.rate(winner, loser); this.done = true; this.rest = Infinity; this.bullets.clear();
    for (const g of this.people) { const won = g.user === winner, o = won ? out.winner : out.loser; g.send({ t: "rated", won, change: o.change, r: o.r, rd: o.rd, wins: o.wins, losses: o.losses, why }); }
    this.tell({ t: "over", score: this.score, rest: 0 }); for (const g of this.people) g.alive = false;
    // somebody who dropped out has nobody to leave from
    this.people = this.people.filter((g) => g.gone === null);
  }
  /** Tells everyone how the vote stands. */
  private vote() { const b = this.ballots; if (!b) return; b.dirty = false; this.tallied = this.now; this.tell({ t: "poll", poll: b.poll, rest: r2(this.rest) }); }
  /** Somebody's thumb on the map just played, until the vote on the next one closes, or on a map on offer while that vote is open. */
  private ballot(g: Guest, m: Extract<Up, { t: "rate" | "pick" }>) {
    const b = this.ballots; if (!b || stepAt(this.rest) === "next") return;
    if (m.t === "rate") b.rate(g.id, m.v); else b.pick(g.id, m.map, m.v);
  }
  /** A public room's break: the results, then the vote, then a countdown on the map it picked, which waits for that map to be built. */
  private between(dt: number) {
    const b = this.ballots!, was = stepAt(this.rest); this.rest = Math.max(this.rest - dt, this.coming ? 0 : 1e-3); const now = stepAt(this.rest);
    if (was === "results" && now !== "results") { b.offered = this.loop!.rotation.offer(); this.vote(); }
    else if (was === "vote" && now === "next") { this.close(b); this.vote(); }
    else if (b.dirty && this.now - this.tallied >= TALLY) this.vote();
    if (this.rest <= 0) this.restart();
  }
  /** The vote is over: keeps it, and starts building the winner. If it won't build, the room stays where it is. */
  private close(b: Ballots) {
    const loop = this.loop!, next = b.next = loop.rotation.close(b.poll.picks); loop.save(b.closed(loop.id));
    loop.grounds(next).then((g) => { if (this.ballots === b) this.coming = g; }, (e) => { console.error(next, e); if (this.ballots === b) { b.next = this.ground.def.id; this.coming = this.ground; } });
  }
  /** The next match, on the map the vote picked: teams evened up, bots in the empty seats, and everyone welcomed to it. */
  private restart() {
    const g = this.coming!; this.ground = g; this.coming = this.ballots = null; this.rules = { ...this.rules, map: g.def.id }; this.loop!.rotation.play(g.def.id); this.even();
    this.score = [0, 0]; this.clock = this.quiet = this.rest = 0; this.arena();
    for (const p of this.people) { p.kills = p.assists = p.deaths = p.heads = 0; p.alive = p.paused = false; p.diedAt = -Infinity; p.hp = 100; p.heard = p.played = this.now; p.thrown = []; p.decoy = null; p.sent = []; p.blasts = []; }
    for (const p of this.people) this.welcome(p);
  }
  /** Moves people from the bigger team to the smaller until they're a person apart at most. */
  private even() { for (;;) { const a = this.count(0), b = this.count(1); if (Math.abs(a - b) <= 1) return; const from: Team = a > b ? 0 : 1; this.people.findLast((p) => p.team === from)!.team = from ? 0 : 1; } }
  /** Whoever has been gone too long, and a match that never began. */
  private watch() {
    const m = this.match!, [a, b] = m.users;
    for (const g of this.people) if (g.gone === null && this.begun && this.now - g.heard > GRACE) g.gone = g.heard;
    if (!this.begun) { if (this.now - m.born > ARRIVE && this.people.length === 1) this.conclude(this.people[0]!.user, "forfeit"); return; }
    const out = this.people.find((g) => g.gone !== null && this.now - g.gone > GRACE); if (out) this.conclude(out.user === a ? b : a, "forfeit");
  }
  /** The other side of a ranked match changed hands, so what came before doesn't count and everyone starts from a spawn. */
  private fresh() { this.bullets.clear(); this.begin(); for (const g of this.people) this.recall(g); }
  /** Takes someone off the field and asks them to come back in at a spawn. */
  private recall(g: Guest) { this.away(g); g.told = this.now; g.send({ t: "away" }); }

  private kill(k: Guest | Bot, v: Guest | Bot, gun: string, head: boolean, p: THREE.Vector3, n: THREE.Vector3) {
    if (this.rest) return; this.quiet = 0;
    // nobody dies of zombies outright: they go down, and somebody may get them up again
    if (this.horde && v instanceof Guest) { if (v.down) return; v.alive = v.down = true; v.hp = 0; v.vel.set(0, 0, 0); this.downs.fall(v.id); this.tell({ t: "down", id: v.id, by: k.id, gun }); return; }
    // blowing yourself up is a point for the other side
    if (k !== v) k.kills++; this.score[v.team ? 0 : 1]++; if (v instanceof Guest) v.diedAt = this.now;
    const { kills, assists } = v.credit.settle(v, k), help = [...kills.map((h) => ({ ...h, kill: true })), ...assists.map((h) => ({ ...h, kill: false }))].map(({ who, kill, damage }) => ({ id: who.id, kill, n: kill ? ++who.kills : ++who.assists, damage }));
    this.tell({ t: "kill", k: k.id, v: v.id, life: v.life, gun, head, p: flat(p), n: unit(n), kills: k.kills, deaths: v.deaths, help });
    this.settle();
  }
  /** Somebody took a hit that didn't kill them, so everyone else sees them bleed. `but` already has: they dealt it, or took it on their own screen. */
  private struck(v: Guest | Bot, at: THREE.Vector3, n: THREE.Vector3, head: boolean, but?: Guest) { this.tell({ t: "struck", v: v.id, p: flat(at), n: unit(n), head }, but); }
  /** Somebody asked for a new life. It costs what blowing yourself up does, a death and a point to the other side, except that whoever had hurt them gets nothing for it. */
  private giveUp(g: Guest) {
    if (this.rest || (!g.alive && !g.paused)) return; this.away(g); g.paused = false; g.deaths++; g.credit.settle(g, g);
    this.kill(g, g, "Respawn", false, g.chest(new THREE.Vector3()), new THREE.Vector3(0, 1, 0));
  }
  private away(g: Guest) { g.alive = false; g.vel.set(0, 0, 0); for (const b of this.bots) if (b.target === g) { b.target = null; b.seen = false; } }

  /** Whether somebody who was killed has waited long enough to come back. */
  private waited(g: Guest) { return this.now - g.diedAt >= soonest(this.rules.respawn); }

  hear(g: Guest, m: Up) {
    if (m.t === "rules" || m.t === "move" || m.t === "start" || m.t === "keep") { this.manage(g, m); return; }
    if (m.t === "rate" || m.t === "pick") { this.ballot(g, m); return; }
    if (this.lobby && m.t !== "lv" && m.t !== "hold" && m.t !== "wear") return;
    // looking around while dead keeps your seat, except in a ranked match, where staying out would be a way to sit on a lead
    if (m.t === "here") { if (!this.ranked) g.heard = g.played = this.now; return; }
    g.heard = this.now; if (this.ranked && (this.done || g.gone !== null)) return;
    if (m.t === "me") { if (!g.alive) { if (!this.rest && this.waited(g) && this.now - Math.max(g.diedAt, g.told) > 1) this.recall(g); return; } if (this.ranked && !g.ledger.move(this.now, m.p, THREE.MathUtils.clamp(m.tall, 0.8, 1.8), m.yaw)) return; g.pos.set(...m.p); g.vel.set(...m.v).clampLength(0, 60); g.yaw = m.yaw; g.pitch = m.pitch; g.tall = THREE.MathUtils.clamp(m.tall, 0.8, 1.8); g.aim = THREE.MathUtils.clamp(m.aim, 0, 1); g.air = m.air; g.notice = THREE.MathUtils.clamp(m.notice, -0.5, 1); }
    else if (m.t === "raised") g.raised = m.map;
    else if (m.t === "lift") this.downs.hold(g.id, m.on && g.alive && !g.down);
    else if (m.t === "build" || m.t === "sit" || m.t === "bench" || m.t === "call" || m.t === "buy") this.work(g, m);
    else if (m.t === "spawn") { if (g.down || g.out) return; if (this.rest || (!g.alive && !this.waited(g)) || (this.ranked && !this.spot(g, m.p))) return; g.ledger.clear(this.now, m.p, 1.78); g.pos.set(...m.p); g.vel.set(0, 0, 0); /* pausing in a zombies run is no way to get well */ if (!this.horde) g.hp = 100; g.alive = true; g.paused = false; g.life++; g.decoy = null; }
    else if (m.t === "away") { if (g.down) return; g.paused ||= g.alive; this.away(g); }
    else if (m.t === "respawn") { if (!this.horde) this.giveUp(g); }
    else if (m.t === "shot") { if (g.down) return; if (this.ranked && !record(g, this.now, m)) return; this.quiet = 0; this.downs.jolt(g.id); g.sent = [...g.sent.filter((s) => this.now - s.at < FLY), { at: this.now, o: m.o, d: m.d }].slice(-60); if (weaponOf(m.w)?.throws) { g.thrown.push({ w: m.w, at: this.now, o: vec(m.o) }); if (g.thrown.length > 60) g.thrown.shift(); } this.tell({ t: "shot", id: g.id, o: m.o, d: m.d, speed: m.speed, w: m.w, left: m.left, drop: m.drop, quiet: m.quiet }, g); this.squad.heard(g, vec(m.o), vec(m.d).normalize(), earshot(weaponOf(m.w), m.quiet), weaponOf(m.w)?.cycle ?? 0); }
    else if (m.t === "act") { if (!g.alive) return; if (m.a === "reload") this.squad.reloading(g); this.tell({ t: "act", id: g.id, a: m.a, had: m.had, from: m.from }, g); }
    else if (m.t === "splat") this.splat(g, m);
    else if (m.t === "lv") { const n = cleanLevel(m.n); if (n !== g.level) { g.level = n; this.reseason(); this.tell({ t: "level", id: g.id, n }); } }
    else if (m.t === "hold") { if (JSON.stringify(m.held) === JSON.stringify(g.held)) return; g.held = m.held; this.tell({ t: "hold", id: g.id, held: g.held }, g); }
    else if (m.t === "wear") { if (m.tool === g.tool) return; g.tool = m.tool; this.tell({ t: "wear", id: g.id, tool: m.tool }, g); }
    else if (m.t === "fade") { g.ledger.leap(this.now); if (g.alive) this.tell({ t: "fade", id: g.id }, g); }
    else if (m.t === "hook") { if (g.alive) this.tell({ t: "hook", id: g.id, p: m.p, on: m.on }, g); }
    else if (m.t === "unhook") this.tell({ t: "unhook", id: g.id, k: THREE.MathUtils.clamp(m.k, 0, 1) }, g);
    else if (m.t === "cue") { if (g.alive && g.cue(this.now)) this.tell({ t: "cue", id: g.id, kind: m.kind, p: flat(g.pos) }, g); }
    else if (m.t === "hit") this.hit(g, m);
    else if (m.t === "ouch") {
      const from = m.from === g.id ? g : this.bots.find((b) => b.id === m.from); if (!from || !g.alive || g.down || (from !== g && from.team === g.team)) return;
      // nobody else is there to hurt you, so it can only be your own blast
      if (this.ranked && (from !== g || !g.ledger.bursts.some((b) => NADES[b.kind].name === m.gun && this.now - b.at < 1.5))) return;
      g.hitAt = this.now; const damage = m.dead ? 999 : THREE.MathUtils.clamp(m.damage, 0, 400);
      const at = g.chest(new THREE.Vector3()), n = new THREE.Vector3().subVectors(g.pos, from.pos).normalize();
      if (g.hurt({ zone: m.head ? "head" : "torso", point: g.pos, dir: g.vel, damage, from, weapon: m.gun, distance: 0, tags: null! })) this.kill(from, g, Object.hasOwn(MOST, m.gun) ? m.gun : from instanceof Guest ? "Frag" : from.gun.name, m.head, at, n); else this.struck(g, at, n, m.head, g);
    }
    else if (m.t === "nade") this.tell({ t: "nade", id: g.id, n: m.n, kind: m.kind, p: m.p, v: m.v }, g);
    else if (m.t === "land") this.squad.scare(vec(m.p), 8, NADES.frag.fuse, g.team);
    else if (m.t === "burst") {
      g.blasts = [...g.blasts.filter((b) => this.now - b.at < FLY), { at: this.now, p: m.p, kind: m.kind }].slice(-12);
      if (this.ranked) g.ledger.bursts.push({ at: this.now, kind: m.kind, p: m.p });
      this.tell({ t: "burst", id: g.id, n: m.n, kind: m.kind, p: m.p, cooked: m.cooked }, g); const at = vec(m.p);
      if (m.kind === "smoke") { this.smoke.add(at); this.squad.fog(at, g.team); }
      if (m.kind === "stun") { at.y += 0.3; for (const b of this.bots) if (b.alive && b.team !== g.team) { const h = this.horde ? this.horde.mid(b, new THREE.Vector3()) : b.head(new THREE.Vector3()), D = h.distanceTo(at); if (D < NADES.stun.radius && this.world.clear(at, h)) (this.horde ?? this.squad).blind(b, 3.6 - 1.6 * (D / NADES.stun.radius)); } }
    }
    else if (m.t === "wall") { const at = vec(m.p); if (!g.alive || this.rest || this.now - g.walled[0] < 1 || Math.hypot(at.x - g.pos.x, at.z - g.pos.z) > WALL.reach + 4 || Math.abs(at.y - g.pos.y) > WALL.reach + FALL + 4 || !this.walls.raise(`${g.id}:${m.n}`, at, m.yaw)) return; g.walled = [g.walled[1], this.now]; this.tell({ t: "wall", id: g.id, n: m.n, p: m.p, yaw: m.yaw }, g); }
    else if (m.t === "chip") { const c = { key: m.key, i: m.i, damage: THREE.MathUtils.clamp(Math.round(m.damage), 0, DENT) }; if (!this.rest && c.damage && this.walls.chip(c)) this.tell({ t: "chip", ...c }, g); }
    else if (m.t === "pane") { if (this.breaks(g, m)) this.smash(m.i, vec(m.p), vec(m.d), g); }
    else if (m.t === "decoy") this.squad.dropDecoy(g, vec(m.p));
  }
  /** A pane goes, once a round, and everybody is told but whoever's screen it went on first. */
  private smash(i: number, p: THREE.Vector3, push: THREE.Vector3, but?: Guest) { if (this.rest || this.panes.has(i)) return; const at = unit(p), d = unit(push.clone().clampLength(0, 1)); this.panes.set(i, [at, d]); this.tell({ t: "pane", i, p: at, d }, but); }
  /** Whether somebody could have broken that pane: it's there and whole, the spot is on it, and a shot of theirs was headed there, a blast of theirs was near it, or it was at arm's length. */
  private breaks(g: Guest, m: Extract<Up, { t: "pane" }>) {
    const s = this.ground.panes?.[m.i], p = vec(m.p); if (!s || this.rest || this.panes.has(m.i) || (!g.alive && this.now - g.diedAt > 1.5) || nearest(s, p).distanceTo(p) > 0.1) return false;
    g.broke = g.broke.filter((t) => this.now - t < 1); if (g.broke.length >= PANES) return false;
    const line = (o: { o: V; d: V }) => { const to = p.clone().sub(vec(o.o)), d = vec(o.d).normalize(), far = to.dot(d); return far > -1 && to.addScaledVector(d, -far).length() < 1 + far * 0.2; };
    if (!(g.alive && g.eye(new THREE.Vector3()).distanceTo(p) < 5) && !g.sent.some((o) => this.now - o.at < FLY && line(o)) && !g.blasts.some((b) => this.now - b.at < 1.5 && vec(b.p).distanceTo(p) < NADES[b.kind].radius * 1.4 + 1)) return false;
    g.broke.push(this.now); return true;
  }
  /** Something thrown has landed. Each shot lands once, and no farther off than it could have flown. Who it catches is worked out here, from where everyone is. */
  private splat(g: Guest, m: Extract<Up, { t: "splat" }>) {
    const r = weaponOf(m.w), t = r?.throws, i = g.thrown.findIndex((s) => s.w === m.w); if (!r || !t || i < 0 || this.rest) return;
    const [shot] = g.thrown.splice(i, 1), p = vec(m.p), n = vec(m.n).normalize(), all = [...this.people, ...this.bots]; if (p.distanceTo(shot!.o) > (this.now - shot!.at) * r.velocity * 1.3 + STRAY) return;
    const near = caught(t, p, n, all.filter((a) => a.team !== g.team), this.world);
    if (t.what === "potato") for (const c of near) if (c.who instanceof Bot) this.squad.stagger(c.who, c.push.multiplyScalar(SHOVE * c.near));
    this.tell({ t: "splat", id: g.id, w: m.w, p: m.p, n: unit(n), on: all.some((a) => a.id === m.on) ? m.on : 0, lit: t.what === "firework" ? near.map((c) => c.who.id) : [] });
  }
  /** Whether a spawn is at one of the map's own for that player's side. */
  private spot(g: Guest, p: V) { return this.ground.def.spawns[g.team].some((s) => Math.hypot(s[0] - p[0], s[2] - p[2]) < SPOT && Math.abs(s[1] - p[1]) < SPOT); }
  /** Someone's screen says they hit someone. Believed, if it could have happened. A ranked match checks it against what the room saw. */
  private hit(g: Guest, m: Extract<Up, { t: "hit" }>) {
    const v = [...this.people, ...this.bots].find((a) => a.id === m.v);
    // a round already in the air when its owner died still counts
    if (this.rest || g.down || !v || !v.alive || v.team === g.team || v.life !== m.life || m.damage <= 0 || (!g.alive && this.now - g.diedAt > 1.5)) return;
    const distance = g.pos.distanceTo(v.pos); let damage = Math.min(m.damage, this.armed(g, m.gun, m.zone, distance));
    if (this.ranked) { const r = judge(this.world, this.now, g, v as Guest, m); if ("no" in r) return; damage = r.damage; }
    if (damage <= 0) return;
    const point = vec(m.p), dir = vec(m.n), dead = v.hurt({ zone: m.zone, point, dir, damage, from: g, weapon: m.gun, distance, tags: null!, part: m.part });
    if (v instanceof Guest) { v.hitAt = this.now; v.send({ t: "hurt", from: g.id, hp: Math.max(0, r2(v.hp)), damage: r2(damage), gun: m.gun, head: m.zone === "head" }); }
    const dark = blinds(thrower(m.gun)?.throws, m.zone === "head"); if (dark && !dead && v instanceof Bot) (this.horde ?? this.squad).blind(v, dark);
    if (dead) { if (m.zone === "head") g.heads++; this.kill(g, v, m.gun === MOUNTED.name ? this.works?.tier(this.works.seatOf(g.id))?.name ?? m.gun : m.gun, m.zone === "head", point, dir); } else this.struck(v, point, dir, m.zone === "head", g);
  }

  tick(dt: number) {
    if (this.lobby || (this.botLevels && this.done)) return;
    if (!this.people.length && !this.botLevels && !(this.ranked && !this.dead)) return;
    this.now += dt;
    if (this.match && !this.done) this.watch(); if (this.ranked && !this.begun && !this.botLevels) return;
    if (this.rest && this.ballots) this.between(dt);
    else if (this.rest) { this.rest -= dt; if (this.rest <= 0) { if (this.grounds) this.toLobby(); else this.begin(); } }
    else {
      this.clock += dt; this.squad.rush = this.rules.limit > 0 && this.rules.limit - this.clock <= FINAL.seconds; if (this.ranked && (this.quiet += dt) > QUIET) { this.quiet -= AGAIN; this.tell({ t: "ping" }); } this.smoke.update(dt); this.walls.update(dt); this.squad.update(dt); this.bullets.update(dt); this.settle(); if (this.horde) this.run(dt);
      for (const g of this.people) { if (g.alive && !g.down && this.now - g.heard > SILENT) this.recall(g); if (g.alive && !g.down && g.hp < 100 && this.now - g.hitAt > HEAL.after) g.hp = this.works ? Math.min(100, g.hp + this.works.mending(g.pos) * dt) : healed(g.hp, dt, this.now - g.hitAt); }
    }
    for (const g of [...this.people]) if (g.alive) g.played = this.now; else if (!this.ranked && this.now - g.played > IDLE) { g.send({ t: "idle" }); this.leave(g); }
    if (!this.botLevels && this.ticks++ % EVERY === 0) this.tell({ t: "snap", at: r3(this.now), clock: r2(this.clock), score: this.score, b: this.picture(), ...(this.horde ? { h: this.shambling(this.horde), z: this.runNow(this.horde) } : {}) });
  }
  private picture(): Body[] {
    return [...this.people.map((g): Body => [g.id, g.life, g.alive ? 1 : 0, Math.round(g.hp), ...flat(g.pos), r3(g.yaw), r3(g.pitch), ...flat(g.vel), r2(Math.min(1.1, (1.78 - g.tall) / 0.7)), r2(0.35 + 0.65 * g.aim), g.air ? 1 : 0, 0, g.down || g.tall < 0.9 ? 1 : 0]),
      ...(this.horde ? [] : this.bots).map((b): Body => [b.id, b.life, b.alive ? 1 : 0, Math.round(b.hp), ...flat(b.pos), r3(b.yaw), r3(b.pitch), ...flat(b.vel), r2(b.crouch), r2(b.aim), b.aloft ? 1 : 0, b.target?.id ?? 0, +(b.feet?.body.prone ?? false)])];
  }
  private shambling(h: Horde) { const up = this.bots.filter((b) => b.alive); return herd(up.map((b) => ({ id: b.id, life: b.life, hp: b.hp, kind: ZOMBIES.indexOf(h.kindOf(b)) + 1, x: b.pos.x, y: b.pos.y, z: b.pos.z, yaw: b.yaw, aim: b.aim, crouch: b.crouch, air: b.aloft ? 1 : 0 })), up.length); }
  /** One step of a zombies run: the horde, whoever is down, and the end of it once nobody is standing. */
  private run(dt: number) {
    const h = this.horde!, k = this.keeper; if (k && k.gone !== null && this.now - k.gone > AWAIT) { this.stop(k.g.name); return; } h.update(dt); this.works!.step(dt, this.people.map((p) => ({ id: p.id, pos: p.pos, up: p.alive && !p.down, actor: p })));
    this.grow(dt); const moved = this.downs.step(dt, this.people.filter((p) => p.alive).map((p) => ({ id: p.id, pos: p.pos, up: !p.down })));
    for (const id of moved.up) { const g = this.people.find((p) => p.id === id); if (g) { g.down = false; g.hp = REVIVE.hp; g.hitAt = this.now; } this.tell({ t: "up", id }); }
    for (const id of moved.gone) { const g = this.people.find((p) => p.id === id); if (g) { g.down = g.alive = false; g.out = true; g.deaths++; g.diedAt = this.now; } this.tell({ t: "bled", id }); }
    // somebody who has paused, or hasn't come in yet, may still stand
    if (!this.people.length || this.people.some((p) => !p.down && !p.out)) return;
    /* a run is one life */ if (this.keeper) { this.keeper.g.send({ t: "kept", run: null }); this.keeper = null; this.plan = { on: true, run: null }; }
    this.wind();
  }
  /** The run is over for everybody in it. @param left whose it was, if it's because they went */
  private wind(left?: string) { const h = this.horde!; this.rest = BREAK; this.bullets.clear(); for (const g of this.people) { g.alive = g.down = false; } this.tell({ t: "over", score: this.score, rest: this.rest, run: { wave: h.wave, clock: r2(h.clock), ...(left === undefined ? {} : { left }) } }); this.tell({ t: "seats", seats: this.seats() }); }
  /** A run goes on only while whoever it belongs to is there. Their slot stays as it was last saved. */
  private stop(name: string) { this.keeper = null; if (!this.lobby && this.horde && !this.rest) this.wind(name); }
  /** Has the map the run goes to next built while there's time, and goes there once it's paid for, nobody is about and every screen can show it. */
  private grow(dt: number) {
    const w = this.works!, h = this.horde!, next = w.due ?? wanted(w); this.quietly.step(dt, w, h);
    if (next && this.grows?.map !== next && this.grounds) { const at = (this.grows = { map: next, ground: null as Ground | null }); this.tell({ t: "grow", map: next }); this.grounds(next).then((g) => { at.ground = g; }, (e) => { console.error(next, e); if (this.grows === at) this.grows = null; }); }
    const p = h.phase; if (!w.due || !this.grows?.ground || !h.calm || p.at !== "rest" || (this.people.some((g) => g.gone === null && g.raised !== next) && p.left > SLOW)) return;
    const { ground } = this.grows, base = baseOf(ground.def.id)!; this.grows = null; this.ground = ground; this.panes.clear(); this.walls.clear(); this.bullets.clear(); this.world.become(ground.collision); w.resite(base); h.resite(base, ground.nav);
    // whoever is up moves themselves, and says where to
    for (const g of this.people) if (g.down) g.pos.copy(settledAt(this.world, ground.nav, g.pos, base.core)); this.tell({ t: "site", map: ground.def.id }); this.keep();
  }
  private runNow(h: Horde): Run { const p = h.phase; return { wave: h.wave, cleared: h.cleared, rest: p.at === "rest" ? r2(p.left) : 0, clock: r2(h.clock), bars: h.bars, wards: h.wards.list.map((w) => Math.round(w.hp)), down: [...this.downs.list].map(([id, f]) => [id, r2(f.left), r2(f.lift), f.by ?? 0]), gone: [...this.downs.gone], big: h.bots.flatMap((b) => { const st = b.alive ? standOf(b) : undefined; return st ? [pack(b.id, st)] : []; }), works: this.works!.now }; }
  /** Somebody spends, climbs up, loads up or calls a strike. */
  private work(g: Guest, m: Extract<Up, { t: "build" | "sit" | "bench" | "call" | "buy" }>) {
    const w = this.works; if (!w || this.rest || !g.alive || g.down) return; if (m.t === "call") { w.call(vec(m.p), g); return; }
    if (m.t === "sit" && !m.on) { w.leave(g.id); return; } if (!w.reaches(m.i, g.pos)) return;
    if (m.t === "build") w.build(m.i, m.level, m.what as Job["what"], g.id); else if (m.t === "sit") w.sit(m.i, g.id); else if (m.t === "buy") { if (w.buy(m.i, g.id, m.item)) this.keep(); } else if (w.plots[m.i]!.kind === "horn") w.blow(m.i, g.id); else w.bench(m.i, g.id);
  }
  /** The most a hit of theirs can take in a run: a mounted gun's needs them on it, and hot rounds count for more. */
  private armed(g: Guest, gun: string, zone: Zone, metres: number) { const w = this.works, i = w ? w.seatOf(g.id) : -1; if (gun === MOUNTED.name) return i < 0 ? 0 : MOUNTED.damage[zone] * (w!.mount(i)?.damage ?? 0); return most(gun, zone, metres) * (w?.times(g.id) ?? 1); }
}
