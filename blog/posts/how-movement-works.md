---
title: How movement works, and how it compares to other shooters
date: 2026-12-29
description: Thirteen rules for the ground, slides, the air and walls, where every fancy move comes from, and how it stacks up against Quake, Counter-Strike, Titanfall, Apex, Black Ops 6, Valorant, Phantom Forces and Ultrakill.
draft: true
---

I rewrote the movement in December. This post goes through how it works, rule by rule, then where each move comes from, the bugs I hit, and how it sits next to the shooters I've played and borrowed from.

Every number here comes from scripted inputs. I ran them through the real player code and wrote down what came out. A rebalance will move them, so read them as "at the time of writing".

## Why I threw the old movement away

The old physics grew one rule per trick.

There was a push when you tapped slide in the air. There was a sprint "kick" if you pressed Shift within 0.45 seconds of jumping out of a slide. There was a carve rule that switched on when you turned faster than a set rate. There was a slide cooldown, a scripted hang curve for the super jump, and a wall run that forced you up to 9.2 m/s whatever speed you came in at.

Each one made a single move work, and none of them talked to each other. Each needed its own tutorial step, and some of them were cheese. In the Phantom Forces style chain, the fastest thing you could do under the old physics was never press Shift at all, which is the opposite of what the move is supposed to teach.

So I set myself a goal: get the same moves out of a few general rules, and let the tricks fall out of how those rules meet. No rule exists for one move. No code watches for a sequence of keys and hands out a bonus. If you're fast, it's because of friction and acceleration. Good timing pays because being late costs you speed, and there are no timing windows.

The catch was that my promo videos had already sold the old feel, so the new physics had to reproduce it. I re-ran every shot from the promo reels under the new rules, and all five still work.

## The 13 rules

Default keys are WASD, Space to jump, Shift to sprint, C to slide and X to dive. If you've rebound them, read your own keys in their place.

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

**1. You run toward your keys, up to run pace.** Walk is 5.2 m/s and sprint is 7.2. The ground pushes you the way your keys point until your speed reaches that pace, and no further. It's your whole speed that's capped, so running in circles never gets you past a straight sprint.

**2. Ground friction lets you coast only while your keys point the way you're going.** If you're faster than a sprint, say off a landing, the extra speed drains slowly as long as you hold the way you're moving. The further your keys turn off your path, the harder it drags. Let go, or press across or back, and the ground grips you to a stop.

**3. Each stance grips.** Standing, crouching and lying flat each have their own grip. Lying flat grips six times harder than standing, which is why a dive on the ground stops you dead.

### Sliding

**4. A slide starts toward your keys.** Tap C while sprinting and you slide at about 11.7 m/s in the direction your keys point. Hold A while you tap it and you slide sideways.

**5. Slide friction.** A slide loses 7.5 m/s every second on the flat. That's a lot harder than the coast in rule 2, and that difference is what most of the moves below are built on. A slide from a sprint lasts a bit under 0.6 s and covers about 5.7 m. On a slope, a slide only picks up speed along your keys, as far as they point downhill, and it slows going uphill.

**6. A slide steers toward your keys, with skid.** It turns at a fixed rate, and while your path and your keys point different ways, you lose speed. Snap 90° and you lose 2.7 m/s. Sweep round smoothly and you lose 0.2.

**7. Shift or jump stands you up.** Tap either mid-slide and you're back on your feet, keeping your speed. Now rule 2 takes over, and rule 2 is gentle. Jump never launches you straight out of a slide. It stands you up, and the next press jumps. A jump pressed just before you land in a slide stands you up too.

### In the air

**8. The air rule, from Quake.** In the air, your keys can add speed in their direction, but only while your speed along them is under a small cap of 0.82 m/s. Hold W while already moving forward fast and it adds nothing. Turn, so that your keys point a bit off your path, and there's room under the cap again, so speed goes in. Air speed tops out at about 14 m/s. That's how carve works, and I'll come back to it.

**9. C in the air gives you slide speed at once.** Tap C in the air while you're moving fast and you're at slide speed straight away, still heading the way you were going. You land already sliding. The sooner you press it, the longer you fly at that speed. Pressed straight after a sprint jump, you're 4.7 m along by touchdown. Pressed 0.4 s in, 3.1 m. Not pressed at all, 3.0.

**10. Landing in a slide boosts.** When you land in a slide, part of the fall turns into forward speed, tapering off toward 13.5 m/s. A harder landing gives more.

**11. A dive in the air throws you.** Press X in the air and it throws you upward again from wherever you are, swings your speed the way your keys point, and you land flat. You get one per jump.

### Walls

These need Flow legs. Classic is still the default; you pick Flow in the Legs choice on the Play page.

**12. A wall run keeps your speed.** Jump at a wall at a slant holding W and you run along it for up to about 1.6 s. You keep the speed you came in with. The old physics boosted you to 9.2 m/s whatever you brought.

**13. A wall kick goes where you look.** Press Space on or next to a wall and you leave toward your view. Look into the wall and it mirrors you off it. Look along it and you still leave at 45° or more. A kick off a different wall from your last one is free. The same wall again costs stamina.

## What falls out of them

None of the moves below has a rule of its own. Each one is a few of the rules above, met in a particular order, and the figure at the top draws the same links.

### The PF chain

This is the main speed technique, and it's lifted from Phantom Forces. I had an agent read the key overlay of a Phantom Forces movement guide frame by frame, across nine cycles, to get the rhythm right. It isn't a bunny hop. There's a short run between hops:

1. Sprint, jump, and tap C straight after.
2. Let go of Shift in the air.
3. Press Shift again as you land. Space works too.
4. Run for a moment, then go again.

Here's what's going on. Rule 9 puts you at slide speed in the air. Rule 10 adds a little when you land in the slide. Rule 7 stands you up. Rule 2 lets you coast at that speed because you're holding forward, and rule 1 carries you into the next jump.

The timing pays off through friction. Between landing and standing up you're in a slide, and rule 5 eats 7.5 m/s every second you stay in it. So pressing late costs you a little at a time, and there's no window to hit.

<figure class="tc" id="shift-timing" aria-labelledby="tc-cap">
<div class="tc-plot" role="img" aria-label="Average speed over six links of the PF chain, by when you stand up after landing. On landing: 12.0 metres per second. 50 milliseconds late: 11.5. 100 late: 11.2. 200 late: 10.6. 400 late: 10.0. Never: 9.8. A plain sprint is 7.2.">
<div class="tc-grid" aria-hidden="true"><i style="--x:0"></i><i style="--x:2"></i><i style="--x:4"></i><i style="--x:6"></i><i style="--x:8"></i><i style="--x:10"></i><i style="--x:12"></i><b style="--x:7.2"></b></div>
<span class="tc-ref" aria-hidden="true" style="--x:7.2">Sprint</span>
<span class="tc-k" style="--r:2">On landing</span><span class="tc-bar tc-best" style="--r:2;--v:12.0"></span><span class="tc-v" style="--r:2">12.0</span>
<span class="tc-k" style="--r:3">50 ms late</span><span class="tc-bar" style="--r:3;--v:11.5"></span><span class="tc-v" style="--r:3">11.5</span>
<span class="tc-k" style="--r:4">100 ms late</span><span class="tc-bar" style="--r:4;--v:11.2"></span><span class="tc-v" style="--r:4">11.2</span>
<span class="tc-k" style="--r:5">200 ms late</span><span class="tc-bar" style="--r:5;--v:10.6"></span><span class="tc-v" style="--r:5">10.6</span>
<span class="tc-k" style="--r:6">400 ms late</span><span class="tc-bar" style="--r:6;--v:10.0"></span><span class="tc-v" style="--r:6">10.0</span>
<span class="tc-k" style="--r:7">Never</span><span class="tc-bar tc-never" style="--r:7;--v:9.8"></span><span class="tc-v" style="--r:7">9.8</span>
<div class="tc-axis" aria-hidden="true"><span style="--x:0">0</span><span style="--x:2">2</span><span style="--x:4">4</span><span style="--x:6">6</span><span style="--x:8">8</span><span style="--x:10">10</span><span style="--x:12">12</span></div>
<span class="tc-unit" aria-hidden="true">Average speed, m/s</span>
</div>
<figcaption id="tc-cap">When you press Shift after landing in the chain's slide, and the average speed over six links. Each step later costs a little; none of them falls off a cliff. Measured from scripted inputs at 60 frames a second; at 144 the numbers match to within 0.1.</figcaption>
</figure>

Under the old physics, "never" was the fastest. That's the result that convinced me the rewrite was right.

### Air slide

Tap C in the air on its own and you land sliding at slide speed. Rule 9 gets you there, rule 10 adds a little on landing, and rule 5 takes it back the longer you stay down. It's the first half of the PF chain.

### Super jump

Sprint, jump, and press X at the very top. Rule 11 throws you up again from there. A plain jump peaks at about 1.5 m. A dive pressed 0.2 s in, near the top, takes you to about 2.7 m. Rule 3 decides what happens next: you land flat, and lying flat grips hard, so you stop. Shift or Space gets you up.

Hold S as you press X and rule 11 swings your speed backwards, so you get a backwards super jump for free. Turned round, the same dive lands you 2.2 m behind where you took off.

### Slide super jump

Sprint, tap C, stand up with Shift or Space, jump, and dive at the top. That's rules 4, 5, 7, 11 and 3 in a row. The slide starts you faster than a sprint, rule 7 stands you up with that speed before slide friction wears it down, and you leave the ground at 10.9 m/s instead of 7.2. You go just as high as a super jump and land about 7.4 m out, where a super jump from a sprint lands about 4.9 m out. Then you're flat, and you stop.

### Carve

Carve has no rule of its own. It comes from rule 8, with rule 2 to carry the speed between hops.

Sprint, jump, let go of W, hold A and sweep the mouse left, smoothly. Each frame your path is a little behind where your keys point, so the air rule finds room under the cap and adds speed. Turn too hard and your keys point away from where you're going, and you lose more than you gain. Land holding the way you're going and rule 2 lets you coast into the next hop. The tutorial has a gauge under the crosshair that goes green while it's working.

Done well and chained with hops, carve holds about 13.4 m/s over 20 seconds, topping out at 14. Done sloppily, with W held and a steady turn, you sink back to sprint pace within a few hops. Holding W cuts the gain because you're already near the cap along W. Going straight, it adds nothing at all.

### Wall to wall

Bounce between two walls to climb. Rule 13 sends you toward where you look, so the trick is to look across at the far wall and press Space just before you touch each wall. Since you're then looking into the far wall, the next kick bounces you straight back. Kicks between different walls are free, so a narrow alley never runs you out. With my scripted timing jittered by up to 0.15 s, nearly every try climbs 8 m in a 2 m alley and about nine in ten do at 2.5 m. At 3.5 m it's under one in five, and at 4 m none make it.

### Wall climb

Climbing a single wall uses the same kick. Look at the wall and rule 13 bounces you off it. Hold W in the air and rule 8 eases you back for the next kick. Each kick off the same wall costs stamina, so the bar decides how high you get: one free kick and about five paid ones.

### Wall run into a tuck

Tap C on a wall run and you let go of the wall already tucked at slide speed, then land sliding. That's rule 12 holding your speed and rules 9 and 10 doing the rest, off a wall instead of off a jump. Half a second into a wall run at 6.3 m/s, letting go lands you at 6.3. Tapping C lands you sliding at 13.3.

### Sideways peek

Sprint, hold A, tap C. Rule 4 sends you sideways at slide speed, rule 6 keeps steering toward A as you look round the corner, and rule 5 runs it down.

### Stopping

Stopping comes from rules 2 and 3. Let go of everything from a sprint and you stop in 0.8 m. Press back and it's 0.24 m. Let go at chain speed and it's 1.6 m.

## Stamina

Stamina is a bar that pays for the moves that would otherwise be spammable: a slide, a dive, a double jump, the boost from landing in a slide, and a kick off the same wall you just kicked off. Walking, sprinting, standing up, hopping and carving are free.

The bar starts refilling just over half a second after you stop spending, and fills from empty in about three seconds, or half that if you play without a power. There's no setting to turn it off. The sandbox has an "Endless stamina" switch for practice.

## Bugs that only showed up when I played it

**The hockey puck.** Slide into a wall and you used to bounce off at full speed, like a puck off the boards. Now a hit costs speed in proportion to how hard you hit. Slide into a box at 30° off head-on and you keep 6% of your speed. Graze it at 85° and you keep 94%.

**I couldn't stop.** The first version let you coast at full speed with no keys held. After a chain landing you'd let go and slide about 21 m across the map. Now coasting only lasts while your keys point the way you're going, and the same landing stops you in 1.6 m.

**Slides barely steered.** I'd given the slide the air rule, and with a cap that small, aiming less than about 85° off your path did nothing. Rule 6 replaced it.

**Running in circles beat sprinting.** The ground used the air's cap, which only checks your speed along your keys. Hold W and Shift while turning and the sideways part of your speed slipped past the check. At 8 rad/s you reached 1.48 times sprint speed. Now rule 1 caps your whole speed, and turning at any rate from 2 to 10 rad/s holds you at exactly a sprint. Speed you carry in from a carve, a slide or a kick still coasts down under rule 2 as before.

**Roofs threw you off.** A slide on a roof used to run downhill by itself, whichever way you held, and carry you off the edge. A tuck landing across a 35° roof with no keys held went 20 m downhill. Now a slope only speeds a slide along your keys, so the same landing stays where it lands.

**Bots kicked off walls while staring at enemies.** Rule 13 sends you where you look, and bots look at whoever they're shooting. So the first bots on the new rules kicked off walls and flew off sideways toward their target, off their route. They now glance where they're going just before a kick.

**Kept because it's funny.** A wall run bends round a pillar. It's not realistic. I like it.

## Loose ends

Some things I decided against:

- Holding C to slide. C stays a tap.
- Steering in the air with W. The air rule is what gives carve its speed, so holding W in the air still doesn't bend you.
- Steering a tuck. Once you've tapped C in the air, you keep going the way you were going. The landing is where it turns.

One thing is still lopsided. The plain loop of jump, tap C, land sliding, stand up and jump again sustains about 13.2 m/s if you stand up the instant you land, with Shift or a second press of Space. The PF chain on the guide's rhythm is 11.9, because of the run between hops. Making jump in a slide only stand you up was partly about this: jumping once out of each landing used to hold 13.0, and now it only stands you up, so it drops to 10.7. Two quick presses still beat the chain. I want the chain on top, but I'm not touching balance again until I have numbers from real players.

## How it compares to other shooters

I didn't invent any of this. Most of it is borrowed, and the bits that weren't are mostly smaller than what the big games do. For each game below I've tried to say what its movement rewards, where its tricks come from, and where this game differs. Every claim about another game links to where I checked it.

<figure class="cg" aria-labelledby="cg-cap">
<div class="cg-grid">
<div class="cg-card"><strong>Quake</strong><dl><dt>Rewards</dt><dd>Strafe-jumping: steering with the mouse while holding a strafe key</dd><dt>Tricks from</dt><dd>One air rule, and nobody wrote the trick</dd><dt>Here</dt><dd>The same air rule, stopped at about 14 m/s</dd></dl></div>
<div class="cg-card"><strong>Counter-Strike</strong><dl><dt>Rewards</dt><dd>Standing still to shoot, and stopping fast</dd><dt>Tricks from</dt><dd>Inaccuracy while moving, friction, a bunny-hop speed limit</dd><dt>Here</dt><dd>Moving only adds scope sway, so the stop matters far less</dd></dl></div>
<div class="cg-card"><strong>Titanfall</strong><dl><dt>Rewards</dt><dd>Staying off the ground</dd><dt>Tricks from</dt><dd>Designed boosts on wall runs and slides, plus air-strafing from Source</dd><dt>Here</dt><dd>Wall runs add no speed, and the grapple is a character power</dd></dl></div>
<div class="cg-card"><strong>Apex Legends</strong><dl><dt>Rewards</dt><dd>Keeping slide momentum, plus tightly timed tech</dd><dt>Tricks from</dt><dd>Friction-based movement, and tech like tap-strafing and the superglide</dd><dt>Here</dt><dd>No mantle tech, and late timing costs speed instead of failing</dd></dl></div>
<div class="cg-card"><strong>Black Ops 6</strong><dl><dt>Rewards</dt><dd>Sprinting, sliding and diving any way while aiming</dd><dt>Tricks from</dt><dd>Designed moves, built around animation</dd><dt>Here</dt><dd>The same any-direction slide and dive, with far less animation</dd></dl></div>
<div class="cg-card"><strong>Valorant</strong><dl><dt>Rewards</dt><dd>Stopping before you shoot</dd><dt>Tricks from</dt><dd>Inaccuracy while moving and after landing</dd><dt>Here</dt><dd>Close to the opposite design</dd></dl></div>
<div class="cg-card"><strong>Phantom Forces</strong><dl><dt>Rewards</dt><dd>A slide, jump and dive rhythm</dd><dt>Tricks from</dt><dd>Slides, dives and vaults</dd><dt>Here</dt><dd>The direct ancestor of the PF chain and the super jump</dd></dl></div>
<div class="cg-card"><strong>Ultrakill</strong><dl><dt>Rewards</dt><dd>Never standing still</dd><dt>Tricks from</dt><dd>Dashes, slams, wall jumps and stamina</dd><dt>Here</dt><dd>Much slower and more grounded, because you have to be hittable</dd></dl></div>
</div>
<figcaption id="cg-cap">Eight shooters, what their movement rewards, where their tricks come from, and how this game differs. The sections below go through each one.</figcaption>
</figure>

### Quake

Quake is where rule 8 comes from, nearly line for line.

In Quake's [`SV_AirAccelerate`](https://github.com/id-Software/Quake/blob/master/WinQuake/sv_user.c#L207-L225), the speed your keys ask for is clamped to 30 units, and the game only adds speed while your speed *along your keys* is under that. Your total speed is never checked. So if you hold a strafe key and turn the mouse, your keys always point a bit off your path, there's always room under the cap, and you get faster. Nobody wrote a "strafe-jump" rule. It's a side effect of one function.

My cap is 0.82 m/s against a sprint of 7.2, about a ninth. Quake's is 30 against a [run of 320](https://github.com/id-Software/Quake/blob/master/WinQuake/sv_user.c#L167), a bit under a tenth. I didn't plan that, but it's close.

Quake III also [checks for a jump before it applies ground friction](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c#L710-L720), so a jump pressed as you land keeps all your speed. I do the same thing a different way. A jump pressed just before landing is held for about 0.13 s, and it fires the instant you touch down, before the ground gets to grip you.

Where I'm weaker: Quake's air rule lets good players keep getting faster, long past a run. Mine stops adding air speed at about 14 m/s, because this is a sniper game and people need to be hittable. There's also no rocket jumping, a combo that [PC Gamer says](https://www.pcgamer.com/quake-champions-movement-guide) "surprised id".

### Counter-Strike

Counter-Strike's engine, GoldSrc, is [a heavily modified Quake engine](https://en.wikipedia.org/wiki/GoldSrc), so the family resemblance is real. Its movement rewards the opposite thing, though, which is stopping.

Your shots get far less accurate while you move. The [Counter-Strike wiki](https://counterstrikewiki.com/Movement_Mechanics) says moving while firing made the AK-47 and other rifles in CS:GO "so inaccurate that they were close to useless". So the core skill is counter-strafing: tapping the opposite key to cancel your speed and shoot while you're still. Valve has backed that up. In August 2024 it [started kicking players who automate their inputs](https://steamcommunity.com/ogg/730/announcements/detail/6500469346429600837), naming keyboards' "Snap Tap" modes that can do the counter-strafe for you, and said "Developing one's coordination and reaction time has always been key to mastering Counter-Strike."

Bunny hopping exists but is held down. CS2's [patch notes for June 30, 2023](https://steamcommunity.com/ogg/730/announcements/detail/3650779172087295220) say "Bunnyhopping once again has a speedlimit". Its jumping has kept changing since: a [January 2026 update](https://www.dust2.us/news/69852/revamped-anubis-movement-improvements-two-new-care-packages-go-live-in-january-21st-cs2-update) calculated landing time with sub-tick precision and stopped jumping and landing from affecting stamina.

Your gun also sets your speed. On the [same wiki](https://counterstrikewiki.com/Movement_Mechanics), the knife runs at 250 units and the AWP at 200, halved to 100 when scoped.

How this game differs: my ground is closer to Counter-Strike's than to Quake's. Rule 1 caps you at run pace and rule 2 stops you quickly, as in CS. The air is Quake's. And moving costs you much less when you shoot. Outside hip-fire, an aimed shot goes where the crosshair is, with two exceptions: automatic guns bloom as you hold the trigger, and the Brown Bess wanders a little. Moving only makes a scope sway more, about two and a half times as much at a run as standing still, and that sway is smooth, so you can aim through it. The stop-to-shoot skill that defines Counter-Strike is mostly absent. That makes this game easier to start, and it means a fast player is harder to punish. I'd rather admit that than pretend it's balanced the same way.

The gun you carry scales your speed here too, from the Barrett at 0.82 of normal up to the Karambit at 1.3.

### Titanfall

Titanfall is the game people think of when they hear "movement shooter", and it does a lot more than I do.

[Game Developer's piece on Titanfall's controls](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right) says wall running gives a boost, jumping off a wall boosts you further, and the slide grants a small boost of its own. Lead software engineer John Haggerty says he "threw in a basic slide, and people loved it". The same piece calls air-strafing "an inheritance from the Source engine". So Titanfall mixes designed boosts with inherited physics.

Titanfall 2's [slide hop](https://titanfall.wiki.gg/wiki/Slide_Hop) is close to my jump, tuck, land loop: press crouch before you land, jump the moment you touch down, and you keep your speed, sometimes gain it. The difference is that its jump goes straight out of the slide, where rule 7 makes mine stand you up first. Its [grapple](https://titanfall.wiki.gg/wiki/Grapple) swings, and swinging below the anchor speeds you up.

How this game differs: rule 12 means my wall run gives no speed at all. It keeps what you bring. That's deliberate. The old physics forced you to 9.2 m/s on a wall, which made wall runs a free speed source, and I didn't want one. The cost is that wall running here is a way to get somewhere, not a way to go faster. My wall runs last up to about 1.6 s, a touch shorter than [the first Titanfall's 1.75 s](https://titanfall.wiki.gg/wiki/Wall_Running).

There's a grapple here too, but it's one character's power, not part of the movement rules.

### Apex Legends

Apex is the closest big game to what I've got, because it's slide-based. Its [movement page](https://apexlegends.wiki.gg/wiki/Movement) puts sprint at 7.59 m/s, a hair faster than mine, and says a slide on flat ground lasts "about a second". Jumping out of a slide keeps your momentum longer than jumping out of a sprint, and since slowing down "is based on friction", staying in the air keeps your speed. That's the same thing that makes my PF chain work.

The difference is in the hard tech. Apex has tap-strafing and the superglide, a jump and crouch pressed together at the top of a mantle, in what the same page calls "a very slim window". Respawn has been uneasy about some of it. In 2021 it said it would remove tap-strafing because "It's inaccessible, lacks readability/counterplay" ([PC Gamer](https://www.pcgamer.com/apex-legends-tap-strafing-removed)), then [delayed the change](https://www.pcgamer.com/apex-legends-tap-strafing-nerf-has-been-delayed). In January 2025 it added a buffer to tap strafes and [reverted it a day later](https://dexerto.com/apex-legends/apex-legends-devs-quickly-revert-tap-strafing-nerf-amid-wave-of-backlash-3025874), saying "This change affected more than we intended." And in November 2025 the [Amped patch](https://www.ea.com/games/apex-legends/apex-legends/news/amped-patch-notes) gave every Legend a Mantle Boost, "granting velocity on a timed input after a mantle", which reads to me like an official take on the superglide.

How this game differs: I've tried to avoid tricks that need a tight input window. Here, late timing costs you speed a little at a time. That's a tradeoff. Apex's tech has a very high ceiling and gives the best players something to master for years. Mine has a lower ceiling and is easier to learn. There's no mantle tech here at all. A climb is just a climb.

### Call of Duty: Black Ops 6

Black Ops 6 calls its system Omnimovement. Treyarch's [own blog](https://www.callofduty.com/blog/2024/08/call-of-duty-next-black-ops-6-reveal-global-systems-key-innovations-announcement) says it "allows you to Sprint, Slide, and Dive in any direction", with "a newly enhanced supine prone", all with "a full 360 degrees range of motion".

The moves are designed as moves. The same blog names "The 180 Degree Combat Dive" as "a technique designed to show off Omnimovement". Call of Duty has also flip-flopped on tech players found: [GGRecon](https://www.ggrecon.com/guides/modern-warfare-3-slide-cancel/) notes slide canceling was removed in Modern Warfare II and came back in Modern Warfare III, where it no longer resets tactical sprint.

How this game differs: rule 4 gives you the same any-direction slide, and rule 11 gives you a dive that goes where your keys point. You can't lie on your back. Black Ops 6 has a far bigger animation budget, and it reads much better to the person watching. What I have on top is the Quake air rule, so a jump can build speed.

### Valorant

Valorant is close to the opposite of this game, and I find that useful.

A Riot developer [wrote in 2020](https://devtrackers.gg/valorant/p/f29d0021-walking-running-accuracy-too-high) that "most weapons (shotguns excluded) are not reliable when shooting in a full movement state", and shared community testing that put a counter-strafe from a run to a full stop with the Phantom at about 0.16 s. In [patch 1.09](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-1-09) Riot made landing from a jump inaccurate for longer, 0.225 s, because "players landing from a jump are able to shoot accurately sooner than is reasonable".

The whole point is that movement positions you, and then you stop to fight. Movement isn't meant to be a skill you show off mid-fight.

How this game differs: here, movement and shooting overlap. That makes fights more chaotic and less readable than Valorant's. If you like how Valorant makes everyone stop to shoot, this game will feel unfair to you. It's a deliberate choice, but it's a real cost.

### Phantom Forces

Phantom Forces is the direct ancestor. The PF chain is named after it.

Its [wiki](https://roblox-phantom-forces.fandom.com/wiki/Mechanics) describes two slides: one you can steer while holding sprint, and one sideways or backward from tapping C just after you let go of Shift. Its dive, X while sprinting, launches you as if you'd jumped and lands you prone. Its "super jump" is a jump with a dive "within a few frames", for a small boost to height, and near certain walls the game can read it as a vault, which makes me think it was found rather than designed. Sliding before a vault can give you a speed boost after it.

How this game differs: I copied the keys and the rhythm, and then built the physics underneath from rules. The PF chain here is measured against the rhythm in a real Phantom Forces guide. My super jump works best pressed at the top of the jump, where Phantom Forces' comes a few frames after takeoff, because my dive throws you up from wherever you are. I haven't measured Phantom Forces' own speeds, so I can't tell you which is faster.

### Ultrakill

Ultrakill is the other end of the scale. Its [wiki](https://ultrakill.wiki.gg/wiki/Stamina) has you walking at 16.5 units a second, sliding at 24 and dashing at 49.5. A dash costs one of three stamina pips, and you get at most three wall jumps in the air. Slam storage, where you slide against a wall, slam, and quickly wall jump off to keep the slam for later, is the kind of trick that comes from simple rules meeting.

How this game differs: I'm much slower and much more grounded, because you're meant to be able to snipe people. The stamina idea is similar, though. Both games put a few big moves on a meter and leave basic movement free.

## Where that leaves it

It's simpler than Titanfall or Apex. There's less to master, and no years-deep tech. The ceiling is lower, and capped on purpose at about 14 m/s.

It's more mobile than Counter-Strike or Valorant, and moving costs you much less when you shoot. That makes it more chaotic and harder to read.

What it does have is a small set of rules that all the moves come from, with timing that pays off in speed instead of in windows. You can learn each rule once and then find combinations I didn't plan. That was the point of the rewrite.

If you want to try it, the tutorial has a lesson for each move, with slow motion on every timed press.

<style>
.tc { margin: 8px 0 32px; --max: 13; }
.tc-plot { position: relative; display: grid; grid-template-columns: 7.4em minmax(0, 1fr) 2.6em; grid-auto-rows: auto; column-gap: 12px; row-gap: 7px; align-items: center; font-variant-numeric: tabular-nums; }
.tc-grid { grid-column: 2; grid-row: 1 / 8; align-self: stretch; position: relative; }
.tc-grid i, .tc-grid b { position: absolute; top: 0; bottom: 0; left: calc(var(--x) / var(--max) * 100%); border-left: 1px solid var(--rule); }
.tc-grid b { border-left: 1.5px dashed var(--gold); opacity: .75; }
.tc-ref { grid-column: 2; grid-row: 1; position: relative; left: calc(var(--x) / var(--max) * 100%); transform: translateX(-50%); width: max-content; font-size: 12.5px; font-weight: 700; color: var(--gold); background: var(--ink); padding: 0 5px; line-height: 1.4; }
.tc-k, .tc-bar, .tc-v { grid-row: var(--r); }
.tc-axis, .tc-unit { grid-column: 2; }
.tc-axis { grid-row: 8; } .tc-unit { grid-row: 9; }
.tc-k { grid-column: 1; font-size: 14.5px; color: var(--dim); text-align: right; line-height: 1.2; }
.tc-bar { grid-column: 2; position: relative; height: 22px; width: calc(var(--v) / var(--max) * 100%); background: #f6eee052; border-radius: 0 4px 4px 0; }
.tc-bar.tc-best { background: var(--gold); }
.tc-bar.tc-never { background: #ff3b66b3; }
.tc-v { grid-column: 3; font-size: 14.5px; font-weight: 700; }
.tc-axis { grid-column: 2; position: relative; height: 1.3em; border-top: 1px solid #f6eee066; margin-top: -2px; }
.tc-axis span { position: absolute; top: 3px; left: calc(var(--x) / var(--max) * 100%); transform: translateX(-50%); font-size: 12.5px; color: var(--dim); }
.tc-unit { grid-column: 2; font-size: 13px; color: var(--dim); text-align: center; margin-top: 2px; }
.tc figcaption, .cg figcaption { margin-top: 14px; color: var(--dim); font-size: 16px; line-height: 1.5; text-wrap: pretty; }
.cg { margin: 8px 0 32px; }
.cg-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.cg-card { background: var(--well); border: 1px solid var(--rule); border-radius: 8px; padding: 12px 14px 13px; }
.cg-card strong { display: block; font-size: 17px; font-weight: 800; letter-spacing: -.01em; margin-bottom: 6px; }
.cg-card dl { margin: 0; display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 10px; font-size: 14.5px; line-height: 1.4; }
.cg-card dt { color: var(--dim); font-weight: 650; font-size: 12.5px; text-transform: uppercase; letter-spacing: .05em; padding-top: 2px; }
.cg-card dd { margin: 0; text-wrap: pretty; }
.cg-card dt:nth-of-type(3), .cg-card dt:nth-of-type(3) + dd { color: var(--gold); }
@media (max-width: 560px) {
  .tc-plot { grid-template-columns: 5.6em minmax(0, 1fr) 2.3em; column-gap: 8px; }
  .tc-k, .tc-v { font-size: 13px; }
  .tc-bar { height: 18px; }
  .tc figcaption, .cg figcaption { font-size: 15px; }
  .cg-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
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
