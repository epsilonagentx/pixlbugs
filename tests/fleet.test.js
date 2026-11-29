/**
 * @fileoverview Unit tests for how the invader fleet picks who shoots.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Fleet, INVADER_ROWS} from '../src/game/invaders.js';

import {scriptedRandom} from './fakes.js';

test('updateShooting picks a random column, then its lowest invader', () => {
  // The first draw sets the delay before the next shot. The second draw picks
  // a column: 0.3 of 11 columns is column 3.
  const fleet = new Fleet(128, scriptedRandom([0.5, 0.3]));

  const shooter = fleet.updateShooting(10, fleet.getAlive(), 0, false);

  assert.equal(shooter.column, 3);
  assert.equal(shooter.row, INVADER_ROWS - 1);
});
