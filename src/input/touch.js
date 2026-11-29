/**
 * @fileoverview Touch input. Tapping the screen starts, resumes or leaves the
 * game, and the on-screen buttons act as the keys that steer, fire, pause and
 * mute, so a phone can play everything a keyboard can.
 */

import {SoundEffects} from '../audio/sound_effects.js';
import {Game, Phase} from '../game/game.js';

import {runCommand} from './controls.js';
import {Keyboard} from './keyboard.js';

/** Class a button has while a finger is on it, for the pressed look. */
const HELD_CLASS = 'held';

/**
 * Does what a tap on the screen means in the game's current phase: starts a
 * game from the title screen, resumes a paused game, and leaves the game over
 * screen. A tap during play does nothing, so a stray touch can't pause.
 * @param {!Game} game
 */
export function tapScreen(game) {
  switch (game.phase) {
    case Phase.TITLE:
      game.start();
      break;
    case Phase.PAUSED:
      game.togglePause();
      break;
    case Phase.GAME_OVER:
      game.showTitle();
      break;
    default:
      // Nothing to do while playing or between waves.
      break;
  }
}

/**
 * Starts listening for touches.
 * @param {!HTMLCanvasElement} canvas The game's canvas; a tap on it is a
 *     screen tap.
 * @param {!Array<!HTMLElement>} buttons The on-screen buttons. Each names the
 *     key it stands in for in its `data-key` attribute.
 * @param {!Game} game The game that commands are sent to.
 * @param {!Keyboard} keyboard Holds the keys the buttons stand in for.
 * @param {!SoundEffects} sounds Unlocked by the first tap.
 */
export function attachTouchControls(canvas, buttons, game, keyboard, sounds) {
  // iOS and Android only let audio start after a finger lifts, not when it
  // goes down, so a screen tap unlocks the sound on pointerup.
  canvas.addEventListener('pointerup', () => {
    sounds.unlock();
    tapScreen(game);
  });

  for (const button of buttons) {
    attachButton(button, game, keyboard, sounds);
  }
}

/**
 * Makes a button press and release the key named in its `data-key`.
 * @param {!HTMLElement} button
 * @param {!Game} game
 * @param {!Keyboard} keyboard
 * @param {!SoundEffects} sounds
 */
function attachButton(button, game, keyboard, sounds) {
  const key = button.dataset.key;

  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    // Keeps the release coming to this button if the finger slides off it.
    button.setPointerCapture(event.pointerId);
    button.classList.add(HELD_CLASS);
    sounds.unlock();
    keyboard.press(key);
    runCommand(key, game, sounds);
  });

  const release = () => {
    button.classList.remove(HELD_CLASS);
    keyboard.release(key);
  };
  button.addEventListener('pointerup', () => {
    sounds.unlock();
    release();
  });
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);

  // A long press would otherwise open the browser's context menu.
  button.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });
}
