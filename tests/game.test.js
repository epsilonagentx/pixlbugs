/**
 * @fileoverview Unit tests for how the game uses the score store it is given.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {GROUND_Y} from '../src/config.js';
import {Game, Phase} from '../src/game/game.js';
import {Keyboard} from '../src/input/keyboard.js';

import {memoryScores, silentSounds} from './fakes.js';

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
