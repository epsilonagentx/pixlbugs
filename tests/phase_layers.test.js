/**
 * @fileoverview Unit tests for the table of what each phase shows.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Phase} from '../src/game/game.js';
import {drawGameOver, drawPaused, drawWaveCleared} from '../src/render/overlays.js';
import {layersFor} from '../src/render/phase_layers.js';
import {ShipLook} from '../src/render/playfield.js';

/** What each phase must show: one row per phase, one column per layer. */
const EXPECTED = Object.freeze({
  [Phase.TITLE]: {
    title: true,
    playfield: false,
    ship: ShipLook.HIDDEN,
    bottomBar: false,
    overlay: null,
  },
  [Phase.PLAYING]: {
    title: false,
    playfield: true,
    ship: ShipLook.NORMAL,
    bottomBar: true,
    overlay: null,
  },
  [Phase.PAUSED]: {
    title: false,
    playfield: true,
    ship: ShipLook.STEADY,
    bottomBar: true,
    overlay: drawPaused,
  },
  [Phase.WAVE_CLEARED]: {
    title: false,
    playfield: true,
    ship: ShipLook.NORMAL,
    bottomBar: true,
    overlay: drawWaveCleared,
  },
  [Phase.GAME_OVER]: {
    title: false,
    playfield: true,
    ship: ShipLook.HIDDEN,
    bottomBar: true,
    overlay: drawGameOver,
  },
});

test('the table has an entry for every phase, and no others', () => {
  assert.deepEqual(Object.keys(EXPECTED).sort(), Object.values(Phase).sort());
  for (const phase of Object.values(Phase)) {
    assert.ok(layersFor(phase), `no layers for ${phase}`);
  }
});

for (const phase of Object.values(Phase)) {
  test(`the ${phase} phase shows what it showed before the table`, () => {
    assert.deepEqual(layersFor(phase), EXPECTED[phase]);
  });
}

test('only the title phase shows the title screen', () => {
  for (const phase of Object.values(Phase)) {
    assert.equal(layersFor(phase).title, phase === Phase.TITLE);
  }
});

test('the title screen and the playfield never share a frame', () => {
  for (const phase of Object.values(Phase)) {
    const layers = layersFor(phase);
    assert.equal(layers.title && layers.playfield, false);
  }
});

test('the ship is only drawn where the playfield is', () => {
  for (const phase of Object.values(Phase)) {
    const layers = layersFor(phase);
    if (!layers.playfield) assert.equal(layers.ship, ShipLook.HIDDEN);
  }
});

test('the table cannot be changed by whoever reads it', () => {
  assert.equal(Object.isFrozen(layersFor(Phase.PLAYING)), true);
  assert.throws(() => {
    layersFor(Phase.PLAYING).ship = ShipLook.HIDDEN;
  }, TypeError);
});
