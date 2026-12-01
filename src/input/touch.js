/**
 * @fileoverview Touch input. Tapping the screen starts, resumes or leaves the
 * game, and the on-screen buttons act as the controls that steer, fire, pause
 * and mute, so a phone can play everything a keyboard can.
 */

import {SoundEffects} from '../audio/sound_effects.js';
import {Game} from '../game/game.js';

import {Control} from './bindings.js';
import {runCommand} from './controls.js';
import {Keyboard} from './keyboard.js';

/** Class a button has while a finger is on it, for the pressed look. */
const HELD_CLASS = 'held';

/**
 * Starts listening for touches.
 * @param {!HTMLCanvasElement} canvas The game's canvas; a tap on it is a
 *     screen tap.
 * @param {!Array<!HTMLElement>} buttons The on-screen buttons. Each names the
 *     control it stands in for in its `data-control` attribute.
 * @param {!Game} game The game that commands are sent to.
 * @param {!Keyboard} keyboard Holds the controls the buttons stand in for.
 * @param {!SoundEffects} sounds Unlocked by the first tap.
 */
export function attachTouchControls(canvas, buttons, game, keyboard, sounds) {
  // iOS and Android only let audio start after a finger lifts, not when it
  // goes down, so a screen tap unlocks the sound on pointerup.
  canvas.addEventListener('pointerup', () => {
    sounds.unlock();
    game.primaryAction();
  });

  for (const button of buttons) {
    attachButton(button, game, keyboard, sounds);
  }
}

/**
 * Makes a button press and release the control named in its `data-control`.
 * Throws if the name is not a control, so a typo in the page shows up at
 * startup instead of as a button that does nothing.
 * @param {!HTMLElement} button
 * @param {!Game} game
 * @param {!Keyboard} keyboard
 * @param {!SoundEffects} sounds
 */
function attachButton(button, game, keyboard, sounds) {
  const control = button.dataset.control;
  if (!Object.values(Control).includes(control)) {
    throw new Error(`Button names an unknown control: "${control}"`);
  }

  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    // Keeps the release coming to this button if the finger slides off it.
    button.setPointerCapture(event.pointerId);
    button.classList.add(HELD_CLASS);
    sounds.unlock();
    keyboard.holdControl(control);
    runCommand(control, game, sounds);
  });

  const release = () => {
    button.classList.remove(HELD_CLASS);
    keyboard.releaseControl(control);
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
