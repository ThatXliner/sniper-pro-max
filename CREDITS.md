# Credits

## Music
Kevin MacLeod (https://incompetech.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Trimmed, faded and level-matched.

- "Desert City": title and end screens
- "Ibn Al-Noor": Saffron Row
- "Mesmerize": Night Shift
- "Beauty Flow": White Noon
- "Bossa Antigua": Blue Hour
- "Rising Tide": Dirty Weather
- "Finding the Balance": Empty Quarter
- "Symmetry": Night Shift
- "Robobozo": the armory in a run of zombies
- "Cyborg Ninja" and "Voltaic": Last Orders

Scott Buckley (https://www.scottbuckley.com.au), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Trimmed, faded and level-matched.

- "Simulacra": White Noon
- "Electric Dreams": Last Orders
- "Terminus", "Vanguard", "Goliath" and "Escape Velocity": a run of zombies
- "Eyes in the Void", "Juggernaut" and "Uprising": a run of zombies, once the waves come as fast as they get

## Sound

Hit marker, kill and headshot sounds from Phantom Forces by StyLiS Studios.

CC0 sound libraries:

- [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library): every gunshot except the musket's, the Sharps' and the silly guns'
- OpenGameArt packs: 75 CC0 breaking/falling/hit SFX, Equipment clicks II and III, Fantozzi's footsteps, Glass break, Gun reload sounds, Swishes sound pack, Wind whoosh loop, Kenney's Interface sounds
- Freesound: Wdomino (517118 and siblings, footsteps), Eipeiknip (210102, brass on concrete), GryffDavid (318964, shell casings), Shamewap (389681, cloth), qubodup (67469, M67 grenade), FxKid2 (367622, debris), SypherZent (420674, cut), minituffy (385966, stab), Harrisando (466216, unsheathing), michorvath (270589, anvil), alienistcog (125932, a musket across a field), fennelliott (347647, a musket close up), Smukey9 (415146, rod on a pipe), Alexbuk (391794, door bolt), Anthousai (406555, pipe), Shamewap (389680, falling rod), shelbyshark (505197, cocking), DiArchangeli (462111, match), xenognosis (137259, salt), filo123 (804974, paper), Breviceps (458398, balloon), Kneeling (448002, cannon), wavecal22 (753109, compressed air), Bertsz (500912, squashed fruit), melissapons (178156, tomatoes), Kastenfrosch (521957, wet impact), C-V (516815, aerosol), ThunderQuads (467204, lighter), SomeoneCool15 (423777, lighter), 231189 (708619, paintball gun), Anthousai (448334, marbles), qubodup (840511, rocket), ReadeOnly (186933, whistle), bruno.auzet (538795, an old musket fired in the mountains: the Sharps' shot), reg7783 (131304, a pneumatic nailer firing, and 131302, its air line letting go), Singular_Estudio (136462, a train's air line letting go between cars) and tranzfusion (642961, a fire extinguisher): the grapple's harness venting when you let go early
- The level-up chime: brass from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) by sgossner (trumpet, tenor trombone and F horn), the celesta of Macsat-Rd ([Freesound 420487–420498](https://freesound.org/people/Macsat-Rd/sounds/420489/)) and the Steinway B of the [Versilian Community Sample Library](https://github.com/sgossner/VCSL), all CC0, each tuned to pitch by under two semitones. A bass drum ([373379](https://freesound.org/people/sgossner/sounds/373379/)) and a timpani hit ([373935](https://freesound.org/people/sgossner/sounds/373935/)) from sgossner sit under it (`tools/audio/levelup_inst.py`)
- [Bottle and drink sounds](https://opengameart.org/content/liquid-bottle-drink-set) by qubodup, CC0: the energy drink's cap cracking and hissing, and the swallows (`tools/audio/build.py`)
- Dirty Weather's rain and sea, from OpenGameArt: [amb_rain_loop_2](https://opengameart.org/content/amb-rain-loop-2), [Rain gutter loop](https://opengameart.org/content/rain-gutter-loop), [Beach ocean waves](https://opengameart.org/content/beach-ocean-waves) by jasinski

- The last half-minute's crackle, and the zap and discharge of a tram wire that's been hit, CC0 recordings from Freesound: JoelAudio's [ELECTRIC_ZAP_001](https://freesound.org/s/136542/), follytowers' [high-voltage-discharge-1](https://freesound.org/s/415960/) (a tesla coil at Kew) and parabolix's [jacobs ladder from side](https://freesound.org/s/449013/)
- Positional ambience (fountain, air conditioner, generator, wind, engine room, waves, hull creak, traffic, station hum), all CC0 recordings from Freesound, cut into loops and level-matched by `tools/audio/places.py`: roman_cgr ([415027](https://freesound.org/people/roman_cgr/sounds/415027/), fountain), MATRIXXX_ ([515859](https://freesound.org/people/MATRIXXX_/sounds/515859/), air conditioner), jameswrowles ([516759](https://freesound.org/people/jameswrowles/sounds/516759/), diesel generator), felix.blume ([216892](https://freesound.org/people/felix.blume/sounds/216892/), wind), mrmayo ([74915](https://freesound.org/people/mrmayo/sounds/74915/), ferry engine room), tiennotg ([551436](https://freesound.org/people/tiennotg/sounds/551436/), waves on a hull), ericnorcross81 ([555134](https://freesound.org/people/ericnorcross81/sounds/555134/), barges rubbing), risto_alcinov ([371261](https://freesound.org/people/risto_alcinov/sounds/371261/), distant traffic), kyles ([450899](https://freesound.org/people/kyles/sounds/450899/), metro station hum)

Each map's reverb convolves the world's sounds with real impulse responses from [OpenAIR](https://www.openair.hosting.york.ac.uk/), Audio Lab, University of York, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Trimmed, with the direct sound removed and the tail faded (`tools/fetch-irs.ts`):

- [Troller's Gill](https://webfiles.york.ac.uk/OPENAIR/IRs/trollers-gill/): the open air, a limestone gorge
- [Falkland Palace Royal Tennis Court](https://webfiles.york.ac.uk/OPENAIR/IRs/falkland-palace-royal-tennis-court/): rooms and under cover
- [R1 Nuclear Reactor Hall](https://webfiles.york.ac.uk/OPENAIR/IRs/r1-nuclear-reactor-hall/): the freighter, a hall of concrete and steel

The musket and the Sharps also use recordings licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cut up, mixed and pitched:

- aaronsiler: [musket 1](https://freesound.org/people/aaronsiler/sounds/128977/) and [musket 3](https://freesound.org/people/aaronsiler/sounds/128979/), a flintlock from 1770
- J8054: [musket_fire_1](https://freesound.org/people/J8054/sounds/648750/) and [musket_fire_2](https://freesound.org/people/J8054/sounds/648749/), the lock of a 1777 Charleville, and [musket_fire_9](https://freesound.org/people/J8054/sounds/648755/), one firing, under the Sharps' shot

The Coach Gun's sounds are recordings, cut and levelled and never pitched or built up (`tools/audio/build.py`):

- Its shots are cut from [Two close range shots](https://freesound.org/people/moosegravy/sounds/435405/) and [Two close range shots2](https://freesound.org/people/moosegravy/sounds/435403/) by moosegravy, side-by-side shotguns shot at pheasants, CC0
- Its break, empties, shells and close are the Stoeger Coach Gun from TheFirearmGuy's *1H1S1R Ep 18* by smill.and.welson, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): [Break (1) Open [Composite]](https://freesound.org/people/smill.and.welson/sounds/858548/), [Break (1) Close](https://freesound.org/people/smill.and.welson/sounds/858547/), [Bullet Pull (1) [133ms]](https://freesound.org/people/smill.and.welson/sounds/858578/) and [(2) [100ms]](https://freesound.org/people/smill.and.welson/sounds/858582/), and Bullet Insert [(1)](https://freesound.org/people/smill.and.welson/sounds/858558/), [(2)](https://freesound.org/people/smill.and.welson/sounds/858562/) and [(3)](https://freesound.org/people/smill.and.welson/sounds/858566/), all [133ms]

The firework's burst is cut and mixed from:

- [Fireworks, Crackle, A](https://freesound.org/people/InspectorJ/sounds/328864/) by InspectorJ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Fireworks Rocket](https://freesound.org/people/qubodup/sounds/238955/) by Iwan Gabovitch (qubodup), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

The .50 cals' reloads and the BFG 50's shot are cut and mixed from these, all CC0. The shot is laid over the Barrett's:

- [The M82A1's charging handle](https://freesound.org/people/qubodup/sounds/855598/) and [a box magazine going into a sniper rifle](https://freesound.org/people/qubodup/sounds/855601/) by qubodup, from footage by the National Guard Marksmanship Training Center
- [Thuds](https://freesound.org/people/Nic3_one/sounds/434876/) by Nic3_one and [Muffled Distant Explosion](https://freesound.org/people/NenadSimic/sounds/149966/) by NenadSimic: the clunk of the magazine, and the shove and the roll under the shot
- [50CaliberOnePigRoast2012](https://freesound.org/people/kvgarlic/sounds/169170/) by kvgarlic, and Barrett M82A1 Sniper Shot [5](https://freesound.org/people/qubodup/sounds/855596/) and [6](https://freesound.org/people/qubodup/sounds/855597/) by qubodup: the BFG's shot

Skip's teleport is cut and mixed from these, all CC0:

- [Quick deep breath](https://freesound.org/people/abrmy/sounds/547906/) by abrmy, and [blowing](https://freesound.org/people/helhel/sounds/346237/) by helhel: the breath going in
- [Shirt Whoosh 1](https://freesound.org/people/saturdaysoundguy/sounds/391448/) by saturdaysoundguy, and [Short Wind/Air Woosh](https://freesound.org/people/NIKOKnecht/sounds/569109/) by NIKOKnecht: the rush through
- [Thuds](https://freesound.org/people/Nic3_one/sounds/434876/) by Nic3_one, [Muffled Distant Explosion](https://freesound.org/people/NenadSimic/sounds/149966/) by NenadSimic, and [Wing Flap (Flag Flapping) 5a](https://freesound.org/people/ani_music/sounds/244982/) by ani_music: the landing

Shift's wall is cut and mixed from these, all CC0 and all at the speed they were recorded:

- [Ice cracking](https://freesound.org/people/timbreknight/sounds/342546/) by timbreknight, and [ice_cracking_01](https://freesound.org/people/Mooe/sounds/169897/) by Mooe: the wall coming up, and its creak as it melts. Also thin ice cracking where it's shot, and creaking under your feet
- [rock hitting icy lake](https://freesound.org/people/ultraaxvii/sounds/591152/) by ultraaxvii, [Ice Piece Drop On Frozen Puddle](https://freesound.org/people/jakubp.jp/sounds/557110/) by jakubp.jp, and [ice break on ice](https://freesound.org/people/itinerantmonk108/sounds/668786/) by itinerantmonk108: bullets hitting it
- [ICEBrk_Break04](https://freesound.org/people/InMotionAudio/sounds/719973/) by InMotionAudio, and [Breaking icicles 4](https://freesound.org/people/AugustSandberg/sounds/677718/) by AugustSandberg: a part shot down, and the wall going when its time is up

Snow, icicles and flowerpots that come off when they're shot are cut from these, all CC0 and all at the speed they were recorded:

- [Snow - Collapse and fall](https://freesound.org/people/Vrymaa/sounds/775014/) by Vrymaa: snow letting go of a roof, and coming down
- JM_IMPACT_01a and 01c, Snow on cement ([167076](https://freesound.org/people/Julien_Matthey/sounds/167076/), [167080](https://freesound.org/people/Julien_Matthey/sounds/167080/)) by Julien_Matthey: the slap as it lands
- [Breaking icicles 4](https://freesound.org/people/AugustSandberg/sounds/677718/) by AugustSandberg: an icicle smashing
- [Clay Pottery Drop 'n' Break](https://freesound.org/people/Kinoton/sounds/399080/) by Kinoton: a flowerpot

A steam engine's pipe that's hit is [small steam locomotive hiss and honk](https://freesound.org/people/Garuda1982/sounds/575649/) by Garuda1982, CC0 and at the speed it was recorded.

Final Call's luggage is cut from these, both CC0 and both at the speed they were recorded:

- [Industrial Conveyor Belt](https://freesound.org/people/Kinoton/sounds/519027/) by Kinoton: the baggage belts running
- [Rolling suitcase 5](https://freesound.org/people/Aurelon/sounds/423702/) by Aurelon: a wheelie bag rolling away

A tree bursting into leaves when it's shot is cut from [Plants or ferns - Manipulation & Hit](https://freesound.org/people/Vrymaa/sounds/770112/) by Vrymaa, CC0, at the speed it was recorded.

The clapperboard on the film set is [Clapboard sound](https://freesound.org/people/uEffects/sounds/207867/) by uEffects, CC0, only cut and levelled.

The reading room's pages, books and clockwork are recordings from Freesound, all CC0, cut, layered and levelled, at the speed they were recorded:

- [Paper Flutter](https://freesound.org/people/mickdow/sounds/320913/) by mickdow and [Paper Fluttering](https://freesound.org/people/bbrocer/sounds/382654/) by bbrocer: pages coming out of a book
- [Falling Book](https://freesound.org/people/JGarc/sounds/427290/) by JGarc: a book landing
- [clockwork](https://freesound.org/people/ChemiCatz/sounds/586150/) by ChemiCatz and [Clockwork motor](https://freesound.org/people/robindouglasjohnson/sounds/698991/) by robindouglasjohnson: the hanging planets winding up and running down
- [Small clock fast tick tock](https://freesound.org/people/TRP/sounds/574400/) by TRP: the hall clock racing

The rudders and elevators on Boneyard's old planes creak with these, both CC0 and at the speed they were recorded:

- [Metal Creak 1](https://freesound.org/people/ingudios/sounds/119465/) by ingudios
- [Creaking Metal Wire of Wooden Gate](https://freesound.org/people/qubodup/sounds/861827/) by qubodup

Banners rip with [Clothes - fabric - tear - rip - bedsheet - close](https://freesound.org/people/ValentinPetiteau/sounds/627626/) by ValentinPetiteau and drop with [flap flag throw unfurl dramatically, or laundry sheet or blanket](https://freesound.org/people/kyles/sounds/637534/) by kyles, both CC0, cut and levelled at the speed they were recorded.

The windmill on Goat Path creaks with [S30-12 Windmill turning and creaking](https://freesound.org/people/craigsmith/sounds/675532/) by craigsmith, CC0, cut and levelled at the speed it was recorded.

Block Party's noises are cut from these, all CC0 and all at the speed they were recorded, though a smaller duck plays faster:

- [rubber duck -CsG-](https://freesound.org/people/csaszi/sounds/350917/) by csaszi: every rubber duck you can shoot
- [Balloon Pop](https://freesound.org/people/Lukeo135/sounds/563197/) by Lukeo135, and [Balloon Pop One](https://freesound.org/people/belanhud/sounds/537897/) by belanhud: the balloons
- [Arcade Change](https://freesound.org/people/HarryPeeks/sounds/242138/) by HarryPeeks: coins pouring out of a machine
- [Fire Hydrant Flushing to street](https://freesound.org/people/jdr3productions/sounds/637125/) by jdr3productions: a hydrant going off

Water is cut from these, all CC0 and all at the speed they were recorded:

- [S31-17 Bullets hitting water](https://freesound.org/people/craigsmith/sounds/675947/) by craigsmith: rounds and grenades going in
- [Wading in Shallow Water](https://freesound.org/people/ryansitz/sounds/342932/) by ryansitz: somebody wading
- [jump into water splash sound](https://freesound.org/people/NIkhill%20Kumar/sounds/320330/) by NIkhill Kumar: somebody falling in

The melee weapons are trimmed, filtered and level-matched from these, all at the speed they were recorded. CC0 unless marked:

- [Swinging a Large Knife or Sword](https://freesound.org/people/MoveAwayPodcast/sounds/555732/) by MoveAwayPodcast, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): the machete's swing
- [Swoosh](https://freesound.org/people/pasdepoisson/sounds/201216/) by pasdepoisson, a baseball bat swung past the mic: the bat's swing
- [Medium Stick Whooshes, Multiple Takes 01](https://freesound.org/people/HECKFRICKER/sounds/728718/) by HECKFRICKER: the hammer's swing
- [Whoosh - Long Bamboo stick - OS ST 13](https://freesound.org/people/Sadiquecat/sounds/855844/) by Sadiquecat, and [Short Whoosh, 13x](https://freesound.org/people/Kinoton/sounds/427979/) by Kinoton: the stick's swing
- [Close Combat Baseball Bat Head Hits Multiple](https://freesound.org/people/cjfilmmaker/sounds/328317/) by cjfilmmaker, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), over [Punches and hits](https://freesound.org/people/DSPena/sounds/241950/) by DSPena: the bat's hit
- [Hammer hitting body](https://freesound.org/people/davethefxguy/sounds/515860/) by davethefxguy: the hammer's hit
- [Wooden Stick Whacks Medicine Ball](https://freesound.org/people/bmacphail/sounds/569541/) by bmacphail, and [Stick Hits the Head](https://freesound.org/people/maatre/sounds/735436/) by maatre: the stick's hit
- Glass break, from the OpenGameArt pack, and the glass breaking and hitting in the 75 CC0 breaking, falling and hit SFX, both CC0: the bottle going to pieces and the clink of the catch
- [Bottle and drink sounds](https://opengameart.org/content/bottle-and-drink-sounds) by qubodup (Iwan Gabovitch), CC0: the cap, the swallows and the liquid moving that go with them
- [burp sound effect](https://freesound.org/s/815339/) by riippumattog, CC0: one of the burps after the bottle's drink
- [Monster Energy Burp](https://freesound.org/s/863684/) by DavetasticDave, [belch.wav](https://freesound.org/s/345273/) by kulppari, [Belch.wav](https://freesound.org/s/170487/) by mmaruska and [BURP - 1](https://freesound.org/s/426739/) by SamuelGremaud, all CC0: the other burps after the bottle's drink
- [Long burp / Langer Rülps.wav](https://freesound.org/s/323650/) by 1000kcirtap, and [Medium Belch.wav](https://freesound.org/s/321048/) and [Long Gross Belch 2.wav](https://freesound.org/s/671209/) by MisterDerp, all CC0: the really long burp that now and then comes after the bottle's drink
- [cloth](https://freesound.org/s/389681/) by Shamewap, CC0 (the same recording as the footsteps' rustle): the hand rummaging at a hip for the next bottle
- [Sacred Bell at Byodo-In Temple 2](https://freesound.org/s/516052/) by Filmscore, please credit Imperial Pictures, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cut to one stroke, levelled and faded: the bronze bells
- [Herz-Jesu Church Single Low Bell Close](https://freesound.org/s/693718/) and [Single Small Bell Close 02](https://freesound.org/s/693771/) by JakobGille, both CC0: the big and small church bells
- [wooden spoon hitting 12in cast iron pan.wav](https://freesound.org/s/554175/) by itinerantmonk108, CC0: the cracked bell, and Big Ear's dish and its echo
- [Window break](https://freesound.org/s/648134/) by 5plus5equalspatata, [IMPACT_GLASS_BIG_WINDOW_PANE_SMASH_HAMMER](https://freesound.org/s/155620/) by samueljustice00 and [window breaking](https://freesound.org/s/613879/) by RangoAnimations, all CC0: the glass of a vending machine going
- [soda_can_full](https://freesound.org/s/829239/) by j1987, CC0: its cans rocking and hitting the ground
- [Fluorescent Light Clicks](https://freesound.org/s/875944/) by loganzsound, CC0: its light flickering
- [neon sign buzz hum frizzy mono3.flac](https://freesound.org/s/637729/) by kyles, CC0: a neon sign buzzing as it goes out
- [tram bell.wav](https://freesound.org/s/448366/) by AmazingRolo, CC0: the trams' gongs, rung on a tram in Edinburgh
- [Percussion on an Old Electric Lantern](https://freesound.org/s/506273/) by f-r-a-g-i-l-e, CC0: the hanging lanterns
- [Glass Chandelier Rattle](https://freesound.org/s/345745/) by PhilllChabbb, CC0: the chandelier in Curtain Call
- [Split Flap Display](https://freesound.org/s/261244/) by ngruber, CC0: the departures boards in Night Shift
- [room tone large office +subway train passing heard through the wall or ceiling Queens NY MS.wav](https://freesound.org/s/451063/) by kyles, CC0: the train that goes by behind the wall there
- [Two Barges Rubbing Against One-Another In Choppy Water](https://freesound.org/s/555134/) by ericnorcross81, CC0, cut to three short creaks: the ski lift's chairs
- [Laser_1.wav](https://freesound.org/s/367011/) and [laser_2.wav](https://freesound.org/s/367012/) by caleb7777, both CC0: a steel cable strung between telephone poles, hit with a wrench, four strikes laid over each other so each comes back fainter: Toll Road's cables
- [Metal Water Tank Hits](https://freesound.org/s/870788/) by CHallSmith, CC0: a round into an empty container
- [Metal thud](https://freesound.org/s/445775/) by DDT197, CC0: a round into a full one
- [Metallic Groan](https://freesound.org/s/496836/) by hinchinbrook and [Long Metal creaking](https://freesound.org/s/878048/) by AyaDrevis, both CC0: a container groaning as it sways under a crane
- [zombie sounds](https://freesound.org/s/245466/) and [zombie roar](https://freesound.org/s/245223/) by Thanra, and [Zombie Vocals - Grunts](https://freesound.org/s/181068/) by lolamadeus, all CC0, at the speed they were recorded: the dead moaning, a titan's roar, and the grunt as one swings at you
- [shofar blast medium length two tone](https://freesound.org/s/479310/) by Sonicsheep, CC0: the goat horn that calls the next wave of zombies
- [metal crank groan](https://freesound.org/s/453333/) by kyles, [Running Gear](https://freesound.org/s/315753/) by Vurca, [Metallic Groan](https://freesound.org/s/496836/) by hinchinbrook, [Plastic Grind Mechanism 1_5](https://freesound.org/s/477630/) by Joao_Janz, [Elevator Stalling 2](https://freesound.org/s/439435/) by maxmaxmaxmaxmaxmaxmax and [Thuds](https://freesound.org/s/434876/) by Nic3_one, all CC0, at the speed they were recorded: a dead escalator grinding round one more step
- [hollow plastic box, dropped](https://freesound.org/s/697092/) and [another](https://freesound.org/s/697091/) by Lemato, both CC0: a shop dummy hitting the floor

## How bodies move
The strides are recordings of real people, retimed, evened out and cut down to the few numbers a body needs (`tools/motion.ts`):

- Walking, running and running backwards: Male 1 from the [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data) by ACCAD, The Ohio State University, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Going sideways: [The 100STYLE Dataset](https://www.ianxmason.com/100style/) by Ian Mason, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Sprinting: [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) by Quaternius, CC0

## Textures, props, skies, and the bolt-action rifle and pistol scans
[Poly Haven](https://polyhaven.com), CC0. The full list is in `tools/fetch-assets.ts`.

## Hands
The shape under the gloves is the realistic hand from Blender Studio's [Human Base Meshes](https://www.blender.org/download/demo-files/#assets), CC0.

## Made for this game
The Intervention, AWP, Scout, Dragunov, Barrett, Sharps, BFG 50, Brown Bess, Remington 870, Coach Gun, Desert Eagle, BB gun, potato cannon, paintball gun and firework, the knives, grenades and attachments, gloves and soldiers (`tools/blender/models.py`), the energy drink can (`src/game/models.ts`), the maps, the sawn marble (`tools/marble.ts`), the murals, graffiti, cracks and dirt on walls (`tools/wear.ts`, over Poly Haven's old brick), the old books (`tools/books.ts`), the posters in Last Orders (drawn with OpenAI's image generation, put together by `tools/bills.ts`), and the sound mixes (`tools/audio/build.py`).

## Type
Archivo by Omnibus-Type, SIL Open Font License 1.1.

## Code
Clips are written with [Mediabunny](https://mediabunny.dev) by Vanilagy, MPL 2.0.
