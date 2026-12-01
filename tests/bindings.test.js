/**
 * @fileoverview Unit tests for the table of controls: which key is which
 * control, and that the page and the canvas text agree with it.
 */

import * as assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

import {Control, controlForKey, keysFor, labelFor} from '../src/input/bindings.js';
import {canDraw} from '../src/render/font.js';

const CONTROLS = Object.values(Control);

test('every control has a key and a label', () => {
  for (const control of CONTROLS) {
    assert.ok(keysFor(control).length > 0, `${control} has no key`);
    assert.ok(labelFor(control).length > 0, `${control} has no label`);
  }
});

test('no key is bound to two controls', () => {
  // The lookup keeps one control per key, so a key bound twice would come back
  // as the later control for both.
  for (const control of CONTROLS) {
    for (const key of keysFor(control)) {
      assert.equal(controlForKey(key), control, `key "${key}"`);
    }
  }
});

test('keys are lowercase, because the page lowercases what it receives', () => {
  for (const control of CONTROLS) {
    for (const key of keysFor(control)) {
      assert.equal(key, key.toLowerCase(), `${control} key "${key}"`);
    }
  }
});

test('each key triggers the control it always did', () => {
  assert.equal(controlForKey('arrowleft'), Control.LEFT);
  assert.equal(controlForKey('a'), Control.LEFT);
  assert.equal(controlForKey('arrowright'), Control.RIGHT);
  assert.equal(controlForKey('d'), Control.RIGHT);
  assert.equal(controlForKey(' '), Control.FIRE);
  assert.equal(controlForKey('enter'), Control.PRIMARY);
  assert.equal(controlForKey('p'), Control.PAUSE);
  assert.equal(controlForKey('m'), Control.MUTE);
});

test('a key with no control triggers nothing', () => {
  assert.equal(controlForKey('x'), undefined);
  assert.equal(controlForKey('arrowup'), undefined);
});

test('every label can be drawn by the pixel font', () => {
  // The font prints characters it lacks as blanks, so a label with one would
  // lose that part on screen without any error.
  for (const control of CONTROLS) {
    assert.ok(
        canDraw(labelFor(control)),
        `${control} label has a character the font lacks`);
  }
});

test('every on-screen button in index.html names a control', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const names =
      Array.from(page.matchAll(/data-control="([^"]*)"/g), (m) => m[1]);

  assert.ok(names.length > 0, 'index.html has no on-screen buttons');
  for (const name of names) {
    assert.ok(
        CONTROLS.includes(name), `data-control="${name}" is not a control`);
  }
});

test('index.html no longer names keys in data-key', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

  assert.doesNotMatch(page, /data-key=/);
});
