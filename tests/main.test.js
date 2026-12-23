/**
 * @fileoverview Starts the whole game the way the page does, on stand-ins for
 * the browser, and plays its first frames.
 */

import * as assert from 'node:assert/strict';
import {test} from 'node:test';

import {PLAYFIELD_HEIGHT, PLAYFIELD_WIDTH} from '../src/config.js';
import {INVADER_COLUMNS, INVADER_ROWS} from '../src/game/invaders.js';
import {Color} from '../src/render/palette.js';

import {fakeButton, fakeCanvas, fakeEvent, fakeTarget} from './fakes.js';

test('the page starts, plays and pauses', async () => {
  const canvas = fakeCanvas();
  const page = fakeTarget();
  let nextFrame = null;
  Object.assign(globalThis, {
    window: page,
    document: fakeTarget({
      createElement: fakeCanvas,
      getElementById: (id) => id === 'game' ? canvas : null,
      querySelectorAll: () => [fakeButton('fire')],
    }),
    requestAnimationFrame: (callback) => {
      nextFrame = callback;
    },
  });
  let now = performance.now();
  const drawFrame = () => {
    canvas.forget();
    now += 16;
    nextFrame(now);
  };
  const press = (key) => page.fire('keydown', fakeEvent({key}));
  const invaders = INVADER_COLUMNS * INVADER_ROWS;
  const isShade = (rect) => rect.color === Color.SHADE;

  await import('../src/main.js');
  drawFrame();

  assert.equal(canvas.width, PLAYFIELD_WIDTH);
  assert.equal(canvas.height, PLAYFIELD_HEIGHT);
  assert.ok(canvas.images.length > 0, 'the title screen is blank');
  assert.ok(canvas.images.length < invaders, 'the game started by itself');

  press('Enter');
  drawFrame();

  assert.ok(canvas.images.length > invaders, 'the fleet is missing');
  assert.equal(canvas.rects.some(isShade), false);

  press('p');
  drawFrame();

  assert.equal(canvas.rects.some(isShade), true);
});
