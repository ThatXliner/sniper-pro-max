# Design rules

The owner's standing decisions about how Sniper Pro Max plays, sounds and looks. Check a change against the section it touches before building it. Each rule says why, so you can judge cases it doesn't name. For how the code is laid out, see [developing.md](developing.md); for how to work in the repo, see [AGENTS.md](../AGENTS.md).

## Guns

**Two rules for balance.** Every gun feels distinct, and it's a fast sniper game, so moving, aiming down sights and reloading never feel sluggish. Only the Barrett and the BFG 50 may be heavy. Every gun and attachment should be the best pick for some way of playing; everything is unlocked from the first match, so there should be few combinations that are good everywhere. Run `bun run balance` (`tools/balance.ts`) before and after any stat change. It flags twin guns, guns that are best at nothing, and slow guns outside `HEAVY`. Its limits (move ≥ 0.93, ADS ≤ 0.28 s, reload ≤ 3 s) were an agent's first guess; the owner sets the real numbers by feel.

**Quick-scoping stays easy.** A shot counts as scoped at 62% ADS (`scoped = this.ads > 0.62` in `game.ts`). Don't slow ADS across the board or force a full scope. Hip-fire spread exists to separate snipers from shotguns up close.

**No random misses.** Apart from hip-fire, no dice roll makes an aimed shot miss: movement, jumps and slides don't widen scoped shots, and scope sway only moves the crosshair. A miss should always be the player's fault. The two exceptions are flavour: the Brown Bess's `flint.wander` (0.5°) and full-auto bloom (`auto.bloom` builds `recoil.heat` on the AK, M16 and PPSh). A gun that needs a drawback gets it from handling, drop, damage or timing.

**Flat snipers, drop on old guns.** Intervention, AWP, Barrett, BFG 50, Dragunov and Scout fly flat, so you pop heads without thinking about drop. Mosin, Sharps and Brown Bess keep drop, because working it out is their fun. Don't add drop to a sniper without asking. All guns share one `GRAVITY`; drop comes from bullet velocity.

**Attachments make playstyles.** A gun with its parts should play like a new gun (an AK with a bipod is a light machine-gun turret), not the same gun with better numbers. Every part has a realistic upside and a downside that bites on the guns it fits, and none is a recoil fix. Automatic and burst fire keep their braced climb. Work is tracked in issue #27.

**Melee one-hit kills cost something.** Every melee weapon kills in one hit from behind. A one-hit kill from the front has a clear price: the machete, kukri and bat are slow, the bottle breaks, and the KA-BAR has short reach (1.9 m; the bottle stays the shortest at 1.75 m). The fast light ones (karambit, hammer, stick) take two hits from the front. The bayonet keeps the longest reach (3.4 m), which is the Bess's reason to carry it. Kill windows open on the press, and the swing on screen is timed from the window. Measure with `tools/knife.ts` (`KNIFE` env overrides), five seeds or more.

## Bots

See [How the bots work](bots.md) for the state machine, personality distribution, memory lifetimes and teamwork diagrams.

**Difficulty changes decisions, never mechanics.** A bot plays like a person holding the same gun: its rounds have the gun's real speed, drop and damage, and it moves only in ways a player can, at the same speeds, acceleration and stamina. Levels tune reaction time, aim error, settle time, peeking, pushing, grenade choices and `craft`. Express a difference as a decision (when to strafe, stand or peek), never as a bot-only number. Bots use your legs setting. Tactics should come from the situation, not be done for their own sake.

**Teamwork is for Sweaty Pro Max.** Sweaty bots can use every movement trick and take openings on their own. Pro Max bots share sightings, trade kills, and cover each other on flanks. Reacting to a shot they hear or going back after a camper can happen at lower levels.

**Stillness sets difficulty.** Most Normal bots plant their feet and take short side steps during a fight. The aggressive minority and higher levels strafe more often. Tune the mix of fight values in `config.ts` and the duel pause in `src/game/bots/brain.ts` to adjust how often they move.

**Baseline.** Sharp uses the Normal profile from commit 00965f2a. Use that commit to compare shot timing and movement after AI changes. Normal should be easier to track, while Chill should notice a clear target in time to shoot back. Compare time to first shot, movement shares and the scripted player's kills per death. `bun tools/fidget.ts` measures how restless bots are.

**Close up, every bot reacts.** A bot you're right on top of (knifing it from behind, meeting it on a staircase) tries to shoot you, at every level including Chill. Lower levels react slower, never not at all. Bots panic and run up close only when they have nothing to fire. Running feet behind a bot add up until it's sure to hear them; a chased bot runs for cover about three times in four at no fight, and fights back more the more fight it has. Being ignored at point-blank breaks the feeling that bots are people.

**Bot changes stay targeted.** Run `bun tools/match.ts` or `bun tools/bots.ts` before and after.

## Movement

**Goals.**
1. Every move flows into the next, with no dead spots, stalls or eaten presses.
2. Each style (PF chain, carve, dive, wall moves, grapple) has situations where it's best; none wins everywhere.
3. Fast: slide-hopping around 12–14 m/s, carving to about 15.7, grapple flings. Match that in ordinary play, don't exceed it.
4. As few hard-coded rules as possible. Fancy moves come from a few general rules, Quake-style. Never recognise a sequence of inputs, add a timing window or a special case per trick. Timing should pay off through the physics (for example friction eating speed the longer you wait).

Before proposing a change, ask whether it can come from an existing rule; prefer removing rules.

**Settled.** Core is the only physics (the old Current physics was deleted in 8e480faf and 26c5381d). The speed ladder is teleport > grapple > PF chain > carve > sprint > walk > crouch. The PF chain: sprint, jump, slide in the air as early as possible, land sliding, stand with Shift (or jump), jump again. A jump pressed while sliding stands you up; a second press jumps. C stays a tap, and C in the air keeps its instant slide boost. A slide steers toward the movement keys, with skid. A wall kick goes where you look; kicking a different wall is free, and kicking the same wall again costs stamina. The wall run curving round pillars stays. Air steering stays the Quake rule. Ground circle-running beating sprint is a bug.

Movement is wrapped up: balancing movement types waits for analytics from many players. Don't start new movement tuning unless asked.

**Legs: Flow is the serious setting.** Flow should almost always beat Classic; Classic exists for people who keep wall-running by accident. Never give Classic an edge Flow lacks. Classic stays the default for new players.

**Stamina is always on.** The stamina-off setting was deleted (d4189c3b). The sandbox's Endless stamina (`p.tireless`) stays.

**Abilities beat movement tech on purpose.** Grapple should be faster than slides and wall kicks; otherwise there's no reason to pick that character. "None dominant" compares styles and abilities with each other, not abilities with plain movement.

**The grapple.**
1. Fast in any direction.
2. Hands free: no grapple change may use the mouse buttons, lower the gun or hurt your aim.
3. The rope does the travelling, and the jump is the player's skill move. The game never tops up the boost to guarantee a ledge.
4. The boost is set once, when the hook bites, by the rope's length (share = rope / ~29.6 m; the hop goes from `SHORT_POP` 5.5 to `POP` 8.5 by the square root of the share), and stays the same whenever you jump during that reel.
5. No overshoot: the aim correction only shortens the throw so you land where you look.
6. Waiting gets you closer.
7. Swinging rope, yank and air canister live only behind sandbox Experiments (issue #18).

Measure with `tools/grapple-sweep.ts`, `tools/grapple-aim.ts` and `tools/grapple-ledge.ts`. When unsure, discuss before building.

**Tutorial.** Every timed step in a sequence lesson slows time and lights its key, including mouse turns. If slow-mo breaks a step, fix the step (scale mouse look by the time factor); never turn slow-mo off. Check every beat has a `soon` that fires.

**Zombie tutorial.** A run on your own teaches itself (`src/game/ropes.ts`). The first time you meet something (your camp, where they come from, each kind of zombie, one climbing) the world stops and the camera goes right up to it (`src/game/closeup.ts`): its name, a line of flavour, what to do about it, and a ring on where to shoot. You move on when you press a key, and it never starts while you're aiming or in the air. Everything else is one card at a time on the left, only when there's a use for it, up until you've done it. All of it is gone for good once you've had it, or once you press Skip tutorial. Never in co-op. The Tutorial page plays it again. Being hurt goes ahead of whatever card is up. A new thing to build gets a card, and a new kind of zombie gets a close-up. The flavour is about the zombies and the camp only.

## Maps

**Detail inside and out.** Every surface a player gets close to needs detail, inside rooms as much as outside. Vary neighbouring buildings, use the wall wear part, and never stamp out identical copies (vary fruit, crates, bottles and chairs in size, colour and tilt, and spoil or knock one over). Weathering, smooth curves and cracks with real depth go down well. Limits: plain walls aren't bad in themselves, an empty room can be right, and favourites' exteriors don't get clutter. Show pictures and let the owner judge before filling a room with a new set piece.

**Judge from where players stand.** Audit every floor a player can reach, from 1–2 m away, and check that shop windows hold what their signs say. Open pictures full size before calling a place empty; thumbnails hide wear and small things.

**Detail never costs frames.** Measure frame time, draw calls, triangles and load time before and after, and pay for detail elsewhere on the map. Don't raise triangle limits to fit it. Time a material swap before assuming it's cheaper (`paint` costs more than `limewash` at middle distance).

**GPU cost is pixels.** Culling cut drawn triangles by up to 60% with flat FPS. For frame rate, go after resolution, full-screen passes (fog, light shafts, AO) and match-time CPU, not triangle counts.

**Glass on places you can't enter never shatters** (a bullet mark at most); breaking it invites people in. Street-level fronts still deserve show-off detail.

**Nothing that reacts may point at a hidden player.** No birds. Cloth, plants and hanging things disturbed by someone moving only stir close by and briefly; being shot may move things freely.

## Sound

Save the soundtrack's most dramatic pieces for Sweaty, Sweaty Pro Max, or maps whose atmosphere can carry them. Quiet Please, Curtain Call and Evensong each have a rotation built around classical music. Mars is a rare extra on Quiet Please in matches with a score or time limit, more likely at the next song change in a close finish. Big Ear keeps Symmetry for itself. Zombies has a score paced to the waves.

Give each place a score that suits its setting. Describe that score's instruments, rhythm and mood in the prompts used to match the player's own music. Use the soundtrack as a reference when checking the prompts and keep the built-in rotations curated by ear.

Build gun and effect sounds from real CC0 or CC BY recordings of the thing itself. Never synthesize them or pitch another gun down. A sampler-style fill (the same instrument's nearest real note, moved at most two semitones) is fine. For musical cues the chord's shape matters, not its key.

Exception: the .50 shot (`shot_fifty`, Barrett and BFG 50) is a pitched-down rifle over a thump, because it has more depth. The BFG 50 uses slowed `shot_fifty` with 30% of the old muffled mix under it.

A shot peaks in its first 20 ms and isn't mostly below 150 Hz, but the thump and low-mid punch are what make a shot sound close: a thin, crack-led shot reads as far away. A ring of about 0.6 s is the standard; the Barrett, BFG 50, Sharps and musket keep a long ring. Change little at a time, give the owner old and new to compare, and have them try it in game before calling a sound done. Don't replace a sound nobody complained about.

## Online

The goal is a live player base, so the home screen pushes Live.

- Home: a big headline, Play online as the main button (Enter) with Ranked beside it, one status line ("N people on <map>, M online · All rooms"), the top three rooms inline, and Against bots, With friends (button "Create room") and Sandbox as small icon cards. Keep it simple. New players see "Welcome to Sniper Pro Max" and a "Play tutorial" button until they finish The basics once; the tutorial opens with a short questionnaire that skips lessons they know.
- Online picks the map (the fullest room). The map grid and bot level show only after choosing bots. All rooms is a table. One public room; a second opens only when the first is full.
- Matches cycle in one room: join in progress, results, then a vote screen with two votes (👍/👎 on the map just played, 👍/👎 on three candidates, most net 👍 wins), then a countdown. Vote data is read by a dev script, never shown in game.
- Sandbox has no setup screen; Esc holds bots, rules and map.
- The loadout card sits on the right, editable in place, with real part pictures from `public/ui`, and stays up during results and the vote. It shows only the equipped gun; switching goes through Edit loadout.
- Level (XP, purple square, "Level 42") and rank (gold hex, "Gold II") must look clearly different; never a bare number.
- Ranks: Normal bots are 1000 and new players start there. Bronze < 1000, Silver 1000, Gold 1250, Platinum 1500, Diamond 1750, Master 2000. No bot-level-to-rank tag ships until `levelForRating` has measured numbers.
- Bigger teams on large maps: issue #40.

## Zombie mode

Co-op base defense with endless waves that speed up.

- The run ends when you die, not when a base bar runs out. Co-op has timed bleed-outs and hold-to-revive; the run ends when nobody is standing.
- Bombers carry explosives, so sniping matters, and they blow up on the base's gates, barricades and machines, opening gaps. Killing one doesn't set it off: only shooting the red charge does. So there's a choice, the charge for the crowd beside it, or the head for more money. The blast is small, and gets smaller and weaker up to wave 20 (`powder`). Turrets never go for the charge. The small blast is there to make it harder: it clears less of the crowd, and the waves are not made smaller to make up for it.
- The base builds up like a tycoon: kill money buys barricades, turrets and stations. At the fortified castle, a heavy mounted gun can be upgraded to cover its post by itself. You can still take over any automated gun to fire faster. Orbital strikes come every so often. You aim one on a handheld controller: hold the key and you look down at it, with the ground from above and every zombie on its screen. The mouse moves the ring, which is as wide as the strike really is, and fire calls it. Letting go, or the scope button, puts it away. Your gun is down and you hardly see what's around you, so picking the moment is part of it.
- You start as a camp in the open and build it up little by little. Each time the flag goes up costs $300 to $2,800, can't happen until a wave of its own is behind you (`after` in `WORKS.flag`), and puts something new in sight: logs across the front, logs all round, a hall, a stone front, stone all round, a house, bigger walls, a gatehouse and towers, a moat, and last the keep, which makes it today's castle. After that it's fortified, then a stronghold. A new step has to be something you can see standing. The castle shouldn't be there in the first few waves: each step should feel earned, so an ordinary player gets one about every two or three waves, the palisade around wave 5 and the castle around wave 25. The wave is there because money alone lets a good shot buy several at once. The early waves are easy enough to hold with next to nothing.
- How far the place has been built (`step`) isn't how strong it counts (`stage`). The waves, what can be built and what it pays go by the stage, which goes up at the first logs, the stone all round, and the keep. A new step has to hold with the `HOLDS` of its stage, or go in another.
- Palisades and stone walls wear down (`WEARS` in `src/game/zombies.ts`). Each stretch has one weak place, and any small zombie right up against the stretch, a bomb or a giant's blow takes a little off it. Logs and stones fall out as it goes, and at nothing there's a hole they walk through. It should take many waves with nobody repairing, never one. Repairing is the same job as at a gate, and the damage is saved with the run. A perfect Scout player has to hold with every wall whole and with every wall down. The moat's and the castle's walls don't wear.
- Ruins out in the field can be repaired, at any stage, and stay repaired as the place grows. The chapel tower ($800) is an outpost: two doors to bar, a turret spot and a bench up in the tower, and a roof to shoot from. The farm ($500) is a forward line: three gaps to board up and a gun behind the front wall. They're a choice, never needed: nobody has to go out there to survive. Nothing comes out of the ground at a repaired ruin's door, and giants go round it.
- Every place on the way is real ground of its own (`src/world/maps/drawbridge/`), with walls to stand on and to be climbed. It takes over in the quiet between waves, once the small ones are dealt with and every screen has it ready. A giant still standing outside stays, and goes on against the new walls. People keep where they stand if there's floor there, and nobody ends up in a wall or in the air.
- Money spent never vanishes when the place grows. What stands in both places moves over, and what has nowhere to go is paid back in full. Only offer what makes sense at that stage.
- A run can be put down and gone on with: three slots, saved when a wave is dealt with and whenever something is built in the quiet. Leaving in the middle of a wave goes back to the quiet before it. A run is still one life, so dying empties its slot.
- Friends come into a run you already have; co-op has no save slot of its own. "Play with friends" opens the slot you've picked, and the pause menu of a run on your own can invite them. Asked for in the middle of a wave, it waits until the wave is dealt with. Both lead to the room's lobby, and the run goes on from there when its owner presses Start. In the lobby they can pick another of their runs, a new one, or "Just this once", which saves nothing.
- The run belongs to whoever invited the others. What's done together saves in their slot after every wave, and they can go on alone from there. It stops for everybody when they leave, and their slot keeps the last save. If their connection drops, the run waits 20 seconds for them. When nobody is standing the slot empties, the same as on your own.
- Runs follow the account to any computer. Without an account they stay in the browser, and signing in moves them to the free slots.
- The goat horn in the yard calls the next wave at once: a way past the wait early on, and a way to stack up to five waves (`STACK`) for somebody whose defences can take it. Every zombie it brings pays 15% more (`CALLED`).
- Finishing a wave is a moment: "Wave cleared" in big red letters. While one is on, a bar at the top shows how many of it are dead (bright) and how many have come up (faint), out of all of them. A small head marks where each lot of them comes up and a bigger one each giant, and lights when they do. Every wave a horn stacks has a bar of its own, which fills right up and goes once that wave is dead. Heads never move, and a group cut short for want of room only lights the next head later.
- Waves stop growing sooner while the place is small (`HOLDS` in `src/game/zombies.ts`), so a perfect Scout player lasts for ever at the bare camp too. The biggest hordes are for a place that has been built up: a bare castle gets about a third of a stronghold's. Check every place as a start, with and without its ruins repaired: `bun tools/zombies.ts 60 scout 1 drawbridge-walls`, or `drawbridge-walls+tower+farm`. Try several seeds, because one bad corner only shows up in some of them. When a place fails, first look at its `keep` in `src/game/bases.ts`: that's where the perfect player falls back to, and a spot up on the back wall often does better than the yard.
- There's a long quiet between waves, and the next one waits for this one to be dealt with. A big one gets more time, up to eight minutes, so waves don't run into each other. A giant still standing after two and a half minutes doesn't cost you the quiet, and a little before that the last few small ones start tearing through whatever holds them up.
- Turrets help but don't hold a stronghold by themselves. Somebody who only lands body shots falls within about an hour however much they build, and a good shot who builds can go on.
- The castle has two more wall defenses. The trench bucket drenches small zombies at the foot of the breach, buying a little time for someone to get there. The grenade turret covers groups farther out with small blasts and takes a while between shots.
- What you bring is what you're stuck with: gun, attachments, second gun, knife and throwable. After wave 5 (`ARMORY_AFTER`) you can build an armory in the yard, and only there can you change any of it. Guns, attachments and harder hits cost money, once each: what you've bought is yours for the run, and so is what you came with. Knives and throwables are free to swap. The menu, the tutorial and the armory's marker all say so. A saved run keeps its set.
- Everybody has the grapple in a run, whoever they play as elsewhere. Other characters could come with a stand of their own later.
- Nobody heals by themselves in a run. The campfire brings health back very slowly, which does for the early waves, and a med bay does it properly. The tutorial only brings it up when you're hurt.
- "Zombies have breached" means somebody has really got in: through a gap that's down, through one nobody ever blocked, or over the wall. It names the gap, which is marked until they stop coming through. A barricade going down is only a line of text. The bell is rung fast and the crowd is heard from the gap, so your ears turn you round before the arrows do. It never roars, since a roar means a titan.
- Arrows round the middle of the screen point at zombies you can't see, one for each crowd, yellow outside and red once they're in.
- Whatever glows on a zombie counts as a headshot: a giant's weak spots, and the red charge on a bomber's chest from the front, though the charge pays no headshot money. Turrets go for a giant's weak spot when it faces them. A hit there that doesn't kill sounds like a soft headshot.
- Titans are big (about 6 m, the behemoth about 26 m, taller than the castle) with clearly marked weak spots: grapple on and cut the neck, or wear down the legs so it falls and crushes zombies. Colossal titans reach to grab you; dodge or cut the hand off. Our own design, nothing copied.
- Whatever has lost health in a base has a bar over it until it's whole again: green, red below a third, empty once it's broken. It fades with distance, and is fainter with something in the way.
- Looking at something you've built, or a spot you could build on, for a moment brings up a card: what it's for, what it does now, what the next step changes and what that takes (`src/game/facts.ts`, straight from the tables in `works.ts`). It needs no key, and stays away while you aim or with zombies close.
- A turret or mounted gun up on a wall stands out over the edge on an arm (`over` in `src/game/bases.ts`), because the battlements in front of it hide everything near the wall. A test checks that each one sees a titan at the foot of its wall.
- The neck is only there from behind, so from the wall you hook its face, jump over and hook again. With the rope in, you hang off a giant for 3 s (a rope to the map still lets go at once), and `HANG` keeps that near enough for the shortest knife.
- Giants take turns at one person: a blow, then 5 s to breathe (`SPARES`), and they only throw at somebody they can see. Several at once from different sides can't be dodged, and even a perfect Scout got hit. They leave alone somebody the small ones have already reached.
- Hordes grow massive by around wave 30: against a stronghold about 680 in a wave, 300 on the field at once (`SWELL`, `DIRECTOR`). From about wave 9 zombies pile on each other against walls and barricades until some get over. A pile holds itself up: kill the bottom and it comes down, and a blast scatters it.
- Nowhere is out of reach. Zombies climb by hand after anybody they can't walk to, in every wave, and a hit knocks a climber down. After changing the castle, run `bun tools/perches.ts`.
- Somebody who bled out or left while down stays out of that run; somebody who only lost the connection comes back with the health they had.
- From about wave 5 zombies learn: they come less by ways in where many of their own died, and spread out. They only ever know where their own fell, never where you are looking, and close by they just come. They're slow on stairs, which is what leaves a perfect player time at the perch.
- A perfect Scout player must survive forever solo, so wave speed levels off at that limit. Every balance change checks the perfect-Scout simulation (`tools/zombies.ts`).

## Promotion

Sell the movement, the snappiness, and relaxing and popping heads. Joke guns stay out of footage and captions so players find them. Show Flow. Cut from a few long takes (5 s or more) where slides visibly link moves. The scripted player aims like a human, with reaction, turning and settling time, and the content sets the length. Slow the play down (stop, look, linger) rather than freezing frames or explaining.
