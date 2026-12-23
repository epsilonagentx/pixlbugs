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

import {memoryScores, recordingSounds, silentSounds} from './fakes.js';
import {clearWave, hitShip, waitOutProtection} from './scenarios.js';

const keyboard = new Keyboard();

/** @return {!Game} A game that has just started wave 1. */
function startedGame() {
  const game = new Game(silentSounds(), () => 0.5, memoryScores());
  game.start();
  return game;
}

test('the phase cannot be assigned from outside the game', () => {
  const game = startedGame();

  assert.throws(() => {
    game.phase = Phase.GAME_OVER;
  }, TypeError);

  assert.equal(game.phase, Phase.PLAYING);
});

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

test('losing the last ship beats clearing the wave with its last shot', () => {
  const recording = recordingSounds();
  const game = new Game(recording.sounds, () => 0.5, memoryScores());
  game.start();
  waitOutProtection(game);
  game.lives = 1;
  hitShip(game);
  const beats = recording.count('march');

  clearWave(game);  // A shot already in flight takes the last invader.

  assert.equal(game.fleet.getAlive().length, 0);
  assert.equal(game.phase, Phase.PLAYING);
  assert.equal(game.player.isExploding(), true);

  for (let i = 0; i < 20; i++) game.update(0.1, keyboard);

  assert.equal(game.phase, Phase.GAME_OVER);
  assert.equal(game.gameOverMessage, 'GAME OVER');
  assert.equal(game.wave, 1);
  assert.equal(recording.count('waveCleared'), 0);
  // No invader is left to march, so the march must fall silent too.
  assert.equal(recording.count('march'), beats);
});

test('a wave cleared while the ship explodes counts if lives are left', () => {
  const game = startedGame();
  waitOutProtection(game);
  game.lives = 2;
  hitShip(game);

  clearWave(game);

  assert.equal(game.phase, Phase.WAVE_CLEARED);
  assert.equal(game.lives, 1);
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

test('an explosion plays out through the wave-cleared banner', () => {
  const game = startedGame();
  waitOutProtection(game);
  hitShip(game);
  clearWave(game);
  assert.equal(game.phase, Phase.WAVE_CLEARED);
  const age = game.player.getExplosionAge();

  game.update(0.5, keyboard);

  assert.ok(game.player.getExplosionAge() > age);

  game.update(1.5, keyboard);  // The explosion runs out before the banner.

  assert.equal(game.phase, Phase.WAVE_CLEARED);
  assert.equal(game.player.isExploding(), false);
  assert.equal(game.lives, 2);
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
