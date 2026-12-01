/**
 * @fileoverview Unit tests for what storage.js keeps in the browser's
 * localStorage, and what it does when the browser refuses to keep anything
 * (private browsing, blocked site data). Each test puts a stand-in in place of
 * `localStorage` and puts the real one back afterwards.
 */

import * as assert from 'node:assert/strict';
import {afterEach, test} from 'node:test';

import {loadHighScore, loadMuted, saveHighScore, saveMuted} from '../src/storage.js';

/** What `globalThis` had for `localStorage` before a test replaced it. */
const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

afterEach(() => {
  if (original) {
    Object.defineProperty(globalThis, 'localStorage', original);
  } else {
    delete globalThis.localStorage;
  }
});

/**
 * @param {!Object} standIn What the page's code gets as `localStorage`.
 */
function useStorage(standIn) {
  Object.defineProperty(
      globalThis, 'localStorage',
      {value: standIn, configurable: true, writable: true});
}

/**
 * @param {!Object<string, string>=} initial What is already stored.
 * @return {{
 *   getItem: function(string): ?string,
 *   setItem: function(string, string),
 *   items: !Object<string, string>,
 * }} A working storage kept in memory. `items` is what it holds.
 */
function workingStorage(initial = {}) {
  const items = {...initial};
  return {
    getItem: (key) => key in items ? items[key] : null,
    setItem: (key, value) => {
      items[key] = String(value);
    },
    items,
  };
}

/** @return {!Object} A storage that refuses every read and write. */
function blockedStorage() {
  const refuse = () => {
    throw new DOMException('Storage is blocked', 'SecurityError');
  };
  return {getItem: refuse, setItem: refuse};
}

test('a saved high score is read back', () => {
  useStorage(workingStorage());

  saveHighScore(4200);

  assert.equal(loadHighScore(), 4200);
});

test('with no high score saved, the high score is 0', () => {
  useStorage(workingStorage());

  assert.equal(loadHighScore(), 0);
});

test('a high score that is not a number reads as 0', () => {
  useStorage(workingStorage({'si-hiscore': 'lots'}));

  assert.equal(loadHighScore(), 0);
});

test('a saved mute setting is read back, on and off', () => {
  useStorage(workingStorage());

  saveMuted(true);
  assert.equal(loadMuted(), true);

  saveMuted(false);
  assert.equal(loadMuted(), false);
});

test('with no mute setting saved, the sound is on', () => {
  useStorage(workingStorage());

  assert.equal(loadMuted(), false);
});

test('the score and the mute setting are kept apart', () => {
  const storage = workingStorage();
  useStorage(storage);

  saveHighScore(90);
  saveMuted(true);

  assert.equal(loadHighScore(), 90);
  assert.equal(loadMuted(), true);
  assert.deepEqual(
      Object.keys(storage.items).sort(), ['si-hiscore', 'si-muted']);
});

test('when the browser blocks storage, reading falls back quietly', () => {
  useStorage(blockedStorage());

  assert.equal(loadHighScore(), 0);
  assert.equal(loadMuted(), false);
});

test('when the browser blocks storage, saving does not stop the game', () => {
  useStorage(blockedStorage());

  assert.doesNotThrow(() => saveHighScore(500));
  assert.doesNotThrow(() => saveMuted(true));
});

test('with no localStorage at all, everything falls back quietly', () => {
  delete globalThis.localStorage;

  assert.equal(loadHighScore(), 0);
  assert.equal(loadMuted(), false);
  assert.doesNotThrow(() => saveHighScore(500));
  assert.doesNotThrow(() => saveMuted(true));
});
