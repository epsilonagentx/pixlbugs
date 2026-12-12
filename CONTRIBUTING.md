# Contributing to Pixlbugs

Thanks for wanting to help. Bug reports, fixes and tests are all welcome. For a
bigger change, such as a new feature, please open an issue first, so the idea
can be agreed on before you spend time on it. The issue forms ask for what a
report needs, such as the steps, your browser and how you run the game.

Everyone taking part is expected to follow the
[Code of Conduct](CODE_OF_CONDUCT.md).

Found a security problem? Don't open an issue. See [SECURITY.md](SECURITY.md).

## Set up

You need [Node.js](https://nodejs.org/); the tests in CI run on Node 24. The
tests and the game's own server need nothing installed:

```sh
npm test      # runs node --test
npm start     # the game, at http://localhost:8000/
```

For the Vite development server, which reloads the page as you edit, run
`npm install` once, then `npm run dev`. The [README](README.md) has the details
and a map of the code.

## Making a change

1. Fork the repository and clone your fork.
2. Start your branch from `develop`, not `main`. `main` only receives releases.
   A fork copies only `main` by default, so fetch `develop` first:

   ```sh
   git remote add upstream https://github.com/epsilonagentx/pixlbugs.git
   git fetch upstream develop
   git switch -c my-change upstream/develop
   ```

3. Make the change, with a test, and run `npm test`.
4. Push, then open a pull request **into `develop`**. GitHub proposes `main`,
   so change the base branch.

A pull request is merged once the `Tests` check passes and the maintainer has
looked at it. It is squash-merged, so your commits become one commit named
after the pull request title, and you don't need to sign your commits. Keep the
title short and in the imperative, like the history: "Add a pause overlay",
"Fix the saucer's points". Say why in the description, not only what.

A pull request that changes the Docker image's inputs (`Dockerfile`,
`.dockerignore`, `server.js`, `index.html`, `src/`, `package.json` or
`LICENSE`) also builds the image for both processors. It only builds; nothing
is published.

## Code and tests

- The code follows the
  [Google JavaScript Style Guide](https://google.github.io/styleguide/jsguide.html).
  `jsconfig.json` turns on type checking in your editor; please don't add type
  errors.
- Keep the layers apart: `game/` holds the rules and never touches the canvas,
  and `render/` reads the game through the read-only `GameView`. That is what
  lets the rules be tested in Node.
- Tests live in `tests/`, in files that end in `.test.js`. They use `node:test`
  and `node:assert/strict`, with one behavior per test and a name that says
  what it checks. `tests/fakes.js` and `tests/scenarios.js` hold what the tests
  share, such as `scriptedRandom`, which makes random choices predictable. A
  change to the rules comes with a test that fails without it.
- The game has no runtime dependencies and no image, audio or font files; the
  art and sound are made in code. Please keep it that way, or say in the pull
  request why a change can't.

## Releases

The maintainer picks the version numbers, adds the tags and publishes the
Docker image. Please don't change `version` in `package.json` or add tags.

## License

Pixlbugs is under the GNU General Public License, version 3 only. By sending a
change, you agree that it is licensed the same way.
