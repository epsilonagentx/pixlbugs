/**
 * @fileoverview Unit tests for the on-screen buttons: each holds and releases
 * the control it names, and a button naming no control is refused.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Game, Phase} from '../src/game/game.js';
import {Control} from '../src/input/bindings.js';
import {Keyboard} from '../src/input/keyboard.js';
import {attachTouchControls} from '../src/input/touch.js';

import {memoryScores, silentSounds} from './fakes.js';

/**
 * @param {string} control What the button puts in its data-control attribute.
 * @return {?} A stand-in for a button that remembers its listeners, so a test
 *     can send it events with `fire`.
 */
function createButton(control) {
  const listeners = new Map();
  return {
    dataset: {control},
    classList: {add() {}, remove() {}},
    setPointerCapture() {},
    addEventListener: (type, listener) => listeners.set(type, listener),
    fire: (type) => listeners.get(type)({
      preventDefault() {},
      pointerId: 1,
    }),
  };
}

/** @return {?} A stand-in for the canvas, which only gets listeners. */
function createCanvas() {
  return {addEventListener() {}};
}

/** @return {!Game} A game on the title screen. */
function createQuietGame() {
  return new Game(silentSounds(), () => 0.5, memoryScores());
}

test('a button holds its control while a finger is down', () => {
  const keyboard = new Keyboard();
  const button = createButton('left');
  attachTouchControls(
      createCanvas(), [button], createQuietGame(), keyboard, silentSounds());

  button.fire('pointerdown');
  assert.equal(keyboard.isHeld(Control.LEFT), true);
  assert.equal(keyboard.isHeld(Control.RIGHT), false);

  button.fire('pointerup');
  assert.equal(keyboard.isHeld(Control.LEFT), false);
});

test('a button lets go when the browser cancels the touch', () => {
  const keyboard = new Keyboard();
  const button = createButton('fire');
  attachTouchControls(
      createCanvas(), [button], createQuietGame(), keyboard, silentSounds());

  button.fire('pointerdown');
  button.fire('pointercancel');

  assert.equal(keyboard.isHeld(Control.FIRE), false);
});

test('the pause button pauses the game', () => {
  const game = createQuietGame();
  game.start();
  const button = createButton('pause');
  attachTouchControls(
      createCanvas(), [button], game, new Keyboard(), silentSounds());

  button.fire('pointerdown');

  assert.equal(game.phase, Phase.PAUSED);
});

test('a button that names no control is refused', () => {
  const button = createButton('jump');

  assert.throws(
      () => attachTouchControls(
          createCanvas(), [button], createQuietGame(), new Keyboard(),
          silentSounds()),
      /unknown control: "jump"/);
});

test('a button with no data-control is refused', () => {
  const button = createButton(undefined);

  assert.throws(
      () => attachTouchControls(
          createCanvas(), [button], createQuietGame(), new Keyboard(),
          silentSounds()),
      /unknown control: "undefined"/);
});
