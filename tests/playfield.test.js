/**
 * @fileoverview Unit tests for when the playfield draws the ship.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Game} from '../src/game/game.js';
import {Keyboard} from '../src/input/keyboard.js';
import {drawPlayfield} from '../src/render/playfield.js';

import {memoryScores, silentSounds} from './fakes.js';

/** Stands in for the sprite sheet: each sprite is just its name. */
const sprites = Object.freeze({
  player: 'ship',
  ufo: 'ufo',
  playerBullet: 'player-bullet',
  invaderBullet: ['invader-bullet'],
  invaders: Object.freeze({
    mantis: ['mantis'],
    beetle: ['beetle'],
    fly: ['fly'],
  }),
});

/**
 * @return {!Object} A canvas context that records the sprites drawn onto it.
 */
function recordingContext() {
  const drawn = [];
  return {
    drawn,
    fillStyle: '',
    drawImage(image) {
      drawn.push(image);
    },
    fillRect() {},
  };
}

/** @return {!Game} A game that has just started wave 1. */
function startedGame() {
  const game = new Game(silentSounds(), () => 0.5, memoryScores());
  game.start();
  return game;
}

test('a protected ship blinks while playing', () => {
  const game = startedGame();
  // Time 0 is the hidden half of the blink; 0.1 seconds is the shown half.
  const context = recordingContext();
  drawPlayfield(context, game, sprites);
  assert.equal(context.drawn.includes('ship'), false);

  game.update(0.1, new Keyboard());
  drawPlayfield(context, game, sprites);

  assert.equal(context.drawn.includes('ship'), true);
});

test('a protected ship stays solid while paused, even when hidden', () => {
  const game = startedGame();
  game.update(0, new Keyboard());  // Time 0: the blink is in its hidden half.
  game.pause();
  const context = recordingContext();

  drawPlayfield(context, game, sprites);

  assert.equal(context.drawn.includes('ship'), true);
});
