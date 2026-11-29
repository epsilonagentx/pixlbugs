/**
 * @fileoverview Test doubles for what the game is given from outside: the
 * source of random numbers, the saved high score and the sounds. Shared by the
 * test files. Not a test file itself, so `node --test` does not run it.
 */

/**
 * @param {!ReadonlyArray<number>} values The numbers to return, in order.
 * @return {function(): number} A random source that returns each value once.
 *     It throws if the game asks for more numbers than were scripted.
 */
export function scriptedRandom(values) {
  let next = 0;
  return () => {
    if (next >= values.length) {
      throw new Error(`Asked for more than ${values.length} random numbers`);
    }
    return values[next++];
  };
}

/**
 * @param {number=} initial The high score already saved.
 * @return {{
 *   load: function(): number,
 *   save: function(number),
 *   saved: !Array<number>,
 * }} A score store kept in memory. `saved` lists every score that was saved,
 *     in order.
 */
export function memoryScores(initial = 0) {
  let stored = initial;
  const saved = [];
  return {
    load: () => stored,
    save: (score) => {
      stored = score;
      saved.push(score);
    },
    saved,
  };
}

/**
 * @return {?} Sounds that make no noise, for tests that do not listen to them.
 */
export function silentSounds() {
  return new Proxy({}, {get: () => () => {}});
}
