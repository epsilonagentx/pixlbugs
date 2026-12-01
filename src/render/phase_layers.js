/**
 * @fileoverview What each phase shows: the one table the renderer reads to
 * decide which layers to draw. The background, the stars and the top bar are
 * drawn in every phase, so they are not in it.
 */

import {Phase} from '../game/game.js';

import {drawGameOver, drawPaused, drawWaveCleared} from './overlays.js';
import {ShipLook} from './playfield.js';

/** @typedef {import('../game/game.js').GameView} GameView */

/**
 * @typedef {{
 *   title: boolean,
 *   playfield: boolean,
 *   ship: !ShipLook,
 *   bottomBar: boolean,
 *   overlay: ?function(!CanvasRenderingContext2D, !GameView): void,
 * }}
 */
let PhaseLayers;

/**
 * What to draw in each phase.
 *
 * - title: the title screen and its points table, instead of the playfield.
 * - playfield: the bunkers, saucer, fleet, bullets and floating scores.
 * - ship: how the playfield shows the ship. It is steady while paused, because
 *   the clock has stopped and a blink would stick on or off, and hidden once
 *   the game is over.
 * - bottomBar: the ground line, the lives and the high score.
 * - overlay: the message drawn over all of it, if any.
 * @const {!Object<!Phase, !PhaseLayers>}
 */
const LAYERS = Object.freeze({
  [Phase.TITLE]: Object.freeze({
    title: true,
    playfield: false,
    ship: ShipLook.HIDDEN,
    bottomBar: false,
    overlay: null,
  }),
  [Phase.PLAYING]: Object.freeze({
    title: false,
    playfield: true,
    ship: ShipLook.NORMAL,
    bottomBar: true,
    overlay: null,
  }),
  [Phase.PAUSED]: Object.freeze({
    title: false,
    playfield: true,
    ship: ShipLook.STEADY,
    bottomBar: true,
    overlay: drawPaused,
  }),
  [Phase.WAVE_CLEARED]: Object.freeze({
    title: false,
    playfield: true,
    ship: ShipLook.NORMAL,
    bottomBar: true,
    overlay: drawWaveCleared,
  }),
  [Phase.GAME_OVER]: Object.freeze({
    title: false,
    playfield: true,
    ship: ShipLook.HIDDEN,
    bottomBar: true,
    overlay: drawGameOver,
  }),
});

/**
 * @param {!Phase} phase
 * @return {!PhaseLayers} What the renderer draws in that phase.
 */
export function layersFor(phase) {
  return LAYERS[phase];
}
