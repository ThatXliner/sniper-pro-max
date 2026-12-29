# What a frame costs, and which parts get a setting

Everything that takes time in a frame, and whether a player can turn it down. A part gets a setting only if turning it down clearly saves time somewhere, or if some players would want it gone for how it feels. The rules every setting keeps:

- High looks exactly the way the game was made.
- Smoke, fog, darkness, leaves and cover are just as thick at every level.
- Nothing that shows where somebody is may come or go with a setting. That goes for shadows, tracers, muzzle flashes and cloth that gets brushed aside.
- Breaking glass, falling things and sounds change a fight, so they're the same for everybody.

The numbers come from an Apple M1 Ultra at 2560 by 1440, where a frame at High takes 4 to 6 ms on the graphics card and the page works 5 to 6 ms on one in a busy fight. Other computers will differ. "Card" is the most a setting could ever save, with the part taken right out: the middle of six views on each of five maps (`bun tools/frame-parts.ts gpu`). Under 2% can't be told from noise. "Page" is the processor's time in a fight with bots, a blast every 0.7 s and things breaking (`bun tools/frame-parts.ts cpu`). A dash means it wasn't timed alone. What the settings themselves save is in `src/engine/graphics-cost.json`, timed by `tools/graphics-cost.ts`.

## The picture as a whole

| Part | Card | Page | A setting? |
|---|---|---|---|
| Number of dots | 45% at Soft | none | **Picture sharpness** |
| Smoothed edges | 16% | none | **Edge smoothing** |
| Pictures on floors and roads kept sharp at a slant | 3 to 5% | none | **Far floors and roads**, new |
| Fog and sunbeams | 17 to 25% | 0.02 ms | **Fog detail** and **Sunbeams**. Fog only gets coarser, never thinner |
| Blurring the fog smooth | 2 to 3% | none | No. It would show as speckle, and Fog detail already saves more |
| Corner shading | 6 to 19% | 0.02 ms | **Soft corner shading** |
| Bloom and glare | 2 to 4% | 0.05 ms | No. Glare hides people, so it has to be the same for everybody |
| Film grain | under 1% | none | No. It's too faint to notice, and turning it off saves nothing |
| Colour fringe and stretch at speed | only while you're fast | none | Already **Speed effects**, outside Graphics |
| Scope blur, flash, hurt and slow-motion effects | only while they're on | none | No. They're part of the fight |

## Light

| Part | Card | Page | A setting? |
|---|---|---|---|
| Sun shadows, their size | under 1%, up to 270 MB of memory | none | **Shadows** |
| Soft edges on sun shadows | 2 to 4% | none | No. Without them every shadow has steps along it |
| Shadows of people and moving things | 1 to 3% | 0.7 to 0.9 ms | No. They show where people are. Drawing them every other frame was tried and saved nothing, because everything still has to be put in its place |
| Lamps, and light that has bounced | - | none | No. It's worked out before the map ships, and it sets how dark the dark is |
| Furniture shadows, floor shine, rooms behind windows | 7% indoors | none | **Indoor detail** |
| Sun and shade colours | under 1% | none | **Light colour** |
| Light on edges and through cloth | under 1% | none | No. Part of Light colour |
| Glow round the sun | 1 to 2% | 0.02 ms | Part of **Sunbeams** |
| Flash of light from shots and blasts | - | none | No. It shows where a shot came from |

## The map

| Part | Card | Page | A setting? |
|---|---|---|---|
| Dirt low on walls, and blotches | 2 to 5% | none | **Dirt and wear**, new |
| Wear on paint and metal | 0 to 2% | none | **Dirt and wear** |
| Trodden floors, scuffs and stains | under 1% | none | **Dirt and wear** |
| Rust, damp and puddles | under 1%, 10% in the rain | none | **Dirt and wear** |
| All four together | 4 to 5%, 13% in the rain | none | **Dirt and wear** |
| Cracks and joints you can see into | 4% | none | **Crack depth** |
| Water, all of it | 4 to 7% where there's water, 0 elsewhere | none | No. What's left of a plain one still has to be drawn |
| Foam, small ripples, light on the bottom | 1% on a map full of water | none | No. It saves nothing |
| Reflections in water | 3% where there's water | none | **Water reflections**, there already |
| Rain, splashes and snow | 1% | 0.03 ms | No. It hides people a little |
| Leaves and grass | 2 to 4% where there are any | 0.02 ms | No. People hide in them |
| Wind in leaves and cloth | under 1% | 0.01 ms | No. It saves nothing, and with everything else still, a curtain somebody brushed past would stand out |
| Furniture, cars and other scanned things | 2 to 8% | 0.2 to 0.7 ms | No. They're cover |
| Small ones: crumbs, cups, books | under 1% | 0.05 ms | No. It saves nothing |
| Scanned things over 40 m away | 0 to 3% | 0.4 ms at most | No. They're cover too. Simpler far models would be a change for everybody, not a setting |
| Dirt, posters and paint laid over walls | 1% | 0.02 ms | No. It saves nothing |
| Glass | under 1% | 0.02 ms | No. It breaks, so it's part of the fight |
| Sky and far scenery | - | - | No. It's one plain layer, and it's what people stand out against |

## Things that move, break and fly

| Part | Card | Page | A setting? |
|---|---|---|---|
| Fire and pieces in a blast | only near one | in the line below | **Explosions** |
| Dust, sparks, casings, fire and bullet holes | 10% with a dozen hits in your face | 0.25 to 0.45 ms | **Sparks and chips**, new. It saves next to nothing (0.1 ms in the worst burst) and is there for people who want a cleaner screen. Dust and smoke stay |
| Smoke | - | under 0.01 ms | No. People hide in it |
| Bells, lamps, boats and hung cloth | 1% | 0.01 to 0.06 ms | No. It saves nothing |
| Loose things falling | under 1% | up to 0.2 ms | No. Same for everybody |
| Machines, vents, punched walls, broken glass, thin ice | under 1% | under 0.02 ms each | No. Same for everybody |
| Drinks, glitter and stains | - | 0.01 ms | No. It saves nothing |

## People and the rest

| Part | Card | Page | A setting? |
|---|---|---|---|
| Bots, their thinking and bodies | 1% | 1 ms | No. A body moving less smoothly far away would be harder or easier to hit |
| Your gun and hands | 1% | 0.2 ms | No |
| Moving, bullets, grapples | none | 0.15 ms | No. That's the game |
| Numbers and marks on the screen | - | 0.2 ms | No |
| Recording for clips and the kill replay | none | 0.02 ms | No. It saves nothing |
| The replay itself | the same as a frame | the same | No. It's over in seconds |
| Working out where sounds are | none | under 0.01 ms | No |
