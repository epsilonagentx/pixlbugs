/**
 * @fileoverview Unit tests for when the ship's cannon can fire.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Player} from '../src/game/player.js';

test('canFire needs room on screen for a whole volley', () => {
  const player = new Player();

  assert.equal(player.canFire(2), true);
  assert.equal(player.canFire(1), false);
  assert.equal(player.canFire(0), false);
});

test('after a volley the cannon reloads before it can fire again', () => {
  const player = new Player();

  const volley = player.fire();

  assert.equal(volley.length, 2);
  assert.equal(player.canFire(4), false);
  player.update(0.33, 0);
  assert.equal(player.canFire(4), true);
});
