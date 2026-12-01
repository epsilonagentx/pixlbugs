/**
 * @fileoverview Unit tests for what a bullet hits: the saucer, an invader, a
 * bunker or the ship, which of them wins when a bullet touches more than one,
 * and when a bullet is used up or leaves the field. Bullets are placed on their
 * targets and the game runs a frame that lasts no time, so nothing moves but
 * the hit.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {PLAYFIELD_HEIGHT} from '../src/config.js';
import {Bullet} from '../src/game/bullet.js';
import {Game} from '../src/game/game.js';
import {INVADER_WIDTH} from '../src/game/invaders.js';
import {Ufo} from '../src/game/ufo.js';
import {Keyboard} from '../src/input/keyboard.js';

import {memoryScores, recordingSounds} from './fakes.js';
import {hitShip, waitOutProtection} from './scenarios.js';

/** Nothing held: no steering and no fire. */
const keyboard = new Keyboard();

/**
 * @param {function(): number=} random The game's random source. At 0.5 a
 *     saucer is worth 150 points and every cell a blast reaches breaks.
 * @return {{game: !Game, sounds: ?}} A game in play, and what its sounds were
 *     asked to do.
 */
function createGame(random = () => 0.5) {
  const sounds = recordingSounds();
  const game = new Game(sounds.sounds, random, memoryScores());
  game.start();
  return {game, sounds};
}

/**
 * Plays a frame that lasts no time, so no bullet moves.
 * @param {!Game} game
 */
function runFrame(game) {
  game.update(0, keyboard);
}

/**
 * @param {number} x Left edge.
 * @param {number} y Top edge.
 * @param {number=} height
 * @return {!Bullet} A player bullet.
 */
function playerBullet(x, y, height = 6) {
  return new Bullet(x, y, 2, height, -700);
}

/**
 * @param {number} x Left edge.
 * @param {number} y Top edge.
 * @param {number=} height
 * @return {!Bullet} An invader bullet.
 */
function invaderBullet(x, y, height = 6) {
  return new Bullet(x, y, 2, height, 100);
}

/**
 * @param {!Game} game
 * @return {!Ufo} A saucer in the middle of the sky.
 */
function placeSaucer(game) {
  const ufo = new Ufo(true);
  ufo.x = 300;
  game.ufoSpawner.ufo = ufo;
  return ufo;
}

/**
 * @param {{cells: !Array<!Array<boolean>>}} bunker
 * @return {number} How many cells of the bunker are still standing.
 */
function standingCells(bunker) {
  return bunker.cells.flat().filter(Boolean).length;
}

/**
 * Lets the ship's spawn protection run out and drops what the wait put in
 * flight, so a test starts with a vulnerable ship and no bullets.
 * @param {!Game} game
 */
function readyShip(game) {
  waitOutProtection(game);
  game.playerBullets = [];
  game.invaderBullets = [];
}

test('a bullet that hits the saucer scores it and takes it down', () => {
  const {game, sounds} = createGame();
  const ufo = placeSaucer(game);
  game.playerBullets.push(playerBullet(ufo.x + 4, ufo.y + 4));

  runFrame(game);

  assert.equal(game.score, 150);
  assert.equal(game.ufoSpawner.ufo, null);
  assert.deepEqual(game.popups.map((popup) => popup.text), ['150']);
  assert.equal(sounds.count('ufoHit'), 1);
  assert.deepEqual(game.playerBullets, []);
});

test('the saucer is worth what the draw picks', () => {
  for (const [draw, points] of [[0, 50], [0.99, 300]]) {
    const {game} = createGame(() => draw);
    const ufo = placeSaucer(game);
    game.playerBullets.push(playerBullet(ufo.x + 4, ufo.y + 4));

    runFrame(game);

    assert.equal(game.score, points, `draw ${draw}`);
  }
});

test('only one bullet can take the saucer', () => {
  const {game, sounds} = createGame();
  const ufo = placeSaucer(game);
  const first = playerBullet(ufo.x + 4, ufo.y + 4);
  const second = playerBullet(ufo.x + 10, ufo.y + 4);
  game.playerBullets.push(first, second);

  runFrame(game);

  assert.equal(game.score, 150);
  assert.equal(game.popups.length, 1);
  assert.equal(sounds.count('ufoHit'), 1);
  assert.equal(game.playerBullets.length, 1);
  assert.equal(game.playerBullets[0], second);
});

test('a bullet that misses the saucer leaves it flying', () => {
  const {game, sounds} = createGame();
  const ufo = placeSaucer(game);
  const target = game.fleet.invaders[0];
  const bullet = playerBullet(target.x + 2, target.y + 2);
  assert.equal(
      ufo.overlaps(bullet.x, bullet.y, bullet.width, bullet.height), false);
  game.playerBullets.push(bullet);

  runFrame(game);

  assert.equal(game.ufoSpawner.ufo, ufo);
  assert.equal(sounds.count('ufoHit'), 0);
  assert.equal(target.alive, false);
  assert.equal(game.score, target.points);
});

test('a bullet that hits an invader scores it and is used up', () => {
  const {game, sounds} = createGame();
  const target = game.fleet.invaders[0];
  game.playerBullets.push(playerBullet(target.x + 2, target.y + 2));

  runFrame(game);

  assert.equal(game.score, target.points);
  assert.equal(target.alive, false);
  assert.deepEqual(game.popups.map((popup) => popup.text), [
    String(target.points),
  ]);
  assert.equal(sounds.count('invaderKilled'), 1);
  assert.deepEqual(game.playerBullets, []);
});

test('a bullet that touches two invaders destroys only one', () => {
  const {game, sounds} = createGame();
  const [first, second] = game.fleet.invaders;
  const width = second.x + INVADER_WIDTH - first.x;
  const bullet = new Bullet(first.x, first.y + 2, width, 6, -700);
  assert.ok(first.overlaps(bullet.x, bullet.y, bullet.width, bullet.height));
  assert.ok(second.overlaps(bullet.x, bullet.y, bullet.width, bullet.height));
  game.playerBullets.push(bullet);

  runFrame(game);

  assert.equal(first.alive, false);
  assert.equal(second.alive, true);
  assert.equal(game.score, first.points);
  assert.equal(sounds.count('invaderKilled'), 1);
});

test('two bullets in one frame destroy two invaders', () => {
  const {game} = createGame();
  const [first, second] = game.fleet.invaders;
  game.playerBullets.push(
      playerBullet(first.x + 2, first.y + 2),
      playerBullet(second.x + 2, second.y + 2));

  runFrame(game);

  assert.equal(first.alive, false);
  assert.equal(second.alive, false);
  assert.equal(game.score, first.points + second.points);
  assert.deepEqual(game.playerBullets, []);
});

test('a bullet that touches the saucer and an invader hits the saucer', () => {
  const {game} = createGame();
  const target = game.fleet.invaders[0];
  const ufo = placeSaucer(game);
  ufo.x = target.x - 2;
  const bullet = playerBullet(target.x + 2, ufo.y + 4, target.y + 10 - ufo.y);
  assert.ok(ufo.overlaps(bullet.x, bullet.y, bullet.width, bullet.height));
  assert.ok(target.overlaps(bullet.x, bullet.y, bullet.width, bullet.height));
  game.playerBullets.push(bullet);

  runFrame(game);

  assert.equal(game.score, 150);
  assert.equal(game.fleet.getAlive().length, game.fleet.invaders.length);
  assert.deepEqual(game.playerBullets, []);
});

test('a bullet that touches an invader and a bunker hits the invader', () => {
  const {game} = createGame();
  const bunker = game.bunkers[0];
  const target = game.fleet.getAlive().find(
      (invader) => invader.x < bunker.x + bunker.width &&
          invader.x + INVADER_WIDTH > bunker.x);
  assert.ok(target, 'an invader above the bunker');
  const x = Math.max(target.x, bunker.x) + 4;
  const bullet = playerBullet(x, target.y, bunker.y + 20 - target.y);
  assert.ok(target.overlaps(bullet.x, bullet.y, bullet.width, bullet.height));
  assert.ok(bunker.overlaps(bullet.x, bullet.y, bullet.width, bullet.height));
  const before = standingCells(bunker);
  game.playerBullets.push(bullet);

  runFrame(game);

  assert.equal(target.alive, false);
  assert.equal(standingCells(bunker), before);
  assert.deepEqual(game.playerBullets, []);
});

/**
 * @param {{cells: !Array<!Array<boolean>>}} bunker
 * @return {!Array<!Array<boolean>>} A copy of which cells are standing.
 */
function copyCells(bunker) {
  return bunker.cells.map((row) => [...row]);
}

/**
 * Checks that a bunker lost the cell at `row` and `column` and its four
 * neighbours, which were all standing, and nothing else.
 * @param {{cells: !Array<!Array<boolean>>}} bunker
 * @param {!Array<!Array<boolean>>} before
 * @param {number} row
 * @param {number} column
 */
function assertBlastAt(bunker, before, row, column) {
  const blast = [
    [row, column],
    [row - 1, column],
    [row + 1, column],
    [row, column - 1],
    [row, column + 1],
  ];
  for (const [r, c] of blast) {
    assert.equal(before[r][c], true, `cell ${r},${c} stood before`);
    assert.equal(bunker.cells[r][c], false, `cell ${r},${c} was blasted`);
  }
  const lost = before.flat().filter(Boolean).length - standingCells(bunker);
  assert.equal(lost, blast.length);
}

test('a player bullet stops at a bunker and blasts a hole at its tip', () => {
  const {game} = createGame();
  const bunker = game.bunkers[1];
  const before = copyCells(bunker);
  // The tip is the top of the bullet, at row 4 and column 12 of the bunker.
  game.playerBullets.push(playerBullet(bunker.x + 34, bunker.y + 12));

  runFrame(game);

  assertBlastAt(bunker, before, 4, 12);
  assert.deepEqual(game.playerBullets, []);
  assert.equal(game.score, 0);
});

test('an invader bullet stops at a bunker and blasts a hole at its tip', () => {
  const {game} = createGame();
  const bunker = game.bunkers[2];
  const before = copyCells(bunker);
  // The tip is the bottom of the bullet, at row 4 and column 12 of the bunker.
  game.invaderBullets.push(invaderBullet(bunker.x + 34, bunker.y + 6));

  runFrame(game);

  assertBlastAt(bunker, before, 4, 12);
  assert.deepEqual(game.invaderBullets, []);
  assert.equal(game.lives, 3);
});

test('an invader bullet that hits the ship takes a life', () => {
  const {game, sounds} = createGame();
  readyShip(game);
  const bullet = invaderBullet(game.player.x + 2, game.player.y + 2);
  game.invaderBullets.push(bullet);

  runFrame(game);

  assert.equal(game.lives, 2);
  assert.equal(game.player.isExploding(), true);
  assert.equal(sounds.count('explosion'), 1);
  assert.equal(bullet.spent, true);
  assert.deepEqual(game.invaderBullets, []);
});

test('a bullet cannot hurt a ship that is still protected', () => {
  const {game, sounds} = createGame();
  assert.equal(game.player.isProtected(), true);
  const bullet = invaderBullet(game.player.x + 2, game.player.y + 2);
  game.invaderBullets.push(bullet);

  runFrame(game);

  assert.equal(game.lives, 3);
  assert.equal(sounds.count('explosion'), 0);
  assert.deepEqual(game.invaderBullets, [bullet]);
});

test('a ship that is already blowing up cannot lose another life', () => {
  const {game, sounds} = createGame();
  readyShip(game);
  hitShip(game);
  const bullet = invaderBullet(game.player.x + 2, game.player.y + 2);
  game.invaderBullets.push(bullet);

  runFrame(game);

  assert.equal(game.lives, 2);
  assert.equal(sounds.count('explosion'), 1);
  assert.deepEqual(game.invaderBullets, [bullet]);
});

test('a bunker shields the ship from a bullet that touches both', () => {
  const {game, sounds} = createGame();
  readyShip(game);
  const bunker = game.bunkers[0];
  // In play the ship sits below the bunkers and a bullet cannot touch both, so
  // the test lifts the ship up under the bunker.
  game.player.x = bunker.x + 20;
  game.player.y = bunker.y + 4;
  const bullet = invaderBullet(bunker.x + bunker.width / 2, bunker.y + 4);
  assert.ok(bunker.overlaps(bullet.x, bullet.y, bullet.width, bullet.height));
  assert.ok(
      game.player.overlaps(bullet.x, bullet.y, bullet.width, bullet.height));
  const before = standingCells(bunker);
  game.invaderBullets.push(bullet);

  runFrame(game);

  assert.equal(game.lives, 3);
  assert.equal(sounds.count('explosion'), 0);
  assert.ok(standingCells(bunker) < before, 'the bunker took the hit');
  assert.deepEqual(game.invaderBullets, []);
});

test(
    'when the ship dies, a later bullet that frame still chips a bunker',
    () => {
      const {game} = createGame();
      readyShip(game);
      const bunker = game.bunkers[0];
      const before = standingCells(bunker);
      game.invaderBullets.push(
          invaderBullet(game.player.x + 2, game.player.y + 2),
          invaderBullet(bunker.x + bunker.width / 2, bunker.y + 4));

      runFrame(game);

      assert.equal(game.lives, 2);
      assert.ok(
          standingCells(bunker) < before, 'the later bullet hit the bunker');
      assert.deepEqual(game.invaderBullets, []);
    });

test('a player bullet that is already used up hits nothing', () => {
  const {game} = createGame();
  const target = game.fleet.invaders[0];
  const bullet = playerBullet(target.x + 2, target.y + 2);
  bullet.spent = true;
  game.playerBullets.push(bullet);

  runFrame(game);

  assert.equal(target.alive, true);
  assert.equal(game.score, 0);
  assert.deepEqual(game.playerBullets, []);
});

test('an invader bullet that is already used up hits nothing', () => {
  const {game, sounds} = createGame();
  readyShip(game);
  const bullet = invaderBullet(game.player.x + 2, game.player.y + 2);
  bullet.spent = true;
  game.invaderBullets.push(bullet);

  runFrame(game);

  assert.equal(game.lives, 3);
  assert.equal(sounds.count('explosion'), 0);
  assert.deepEqual(game.invaderBullets, []);
});

test('an invader bullet that misses the ship flies on', () => {
  const {game, sounds} = createGame();
  readyShip(game);
  const bullet =
      invaderBullet(game.player.x + game.player.width + 10, game.player.y);
  game.invaderBullets.push(bullet);

  runFrame(game);

  assert.equal(game.lives, 3);
  assert.equal(sounds.count('explosion'), 0);
  assert.deepEqual(game.invaderBullets, [bullet]);
});

test('a bullet that flies off the field is removed', () => {
  const {game} = createGame();
  const stays = playerBullet(5, 300);
  const above = playerBullet(5, 30);
  game.playerBullets.push(stays, above);
  const keeps = invaderBullet(5, 300);
  const below = invaderBullet(5, PLAYFIELD_HEIGHT + 20);
  game.invaderBullets.push(keeps, below);

  runFrame(game);

  assert.deepEqual(game.playerBullets, [stays]);
  assert.deepEqual(game.invaderBullets, [keeps]);
});
