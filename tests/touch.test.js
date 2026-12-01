/**
 * @fileoverview Unit tests for touch input: a tap on the screen, and the
 * on-screen buttons, each of which presses and releases the control it names.
 * The canvas and the buttons are stand-ins that a test sends events to. A
 * button naming no control is refused.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Game, Phase} from '../src/game/game.js';
import {Control} from '../src/input/bindings.js';
import {Keyboard} from '../src/input/keyboard.js';
import {attachTouchControls} from '../src/input/touch.js';

import {fakeButton, fakeEvent, fakeTarget, memoryScores, recordingSounds} from './fakes.js';
import {loseAllLives} from './scenarios.js';

/**
 * @param {...(string|undefined)} controls The `data-control` of each button
 *     the page has.
 * @return {?} A game on the title screen, wired to stand-ins for the canvas and
 *     for one button per name in `controls`. `buttons` is keyed by that name,
 *     `keyboard` is what the game steers by, and `sounds` writes down what it
 *     is asked to do.
 */
function createPage(...controls) {
  const canvas = fakeTarget();
  const buttons = {};
  for (const control of controls) buttons[control] = fakeButton(control);
  const sounds = recordingSounds();
  const game = new Game(sounds.sounds, () => 0.5, memoryScores());
  const keyboard = new Keyboard();
  attachTouchControls(
      canvas, Object.values(buttons), game, keyboard, sounds.sounds);
  return {canvas, buttons, game, keyboard, sounds};
}

test('a tap on the screen starts a game and unlocks the sound', () => {
  const {canvas, game, sounds} = createPage();

  canvas.fire('pointerup');

  assert.equal(game.phase, Phase.PLAYING);
  assert.equal(sounds.count('unlock'), 1);
});

test('a tap on the screen resumes a paused game', () => {
  const {canvas, game} = createPage();
  game.start();
  game.pause();

  canvas.fire('pointerup');

  assert.equal(game.phase, Phase.PLAYING);
});

test('a tap on the screen leaves the game over screen', () => {
  const {canvas, game} = createPage();
  game.start();
  loseAllLives(game);

  canvas.fire('pointerup');

  assert.equal(game.phase, Phase.TITLE);
});

test('a mouse click on the screen works like a tap', () => {
  const {canvas, game} = createPage();

  canvas.fire('pointerup', fakeEvent({pointerType: 'mouse'}));

  assert.equal(game.phase, Phase.PLAYING);
});

test('a button holds its control while a finger is down', () => {
  const {buttons, keyboard} = createPage('left');

  buttons.left.fire('pointerdown');
  assert.equal(keyboard.isHeld(Control.LEFT), true);
  assert.equal(keyboard.isHeld(Control.RIGHT), false);

  buttons.left.fire('pointerup');
  assert.equal(keyboard.isHeld(Control.LEFT), false);
});

test('a button keeps hold of the finger that pressed it', () => {
  const {buttons} = createPage('left');

  const event = buttons.left.fire('pointerdown', fakeEvent({pointerId: 7}));

  assert.deepEqual(buttons.left.captured, [7]);
  assert.equal(event.defaultPrevented, true);
});

test('a button looks pressed while a finger is on it', () => {
  const {buttons} = createPage('left');

  buttons.left.fire('pointerdown');
  assert.equal(buttons.left.classes.has('held'), true);

  buttons.left.fire('pointerup');
  assert.equal(buttons.left.classes.has('held'), false);
});

test('lifting a finger from a button unlocks the sound', () => {
  const {buttons, sounds} = createPage('left');
  buttons.left.fire('pointerdown');
  const unlocked = sounds.count('unlock');

  buttons.left.fire('pointerup');

  assert.equal(sounds.count('unlock'), unlocked + 1);
});

test('a button lets go when the browser cancels the touch', () => {
  const {buttons, keyboard} = createPage('fire');
  buttons.fire.fire('pointerdown');

  buttons.fire.fire('pointercancel');

  assert.equal(keyboard.isHeld(Control.FIRE), false);
  assert.equal(buttons.fire.classes.has('held'), false);
});

test('a button lets go when the finger slides away and is lost', () => {
  const {buttons, keyboard} = createPage('right');
  buttons.right.fire('pointerdown');

  buttons.right.fire('lostpointercapture');

  assert.equal(keyboard.isHeld(Control.RIGHT), false);
  assert.equal(buttons.right.classes.has('held'), false);
});

test('a long press on a button does not open the browser menu', () => {
  const {buttons} = createPage('left');

  const event = buttons.left.fire('contextmenu');

  assert.equal(event.defaultPrevented, true);
});

test('the fire button starts a game from the title screen', () => {
  const {buttons, game, keyboard} = createPage('fire');

  buttons.fire.fire('pointerdown');

  assert.equal(game.phase, Phase.PLAYING);
  assert.equal(keyboard.isHeld(Control.FIRE), true);
});

test('the pause button pauses the game', () => {
  const {buttons, game} = createPage('pause');
  game.start();

  buttons.pause.fire('pointerdown');

  assert.equal(game.phase, Phase.PAUSED);
});

test('the sound button toggles the mute', () => {
  const {buttons, sounds} = createPage('mute');

  buttons.mute.fire('pointerdown');

  assert.equal(sounds.count('toggleMute'), 1);
});

test('a held button steers the ship, and letting go stops it', () => {
  const {buttons, game, keyboard} = createPage('left', 'right');
  game.start();
  const start = game.player.x;

  buttons.left.fire('pointerdown');
  game.update(0.1, keyboard);
  const left = game.player.x;
  assert.ok(left < start, 'the ship moved left');

  buttons.left.fire('pointerup');
  game.update(0.1, keyboard);
  assert.equal(game.player.x, left);

  buttons.right.fire('pointerdown');
  game.update(0.1, keyboard);
  assert.ok(game.player.x > left, 'the ship moved right');
});

test('a held fire button fires, and nothing fires once it is up', () => {
  const {buttons, game, keyboard, sounds} = createPage('fire');
  game.start();

  buttons.fire.fire('pointerdown');
  game.update(0.1, keyboard);
  assert.equal(game.playerBullets.length, 2);
  assert.equal(sounds.count('shoot'), 1);

  // Long enough for the cannon to reload, so only the button can stop a volley.
  buttons.fire.fire('pointerup');
  game.update(0.5, keyboard);
  assert.equal(sounds.count('shoot'), 1);
});

test('a button that names no control is refused', () => {
  assert.throws(() => createPage('jump'), /unknown control: "jump"/);
});

test('a button with no data-control is refused', () => {
  assert.throws(() => createPage(undefined), /unknown control: "undefined"/);
});
