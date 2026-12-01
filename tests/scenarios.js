/**
 * @fileoverview Helpers that play a Game into a situation, by the same routes
 * the player has: update frames, a bullet in flight, a hit. A test may place
 * things on the field, such as a bullet or the saucer, but never moves the
 * phase itself: the game has no way to do that, so a phase reached here is one
 * play can reach. Shared by the test files. Not a test file itself, so
 * `node --test` does not run it.
 */

import {Bullet} from '../src/game/bullet.js';
import {Game, Phase} from '../src/game/game.js';
import {Keyboard} from '../src/input/keyboard.js';

/** Nothing held: no steering and no fire. */
const keyboard = new Keyboard();

/** How many hits it takes to end any game, at most, with a safety margin. */
const MAX_HITS = 10;

/** How many 0.1 s frames spawn protection can last, with a safety margin. */
const MAX_PROTECTION_FRAMES = 100;

/**
 * Runs frames until the ship's spawn protection runs out.
 * @param {!Game} game
 */
export function waitOutProtection(game) {
  for (let frames = 0; game.player.isProtected(); frames++) {
    if (frames >= MAX_PROTECTION_FRAMES) {
      throw new Error('The ship stayed protected');
    }
    game.update(0.1, keyboard);
  }
}

/**
 * Lands an invader bullet on the ship and runs one frame.
 * @param {!Game} game
 */
export function hitShip(game) {
  game.invaderBullets.push(
      new Bullet(game.player.x + 2, game.player.y + 2, 2, 6, 100));
  game.update(0, keyboard);
}

/**
 * Destroys every invader but one, then shoots that one, leaving the game in
 * the wave-cleared banner with the destroyed invader's popup still showing.
 * @param {!Game} game A game in play.
 */
export function clearWave(game) {
  for (const invader of game.fleet.getAlive().slice(1)) {
    game.fleet.hit(invader.x + 2, invader.y + 2, 1, 1);
  }
  const last = game.fleet.getAlive()[0];
  game.playerBullets.push(new Bullet(last.x + 2, last.y + 2, 2, 6, -700));
  game.update(0, keyboard);
  game.update(0.1, keyboard);
}

/**
 * Takes hit after hit until the last life is gone and the game is over.
 * @param {!Game} game A game in play.
 */
export function loseAllLives(game) {
  for (let hits = 0; game.phase !== Phase.GAME_OVER; hits++) {
    if (hits >= MAX_HITS) throw new Error('The game did not end');
    waitOutProtection(game);
    hitShip(game);
    game.update(2, keyboard);  // The explosion runs out.
  }
}
