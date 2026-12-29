---
title: How movement works, and how it compares to other shooters
date: 2026-12-29
description: Thirteen rules for the ground, slides, the air and walls, where every fancy move comes from, and how it stacks up against Quake, Counter-Strike, Titanfall 2, Apex, Black Ops 6, Valorant and Phantom Forces.
draft: true
---

<!-- DRAFT for the author to rewrite. Numbers are "at the time of writing" and come from bun tools/core.ts on main, Dec 29 2026. -->

I rewrote the movement in December. The new physics is called Core. This post is how it works, rule by rule, and then how it sits next to the shooters I've played and stolen from.

Every number here comes from scripted inputs. I ran them through the real player code and wrote down what came out. A rebalance will move them, so read them as "at the time of writing".

## Why I threw the old movement away

The old physics, which I called Current, grew one rule per trick.

There was a push when you tapped slide in the air. There was a sprint "kick" if you pressed Shift within 0.45 seconds of jumping out of a slide. There was a carve rule that switched on when you turned faster than a set rate. There was a slide cooldown, a scripted hang curve for the super jump, and a wall run that forced you up to 9.2 m/s whatever speed you came in at.

Each one made a single move work. None of them talked to each other. Each needed its own tutorial step, and some of them were cheese. In the Phantom Forces style chain, the fastest way to do it under Current was to never press Shift at all, which is the opposite of what the move is supposed to teach.

So I set myself a goal: get the same moves out of a few general rules, and let the tricks fall out of how those rules meet. No rule should exist for one move. No code should watch for a sequence of keys and hand out a bonus. If you're fast, it's because of friction and acceleration, and good timing pays because being late costs you speed. There are no timing windows.

The catch was that my promo videos had already sold the old feel. Core had to reproduce it. I re-ran every shot from the promo reels under Core, and all five still work.

<!-- FIGURE: Current's 10 special rules → 9 moves, one line each (the "flowold" chart on the comparison page) -->

## The 13 rules

Default keys are WASD, Space to jump, Shift to sprint, C to slide and X to dive. Your own keys work the same way.

<figure class="rf" id="rules-moves" aria-labelledby="rf-cap">
<div class="rf-chart">
<svg class="rf-lines" aria-hidden="true"></svg>
<div class="rf-col rf-rules" role="group" aria-label="The 13 rules">
<button type="button" data-rule="1"><b>1</b><span>Run toward your keys, up to run pace</span></button>
<button type="button" data-rule="2"><b>2</b><span>Ground friction, coasting only along your keys</span></button>
<button type="button" data-rule="3"><b>3</b><span>Each stance grips</span></button>
<button type="button" data-rule="4"><b>4</b><span>Slide starts toward your keys</span></button>
<button type="button" data-rule="5"><b>5</b><span>Slide friction</span></button>
<button type="button" data-rule="6"><b>6</b><span>Slide steers + skids</span></button>
<button type="button" data-rule="7"><b>7</b><span>Shift or jump stands you up</span></button>
<button type="button" data-rule="8"><b>8</b><span>Air: keys add a little</span></button>
<button type="button" data-rule="9"><b>9</b><span>C in the air: slide now</span></button>
<button type="button" data-rule="10"><b>10</b><span>Landing in a slide boosts</span></button>
<button type="button" data-rule="11"><b>11</b><span>Dive in the air throws</span></button>
<button type="button" data-rule="12"><b>12</b><span>Wall run keeps speed</span></button>
<button type="button" data-rule="13"><b>13</b><span>Wall kick goes where you look</span></button>
</div>
<div class="rf-col rf-moves" role="group" aria-label="Moves">
<button type="button" data-rules="1 2 5 7 9 10" data-how="C straight after the jump puts you at slide speed in the air, and landing in the slide adds a little more. Shift or jump as you land stands you up before slide friction eats that speed, and you coast on it while you hold forward, running into the next jump.">PF chain</button>
<button type="button" data-rules="5 9 10" data-how="Tap C in the air and you're at slide speed at once, still heading the way you were, so you land already sliding. The landing turns part of the fall into speed, and slide friction takes it back the longer you stay down.">Air slide</button>
<button type="button" data-rules="3 11" data-how="A dive in the air throws you upward again from wherever you are, so pressed at the top of a jump it starts a second climb from up there. You land flat, and lying flat grips so hard that you stop.">Super jump</button>
<button type="button" data-rules="3 4 5 7 11" data-how="A slide starts you faster than a sprint, and Shift or jump stands you up with that speed before slide friction wears it down. Jump straight away, dive at the top, and you go up and a long way forward before you land flat.">Slide super jump</button>
<button type="button" data-rules="3 11" data-how="The dive also swings your speed the way your keys point, so holding S as you press it throws you up and backwards. You still land flat, and stop.">Backwards super jump</button>
<button type="button" data-rules="2 8" data-how="In the air your keys only add speed while your speed along them is small, so sweeping the mouse with a strafe key held keeps them just off your path and speed keeps going in. Land holding the way you're going and you coast on it into the next hop.">Carve</button>
<button type="button" data-rules="13" data-how="A kick off a wall sends you where you look. Look across at the far wall and each kick carries you over to it, and since you're then looking into it, the next kick bounces you straight back, a little higher each time.">Wall-to-wall</button>
<button type="button" data-rules="8 13" data-how="A kick sends you where you look, so looking at the wall bounces you off it, and holding forward in the air eases you back for the next kick. Each kick off the same wall costs stamina, so the bar decides how high you get.">Wall climb</button>
<button type="button" data-rules="2 3" data-how="The ground only lets you coast while your keys point the way you're going. Let go, or press back, and your stance grips you to a stop almost at once.">Stopping</button>
<button type="button" data-rules="4 5 6" data-how="A slide starts toward your keys, so holding A as you tap C throws you sideways out of cover at slide speed. It keeps steering toward A as you look round the corner, until slide friction runs it down.">Sideways slide peek</button>
<button type="button" data-rules="9 10 12" data-how="A wall run keeps the speed you came in with, and tapping C lets go of the wall already tucked at slide speed. You land sliding, and the landing turns part of the fall into a little more speed.">Wall run into a tuck</button>
</div>
</div>
<figcaption id="rf-cap" aria-live="polite">Gold lines feed the PF chain, the game's main speed technique. Every other move draws on the same rules. Point at or tap a move or a rule to trace its lines.</figcaption>
</figure>

### On the ground

**1. You run toward your keys, up to run pace.** Walk is 5.2 m/s, sprint is 7.2. The ground pushes you toward the way your keys point until you reach that pace, and no further.

**2. Ground friction lets you coast only while your keys point the way you're going.** If you're faster than a sprint, say off a landing, the extra speed drains slowly as long as you hold the way you're moving. Let go, or press across or back, and the ground grips you to a stop.

**3. Each stance grips.** Standing, crouching and lying flat each have their own grip. Lying flat grips six times harder than standing, which is why a dive on the ground stops you dead.

### Sliding

**4. A slide starts toward your keys.** Tap C while sprinting and you slide at about 11.7 m/s in the direction your keys point. Hold A while you tap it and you slide sideways, which is a nice way to peek a corner.

**5. Slide friction.** A slide loses 7.5 m/s every second on the flat. That's a lot harder than the coast in rule 2, which is the whole point. A slide from a sprint lasts about 0.6 s and 6 m.

**6. A slide steers toward your keys, with skid.** It turns at a fixed rate, and while your path and your keys point different ways, you lose speed. Snap 90° and you lose 2.7 m/s. Sweep round smoothly and you lose 0.2.

**7. Shift stands you up.** Tap Shift mid-slide and you're back on your feet, keeping your speed. Now rule 2 takes over, and rule 2 is gentle.

### In the air

**8. The air rule, from Quake.** In the air, your keys can add speed in their direction, but only while your speed along them is under a small cap (0.82 m/s). Hold W while already moving forward fast and it adds nothing. Turn, so that your keys point a bit off your path, and there's room under the cap again, so speed goes in. That's how carve works, and I'll come back to it.

**9. C in the air gives you slide speed at once.** Tap C in the air while you're moving fast and you're at slide speed straight away, still heading the way you were going. You land already sliding. The sooner you press it, the longer you fly at that speed. Pressed straight after the jump, you're 4.7 m along by touchdown. Pressed 0.4 s in, 3.1 m.

**10. Landing in a slide boosts.** When you land in a slide, part of the fall turns into forward speed, tapering off toward 13.5 m/s. A harder landing gives more.

**11. A dive in the air throws you.** Press X in the air and it throws you upward again from wherever you are, swings your speed the way your keys point, and you land flat.

### Walls

These need the Flow legs setting.

**12. A wall run keeps your speed.** Jump at a wall at a slant holding W and you run along it, for up to about 1.6 s. You keep the speed you came in with. Under Current it boosted you to 9.2 m/s whatever you brought.

**13. A wall kick goes where you look.** Press Space on or next to a wall and you leave toward your view. Look into the wall and it mirrors you off it. Look along it and you still leave at 45° or more.

## What falls out of them

None of the moves below has a rule of its own.

### The PF chain

This is the main speed technique, and it's lifted from Phantom Forces. I had an agent read the key overlay of a Phantom Forces movement guide frame by frame across nine cycles to get the rhythm right. There's a short run between hops:

1. Sprint, jump, and tap C straight after.
2. Let go of Shift in the air.
3. Press Shift again as you land.
4. Run for a moment, then go again.

Here's what's going on. Rule 9 puts you at slide speed in the air. Rule 10 adds a little speed when you land in the slide. Rule 7 stands you up. Rule 2 lets you coast at that speed because you're holding forward. Then rule 1 carries you into the next jump.

The timing pays off through friction. Between landing and pressing Shift you're in a slide, and rule 5 eats 7.5 m/s every second you stay in it. So pressing late costs you, smoothly, with no window to hit. Average chain speed at the time of writing:

| Shift pressed | Average speed |
|---|---|
| On landing | 12.0 m/s |
| 50 ms late | 11.5 |
| 100 ms late | 11.2 |
| 200 ms late | 10.6 |
| 400 ms late | 10.0 |
| Never | 10.1 |

Under Current, "never" was the fastest. That's the table that convinced me the rewrite was right.

<!-- FIGURE: Shift timing curve, Core vs Current (the "timebars" chart) -->

### Carve

Carve has no rule of its own any more. It comes from rule 8.

Sprint, jump, let go of W, hold A and sweep the mouse left, smoothly. Each frame your path is a little behind where your keys point, so the air rule finds room under the cap and adds speed. Turn too hard and your keys point away from where you're going, and you lose more than you gain. The tutorial has a gauge under the crosshair that goes green while it's working.

Done well and chained with hops, carve holds about 13.4 m/s over 20 seconds, topping out at 14. Done sloppily it's about 8.4, barely better than a sprint. Hold W in the air and it does nothing, because you're already over the cap along W.

### Super jump

Sprint, jump, and press X at the very top. Rule 11 throws you up again from there. A plain jump peaks at about 1.5 m. A dive pressed near the top takes you to about 2.7 m. Hold S as you press it and rule 11 swings your speed backwards, so you get a backwards super jump for free. Rule 3 decides what happens next: you land flat, and lying flat grips hard, so you stop. Shift gets you up.

### The slide super jump

Slide, jump out of the slide, dive at the top. It's rules 4, 5, 11 and 3 in a row. You go a long way forward and land flat.

### Sideways peek

Sprint, hold A, tap C. Rule 4 sends you sideways at slide speed. Nothing more to it.

### Wall to wall

Bounce between two walls to climb. Rule 13 sends you toward where you look, so the trick is to look across at the far wall and press Space just before you touch each wall. With the old "look down the gap" habit, success at a 3.5 m gap drops from 91% to 28%. I like that it rewards putting your eyes where you're going.

### Wall run into a slide

Tap C on a wall run and you drop off the wall into a tuck, then land sliding. That's rule 9 and rule 10, used off a wall instead of off a jump.

### Stopping

Stopping comes from rule 2 as well. Let go of everything from a sprint and you stop in 0.8 m. Press back and it's 0.24 m.

## Stamina

Stamina is a bar that pays for the moves that would otherwise be spammable: a slide, a dive, a double jump, a hard landing in a slide, and a kick off the same wall you just kicked off. Walking, sprinting, hopping and carving are free.

Kicks between different walls are free. That means a narrow alley never runs you out, but climbing a single wall does. You get one free kick and about five paid ones.

The bar starts refilling about half a second after you stop spending, and fills from empty in about three seconds. If you turn stamina off in Settings you don't get unlimited moves. Each move makes you wait instead, as long as the bar would have taken to pay for it. Off can never out-move on.

## Bugs that only showed up when I played it

**The hockey puck.** Slide into a wall and you used to bounce off at full speed, like a puck off the boards. Now a hit costs speed in proportion to how hard you hit. Slide into a box at 30° off head-on and you keep 6% of your speed. Graze it at 85° and you keep 94%.

**I couldn't stop.** The first version let you coast at full speed with no keys held. After a chain landing you'd let go and slide 21.5 m across the map. Now coasting only lasts while your keys point the way you're going, and the same landing stops you in 1.6 m.

**Slides barely steered.** I'd given the slide the air rule, and with a cap that small, aiming less than about 85° off your path did nothing. Rule 6 replaced it.

**Running in circles beat sprinting.** The ground used the air's cap, which only checks your speed along your keys. Hold W and Shift while turning and the sideways part of your speed slipped past the check. At 8 rad/s you reached 1.48× sprint speed. Bots found it too: a Chill bot was running at about 1.22×. The fix checks your total speed on the ground, the way Quake does, so rule 1 really does stop at run pace. Speed you carry in from a carve, a slide or a kick is untouched. [CHECK: confirm the circles fix has landed on main before publishing]

**Bots kicked off walls while staring at enemies.** Rule 13 sends you where you look. Bots look at whoever they're shooting. So the first bots under Core kicked off walls and flew off sideways toward their target, off their route. They now glance where they're going just before a kick.

**Kept because it's funny.** A wall run bends round a pillar. It's not realistic. I like it.

## Things I decided against

- Holding C to slide. C stays a tap.
- Steering in the air with W. The air rule is what gives carve its speed, so holding W in the air still doesn't bend you.
- Steering a tuck. Once you've tapped C in the air, you keep going the way you were going. The landing is where it turns.

## What's still lopsided

At the time of writing, a plain loop of jump, tap C, land sliding and jump straight out sustains about 13.0 m/s. The PF chain on the guide's rhythm is 11.9. The run between hops is what makes the chain slower. I want the chain on top, but I'm not touching balance until I have numbers from real players.

## How it compares to other shooters

I didn't invent any of this. Most of Core is borrowed from somewhere, and the bits that weren't are mostly smaller than what the big games do. For each game below I've tried to say what its movement rewards, which rules make that happen, and where this game differs. I've checked what I could against source code, patch notes and wikis. Anything I couldn't confirm is marked.

<!-- FIGURE: comparison table as a graphic, maybe one row per game with "rewards / built from / emergent or designed" -->

| Game | What its movement rewards | Where the tricks come from | How this game differs |
|---|---|---|---|
| Quake | Strafe-jumping: steering with the mouse while holding a strafe key | One air rule, emergent | Same air rule, but speed tops out at about 14 m/s |
| Counter-Strike | Standing still to shoot, stopping fast | Friction, a bunny-hop speed limit, accuracy tied to speed | Much faster, and moving only adds scope sway |
| Titanfall 2 | Never touching the ground for long | Designed boosts (wall run, slide) plus Source air-strafing | Wall runs add no speed, and the grapple is a character power |
| Apex Legends | Keeping slide momentum, plus frame-tight tech | Ground friction, a climb, a mantle, much of it found by players | No mantle tech, no frame-tight inputs on purpose |
| Black Ops 6 | Sprinting, sliding and diving any way while aiming | Designed moves, animation-led | Same any-direction slide and dive, plus air speed |
| Valorant | Stopping before you shoot | Movement inaccuracy, landing penalty | Close to the opposite design |
| Phantom Forces | Slide, jump, dive rhythm | Slides, dives, vaults | The direct ancestor of the PF chain |
| Ultrakill | Constant, frantic motion | Dashes, slams, wall jumps, stamina pips | Slower and more grounded, a sniper game |

### Quake

Quake is where rule 8 comes from, nearly line for line.

In Quake's `SV_AirAccelerate`, the speed your keys ask for is clamped to 30 units, and the game only adds speed while your speed *along your keys* is under that. Your total speed is never checked. So if you hold a strafe key and turn the mouse, your keys always point a bit off your path, there's always room under the cap, and you get faster. Nobody wrote a "strafe-jump" rule. It's a side effect of one function.

Core's cap is 0.82 m/s against a sprint of 7.2, about a ninth. Quake's is 30 against a run of 320, a bit under a tenth. I didn't plan that, but it's close.

Quake 3 also skips ground friction on the frame you jump, so a jump pressed as you land keeps all your speed. Core does the same thing a different way. A jump pressed just before landing is held for about 0.13 s, and it fires the instant you touch down, before the ground gets to grip you.

Where I'm weaker: Quake has no ceiling. Good players keep getting faster. Core stops adding air speed at about 14 m/s, because this is a sniper game and I need people to be hittable. There's also no rocket jumping, which PC Gamer says surprised id Software too. [CHECK: confirm the PC Gamer wording before quoting it]

### Counter-Strike

Counter-Strike comes from the same Quake family of code, so it has air strafing too. [CHECK: lineage, GoldSrc and Source descend from Quake] Its movement rewards the opposite thing, though, which is stopping.

Your shots get much less accurate while you move. [CHECK: cite a source for CS movement inaccuracy] So the core skill is counter-strafing, tapping the opposite key to cancel your speed and shoot while you're still. Valve has backed that up. In August 2024 it banned hardware features like "Snap Tap" that did the counter-strafe for you, saying coordination and reaction time "has always been key".

Bunny hopping exists but is held down. Since Counter-Strike: Source, unless a server turns it off, your speed in the air is clamped to 110% of your top run speed. [CHECK: Valve wiki page on bunnyhopping returned 403; this is from its search snippet] CS2 had its jumping changed over and over: Valve said in June 2023 that "bunnyhopping once again has a speedlimit", and in January 2026 it moved landing to sub-tick timing and stopped jumps costing stamina. [CHECK: the January 2026 CS2 patch lines]

Your gun also sets your speed. The knife is fastest, at 250 units, and heavy guns are slower. [CHECK: AWP 200 unscoped, sources conflict]

How this game differs: the ground in Core is closer to Counter-Strike's than to Quake's. Rule 1 caps you at run pace and rule 2 stops you quickly, as in CS. The air is Quake's. And moving costs you much less when you shoot. Outside hip-fire, a scoped shot goes exactly where the crosshair is. Moving only makes the scope sway more, about two and a half times as much at a run as standing still, and that sway is smooth, so you can aim through it. The stop-to-shoot skill that defines Counter-Strike is mostly absent. That makes this game easier to start, and it means a fast player is harder to punish. I'd rather admit that than pretend it's balanced the same way.

The gun you carry scales your speed here too, from the Barrett at about 0.82 of normal up to a knife at 1.3. [CHECK: confirm these are the in-game move multipliers you want to quote; they come from `move` in src/game/config.ts]

### Titanfall 2

Titanfall 2 is the game people think of when they hear "movement shooter", and it does a lot more than I do.

Its designers have said in interviews that a wall run gives you a boost, and jumping off a wall boosts you further. The slide gives a little boost when it starts. John Haggerty said he "threw in a basic slide, and people loved it". Air strafing came along from the Source engine underneath. So Titanfall mixes designed boosts with inherited physics.

Its slide hop is close to my tuck-hop: press crouch in the air, jump the moment you land, and you keep your speed, sometimes gain it. The grapple swings, and swinging below the anchor speeds you up.

How this game differs: my wall run gives no speed at all (rule 12). It keeps what you bring. That's deliberate. Under Current it forced you to 9.2 m/s, which made wall runs a free speed source, and I didn't want one. The cost is that wall running here is a way to get somewhere, not a way to go faster. My wall runs are also short, about 1.6 s. I couldn't find a reliable figure for Titanfall 2's. [CHECK: Titanfall 2 wall run duration; the only number I found is Titanfall 1's 1.75 s]

The grapple here is a character power, not a movement rule, and it isn't part of Core.

### Apex Legends

Apex is the closest big game to what I've got, because it's slide-based. Sprint is 5.7 m/s and a slide on flat ground lasts about a second. Jumping out of a slide keeps the momentum, and bunny hopping works because ground friction is what slows you down, which is the same thing that makes my PF chain work.

The difference is in where the hard tech comes from. A lot of Apex's advanced movement was found by players: wall bounces, tap-strafing and the superglide, which is a jump and crouch pressed together at the top of a mantle in a very small window. Respawn tried to remove tap-strafing in 2021, saying it was "inaccessible, lacks readability/counterplay", delayed that, and in January 2025 added a buffer to it and reverted it a day later because it "affected more than we intended". In late 2025 they added an official Mantle Boost, inspired by the superglide, so everyone can do it.

How this game differs: I've tried to avoid tricks that need a frame-perfect input. In Core, late timing costs you speed a little at a time, with no window to hit. That's a tradeoff. Apex's tech has a very high ceiling and gives the best players something to master for years. Mine has a lower ceiling and is easier to learn. There's no mantle tech here at all. A climb is just a climb.

### Call of Duty: Black Ops 6

Black Ops 6 calls its system omnimovement. You can sprint, slide and dive in any direction, and aim all the way round while you do. You can also lie on your back.

The moves are designed as moves. Treyarch's own blog names the "180 Degree Combat Dive" as "a technique designed to show off Omnimovement". Call of Duty has also flip-flopped on emergent tech: slide canceling was removed in Modern Warfare II and back in Modern Warfare III, without resetting tactical sprint. [CHECK: the MW2/MW3 slide cancel history is from GameSpot, not patch notes]

How this game differs: rule 4 gives you the same any-direction slide, and rule 11 gives you a dive that goes where your keys point. You can't lie on your back or turn round while prone. Black Ops 6 has a far bigger animation budget, and it reads much better to the person watching. What Core has that it doesn't is air speed. In Call of Duty the air doesn't build speed, as far as I can tell. [CHECK: confirm Black Ops 6 has no air acceleration tech worth mentioning]

### Valorant

Valorant is close to the opposite of this game, and I find that useful.

Riot designed most guns to be unreliable while you move at full speed. A Riot designer measured that counter-strafing from a run to a full stop with the Phantom takes 0.16 seconds. In patch 1.09 Riot made landing from a jump inaccurate for 0.225 s, because "players landing from a jump are able to shoot accurately sooner than is reasonable".

The whole point is that movement positions you, and then you stop to fight. Movement isn't meant to be a skill you show off mid-fight.

How this game differs: here movement and shooting overlap. That makes fights more chaotic and less readable than Valorant's. If you like how Valorant makes everyone stop to shoot, Core will feel unfair to you. It's a deliberate choice, but it's a real cost.

### Phantom Forces

Phantom Forces is the direct ancestor. The PF chain is named after it.

It has two slides: one forward that you can steer while holding sprint, and one sideways or backward from tapping C just after you let go of Shift. Its dive (X while sprinting) launches you and lands you prone. Its "super jump" is a jump with a dive a few frames after, for extra height, and the wiki notes that near a wall it can set off a vault by accident, which makes me think it was found rather than designed. A slide before a vault can give you speed after it.

How this game differs: I copied the keys and the rhythm, and then built the physics underneath from rules. The PF chain here is measured against the rhythm in a real Phantom Forces guide. My super jump works best pressed at the top, not a few frames after the jump. I haven't measured Phantom Forces' own speeds, so I can't tell you which is faster. [CHECK: is the super jump timing difference right? the wiki says "within a few frames" of the jump]

### Ultrakill

Ultrakill is the other end of the scale. You walk at 16.5 units, slide at 24 and dash at 49.5. A dash costs one of three stamina pips. You get at most three wall jumps in the air. Slam storage, where you slam into a wall and then wall jump to keep the slam for the next jump, is the kind of emergent trick that comes from simple rules meeting.

How this game differs: I'm much slower and much more grounded, because you're meant to be able to snipe people. The stamina idea is similar, though. Both games put a few big moves on a meter and leave basic movement free.

### What I left out

Splitgate and Warframe both came up while I wrote this. I didn't research them well enough to compare them fairly. [CHECK: add them or cut this paragraph]

## Where that leaves Core

Here's my honest summary of what Core is and isn't.

It's simpler than Titanfall or Apex. There's less to master, and no years-deep tech. The ceiling is lower, and capped on purpose at about 14 m/s.

It's more mobile than Counter-Strike or Valorant, and moving costs you much less when you shoot. That makes it more chaotic and harder to read.

What it does have is a small set of rules that all the moves come from, with timing that pays off in speed instead of in windows. You can learn each rule once and then find combinations I didn't plan. That was the point of the rewrite.

If you want to try it, the tutorial has a lesson for each move, with slow motion on every timed press.

<!--
NOTES FOR THE AUTHOR

Open questions
- Title. Current one is long. Maybe "Thirteen rules" or "How the movement works".
- Should the post say which setting turns on wall runs (Flow legs) more prominently? Classic is still the default legs.
- The "running in circles" fix and the five map jumps (issue #39) were not on origin/main when I wrote this. The post describes the fixed behaviour. Re-check before publishing.
- The tuck-hop loop beating the PF chain (issue #38) is in "What's still lopsided". Keep it or cut it.
- Moving only adds scope sway (swayOf in src/game/recoil.ts: 0.35 standing to 0.85 at 6 m/s, so about 2.4x). The CS and Valorant sections lean on that.
- The gun you carry scales movement speed (`move` in src/game/config.ts, Barrett 0.82 to Karambit 1.3). The post quotes those two ends.

[CHECK] items
1. Circles fix has landed on main.
2. PC Gamer wording on rocket jumping surprising id Software.
3. Counter-Strike 110% bunny-hop clamp (Valve wiki fetch returned 403; from search snippet).
4. CS2 January 2026 patch lines (sub-tick landing, jumps no longer cost stamina).
5. AWP move speed (200 is most cited, sources conflict). Also CS:GO sv_accelerate is 5.5 or 5.6, not used in the post.
6. Gun speed multipliers quoted in the CS section (Barrett 0.82, knife 1.3).
7. Titanfall 2 wall run duration (only Titanfall 1's 1.75 s found).
8. Call of Duty slide cancel history (GameSpot, not patch notes).
9. Black Ops 6 has no air-speed tech worth mentioning.
10. Phantom Forces super jump timing compared with this game's.
11. Splitgate and Warframe: add or cut.
12. Counter-Strike's descent from Quake code (stated from general knowledge, not checked).
13. A source for Counter-Strike movement inaccuracy.

Sources, this game
- src/game/core.ts, src/game/player.ts (coreMove, coreSlide, coreTuck, coreDive, slideSpeed, kick, aimOff; stamina costs)
- bun tools/core.ts --quick, run on Dec 29 2026 (speeds, timing, stopping, hits, super jump heights)
- tools/flow.ts, src/ui/howto.ts, src/game/tutorial.ts
- Issues #15 (design notes), #38 (tuck-hop vs PF chain), #39 (map jumps, running in circles)
- The Current vs Core comparison page (the chart data: rules, moves, timing, stopping, hits, wall-to-wall, circles)
- Commits 47284f09, 236eeae0, 8f4afb14, 86e79308, 3b0f3902, 0211b740
- data/flow-report.md wasn't in the repo, so it wasn't used.

Sources, other games
- Quake SV_AirAccelerate: https://github.com/id-Software/Quake/blob/master/WinQuake/sv_user.c#L207-L226
- Quake 3 bg_pmove.c (constants L34-44, PM_Accelerate L240-252, jump before friction L709-720): https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c
- Rocket jumping: https://www.pcgamer.com/quake-champions-movement-guide
- CS cvars: https://totalcsgo.com/commands/svairaccelerate, https://totalcsgo.com/commands/svfriction
- Valve bunnyhopping: https://developer.valvesoftware.com/wiki/Bunnyhopping
- CS2 notes: https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/5124582150137060756 and .../1822556746157780
- Snap Tap ban: https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/6909171012611543335
- CS speeds: https://counterstrikewiki.com/Movement_Mechanics
- Titanfall designers: https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right
- Titanfall slide hop and grapple: https://titanfall.fandom.com/wiki/Slide_Hop, https://titanfall.fandom.com/wiki/Grapple
- Titanfall 1 wall run: https://titanfall.wiki.gg/wiki/Wall_Running
- Apex movement: https://apexlegends.fandom.com/wiki/Movement
- Apex tap-strafe: https://www.pcgamer.com/apex-legends-tap-strafing-removed, https://www.pcgamer.com/apex-legends-tap-strafing-nerf-has-been-delayed, https://dexerto.com/apex-legends/apex-legends-devs-quickly-revert-tap-strafing-nerf-amid-wave-of-backlash-3025874
- Apex Mantle Boost: https://www.ea.com/games/apex-legends/apex-legends/news/amped-patch-notes
- Black Ops 6: https://www.callofduty.com/blog/2024/08/call-of-duty-next-black-ops-6-reveal-global-systems-key-innovations-announcement, https://blog.playstation.com/2024/08/29/call-of-duty-black-ops-6-hands-on-report
- CoD slide cancel: https://www.gamespot.com/articles/how-to-slide-cancel-in-cod-modern-warfare-3/1100-6519059/
- Valorant: https://devtrackers.gg/valorant/p/f29d0021-walking-running-accuracy-too-high, https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-1-09
- Phantom Forces: https://roblox-phantom-forces.fandom.com/wiki/Mechanics
- Ultrakill: https://ultrakill.wiki.gg/wiki/Stamina
-->

<style>
.rf { margin: 8px 0 32px; }
.rf-chart { position: relative; display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(36px, .55fr) minmax(0, 1fr); }
.rf-lines { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.rf-lines path { fill: none; stroke: var(--bone); stroke-opacity: .2; stroke-width: 1.3; transition: stroke-opacity .18s, stroke .18s; }
.rf-lines path.lit { stroke: var(--gold); stroke-opacity: .95; stroke-width: 2.2; }
.rf.rf-dim .rf-lines path:not(.lit) { stroke-opacity: .06; }
.rf-col { position: relative; display: flex; flex-direction: column; gap: 6px; }
.rf-moves { grid-column: 3; justify-content: space-around; }
.rf button { font: inherit; color: var(--bone); text-align: left; cursor: pointer; background: var(--well); border: 1px solid var(--rule); transition: opacity .18s, background-color .18s, border-color .18s, color .18s; -webkit-tap-highlight-color: transparent; }
.rf-rules button { display: flex; gap: 8px; align-items: baseline; font-size: 14px; line-height: 1.3; padding: 5px 10px 5px 8px; border-radius: 6px; }
.rf-rules b { flex: none; min-width: 1.4em; text-align: right; color: var(--dim); font-weight: 750; font-variant-numeric: tabular-nums; }
.rf-moves button { font-size: 14.5px; font-weight: 700; line-height: 1.25; padding: 7px 11px; border-radius: 7px; background: #f6eee014; }
.rf button:hover { border-color: #f6eee066; }
.rf button.lit { border-color: var(--gold); background: #ffcf5c1c; }
.rf-rules button.lit b { color: var(--gold); }
.rf-moves button.lit, .rf button.sel { background: var(--gold); border-color: var(--gold); color: var(--ink); }
.rf button.sel b { color: var(--ink); }
.rf.rf-dim button:not(.lit):not(.sel) { opacity: .4; }
.rf figcaption { margin-top: 16px; min-height: 4.6em; color: var(--dim); font-size: 16px; line-height: 1.5; text-wrap: pretty; }
.rf figcaption strong { color: var(--bone); }
@media (max-width: 560px) {
  .rf-chart { grid-template-columns: minmax(0, 1.4fr) 30px minmax(0, 1fr); }
  .rf-col { gap: 4px; }
  .rf-rules button { font-size: 12.5px; gap: 5px; padding: 4px 6px 4px 4px; }
  .rf-moves button { font-size: 12.5px; padding: 5px 7px; border-radius: 6px; }
  .rf figcaption { font-size: 15px; min-height: 6em; }
}
@media (prefers-reduced-motion: reduce) { .rf *, .rf-lines path { transition: none !important; } }
</style>
<script>
(() => {
  const fig = document.getElementById("rules-moves"); if (!fig) return;
  const chart = fig.querySelector(".rf-chart"), svg = fig.querySelector(".rf-lines"), cap = fig.querySelector("figcaption"), intro = cap.textContent;
  const rules = [...fig.querySelectorAll("[data-rule]")], moves = [...fig.querySelectorAll("[data-rules]")];
  const ruleOf = (n) => rules[n - 1], name = (r) => r.querySelector("span").textContent;
  const links = moves.flatMap((m) => m.dataset.rules.split(" ").map((n) => ({ r: ruleOf(+n), m, path: document.createElementNS("http://www.w3.org/2000/svg", "path") })));
  for (const l of links) svg.append(l.path);
  const draw = () => {
    const box = chart.getBoundingClientRect(); svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    for (const { r, m, path } of links) {
      const a = r.getBoundingClientRect(), b = m.getBoundingClientRect(), x1 = a.right - box.left, y1 = a.top + a.height / 2 - box.top, x2 = b.left - box.left, y2 = b.top + b.height / 2 - box.top, cx = (x1 + x2) / 2;
      path.setAttribute("d", `M${x1} ${y1}C${cx} ${y1} ${cx} ${y2} ${x2} ${y2}`);
    }
  };
  let pinned = null;
  const show = (el) => {
    const on = el ? links.filter((l) => l.r === el || l.m === el) : links.filter((l) => l.m === moves[0]);
    fig.classList.toggle("rf-dim", !!el);
    for (const b of [...rules, ...moves]) { b.classList.remove("lit", "sel"); b.setAttribute("aria-pressed", String(b === pinned)); }
    for (const l of links) l.path.classList.remove("lit");
    for (const l of on) { l.path.classList.add("lit"); svg.append(l.path); l.r.classList.add("lit"); l.m.classList.add("lit"); }
    if (el) el.classList.add("sel");
    if (!el) { cap.textContent = intro; return; }
    const head = document.createElement("strong");
    if (el.dataset.how) { head.textContent = `${el.textContent}. `; cap.replaceChildren(head, el.dataset.how); return; }
    const used = on.map((l) => l.m.textContent);
    head.textContent = `Rule ${el.dataset.rule}, ${name(el)}`;
    cap.replaceChildren(head, used.length > 1 ? `, feeds ${used.length} moves: ${used.join(", ")}.` : `, feeds one move: ${used[0]}.`);
  };
  for (const b of [...rules, ...moves]) {
    b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(b); });
    b.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") show(pinned); });
    b.addEventListener("focus", () => show(b));
    b.addEventListener("blur", () => show(pinned));
    b.addEventListener("click", () => { pinned = pinned === b ? null : b; show(pinned ?? (b.matches(":focus-visible") ? b : null)); });
  }
  document.addEventListener("click", (e) => { if (pinned && !fig.contains(e.target)) { pinned = null; show(null); } });
  fig.addEventListener("keydown", (e) => { if (e.key === "Escape" && pinned) { pinned = null; show(document.activeElement && fig.contains(document.activeElement) ? document.activeElement : null); } });
  new ResizeObserver(draw).observe(chart); document.fonts?.ready.then(draw); show(null);
})();
</script>
