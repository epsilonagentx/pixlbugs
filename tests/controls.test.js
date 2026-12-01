/**
 * @fileoverview Unit tests for the keyboard and focus wiring in attachControls:
 * what a key press, a key release, losing focus and hiding the tab do to a
 * game. The page's window, document and canvas are stand-ins that a test sends
 * events to. See commands.test.js for what each command does once it arrives.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Game, Phase} from '../src/game/game.js';
import {Control} from '../src/input/bindings.js';
import {attachControls} from '../src/input/controls.js';
import {Keyboard} from '../src/input/keyboard.js';

import {fakeEvent, fakeTarget, memoryScores, recordingSounds} from './fakes.js';
import {clearWave, loseAllLives} from './scenarios.js';

/**
 * @return {?} A game on the title screen, wired to stand-ins for the page.
 *     `keyboard` is what the game steers by, `win`, `doc` and `canvas` receive
 *     events with `fire`, and `sounds` writes down what it is asked to do.
 */
function createPage() {
  const win = fakeTarget();
  const doc = fakeTarget({hidden: false});
  const canvas = fakeTarget();
  const sounds = recordingSounds();
  const game = new Game(sounds.sounds, () => 0.5, memoryScores());
  const keyboard = new Keyboard();
  attachControls(win, doc, canvas, game, keyboard, sounds.sounds);
  return {win, doc, canvas, game, keyboard, sounds};
}

/**
 * @param {string} key What the browser calls the key: 'ArrowLeft', 'Enter', ...
 * @param {boolean=} repeat True for the repeats a held key keeps sending.
 * @return {?} A key event.
 */
function keyEvent(key, repeat = false) {
  return fakeEvent({key, repeat});
}

test('Enter and Space each start a game from the title screen', () => {
  for (const key of ['Enter', ' ']) {
    const {win, game} = createPage();

    win.fire('keydown', keyEvent(key));

    assert.equal(game.phase, Phase.PLAYING, key);
  }
});

test('a key runs its command once, however long it is held', () => {
  const {win, game} = createPage();
  game.start();

  win.fire('keydown', keyEvent('p'));
  assert.equal(game.phase, Phase.PAUSED);
  // One repeat is enough: P toggles, so a command run twice would undo itself.
  win.fire('keydown', keyEvent('p', true));
  assert.equal(game.phase, Phase.PAUSED);

  win.fire('keyup', keyEvent('p'));
  win.fire('keydown', keyEvent('p'));
  assert.equal(game.phase, Phase.PLAYING);
});

test('a key holds its control until it comes up', () => {
  const {win, keyboard} = createPage();

  win.fire('keydown', keyEvent('ArrowLeft'));
  assert.equal(keyboard.isHeld(Control.LEFT), true);
  assert.equal(keyboard.isHeld(Control.RIGHT), false);

  win.fire('keyup', keyEvent('ArrowLeft'));
  assert.equal(keyboard.isHeld(Control.LEFT), false);
});

test('a capital letter counts as the same key', () => {
  const {win, keyboard} = createPage();

  win.fire('keydown', keyEvent('A'));
  assert.equal(keyboard.isHeld(Control.LEFT), true);

  win.fire('keyup', keyEvent('A'));
  assert.equal(keyboard.isHeld(Control.LEFT), false);
});

test('a key nothing is bound to does nothing', () => {
  const {win, game, keyboard} = createPage();

  const event = win.fire('keydown', keyEvent('x'));
  win.fire('keyup', keyEvent('x'));

  assert.equal(game.phase, Phase.TITLE);
  for (const control of Object.values(Control)) {
    assert.equal(keyboard.isHeld(control), false, control);
  }
  assert.equal(event.defaultPrevented, false);
});

test('the keys that would scroll the page are kept from scrolling it', () => {
  const {win} = createPage();

  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ']) {
    const event = win.fire('keydown', keyEvent(key));
    assert.equal(event.defaultPrevented, true, key);
  }
  for (const key of ['Enter', 'p', 'm', 'x']) {
    const event = win.fire('keydown', keyEvent(key));
    assert.equal(event.defaultPrevented, false, key);
  }
});

test(
    'the first press of a key unlocks the sound, and a repeat does not', () => {
      const {win, sounds} = createPage();

      win.fire('keydown', keyEvent('x'));
      assert.equal(sounds.count('unlock'), 1);

      win.fire('keydown', keyEvent('x', true));
      assert.equal(sounds.count('unlock'), 1);
    });

test('the M key toggles the mute', () => {
  const {win, sounds} = createPage();

  win.fire('keydown', keyEvent('m'));

  assert.equal(sounds.count('toggleMute'), 1);
});

test('pressing on the screen unlocks the sound but starts nothing', () => {
  const {canvas, game, sounds} = createPage();

  canvas.fire('pointerdown');

  assert.equal(sounds.count('unlock'), 1);
  assert.equal(game.phase, Phase.TITLE);
});

test('losing focus lets go of every key and pauses a game in play', () => {
  const {win, game, keyboard} = createPage();
  game.start();
  win.fire('keydown', keyEvent('ArrowLeft'));
  win.fire('keydown', keyEvent(' '));

  win.fire('blur');

  assert.equal(keyboard.isHeld(Control.LEFT), false);
  assert.equal(keyboard.isHeld(Control.FIRE), false);
  assert.equal(game.phase, Phase.PAUSED);
});

test('losing focus leaves the other screens as they are', () => {
  const title = createPage();
  title.win.fire('blur');
  assert.equal(title.game.phase, Phase.TITLE);

  const cleared = createPage();
  cleared.game.start();
  clearWave(cleared.game);
  cleared.win.fire('blur');
  assert.equal(cleared.game.phase, Phase.WAVE_CLEARED);

  const over = createPage();
  over.game.start();
  loseAllLives(over.game);
  over.win.fire('blur');
  assert.equal(over.game.phase, Phase.GAME_OVER);
});

test('hiding the tab does what losing focus does', () => {
  const {win, doc, game, keyboard} = createPage();
  game.start();
  win.fire('keydown', keyEvent('ArrowRight'));

  doc.hidden = true;
  doc.fire('visibilitychange');

  assert.equal(keyboard.isHeld(Control.RIGHT), false);
  assert.equal(game.phase, Phase.PAUSED);
});

test('showing the tab again changes nothing', () => {
  const {win, doc, game, keyboard} = createPage();
  game.start();
  win.fire('keydown', keyEvent('ArrowRight'));

  doc.hidden = false;
  doc.fire('visibilitychange');

  assert.equal(keyboard.isHeld(Control.RIGHT), true);
  assert.equal(game.phase, Phase.PLAYING);
});

test('a held arrow key steers the ship, and letting go stops it', () => {
  const {win, game, keyboard} = createPage();
  game.start();
  const start = game.player.x;

  win.fire('keydown', keyEvent('ArrowLeft'));
  game.update(0.1, keyboard);
  const left = game.player.x;
  assert.ok(left < start, 'the ship moved left');

  win.fire('keyup', keyEvent('ArrowLeft'));
  game.update(0.1, keyboard);
  assert.equal(game.player.x, left);

  win.fire('keydown', keyEvent('d'));
  game.update(0.1, keyboard);
  assert.ok(game.player.x > left, 'the ship moved right');
});

test('a held Space fires, and nothing fires once it is up', () => {
  const {win, game, keyboard, sounds} = createPage();
  game.start();
  game.update(0.1, keyboard);
  assert.equal(game.playerBullets.length, 0);

  win.fire('keydown', keyEvent(' '));
  game.update(0.1, keyboard);
  assert.equal(game.playerBullets.length, 2);
  assert.equal(sounds.count('shoot'), 1);

  // Long enough for the cannon to reload, so only the key can stop a volley.
  win.fire('keyup', keyEvent(' '));
  game.update(0.5, keyboard);
  assert.equal(sounds.count('shoot'), 1);

  win.fire('keydown', keyEvent(' '));
  game.update(0.1, keyboard);
  assert.equal(sounds.count('shoot'), 2);
});
