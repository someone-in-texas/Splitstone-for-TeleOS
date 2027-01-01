# Inside the mountain

All game art, pixel lettering, music, effects, dialogue and puzzles were made for Splitstone. The game draws its own sprites and makes its own instrument samples. No external fonts, music services, sound libraries, recorded speech, art downloads or API keys are needed. The developer log uses the reader’s system typeface. The [science notes](SCIENCE.md) give background for the observations.

## Where to edit

| Area | Starting points |
| --- | --- |
| Boot and menus | [main.ts](../src/main.ts) owns the display clock, lifecycle and input poll. [app.ts](../src/app.ts) moves between title, files, camp, expeditions and Arcade. |
| Play | [levels.ts](../src/play/levels.ts) contains the map, stable room names, rewards and hints. [story.ts](../src/play/story.ts) assigns dialogue to rock IDs or members of the cast. [logic.ts](../src/play/logic.ts) pairs room kinds with their mechanisms. |
| Movement | [motion.ts](../src/play/motion.ts) resolves acceleration, jumping and slope contact. [follow.ts](../src/play/follow.ts) records safe crossings. [crew.ts](../src/play/crew.ts) handles independent controller claims, holds and mutual swaps. |
| Presentation | [camera.ts](../src/ui/camera.ts) assigns panes. [game.ts](../src/ui/game.ts) draws one simulation several ways. [signals.ts](../src/art/signals.ts) projects linked clues into the resulting panes. |
| Arcade | [rules.ts](../src/arcade/rules.ts) defines boards, twists, deadlines and medals. [hub.ts](../src/arcade/hub.ts) handles selections and ballots. [night.ts](../src/arcade/night.ts) records the evening. [series.ts](../src/arcade/series.ts) serves Moonball and Trestle Dash. |
| Puzzle Club | [plans.ts](../src/club/plans.ts) holds 48 plans. [machines.ts](../src/club/machines.ts) defines legal turns and searches for shortest solutions. [album.ts](../src/club/album.ts) restores and checks move history. |
| Progress | [journey.ts](../src/journey.ts) handles rewards and travel. [saves.ts](../src/saves.ts) validates and rotates copies. [room-check.ts](../src/room-check.ts) checks room-specific state. [collection.ts](../src/collection.ts) tracks amber once per discovery. [courses.ts](../src/play/courses.ts) places the 89 optional cart lamps and sets record limits for each course. |

[transition.ts](../src/ui/transition.ts) captures the last visible frame only at a scene change. A short dissolve runs on display time. The simulation keeps its normal clock throughout. Reduced Motion bypasses the capture. In [closet.ts](../src/ui/closet.ts), fitting a spare uses a temporary editor assignment, leaving the campaign’s party assignments and the previewed favorite intact.

The game samples every connected pad once per animation frame, including seats outside the current crew. It uses the optional TeleOS button buffer when available. The simulation steps at 60 Hz and caps catch-up at five ticks. A job belongs to a rock. A controller can move between rocks without disrupting that job. Simulating each pane separately would break interactions like a single trolley crossing four views.

The first chapter visits 35 of 38 rooms on one route. [The Knock Below](../src/play/letters.ts) adds 18 rooms after the first credits, for 53 on one route and 56 across the whole map. The second chapter starts only when a player chooses it. The old `finished` flag still opens Puzzle Club, and clearing `spring.parade` records the second ending. Keep room, flag, dialogue and reward IDs stable across content edits. If a shape or index must change, add a migration and test an old save with a different group of controller seats. The current version uses six keys named `splitstone.campaign.v2.1` through `splitstone.campaign.v2.6`. Each has a `.good` backup. The separate `splitstone.arcade.v1`, `splitstone.outfits.v1` and `splitstone.preferences.v1` keys keep the three shared collections apart. An Arcade run never needs to open a campaign file.

## Following the invitation

The new chapter uses the existing simulation and save format. A pilot in [letter-pilot.mjs](../tests/letter-pilot.mjs) drives the same switches, jumps and presses as a player. A proof of a solution and a player's input are separate. For example, the boat follows the arrows the crew sets and accepts any complete tour.

| Mechanism | Where to start |
| --- | --- |
| Brass caps, water jets and ferries | [spillway.ts](../src/play/spillway.ts) places platforms and coordinates the pump and crossing roles. |
| Paper routes | [current.ts](../src/play/current.ts) builds a chart and tracks the boat through the piers. |
| Printing | [proof.ts](../src/play/proof.ts) rotates and reflects stamp layers on a six-by-six grid. Each printed square needs exactly one coat. |
| Bell duets | [rain.ts](../src/play/rain.ts) pairs two banks and times a drop. A missed strike widens the next window. |
| River parade | [parade.ts](../src/play/parade.ts) assigns a rock to each lantern and sends the four calls downstream. |

## Draw a new look

1. Edit the palettes and part tables in [looks.ts](../src/looks.ts). Append choices to preserve the numerical IDs used in old outfits. A look has independent body, vein, crystal and cloth colors. Campaign hats begin at the boundary in [collection.ts](../src/collection.ts).
2. In [rock.ts](../src/art/rock.ts), lay out each silhouette as half-widths from head to toe. The body pass colors only covered pixels. Add the pattern, then the face, clothes, hat, props and hands. Boots stay anchored to the same point. All gameplay dimensions live outside the drawing code.
3. The sprite cache uses the part values in a fixed order, then the action, pose frame, blink, hat and outline states. Check the standing, rolling and landing poses, a wave, both directions, an outline and a dark background. Update `headroom` for moving decoration. The pixel test checks real hat bounds, including a bobbing feather and steam.
4. [Ink](../src/art/ink.ts) is the shared pixel drawing toolkit. Author the scene on a 640 × 360 grid. Use integral edges, limited ramps and opaque foreground lips. The display draws to 1280 × 720 before nearest-neighbor presentation. Each four-way viewport spans 320 × 180 logical pixels. The tiny bitmap font uses columns of bits in [type.ts](../src/art/type.ts).
5. Run `npm run art`. [export.mjs](../tools/export.mjs) runs the same painters on a local Canvas implementation. It writes [sprites and swatches](sprites.png), [souvenir hats](souvenirs.png), [speaking parts](cast.png) and [the cover](../cover.png). The square cover in [title.ts](../src/art/title.ts) is drawn at 256 pixels and exported at four times size. No extra resizing step is needed. [guest-card.mjs](../tools/guest-card.mjs) also draws a [one-page Arcade guide](party-guide.png) with the real rock, bell, sign and cart painters.

The [repository banner](banner.png) uses the same train, cast and wordmark, with a folded invitation on the river. [banner.mjs](../tools/banner.mjs) draws it at 640 × 320 before export.

The log screens are actual browser captures. The gameplay scripts in [TESTING.md](TESTING.md) produce fresh sessions under `.work/`. Pick a frame and run `node tools/scene.mjs path/to/screen.png scene-name` to write its pixels to `site/scenes/scene-name.png` without EXIF or text metadata, add an image with a description to the log and put solutions inside a closed details element.

## Leave the title running

[twilight.ts](../src/art/twilight.ts) keeps a clock for the title and main menu. After the opening train, each visit leaves 7–20 seconds of quiet before the next draw. Time since the last train influences the odds of another crossing. The other visitors skip the last two choices. Use a fixed seed for comparisons. The clock rests during play and with Reduced Motion enabled.

## Arrange a tune

The river call uses MIDI keys 62, 69, 65 and 64. Stone, wood, pluck and glass give the four rocks separate timbres. Pip’s bell answers on 74. In the freight yard, the answer travels through the rail speaker. At the river the accompaniment lets Pip lead.

- [bank.ts](../src/sound/bank.ts) makes 17 mono samples at 24 kHz from oscillators, decaying partials, seeded noise and envelopes. D4 is the reference pitch, with D2 for bass. The flute, strings and reed sustain on integer periods. Tune the transient before editing the loop.
- [lofi.ts](../src/sound/lofi.ts) arranges the title call for swung electric piano in “Window Seat” and a marimba and flute duet in “Paper Lanterns”. The title screen plays the original first, then both arrangements in shuffled order. Each new pair excludes the last track. These arrangements play only on the title and main menu. The album and the Camp Concert keep their original track lists.
- [score.ts](../src/sound/score.ts) holds the story, camp, concert and guest games. [records.ts](../src/sound/records.ts) holds nine board arrangements and the wardrobe waltz. The patterns use eighth-note steps and scale degrees. A dash extends the preceding note. Streaks add rhythmic and melodic parts on the same clock.
- [mixer.ts](../src/sound/mixer.ts) schedules one stereo mix per TV. The three gain buses are independent. A short, quiet echo returns music and effects. Repeated impacts are limited. The same instrument bank supplies the effects. Trestle Dash realigns music after a late unlock or pause using the current game tick.
- [mix.mjs](../tools/mix.mjs) renders each arrangement through one full loop with tails wrapped to the start. [soundtrack.mjs](../tools/soundtrack.mjs) checks peak, RMS and loop boundary, then uses FFmpeg with its AAC encoder to print stereo M4A files and a local [playlist](music/Splitstone.m3u8). Run `npm run music` when changing patterns or samples. The game plays from source patterns, so the listening copies stay outside the runtime folder.

The second story adds tracks 24–27. In the caves, two pitched stone taps cross the stereo field and a bell answers. The sorting belt groups seven eighths as 2 + 2 + 3. A flute leads the spring theme in 6/8. The parade quotes the first call in D minor, then shifts to D major for the second phrase. The camp playlist adds each new arrangement as its location is reached. None of these tracks changes the six-bar concert.

## Build tools

Development dependencies are locked in [package-lock.json](../package-lock.json). TypeScript checks the code and esbuild emits the single browser script. Prettier formats source and test files. Playwright supplies browser automation, and @napi-rs/canvas supplies the drawing surface for export and pixel tests. None of those tools runs on the console. The optional native test compiles the local TeleOS runtime from a separate checkout into a scratch directory and leaves it out of all three archives.
