/**
 * @fileoverview Unit tests for how the playfield draws the ship, for each
 * look the renderer can ask for.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Game} from '../src/game/game.js';
import {Keyboard} from '../src/input/keyboard.js';
import {drawPlayfield, ShipLook} from '../src/render/playfield.js';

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

test('a normal ship blinks while it is protected', () => {
  const game = startedGame();
  // Time 0 is the hidden half of the blink; 0.1 seconds is the shown half.
  const context = recordingContext();
  drawPlayfield(context, game, sprites, ShipLook.NORMAL);
  assert.equal(context.drawn.includes('ship'), false);

  game.update(0.1, new Keyboard());
  drawPlayfield(context, game, sprites, ShipLook.NORMAL);

  assert.equal(context.drawn.includes('ship'), true);
});

test('a steady ship stays solid, even in the hidden half of the blink', () => {
  const game = startedGame();
  game.update(0, new Keyboard());  // Time 0: the blink is in its hidden half.
  const context = recordingContext();

  drawPlayfield(context, game, sprites, ShipLook.STEADY);

  assert.equal(context.drawn.includes('ship'), true);
});

test('a hidden ship is not drawn, however solid it would be', () => {
  const game = startedGame();
  game.update(0.1, new Keyboard());  // Shown half of the blink.
  const context = recordingContext();

  drawPlayfield(context, game, sprites, ShipLook.HIDDEN);

  assert.equal(context.drawn.includes('ship'), false);
});

test('a hidden ship leaves the rest of the playfield drawn', () => {
  const game = startedGame();
  const context = recordingContext();

  drawPlayfield(context, game, sprites, ShipLook.HIDDEN);

  assert.equal(context.drawn.includes('mantis'), true);
});
