# Building outdoor maps

Parts for ground, plants, vehicles, yard clutter and skies. They live in `src/world/parts/`. Man-made structures are in `docs/maps.md`.

Every part takes the kit first and a spot `p` as `[x, y, z]` at its foot. Yaw 0 faces +z and 1.57 faces +x. Triangle counts are drawn triangles, measured. A whole map gets 520,000 drawn and 420,000 in the soup.

## A map in one screen

```ts
import { ground, horizon, scatter, noise } from "../parts/ground";
import { pine, bush, tufts } from "../parts/green";
import { tractor } from "../parts/vehicles";
import { stoneWall, bale } from "../parts/yard";
import { MOODS } from "../parts/moods";

const land = ground({
  x: [-50, 50], z: [-60, 60], s: "grass",
  height: (x, z) => 3 * (noise(x / 26, z / 26) - 0.5),
  ways: [{ pts: [[-14, -70], [-10, 0], [-12, 70]], w: 6, lines: true }],
  rivers: [{ pts: [[30, -70], [26, 0], [34, 70]], w: 5 }],
  pads: [{ x: 10, z: -20, w: 20, d: 16, s: "soil" }],
  patches: [{ s: "leafLitter", where: (x, z) => 1.5 - Math.hypot(x + 30, z - 20) / 12 }],
  rim: { h: 14, w: 16 },
});

export const farm: MapDef = {
  id: "farm", ...MOODS.morning, /* name, bounds, lanes, spawns, posts, menu, reverb */
  build(k) {
    land.build(k);
    horizon(k, "hills");
    tractor(k, land.at(10, -20), 0.6);
    stoneWall(k, land, [[-20, 10], [0, 14], [4, 30]]);
    scatter(k, land, [-50, 50], [-60, 60], 80, 5, (p) => pine(k, p), (x) => x < -18);
    tufts(k, land, [-50, 50], [-60, 60], 800);
  },
};
```

Make `land` outside `build`, so spawns and lanes can use `land.at(x, z)`.

## Ground (`ground.ts`)

| Part | What it's for | Triangles |
|---|---|---|
| `ground(plan)` | land with roads, rivers, pads and patches blended in | 33,000 for 120 by 128 m |
| `boulder(k, p, r, h, { s, snow })` | cover you can climb. Flat on top | 220 |
| `stones(k, land, x, z, r, n)` | loose stones, for show | 44 each |
| `cliff(k, land, pts, { h, toward, snow })` | a rock face for a map's edge | 15 a metre |
| `horizon(k, kind, { r, y, tint, lit, gap })` | `hills`, `mountains`, `snowyMountains`, `forest`, `sea`, `city` | sea 400, forest 2,300, hills 4,600, mountains 6,300, city 9,400 |
| `scatter(k, land, x, z, n, gap, put, ok)` | up to `n` things at least `gap` apart, off roads and water | what you put |
| `hemIn(k, x, z, top)` | unseen walls round the edge | 0 |

What `land` can tell you:

- `at(x, z, up?)` is the spot on the ground. `y(x, z)` is its height alone, and `slope(x, z)` is 1 at 45°.
- `sit(x, z, r)` is the lowest ground under something `r` across. Put buildings at it.
- `clear(x, z)` is metres to the nearest road, river or pad. Below 0 is on one.
- `along(i, t, side)` is a spot on road `i`, with its yaw. Use it for lamps and parked cars.
- `water[i]` is the height of river `i`.

Options worth knowing:

- Way: `s` picks the surface, `track` makes two ruts, `lines` paints the road, `lift` raises it.
- River: `depth` 0.5 is waded and 2 is a trench. `frozen` makes ice you can run on, `dry` leaves the bed.
- Plan: `steep` is the rock that shows on slopes. `rim: null` leaves the edge flat, for a coast.
- Sea: put `horizon(k, "sea", { y })` below the land and let `height` fall away under it.

## Plants (`green.ts`)

Trunks are solid. Leaves stop neither bullets nor feet. All trees take `{ h, tint, far }`; use `far: true` past the edge.

| Part | What it is | Triangles (far) |
|---|---|---|
| `pine(k, p, { snow, scots })` | fir. `scots` is bare below with a ragged top | 380, scots 410 (110) |
| `broadleaf(k, p, { tint, wide })` | oak or lime. Autumn is `tint: 0xf09a3a` | 550 (80) |
| `birch(k, p)` | slim and white | 900 (90) |
| `olive(k, p)` | grey-green and gnarled | 530 (80) |
| `cypress(k, p)` | a dark flame, for lines and churchyards | 220 (60) |
| `palm(k, p, { lean })` | long fronds on a curved trunk | 490 (90) |
| `deadTree(k, p, { snow })` | bare wood | 750 |
| `jungleTree(k, p, { vines })` | roots you can take cover behind | 970 (150) |
| `bush(k, p, { r, cell })` | `cell` picks the leaves: broad, fir, olive, jungle, snow | 60 (16) |
| `fern(k, p)`, `bigLeaf(k, p)` | shade plants, jungle plants | 72, 88 |
| `clump(k, p, cell)` | one tuft: grass, straw, reed, flower, wheat | 6 |
| `tufts(k, land, x, z, n, { cell })` | many clumps in a box, off the roads | 6 each |
| `reeds(k, land, line, n)` | reeds along a bank | 6 each |
| `flowers(k, land, x, z, r)` | a drift of wild flowers | 60 at r 1.6 |
| `lilyPads(k, x, y, z, r)` | on still water at `y` | 150 |
| `hedge(k, a, b, { h, w })` | stops feet, not bullets | 40 a metre |
| `vineRow(k, a, b)` | a vineyard row. Stops feet | 38 a metre |
| `crops(k, land, x, z, kind)` | wheat, maize, cabbage, stubble | 10, 50, 25, 10 a square metre |
| `ivy(k, a, b, h, { thick, hang })` | on a wall. `a` is on the left as you face it | 9 a square metre |

## Vehicles (`vehicles.ts`)

All are `(k, p, yaw, { tint, worn })`. `worn` above 0.3 chips the paint and above 0.75 rusts it through. Every roof can be stood on.

| Part | Options | Stand at | Triangles |
|---|---|---|---|
| `car` | `kind`: hatch, saloon, estate, pickup | 0.95, 1.45 | 1,750 |
| `van` | `camper` | 2.3 | 1,300 |
| `boxTruck` | `open` lets you in the back, up a ramp | 3.3 | 1,950 |
| `bus` | `school`, `shut`. You can run through it | 3.0 | 3,300 |
| `tractor` | | 1.5, 2.7 | 2,050 |
| `combine` | | 3.4 | 2,850 |
| `excavator` | `turn`, `reach` | 2.1, 2.7 | 2,000 |
| `dumpTruck` | the bed is a small fort | 1.6, 2.9 | 4,100 |
| `wagon` | `kind`: box (open doors), flat, tank, hopper | 1.2 to 4.0 | 1,700 to 2,300 |
| `coach` | 18 m, aisle to run down. `lit` | 3.9 | 5,100 |
| `locomotive` | steam with a tender, or `diesel` | 3.2, 3.9 | 4,050, 1,900 |
| `track(k, a, b)` | rails. Put vehicles 0.16 above it | | 20 a metre |
| `narrowBoat` | `p` is at the waterline, as for all boats | 1.75 | 760 |
| `fishingBoat` | `ashore` props it up on land | 0.9, 2.85 | 2,900 |
| `skiff` | `over` turns it upside down | | 440 |
| `airliner` | 32 m, cabin with doors. `parts` for a wreck, `gear` to stand it up | wings, roof | 6,100 |
| `smallPlane` | `pitch`, `roll` | 2.2 | 1,350 |

Wrecks: `airliner(k, p, yaw, { parts: ["nose"], roll: 0.2 })`. The parts are nose, cabin, tail, left and right.

## Yard (`yard.ts`)

Runs take `land` and a line of `[x, z]` corners and follow the ground. On a flat map, pass `level(0)`.

| Part | Options | Triangles |
|---|---|---|
| `fence(k, land, line, { kind })` | rail, picket, board (blocks sight), wire, iron | 40 to 140 a metre |
| `stoneWall(k, land, line, { h, ivy, hedge, worn })` | 1.15 m high | 155 a metre |
| `sandbags(k, land, line, rows)` | 5 rows to crouch behind | 640 a metre |
| `barriers(k, land, line, kind)` | concrete, plastic, striped | 16, 16, 96 a metre |
| `poles(k, land, line)` | a telegraph pole at each corner, wires between | 540 a pole |
| `crate(k, p, size)`, `crates(k, p)` | one, or a pile to climb | 330, 1,700 |
| `pallet(k, p, yaw, { load })` | sacks, boxes, bricks | 110 to 2,000 |
| `barrels(k, p, n, wood)` | steel or wooden, from props | props |
| `bale(k, p, yaw, kind)`, `baleStack(k, p)` | round or square, or steps to climb | 360, 2,000 |
| `lampPost(k, p, yaw, { kind, on })` | street, old, twin. `on` adds a real light | 150 to 250 |
| `bench`, `umbrella` | | 400, 140 |
| `stall(k, p, yaw, { wares })` | fruit, pots, cloth, none | 650 to 2,000 |
| `tent(k, p, yaw, { kind })` | ridge, army (run through it), bell, marquee | 700 to 1,450 |
| `gravestone(k, p, yaw, kind)` | round, cross, slab, obelisk, angel | 40 to 130 |
| `campfire(k, p)` | with its light | 1,200 |
| `jetty(k, a, b, { rail })` | planks on stilts | 85 a metre |
| `carousel(k, p, { lit })` | 9 m across, run round inside it | 5,500 |
| `ferrisWheel(k, p, yaw, { r, lit })` | cars you can stand in | 7,400 |
| `coaster(k, land, line, { closed })` | `line` is 3D. You run along the track | 55 a metre |

## Moods (`moods.ts`)

Spread one into the map: `...MOODS.golden`. `lit("golden", 0.4)` turns the sun, where 0 puts it over +z. Bake again after changing the mood or the sun.

| Mood | Use it for |
|---|---|
| `highNoon` | clear shapes and short shadows. Safe for anything |
| `morning` | farms, villages, parks |
| `golden` | orchards, harbours, old towns. The sun is 10° up, so shadows are long |
| `dusk` | town edges with lit windows |
| `moonlit` | graveyards, forests, castles |
| `overcast` | industry and concrete. Give it colour in the paint |
| `storm` | rain. Add `water: "rough"` for open sea |
| `snowfall` | falling flakes. Use `snow` ground and `snow: true` trees |
| `mist` | swamps and lakes. Far things fade, so keep lanes under 70 m |
| `desertHaze` | sand, canyons, airfields |
| `tropical` | beaches and jungle. High sun, strong colour |
| `neonNight` | city streets. Bring your own signs and lamps |
| `indoorWarm`, `indoorCool` | halls lit by lamps. Outdoors they're only backdrops |

## New surfaces

Ground that hides its own tiling: `snow`, `grass`, `meadow`, `leafLitter`, `needles`, `jungle`, `soil`. Rock and wall: `greyRock`, `mossRock`, `massif` (far mountains only), `rubbleWall`, `castle`, `thatch`, `slate`, `siding`. The rest: `packIce`, `rust`, `carpet`, `tarmac`, `bark`, `river`, and the smooth `paint`, `glass` and `tyre`.

## Mistakes to avoid

- Don't lay flat slabs over `ground` for roads or yards. They flicker and catch feet. Use a way or a pad.
- Don't use `far: true` trees within 30 m of where people play.
- Don't let a map end in sky. Use a `rim`, `cliff` or tree line, then a `horizon`, then `hemIn`.
- Don't make slopes steeper than 45° where people should walk.
- Don't light more than about 20 lamps.
- Don't hang weak lamps high. Under a roof use power 25 to 35 at 3 m up. Power 14 at 7 m left a hall black in `indoorCool`.
- Don't put a dark mood over dark ground. Put a person at 60 m in a screenshot and look for the head.
- Don't use `gravel` for a yard. It's orange sand. Use `soil`, `grit` or `tarmac`.
