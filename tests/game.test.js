/**
 * @fileoverview Unit tests for how the game uses the score store it is given.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {GROUND_Y} from '../src/config.js';
import {Bullet} from '../src/game/bullet.js';
import {Game, Phase} from '../src/game/game.js';
import {Keyboard} from '../src/input/keyboard.js';

import {memoryScores, silentSounds} from './fakes.js';

test('the game starts with the high score it loaded', () => {
  const game = new Game(silentSounds(), () => 0.5, memoryScores(4200));

  assert.equal(game.highScore, 4200);
});

test('game over saves the high score through the store', () => {
  const scores = memoryScores();
  const game = new Game(silentSounds(), () => 0.5, scores);
  game.start();
  game.score = 1200;
  // Lowers the fleet onto the ground, so the next frame is an invasion.
  for (const invader of game.fleet.invaders) invader.y = GROUND_Y;

  game.update(0, new Keyboard());

  assert.equal(game.phase, Phase.GAME_OVER);
  assert.deepEqual(scores.saved, [1200]);
});

test('a player bullet that hits an invader scores it and destroys it', () => {
  const game = new Game(silentSounds(), () => 0.5, memoryScores());
  game.start();
  const target = game.fleet.invaders[0];
  game.shots.addPlayerBullets(
      [new Bullet(target.x + 2, target.y + 2, 2, 6, -700)]);

  game.update(0, new Keyboard());

  assert.equal(game.score, target.points);
  assert.equal(game.fleet.getAlive().includes(target), false);
});

test('holding fire adds a volley only when two bullets fit on screen', () => {
  const game = new Game(silentSounds(), () => 0.5, memoryScores());
  game.start();
  const keyboard = new Keyboard();
  keyboard.press(' ');
  // Bullets at the far left, clear of the fleet and the bunkers.
  const parked = (x) => new Bullet(x, 480, 2, 6, -700);
  game.shots.addPlayerBullets([parked(0), parked(10), parked(20)]);

  game.update(1 / 60, keyboard);
  assert.equal(game.shots.getPlayerBullets().length, 3);

  game.shots.clear();
  game.shots.addPlayerBullets([parked(0), parked(10)]);

  game.update(1 / 60, keyboard);
  assert.equal(game.shots.getPlayerBullets().length, 4);
});

test(
    'an invader bullet that hits the ship costs a life and clears them', () => {
      const game = new Game(silentSounds(), () => 0.5, memoryScores());
      game.start();
      const keyboard = new Keyboard();
      // Runs out the new ship's 1.5 seconds of spawn protection.
      for (let frame = 0; frame < 95; frame++) game.update(0.016, keyboard);
      const ship = game.player;
      game.shots.addInvaderBullet(
          new Bullet(ship.x + 4, ship.y + 2, 4, 10, 170));
      game.shots.addInvaderBullet(new Bullet(0, 300, 4, 10, 170));

      game.update(0.016, keyboard);

      assert.equal(game.lives, 2);
      assert.deepEqual(game.shots.getInvaderBullets(), []);
    });
