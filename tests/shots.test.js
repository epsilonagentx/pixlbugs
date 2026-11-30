/**
 * @fileoverview Unit tests for the bullets in flight: the caps, how they move,
 * which are spent and when they leave the playfield.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {PLAYFIELD_HEIGHT} from '../src/config.js';
import {Bullet} from '../src/game/bullet.js';
import {Shots} from '../src/game/shots.js';

/**
 * @param {number=} y Top edge.
 * @return {!Bullet} A bullet flying up, like the ship's.
 */
function playerBullet(y = 300) {
  return new Bullet(100, y, 2, 6, -700);
}

/**
 * @param {number=} y Top edge.
 * @return {!Bullet} A bullet falling, like an invader's.
 */
function invaderBullet(y = 300) {
  return new Bullet(100, y, 4, 10, 200);
}

test('the ship has room for four bullets on screen', () => {
  const shots = new Shots();
  assert.equal(shots.getPlayerRoom(), 4);

  shots.addPlayerBullets([playerBullet(), playerBullet()]);

  assert.equal(shots.getPlayerRoom(), 2);
});

test('the invaders have room for three bullets on screen', () => {
  const shots = new Shots();
  assert.equal(shots.getInvaderRoom(), 3);

  shots.addInvaderBullet(invaderBullet());

  assert.equal(shots.getInvaderRoom(), 2);
});

test(
    'move flies the ship\'s bullets up and the invaders\' bullets down', () => {
      const shots = new Shots();
      const up = playerBullet(300);
      const down = invaderBullet(300);
      shots.addPlayerBullets([up]);
      shots.addInvaderBullet(down);

      shots.move(0.1);

      assert.equal(up.y, 300 - 70);
      assert.equal(down.y, 300 + 20);
    });

test(
    'a bullet the strike accepts is spent, removed, and not offered again',
    () => {
      const shots = new Shots();
      const hit = playerBullet();
      const other = playerBullet();
      shots.addPlayerBullets([hit, other]);

      shots.resolvePlayerHits((bullet) => bullet === hit);
      const offeredNext = [];
      shots.resolvePlayerHits((bullet) => {
        offeredNext.push(bullet);
        return false;
      });
      shots.sweep();

      assert.deepEqual(offeredNext, [other]);
      assert.deepEqual(shots.getPlayerBullets(), [other]);
    });

test('a bullet the strike refuses keeps flying', () => {
  const shots = new Shots();
  const bullet = invaderBullet();
  shots.addInvaderBullet(bullet);

  shots.resolveInvaderHits(() => false);
  shots.sweep();

  assert.deepEqual(shots.getInvaderBullets(), [bullet]);
});

test('sweep removes the ship\'s bullets that flew off the top', () => {
  const shots = new Shots();
  const inside = playerBullet(300);
  shots.addPlayerBullets([inside, playerBullet(0)]);

  shots.sweep();

  assert.deepEqual(shots.getPlayerBullets(), [inside]);
});

test('sweep removes the invaders\' bullets that fell off the bottom', () => {
  const shots = new Shots();
  const inside = invaderBullet(300);
  shots.addInvaderBullet(inside);
  shots.addInvaderBullet(invaderBullet(PLAYFIELD_HEIGHT + 1));

  shots.sweep();

  assert.deepEqual(shots.getInvaderBullets(), [inside]);
});

test(
    'invader bullets that fell off the bottom are not offered to strike',
    () => {
      const shots = new Shots();
      const inside = invaderBullet(300);
      shots.addInvaderBullet(inside);
      shots.addInvaderBullet(invaderBullet(PLAYFIELD_HEIGHT + 1));
      const offered = [];

      shots.resolveInvaderHits((bullet) => {
        offered.push(bullet);
        return false;
      });

      assert.deepEqual(offered, [inside]);
    });

test('clearing the invader bullets mid-pass lets the pass finish', () => {
  const shots = new Shots();
  const first = invaderBullet(100);
  const second = invaderBullet(200);
  const third = invaderBullet(300);
  for (const bullet of [first, second, third]) shots.addInvaderBullet(bullet);
  const offered = [];

  // The first bullet "hits the ship", which clears every invader bullet. The
  // other two still get their turn, then none remain.
  shots.resolveInvaderHits((bullet) => {
    offered.push(bullet);
    if (bullet === first) shots.clearInvaderBullets();
    return bullet === first;
  });
  shots.sweep();

  assert.deepEqual(offered, [first, second, third]);
  assert.deepEqual(shots.getInvaderBullets(), []);
  assert.equal(shots.getInvaderRoom(), 3);
});

test('clear removes every bullet', () => {
  const shots = new Shots();
  shots.addPlayerBullets([playerBullet()]);
  shots.addInvaderBullet(invaderBullet());

  shots.clear();

  assert.deepEqual(shots.getPlayerBullets(), []);
  assert.deepEqual(shots.getInvaderBullets(), []);
});
