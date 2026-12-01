/**
 * @fileoverview Draws a whole frame: background, top bar, then whichever layers
 * the phase shows (see phase_layers.js).
 */

import {PLAYFIELD_HEIGHT, PLAYFIELD_WIDTH} from '../config.js';

import {drawBottomBar, drawTopBar} from './hud.js';
import {Color} from './palette.js';
import {layersFor} from './phase_layers.js';
import {drawPlayfield} from './playfield.js';
import {Sprites} from './sprites.js';
import {createStarfield} from './starfield.js';
import {drawTitleScreen} from './title_screen.js';

/** @typedef {import('../game/game.js').GameView} GameView */

/** Draws the game onto a canvas. */
export class Renderer {
  /** @param {!CanvasRenderingContext2D} context The canvas to draw on. */
  constructor(context) {
    /** @private @const {!CanvasRenderingContext2D} */
    this.context_ = context;

    /** @private @const {!Sprites} */
    this.sprites_ = new Sprites();

    /** @private @const {!HTMLCanvasElement} */
    this.starfield_ = createStarfield(PLAYFIELD_WIDTH, PLAYFIELD_HEIGHT);
  }

  /**
   * Draws one frame.
   * @param {!GameView} game
   * @param {boolean} muted Whether to show the mute indicator.
   */
  render(game, muted) {
    const context = this.context_;
    context.fillStyle = Color.BACKGROUND;
    context.fillRect(0, 0, PLAYFIELD_WIDTH, PLAYFIELD_HEIGHT);
    context.drawImage(this.starfield_, 0, 0);
    drawTopBar(context, game, muted);

    const layers = layersFor(game.phase);
    if (layers.title) drawTitleScreen(context, this.sprites_, game.time);
    if (layers.playfield) {
      drawPlayfield(context, game, this.sprites_, layers.ship);
    }
    if (layers.bottomBar) drawBottomBar(context, game, this.sprites_);
    if (layers.overlay) layers.overlay(context, game);
  }
}
