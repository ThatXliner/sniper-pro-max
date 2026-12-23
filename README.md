# Sniper Pro Max

An arcade sniper FPS for the browser. Every rifle is unlocked, a body shot kills at any range, and matches take about five minutes.

```sh
bun install
bun run dev      # http://localhost:5188
```

Use Chrome or another browser with WebGL 2.

## Where to change things

| You want to change | Edit |
| --- | --- |
| Rifles, attachments, knives, grenades, bot difficulty, tuning sliders | `src/game/config.ts` |
| Movement feel | `src/game/player.ts` |
| Bot behaviour | `src/game/bots.ts` |
| Kill names and points | `src/game/score.ts` |
| Maps | `src/world/maps/`, then list the map in `src/world/build.ts` |
| Materials | `src/world/surfaces.ts` |
| Rifle, attachment, knife, grenade and soldier models | `tools/blender/models.py`, then `tools/blender/icons.py` to redraw the loadout pictures |
| Loadout screen | `src/ui/loadout.ts` |
| Sounds | `tools/audio/build.py` |

## After changing a map

Lighting is baked. Rebake whenever you move geometry or lamps:

```sh
bun run bake souk                       # full quality, a few minutes
bun run bake souk --rays 48 --step 1    # draft, about 30 seconds
```

`bun test` checks that every bot position is reachable, that walls face outward, and that movement keeps its speed rules.

## Deploying

`deploy/deploy.sh` tests, builds and copies the game to big-mac, which serves it at https://guns.bryanhu.com. The host runs `deploy/server.py` as the vanityctl service `sniper-pro-max` on port 8101. If you change `server.py`, also run `vanityctl restart sniper-pro-max` there.

## Rebuilding assets

`bun run assets` downloads the Poly Haven sources into `assets-src/`, which git ignores. Sound rebuilds also need the packs named in `CREDITS.md` in that folder. The finished files are already in `public/`, so you only need this to change them.

`/dev.html` shows the models and rig poses on their own. `tools/play.ts` runs scripted steps in headless Chrome and saves screenshots. `bun tools/record.ts tools/driver.js out.webm annex 45` records a bot playing, with sound.
