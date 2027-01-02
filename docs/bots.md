# How the bots work

A bot sees someone duck behind a wall. It can keep its gun on the corner, chase the last sighting, or wait behind cover. A second bot might hear about the sighting a second later. By then the player may already be somewhere else.

To trace that encounter, start with `Bot.step` in [bots.ts](../src/game/bots.ts). Each bot owns its state and runs its own turn. One `Squad` manages both sides of the match, the map, shared evidence and coordination. The decisions are handwritten rules, timers and weighted choices. Learning a route means recording observations for this match.

## Where the code runs

[Game](../src/game/game.ts) chooses an implementation of `Cast`. A local match creates a `Squad`. In a live match, [Room](../server/room.ts) runs the squad on the server at 40 ticks per second and [Live](../src/net/live.ts) presents the result on the client. Zombie survival has its own [Horde](../src/game/zombies.ts). Seeing a `Bot` object in a replay or a remote player list doesn't imply that its AI is running.

```mermaid
flowchart TD
  World[Map, actors and events] --> Squad[Squad.update]
  Squad --> Tick[Bot.step for each living bot]
  Skill[Difficulty and personality] --> Tick
  Tick --> Look[Perception]
  Look --> Memory[Personal memory and fear]
  Squad --> Shared[Sounds, camping evidence and team orders]
  Shared --> Decide[React and advance the state machine]
  Memory --> Decide
  Decide --> Move[Feet and virtual inputs]
  Move --> Body[Player movement physics]
  Body --> Aim[Aim and trigger decisions]
  Aim --> Bullets[Bullets and recoil]
  Squad --> Grenades[Grenade decisions and flight]
  Grenades --> World
  Bullets --> World
  Body --> World
```

## Who owns what

```mermaid
flowchart TD
  S[Squad] --> A[Bot A]
  S --> B[Bot B]
  S --> C[Bot C]
  S --> R[Post reservations and path budget]
  S --> T[Team evidence and paired tactics]
  B --> P[Personality and skill]
  B --> M[BotMemory]
  B --> F[Fear]
  B --> Brain[Current Brain state]
  B --> Legs[Feet and Player]
  B --> Gun[Weapon, Focus and Recoil]
```

| Responsibility | Where to look |
| --- | --- |
| Add, equip, spawn, heal and remove bots | [Bot and Squad](../src/game/bots.ts), [arsenal](../src/game/arsenal.ts) |
| Assign nerve, movement preferences and skill | [Personality](../src/game/bots/personality.ts), [config](../src/game/config.ts), [Feet](../src/game/footwork.ts) |
| Notice and select a target | [Perception](../src/game/bots/perception.ts), [view angles and distances](../src/game/bots/angles.ts) |
| Retain evidence, learn routes, respond to pressure | [BotMemory](../src/game/bots/memory.ts), [Routes](../src/game/routes.ts), [Fear](../src/game/fear.ts) |
| React to danger and choose movement | [Brain](../src/game/bots/brain.ts), `Squad.plan` and `Squad.bolt` |
| Pass on sightings and coordinate attacks | [Teamwork](../src/game/bots/teamwork.ts), `Squad.pair`, `storm` and `trade` |
| Aim, pull the trigger and fire | [Combat](../src/game/bots/combat.ts), [Focus and Past](../src/game/focus.ts), [recoil](../src/game/recoil.ts) |

## One simulation tick

`Squad.update` advances time, checks changed obstacles and starts with a path budget of two. It delivers due messages in queue order. A relay queued during delivery waits for another tick. The squad expires decoys and old evidence, listens for running feet, handles grenades and records living actors' positions and velocities for delayed aim.

Dead bots release their post and run `mourn` once. The squad advances the fallen body and handles respawn. Living bots that qualify for healing use the player's healing schedule. Each then runs these steps in order.

1. **Look.** Update visual attention when the scan timer is due. A new target starts reaction and aim timers.
2. **Update fear.** Use the latest visibility result to decide whether recovery can begin.
3. **Wake.** Process a new wound or a fresh encounter. This can replace the current plan immediately.
4. **Act.** Consider a chase, execute one state, apply movement overrides and send an order to the feet.
5. **Shoot.** Advance weapon timers, turn, settle aim and decide whether to fire from the resulting stance.
6. **Animate.** Update the rig, pose, footsteps and visible reactions.

Gunfire, wounds, reloads, smoke and blasts can also arrive through event handlers between turns. `SquadHooks` connects the simulation to effects, sound, hit handling and network events.

## The finite state machine

`Brain` is a discriminated union. `act` switches on `brain.do`. Each state carries just the data needed for that activity. The diagram shows common transitions. Death can interrupt every living state.

```mermaid
stateDiagram-v2
  [*] --> dead
  dead --> think: Spawn
  think --> stand: At assigned position
  stand --> think: Displaced
  think --> travel: Pick lane, post or flank
  travel --> hide: Reach cover
  travel --> think: Finish or abandon route
  travel --> duel: Engage in the open
  duel --> travel: Run for cover
  duel --> think: Fight ends
  hide --> peek: Step out
  hide --> bait: Show a shoulder
  bait --> peek: Draw a shot
  bait --> hide: No opening
  peek --> hide: Reload or duck
  peek --> think: Relocate
  travel --> search: Check an empty clue
  search --> think: Spot someone or time out
```

- **think** asks the squad for a plan when there is path budget. **stand** holds a manually placed bot near its assigned position.
- **travel** follows waypoints. `hunt` stores a destination, `rush` exploits a short opening, `bolt` runs for cover, and `after` identifies a flank target. These are travel options. Stalling, a failed traversal, a cleared perch or a cancelled grudge can trigger replanning.
- **duel** uses an individual rhythm for side steps and strafing. Low-fight bots plant between short steps. More aggressive bots spend longer moving and vary the timing more. Losing sight, reloading or reaching the deadline ends the duel.
- **hide** waits at cover. **peek** steps toward an exposed point for a limited time. **bait** briefly exposes a shoulder and can turn a slow enemy weapon's shot into an immediate swing.
- **search** spends 1.6 seconds checking both sides of an empty hunt destination. Sweaty and Pro Max can do this on an ordinary hunt. A rush skips the sweep. Smoke can prevent the empty-position check.
- **dead** stores the death time. The squad handles this state before calling `Bot.step`.

A transition can set the next state while the bot finishes the current movement order. Cooking a grenade, planting for a scoped shot, blindness, fleeing an explosive and separating overlapping bodies can override movement. A bot can shoot while travelling or peeking. Its state describes its main activity, and its weapon runs separately.

## Personality, skill and pressure

The squad seeds each team randomly, then adds about 0.618 modulo one for each new bot. This spreads `nerve` across the roster. A bot keeps its nerve, reaction multiplier (`pace`) and strafe rhythm (`beat`) through respawns. `deal` assigns the highest nerve range to the public lobby's Sweaty slots, then scales nerve within each difficulty group.

`seasoned` interpolates Normal and Sharp settings up to player level 30. `own` and `fightOf` turn those settings into an individual's skill. At full-strength Normal, the lowest 28% have zero fight, the middle 60% range from 0.23 to 0.34 and the highest 12% have 0.95. Sharp uses the previous Normal profile. At full strength, 15% have zero fight, 65% range from 0.5 to 0.7 and 20% have 0.95. Higher nerve never lowers fight within the same difficulty. Equal fight can still leave different fear thresholds.

| Difficulty | Typical decisions |
| --- | --- |
| Sitting ducks | Hold fire. |
| Braindead | React slowly and mostly walk. |
| Chill | Notice visible threats a little sooner and take longer peeks. Plant for scoped shots. |
| Normal | Hold angles and plant between brief side steps. A small minority strafe harder and know advanced moves. Personal revenge starts here. |
| Sharp | Spot targets sooner and move more often in open fights. |
| Sweaty | Use advanced movement, bait shots, punish reloads and learn repeated crossings independently. |
| Sweaty Pro Max | Add deliberate callouts, trades, paired attacks and coordinated swings. |

`wits` influences tactical choices. `craft` supplies specific tactics. `fight` affects how likely a bot is to dodge, challenge or chase. The solo player's allies have restrictions on advanced tactics. In a bot-only match, bots on both sides can fill the role normally occupied by human rivals.

### How fear changes a decision

The threshold is `0.52 + 0.18 × nerve + 0.20 × fight`. A witnessed teammate death adds 0.38, a surviving enemy hit adds 0.32 and a clear near miss adds 0.14. Pressure caps at one. Seeing a teammate fall to a grenade can scare a bot without revealing the thrower's location.

At the threshold, ordinary peeks end earlier, cover waits increase by 0.85 seconds and the bot suppresses chases. A visible threat within 10 metres takes priority over those movement restrictions. Seeing an enemy or receiving another scare restarts a two-second delay. After that, fear falls by 0.12 per second. The bot regains confidence below half its threshold. This gap prevents rapid changes of mind.

`Fear` also tracks close rounds at a post, successive near misses and time spent hearing pursuit. Those counters drive separate reactions. They don't each add an extra dose of fear.

## Perception and evidence

`look` normally scans every 0.12–0.18 seconds. An alert can bring the next scan forward. A candidate must pass range and view-angle checks, a clear ray to the head or chest and the smoke check. `spot` accumulates attention by actor ID and fades when a candidate drops out of view. Speed, gunfire, proximity, stance, central vision and an anticipated location all affect recognition. A target must reach one before the bot can select it. Scoring then favors nearby opponents, an existing target, human players and incoming blade charges.

`heard` handles gunfire and rounds passing close. `hark` periodically checks loud running feet. A sustained chase makes a listener progressively more likely to notice. `sawDrop` checks view direction, range, obstacles, smoke and attention. A witness can miss a death at the edge of its view. Reloads, hits and smoke have their own handlers.

### Which memory answers which question?

| Evidence | Owner and lifetime | How it affects play |
| --- | --- | --- |
| `spot` | Per opponent, cleared on spawn | Partial recognition can accumulate across scans. |
| `sighting` | Latest personal observation. Eligible for `word` for under 10 seconds while the subject lives. | Position and horizontal velocity support prediction. A decoy supplies a stationary observation. |
| `mind` | Timed point of interest | An alert or suspected perch draws the bot's gaze. |
| `lost` and `quarry` | Timed clue and the identity being investigated | The bot looks toward a corner or follows a lead after losing sight. |
| `report` | One received sighting per bot, with the source time | A teammate can direct attention to a rough location. |
| `grudge` | Victim's personal history, up to 45 seconds | A respawned bot may approach the killer's last position by another route. |
| `routes` and `watch` | Personal crossing history and a temporary assignment to a post | A learned habit can break a tie between useful positions. |
| `sights` | Squad sound estimates keyed by side and enemy | A sound can guide a plan. Each consumer decides how old a clue it accepts. |
| `Haunts` | One camping history per side, indexed by enemy | Repeated evidence from a perch can attract watchers, flankers or grenades. |

`BotMemory.word` compares personal sight, the latest valid report and a sound estimate for the requested opponent. Personal sight wins ties. `Squad.intel` also compares the age of the camping evidence. A report has zero velocity and lacks the confirmed `seen` flag required by `flush`. The separate `eject` tactic can target a sufficiently active camping position.

### Death, revenge and camping

[Grudge](../src/game/grudge.ts) records the killer, firing position, watched direction and up to three places the victim fell. Repeated deaths can increase the chance of trying revenge. A route can avoid earlier deaths and use smoke on an exposed crossing. The grudge ends when the killer dies or leaves, time runs out, or newer confirmed evidence places the killer away from the spot.

[Haunts](../src/game/haunts.ts) combines kills and estimated shots from the same area. Moving beyond the spot radius can invalidate the old location. A death ends a streak, while the location can stay relevant. After 20 quiet seconds its weight starts decaying. Shared sound and camping evidence can lead several bots to react independently even on difficulties without deliberate teamwork.

### Learning a route

Sweaty and Pro Max record a rival's observed movement. A passage needs four metres of horizontal progress. A gap over 0.25 seconds, a jump of more than four metres between observations or a change of life restarts the segment. A two-second gap or a change of life starts a new encounter.

Two encounters must end within five metres of one another and head in roughly the same direction (direction dot product at least 0.8). Both passes must fall within the last 90 seconds. Each observer keeps at most 24 passages per rival. Calls, sounds and decoys cannot teach the route. When fresh evidence and urgent plans leave room, `plan` favors a post overlooking the most recently repeated crossing. A new sighting cancels the watch.

## Pro Max teamwork

```mermaid
sequenceDiagram
  participant A as Observer
  participant B as Nearby teammate
  participant C as Further teammate
  A->>A: See rival at time t
  A-->>B: After 0.6 to 1.2 s, offset by 1 m
  Note over B: Expires at t plus 6 s
  B-->>C: After another 0.6 to 1.2 s, offset by 4 m
  Note over C: Expires at t plus 4 s. No further relay.
```

Each hop reaches eligible teammates less than 30 metres from the speaker. A busy recipient or one with newer evidence can ignore the message. The observer must survive to deliver it. A relay requires a living recipient still holding that report. Each offset uses a random horizontal direction, so the second estimate ends up three to five metres from the original point. Both reports retain the observation time.

If the observer still has the rival in sight, `pair` can use direct recipients to swing from cover or flank while the observer pins the target. `trade` responds to a teammate's death. A loud reload or a long firing cycle can also create an opening. Sweaty can exploit an opening alone. Pro Max can act together.

## Movement, weapons and grenades

**Planning.** `plan` checks assigned homes, personal revenge and team pressure, then considers lanes and posts. A post pairs a covered point with a peek point. Weapon range, distance, reservations, visibility, danger and learned crossings influence selection. `release` frees a reservation and cancels its route watch. `barred` invalidates paths cut off by new obstacles.

**Execution.** [Nav](../src/game/nav.ts) and [movement links](../src/game/links.ts) provide routes. `tread` translates state into an order containing direction, urgency, stance and gaze. [Feet](../src/game/footwork.ts) presses a [virtual controller](../src/game/pad.ts) for a [Player](../src/game/player.ts) body. The room's movement rules and the bot's learned moves constrain what it can attempt. A failed traversal can force a new plan.

**Aiming.** `Past` keeps short position histories. With a visible target the bot samples a delayed position, bounded by the start of contact, and estimates lead and drop. After losing sight it can briefly hold or fire at the last clue. `Focus` models aim error as it settles. Turning, moving, jumping and flinching disturb aim. Sprinting can force the weapon down.

**Firing.** `drillOf` defines preferred range, burst length and pauses. `shoot` checks reaction delay, aim quality, scope readiness, ammunition, cycling, reload and movement. `fire` applies the weapon's spread, zeroing and recoil, then sends a round to [Bullets](../src/game/bullets.ts). Room rules and hit handling determine the result.

**Grenades.** `nades` checks team cooldowns and suitable throwers. `cross` and `dash` screen exposed routes, `eject` challenges a known perch and `flush` targets a recent sighting. `sole` limits overlapping frags. [Lob physics](../src/game/lob.ts) handles trajectories. Smoke feeds back into sight checks, and a nearby landing can trigger flight.

## What carries over

A normal respawn reuses the bot. It keeps personality, learned passages and any still-valid revenge history. It clears immediate attention, current target, received report, recent sighting, active chase and fear level. The squad keeps its own evidence. `choose` often retains the previous weapon.

`season` applies a new skill on the next spawn. `train` immediately reassigns skill and replaces personal memory, team camping history, sound estimates, pending messages and paired assignments. Creating a new squad starts a new set of histories.

## Verifying changes

Run `bun run typecheck` and `bun test test/bots.test.ts test/fear.test.ts test/routes.test.ts`. The tests cover encounters, tactical restrictions, pressure recovery and what counts as a repeated passage. The exhaustive switch in `act` makes a missing state a type error.

For a repeatable match, run `SEED=42 bun tools/bots.ts 1 souk normal` before and after a change. Add `CAMP=1` for a stationary opponent. Keep the map, difficulty, seed and duration fixed. For a behavior-preserving refactor, compare the first differing tick before interpreting score differences. A changed order of random draws can alter every later encounter. For balance work, use multiple seeds and the [design baselines](design.md#bots). See the [development guide](developing.md) for the other simulation tools.
