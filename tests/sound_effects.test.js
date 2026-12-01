/**
 * @fileoverview Unit tests for how SoundEffects keeps the mute setting: where
 * it starts, and what it saves when the player toggles it. The store is a
 * stand-in kept in memory. Node has no audio, so the notes themselves make no
 * sound here, and the chirp that confirms un-muting cannot be checked.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {SoundEffects} from '../src/audio/sound_effects.js';

import {memoryMute} from './fakes.js';

test('the sound starts muted when it was muted last time', () => {
  const sounds = new SoundEffects(memoryMute(true));

  assert.equal(sounds.isMuted(), true);
});

test('the sound starts on when it was on last time', () => {
  const sounds = new SoundEffects(memoryMute(false));

  assert.equal(sounds.isMuted(), false);
});

test('starting up saves nothing', () => {
  const store = memoryMute(true);

  new SoundEffects(store);

  assert.deepEqual(store.saved, []);
});

test('toggling flips the setting', () => {
  const sounds = new SoundEffects(memoryMute(false));

  sounds.toggleMute();
  assert.equal(sounds.isMuted(), true);

  sounds.toggleMute();
  assert.equal(sounds.isMuted(), false);
});

test('each toggle is saved', () => {
  const store = memoryMute(false);
  const sounds = new SoundEffects(store);

  sounds.toggleMute();
  sounds.toggleMute();
  sounds.toggleMute();

  assert.deepEqual(store.saved, [true, false, true]);
});

test('a choice saved by one visit is what the next visit starts with', () => {
  const store = memoryMute(false);
  new SoundEffects(store).toggleMute();

  const nextVisit = new SoundEffects(store);

  assert.equal(nextVisit.isMuted(), true);
});
