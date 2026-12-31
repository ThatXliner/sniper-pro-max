import { SURFACES, SURFACE_IDS, hexLinear, surfaceAlbedo, surfaceOf, type Impact, type SurfaceId } from "./surfaces";
import type { Emitter } from "../engine/ambience";
import { propOf, type PropId } from "./props";
import type { PlaceMusic } from "../engine/music";
import type { ScoreId, Space } from "../engine/space";
import type { Size } from "./catalogue";

type V3 = [number, number, number];
type V2 = [number, number];

/** Growable vertex streams for one surface; becomes a single draw call. */
export interface Batch { pos: number[]; nor: number[]; uv: number[]; col: number[]; idx: number[]; /** for ground that thins out over other ground: how much of it there is at each corner, 0 to 1, or 2 where it's simply there. On a decal, how strong it is. Shorter than the rest when nothing after it needs one */ fade?: number[]; /** how far each corner can move in the wind or as somebody runs by. On cloth, the metres of it there are to whatever holds it. On leaves, how far up the plant, for one that's more than a single card. Nothing means it's held, and like `fade` it may be the shorter */ free?: number[]; /** which piece of which sign a corner is part of, see `piecemeal` in parts/hand.ts. Nothing means none, and it may be the shorter too */ piece?: number[] }

export interface PropPlacement { id: PropId; pos: V3; yaw: number; scale: number }

/** Which recording a bell rings with. A cracked one only clanks. */
export type Toll = "church" | "chapel" | "temple" | "cracked" | "lantern" | "duck" | "tram" | "crystal" | "chair";
/** A bell that rings when something hits it. What stops bullets, feet and light is in the soup with the rest of the map and never moves. What's drawn is kept apart from it, so that can swing. */
export interface Bell {
  toll: Toll; /** the model it's drawn with, when it's one of those and `drawn` is empty */ prop?: PropPlacement; /** how much faster the recording plays for a smaller bell, from 1 up */ pitch: number;
  /** the middle of its mouth */ at: V3; /** its outline, mouth first: how far out it is, and how far above the mouth */ outline: V2[]; /** bullets stop on it */ solid: boolean;
  /** what it swings from, straight over the middle, or under it for one on a spring */ pivot: V3; /** which way the beam it's hung from runs. It hardly swings along that. Null when it's free both ways */ yoke: V2 | null;
  /** 1 for one as big as a person. Less swings further */ weight: number; /** as far as it leans, in radians. 0 for one that can't */ most: number; /** radians a second it rocks at, or null for a pendulum's own time */ beat: number | null;
  /** it's rubber, so it squashes and springs back as it rocks. 0 or nothing for metal */ squash?: number;
  /** when it rings, rings spread over the still water round it, this many metres out */ ripples?: number;
  /** how far what's solid stands out in front of it, in metres, and it still feels the hit */ under?: number;
  /** its own shape, for one that isn't round. Then that's what gets hit, and not its outline */ hull?: { pos: number[]; idx: number[] };
  /** where the clapper hangs from, and how long it is */ clapper: { pivot: V3; long: number } | null;
  /** what's drawn, as it hangs still */ drawn: { body: Map<SurfaceId, Batch>; clapper: Map<SurfaceId, Batch> };
}

/** A big wheel on an axle, which a hit shoves round and which then runs down by itself. It looks the same `alike` times in one turn, and always comes to rest in one of those, so it ends up drawn just as it was built. */
export interface Wheel { axis: V3; alike: number; /** what it sounds like as its weight goes over, and as it rocks to a stop */ creaks: Cry }
/** A rope or a cable that passes a knock along to whatever hangs from it. `holds` is where it can't give, in metres from its start: its ends, and the wheels of a tower. */
export interface Wire {
  holds: number[]; /** metres in which a shot's knock dies down to a third. 30, unless told otherwise */ far?: number; /** how many metres a second a knock goes along it, where a steel rope does 24 */ fast?: number; taut?: Taut;
  /** how far it dips at most, in metres, and how far from what holds it it has to be to give that much. 0.34 and 7, unless told otherwise */ dip?: number; gives?: number;
}
/** A wire pulled so tight that it doesn't dip, but quivers across itself. A knock runs along it, comes back from where it's held, and its sound goes with it. */
export interface Taut {
  /** metres a second a knock goes along it */ fast: number; /** as far as it gives, in metres */ most: number; /** radians a second it quivers at */ beat: number; /** seconds until a spot is nearly still again, once a knock has gone by */ rings: number; /** metres in which a knock dies down to a third */ far: number;
  /** what's heard, from the hit on */ cry?: Cry; /** where on another wire its far end is tied. Knocks go on along that one, and what runs along that one makes this one quiver */ on?: Strung;
}
/** Where on a wire something is, in metres from its start. For what hangs from it `from` and `to` are the same, and a stretch of the wire itself goes `way` from its pivot. */
export interface Strung { wire: Wire; from: number; to: number; way: V3 }
/**
 * One piece of a heavy load on a crane: the load, the beam that holds it, or a stretch of rope. They all go by how the load swings, which `on` names by its place in the kit's `hung`.
 * `held` is what moves it: a place, and how much of the swing it has there, from 0 to 1. What keeps its shape has one, and a rope has its two ends. The beam is what has all of it.
 */
export interface Slung { on: number; /** metres from what it hangs on down to the beam */ deep: number; held: [at: V3, share: number][]; /** for a stretch of rope, how far along the rope it starts and stops, from 0 to 1, and how many metres the middle of the rope whips */ part?: [from: number, to: number, whip: number]; /** what it sounds like as it gets to the end of a swing */ groans: Cry }
/** A big steel box that booms when it's shot, by its middle and half its size. A full one only thuds. */
export interface Hollow { at: V3; half: V3; full: boolean }
/** Something light that hangs from its pivot, or stands on it like an aerial, and swings when it's hit: a lamp on its flex, a shop sign, a planet on its axle. It's a bell that's drawn together with all the others like it, and met just where it's drawn. `src/world/parts/hung.ts` makes them. */
export interface Hung extends Omit<Bell, "toll"> {
  toll: Toll | null; sway: { /** it stirs when somebody runs by */ light: boolean; /** how fast it dies down, where a bell is 0.32 */ dies: number; /** how loosely it turns about its pivot, from 1 up */ twist: number; /** it's a flat, nailed down along its foot: the top gives and the foot stays, and it never turns. A mark stays on it, since it moves so little */ nailed: boolean; /** it's a door: it only goes round its hinge, and `yoke` is the way it lies from there. This is how it creaks, for whoever ran by it and nobody else */ hinge?: Cry; /** it's flat, across `yoke`, and rocks along itself however it's hit, so its face never leaves the light it stands in */ rocks?: boolean; /** whole turns a hit winds it up by, which it then makes, slow at first and slow at the end. Under 0 it goes round the other way */ spins?: number; /** what runs on the same clockwork: a hit on one sets them all turning */ train?: string; /** it's a boat: the rings from a bell rock it, and so does whoever jumps on */ afloat?: boolean; /** it's a flag: it only turns about the rope it's tied to, `yoke`, and its hem comes after the rest of it */ cloth?: boolean }; /** it's a wheel, see `Wheel` */ wheel?: Wheel; /** a round into it thuds instead of ringing */ soft?: boolean;
  /** what it sounds like when it's hit, over the knock itself, for one that isn't a bell */ cry: Cry | null;
  /** something solid it hangs from that never moves, as an outline round an upright axis. A knock on that sets it going too */ mount: { at: V3; outline: V2[] } | null;
  /** it's a piece of a load on a crane, see `Slung` */ slung?: Slung; /** the cable it hangs from, or is a part of */ strung: Strung | null; /** where people can stand on it: the middle of the top, and half its size along x and z. While somebody does it hardly moves, since what holds them up never does */ seat: { at: V3; half: V2 } | null;
}

/**
 * How one part of a machine moves once it has been set going. All of it follows from the seconds since, so it can be put at any moment without playing up to it.
 * `spin` goes round `by` whole turns, quick at first. `sway` leans `by` radians, away from whatever hit it, and rocks back to rest `times` over. `drop` is something that hangs, stowed out of sight until it falls the last `by` metres to where it was built. `fall` goes flat about its hinge, away from whatever hit it, lies there, and pops back up at the end. `leap` is shot up by the blow, as far as the blow was hard and `by` metres at most, and drops `below` metres under where it was built, where it stays: the next blow sends it up from there. Its pivot is the pad that's struck.
 * `grind` goes on by `by` metres in fits, as an escalator that has been dead for years does, shudders, and is back where it was built: it has to look the same one step on. `sprout` grows out of its pivot along `axis` in time with that, for the step that comes up out of the floor behind them.
 * `turn` goes round `by` times, and ends as it began if that's a whole number. `slide` moves on by `by` metres `times` over, for a belt that looks the same one slat on. `shift` goes `by` metres and stays there, like what lies on the belt. `ride` goes `by` metres along a line, bends and all. `press` goes in by `by` metres and comes back out. `snap` turns by `by` in a twentieth of a second, stays there, and eases open again, like the stick of a clapperboard. `shed` draws nothing: dust sifts and crumbs drop from a line `by` metres either way of the pivot along the axis. `run` is only there while the machine runs, and grows from its pivot.
 * `flap` is leaf `by` of the `of` on a split-flap's drum, which goes on `times` leaves and stops: only the one that's falling, the one behind it and the one below show. `sag` turns by `by` radians and hangs there, for a lamp that comes off its hook at one end. `shake` trembles by `by` radians, most of all halfway through. `hop` jumps up to `by` metres along `axis` as the ring from a hit gets to it, and again, lower, for every echo.
 */
export interface Part { move: "turn" | "snap" | "slide" | "shift" | "ride" | "press" | "run" | "spin" | "sway" | "drop" | "hop" | "fall" | "shed" | "flap" | "sag" | "shake" | "leap" | "grind" | "sprout"; /** for a `flap`, how many leaves its drum has */ of?: number; /** the line it rides along, from how far along, and how far the belt under it goes. A line that ends where it began goes round and round */ way?: { line: V3[]; from: number; belt: number }; pivot: V3; axis: V3; by: number; times: number; /** seconds before it starts, and how long it takes */ wait: number; secs: number; drawn: Map<SurfaceId, Batch>; /** for one that hangs, which of the kit's `hung` it is */ hung?: number; /** for a `leap`, how far below where it was built it comes to rest, and which of the kit's `bells` is at the top. `puck` is where it was built */ below?: number; rings?: number; puck?: V3 }
/** Something with a switch: a hit on its switch, or on any of it when it has none, sets it going for a while. */
export interface Work { parts: Part[]; /** its first part is the switch */ button: boolean; secs: number; /** once is all, until the next round */ once: boolean; /** what's heard as it starts */ cue: "tube_click" | "can_clank" | "slate_clap" | "clock_race" | "flap_creak" | "coin_spill" | "hydrant" | "wire_zap" | "steam_hiss" | "hit_wood" | "flap_board" | "train_by" | "escalator_grind" | "mill_creak" | null; /** what's heard for as long as it runs */ hum: "belt_run" | null; /** it runs outward from where it was hit, this many metres a second, and a blast sets it off too. Whatever opens on the way clicks, and lets out dust of this colour */ spread?: { speed: number; dust: number }; /** how far behind whatever stops the bullet it may be, in metres, and still feel it */ under?: number; /** a knock on any of these sets it going, by their place in the kit's `hung`, and nothing else does */ bells?: number[]; /** the same for a real bell, by its place in the kit's `bells`: it starts as that rings, however it was rung, and the leaves round about shiver */ rung?: number; /** it's live, and spits sparks where it's hit */ sparks?: boolean; /** it's full of steam, which hisses out in a thin jet wherever it's hit, for as long as it runs */ steam?: boolean; /** the shape that has to be hit, when it isn't the parts themselves */ hull?: { pos: number[]; idx: number[] }; /** it rings every time it's hit, and then plays that back from here a few times, quieter and duller each time (see `ECHOES`). Dust jumps off its `hull` with every one */ echo?: V3; /** whatever has an echo sets this going too when it's hit, wherever on the map that is */ hears?: boolean; /** what comes out of it while it runs, from where and which way */ spills?: { what: "coins" | "water" | /** in two coughs, and then for a while */ "snow" | /** dust and flakes of rust, shaken out all the way from `at` to `way` further on each time it jolts */ "grit"; at: V3; way: V3 } }

/** Something that stands behind a pane and can be knocked over: a can on a shelf. */
export interface Good {
  /** the middle of it */ at: V3; /** which way its top points */ up: V3; r: number; high: number;
  /** glass, which goes to pieces, and not tin, which dents */ glass: boolean; /** the colour of what comes out */ ink: number;
  /** it already leans or lies, so a knock nearby doesn't rock it */ slumped: boolean; /** it isn't there until the machine drops it */ spare: boolean;
  /** which of the pane's `drawn` corners are its own */ surf: SurfaceId; from: number; to: number;
}
/** A flat pane that goes to pieces, once, when something hits it. What stops bullets, feet and light is in the soup, whole or broken, and never changes: only the picture does. */
export interface Pane {
  /** the middle of the glass */ at: V3; /** for whoever looks at it from the front: to the right, up, and out toward them */ right: V3; up: V3; out: V3; /** half its width and height */ half: V2; /** how far back whatever is behind it goes */ deep: number;
  /** what's behind it has a light of its own, which can be shot out */ lit: boolean; goods: Good[];
  /** what's drawn: the shine on the glass, which goes with it, and everything behind it */ drawn: { glass: Map<SurfaceId, Batch>; behind: Map<SurfaceId, Batch> };
}

/** A sound: which recording, how loud, and how much faster it plays than it was recorded. */
export type Cry = readonly [cue: string, gain: number, rate?: number];
/** One sort of thing that comes off when it's shot, and stays off until the next round. The common ones are in parts/loose.ts. */
export interface LooseKind {
  /** `slides` goes down the slope it lies on and over the edge, `drops` falls, `bursts` goes to pieces where it is, `trickles` stays put and lets something run out of the hole for a while, `spills` is a mound that sinks as it runs over the edge of whatever it stands on, into a pile below, `sheds` is a tree that stays and loses what lies on its branches, from where it was hit on down, `scatters` is a tree that keeps every leaf it has while others burst out of it, `topples` goes over stiff as a board, about the rim of the foot it stands on, away from the hit or whichever way there is room, `rolls` goes off on its wheels the way it was pushed, until it runs out of go, floor or room, and `tears` is cloth that comes off at one corner and hangs from the other */ does: "slides" | "drops" | "bursts" | "trickles" | "sheds" | "scatters" | "spills" | "rolls" | "topples" | "tears";
  /** what it breaks into: how many of each, how long one is in metres, and what colour, which is its own unless told otherwise. Glass can be seen through, and cloth is thin and lies about for a while */ bits?: readonly { n: number; size: number; hex?: number; glass?: boolean; cloth?: boolean }[];
  /** the puff that goes with it: how much, and what colour */ dust?: { n: number; hex: number };
  /** cut glass, that flashes in these colours as it falls */ glints?: readonly number[];
  /** what stays lying where it lands: a low heap, or the thing itself after a hop or two. Nothing unless told otherwise */ leaves?: "heap" | "whole"; /** it lies the way up it stood, and whatever stood on top of it comes down after it */ stands?: boolean;
  /** how near another of its sort has to be, in metres, to come along when one goes. Those that do also mind somebody landing hard close by */ shy?: number;
  /** it's one piece with every other of its sort that it touches, and when one goes they all do, this many metres a second outward from the hit: the snow on a whole carriage */ runs?: number;
  /** how fast it's thrown up as it's hit, in m/s, for something light: a hat jumps nearly straight up. Only for one that drops */ pops?: number;
  /** metres a second it's knocked up and away at, for something light on a table: a basket leaves the counter. With a wall close behind it comes back off that. For one that slides, how fast it comes out over the edge. Left out, it mostly just falls */ flies?: number;
  /** as it comes off, and as it lands */ off?: Cry; land?: Cry;
}
/** Cloth that can tear loose at one corner. It's drawn as part of the map's own cloth, before and after. */
export interface Sheet { /** as `k.drape` has them: the two ends of the edge it hangs from, then the corner under the second and the one under the first */ corners: [V3, V3, V3, V3]; /** away from the wall close behind it, if there is one */ out?: V3; /** the one end of the edge that may come off, for cloth that would hang in somebody's way from the other */ only?: 0 | 1; /** its corners among the map's own cloth, from the first to just past the last */ from: number; to: number }
/** The leaves of a tree, for one that scatters them. */
export interface Crown { /** balls that between them hold every leaf, all as big as `r` */ clumps: V3[]; r: number; /** how long one leaf is in metres, how many fly out at a hit from a big gun, their colour, and which spray on the sheet of leaves it was drawn with */ leaf: number; many: number; tint: V3; spray: readonly [col: number, row: number] }
/** Something that comes off when it's shot. It's only a picture: feet, bullets and light go by what's in the soup, whether it's still there or not. */
export interface LooseThing {
  kind: LooseKind; /** the middle of the box round it */ at: V3; /** which way the box's sides face: along, up and out, or down the slope for one that slides */ axes: [V3, V3, V3]; /** half its size along each */ half: V3;
  /** how far its middle slides before there's nothing under it. 0 for one that doesn't */ far: number; /** it's as far to the other side, so it goes whichever way it's pushed */ either?: boolean; /** the model it's drawn with, if it's one of those */ prop?: PropPlacement;
  /** for one that topples: how far the rim of its foot is from the middle */ foot?: number; /** it stands in something solid, whose front is this many metres out from its middle, down its slope: a round that stops there still gets it */ front?: number;
  /** it swings along with the thing at this place in the kit's `hung`, until it comes off */ hangs?: number;
  /** what's drawn, as it was built. Nothing for one that a machine moves, since the machine draws it */ drawn: Map<SurfaceId, Batch>; /** the part of a machine it is, so it can be hit wherever that has got to */ on?: Part; /** for one that sheds: its corners among the map's own leaves, from the first to just past the last */ leaves?: [from: number, to: number];
  /** for one that scatters. It's in the list as many times as it can burst in one round, and they all share this */ crown?: Crown; /** for one that tears */ sheet?: Sheet;
}

/** A spot a bot can fight from: it hides at `cover` and shoots from `peek`. */
export interface Post { cover: V3; peek: V3; team?: 0 | 1; crouch?: boolean; marksman?: boolean }

export interface PointLamp { pos: V3; color: V3; power: number; radius: number }

/** Every static triangle in the map. The bake uses all of them; physics uses the solid ones. */
export interface TriSoup {
  pos: number[];
  surface: number[];
  albedo: number[];
  solid: number[];
}

export interface SkySpec {
  hdr: string;
  /** compass direction the sun sits in: 0 is +z, positive turns toward +x */
  sunAzimuth: number;
  sunColor: V3;
  skyScale: number;
}

export interface Look {
  exposure: number;
  fogDensity: number;
  fogHeight: number;
  fogTint: V3;
  /** how strongly sun shafts show in the haze */
  shafts: number;
  lift: V3;
  gain: V3;
  saturation: number;
  bloom: number;
  /** how fast things pale with distance past the near haze, per metre. Only a map with a far horizon needs it. */
  haze?: number;
  /** sand blowing along the ground, from 0 to 1 */
  gusts?: number;
  /** how patchy the fog is: 0 lies even, 1 comes in banks with clear air between them. There's never more of it for being patchy. 0.7 unless told otherwise, and next to nothing indoors */
  drift?: number;
  /** how much thicker it lies just over the water, or in hollows on a map without any, in times the rest. 6 unless told otherwise */
  mist?: number;
  /** how thick the banks out past the edge of the map are, in times `fogDensity`. 1 unless told otherwise. Nobody can be out there, so it hides nobody */
  beyond?: number;
  /** which way the fog goes along x and z, in m/s. Give it the wind of the map's `weather` if it has some */
  wind?: V2;
}

/** What changes on a map several times the size of a street. */
export interface Wide {
  /** metres between the spots bots can stand on */
  cell: number;
  /** highest ground they use */
  roof: number;
  /** how many times farther apart people fight than on the other maps */
  reach: number;
}

/** What a map's own file says. Its name and blurb are in the catalogue. */
/** A level sheet of thin ice that shots crack, from one x and z to another, with its top at `y`. `holes` are where there's water instead: x, z and how far across from the middle. Your map draws the ice and holds people up on it, as with any floor. */
export interface Ice { x: V2; z: V2; y: number; holes?: [x: number, z: number, r: number][] }
export interface MapPlan {
  id: string;
  /** which recordings play here, and how sound rings in the open and under cover. The bed's own way of ringing unless told otherwise */
  sound: { music: PlaceMusic; bed: ScoreId; space?: Space };
  bounds: { min: V3; max: V3 };
  sky: SkySpec;
  look: Look;
  wide?: Wide;
  /** lane waypoints from the player's side to the enemy side */
  lanes: V3[][];
  spawns: [V3[], V3[]];
  posts: Post[];
  /** where the title screen looks from */
  menu: { pos: V3; look: V3 };
  build(k: Kit): void;
  /** how `water` surfaces behave: a sheltered pool unless told otherwise */
  water?: "calm" | "rough";
  /** rain from 0 to 1, and which way the wind carries it in m/s along x and z */
  weather?: { rain: number; wind: V2; /** falling snow from 0 to 1, which wets nothing */ snow?: number };
  /** ice that cracks where it's shot, and creaks under whoever walks on it */
  ice?: Ice[];
  /** sounds that come from places in the map, over the flat bed */
  ambience?: Emitter[];
  /** things that sway. Each is built around its own pivot at 0,0,0 and hangs down from there. Dressing only. */
  hanging?: { pivot: V3; length: number; /** radians */ swing: number; build(k: Kit): void }[];
}
/** A map ready to play on, as `loadMap` hands it over. */
/** Below this you've fallen out of the map, and so has a bot: you start again. */
export const below = (def: Pick<MapDef, "bounds">) => Math.min(-12, def.bounds.min[1] - 5);
export interface MapDef extends MapPlan {
  name: string; blurb: string; size: Size; sound: Required<MapPlan["sound"]>;
  /** the ways round it that can't be walked, as `tools/links.ts` wrote them down */ links: { cells: number; rows: number[][] } | null;
}

interface BoxOpts { yaw?: number; tint?: number; solid?: boolean; bevel?: number; pitch?: number; roll?: number; cast?: boolean; /** Move the lower and upper faces in local axes, for joints that share a plane. The soup keeps the original box. */ draw?: { min?: V3; max?: V3 } }
export interface Opening { at: number; w: number; h: number; sill?: number }

/** Turns about z, then x, then y. One number at a time, since a map turns hundreds of thousands of corners and an array for each is what took the time. */
export class Turned {
  private cy: number; private sy: number; private cp: number; private sp: number; private cr: number; private sr: number;
  constructor(yaw = 0, pitch = 0, roll = 0) { this.cy = Math.cos(yaw); this.sy = Math.sin(yaw); this.cp = Math.cos(pitch); this.sp = Math.sin(pitch); this.cr = Math.cos(roll); this.sr = Math.sin(roll); }
  x(x: number, y: number, z: number) { return this.cy * (this.cr * x - this.sr * y) + this.sy * (this.sp * (this.sr * x + this.cr * y) + this.cp * z); }
  y(x: number, y: number, z: number) { return this.cp * (this.sr * x + this.cr * y) - this.sp * z; }
  z(x: number, y: number, z: number) { return -this.sy * (this.cr * x - this.sr * y) + this.cy * (this.sp * (this.sr * x + this.cr * y) + this.cp * z); }
  all(x: number, y: number, z: number): V3 { return [this.x(x, y, z), this.y(x, y, z), this.z(x, y, z)]; }
}

const colours = new Map<number, Readonly<V3>>(), surfaces = new Map<SurfaceId, { index: number; albedo: Readonly<V3> }>();
/** `hexLinear`, worked out once for each colour. */
export const linear = (hex: number) => { let c = colours.get(hex); if (!c) colours.set(hex, (c = hexLinear(hex))); return c; };
/** What the bake is told about a surface, worked out once for each. */
const baked = (s: SurfaceId) => { let q = surfaces.get(s); if (!q) surfaces.set(s, (q = { index: SURFACE_IDS.indexOf(s), albedo: surfaceAlbedo(s) })); return q; };
/** One corner: where it is, the way it faces, its place on the scan and its colour. */
export const vertex = (b: Batch, x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, c: Readonly<V3>) => { b.pos.push(x, y, z); b.nor.push(nx, ny, nz); b.uv.push(u, v); b.col.push(c[0], c[1], c[2]); };
/** How much of its looseness cloth keeps when there's a wall behind it, as with a curtain at a window, so that it never swings through. */
export const WALLED = 0.2;
/** What floats is this much under 0 in `free`, and then as much again as it may be pushed about, in metres. Cloth that's stretched tight is under 0 too, by a few metres at most. */
export const FLOATS = 100;
/** How free each corner of a batch is, with nothing for those that never said, ready for the next to be added. */
export const freed = (b: Batch) => { const free = (b.free ??= []); if (free.length > b.pos.length / 3) free.length = b.pos.length / 3; while (free.length < b.pos.length / 3) free.push(0); return free; };
/** Fills in between the last `n` corners, as one face. */
const fan = (b: Batch, n: number) => { const base = b.pos.length / 3 - n; for (let i = 1; i < n - 1; i++) b.idx.push(base, base + i, base + i + 1); };
/** The sides of a box as feet and bullets know it, two triangles each. A corner's number has 1 in it for +x, 2 for +y and 4 for +z. */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;

/** Cylinders with this many sides or more are meant to be round: fewer is a nut, a tent or a hub. Past `BULGE` metres between a flat side and the curve you can see the corners, so they're drawn to within `SMOOTH`. */
const ROUND_FROM = 10, BULGE = 0.018, SMOOTH = 0.008;

export class Kit {
  batches = new Map<SurfaceId, Batch>();
  soup: TriSoup = { pos: [], surface: [], albedo: [], solid: [] };
  props: PropPlacement[] = [];
  lamps: PointLamp[] = [];
  bells: Bell[] = [];
  hung: Hung[] = [];
  works: Work[] = [];
  /** Every stair and gangway, from the middle of its foot to the middle of its head, so a test can walk them. */
  flights: { foot: V3; head: V3; w: number }[] = [];
  panes: Pane[] = [];
  looseThings: LooseThing[] = [];
  hollows: Hollow[] = [];
  /** true while drawing something that will be swapped left for right, so writing can be put down backwards and come out readable */
  mirrored = false;
  /** true for a kit whose things are only looked at: feet, bullets and the bake never hear of them */
  drawnOnly = false;
  /** true for a map that goes over everything it drew once it's all there, lamps too. Nothing on it is hung so it can swing, or it would be passed over */
  still = false;
  /** the ruins on it that are built whole */
  mended: ReadonlySet<string> = new Set();
  private seed = 7;

  rand(a = 0, b = 1) {
    this.seed = (this.seed * 16807) % 2147483647;
    return a + ((this.seed - 1) / 2147483646) * (b - a);
  }
  pick<T>(xs: readonly T[]): T { return xs[Math.floor(this.rand() * xs.length)]!; }

  private batch(s: SurfaceId): Batch {
    let b = this.batches.get(s);
    if (!b) this.batches.set(s, (b = { pos: [], nor: [], uv: [], col: [], idx: [] }));
    return b;
  }

  /** Draws into `into` instead of the map, for something that moves by itself. It's still solid and baked where it's drawn, unless it's only for `show`. */
  apart(into: Map<SurfaceId, Batch>, draw: () => void, show = false) {
    const { batches, soup } = this; this.batches = into; if (show) this.soup = { pos: [], surface: [], albedo: [], solid: [] };
    try { draw(); } finally { this.batches = batches; this.soup = soup; }
  }
  /** Builds something else where `was` would have stood, and rolls the dice as often as that would have, so everything after it stays where it was. */
  instead<T>(was: (k: Kit) => void, now: () => T): T { const aside = new Kit(); aside.seed = this.seed; was(aside); const made = now(); this.seed = aside.seed; return made; }
  /** How many things that move by themselves there are so far, for `carry`. */
  get loose() { return { bells: this.bells.length, hung: this.hung.length, works: this.works.length, panes: this.panes.length, looseThings: this.looseThings.length, hollows: this.hollows.length }; }
  /** Takes the bells, panes, machines, loose things and whatever hangs made since `from` along with whatever else was just drawn and is being moved. */
  carry(from: Kit["loose"], put: (p: V3) => V3, turn: (p: V3) => V3, o: { flip?: boolean; scale?: number } = {}) {
    const g = o.scale ?? 1, each = (a: number[], f: (p: V3) => V3) => { for (let i = 0; i < a.length; i += 3) { const p = f([a[i]!, a[i + 1]!, a[i + 2]!]); a[i] = p[0]; a[i + 1] = p[1]; a[i + 2] = p[2]; } };
    const drawn = (all: Iterable<Batch>) => { for (const q of all) { each(q.pos, put); each(q.nor, turn); if (o.flip) for (let i = 0; i < q.idx.length; i += 3) [q.idx[i + 1], q.idx[i + 2]] = [q.idx[i + 2]!, q.idx[i + 1]!]; } };
    for (const b of [...this.bells.slice(from.bells), ...this.hung.slice(from.hung)]) {
      b.at = put(b.at); b.pivot = put(b.pivot); b.outline = b.outline.map(([r, y]) => [r * g, y * g]); if (b.yoke) { const t = turn([b.yoke[0], 0, b.yoke[1]]); b.yoke = [t[0], t[2]]; } if (b.clapper) b.clapper = { pivot: put(b.clapper.pivot), long: b.clapper.long * g }; if ("mount" in b && b.mount) b.mount = { at: put(b.mount.at), outline: b.mount.outline.map(([r, y]) => [r * g, y * g]) };
      if ("sway" in b) { if (b.wheel) b.wheel = { ...b.wheel, axis: turn(b.wheel.axis) }; if (b.strung) b.strung = { ...b.strung, way: turn(b.strung.way) }; if (b.slung) b.slung = { ...b.slung, held: b.slung.held.map(([p, share]) => [put(p), share]), part: b.slung.part && [b.slung.part[0], b.slung.part[1], b.slung.part[2] * g], deep: b.slung.deep * g }; if (b.seat) { const [w, , d] = turn([b.seat.half[0] * g, 0, b.seat.half[1] * g]); b.seat = { at: put(b.seat.at), half: [Math.abs(w), Math.abs(d)] }; } }
      if ("hull" in b && b.hull) each(b.hull.pos, put); drawn([...b.drawn.body.values(), ...b.drawn.clapper.values()]);
    }
    for (const w of this.works.slice(from.works)) { const { spills, hull } = w; if (hull) each(hull.pos, put); if (w.echo) w.echo = put(w.echo); if (spills) { spills.at = put(spills.at); spills.way = turn(spills.way); } }
    for (const p of this.works.slice(from.works).flatMap((w) => w.parts)) { p.pivot = put(p.pivot); p.axis = turn(p.axis); if (p.way) p.way = { line: p.way.line.map(put), from: p.way.from * g, belt: p.way.belt * g }; if (["slide", "shift", "ride", "press", "drop", "hop", "leap", "shed", "grind", "sprout"].includes(p.move)) { p.by *= g; if (p.below) p.below *= g; if (p.puck) p.puck = put(p.puck); } /* in a mirror things turn the other way, but for what goes by the hit */ else if (o.flip && p.move === "flap") p.axis = p.axis.map((v) => -v) as V3; else if (o.flip && p.move !== "sway" && p.move !== "fall") p.by *= -1; drawn(p.drawn.values()); }
    for (const p of this.panes.slice(from.panes)) {
      p.at = put(p.at); p.right = turn(p.right); p.up = turn(p.up); p.out = turn(p.out); p.half = [p.half[0] * g, p.half[1] * g]; p.deep *= g; for (const q of p.goods) { q.at = put(q.at); q.up = turn(q.up); q.r *= g; q.high *= g; }
      drawn([...p.drawn.glass.values(), ...p.drawn.behind.values()]);
    }
    for (const h of this.hollows.slice(from.hollows)) { h.at = put(h.at); h.half = turn(h.half).map((v) => Math.abs(v) * g) as V3; }
    for (const c of new Set(this.looseThings.slice(from.looseThings).flatMap((t) => t.crown ?? []))) { c.clumps = c.clumps.map(put); c.r *= g; c.leaf *= g; }
    for (const t of this.looseThings.slice(from.looseThings)) { t.at = put(t.at); t.axes = [turn(t.axes[0]), turn(t.axes[1]), turn(t.axes[2])]; t.half = [t.half[0] * g, t.half[1] * g, t.half[2] * g]; t.far *= g; if (t.sheet) { t.sheet.corners = t.sheet.corners.map(put) as Sheet["corners"]; if (t.sheet.out) t.sheet.out = turn(t.sheet.out); } drawn(t.drawn.values()); }
  }

  /** Adds a convex polygon with an explicit normal, or one for each corner, and per-vertex uv (metres). */
  poly(s: SurfaceId, pts: V3[], n: V3 | V3[], uv: V2[], tint = 0xffffff, solid = true, soup = true) {
    const b = this.batch(s), tile = surfaceOf(s).tile, c = linear(tint), each = Array.isArray(n[0]) ? (n as V3[]) : null;
    for (let i = 0; i < pts.length; i++) { const p = pts[i]!, q = each ? each[i]! : (n as V3), t = uv[i]!; vertex(b, p[0], p[1], p[2], q[0], q[1], q[2], t[0] / tile, t[1] / tile, c); }
    fan(b, pts.length);
    if (soup) for (let i = 1; i < pts.length - 1; i++) this.tri(s, pts[0]!, pts[i]!, pts[i + 1]!, c, solid);
  }

  /** One triangle for bullets, feet and the bake. */
  tri(s: SurfaceId, a: V3, b: V3, c: V3, tint: Readonly<V3>, solid: boolean, albedo?: Readonly<V3>) {
    if (this.drawnOnly) return;
    const { pos, surface, albedo: light, solid: stops } = this.soup, q = baked(s), al = albedo ?? q.albedo;
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); surface.push(q.index); light.push(al[0] * tint[0], al[1] * tint[1], al[2] * tint[2]); stops.push(solid ? 1 : 0);
  }

  /** Open ground: a grid of heights with rounded shading. `skip` leaves out the square whose near corner is x,z. */
  field(s: SurfaceId, g: { x0: number; z0: number; step: number; nx: number; nz: number }, height: (x: number, z: number) => number, tint: (x: number, z: number, y: number, n: V3) => V3, o: { solid?: boolean; skip?: (x: number, z: number) => boolean } = {}) {
    const b = this.batch(s), base = b.pos.length / 3, tile = surfaceOf(s).tile, e = g.step, at = (i: number, j: number): V3 => { const q = (base + j * (g.nx + 1) + i) * 3; return [b.pos[q]!, b.pos[q + 1]!, b.pos[q + 2]!]; };
    for (let j = 0; j <= g.nz; j++) for (let i = 0; i <= g.nx; i++) {
      const x = g.x0 + i * e, z = g.z0 + j * e, y = height(x, z), dx = height(x - e, z) - height(x + e, z), dz = height(x, z - e) - height(x, z + e), L = Math.hypot(dx, 2 * e, dz), n: V3 = [dx / L, (2 * e) / L, dz / L];
      vertex(b, x, y, z, n[0], n[1], n[2], x / tile, z / tile, tint(x, z, y, n));
    }
    for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) {
      if (o.skip?.(g.x0 + i * e, g.z0 + j * e)) continue;
      const q = base + j * (g.nx + 1) + i, w = g.nx + 1, c = b.col.slice(q * 3, q * 3 + 3) as V3;
      b.idx.push(q, q + w, q + w + 1, q, q + w + 1, q + 1);
      this.tri(s, at(i, j), at(i, j + 1), at(i + 1, j + 1), c, o.solid ?? true); this.tri(s, at(i, j), at(i + 1, j + 1), at(i + 1, j), c, o.solid ?? true);
    }
  }

  /** Box centred on x,z with its base at y. Edges are chamfered so they catch the light. */
  box(s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOpts = {}) {
    const R = new Turned(o.yaw, o.pitch, o.roll), half: V3 = [w / 2, h / 2, d / 2], cy = y + half[1], bv = Math.min(o.bevel ?? 0.025, w / 4, h / 4, d / 4), c = linear(o.tint ?? 0xffffff), b = this.batch(s), tile = surfaceOf(s).tile;
    const ways = [R.all(1, 0, 0), R.all(-1, 0, 0), R.all(0, 1, 0), R.all(0, -1, 0), R.all(0, 0, 1), R.all(0, 0, -1)], way = (ax: number, sg: number) => ways[ax * 2 + (sg > 0 ? 0 : 1)]!;
    // `l` is where it is on the box, and the scan is laid on looking along `ax`
    const draw = o.draw;
    const corner = (l: V3, n: V3, ax: number) => {
      const [lx, ly, lz] = l;
      let dx = lx, dy = ly, dz = lz;
      if (draw) {
        dx += (lx < 0 ? draw.min : draw.max)?.[0] ?? 0;
        dy += (ly < 0 ? draw.min : draw.max)?.[1] ?? 0;
        dz += (lz < 0 ? draw.min : draw.max)?.[2] ?? 0;
      }
      vertex(b, x + R.x(dx, dy, dz), cy + R.y(dx, dy, dz), z + R.z(dx, dy, dz), n[0], n[1], n[2], (ax === 0 ? lz + z : lx + x) / tile, (ax === 1 ? lz + z : ly + cy) / tile, c);
    };
    const l: V3 = [0, 0, 0];
    for (let ax = 0; ax < 3; ax++) for (let sg = 1; sg > -2; sg -= 2) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3, n = way(ax, sg); l[ax] = sg * half[ax]!;
      for (let i = 0; i < 4; i++) { const p = i === 1 || i === 2 ? 1 : -1, q = i > 1 ? 1 : -1; l[u] = (sg > 0 ? p : q) * (half[u]! - bv); l[v] = (sg > 0 ? q : p) * (half[v]! - bv); corner(l, n, ax); }
      fan(b, 4);
    }
    if (bv > 0.004) this.chamfers(b, half, bv, way, corner);
    if (this.drawnOnly) return;
    // physics and bake see the plain box
    const P: V3[] = []; for (let i = 0; i < 8; i++) { const lx = i & 1 ? half[0] : -half[0], ly = i & 2 ? half[1] : -half[1], lz = i & 4 ? half[2] : -half[2]; P.push([x + R.x(lx, ly, lz), cy + R.y(lx, ly, lz), z + R.z(lx, ly, lz)]); }
    for (const q of SIDES) { this.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, o.solid ?? true); this.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, o.solid ?? true); }
  }

  private chamfers(b: Batch, e: V3, bv: number, way: (ax: number, sg: number) => V3, corner: (l: V3, n: V3, ax: number) => void) {
    const l: V3 = [0, 0, 0];
    for (let ax = 0; ax < 3; ax++) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (let su = 1; su > -2; su -= 2) for (let sv = 1; sv > -2; sv -= 2) {
        // it leans from one face over to the other, so the edge looks rounded and not cut
        const nu = way(u, su), nv = way(v, sv);
        for (let i = 0; i < 4; i++) {
          const j = su * sv > 0 ? 3 - i : i, onU = j < 2;
          l[ax] = (j === 1 || j === 2 ? 1 : -1) * (e[ax]! - bv); l[u] = su * (onU ? e[u]! : e[u]! - bv); l[v] = sv * (onU ? e[v]! - bv : e[v]!);
          corner(l, onU ? nu : nv, u);
        }
        fan(b, 4);
      }
    }
    for (let sx = 1; sx > -2; sx -= 2) for (let sy = 1; sy > -2; sy -= 2) for (let sz = 1; sz > -2; sz -= 2) {
      for (let i = 0; i < 3; i++) {
        const j = sx * sy * sz < 0 ? 2 - i : i;
        l[0] = sx * (j === 0 ? e[0] : e[0] - bv); l[1] = sy * (j === 1 ? e[1] : e[1] - bv); l[2] = sz * (j === 2 ? e[2] : e[2] - bv);
        corner(l, way(j, j === 0 ? sx : j === 1 ? sy : sz), 0);
      }
      fan(b, 3);
    }
  }

  /** Axis-aligned slab given by its extents. */
  slab(s: SurfaceId, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: BoxOpts = {}) {
    this.box(s, (x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), o);
  }

  /** Straight wall along x or z with rectangular openings cut out. `at` is the opening centre in world coordinates along the run. */
  wall(s: SurfaceId, axis: "x" | "z", fixed: number, a: number, b: number, y0: number, y1: number, thick: number, openings: Opening[] = [], o: BoxOpts = {}) {
    const put = (p0: number, p1: number, q0: number, q1: number) => {
      if (p1 - p0 < 0.01 || q1 - q0 < 0.01) return;
      const t = thick / 2;
      if (axis === "x") this.slab(s, p0, p1, q0, q1, fixed - t, fixed + t, { bevel: 0, ...o });
      else this.slab(s, fixed - t, fixed + t, q0, q1, p0, p1, { bevel: 0, ...o });
    };
    let cur = a;
    for (const g of [...openings].sort((m, n) => m.at - n.at)) {
      const l = g.at - g.w / 2, r = g.at + g.w / 2, sill = y0 + (g.sill ?? 0), top = Math.min(y1, sill + g.h);
      put(cur, l, y0, y1);
      put(l, r, y0, sill);
      put(l, r, top, y1);
      cur = r;
    }
    put(cur, b, y0, y1);
  }

  /** Pointed or round arch filling a rectangular gap from springing height to y1. Collides. */
  arch(s: SurfaceId, axis: "x" | "z", fixed: number, center: number, w: number, spring: number, y1: number, thick: number, pointed = 0.25, tint = 0xffffff) {
    const N = 14, half = w / 2, t = thick / 2;
    const curve: V2[] = [];
    for (let i = 0; i <= N; i++) {
      const u = -Math.cos((Math.PI * i) / N);
      const round = Math.sqrt(Math.max(0, 1 - u * u));
      const h = round * half * 0.8 + pointed * (1 - Math.abs(u)) * half;
      curve.push([center + u * half, Math.min(y1 - 0.05, spring + h)]);
    }
    const P = (p: number, y: number, side: number): V3 => (axis === "x" ? [p, y, fixed + side * t] : [fixed + side * t, y, p]);
    const n = (side: number): V3 => (axis === "x" ? [0, 0, side] : [side, 0, 0]);
    let run = 0;
    for (let i = 0; i < N; i++) {
      const [p0, h0] = curve[i]!, [p1, h1] = curve[i + 1]!;
      for (const side of [1, -1]) {
        const flip = (axis === "x") === (side > 0);
        let q = [P(p0, h0, side), P(p1, h1, side), P(p1, y1, side), P(p0, y1, side)];
        let uv: V2[] = [[p0, h0], [p1, h1], [p1, y1], [p0, y1]];
        if (!flip) { q = q.reverse(); uv = uv.reverse(); }
        this.poly(s, q, n(side), uv, tint);
      }
      const dx = p1 - p0, dy = h1 - h0, L = Math.hypot(dx, dy), a0 = run, a1 = (run += L);
      const nn: V3 = axis === "x" ? [dy / L, -dx / L, 0] : [0, -dx / L, dy / L];
      let q = [P(p0, h0, 1), P(p0, h0, -1), P(p1, h1, -1), P(p1, h1, 1)];
      if (axis === "z") q = q.reverse();
      this.poly(s, q, nn, axis === "z" ? [[t, a1], [-t, a1], [-t, a0], [t, a0]] : [[t, a0], [-t, a0], [-t, a1], [t, a1]], tint);
    }
  }

  /** Stair flight rising along +dir. Drawn as steps, walked as a ramp. */
  stairs(s: SurfaceId, x: number, y: number, z: number, dir: "x+" | "x-" | "z+" | "z-", width: number, run: number, rise: number, o: BoxOpts = {}) {
    const n = Math.max(2, Math.round(rise / 0.2)), sr = run / n, sh = rise / n;
    const sgn = dir[1] === "+" ? 1 : -1, ax = dir[0]!;
    const at = (t: number, side: number, h: number): V3 => (ax === "x" ? [x + sgn * t, y + h, z + side] : [x + side, y + h, z + sgn * t]);
    for (let i = 0; i < n; i++) {
      const c = at(sr * (i + 0.5), 0, 0);
      this.box(s, c[0], y, c[2], ax === "x" ? sr : width, sh * (i + 1), ax === "x" ? width : sr, { ...o, solid: false, bevel: 0.015 });
    }
    const hw = width / 2;
    const c = hexLinear(o.tint ?? 0xffffff);
    const a = at(0, -hw, 0), b = at(0, hw, 0), t0 = at(run, -hw, rise), t1 = at(run, hw, rise), g0 = at(run, -hw, 0), g1 = at(run, hw, 0);
    for (const q of [[a, b, t1], [a, t1, t0], [g0, t0, t1], [g0, t1, g1], [a, t0, g0], [b, g1, t1]] as [V3, V3, V3][]) this.tri(s, q[0], q[1], q[2], c, true);
  }

  /** Cylinder or cone. */
  cyl(s: SurfaceId, x: number, y: number, z: number, r0: number, r1: number, h: number, seg = 14, o: BoxOpts & { caps?: boolean } = {}) {
    const tint = o.tint ?? 0xffffff, solid = o.solid ?? true;
    const b = this.batch(s), base = b.pos.length / 3, tile = surfaceOf(s).tile, c = linear(tint);
    const R = new Turned(o.yaw, o.pitch, o.roll);
    const put = (lx: number, ly: number, lz: number): V3 => [x + R.x(lx, ly, lz), y + R.y(lx, ly, lz), z + R.z(lx, ly, lz)];
    const slope = (r0 - r1) / h, nl = Math.hypot(1, slope);
    // a big one with few sides looks like a fifty pence piece, so it's drawn with more, just inside the flat sides that stop bullets: any farther out would bury the holes
    const wide = Math.max(r0, r1), round = seg >= ROUND_FROM && wide * (1 - Math.cos(Math.PI / seg)) > BULGE, sides = round ? Math.max(seg, Math.ceil(Math.PI / Math.sqrt((2 * SMOOTH) / wide))) : seg, inset = (r: number) => (round && r > 0.1 ? r * Math.cos(Math.PI / seg) - 0.003 : r), d0 = inset(r0), d1 = inset(r1);
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const nx = ca / nl, ny = slope / nl, nz = sa / nl;
      for (let e = 0; e < 2; e++) {
        const r = e ? d1 : d0, yy = e ? h : 0, lx = ca * r, lz = sa * r;
        vertex(b, x + R.x(lx, yy, lz), y + R.y(lx, yy, lz), z + R.z(lx, yy, lz), R.x(nx, ny, nz), R.y(nx, ny, nz), R.z(nx, ny, nz), (a * wide) / tile, yy / tile, c);
      }
    }
    for (let i = 0; i < sides; i++) { const q = base + i * 2; b.idx.push(q, q + 1, q + 3, q, q + 3, q + 2); }
    const ring = (r: number, yy: number, n = seg) => Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * Math.PI * 2; return put(Math.cos(a) * r, yy, Math.sin(a) * r); });
    if (o.caps !== false) {
      const under = ring(d0, 0, sides), over = ring(d1, h, sides).reverse();
      if (r1 > 0.01) this.poly(s, over, R.all(0, 1, 0), over.map((p) => [p[0], p[2]]), tint, false, false);
      this.poly(s, under, R.all(0, -1, 0), under.map((p) => [p[0], p[2]]), tint, false, false);
    }
    if (this.drawnOnly) return; const lo = ring(r0, 0), hi = ring(r1, h);
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      this.tri(s, lo[i]!, hi[i]!, hi[j]!, c, solid); this.tri(s, lo[i]!, hi[j]!, lo[j]!, c, solid);
      if (i > 0 && i < seg - 1) { this.tri(s, hi[0]!, hi[j]!, hi[i]!, c, solid); this.tri(s, lo[0]!, lo[i]!, lo[j]!, c, solid); }
    }
  }

  /** A filled sack lying on its side: fat in the middle, pinched at the ends. Drawn only, so give it something plain to stop bullets with. */
  sack(s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, tint: number) {
    const U = 10, V = 6, b = this.batch(s), base = b.pos.length / 3, tile = surfaceOf(s).tile, c = linear(tint), R = new Turned(yaw), round = (a: number, p: number) => Math.sign(a) * Math.abs(a) ** p;
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const u = (j / V) * 2 - 1, a = (i / U) * Math.PI * 2, r = (1 - Math.abs(u) ** 3.2) ** 0.5 * 0.94 + 0.06, cy = round(Math.sin(a), 0.62), cz = round(Math.cos(a), 0.62), n = R.all(round(u, 5) * 1.6, Math.sin(a) / h, Math.cos(a) / d), L = Math.hypot(...n), p = R.all((u * w) / 2, (cy * r * h) / 2, (cz * r * d) / 2);
      b.pos.push(x + p[0], y + h / 2 + p[1], z + p[2]); b.nor.push(n[0] / L, n[1] / L, n[2] / L); b.col.push(c[0], c[1], c[2]); b.uv.push((x + u * w * 0.5) / tile, (y + (i / U) * (h + d)) / tile);
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const q = base + j * (U + 1) + i; b.idx.push(q, q + U + 2, q + 1, q, q + U + 1, q + U + 2); }
  }

  /** Hemispherical dome. */
  dome(s: SurfaceId, x: number, y: number, z: number, r: number, squash = 1, tint = 0xffffff, solid = true) {
    const U = 20, V = 8, c = hexLinear(tint), b = this.batch(s), base = b.pos.length / 3, tile = surfaceOf(s).tile;
    const P = (i: number, j: number): V3 => { const a = (i / U) * Math.PI * 2, e = (j / V) * Math.PI / 2; return [x + Math.cos(a) * Math.cos(e) * r, y + Math.sin(e) * r * squash, z + Math.sin(a) * Math.cos(e) * r]; };
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const p = P(i, j), nx = p[0] - x, ny = (p[1] - y) / (squash * squash), nz = p[2] - z, l = Math.hypot(nx, ny, nz) || 1;
      b.pos.push(...p); b.nor.push(nx / l, ny / l, nz / l); b.col.push(...c); b.uv.push((i / U) * Math.PI * 2 * r / tile, (j / V) * r * 1.5 / tile);
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
      const q = base + j * (U + 1) + i;
      b.idx.push(q, q + U + 1, q + U + 2, q, q + U + 2, q + 1);
      this.tri(s, P(i, j), P(i, j + 1), P(i + 1, j + 1), c, solid); this.tri(s, P(i, j), P(i + 1, j + 1), P(i + 1, j), c, solid);
    }
  }

  /** Hanging cloth between four corners with sag, optionally striped along its first edge. Never collides; bullets ignore it. It moves by how it's held: along `a`-`b` when `d` is well below them, by that same edge like a flag when it stands upright, and all round like a sail when it's spread out. `held` is how far its top already hangs from whatever holds it, in metres, "stiff" for cloth on a frame, or "wall" for a curtain with a wall close behind. */
  drape(a: V3, b: V3, c: V3, d: V3, sag: number, tints: number[], stripes = 1, held: number | "stiff" | "wall" = 0) {
    const U = Math.max(8, stripes), V = 8;
    const at = (u: number, v: number): V3 => {
      const l = (p: number, q: number, t: number) => p + (q - p) * t;
      const s = 4 * u * (1 - u) * (0.35 + 0.65 * 4 * v * (1 - v)) * sag;
      const ripple = Math.sin(u * 21 + v * 5) * 0.02;
      return [0, 1, 2].map((i) => l(l(a[i]!, b[i]!, u), l(d[i]!, c[i]!, u), v) - (i === 1 ? s + ripple : 0)) as V3;
    };
    const nrm = (u: number, v: number): V3 => {
      const e = 0.01, p = at(u, v), q = at(u + e, v), r = at(u, v + e);
      const x: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], y: V3 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      const n: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      const L = Math.hypot(...n) || 1, f = n[1] < 0 ? -1 : 1;
      return [(n[0] / L) * f, (n[1] / L) * f, (n[2] / L) * f];
    };
    const W = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), H = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const down = (a[1] - d[1]) / H, up = Math.abs(b[1] - a[1]) / W, top = typeof held === "number" ? held : 0, much = held === "stiff" ? 0 : held === "wall" ? WALLED : 1, free = (u: number, v: number) => much * (Math.abs(down) > 0.75 ? top + (down > 0 ? v : 1 - v) * H : up > 0.75 ? top + v * H : 2 * u * (1 - u) * v * (1 - v) * Math.min(4, W, H));
    const B = this.batch("cloth"), tile = SURFACES.cloth.tile, loose = freed(B);
    for (let i = 0; i < U; i++) {
      const col = hexLinear(tints[Math.floor((i / U) * stripes) % tints.length]!), base = B.pos.length / 3;
      for (let j = 0; j <= V; j++) for (const k of [0, 1]) {
        const u = (i + k) / U, v = j / V;
        loose.push(free(u, v)); B.pos.push(...at(u, v)); B.nor.push(...nrm(u, v)); B.col.push(...col); B.uv.push((u * W) / tile, (v * H) / tile);
      }
      for (let j = 0; j < V; j++) {
        const q = base + j * 2;
        B.idx.push(q, q + 2, q + 3, q, q + 3, q + 1);
        const p = [at(i / U, j / V), at((i + 1) / U, j / V), at((i + 1) / U, (j + 1) / V), at(i / U, (j + 1) / V)] as const;
        this.tri("cloth", p[0], p[1], p[2], col, false, [0.6, 0.6, 0.6]); this.tri("cloth", p[0], p[2], p[3], col, false, [0.6, 0.6, 0.6]);
      }
    }
  }

  /** Thin sagging cable. Dressing only. */
  cable(a: V3, b: V3, sag: number, r = 0.012) {
    const N = 10;
    const p = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * sag, a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < N; i++) {
      const q = p(i / N), s = p((i + 1) / N), dx = s[0] - q[0], dy = s[1] - q[1], dz = s[2] - q[2], L = Math.hypot(dx, dy, dz);
      this.box("rubber", (q[0] + s[0]) / 2, (q[1] + s[1]) / 2 - r, (q[2] + s[2]) / 2, r * 2, r * 2, L, { yaw: Math.atan2(dx, dz), pitch: -Math.asin(dy / L), solid: false, bevel: 0 });
    }
    return p;
  }

  prop(id: PropId, x: number, y: number, z: number, yaw = 0, scale = 1) {
    const d = propOf(id), s = (d.scale ?? 1) * scale;
    this.props.push({ id, pos: [x, y, z], yaw, scale: s });
    if (!d.box) return;
    const k = scale, [hw, h, hd] = d.box, R = new Turned(yaw);
    const P = (sx: number, sy: number, sz: number): V3 => { const r = R.all(sx * hw * k, 0, sz * hd * k); return [x + r[0], y + sy * h * k, z + r[2]]; };
    const id2 = IMPACT_SURFACE[d.impact];
    for (const q of [
      [P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1)], [P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1)],
      [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)], [P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1)], [P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1)],
    ] as V3[][]) { this.tri(id2, q[0]!, q[1]!, q[2]!, [1, 1, 1], true, d.albedo); this.tri(id2, q[0]!, q[2]!, q[3]!, [1, 1, 1], true, d.albedo); }
  }

  /** Invisible blocker that keeps players inside the map. */
  clip(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    const n = this.soup.solid.length;
    const save = this.batches;
    this.batches = new Map();
    this.slab("concrete", x0, x1, y0, y1, z0, z1, { bevel: 0 });
    this.batches = save;
    for (let i = n; i < this.soup.solid.length; i++) this.soup.solid[i] = 2;
  }

  lamp(pos: V3, hex: number, power: number, radius = 9) { this.lamps.push({ pos, color: hexLinear(hex), power, radius }); }
}

const IMPACT_SURFACE: Record<Impact, SurfaceId> = { stone: "concrete", wood: "woodLight", metal: "shutter", cloth: "cloth", sand: "gravel", tile: "floorTile", ice: "ice" };
