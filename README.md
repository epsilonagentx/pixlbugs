# Pixlbugs

A retro shoot-'em-up built with vanilla JavaScript and the Canvas API. No
runtime dependencies and nothing to build before you play; Vite is used as the
dev server and for `npm run build`. Works fully offline.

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
- The mystery saucer is worth 50–300 random points.
- Destructible bunkers protect your ship; invaders grind them down.
- Your ship fires two bolts at once, with up to four on screen.
- An invader touching your ship destroys it.
- 3 lives. Waves get faster as the invaders die off.
- High score is saved in your browser (localStorage).

## Project layout

```
pixlbugs/
├── index.html              Page shell (entry point, stays at the root for Vite)
├── server.js               The game's own static file server (`npm start`)
├── Dockerfile              Image that runs server.js
├── compose.yaml            Runs the image from ghcr.io
├── .github/workflows/      GitHub Actions: runs the tests, builds and publishes the Docker image
├── LICENSE                 GNU General Public License, version 3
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
    ├── commands.test.js    What the keys, buttons and taps do in each phase
    ├── bindings.test.js    The key table, the page's buttons and the on-screen labels
    ├── keyboard.test.js    Which controls keys and buttons hold
    ├── controls.test.js    What key presses, losing focus and a hidden tab do
    ├── touch.test.js       What screen taps and the on-screen buttons do
    ├── sound_effects.test.js How the mute setting starts and is saved
    ├── storage.test.js     What is kept in localStorage, and when it is blocked
    └── server.test.js      What server.js serves and refuses
```

The code follows the
[Google JavaScript Style Guide](https://google.github.io/styleguide/jsguide.html).
Dependencies only point one way: `main.js` uses everything, `render/` reads
`game/` through a read-only `GameView` (the type checker rejects a write), and
`game/` never touches the canvas, so the rules can be tested in Node.

## Development

```sh
npm test      # runs node --test; nothing to install
```

`jsconfig.json` enables editor type-checking (`checkJs`) for everything in
`src/`; it has no effect on the game and needs no build step.

## Run it in Docker

`compose.yaml` runs the published image, `ghcr.io/epsilonagentx/pixlbugs:1.0.3`,
from the GitHub Container Registry. If the package is private, run
`docker login ghcr.io` first, with a GitHub personal access token that has the
`read:packages` scope as the password.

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

Without Compose:

```sh
docker run --rm --init -p 8000:8000 pixlbugs
```

`--init` (`init: true` in `compose.yaml`) lets `Ctrl+C` and `docker stop` shut
the server down straight away instead of after Docker's 10-second timeout.

## Publish to the GitHub Container Registry

The image is published for both `amd64` (most PCs and servers) and `arm64`
(Apple Silicon Macs, Raspberry Pi, ARM servers).

**On GitHub,** pushing a version tag such as `1.0.3` does it for you: the
`Docker image` workflow (`.github/workflows/docker-publish.yml`) builds both
images, each on a GitHub runner with that processor, so the ARM one isn't built
under emulation, and pushes them to `ghcr.io/epsilonagentx/pixlbugs` as one
`1.0.3` tag and one `latest` tag. It needs no secrets, since it logs in with the workflow's
own token, and it stops if the tag differs from the version in `package.json`.
A pull request that changes the image only builds it, as a check. After the
first push, check the package's visibility under its settings on GitHub: a new
package may start out private, and has to be public for anyone to pull it
without logging in.

**By hand,** the steps below build, test and upload the same images from your
own machine. Replace `1.0.3` with the version in `package.json`, and `<user>`
with your GitHub username in lowercase. For a new version, also change the
`image` line in `compose.yaml`.

**1. Build an image file for each processor** into `docker-build/` (ignored by
git and Docker):

```sh
for arch in amd64 arm64; do
  mkdir -p docker-build/$arch
  docker buildx build --platform linux/$arch \
    -t pixlbugs:1.0.3-$arch \
    --output type=docker,dest=docker-build/$arch/pixlbugs-1.0.3-$arch.tar .
done
```

This gives `docker-build/amd64/pixlbugs-1.0.3-amd64.tar` and
`docker-build/arm64/pixlbugs-1.0.3-arm64.tar`. Building the `arm64` image
on an `amd64` machine needs QEMU emulation: Docker Desktop includes it, and on
Linux `docker run --privileged --rm tonistiigi/binfmt --install arm64` adds it.

**2. Test both images with Compose before uploading.** `IMAGE` picks the image
to run, and `--pull never` makes Compose use the local image. Open
`http://localhost:8000` while each one runs:

```sh
IMAGE=pixlbugs:1.0.3-amd64 docker compose up -d --pull never
docker compose exec pixlbugs node -p process.arch    # x64
docker compose down

# the ARM image, under emulation on an amd64 machine:
IMAGE=pixlbugs:1.0.3-arm64 DOCKER_DEFAULT_PLATFORM=linux/arm64 docker compose up -d --pull never
docker compose exec pixlbugs node -p process.arch    # arm64
docker compose down
```

If the images aren't loaded on this machine yet, run
`docker load -i docker-build/<arch>/pixlbugs-1.0.3-<arch>.tar` first.

**3. Upload them.** A registry doesn't take `.tar` files directly: load each
file into Docker, tag it with your username, and push it. Then join the two
into one `1.0.3` tag and one `latest` tag that cover both processors:

```sh
docker login ghcr.io -u <user>
for arch in amd64 arm64; do
  docker load -i docker-build/$arch/pixlbugs-1.0.3-$arch.tar
  docker tag pixlbugs:1.0.3-$arch ghcr.io/<user>/pixlbugs:1.0.3-$arch
  docker push ghcr.io/<user>/pixlbugs:1.0.3-$arch
done
docker buildx imagetools create \
  -t ghcr.io/<user>/pixlbugs:1.0.3 -t ghcr.io/<user>/pixlbugs:latest \
  ghcr.io/<user>/pixlbugs:1.0.3-amd64 ghcr.io/<user>/pixlbugs:1.0.3-arm64
```

`docker buildx imagetools inspect ghcr.io/<user>/pixlbugs:latest` should list
`linux/amd64` and `linux/arm64`. `docker login` asks for a password: give it a
GitHub personal access token (classic) with the `write:packages` scope.

**4. Test it from the registry.** Compose downloads the current image on every
`up` of the `image` in `compose.yaml` (`ghcr.io/<user>/pixlbugs:<version>`):

```sh
docker compose up -d
docker compose exec pixlbugs node -p process.arch    # x64
docker compose down

# the ARM image, under emulation on an amd64 machine:
DOCKER_DEFAULT_PLATFORM=linux/arm64 docker compose up -d
docker compose exec pixlbugs node -p process.arch    # arm64
docker compose down
```

Or without Compose:

```sh
docker run --pull always --rm --init -p 8000:8000 ghcr.io/<user>/pixlbugs
# the ARM image, under emulation on an amd64 machine:
docker run --pull always --rm --init --platform linux/arm64 -p 8000:8000 ghcr.io/<user>/pixlbugs
```

## License

Pixlbugs is free software under the GNU General Public License, version 3
only (see `LICENSE`). Anyone may use, change and share it on those terms.

All the art and sound are original and made in code. The sprites are text maps
in `src/pixel_art.js`, the font is in `src/render/font.js`, and `src/audio/`
synthesizes every sound while the game runs. The game has no image, audio or
font files. Its only dependency is Vite (MIT), which is used for development
and isn't part of what players run.

## Known simplifications

- The touch buttons are fixed in place; their size and position can't be
  changed.
- Bunker damage is cell-based rather than per-pixel.
- Player and invader bullets pass through each other.
