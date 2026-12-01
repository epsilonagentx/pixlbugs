/**
 * @fileoverview Connects keyboard, focus and visibility events to the game.
 */

import {SoundEffects} from '../audio/sound_effects.js';
import {Game} from '../game/game.js';

import {Control, controlForKey} from './bindings.js';
import {Keyboard} from './keyboard.js';

/** Keys that would scroll the page if the browser handled them. */
const SCROLL_KEYS =
    Object.freeze([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown']);

/**
 * Starts listening for input.
 * @param {!HTMLCanvasElement} canvas The game's canvas; a click unlocks audio.
 * @param {!Game} game The game that commands are sent to.
 * @param {!Keyboard} keyboard Receives every key press and release.
 * @param {!SoundEffects} sounds Unlocked by the first gesture; M mutes it.
 */
export function attachControls(canvas, game, keyboard, sounds) {
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (SCROLL_KEYS.includes(key)) event.preventDefault();
    if (!event.repeat) sounds.unlock();
    keyboard.press(key);
    const control = controlForKey(key);
    if (control && !event.repeat) runCommand(control, game, sounds);
  });

  window.addEventListener('keyup', (event) => {
    keyboard.release(event.key.toLowerCase());
  });

  const releaseAndPause = () => {
    keyboard.releaseAll();
    game.pause();
  };
  window.addEventListener('blur', releaseAndPause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAndPause();
  });

  canvas.addEventListener('pointerdown', () => {
    sounds.unlock();
  });
}

/**
 * Acts on a control that triggers a one-off command rather than being held.
 * The on-screen buttons call this too, for the controls they stand in for.
 * @param {!Control} control The control that was pressed.
 * @param {!Game} game
 * @param {!SoundEffects} sounds
 */
export function runCommand(control, game, sounds) {
  switch (control) {
    case Control.PRIMARY:
      game.primaryAction();
      break;
    case Control.FIRE:
      game.pressFire();
      break;
    case Control.PAUSE:
      game.togglePause();
      break;
    case Control.MUTE:
      sounds.toggleMute();
      break;
    default:
      // Steering only matters while held; see Keyboard.
      break;
  }
}
