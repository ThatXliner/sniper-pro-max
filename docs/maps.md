# Building a map

Read this and `src/world/maps/forts.ts`, and you know enough. The parts are in `src/world/parts/`. They all draw on a `Kit` (`k`), in metres, with y up.

## What makes a map good here

- Roof to roof in Blue Hour and the long line in Saffron Row are what people like: open lines, room to run, jumps marked with worn yellow paint.
- People disliked the ship: crowded, and you couldn't grapple to the top.
- Offer three or more ways across, and one that needs skill (a jump, a climb, a crawl). Every way gives a different fight: close, medium, long.
- Heads should turn up in few places, at predictable heights. Open two or three windows on a wall and leave the rest glazed.
- Every roof inside the map can be stood on. Invisible walls sit outside the map, and the lid is 12 m or more over the highest roof.

## The whole of a small map

```ts
import type { Kit, MapPlan } from "../kit";
import { building, mass, skyline, STYLES } from "../parts/buildings";
import { paint, type V3 } from "../parts/forms";
import { lowWall } from "../parts/masonry";
import { Plan } from "../parts/plan";
import { bridge, landing, stairs, takeoff, wallLamp } from "../parts/ways";

const plan = new Plan("turn"); // you draw z > 0, it turns that half way round for the others

function half(k: Kit) {
  k.slab("cobble", -20, 20, -0.5, 0, 4, 40, { bevel: 0 });
  k.slab("blocks", -20, 20, -3, -0.02, 3.6, 4, { bevel: 0 });
  // a house people fight in: front door, back door, three open windows, stairs to a roof you can hold
  const inn = building(k, {
    x0: -7, x1: 7, z0: 14, z1: 24, floors: 2, style: { ...STYLES.greek, wall: plan.by(paint("limewash"), paint("ochre")) },
    doors: [["z-", 0], ["z+", 3]], windows: [["z-", -4, 1], ["z-", 4, 1], ["x+", 19]],
    stairs: [{ side: "x-", from: 22.5, toward: "-" }], dress: ["tavern", "bedroom"], gaps: [["z-", 0, 2]],
  });
  const roof = inn.y.at(-1)!;
  takeoff(k, [-0.9, 14.1], [0.9, 14.1], roof);
  lowWall(k, [-16, 9], [-11, 9], 0); lowWall(k, [11, 9], [16, 9], 0);
  landing(k, 9, 12, 2, 16, 19, { kind: "wood", legs: 0 });       // a step up to the roof
  stairs(k, 14, -2.7, 3, "x+", 1.4, 2.7);                        // out of the ditch
  // sheds at the back, so nobody is shot where they start
  for (const x of [-14, 14]) mass(k, { x0: x - 5, x1: x + 5, z0: 26, z1: 31, floors: 1, style: "shed", faces: ["x-", "x+", "z-", "z+"] });
  k.wall("oldBrick", "x", 27, -9, 9, 0, 3, 0.3, [{ at: -5, w: 2.4, h: 2.3 }]);
  wallLamp({ k, side: "z-", at: 14 }, 2.4, 2.8);
  k.prop("wooden_crate_02", 9, 0, 8, 0.3);
  // bots: out of the windows, over the parapet, round the low walls
  plan.guard(inn.windows.flat()); plan.guard(inn.doors[0]!.slice(0, 1));
  plan.line([-6, 14], [6, 14], roof, [0, -1], 4, { marksman: true });
  plan.row(0, {}, [-15, 10.6, -13, 9.8], [15, 10.6, 13, 9.8], [9.6, 8.8, 8.2, 8], [-10.4, 15, -8.6, 12], [-12.4, 10.6, -11.4, 9.8], [12.4, 10.6, 11.4, 9.8], [-17, 24, -17, 20], [17, 24, 17, 20], [13, 15, 12, 12]);
  plan.row(-2.7, {}, [-17, 2, -12, 1], [17, 2, 12, 1], [-3, 2, -7, 0]);
}
function middle(k: Kit) {
  k.slab("mud", -20, 20, -3, -2.7, -4, 4, { bevel: 0 });
  bridge(k, [0, 0.03, -5], [0, 0.03, 5], { kind: "covered", w: 4, bed: -2.7 });
  // ground outside the map, or the houses out there float
  for (const s of [-1, 1]) { k.slab("cobble", s * 20, s * 200, -0.6, -0.1, -200, 200, { bevel: 0, solid: false }); k.slab("cobble", -20, 20, -0.6, -0.1, s * 40, s * 200, { bevel: 0, solid: false }); }
  skyline(k, { clear: [-28, 28, -48, 48] });
  for (const s of [-1, 1]) { k.clip(Math.min(s * 20, s * 23), Math.max(s * 20, s * 23), -4, 24, -43, 43); k.clip(-23, 23, -4, 24, Math.min(s * 40, s * 43), Math.max(s * 40, s * 43)); }
  k.clip(-23, 23, 23, 24, -43, 43);
}
const MAIN: V3[] = [[-5, 0, 36], [-5, 0, 27], [3, 0, 25.4], [0, 0, 18], [0, 0, 10]];
const inn: MapPlan = {
  id: "inn", sound: { music: "souk", bed: "souk" },
  bounds: { min: [-21, -4.2, -41], max: [21, 12, 41] },
  sky: { hdr: "kloofendal_48d_partly_cloudy_puresky", sunAzimuth: 1.57, sunColor: [12, 11, 9.2], skyScale: 1.2 },
  look: { exposure: 0.62, fogDensity: 0.0022, fogHeight: 7, fogTint: [1, 1, 1], shafts: 0.6, lift: [0, 0, 0], gain: [1, 1, 1], saturation: 1.05, bloom: 0.06 },
  wide: { cell: 0.5, roof: 9, reach: 1, snipers: 2 },           // only when bots should use ground over 6 m
  uniform: { enemy: 0xc85a40, friend: 0x3f8a9c },
  lanes: plan.lanes([...MAIN, ...MAIN.map((p) => plan.twinOf(p)).reverse()]),
  spawns: plan.spawns([[-9, 0, 37], [-5, 0, 38], [-1, 0, 37], [3, 0, 38], [7, 0, 37], [10, 0, 36]]),
  posts: plan.posts, menu: { pos: [14, 8, 14], look: [-5, 2, -12] },
  ambience: [{ cue: "wind", at: [0, 8, 0], radius: 40, gain: 0.4 }, { cue: "creak", at: [0, 0, 0], radius: 12, gain: 0.5 }],
  build: (k) => plan.build(k, half, middle),
};
export default inn;
```

This one passes every check below as it stands. It lives in `src/world/maps/<id>.ts`. Add its line at the end of `src/world/catalogue.ts`, with a name, a size and a blurb of 21 to 109 characters. Room codes count on the order. Import nothing outright there, or the menu would load every map.

`sound` names another map's music and background sound. `space` in it is how the place echoes, and without one it echoes like `bed`'s map. A map with recordings of its own (`public/audio/music_<id>.webm`, `amb_<id>.webm` and an entry in `SPACES`) names itself. A map with only music of its own names it in `music` and keeps another map's `bed`, as Big Ear does: its pool goes in `SCORES` and its vibe in `VIBES`. `ambience` needs 2 to 4 places, and the cues are aircon, creak, engine, fountain, generator, metro, traffic, waves and wind.

## The parts

**plan.ts.** `new Plan("turn" | "mirror" | "none")`.
- `plan.by(own, theirs)` picks paint or jokes for each side. Never use it for anything solid: one side would have better cover.
- `plan.at({ x, y, z, yaw, flip }, () => ...)` draws anything somewhere else, turned, with its posts. `place(k, frame, draw)` is the same without posts.
- `plan.guard(spots, { every, marksman })` makes posts from what buildings give back. `plan.row`, `plan.line` and `plan.post` make them by hand.

**buildings.ts.** `building` is a hollow house with everything in it. `mass` is a solid one for the edges of a map, at a third of the cost (`faces` lists the sides anybody can see). `skyline` is boxes far off, with `keep` for rivers and roads.
- A way in is `[side, where along that wall, storey, { w, h, sill, shut, bare }]`. `x-` is the wall that faces −x. For an `x` wall, "along" is z.
- `doors` and `windows` are the ones people use. All the others are glazed, and `blank` turns those off.
- Stairs are `{ side, from, toward }`: the wall they climb along, where the foot is, and which way they go. They take 1.42 m of floor for each metre up, plus 0.95 m. Start 0.7 m clear of the wall behind. It throws, and says why, when something doesn't fit.
- `walls: [["z", 4, [20]]]` is a partition along z, at x = 4, with a doorway at z = 20. `clear` keeps furniture off the floor.
- `gaps` opens the parapet where people cross, `bare` leaves out a side of it, `head: "open"` swaps the stair hut for a rail.
- Styles: greek, tenement, townhouse, timbered, cottage, barn, chalet, castle, factory, modern, shed. A new look is a spread: `{ ...STYLES.cottage, wall: paint("blue"), storey: 3.6 }`.
- Dress: home, bedroom, shop, tavern, office, workshop, store, barn, barracks, empty, or null for nothing at all.
- Buildings can share a wall line. Put a `bare` door at the same place in both.
- Also: `flatRoof`, `gableRoof`, `hipRoof`, `chimney`, `hut`, `aerial`, `balcony`, `flowerBox`.

**ways.ts.** `stairs` (solid, open, iron), `ramp`, `landing`, `catwalk`, `rail`, `ledge`, `bridge` (plank, stone, covered, rope, steel), `tunnel`, `mouth`, `wallLamp`, `takeoff`. A `rail` stops feet and lets bullets through.

**bells.ts.** `bell` casts one that rings and swings when something hits it. Give it its mouth, its outline and the height it swings from, and draw the yoke or rod in `hang`. `toll` picks the recording. `most: 0` keeps it still, for one that's fallen. Its solid shape never moves. `lantern` hangs a lantern that clinks and swings.
- `duck` puts down a rubber duck that squeaks, squashes and rocks when it's shot, and squeaks for you alone when you land on it. A small one is heard in the next room, and one the size of a house (36) blocks away.
- `duck(k, [0, 0.4, 0], 1.2, 3);` is all it takes. For one that people stand on, add `{ solid: true }` and build its solid out of sight: `unseen(k, () => { for (const s of duckShape([0, 17, 0], 0, 36)) solid(k, paint("paint"), s); });`

**Things that answer a round.** All of them are only pictures: what stops feet, bullets and light stays where it was, and nothing needs baking again. They share their draw calls and cost nothing while they're still.

**hung.ts.** `hung(k, pivot, draw, o)` swings from its pivot. `light` lets somebody running by stir it, and `soft` makes a hit thud instead of ring. It gives back its number, for a machine's `bells` and for `loose` things that hang on it.
- `light` with a `yoke` and the pivot at its foot is a painted flat that rocks away from whoever runs along it.
- `mount` names something solid it hangs from. That never moves, so people can stand on it, but a shot or a hard landing there sets the rest going: `const on = hung(k, [x, top, z], () => strings(k), { toll: "crystal", most: 0.03, mount: { at: [x, y, z], outline: [[2, 0], [2, 0.3]] } });`
- A door that stands open: `hung(k, hinge, drawDoor, { hinge: ["flap_creak", 0.3], light: true, solid: true, most: 0.3, beat: 3 })`. It only goes round its hinge, and gives a little as somebody runs by, which only they hear. Something big and flat takes `rocks: true` and `yoke`, the way its face looks, and rocks from end to end. So does something solid that's already in parts, such as a road barrier: `hung(k, [x, 0, z], () => barriers(k, land, line, "striped"), { rocks: true, yoke: [0, 1], solid: true, under: 0.06, most: 0.08 })`. What it stops stays put.
- `wheel` makes it a big wheel that a hit shoves round, harder the further out, and that creaks to rest looking just as it was built. `alike` is how many turns of it look the same, so build it from that many identical pieces: `hung(k, hub, () => { for (let q = 0; q < 4; q++) placed(k, hub, 0, arm, { pitch: (q * Math.PI) / 2 }); }, { wheel: { axis: [1, 0, 0], alike: 4, creaks: ["mill_creak", 1] }, soft: true });`
- `spins` winds it up by whole turns that it makes as it runs down, and a shared `train` sets off everything on the same clockwork: `hung(k, top, planet, { spins: 3, train: "sky", cry: ["clockwork", 1.2] }); hung(k, hub, hoop, { spins: -5, train: "sky" });`
- `flats(k, [{ lo, hi, along, most }])`, called when the map is drawn, makes everything inside each box wobble on its foot. Keep `most`, in metres, to a few centimetres, or people will see bullets stop beside it.
- `piecemeal()` in hand.ts makes a sign die a letter at a time: the one that's hit goes, then the others flicker out after it. Draw each letter through what it returns, numbered from 1. Two faces of one letter share a number.
  - `const piece = piecemeal(); [..."GIN"].forEach((ch, i) => piece(g, i + 1, () => drawLetter(ch, i)));`
- `const on = cable(k, points, held, draw)` draws a wire a stretch at a time. Whatever hangs from it gets `strung: on(top)`, and a knock on one runs along to the rest. `held` says at which points something holds the wire still. Give it a point every couple of metres. `seat` is where people stand on what hangs: with somebody there, it hardly swings.
  - The last argument tunes it: `{ fast, far, dip, gives, cry, feel, tied }`. `fast` among the options after `draw` is the metres in which a shot's knock dies down to a third, `dip` how far the wire gives at most, and `gives` how far from a hold it has to be to give that much. `feel: (a, b) => ...` draws a fatter stretch for bullets to meet, since nobody can hit a thin rope. `tied: on(end)` starts it where another cable ends, so a knock runs on from one to the other.
  - `const on = row(a, b, 6)` is the same for a row of things under something stiff, like a beam, which doesn't dip.
- `cloth: true` with a `yoke` along its rope makes a flag: it streams out sideways and snaps, hem last. Draw it inside `billows`. A line of them on a `cable` with a long `far` ripples from the shot to the far end. Leave out `light`, because the wind in the cloth already stirs a flag near a runner, and only a shot or a blast should start the ripple.
  - `const on = cable(k, points, ends, rope, { far: 80, dip: 0.5, cry: ["rustle", 0.8] }); for (const p of tops) hung(k, p, () => billows(k, () => flag(k, p), (q) => p[1] - q[1]), { cloth: true, yoke: along, strung: on(p) });`
- A prayer wheel is `spins` with `most: 0`: it goes round when it's shot, never leans, and with `light` rocks a little for a runner. `hung(k, foot, () => drum(k), { most: 0, spins: 3, light: true, cry: ["clockwork", 0.6, 1.2] });`
- `under` is how many metres something solid in front of it stands out, when a shot has to be felt through that.
  - `{ fast: 6 }` is how fast the knock goes, in metres a second. Left out, it's a steel rope and over at once. At 6 you can watch it go from lantern to lantern.
- `taut` among those options is for a cable that's pulled tight, like a bridge's. It quivers across itself where it's hit, and the quiver and the sound run along it, turn round where it's held and come back, dying down. `taut.on` ties its far end to another cable, and each passes its knocks to the other. Only the picture moves, by `most` metres, so keep that to a few centimetres where people stand by it. `under` is for one drawn over a plainer solid shape.
  - `const main = cable(k, points, (_p, i) => !i || i === last, tube, { taut: { fast: 60, most: 0.1, beat: 23, rings: 0.28, far: 50, cry: ["cable_twang", 1.6] } });`
  - `cable(k, ropePoints, (_p, i) => !i || i === end, strand, { taut: { fast: 45, most: 0.13, beat: 20, rings: 0.3, far: 40, on: main(top) } });`
- `afloat(k, [x, water, z], yaw, most, draw, deck)` rocks a moored boat as a bell's rings reach it, or as it's shot. `most` is in radians. Keep it under 0.05, since what stops feet and bullets stays put. With `deck` (how high it is over the water, half its width, half its length) it also dips as somebody jumps aboard. Draw heavy cargo outside it, because every corner of a boat is worked out again while it rocks.
- `slung(k, top, { load, beam, up, down, rope })` hangs a heavy load from a crane, along z. A round into any part of it sways it on its ropes, and it groans at the end of each swing. The load itself gives 1.8 cm at most, so people can stand in it. The beam and the ropes make the swing, so give it a `beam` where nobody stands. It gives back the numbers of all its pieces, for a machine's `bells`.
  - `const all = slung(k, [x, 12, z], { load: () => drawBox(k), beam: { y: 9, draw: () => drawBeam(k) }, down: slings, up: ropes, rope: (a, b) => rod(k, a, b, 0.025, 0x2a2e30) });`
  - `machine(k, 3, [sheds([x, y, z], [0, 0, 1], 1.4)], { bells: all, cue: null, spread: { speed: 30, dust: 0xa8623c } });` lets rust fall from under it.
- `k.hollows.push({ at, half, full })` makes a big steel box boom when a heavy round hits it, or thud if it's `full`. It says nothing under anyone's feet. Night Crane's containers all do.

**Water that answers.** `bell(k, { ..., ripples: 56 })` sends rings that many metres out over all the still water round a bell each time it rings. They need nothing else from the map, and flat water costs what it did.
- `floating(k, () => { ... })` round leaves lying on the water, drawn in `cloth`, lets them slide aside as somebody wades past: `floating(k, () => k.poly("cloth", [a, b, c, d], [0, 1, 0], uvs, 0x8a9a3a));`
- A light in something `soft` is a flame behind paper: hit, it goes out with a wisp of smoke, and no glass breaks.

**loose.ts.** `painted("tin", hex)` is a small tin that's knocked off and throws its paint, and `crumbles(k, lo, hi, painted("paint", hex))` lets paint run out of a drum you've built wherever it's shot. `loose(k, "pot", draw)` comes off when it's shot and stays off until the next round. `suitcase` bursts into clothes, and `wheelie` rolls off the way it was hit until it meets a wall or an edge. `toy` comes forward off its shelf, `ball` drops, and a `tin` brings down whatever tins stood on it. The rest are in `LOOSE`, and `bottled(0x7a4a1c)` is a bottle of that colour of glass. With `hangs` it swings along with something `hung`, and a knock on that shakes some of them off: `for (const p of drops) loose(k, "crystal", (g) => drop(g, p), { hangs: on });`
- Snow on something long goes all at once as `clod(k, at, deep, far, fine, "slab")`, lump after lump away from the hit. A gap of more than 0.3 m stops it. For another sort of thing that does that, say `runs`, in metres a second.
- `comesOff(k, "pot", () => k.cyl(...))` does the same for something the map already has. Feet, bullets and the bake go by it as before.
- `ware(k, "jug_01", x, y, z)` puts down a small model that smashes or gets knocked over. The models are in `WARES`.
- `loose(k, "dummy", draw)` is for something tall that stands on a foot. It goes over in one piece, away from the hit or whichever way there's room, and leans if there's a wall.
- `loose(k, "ware", draw)` is stock on a counter or a table. It lands the way up it stood, and what was stacked on it follows. On a shelf that's one solid box, give it `slope: { down: [0, 0, 1], far: 0 }, front: 0.42`, the way it faces and where its front is, so that a round that stops on the box still gets it.
- `wallTile` is a few tiles off a wall. Draw them a few millimetres clear of it with the bare bed behind, as `looseTiles` in deepend/pool.ts does.
- `pine(k, p, { snow: true })` drops its snow when it's shot, on every map. For another kind of tree, wrap what draws it in `laden(k, p, height, width, draw)`.
- `leafy(k, draw, { leaf, many, times })` round any tree, bush or hedge makes it burst into leaves where it's shot. They drift down for a few seconds and lie there until the next round. The ones it was drawn with stay, so it hides just as much, and an autumn tree sheds leaves in its own colour: `leafy(k, () => broadleaf(k, p, { tint: 0xd08a3c }), { leaf: 0.2, many: 120 });`
  - `leaf` is their length in metres. Go for bigger than life, since people see them from 20 m off: 0.46 on Green Stone's giants, 0.24 on its bushes. `many` is how many fly at a hit from a big gun, and `times` how often it can happen in a round. All the leaves on a map are one draw call, and there's none until the first hit.
  - Wrap each tree by itself, and only those a round can get to.
- `crumbles(k, lo, hi)` has dust and crumbs pour out of old stone for a couple of seconds wherever it's shot. It draws nothing and keeps the bullet marks: give it the corners of a wall you've built already. With `"straw"` last, straw flies out instead, for a straw man or a bale.
- `tears(k, corners, draw, { out, only })` round a banner lets it tear. Shot along its top, it rips from the nearer corner, drops, swings from the other one and hangs there askew until the next round. `corners` are the four `k.drape` gets, the two it hangs from first, and anything else `draw` puts on it in `cloth` comes along:
  - `const at: [V3, V3, V3, V3] = [[-1, 6, 0.1], [1, 6, 0.1], [1, 3, 0.1], [-1, 3, 0.1]];`
  - `tears(k, at, () => k.drape(...at, 0.02, [0x3355aa], 1, "wall"), { out: [0, 0, 1] });`
  - `out` points away from the wall, and the cloth never goes through that. It ends up about half as wide, over to the side of the corner that holds, and hangs lower by up to half its width. Where that would cover a window, `only: 0` or `only: 1` names the one end that may come off. test/tears.test.ts checks Drawbridge's.
  - Leave out cloth that somebody can stand behind, since it wouldn't hide them any more. It stays part of the map's own cloth, so it adds no draw call.
- `jungleTree(k, p, { vines: "swing" })` hangs its vines so they swing when they're shot or run past. Hang your own with `VINE` from green.ts: `hung(k, [x, top, z], (g) => drawVine(g), VINE);`

**Thin ice.** Say where it is in the map's plan, beside `ambience`. Shots and grenades crack it, the cracks stay until the next round, and it creaks under whoever walks on it, for them alone. It's still as solid as you built it.
- `ice: [{ x: [-9, 9], z: [-24, 24], y: -2.4, holes: [[-5.8, 5.6, 1.1]] }]` is a sheet of `packIce` with its top at `y`. Each hole is x, z and how far across from its middle. A shot there splashes, and no crack is drawn over it. A map can have 8 holes.
- Draw and build the ice yourself, level, as far as you say it goes. The cracks stop at the edges you give.

**machine.ts.** `machine(k, secs, parts, o)` is something a hit sets going for a while: a tap, a fan, a baggage belt.
- Parts: `turns`, `slides`, `shifts`, `snaps` (a clapperboard), `spins` (a fan that coasts to a stop), `sways` (leans away from the hit and rocks back), `falls` (a target: flat away from the hit, and back up at the end), `drops` (out of sight until it falls to where you drew it, then hangs like anything `hung`) and `runs`, which only shows while the machine goes. Lamps that come on light nothing round them, since that's baked.
- What has to be hit: any part, or only the `button` if there is one. With `bells: [gong]` it's a knock on something `hung`. `feel` draws a fatter shape for something thin, such as a wire, and `hull: hullOf(lo, hi)` is a plain box. `under` is how far behind the wall that stops the bullet a part may be.
- `flaps(k, pivot, axis, of, steps, half)` is one letter of a split-flap board, which clatters through `of` texts and stops on number `steps % of`. `half` draws the upper or lower half of one: `machine(k, 3, flaps(k, [x, y, z], [1, 0, 0], 5, 14, (n, upper) => drawHalf(says[n]!, upper)), { once: true, cue: "flap_board" })`. Give each letter its own `wait` and count, or they all turn as one.
- `sags(k, on, axis, by)` drops one end of something `hung` and leaves it there. Hang it from the end that holds: `const on = hung(k, end, lamp); machine(k, 1.6, [sags(k, on, [0, 0, 1], 0.2)], { once: true, bells: [on], cue: "can_clank" });` Keep the low end over people's heads.
- `shakes(k, on, axis, by, times)` has something `hung` tremble, as when a train goes by. It can still be shot like any other.
- `rung: bell(k, …).n` waits for a real bell to ring instead, and `sheds(at, way, by)` lets thin dust and crumbs down along a line, `by` metres either side of `at`. The wave runs out from the bell, and the leaves near it shiver as it passes: `machine(k, 4, [sheds([0, 6, 9], [1, 0, 0], 2), sheds([0, 6, 20], [1, 0, 0], 2)], { rung: n, cue: null, spread: { speed: 33, dust: 0xf4dcb0 } })`. One ring has to stay well under the 1,400 specks that everything shares.
- `cue` is what's heard as it starts and `hum` for as long as it goes. `spills` throws out coins, water or snow, which comes in two coughs before it gets going, `sparks` is for something live, and `steam` lets a thin jet out wherever it's hit, too thin to hide anybody.
- `echo: [x, y, z]` makes the hit ring, and then plays it back from there four times, each quieter and duller than the last. It's heard all over the map, so put it where the thing is and nobody learns where the shot came from. Dust jumps off its `hull`, and `hops` are loose plates on it that the ring throws up as it runs outward.
  - `machine(k, 5.4, plates.map((p) => hops(p.middle, p.up, 0.2, () => plate(k, p))), { cue: null, hull, under: 0.1, echo: [0, -12, 0] });`
  - `machine(k, 5, [runs(at, () => trace(k))], { cue: null, hears: true });` is a screen that jumps whenever something with an echo is hit, and for nothing else.
- A pipe that hisses: `machine(k, 5, [], { cue: "steam_hiss", steam: true, feel: () => rod(k, a, b, 0.09, 0) })`. Every steam `locomotive` has one down each side.
- Old timber that groans when it's shot: `machine(k, 1.6, [], { cue: "mill_creak", feel: () => k.box("wood", 0, 0, 0, 0.4, 5, 0.4) })`. `feel` goes a little proud of the wood, since a round has to meet it first.
- A target: `machine(k, 2.6, [falls([x, top, z], [1, 0, 0], 0.25, drawBoard)], { cue: "hit_wood" })`. Anything made of wood spits splinters by itself.
- A dead escalator that grinds on by one step: `machine(k, ESCALATOR, [grinds(up, pitch, drawSteps), sprouts(foot, up, pitch, drawFirstStep)], { cue: "escalator_grind", hull, spills: { what: "grit", at, way } })`. `pitch` is from one step to the next, so it ends up looking as you drew it. `escalator` in closingdown/fittings.ts is a whole one.
- `once` leaves it as it ended until the next round. `spread: { speed, dust }` has it run outward from the hit, that many metres a second, and lets a blast set it off.
- `rides(line, from, belt, by, draw, "suitcase")` takes something along a line, corners and all, and it can be shot on the way. Draw it at `onLine(line, from)`: `const t = onLine(line, 4); machine(k, 20, [button([0, 0, 1], knob), rides(line, 4, lengthOf(line), lengthOf(line), () => crate(k, t.at, t.yaw), "suitcase")], { hum: "belt_run" });`
- A strongman's tower: `const gong = k.bells.length; hung(k, top, drawBell, { toll: "chapel" }); machine(k, 5, [button([0, -1, 0], drawPad), leaps(pad, at, up, down, gong, drawPuck)], { cue: "hit_wood" });`. The puck goes from `at` as high as the round was hard, `up` metres at most, and rings the bell if it gets there. Then it lies `down` metres under `at`.
- A ceiling that lets a mask down: `machine(k, 8, [button([0, 1, 0], drawCeiling, 0), drops([x, top, z], [1, 0, 0], 0.45, drawMask, { light: true, soft: true }, { secs: 5 })], { once: true, spread: { speed: 8, dust: 0xd8c09a } })`.

**Lights and lit windows.** A light, or a window in `winWarm`, `winDim`, `winBlue`, needs nothing from you: a hit puts it out. Leave 0.1 m or more between two windows or they go out together. The light they threw on floors, walls and people is baked and stays.

**panes.ts.** `pane` puts glass in an opening that breaks once, for everybody in the game. It's only a picture, so put something solid behind it if bullets should stop there. `shine` draws the glass while it's whole. `behind` draws what flickers with its light or falls out, on surfaces that fade like `drinks`. Pass anything that can be knocked off through `ware`, drawn all the way round: the far side is only drawn once that pane is broken. A map with any number of panes pays three draw calls for them, and nothing per frame while nothing moves. `vending` uses it.

**steel.ts.** `lattice`, `trussTower` (stairs inside), `pylon` (returns where its wires hang), `gantry`, `towerCrane`, `scaffold` (a ramp to every lift), `pipes`, `tank`, `silo`, `conveyor`, `hoarding`.

**masonry.ts.** `roundTower` (a stair up to its roof, or a `cone`), `curtainWall` (gate, stairs and a walk along the top), `gateway`, `colonnade`, `vault`, `buttress`, `ruin`, `column`, `lowWall`.

**inside.ts.** `item(k, id, x, y, z, yaw)` stands one piece of furniture with its back to that spot. `furnish` does a whole room. `pendant`, `tubeLight`, `bulbs`, `seating`, `stage`, `poster` (pictures from the sign sheet), `signboard` (your words, but no B J Q X Z 6 8 9).

**books.ts.** Old books with real depth. You say which books stand where, and it decides what each has been through: some lean, some are torn, some are gone.
- `books(face, row)` stands a row. `board`, `post`, `recess` and `shelfCard` are the case round it. None of it is solid, in the bake or on the kit's dice, so it can go on a map that's already baked.
- About 5 triangles a book, or 2 for a row that isn't `close`. Leave `close` off shelves over people's heads.
- The case needs something plain behind it for bullets: `unseen(k, () => k.box(...))`.
- A round, a blade or a blast bursts loose pages out of one and topples its neighbours. Every upright book does it on every map, with nothing to ask for, and the ones that stand cost nothing. Lying piles stay.
- The art comes from `bun tools/books.ts`.

**Cloth and plants that move.** They sway in the wind, swing as somebody runs past and flick as a round goes through. Everything in `leaves` does it, and so does any `k.drape(...)`, which works out for itself where it's held.
- Cloth you build yourself goes inside `billows(g, () => skin(g, "cloth", ...))`, and hangs from its highest point. `free` says otherwise: `billows(g, make, (p) => p[0] - pole)` for a flag.
- The last argument of `drape` is "wall" for a curtain with a wall close behind, so that it never swings through, and "stiff" for cloth on a frame.
- A tent roof goes inside `taut(k, () => tent(...), (p) => metresFromTheFrame)`. No wind gets into it, but it dips a hand's breadth where somebody lands and booms for them alone. Feet and bullets still go by what was built.
- A plant made of several cards bends as one inside `billows(g, make, (p) => p[1] - ground, "leaves")`. Only what's more than 1.25 m up leans, so it goes on hiding whoever is in it.
- Anything drawn on the cloth on another surface, such as letters, stays where it is. Keep such cloth in plain `skin`.

**drinks.ts.** Cans, bottles and the machine that sells them. All the brands are made up.
- `vending(face, u, y, tint)` puts a whole machine on a new map: 1 m wide, 1.85 high, 0.79 deep, solid, with the light it throws. On a map that's already baked, keep the old thing for feet and light and draw `machine` over it: `instead(k, () => was(k), (g) => machine({ ...f, k: g }, u, y, tint))`.
- What's sold out, dented, stuck or broken comes from where it stands. A machine is about 2,700 triangles, and 3,300 at most.
- `can`, `bottle` (soft drinks), `spirit` (for the shelf behind a bar), `litter` (a can somebody left) and `necks` (a crate of empties) are drawn only, so call them inside `seen` or `instead`. They need a `Stand` to stand on: `standing(k, at, yaw)` in the open, `against(face, u)` at a wall. `show: 1.6` leaves out the back of one that nobody can walk round.
- Light over 1 in `lit` makes a thing glow, for a drink with a lamp behind it.
- The art comes from `bun tools/drinks.ts`, and where it sits from `src/world/marks.ts`.

**round.ts.** Round things that look round. `k.cyl` sees to itself: a big one with 10 sides or more is drawn with as many as it needs. For a round wall or deck made of flat solid blocks, hide the blocks with `unseen` and draw a true curve in their place:

- `bow` draws part of a ring: a parapet, a deck edge, a merlon. `runs` gives it the stretches between openings.
- `coat` draws a whole wall with years on it: runs under a ledge, mud at the foot. `roundRail` bends a handrail.
- `roundMark` puts one flake or streak on a drum, and `roundStrip` runs grime or rust all the way round.

Draw just inside the flats, at `within(r, sides)`. Bullet holes sit on the solid, so a skin outside it hides them.

**lamps.ts.** What a lamp looks like up close: `tubes` is a lit cover over tubes, `jar` a glass one with a bulb in it, `dish` a round one overhead. `lampPost`, `wallLamp` and `tubeLight` use them already, so reach for these when you'd put a bare `lampWarm` box where a lamp hangs. They need a `k.lamp` beside them to give light, and one in seven buzzes without the light changing.

**wear.ts.** What people and weather do to a wall. Call it straight after you draw the house, inside the same `plan.at`:

```ts
weatherHouse(building(k, { ... }));                                             // lived in
weatherHouse(mass(k, { ... }), { tags: 0.8, brick: 1, clutter: 0.2 });          // rough
weatherHouse(b, { mural: { id: "cat", side: "x+" }, hidden: [["z-", -7, 3]] }); // a picture, and a stretch with a neighbour against it
weather({ k, side: "z+", at: 12 }, { from: -8, to: 8, y0: 0, y1: 4, gaps: [] }); // one wall you built yourself
```

- Amounts run from 0 to 1: `grime`, `streaks`, `cracks`, `brick`, `fade`, `coat`, `tags`, `pipes`, `clutter`, `bars`. Change `seed` when you don't like what you got. The same wall and seed always look the same.
- Graffiti stays 2.1 m above the foot of the wall. Where people stand higher against it, on a street or a roof, set `above`.
- It knows the house's own openings. Tell it about anything you add: `keep` for balconies and awnings, `hidden` for walls another house touches. Otherwise a pipe can come out in the next room.
- Murals: `cat` 8.5 m wide, `octopus` 4.3 (and 5.6 tall), `soup` 5, `chicken` 5. Use each once on a map. They find the clearest spot on the side you name, so `blank` its windows to give them room.
- One at a time: `mark`, `strip`, `mural`, `drainpipe`, `cables`, `wire`, `meter`, `aircon`, `dish`, `bars`, `vent`. `bars` don't stop anybody, so keep them off open windows.
- A house of two storeys costs about 1,800 triangles, or 170 with `clutter`, `pipes` and `bars` at 0. Only air conditioners are solid or in the bake. They're new solid shapes, so run `links.ts` after.
- The art comes from `bun tools/wear.ts`, and where it sits from `src/world/marks.ts`.

**forms.ts.** `paint(surface, tint)`, `on(face, ...)` for trim on a wall, `solid`, `prism`, `beam`, `pole`, and `around(rect, holes)` to cut holes in a floor.

## Numbers

| | |
|---|---|
| Body | 0.68 m wide, 1.78 high, eye 1.62, crouched 1.0 |
| Jump | 1.42 m up, 3 m across at a sprint. Leave 2.4 m of landing or people sail past |
| Run-up | 2 m of straight floor before a takeoff |
| Mantle | 2.25 m, and 3.6 m out of a jump |
| Slopes | 38 degrees at most, or bots won't walk them |
| Windows | sill 0.9, gap 1.02 to 2.1 high, 0.75 wide or more |
| Doorways | 1.35 m wide. Bots need 1.2 |
| Low cover | 0.95 stops a crouched player's body and lets a standing one shoot |
| Lamps | 1.4 m off any wall, or the bake turns the wall black |
| Budget | 520k triangles drawn, 420k in the bake |

What things cost: two storeys of 12 x 14 m is 20k, a `mass` 3k to 6k, a skyline 6k, a plain box 12, a box with a bevel 44. Pass `bevel: 0` for anything big or far off. Forts is 493k with eight real buildings, so ten is about the limit.

## The loop

```sh
bun tools/mapcheck.ts <map> --shape    # 5 s. Reach, sight lines, spawns, budgets
bun tools/mapcheck.ts <map>            # and bots play it. Go on until it says good
bun test test/world.test.ts test/maps.test.ts -t <map>
bun tools/snags.ts <map>               # places that catch your feet. Under 0.3% is fine
bun tools/windows.ts <map>             # windows nobody can climb out of
bun tools/look.ts <map> <dir> --draft "x,y,z>x,y,z" ...   # pictures, and sheet.jpg with all of them
bun run bake <map>                     # the real light: minutes, and one at a time on this machine
bun tools/links.ts <map>               # jumps bots know. After the last change to anything solid
PORT=<your dev server> bun tools/posters.ts <map>
```

`look.ts` starts its own server. Add `--only` for just your views. Look at every picture at full size, next to the same ones of `rooftops`. Ask what looks bare, floating, repeated or dark.

Test your painted jumps: copy `test/forts.test.ts`, which sends a real player at each one, at a sprint and off a slide.

## Mistakes made here, so you needn't

- **A takeoff with a wall behind it.** The jump was 2.7 m, but there was 1 m to run in. The door now lines up with it.
- **Stepping stones too short.** A sprint jump clears 3 m and carries on. 1.5 m of stone was flown over every time.
- **A stair foot against a wall.** Nobody could turn onto it. `building` refuses that now.
- **Two floors at one height.** A bridge deck at y 0 on ground at y 0 flickers. Lift one by 2 or 3 cm.
- **Holes.** Cutting the ground isn't enough: a stair down needs walls round it and 2 m of air over it all the way.
- **Gables next to walls.** The roof hangs over its ends, and came through into the next room. Set `roof.over` below the wall's thickness.
- **Something under an open window.** A lean-to outside made it impossible to climb out.
- **Bare yards.** Buildings come furnished, ground doesn't. Give every 10 m of it something: a well, a woodpile, washing, beds of plants, a cart.
- **Sun along the map.** One side looks into it all match. Set `sunAzimuth` near 1.57 or −1.57 when teams start at the z ends.
- **Bounds too tight below.** Bots ignore any floor less than 1 m above `bounds.min` y. Leave 1.3 m under the deepest one.
- **Tinted water.** The colour of a tint on `water` or `river` colours the shallows, and the less green it has, the murkier the water: `ff` is clear to the bottom, `80` is a canal. On maps with rough water the red draws foam, so leave red at `ff` there.
- **Coarse bots.** With `wide.cell` at 0.75, bots miss stairs and doors under 1.6 m wide.
- **Lanes that skip a corner.** Points are walked between in order, so give each doorway and stair head its own.

## Towns

A row of flat-roofed boxes in different colours is boring, however well it plays. The player said so about Stacked: "those houses are so boring with little detail or texture".

- **Vary the outline first.** Upper floors that hang over the lane, rooms added on top, a half-built floor with bare columns, a house you run under.
- **Vary the roofs.** Terrace, tin, clay tile, a water tank, a shaded patio. Balconies and tin roofs are also places to jump to and grapple.
- **Vary the fronts.** Balconies, outside stairs, arches, shutters, screens, windows of more than one shape and size.
- **Add a few one-offs to steer by**, such as a church, a corner bar or a house still going up.
- **Then the surface.** Cracks, plaster off the brick, streaks under sills, grime along the bottom, pipes, meters, air conditioners. `weatherHouse` does all of it. Stone and steel need less, because they have texture already.
- **Keep busy art above head height** or off the long lines, so heads stay easy to see.
