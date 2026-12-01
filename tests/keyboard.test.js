/**
 * @fileoverview Unit tests for Keyboard: which controls count as held when
 * keys or on-screen buttons are down.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Control} from '../src/input/bindings.js';
import {Keyboard} from '../src/input/keyboard.js';

test('nothing is held to begin with', () => {
  const keyboard = new Keyboard();

  for (const control of Object.values(Control)) {
    assert.equal(keyboard.isHeld(control), false, control);
  }
});

test('a key holds the control it is bound to, and only that one', () => {
  const keyboard = new Keyboard();

  keyboard.press('arrowleft');

  assert.equal(keyboard.isHeld(Control.LEFT), true);
  assert.equal(keyboard.isHeld(Control.RIGHT), false);
  assert.equal(keyboard.isHeld(Control.FIRE), false);
});

test('either key bound to a control holds it', () => {
  const keyboard = new Keyboard();

  keyboard.press('d');

  assert.equal(keyboard.isHeld(Control.RIGHT), true);
});

test('a control stays held until its last key comes up', () => {
  const keyboard = new Keyboard();
  keyboard.press('arrowleft');
  keyboard.press('a');

  keyboard.release('a');
  assert.equal(keyboard.isHeld(Control.LEFT), true);

  keyboard.release('arrowleft');
  assert.equal(keyboard.isHeld(Control.LEFT), false);
});

test('the fire key holds fire', () => {
  const keyboard = new Keyboard();

  keyboard.press(' ');

  assert.equal(keyboard.isHeld(Control.FIRE), true);
});

test('an on-screen button holds its control without a key', () => {
  const keyboard = new Keyboard();

  keyboard.holdControl(Control.FIRE);
  assert.equal(keyboard.isHeld(Control.FIRE), true);

  keyboard.releaseControl(Control.FIRE);
  assert.equal(keyboard.isHeld(Control.FIRE), false);
});

test('a button and a key both hold a control until both let go', () => {
  const keyboard = new Keyboard();
  keyboard.holdControl(Control.LEFT);
  keyboard.press('arrowleft');

  keyboard.releaseControl(Control.LEFT);
  assert.equal(keyboard.isHeld(Control.LEFT), true);

  keyboard.release('arrowleft');
  assert.equal(keyboard.isHeld(Control.LEFT), false);
});

test('releaseAll lets go of keys and buttons alike', () => {
  const keyboard = new Keyboard();
  keyboard.press('arrowleft');
  keyboard.holdControl(Control.FIRE);

  keyboard.releaseAll();

  assert.equal(keyboard.isHeld(Control.LEFT), false);
  assert.equal(keyboard.isHeld(Control.FIRE), false);
});
