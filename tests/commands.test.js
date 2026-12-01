/**
 * @fileoverview Unit tests for the commands the keys and on-screen buttons send
 * to the game. A screen tap calls the same primaryAction that Enter does.
 * Keys reach runCommand as controls; see bindings.test.js for which key is
 * which control.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Game, Phase} from '../src/game/game.js';
import {Control, controlForKey} from '../src/input/bindings.js';
import {runCommand} from '../src/input/controls.js';

import {memoryScores, silentSounds} from './fakes.js';
import {clearWave, loseAllLives} from './scenarios.js';

/**
 * @return {!Game} A game on the title screen whose sounds make no noise. Its
 *     random source always returns one half, since commands do not depend on
 *     chance.
 */
function createQuietGame() {
  return new Game(silentSounds(), () => 0.5, memoryScores());
}

test('primaryAction starts a game from the title screen', () => {
  const game = createQuietGame();
  assert.equal(game.phase, Phase.TITLE);

  game.primaryAction();

  assert.equal(game.phase, Phase.PLAYING);
});

test('primaryAction resumes a paused game', () => {
  const game = createQuietGame();
  game.start();
  game.pause();
  assert.equal(game.phase, Phase.PAUSED);

  game.primaryAction();

  assert.equal(game.phase, Phase.PLAYING);
});

test('primaryAction leaves the game over screen for the title screen', () => {
  const game = createQuietGame();
  game.start();
  loseAllLives(game);
  assert.equal(game.phase, Phase.GAME_OVER);

  game.primaryAction();

  assert.equal(game.phase, Phase.TITLE);
});

test('primaryAction does nothing during play or between waves', () => {
  const game = createQuietGame();
  game.start();
  game.primaryAction();
  assert.equal(game.phase, Phase.PLAYING);

  clearWave(game);
  assert.equal(game.phase, Phase.WAVE_CLEARED);
  game.primaryAction();
  assert.equal(game.phase, Phase.WAVE_CLEARED);
});

test('pressFire starts a game from the title screen', () => {
  const game = createQuietGame();

  game.pressFire();

  assert.equal(game.phase, Phase.PLAYING);
});

test('pressFire does nothing outside the title screen', () => {
  const game = createQuietGame();
  game.start();
  game.pause();
  game.pressFire();
  assert.equal(game.phase, Phase.PAUSED);

  game.togglePause();
  loseAllLives(game);
  assert.equal(game.phase, Phase.GAME_OVER);
  game.pressFire();
  assert.equal(game.phase, Phase.GAME_OVER);

  game.start();
  clearWave(game);
  assert.equal(game.phase, Phase.WAVE_CLEARED);
  game.pressFire();
  assert.equal(game.phase, Phase.WAVE_CLEARED);
});

test('Enter starts a game from the title screen', () => {
  const game = createQuietGame();

  runCommand(controlForKey('enter'), game, /** @type {?} */ ({}));

  assert.equal(game.phase, Phase.PLAYING);
});

test('Enter resumes a paused game', () => {
  const game = createQuietGame();
  game.start();
  game.pause();

  runCommand(controlForKey('enter'), game, /** @type {?} */ ({}));

  assert.equal(game.phase, Phase.PLAYING);
});

test('the fire button starts a game from the title screen', () => {
  const game = createQuietGame();

  runCommand(Control.FIRE, game, /** @type {?} */ ({}));

  assert.equal(game.phase, Phase.PLAYING);
});

test('the pause button pauses and resumes', () => {
  const game = createQuietGame();
  game.start();

  runCommand(Control.PAUSE, game, /** @type {?} */ ({}));
  assert.equal(game.phase, Phase.PAUSED);

  runCommand(Control.PAUSE, game, /** @type {?} */ ({}));
  assert.equal(game.phase, Phase.PLAYING);
});

test('the sound button toggles the mute', () => {
  let toggles = 0;
  const sounds = {toggleMute: () => toggles++};

  runCommand(Control.MUTE, createQuietGame(), /** @type {?} */ (sounds));

  assert.equal(toggles, 1);
});
