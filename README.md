# Sniper Pro Max

A fast, relaxed sniper game that runs in your browser. Slide, jump and grapple your way round, or sit on a dune and pop heads.

**[Play it at guns.bryanhu.com](https://guns.bryanhu.com)**. There's nothing to install and no account needed. Use Chrome or another browser with WebGL 2, and a mouse.

![A headshot through the Dragunov's scope on Blue Hour](docs/img/headshot.webp)

## What's in it

- **Every gun is unlocked.** Each sniper rifle has its own job, from the quick little Scout to a .50 cal that shoots through walls. There are automatics, a shotgun, pistols and a flintlock musket too.
- **Movement worth learning.** Sprint, slide, dive, hop and climb. Turn on Flow legs to add wall running and a double jump.
- **Characters with one power each**, such as a grapple, a teleport or a wall of ice.
- **Bots or people.** Play a match against bots, join a live game of eight a side, or climb the ranked 1v1 ladder. Live games can be private, with a code to send your friends.
- **A sandbox.** No clock and no score, just you, the map and as many bots as you want to practise on. You can tune how your guns handle there too.
- **Highlights.** The game keeps your best moments and plays them back, and you can save them as video.

## The maps

| | | |
| :---: | :---: | :---: |
| ![Saffron Row](public/ui/map-souk.webp) | ![Night Shift](public/ui/map-annex.webp) | ![White Noon](public/ui/map-quarry.webp) |
| **Saffron Row**<br>One long market street | **Night Shift**<br>Corridors, a metro platform and a cold yard | **White Noon**<br>A marble quarry in full sun |
| ![Blue Hour](public/ui/map-rooftops.webp) | ![Dirty Weather](public/ui/map-freighter.webp) | ![Empty Quarter](public/ui/map-dunes.webp) |
| **Blue Hour**<br>Rooftops at last light | **Dirty Weather**<br>A container ship in a storm | **Empty Quarter**<br>A desert town between two dunes |

## Controls

| Do this | Press |
| --- | --- |
| Move | `W` `A` `S` `D` |
| Fire, aim | Left click, right click |
| Jump, climb | `Space` |
| Sprint, or hold your breath when scoped | `Shift` |
| Slide, or crouch when you're not sprinting | `C` |
| Dive | `X` |
| Reload | `R` |
| Your character's power | `Q` |
| Grenade, smoke | `G`, `E` |
| Knife | `F` |
| Change loadout | `B` |

You can change every key under **Controls** in the game.

## Ideas and bugs

Think a gun is too strong, too weak or just feels wrong? [Tell us with the gun balance form](https://github.com/ThatXliner/sniper-pro-max/issues/new?template=gun-balance.yml). For anything else, [open an issue](https://github.com/ThatXliner/sniper-pro-max/issues/new/choose).

## Run it yourself

You need [Bun](https://bun.sh).

```sh
git clone https://github.com/ThatXliner/sniper-pro-max.git
cd sniper-pro-max
bun install
bun run dev      # http://localhost:5188
```

That starts the game and its live server. `bun test` runs the tests, which take a few minutes.

It's written in TypeScript with [three.js](https://threejs.org), and Bun runs the live server. [Working on Sniper Pro Max](docs/developing.md) says which file to change for what, how live games and highlights work, and how to rebuild the maps' lighting.

## Credits

The music is by Kevin MacLeod. The sounds, scans and recorded movement come from many generous people, all listed in [CREDITS.md](CREDITS.md) with their licenses.

## License

The code, and everything [CREDITS.md](CREDITS.md) lists as made for this game, is under the [GNU AGPL v3](LICENSE). You can use and change it, but if you share your version or let people play it online, you have to share its source under the same license.

Music, sounds, scans and other work by other people keep their own licenses, listed in [CREDITS.md](CREDITS.md). The hit marker, kill and headshot sounds belong to StyLiS Studios and aren't covered by this license.
