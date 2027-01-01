# Verifying Splitstone 1.3.3

For a TeleOS update, start with disposable 1.3.2 installations from both the Game Gallery and GitHub. Confirm that each offers 1.3.3 once and that a later README edit at 1.3.3 leaves the console up to date. Reopen the same six campaign slots and check the saved route, party, XP and Puzzle Club. Check cancellation before replacing a file.

This project runs directly from disk. Tests use disposable files, browser profiles and generated controller input. They never need a player’s saved adventures.

On TeleOS 3.0.2, check each slot with an old campaign, a damaged primary and a valid last good copy. Check the proposed slot before continuing. Repeat after an interruption. A newer curve in either copy should protect the slot. Change one original after adoption and confirm the new copy goes to pinned History. Remove a managed file and verify that reopening the game leaves it empty.

## Reproduce the release

From the project root with Node 24+ and Python 3.9+ installed, run the following. Only the development dependencies and browser binaries need an initial download.

```sh
npm ci
npm run format:check
npm run package
npx playwright install chromium webkit
npm run test:release
```

The packaging command type-checks, bundles, renders artwork and runs the unit and simulation tests. [package.py](../tools/package.py) checks the XML, dimensions, references, ZIP members, playlist and bytes after compression. Verify downloaded copies from inside the release directory with `shasum -a 256 -c SHA256SUMS` on macOS.

The release check verifies the checksums, paths, metadata and uncompressed bytes of all three ZIPs. It extracts the playable archive to a new temporary directory inside `.work/` and plays that copy. It fails on script errors or unexpected network traffic. It also writes captures and JSON reports under `.work/verified/`. For a full run on a Mac with the TeleOS sources present use the following command.

```sh
npm run test:release -- --native --loopback --profile --album
```

- `--archives-only` skips gameplay checks. This is useful for checking a packaged copy without installing browsers.
- `--album` uses FFprobe to check each track’s tags and stream format, then FFmpeg to decode the audio and measure peak and average levels. You can combine it with `--archives-only`.
- `--native` requires the Swift toolchain, a macOS desktop and the local TeleOS checkout. It defaults to two directories above the project. Set `TELEOS_ROOT` for a different checkout. [native.sh](../tools/native.sh) compiles CartridgeKit and the real GameSession, resource handler and LogReader into `.work/native/`. [native.swift](../tools/native.swift) drives an offscreen WKWebView over the actual cartridge scheme with the production bridge and a nonpersistent website data store. The display clock and gamepad frames are supplied by the test. Audio output and physical haptics are intercepted. The runner records native controller-manager requests without changing the installed console.
- `--loopback` adds an ordinary nested static URL, a two-window save conflict and the separate log page. [server-check.mjs](../tools/server-check.mjs) checks listeners first, serves a short list of built assets on a temporary IPv4 loopback port, closes its server on success or failure and verifies connection refusal. Leave unrelated listeners alone. The other release tests use disk URLs.
- `--profile` uses real animation callbacks and Web Audio. Run it when the machine is otherwise quiet. The browser timings measure refresh cadence and JavaScript callback cost. Display scanout and hardware input lag need a real television.

## Coverage

The [navigation tests](../tests/navigation.test.mjs) move in all four directions from every cell of the file, naming, camp, perks, board and valve grids. They check wraparound, the visible highlight, diagonal stick and D-pad input, unavailable actions and returning to the home menu. Pressing a direction and Confirm together on a pause menu should move the highlight and leave the game paused.

The [browser controller check](../tools/controls.mjs) reads the gold highlight from the bundled game. From Continue, nudge the stick up and let it wobble near the threshold. The cursor should stay on Route map. A mostly right tilt moves to Save and quit, a mostly down tilt wraps to Field notes and D-pad left returns to Continue.

The [crew tests](../tests/crew.test.mjs) check that waiting companions settle on safe ground, leave parked rocks and parcels alone and ride clear of raised platforms. The [Arcade rendering tests](../tests/arcade-art.test.mjs) check catches, a blocked hand, high jumps and the clock beneath large notices. The [headroom tests](../tests/headroom.test.mjs) compare the pixels below the cart rim while the crew stands and ducks.

The [story tests](../tests/story.test.mjs) check alternate readings against the original speakers and cues, fit the dialogue at large text size and reload a conversation midway through a line sequence. Revisit a scene or reset a room in the same play session to hear a different reading.

[Host tests](../tests/host.test.mjs) cover dialogue, changing leaders, menu ownership, brief taps and transition pixels. [Wardrobe tests](../tests/wardrobe.test.mjs) cover a simultaneous claim, a late fourth player, preview cancellation, locked parts, undo and a favorite cycling off the rack during confirmation. The two-keyboard browser test fits a spare, loads and undoes a favorite, and checks the saved result.

The [name field tests](../tests/names.test.mjs) check actual displayed pixels as well as text input. A first Backspace clears a selected suggestion, typing replaces it, later Backspaces delete individual characters and an empty confirmation keeps the default. The [workshop tests](../tests/workshop.test.mjs) include mid-puzzle saves from the older floor layouts. The [second chapter tests](../tests/letters.test.mjs) cover the handoff from the original ending, new puzzles and replay.

| Check | What to look for |
| --- | --- |
| Title | The opening train gives way to quiet stretches and varied visits. Reduced Motion holds the scene still. Leave the music running for five minutes. The full original plays first, followed by both quieter arrangements. Suspend and resume partway through a song. |
| Options | Move right repeatedly with the stick, D-pad and keyboard. The highlight stays on the tabs until Down. Check Up from the first row, shoulder shortcuts, cancelling each reset and confirming a single page reset. Reopen Options and compare the other pages and campaign saves. |
| Campaign | Eight browser runs at 720p and 1080p. Both branches at each party size from one to four, including nonconsecutive seats. The pilot starts at the title, reaches both endings and compares the final save. A collection run clears 35 rooms in the first chapter and 18 in the second, with six music bars, 117 amber flecks and 89 train lanterns. |
| Alternate route | Two simulation tests reopen the fork after both endings and take the other door. A new controller in seat four reloads all 56 cleared rooms and 121 flecks. The original route, both endings, outfits, lamps, hats and Puzzle Club persist. |
| Return to camp | Reopen the first ending and the second in adjacent files. Check Puzzle Club, the last three field notes, the last four listening tracks and all three new map pages. Equip four different souvenir hats, reload and verify both files. |
| Native | Four simulated pads with mixed button layouts on the Diamond route. Both credit sequences, suspension with four occupied selectors, a moving trolley, held-button resume, controller settings, blocked fullscreen transfers, final close, separate log reader, local images and a single audio clock. |
| Arcade | All nine boards solo on an empty console and with four players on a full one. Seven Day Trips, six Moonball courts, six Trestle Dash lines, Party Night, same-round retries and mixed rosters. Check four votes on one card, a tied vote, two catches at once and a climber below a teammate. Compare six campaign files and their six backups byte for byte. |
| Puzzle Club | A four-controller Graphite adventure followed by 48 plans at par. The restored album and ending must agree with the reference session. |
| Files | Six names, typing and on-screen keys, rename, cancelled erase, valid and corrupt transfers, older versions, stale file selection, quota errors and a second window changing a slot. Both engines also play with controller access, audio and storage denied, then export the memory-only adventure. |
| Art and log | Captures in shared, two-way, three-player and four-way layouts. Pixel bounds for all 240 hat and shape pairings, crowded dark outfits, player badges and hints. The log check loads every image at seven widths from 320 to 1920 pixels and operates every reveal by keyboard. |
| Sound | Measure music, effects and menu buses separately in both browsers. Expect silence when all are muted. The album has 27 stereo tracks, about 32 minutes and 40 seconds in total. |
| Timing | Record frame intervals and callback costs for the junction, Crystal Radio, the lobby and the four-way bell duet. Reports and screenshots go in `.work/timing/`. |

## Targeted checks

```sh
node tools/play.mjs --engine=webkit --crew=0123 --route=diamond --switch --chapter2 --collect --width=1920
node tools/play.mjs --engine=chromium --crew=13 --route=graphite --chapter2 --collect
node tools/play.mjs --engine=webkit --crew=0123 --arcade --six
node tools/log.mjs
node tools/controls.mjs
node tools/transfers.mjs
node tools/keyboard.mjs
node tools/restricted.mjs
node tools/audio.mjs
node tools/return.mjs
node tools/club.mjs
node tools/party.mjs
node tools/shore.mjs
node tools/profile.mjs webkit 1920
bash tools/native.sh
```

The play scripts feed ordinary input into the compiled game. A separate simulation builds the button sequences. The scripted campaign runs use a controllable animation clock and group identical button states into short chunks. The browser pilots pause on menus for a clean capture. Omit `--chapter2` to stop at the first credits or use `--quick` for fewer captures. There are no embedded skip-level controls. Use `--entry=path/to/index.html` with `play.mjs` or pass the path as a positional argument to the shorter browser checks.

For longer headless sessions the following scripts exercise game logic with no browser.

```sh
node tools/balance.mjs 3
node tools/marathon.mjs 120
node tools/soak.mjs --reload --seed=587344
```

The balance script runs nine boards with nine rules, both solo and four-player. It compares fast play to delayed inputs. The marathon plays 120 rounds per party size, tracking guests, scores and unique rule combinations. The interrupted-save test exercises all 56 rooms with held buttons, competing directions and changing seats. Pass a different numeric seed to sample other combinations.

## What still needs people

These are scripted playthroughs. Human completion times, difficulty and enjoyment over a whole evening will vary. Physical pads, the strength of real motors, speaker balance in a room and TV viewing distance were not tested. The game requests at most 16% weak and 8% strong magnitude for 32–48 ms, at least 340 ms apart on each controller. It skips devices that report only stronger steps. Turn vibration off in Options → Audio. Progress has no vibration or audio dependency.

For a couch check, have one person keep a selector braced while another disconnects, then continue with fewer players. Try four matching dark outfits, a muted round, a rematch and a guest joining after launch. Check that the player numbers, lamp timing and small set labels stay legible at your normal distance.
