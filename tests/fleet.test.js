/**
 * @fileoverview Unit tests for how the invader fleet picks who shoots.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {Fleet, INVADER_HEIGHT, INVADER_ROWS} from '../src/game/invaders.js';

import {scriptedRandom} from './fakes.js';

test('updateShooting picks a random column, then its lowest invader', () => {
  // The first draw sets the delay before the next shot. The second draw picks
  // a column: 0.3 of 11 columns is column 3.
  const fleet = new Fleet(128, scriptedRandom([0.5, 0.3]));

  const shooter = fleet.updateShooting(10, 1, false);

  assert.equal(shooter.column, 3);
  assert.equal(shooter.row, INVADER_ROWS - 1);
});

test('updateShooting never picks a dead invader', () => {
  const fleet = new Fleet(128, scriptedRandom([0.5, 0.3]));
  // Column 3 has no one left, so the same draws must pick another column.
  for (const invader of fleet.invaders) {
    if (invader.column === 3) invader.alive = false;
  }

  const shooter = fleet.updateShooting(10, 1, false);

  assert.ok(shooter);
  assert.notEqual(shooter.column, 3);
});

test('updateShooting holds fire while there is no room for a bullet', () => {
  // No random numbers are scripted: a fleet that held fire must not draw any.
  const fleet = new Fleet(128, scriptedRandom([]));

  assert.equal(fleet.updateShooting(10, 0, false), null);
});

test('hit destroys the invader that a bullet overlaps and returns it', () => {
  const fleet = new Fleet(128, scriptedRandom([]));
  const target = fleet.invaders[0];

  const hit = fleet.hit(target.x + 1, target.y + 1, 2, 2);

  assert.equal(hit, target);
  assert.equal(target.alive, false);
});

test('hit returns null for a miss or an invader already destroyed', () => {
  const fleet = new Fleet(128, scriptedRandom([]));
  const target = fleet.invaders[0];
  // Above the formation, so no invader overlaps this spot.
  assert.equal(fleet.hit(0, 0, 2, 2), null);

  fleet.hit(target.x + 1, target.y + 1, 2, 2);

  assert.equal(fleet.hit(target.x + 1, target.y + 1, 2, 2), null);
});

test('getBottom measures only the invaders still alive', () => {
  const fleet = new Fleet(128, scriptedRandom([]));
  for (const invader of fleet.invaders) invader.alive = false;
  const survivor = fleet.invaders[0];
  survivor.alive = true;

  assert.equal(fleet.getBottom(), survivor.y + INVADER_HEIGHT);
});

test('march moves only the invaders still alive', () => {
  const fleet = new Fleet(128, scriptedRandom([]));
  const dead = fleet.invaders[0];
  const survivor = fleet.invaders[1];
  dead.alive = false;
  const deadX = dead.x;
  const survivorX = survivor.x;

  fleet.march(0.1);

  assert.equal(dead.x, deadX);
  assert.notEqual(survivor.x, survivorX);
});
