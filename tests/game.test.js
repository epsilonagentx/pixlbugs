/**
 * @fileoverview Unit tests for how the game uses the score store it is given,
 * and for what a fresh wave holds however the game reached it.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {GROUND_Y} from '../src/config.js';
import {Bullet} from '../src/game/bullet.js';
import {Bunker} from '../src/game/bunkers.js';
import {Game, Phase} from '../src/game/game.js';
import {INVADER_COLUMNS, INVADER_ROWS} from '../src/game/invaders.js';
import {ScorePopup} from '../src/game/score_popup.js';
import {Ufo} from '../src/game/ufo.js';
import {Keyboard} from '../src/input/keyboard.js';

import {memoryScores, silentSounds} from './fakes.js';
import {clearWave, hitShip, loseAllLives, waitOutProtection} from './scenarios.js';

/** Nothing held: no steering and no fire. */
const keyboard = new Keyboard();

test('the game starts with the high score it loaded', () => {
  const game = new Game(silentSounds(), () => 0.5, memoryScores(4200));

  assert.equal(game.highScore, 4200);
});

test('game over saves the high score through the store', () => {
  const scores = memoryScores();
  const game = new Game(silentSounds(), () => 0.5, scores);
  game.start();
  game.score = 1200;
  // Lowers the fleet onto the ground, so the next frame is an invasion.
  for (const invader of game.fleet.invaders) invader.y = GROUND_Y;

  game.update(0, new Keyboard());

  assert.equal(game.phase, Phase.GAME_OVER);
  assert.deepEqual(scores.saved, [1200]);
});

test('a player bullet that hits an invader scores it and destroys it', () => {
  const game = new Game(silentSounds(), () => 0.5, memoryScores());
  game.start();
  const target = game.fleet.invaders[0];
  game.playerBullets.push(new Bullet(target.x + 2, target.y + 2, 2, 6, -700));

  game.update(0, new Keyboard());

  assert.equal(game.score, target.points);
  assert.equal(game.fleet.getAlive().includes(target), false);
});

/**
 * Asserts that a game holds a wave nobody has touched: the whole fleet in its
 * starting places, whole bunkers, a protected ship in the middle, nothing in
 * flight, no floating scores, and a saucer that has not flown yet. The saucer
 * check runs the saucer's timer, so it comes last.
 * @param {!Game} game
 */
function assertFreshWave(game) {
  const invaders = game.fleet.invaders;
  const first = invaders[0];
  const last = invaders[invaders.length - 1];
  assert.equal(game.fleet.getAlive().length, INVADER_COLUMNS * INVADER_ROWS);
  assert.deepEqual([first.x, first.y], [168, 128]);
  assert.deepEqual([last.x, last.y], [608, 288]);

  assert.deepEqual(
      game.bunkers.map((bunker) => [bunker.x, bunker.y]),
      [[130, 432], [288, 432], [446, 432], [604, 432]]);
  for (const bunker of game.bunkers) {
    assert.deepEqual(bunker.cells, new Bunker(bunker.x, bunker.y).cells);
  }

  assert.deepEqual([game.player.x, game.player.y], [380.5, 506]);
  assert.equal(game.player.isProtected(), true);
  assert.equal(game.player.isExploding(), false);

  assert.deepEqual(game.playerBullets, []);
  assert.deepEqual(game.invaderBullets, []);
  assert.deepEqual(game.popups, []);

  // The first pass of a wave comes after 17 seconds when every draw is 0.5; the
  // passes after it come after 25.
  const spawner = game.ufoSpawner;
  assert.equal(spawner.ufo, null);
  spawner.update(16.9);
  assert.equal(spawner.ufo, null);
  spawner.update(0.2);
  assert.notEqual(spawner.ufo, null);
}

/**
 * Leaves a wave worn: invaders destroyed, a bunker ground away, the ship moved
 * off the middle, bullets in flight, a floating score and a saucer in the sky.
 * @param {!Game} game
 */
function wearWave(game) {
  game.fleet.hit(168 + 2, 128 + 2, 1, 1);
  game.fleet.march(1);
  game.bunkers[1].erase(288, 432, 66, 42);
  game.player.x = 100;
  game.playerBullets.push(new Bullet(300, 300, 2, 6, -700));
  game.invaderBullets.push(new Bullet(500, 300, 2, 6, 100));
  game.popups.push(new ScorePopup(100, 100, 50, 10));
  game.ufoSpawner.ufo = new Ufo(true);
}

test('a game that has not started yet holds a fresh wave', () => {
  const game = new Game(silentSounds(), () => 0.5, memoryScores());

  assert.equal(game.phase, Phase.TITLE);
  assertFreshWave(game);
});

test('starting a game after a lost one holds a fresh wave', () => {
  const game = new Game(silentSounds(), () => 0.5, memoryScores());
  game.start();
  clearWave(game);
  game.update(3, keyboard);
  assert.equal(game.wave, 2);
  game.score = 1200;
  game.fleet.hit(168 + 2, 128 + 2, 1, 1);
  game.bunkers[1].erase(288, 432, 66, 42);
  loseAllLives(game);
  assert.equal(game.phase, Phase.GAME_OVER);
  // Game over clears what is in flight, so this puts it back: the new game
  // must not depend on that.
  wearWave(game);

  game.primaryAction();
  assert.equal(game.phase, Phase.TITLE);
  game.primaryAction();

  assert.equal(game.phase, Phase.PLAYING);
  assert.equal(game.score, 0);
  assert.equal(game.lives, 3);
  assert.equal(game.wave, 1);
  assertFreshWave(game);
});

test('the next wave holds a fresh wave and keeps the score and lives', () => {
  const game = new Game(silentSounds(), () => 0.5, memoryScores());
  game.start();
  waitOutProtection(game);
  hitShip(game);
  game.update(2, keyboard);  // The explosion runs out.
  assert.equal(game.lives, 2);
  game.bunkers[1].erase(288, 432, 66, 42);
  game.player.x = 100;
  clearWave(game);
  const score = game.score;
  assert.ok(score > 0);
  assert.equal(game.phase, Phase.WAVE_CLEARED);

  game.update(3, keyboard);

  assert.equal(game.phase, Phase.PLAYING);
  assert.equal(game.wave, 2);
  assert.equal(game.score, score);
  assert.equal(game.lives, 2);
  assertFreshWave(game);
});
