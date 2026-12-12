# Pixlbugs

[![Tests](https://github.com/epsilonagentx/pixlbugs/actions/workflows/tests.yml/badge.svg)](https://github.com/epsilonagentx/pixlbugs/actions/workflows/tests.yml)

A retro shoot-'em-up built with vanilla JavaScript and the Canvas API. No
runtime dependencies and nothing to build before you play; Vite is used as the
dev server and for `npm run build`. Works fully offline.

<p align="center">
  <img src="docs/screenshot-title.png" alt="The Pixlbugs title screen: the game's name over a table of what each bug is worth, with a mystery saucer at the bottom." width="49%">
  <img src="docs/screenshot-play.png" alt="Pixlbugs in play: five rows of orange, purple and teal bugs above four green bunkers and the player's ship, with shots in the air and three spare ships below the ground line." width="49%">
</p>

## How to play

1. Start a server, either one:

   ```sh
   npm start          # the game's own server; nothing to install
   # or
   npm install
   npm run dev        # Vite, which reloads the page when you edit the code
   ```

   Then visit http://localhost:8000/. Both use port 8000, and `npm start` moves
   to the next free port if it's taken (set `PORT` to choose another).

   The game is written as ES modules, and browsers refuse to load modules from
   `file://`, so double-clicking `index.html` doesn't work.

2. Press **ENTER** on the title screen, or tap the screen on a phone or tablet.

The game's server, `server.js`, serves `index.html` and the files under `src/`,
and nothing else. It listens on `127.0.0.1` only, unless `HOST` says otherwise.

Prefer Docker? See [Run it in Docker](#run-it-in-docker) below.

## Controls

| Key              | Action        |
| ---------------- | ------------- |
| ← / → or A / D   | Move ship     |
| SPACE            | Fire          |
| P                | Pause / resume|
| M                | Mute / unmute |
| ENTER            | Start, resume, retry |

### Touch screens

On a phone or tablet the page shows buttons next to the game, so it plays
without a keyboard:

| Touch                 | Action                                       |
| --------------------- | -------------------------------------------- |
| ◀ / ▶ buttons         | Move ship (hold)                             |
| FIRE button           | Fire (hold), or start from the title screen  |
| Tap the screen        | Start, resume when paused, retry after a loss|
| PAUSE / SOUND buttons | Pause / resume, mute / unmute                |

You can hold a move button and FIRE at the same time. The buttons sit under
your thumbs on either side of the screen when you turn the phone sideways.
They only show on devices whose main input is a touch screen; a laptop with a
touch screen keeps the keyboard layout. The first tap also unlocks the sound,
which iOS and Android keep off until you touch the page.

## Rules

- Beetles are worth 20, mantises 30, flies 10 points.
- The mystery saucer is worth 50, 100, 150 or 300 points, at random.
- Destructible bunkers protect your ship; invaders grind them down.
- Your ship fires two bolts at once, with up to four on screen.
- An invader touching your ship destroys it.
- 3 lives. Waves get faster as the invaders die off.
- High score is saved in your browser (localStorage).

## Run it in Docker

The published image, `ghcr.io/epsilonagentx/pixlbugs`, needs no clone and no
login. This runs the game on http://localhost:8000:

```sh
docker run --rm --init -p 127.0.0.1:8000:8000 ghcr.io/epsilonagentx/pixlbugs
```

`--init` lets `Ctrl+C` and `docker stop` shut the server down straight away
instead of after Docker's 10-second timeout, and `127.0.0.1:` keeps the game
reachable from this machine only.

With a clone of this repository, `compose.yaml` runs the same image, at the
version named in the file:

```sh
docker compose up -d
# open http://localhost:8000
docker compose down
```

Every `docker compose up` downloads the current image (`pull_policy: always`).

The game is published on `127.0.0.1:8000` only, for a reverse proxy on the same
machine (`http://127.0.0.1:8000`). Set `PORT` to use another port, e.g.
`PORT=8080 docker compose up -d`, and `BIND_ADDRESS=0.0.0.0` to reach the game
directly from other machines. A reverse proxy running in Docker can join the
`pixlbugs` network as an external network and use
`http://pixlbugs:8000` instead.

The container starts again after a crash or a reboot
(`restart: unless-stopped`), and `docker compose ps` shows it as `healthy` once
the server answers. It runs with a read-only filesystem, no Linux capabilities
and no way to gain privileges, within limits of 256 MB of memory, one CPU and
64 processes, and keeps at most 3 MB of logs.

To run your own changes, build an image from the source and point Compose at
it with `IMAGE`. `--pull never` makes Compose use the local image instead of
looking for it in the registry:

```sh
docker build -t pixlbugs .
IMAGE=pixlbugs docker compose up -d --pull never
# or, without Compose:
docker run --rm --init -p 127.0.0.1:8000:8000 pixlbugs
```

The image runs `server.js` with Node 24 as a non-root user; there's nothing to
compile. It installs Alpine's latest fixes and removes what the server doesn't
use: npm, Yarn, Corepack, `apk`, the system OpenSSL and BusyBox. A vulnerability
scan finds no known vulnerabilities in the OS or npm packages that remain.
Node's own bundled libraries, such as OpenSSL, aren't covered by that scan;
they change only with a new Node release, so rebuild the image after each one.
Without BusyBox there's no shell or basic commands in the container, so
`docker compose exec pixlbugs sh` fails; run Node instead, e.g. `docker compose
exec pixlbugs node -p process.arch`. Inside the container the server listens on
`0.0.0.0` (via `HOST`) so the published port can reach it; outside Docker it
still listens on `127.0.0.1` only.

## Development

```sh
npm test      # runs node --test; nothing to install
```

`jsconfig.json` enables editor type-checking (`checkJs`) for everything in
`src/`; it has no effect on the game and needs no build step.

The code follows the
[Google JavaScript Style Guide](https://google.github.io/styleguide/jsguide.html).
Dependencies only point one way: `main.js` uses everything, `render/` reads
`game/` through a read-only `GameView` (the type checker rejects a write), and
`game/` never touches the canvas, so the rules can be tested in Node.

Pull requests are checked by the `Tests` workflow, which runs `npm test`. See
[CONTRIBUTING.md](CONTRIBUTING.md) for how to send a change,
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for how we treat each other, and
[SECURITY.md](SECURITY.md) for how to report a vulnerability.

### Project layout

```
pixlbugs/
├── index.html              Page shell (entry point, stays at the root for Vite)
├── server.js               The game's own static file server (`npm start`)
├── package.json            Scripts, version and the one dev dependency (Vite)
├── jsconfig.json           Editor type-checking for src/
├── Dockerfile              Image that runs server.js
├── compose.yaml            Runs the image from ghcr.io
├── .github/                Issue and pull request templates, Dependabot settings, and the workflows that run the tests and build and publish the Docker image
├── LICENSE                 GNU General Public License, version 3
├── CONTRIBUTING.md         How to report a bug or send a change
├── CODE_OF_CONDUCT.md      How we treat each other (Contributor Covenant 2.1)
├── SECURITY.md             How to report a vulnerability
├── docs/
│   ├── publishing.md       How the Docker image is published, on GitHub and by hand
│   └── screenshot-*.png    The pictures at the top of this page
├── src/
│   ├── main.js             Entry point: wires everything up, runs the frame loop
│   ├── config.js           Playfield size and layout shared by logic and drawing
│   ├── pixel_art.js        Sprite art; hitbox sizes are derived from it
│   ├── storage.js          High score and mute setting in localStorage
│   ├── style.css           CRT styling
│   ├── game/               The rules; nothing here draws
│   │   ├── game.js         Phases, score, lives, waves, and who hits what
│   │   ├── player.js       Ship: steering, twin cannon, spawn protection
│   │   ├── invaders.js     Formation, marching, and invader fire
│   │   ├── bunkers.js      Destructible bunkers
│   │   ├── ufo.js          Mystery saucer and its spawn timer
│   │   ├── bullet.js       Player and invader bullets
│   │   ├── score_popup.js  Floating score numbers
│   │   ├── geometry.js     Rectangle overlap
│   │   └── random.js       Random helpers that tests can make predictable
│   ├── render/             Everything drawn on the canvas
│   │   ├── renderer.js     Draws a whole frame
│   │   ├── phase_layers.js What each phase shows: title, playfield, ship, bars, overlay
│   │   ├── playfield.js    Bunkers, saucer, fleet, bullets, ship, explosions
│   │   ├── hud.js          Scores, wave, ground line, spare ships
│   │   ├── title_screen.js Title and points table
│   │   ├── overlays.js     Wave cleared, game over, paused
│   │   ├── sprites.js      Pixel art painted onto canvases once
│   │   ├── font.js         3×5 pixel font
│   │   ├── starfield.js    Background stars
│   │   ├── palette.js      Colors
│   │   └── blink.js        Blink timing
│   ├── audio/
│   │   ├── synth.js        Tiny Web Audio synthesizer
│   │   └── sound_effects.js The game's sounds, and muting
│   └── input/
│       ├── bindings.js     Which key does what, and what the screen calls it
│       ├── keyboard.js     Held keys and buttons, as held controls
│       ├── controls.js     Key, focus and visibility events
│       └── touch.js        Screen taps and the on-screen buttons
└── tests/
    ├── logic.test.js       Unit tests for bunkers, collisions, and wave layout
    ├── bullet_hits.test.js What each bullet hits, and which hit wins
    ├── fleet.test.js       How the invader fleet picks who shoots
    ├── game.test.js        How the game uses its score store, and what a fresh wave holds
    ├── phases.test.js      What advances and what freezes in each phase
    ├── phase_layers.test.js What each phase shows
    ├── playfield.test.js   How the playfield draws the ship, in each look
    ├── commands.test.js    What the keys, buttons and taps do in each phase
    ├── bindings.test.js    The key table, the page's buttons and the on-screen labels
    ├── keyboard.test.js    Which controls keys and buttons hold
    ├── controls.test.js    What key presses, losing focus and a hidden tab do
    ├── touch.test.js       What screen taps and the on-screen buttons do
    ├── sound_effects.test.js How the mute setting starts and is saved
    ├── storage.test.js     What is kept in localStorage, and when it is blocked
    ├── server.test.js      What server.js serves and refuses
    ├── fakes.js            Test doubles: random numbers, stores, sounds, page parts
    └── scenarios.js        Helpers that play a Game into a situation
```

`fakes.js` and `scenarios.js` are shared by the test files and aren't tests
themselves, so `node --test` doesn't run them.

## Publishing the Docker image

Pushing a version tag such as `1.0.3` builds the image for `amd64` and `arm64`
on GitHub and publishes it to `ghcr.io/epsilonagentx/pixlbugs`. How that works,
and the steps to do the same by hand from your own machine, are in
[docs/publishing.md](docs/publishing.md).

## License

Pixlbugs is free software under the GNU General Public License, version 3
only (see `LICENSE`). Anyone may use, change and share it on those terms.

All the art and sound are original and made in code. The sprites are text maps
in `src/pixel_art.js`, the font is in `src/render/font.js`, and `src/audio/`
synthesizes every sound while the game runs. The game has no image, audio or
font files; the two screenshots in `docs/` are only for this page and aren't
part of what players run. Its only dependency is Vite (MIT), which is used for
development and isn't part of what players run.

## Known simplifications

- The touch buttons are fixed in place; their size and position can't be
  changed.
- Bunker damage is cell-based rather than per-pixel.
- Player and invader bullets pass through each other.
