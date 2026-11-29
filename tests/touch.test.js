/**
 * @fileoverview Unit tests for what a tap on the screen does in each phase of
 * the game, and for the keys the on-screen buttons stand in for.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Game, Phase} from '../src/game/game.js';
import {runCommand} from '../src/input/controls.js';
import {tapScreen} from '../src/input/touch.js';

/**
 * @return {!Game} A game on the title screen whose sounds make no noise.
 */
function createQuietGame() {
  const silent = new Proxy({}, {get: () => () => {}});
  return new Game(/** @type {?} */ (silent));
}

test('tapping the title screen starts a game', () => {
  const game = createQuietGame();
  assert.equal(game.phase, Phase.TITLE);

  tapScreen(game);

  assert.equal(game.phase, Phase.PLAYING);
});

test('tapping a paused game resumes it', () => {
  const game = createQuietGame();
  game.start();
  game.pause();
  assert.equal(game.phase, Phase.PAUSED);

  tapScreen(game);

  assert.equal(game.phase, Phase.PLAYING);
});

test('tapping the game over screen goes back to the title screen', () => {
  const game = createQuietGame();
  game.phase = Phase.GAME_OVER;

  tapScreen(game);

  assert.equal(game.phase, Phase.TITLE);
});

test('tapping during play or between waves does nothing', () => {
  const game = createQuietGame();
  game.start();
  tapScreen(game);
  assert.equal(game.phase, Phase.PLAYING);

  game.phase = Phase.WAVE_CLEARED;
  tapScreen(game);
  assert.equal(game.phase, Phase.WAVE_CLEARED);
});

test('the fire button starts a game from the title screen', () => {
  const game = createQuietGame();

  runCommand(' ', game, /** @type {?} */ ({}));

  assert.equal(game.phase, Phase.PLAYING);
});

test('the pause button pauses and resumes', () => {
  const game = createQuietGame();
  game.start();

  runCommand('p', game, /** @type {?} */ ({}));
  assert.equal(game.phase, Phase.PAUSED);

  runCommand('p', game, /** @type {?} */ ({}));
  assert.equal(game.phase, Phase.PLAYING);
});

test('the sound button toggles the mute', () => {
  let toggles = 0;
  const sounds = {toggleMute: () => toggles++};

  runCommand('m', createQuietGame(), /** @type {?} */ (sounds));

  assert.equal(toggles, 1);
});
