# Security policy

## Supported versions

Only the latest release gets fixes: the newest version tag, which is also the
`latest` image on ghcr.io. If you find a problem in an older one, check
whether the latest release still has it.

## Reporting a vulnerability

Please report it privately, not in a public issue or pull request.

Use GitHub's private reporting. Open the
[Security tab](https://github.com/epsilonagentx/pixlbugs/security), choose
**Report a vulnerability**, and fill in the form. Only the repository's
maintainers can see it.

Please include:

- the version or image tag, and how you run the game (`npm start`,
  `npm run dev` or Docker);
- what you did, step by step, and what happened;
- what someone could gain from it.

This is a small project, so there is no fixed response time, but a report is
read and answered as soon as the maintainer can. A confirmed vulnerability is
fixed in a new release, and the advisory credits you if you want that.

## What counts

- **`server.js`**, the game's own server, which `npm start` and the Docker
  image run. It should serve `index.html` and the files under `src/`, and
  nothing else, and listen on `127.0.0.1` only unless `HOST` says otherwise.
  Reading any other file, or being reachable when it shouldn't be, counts.
- **The Docker image**, `ghcr.io/epsilonagentx/pixlbugs`: what it contains and
  how it runs. A known vulnerability in something it contains, where a rebuild
  would fix it, counts too.
- **The game in the browser.** It makes no network requests and keeps only the
  high score and the mute setting in `localStorage`, so there is little to
  attack. A way to make it run script it shouldn't counts.

## What doesn't

- `npm run dev`, the Vite development server, is for working on the game on
  your own machine and is not meant to be reachable from a network. A
  vulnerability in Vite itself belongs with
  [Vite](https://github.com/vitejs/vite/security).
- Attacks that need a change to the game's code or control of the machine it
  runs on.
- Bugs that only affect how the game plays. Open an issue for those.
