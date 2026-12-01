/**
 * @fileoverview Unit tests for what advances and what freezes in each phase,
 * driven through Game.update with real frame times.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {GROUND_Y} from '../src/config.js';
import {Bullet} from '../src/game/bullet.js';
import {Game, Phase} from '../src/game/game.js';
import {INVADER_COLUMNS, INVADER_ROWS} from '../src/game/invaders.js';
import {ScorePopup} from '../src/game/score_popup.js';
import {Ufo} from '../src/game/ufo.js';
import {Keyboard} from '../src/input/keyboard.js';

import {memoryScores, silentSounds} from './fakes.js';

const keyboard = new Keyboard();

/** @return {!Game} A game that has just started wave 1. */
function startedGame() {
  const game = new Game(silentSounds(), () => 0.5, memoryScores());
  game.start();
  return game;
}

/** Runs frames until the ship's spawn protection runs out. */
function waitOutProtection(game) {
  while (game.player.isProtected()) game.update(0.1, keyboard);
}

/** Lands an invader bullet on the ship and runs one frame. */
function hitShip(game) {
  game.invaderBullets.push(
      new Bullet(game.player.x + 2, game.player.y + 2, 2, 6, 100));
  game.update(0, keyboard);
}

/**
 * Destroys every invader but one, then shoots that one, leaving the game in
 * the wave-cleared banner with the destroyed invader's popup still showing.
 */
function clearWave(game) {
  for (const invader of game.fleet.getAlive().slice(1)) {
    invader.alive = false;
  }
  const last = game.fleet.getAlive()[0];
  game.playerBullets.push(new Bullet(last.x + 2, last.y + 2, 2, 6, -700));
  game.update(0, keyboard);
  game.update(0.1, keyboard);
}

test('pausing freezes the clock, the fleet and the bullets', () => {
  const game = startedGame();
  game.update(0.5, keyboard);
  assert.equal(game.time, 0.5);
  const invader = game.fleet.invaders[0];
  const x = invader.x;
  const bullet = new Bullet(100, 300, 2, 6, -700);
  game.playerBullets.push(bullet);

  game.pause();
  game.update(1, keyboard);

  assert.equal(game.phase, Phase.PAUSED);
  assert.equal(game.time, 0.5);
  assert.equal(invader.x, x);
  assert.equal(bullet.y, 300);

  game.togglePause();
  game.update(0.5, keyboard);

  assert.equal(game.time, 1);
  assert.ok(invader.x > x);
  assert.ok(bullet.y < 300);
});

test('pausing does not use up spawn protection', () => {
  const game = startedGame();

  game.pause();
  game.update(10, keyboard);
  game.togglePause();

  assert.equal(game.player.isProtected(), true);
  game.update(1.5, keyboard);
  assert.equal(game.player.isProtected(), false);
});

test('a ship under spawn protection is not hit', () => {
  const game = startedGame();

  hitShip(game);

  assert.equal(game.player.isExploding(), false);
  assert.equal(game.lives, 3);
});

test('a hit costs a life; the explosion freezes, then respawns', () => {
  const game = startedGame();
  waitOutProtection(game);

  hitShip(game);

  assert.equal(game.player.isExploding(), true);
  assert.equal(game.lives, 2);

  game.update(0.5, keyboard);
  const age = game.player.getExplosionAge();
  game.pause();
  game.update(1, keyboard);
  assert.equal(game.player.getExplosionAge(), age);

  game.togglePause();
  game.update(2, keyboard);  // The explosion runs out.

  assert.equal(game.phase, Phase.PLAYING);
  assert.equal(game.player.isExploding(), false);
  assert.equal(game.player.isProtected(), true);
  assert.equal(game.lives, 2);
});

test('game over clears what is in flight, and the clock keeps running', () => {
  const game = startedGame();
  waitOutProtection(game);
  game.lives = 1;
  hitShip(game);
  game.playerBullets.push(new Bullet(5, 300, 2, 6, -700));
  game.popups.push(new ScorePopup(100, 100, 30, 5));

  game.update(2, keyboard);  // The explosion runs out with no lives left.

  assert.equal(game.phase, Phase.GAME_OVER);
  assert.deepEqual(game.playerBullets, []);
  assert.deepEqual(game.invaderBullets, []);
  assert.deepEqual(game.popups, []);

  const time = game.time;
  game.update(1, keyboard);
  assert.equal(game.time, time + 1);
});

test('game over takes the saucer off the screen', () => {
  const game = startedGame();
  waitOutProtection(game);
  game.ufoSpawner.ufo = new Ufo(true);
  game.lives = 1;

  hitShip(game);
  game.update(2, keyboard);

  assert.equal(game.phase, Phase.GAME_OVER);
  assert.equal(game.ufoSpawner.ufo, null);
});

test('an invasion takes the saucer off the screen too', () => {
  const game = startedGame();
  game.ufoSpawner.ufo = new Ufo(true);
  for (const invader of game.fleet.invaders) invader.y = GROUND_Y;

  game.update(0, keyboard);

  assert.equal(game.phase, Phase.GAME_OVER);
  assert.equal(game.ufoSpawner.ufo, null);
});

test('an invasion ends the game on the next frame', () => {
  const game = startedGame();
  for (const invader of game.fleet.invaders) invader.y = GROUND_Y;

  game.update(0, keyboard);

  assert.equal(game.phase, Phase.GAME_OVER);
  assert.equal(game.gameOverMessage, 'INVASION!');
});

test('popups keep floating through the wave-cleared banner', () => {
  const game = startedGame();
  clearWave(game);
  assert.equal(game.phase, Phase.WAVE_CLEARED);
  assert.equal(game.popups.length, 1);
  const popup = game.popups[0];
  const before = popup.getProgress();

  game.update(0.2, keyboard);

  assert.equal(game.phase, Phase.WAVE_CLEARED);
  assert.ok(popup.getProgress() > before);
  assert.ok(game.popups.includes(popup));
});

test('the next wave starts after the banner and clears popups', () => {
  const game = startedGame();
  clearWave(game);
  game.popups.push(new ScorePopup(100, 100, 50, 10));

  game.update(1, keyboard);
  assert.equal(game.phase, Phase.WAVE_CLEARED);

  game.update(2, keyboard);

  assert.equal(game.phase, Phase.PLAYING);
  assert.equal(game.wave, 2);
  assert.equal(game.fleet.getAlive().length, INVADER_COLUMNS * INVADER_ROWS);
  assert.equal(game.player.isProtected(), true);
  assert.deepEqual(game.popups, []);
});
