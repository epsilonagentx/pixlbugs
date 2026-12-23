/**
 * @fileoverview Draws every screen of the game onto a stand-in canvas and
 * checks that it shows what it should. How it looks still takes a person.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {PLAYFIELD_HEIGHT, PLAYFIELD_WIDTH} from '../src/config.js';
import {Bullet} from '../src/game/bullet.js';
import {Game, Phase} from '../src/game/game.js';
import {ScorePopup} from '../src/game/score_popup.js';
import {Ufo} from '../src/game/ufo.js';
import {Color} from '../src/render/palette.js';
import {Renderer} from '../src/render/renderer.js';

import {fakeCanvas, memoryScores, silentSounds} from './fakes.js';
import {clearWave, hitShip, loseAllLives, waitOutProtection} from './scenarios.js';

// The renderer paints its sprites and stars onto canvases it creates itself.
globalThis.document = /** @type {?} */ ({createElement: fakeCanvas});

/** Images on the title screen: the stars, three invaders and the saucer. */
const TITLE_IMAGES = 5;

/**
 * How to reach each phase from the title screen, and the headline it shows,
 * told apart by its color and by the size of its font pixels.
 */
const SCREENS = Object.freeze({
  [Phase.TITLE]: {reach: () => {}, color: Color.WHITE, scale: 6},
  [Phase.PLAYING]: {reach: (game) => game.start(), color: null, scale: 0},
  [Phase.PAUSED]: {
    reach: (game) => {
      game.start();
      game.pause();
    },
    color: Color.WHITE,
    scale: 5,
  },
  [Phase.WAVE_CLEARED]: {
    reach: (game) => {
      game.start();
      clearWave(game);
    },
    color: Color.GREEN,
    scale: 4,
  },
  [Phase.GAME_OVER]: {
    reach: (game) => {
      game.start();
      loseAllLives(game);
    },
    color: Color.RED,
    scale: 4,
  },
});

/** @return {!Game} A game on the title screen. */
function newGame() {
  return new Game(silentSounds(), () => 0.5, memoryScores());
}

/**
 * @param {!Game} game
 * @param {boolean=} muted
 * @return {?} The stand-in canvas with one frame of the game drawn on it.
 */
function draw(game, muted = false) {
  const canvas = fakeCanvas();
  new Renderer(canvas.getContext('2d')).render(game, muted);
  return canvas;
}

for (const phase of Object.values(Phase)) {
  test(`the ${phase} screen draws its headline inside the canvas`, () => {
    const {reach, color, scale} = SCREENS[phase];
    const game = newGame();
    reach(game);
    assert.equal(game.phase, phase);

    const {rects} = draw(game);

    if (color) {
      assert.ok(
          rects.some((rect) => rect.color === color && rect.width === scale),
          'the headline is missing');
    }
    for (const {x, y, width, height} of rects) {
      assert.ok(
          x >= 0 && y >= 0 && x + width <= PLAYFIELD_WIDTH &&
              y + height <= PLAYFIELD_HEIGHT,
          `drew outside the canvas at ${x}, ${y}`);
    }
  });
}

test('the title screen shows the stars and what each target looks like', () => {
  assert.equal(draw(newGame()).images.length, TITLE_IMAGES);
});

test('the playfield shows everything on it', () => {
  const game = newGame();
  game.start();
  waitOutProtection(game);
  game.ufoSpawner.ufo = new Ufo(true);
  game.playerBullets = [new Bullet(100, 300, 6, 24, -700)];
  game.invaderBullets = [new Bullet(200, 300, 12, 18, 170)];
  game.popups = [new ScorePopup(300, 300, 30, 1)];

  const {images, rects} = draw(game);

  // The stars, the fleet, the ship, the saucer, two bullets and the lives.
  assert.equal(
      images.length, 1 + game.fleet.invaders.length + 1 + 1 + 2 + game.lives);
  assert.ok(rects.some((rect) => rect.color === Color.GOLD), 'no popup');
});

test('a ship that was hit is drawn as an explosion', () => {
  const game = newGame();
  game.start();
  waitOutProtection(game);
  assert.equal(draw(game).strokes, 0);

  hitShip(game);

  assert.ok(draw(game).strokes > 0);
});

test('the top bar says when the sound is off', () => {
  const game = newGame();
  game.start();
  const isDim = (rect) => rect.color === Color.DIM;

  assert.equal(draw(game, false).rects.some(isDim), false);
  assert.equal(draw(game, true).rects.some(isDim), true);
});
