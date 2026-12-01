/**
 * @fileoverview The one place that says which key does what. A control is a
 * thing the player can do: steer, fire, press the primary button, pause or
 * mute. Keys, the on-screen buttons and the prompts drawn on the canvas all
 * refer to controls by name and learn the keys and their labels from here.
 * To rebind a key, change it here.
 *
 * Two pieces of hand-written text still spell keys out: the hint line in
 * index.html and the tables in README.md. tests/bindings.test.js checks the
 * buttons in index.html, but not that text, so update it by hand.
 */

/**
 * What the player can do. The values are the names the on-screen buttons give
 * in their `data-control` attribute.
 * @enum {string}
 */
export const Control = {
  LEFT: 'left',
  RIGHT: 'right',
  // Held to fire. Pressing it on the title screen also starts a game.
  FIRE: 'fire',
  // Starts a game, resumes a paused one, or leaves the game over screen. A tap
  // on the screen does the same, so it has no on-screen button.
  PRIMARY: 'primary',
  PAUSE: 'pause',
  MUTE: 'mute',
};

/**
 * @typedef {{
 *   keys: !ReadonlyArray<string>,
 *   label: string,
 * }}
 */
let Binding;

/**
 * The keys that trigger each control, as lowercase KeyboardEvent.key values,
 * and the label the screen shows for them. Labels are drawn with the pixel
 * font, so they must be uppercase and use only the characters it has.
 * @const {!Object<!Control, !Binding>}
 */
const BINDINGS = Object.freeze({
  [Control.LEFT]: {keys: Object.freeze(['arrowleft', 'a']), label: 'ARROWS'},
  // Left and right share a label, since the arrow keys read as one group.
  [Control.RIGHT]: {keys: Object.freeze(['arrowright', 'd']), label: 'ARROWS'},
  [Control.FIRE]: {keys: Object.freeze([' ']), label: 'SPACE'},
  [Control.PRIMARY]: {keys: Object.freeze(['enter']), label: 'ENTER'},
  [Control.PAUSE]: {keys: Object.freeze(['p']), label: 'P'},
  [Control.MUTE]: {keys: Object.freeze(['m']), label: 'M'},
});

/**
 * Which control each bound key triggers.
 * @const {!Map<string, !Control>}
 */
const CONTROL_BY_KEY = new Map();
for (const control of Object.values(Control)) {
  for (const key of BINDINGS[control].keys) {
    CONTROL_BY_KEY.set(key, control);
  }
}

/**
 * @param {string} key Lowercase KeyboardEvent.key value.
 * @return {!Control|undefined} The control the key triggers, if it has one.
 */
export function controlForKey(key) {
  return CONTROL_BY_KEY.get(key);
}

/**
 * @param {!Control} control
 * @return {!ReadonlyArray<string>} The keys that trigger the control.
 */
export function keysFor(control) {
  return BINDINGS[control].keys;
}

/**
 * @param {!Control} control
 * @return {string} What the screen calls the control's key, for prompts.
 */
export function labelFor(control) {
  return BINDINGS[control].label;
}
