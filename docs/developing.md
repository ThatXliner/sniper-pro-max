# Working on Sniper Pro Max

Where things live, how the bigger parts work, and the tools for changing them. To get the game running first, see the [README](../README.md). The owner's design rules are in [design.md](design.md), and the rules for agents in [AGENTS.md](../AGENTS.md).

## Where to change things

| You want to change | Edit |
| --- | --- |
| Rifles, sidearms, attachments, knives, grenades, bot difficulty, tuning sliders | `src/game/config.ts` |
| What you carry in a life, and when a change to it counts | `src/game/outfit.ts` copies your two guns, knife, grenade and character at each spawn |
| How long you wait after dying | `WAIT` in `src/game/respawn.ts`. Nobody comes back until they press the key, and `server/room.ts` turns down anyone who asks too soon. In a ranked match, staying out for `GRACE` seconds loses it |
| Looking around without a body | `src/game/freecam.ts`. `flies()` says who may do it and when. The match and the lobby both use it, and nothing about it is sent to the server |
| Movement feel | `src/game/player.ts`. `bun tools/hop.ts` prints the speed through a sprint, jump, slide, sprint chain. `bun tools/snags.ts rooftops` lists the places where a runner gets caught on something they could step round. `bun tools/windows.ts` runs at every window and lists the ones you can't climb out of |
| Bot architecture and lifecycle | [How the bots work](bots.md). Start at `Squad.update` and `Bot.step` in `src/game/bots.ts`. |
| State transitions, perception, memory, personality, shooting and callouts | `src/game/bots/`. Fear and route learning live in `src/game/fear.ts` and `src/game/routes.ts`. |
| How bots from Normal up get about | `src/game/footwork.ts`. Each one drives your own legs from `player.ts` with a keyboard it presses itself (`src/game/pad.ts`), so your limits are theirs. `bun tools/legs.ts` plays every map and prints how they moved (`LEVEL=normal` for another level), which ways they went that can't be walked, whether anyone got stuck and what it cost. `bun tools/watch.ts souk 20 out.mp4` films them |
| The jumps, climbs and drops they know | `src/game/links.ts`, found by trying every edge of the floor with `bun tools/links.ts`, which writes `src/world/links/<map>.json`. Run it with the map's name after you change a map, or its bots go back to walking there. Each map has its own file, so you can run several at once. It takes 5 to 20 minutes a map |
| Where clever bots lean and smoke | `src/game/tactics.ts` |
| Which guns bots pick, how they work the trigger | `src/game/arsenal.ts` |
| How teams learn where somebody is camping, and how a bot remembers its own killer | `src/game/haunts.ts` and `src/game/grudge.ts` |
| What a potato, a paintball and a firework do where they land | `src/game/throws.ts` for the rules, `src/game/mess.ts` for how it looks |
| How a hit of yours looks and feels: the white flash, the lean, the hang before a body flies, the shake in your hands | `FEEL` in `src/game/punch.ts`. It's only a picture: nothing in the match reads it |
| Explosions: the fire, the smoke it leaves, the pieces that fly off | `fireball` and `explode` in `src/game/fx.ts` for what's thrown where, `src/engine/fire.ts` for how fire and smoke look, `src/game/blast.ts` for the pieces and how anything loose bounces. A blast's own place throws its dice, so it's the same on every screen. `bun tools/blasts.ts` photographs one a moment at a time, times ten and measures how much they hide |
| Kill names and points | `src/game/score.ts` |
| Zombies: the waves, and what each kind does | `src/game/zombies.ts`. `bun tools/zombies.ts` plays runs with no browser, for a perfect Scout and for ordinary players, with and without building |
| Zombies: how they get to places nobody can walk to | `src/game/ways.ts` finds the ways up and `src/game/climbs.ts` climbs them. What they learn about the ways in is `src/game/wits.ts`. `bun tools/perches.ts` checks the castle for places they can't reach, and fails if there are any |
| Zombies: what can be built, what it costs and what it does | `WORKS`, `SENTRY`, `MOUNT` and `STRIKE` in `src/game/works.ts`, which the game and the server share. Where things stand is `src/game/bases.ts`. Aiming a strike is `src/game/spotting.ts`, the controller you hold for it `src/game/controller.ts`, and its picture of the ground `src/engine/overhead.ts`. How they look is `src/game/worksite.ts`, and the castle's stages are in `src/game/stages.ts` |
| Zombies: the places a run grows through | `src/game/bases.ts` says which comes after which. `src/game/growth.ts` gets the next one ready behind the one you're on, a little every frame, and `moveIn` in `src/game/game.ts` swaps it in. `src/game/settle.ts`, shared with the server, says when it's wanted and where people end up. The places where walls give way are `src/world/maps/drawbridge/seams.ts` (the map leaves the opening, a ward fills it), and `src/game/weak.ts` draws them wearing down. The maps are `drawbridge-camp` to `drawbridge-moat`, then `drawbridge` itself, in `src/world/maps/drawbridge/`; bake them like any other |
| Zombies: the ruins that can be repaired | A place with ruins repaired goes by its map and theirs, as in `drawbridge-fort+tower+farm`, and every tool that takes a map takes that too. `REPAIRED` in `src/game/bases.ts` is what each adds, `src/world/maps/drawbridge/repaired.ts` is how it looks. Each has one small piece of baked light that every step shares (`src/world/patches.ts`): `bun tools/bake.ts drawbridge-camp+tower,drawbridge-camp+farm` |
| The sandbox: marker, bots, switches | `src/game/sandbox.ts` for the rules, `src/ui/sandbox.ts` for its part of the paused screen. Its keys are `TWEAKS` in `src/engine/keys.ts` |
| Your all-time stats | `src/game/career.ts` keeps them, `src/ui/record.ts` shows them |
| Which moments get clipped, what they're worth and what they're called | `TABLE` in `src/game/moments.ts` |
| Highlights: the reel after a match, the Highlights tab | `src/ui/reel.ts` |
| Highlights: what gets written down while you play | `src/game/tape.ts`, and `src/game/reel.ts` for which parts are kept. `bun tools/reel.ts` measures what it costs |
| Highlights: playing a clip back, and where the outside camera goes | `src/game/replay.ts` and `src/game/director.ts`, put on the page by `src/game/theatre.ts`. `bun tools/cinema.ts` plays matches to get real clips, then says how well the outside camera shows every kill in them, or films them |
| Highlights: captions, video files, what's kept on this device | `src/engine/overlay.ts`, `save.ts` and `shelf.ts` |
| Maps | `src/world/maps/`, then add a line to `src/world/catalogue.ts`. See [Adding a map](#adding-a-map) |
| Materials | `src/world/surfaces.ts` |
| What makes a room look lived in | `src/engine/room.ts` darkens where things meet, throws lamp shadows and keeps the sky from shining in through the roof. It reads `src/engine/nearness.ts`, which works out on a worker how far everything is from the nearest wall, floor or furniture, at map load and only under a roof. `trod.ts` wears floors and `worn.ts` paint and cloth |
| Bells: how they swing and ring, and who draws them | `src/game/bells.ts` and `src/engine/bells.ts`. Every screen works them out from the rounds it already sees fly |
| How bodies run, jump and slide, as others see them | `src/game/gait.ts` for legs, `src/game/handling.ts` for hands working a gun, and `src/game/rig.ts` for the rest. `bun tools/strides.ts` prints how far feet slip, how much heads bob and what a pose costs. `PORT=5173 bun tools/moves.ts out run,sprint` films the moves in `tools/scenes.ts` while `bunx vite` runs. `bun tools/motion.ts` rebuilds the recorded strides |
| How your gun sits, sways, runs and kicks | `src/game/viewmodel.ts`, on the curves and springs in `src/game/ease.ts`. `bun tools/hands.ts` films any gun doing anything, in the real game, as a video and a strip of stills |
| What your hands do in a reload, a bolt pull or a draw | `src/game/acts.ts`. A gun that loads one round through a bolt is `turnbolt` in `config.ts`, and its reload is `breechload()` there. The muzzleloader's drill is in `src/game/drill.ts` |
| Where each hand holds each gun | `src/game/hands.ts`, which closes the fingers until they touch |
| Rifle, attachment, knife, grenade and soldier models | `tools/blender/models.py`, then `tools/blender/icons.py` to redraw the loadout pictures. The bare hand it puts a glove on comes from `tools/blender/hand.py` |
| What a player can tune in the picture, and what High, Medium and Low pick | `src/engine/graphics.ts`. The engine takes it through `setGraphics` in `src/engine/pipeline.ts`. What every part of a frame costs, and why it does or doesn't have a setting, is in [graphics-settings.md](graphics-settings.md). No level may make anybody easier to see through fog, smoke or the dark |
| How Auto finds the best picture a computer keeps up with | `src/engine/autotune.ts`, which only watches and asks. `tune` in `src/game/game.ts` says what counts as play and makes the changes at a calm moment. Its `STEPS` is every step down in order of how much you'd notice it. A level the player picks with Auto on goes in `pins`, and `around` starts the tuning of everything else again. Tools that save settings before a page loads need `auto: false`, or it may change the graphics under them |
| Front page | `src/ui/menu.ts`: the home screen, and the Against bots, Ranked, With friends and All rooms pages that open over it. The rooms come from `/live/status` through `src/ui/rooms.ts`, the loadout card on the right is `LoadoutCard` in `src/ui/kit.ts`, and the map picker is `src/ui/maps.ts`. Until a player has done The basics (`src/game/presets.ts`) the big button plays them; `startBasics()` is where they start. The row of guns in a paused match is `src/ui/lobby.ts`, and comes up in a match from `src/ui/hud.ts`. `bun tools/posters.ts souk` retakes a map's poster |
| Loadout screen | `src/ui/loadout.ts`, with the damage graph in `src/ui/damage.ts` and the recoil sketch in `src/ui/recoil.ts` |
| The gun in pictures on the paused screen | `src/ui/glance.ts` |
| Accounts: passkeys, sessions, what the server keeps | `server/accounts.ts` |
| Accounts: sending stats, asking what to merge | `src/net/account.ts`, panel in `src/ui/account.ts` |
| Which settings an account carries | `YOURS` in `src/game/config.ts` |
| What gets counted in Umami (analytics.bryanhu.com) | `src/net/stats.ts`, tag in `index.html` |
| Characters, one power each | `src/game/characters.ts` for the numbers, `src/game/gadgets.ts` for what they do. What each wears is a kit in `soldier()` in `tools/blender/models.py`, put on a body by `dressActor` in `src/game/models.ts` |
| Keys and their defaults | `src/engine/keys.ts` |
| How guns kick | `src/game/recoil.ts`, shared by the match and the shooting range in `src/game/range.ts`. A gun's `blow` in `config.ts` adds what a very big round does, and `heft` how heavy it is to carry |
| The live server: its address, files and sockets | `server/serve.ts`, started by `server/main.ts` |
| The live server: which maps it keeps ready | `server/grounds.ts`, with the slow part on a thread of its own in `server/surveyor.ts` |
| Live games: seats, scoring, what the server accepts | `server/room.ts` |
| Ranked: the checks on what a browser claims | `server/verify.ts` |
| Ranked: ratings, the queue and who gets matched | `src/net/glicko.ts` (the maths and the tier names), `src/net/queue.ts` (the range and the pairing), `server/ratings.ts` (the database), `server/ladder.ts` (who is waiting) |
| Ranked: the queue, the cards and the rank on your screen | `src/net/search.ts`, `src/ui/ladder.ts` |
| Live games: messages and round length | `src/net/protocol.ts` |
| Private rooms: the rules, bans, clamping, what a gun does in a room | `src/net/rules.ts`. The lobby is `Room.lobby` in `server/room.ts` and its page is `src/ui/lounge.ts` |
| Live games: what your screen does with them | `src/net/live.ts` |
| Sounds | `tools/audio/build.py` |
| Sounds players pick for themselves | `src/engine/own.ts` |

## How live games work

`bun run dev` also starts the live server on port 8102, and Vite passes `/live` through to it. One Bun process holds every room. It runs the bots, health, kills, score and clock 40 times a second, and sends everyone a picture 20 times a second.

The shooter's own screen decides whether a shot hit, so you never have to lead for lag. The server then checks that the target was alive, on the other side and in the same life, and caps the damage at what the weapon can do. A potato, paintball or firework also lands on the shooter's screen. The server allows one landing for each shot, no farther off than it could have flown, and works out for itself who a firework lit up. Bot bullets are judged on the screen of whoever they were fired at. This keeps honest players happy but only lightly guards against cheats.

Any live game can be private. Its room code is seven characters: the first two say which map and kind, the rest keep strangers out. `src/net/invite.ts` makes and reads them.

A private live game is a lobby first: its owner (whoever has been in longest) sets the map, seats and bots for each team, and the rules in `rules.ts`, and starts the match. The server owns the rules and sends them to every screen and every bot. After a match everyone comes back to the lobby. When the owner picks another map, the lobby keeps the old one until the new one is built, and goes back to it if that fails. No match starts in between.

The server builds a map when somebody first joins a game on it. That takes from half a second to a few seconds, on a separate thread, so matches on other maps carry on. It keeps every map with people on it, and the six others used most recently.

`/live/status` lists how many people are in open games on each map, and how many are playing or waiting for a ranked match.

## How ranked works

Ranked is a 1v1 for people with accounts, set in `RULES.ranked` in `src/net/protocol.ts`: first to 7, or ahead after 3 minutes, and a tie plays on until the next kill. Nobody can start one by hand and no bot ever holds a seat.

"Find a match" opens a socket to `/ranked` and puts you in the queue while you warm up on a bot that counts for nothing. Your range starts at 75 rating points either side and grows by 40 every 10 seconds, until after 2 minutes anyone will do. Two people match when either one's range reaches the other. The server picks the map and builds it, then makes a room for those two accounts and tells both where it is. If the map can't be built, or one of them leaves before it's ready, whoever is left stays in the queue. Coming back to the queue while your match is on sends you to it.

Ratings are Glicko-2, one match to a period, kept in `data/accounts.db` beside the accounts (the `ratings` table, and `matches` so a result counts once). Everyone starts at 1500 with a deviation of 350, and shows "Placing" until it's down to 110, about nine matches. The tier names are in `TIERS` in `src/net/glicko.ts`. The server works out the winner from its own score, never from what a browser says.

Somebody who drops out keeps their seat for 20 seconds, and the room tries them again as soon as they reconnect. After that it counts as a loss. The same goes for a connection that stays open but says nothing.

A ranked room doesn't take a browser's word for a hit. It needs a shot of that gun from that player lately, fired from about where they were standing, along a path that ends at the victim's body, with nothing solid in the way that the gun can't get through. The damage is the gun's own, and a gun can't fire faster than it cycles. A knife has to be within reach, and a grenade has to have gone off near its victim. Positions that no body could have moved to are ignored, and you can only spawn at one of the map's spawns. `test/ranked-room.test.ts` has the cases.

## How accounts work

An account is a name and one or more passkeys, with no email or password. It lives in SQLite at `data/accounts.db`, beside the built site rather than in it, so a deploy never touches it. `deploy/publish.sh` saves a copy as `accounts.db.bak` before it puts a new server in place.

Each browser keeps its own tally and never rewrites it. What it gains goes up in batches, and the account adds each batch once, so a lost reply or a second tab can't count a kill twice. Signing in on a browser with stats the account hasn't seen asks before adding them. Settings are simpler: the last ones saved anywhere win, and signing in where they differ asks which to keep. Saved zombie runs go slot by slot: whichever copy was touched last wins, and an emptied slot counts as a touch (`src/game/runs.ts`, the `runs` table).

A passkey belongs to the host it was made on, so one made on localhost won't open an account on guns.bryanhu.com.

## How highlights work

The game never films anything. While you play it writes down where everybody is, where you're looking and what happens, and forgets everything but the last half minute. When something good happens it keeps those seconds and a little of what follows, and moments close together become one clip. K records for as long as you like, up to two minutes, and L keeps the last 20 seconds.

A clip is played back by the game itself, with its own bodies, guns, smoke and sounds, either through your eyes or from an outside camera. That camera is worked out for the whole clip before it starts, which is how it stays out of walls and seldom cuts. It lines up over your shoulder before a shot, and for the best kills it goes along with the round, watches them fall in slow motion and comes back to you. A video file is only made when you ask for one, a frame at a time, so a slow computer makes the same 1080p file as a fast one.

Clips are kept in the browser's IndexedDB, up to 60 MB. When that's full the weakest of the game's own picks go first, and what you recorded yourself is never thrown out. Nothing is uploaded or counted.

A clip only plays between the walls it was made in, so changing a map's geometry clears the clips from it. Changing the lists at the top of `tape.ts` clears every clip, since `FORMAT` is worked out from them.

Video files have the guns and the map in them but no music. Without WebCodecs a file is recorded as the clip plays instead, and without `MediaRecorder` either there's no Save. A browser that can't write MP4 saves WebM.

## Adding a map

Nothing about a map loads until somebody plays it. The menu, room codes and the server's status only read the catalogue, `src/world/catalogue.ts`, which has each map's name, blurb and size, and says where to fetch the rest. Nothing in the catalogue may import a map outright.

1. Write `src/world/maps/<id>.ts` with a `MapPlan` as its default export. `sound` picks the background sound from the sets in `SPACES` in `src/engine/space.ts` and the music from `SCORES` in `src/engine/music.ts`, which also holds music a map has to itself (Big Ear's), and `space` changes how the map rings if the background sound's own way doesn't suit it.
2. Add a line at the end of the catalogue. Room codes count on the order.
3. Run `bun tools/links.ts <id>` and add `links: () => import("./links/<id>.json")` to the line.
4. Run `bun run bake <id>`, then `bun tools/posters.ts <id>` while `bun run dev` runs.
5. Run `bun tools/mapcheck.ts <id>` and `bun test test/maps.test.ts`. Then `bun tools/flicker.ts <id>` lists surfaces that share a plane and flicker as you move; end one where the other starts, or give the hidden one `draw` to move only what's drawn.

The tools that go through maps (`bake`, `posters`, `links`, `mapcheck`, `snags`, `windows`, `bots` and `legs`) take one name or several, as in `souk,dunes`, and load only those. Without a name they do every map.

## After changing a map

Lighting is baked. Rebake whenever you move geometry or lamps:

```sh
bun run bake souk                       # full quality, a few minutes
bun run bake souk --rays 48 --step 1    # draft, about 30 seconds
```

`bun test` checks the shape of every map: that bot positions are reachable, that walls face outward, that the bots' jumps still work, and that its picture, light and sounds are there. The long matches and random walks run on the first six maps only, listed in `test/originals.ts`. `tools/mapcheck.ts` plays matches on the others.

## Deploying

Pushing to `main` deploys the game to https://guns.bryanhu.com. On big-mac, the vanityctl service `sniper-pro-max` checks `main` every minute. When it finds a new commit, it pulls it into `~/Developer/sniper-pro-max/repo` and builds it (the build type-checks; tests run before the push, not here). The last build step, `deploy/publish.sh`, copies the site to `site/` beside the checkout and replaces `server.js` when the server code changed. Everything the server needs is in that one file, the maps too: `bun build server/main.ts --target bun --outfile build/server.js` makes it, and `test/grounds.test.ts` starts one and plays on it. vanityctl restarts the server only when `build/server.js` changed (`deploy.restart` is `when-changed`), because a restart ends every live game. `data/` holds the accounts and sits outside the checkout, so a deploy never touches it.

A commit that fails is recorded and left alone until a newer one arrives. `deploy/deploy.sh` shows the latest deploys and what the site answers. On big-mac, `vanityctl deploy logs sniper-pro-max` has the full log, and `vanityctl deploy sniper-pro-max --retry` runs a failed commit again.

## Rebuilding assets

`bun run assets` downloads the Poly Haven sources into `assets-src/`, which git ignores. `bun tools/motion.ts` and sound rebuilds also need the packs named in [`CREDITS.md`](../CREDITS.md) in that folder. The finished files are already in `public/`, so you only need this to change them. `bun tools/even.ts` takes the broad light and dark patches out of the scans that walls and floors are made of, or they'd show as stripes wherever one repeats. Add a new scan to `EVEN` in there if you can see it repeat.

`/dev.html` shows the models and rig poses on their own, and `/moves.html` is an empty floor for bodies to move about on. `tools/play.ts` runs scripted steps in headless Chrome and saves screenshots. `bun tools/record.ts tools/driver.js out.webm annex 45` records a bot playing, with sound.

What a first visit downloads is in this order: the sky, the baked light, and the pictures and models in the map's `needs` list, all before the map is built. Then everybody else's guns, and last what offline play keeps. The list is in `public/bake/<map>.json`. A bake writes it, and `bun tools/bake.ts --needs` writes only the lists. One that's out of date does no harm, but the map loads a little later. Skies are packed by `tools/pack-sky.ts`, which loses nothing.

After you touch a shader, a material or the loading of a map, run `bunx vite build`, then `bun tools/loading.ts dist highwater --cold`. It loads the map with shaders the Mac has never built, which is what every player gets after such an update, and prints each freeze. Then it plays, and every line should end in `0 new shaders`: a shader first built in a match stops the game while it builds. Without `--cold` you only see your own Mac's cache, and a page that hangs for half a minute looks fine. Run it with `--in zen` or `--in firefox` too, since Firefox builds shaders one at a time.

`bun tools/match.ts roam normal` plays a three-minute match in headless Chrome and prints how it went: kills, deaths, damage taken, how often enemies came near or aimed at you, and frame rate. Use `camp` instead of `roam` to sit on one spot. Run it before and after you change the bots. For numbers that don't jump around, `bun tools/bots.ts 12` plays 12 minutes on every map at every difficulty without a browser. Put `SEED=1` in front to play the same matches again.

A bot's round is its gun's round: the same speed, drop, penetration and damage as yours, at every level. A level only changes what the bot decides and how well it aims, and no table holds bullet speed or damage. From Normal up, bots have your legs, and `moves` in the `DIFFICULTY` table says which moves a level knows: Normal and Sharp start with the basics. Sweaty and Pro Max have the full set, as do individual bots rolled as sweaty on mixed levels. Sharp uses the previous Normal profile. Most Normal bots plant between quick side steps. The upper levels combine faster reactions with tactics listed under `craft`. Sweaty uses the full set of movement tricks and fights independently. Sweaty Pro Max trades kills, calls out sightings, and pairs a bot holding your angle with one coming around. Every level can still react to the same gunfire or a perch that keeps getting kills. The top two also hear you sprint nearby, go where you were headed instead of where you were, and lose less of their aim when you run. A clever bot already watching the place you step out of has a head start on its aim (`hold`), so a corner somebody heard you run up to is a bad one to come round. No bot ever uses a character's power: those are only for people. Their legs have your speeds and your stamina, and the levels that know how get wall runs and the second jump only when you play with Flow legs. A gun that's down for a sprint can't fire, and theirs opens up on the move as yours does. They wait at least `lag` after picking you out before taking an aimed shot. In solo your own side only gets the grenades, or it would win the match for you. Anything that would feel unfair if you missed it, such as a pin being pulled, goes through the `cue` hook, which live games send to everyone.

From Normal up, a bot can respawn remembering where its killer was. It may take a covered way there that avoids where it fell. It gives up when word comes in that the killer moved, the killer dies, or the memory gets old. The rest of the team still responds to evidence from a particular spot. A streak across several streets makes each street its own problem.
