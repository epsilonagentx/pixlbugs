/**
 * @fileoverview Tracks which keys and on-screen buttons are held down, and
 * answers which controls that makes held.
 */

import {Control, keysFor} from './bindings.js';

/** The keys and buttons currently held down. */
export class Keyboard {
  constructor() {
    /**
     * Held keys, as lowercase KeyboardEvent.key values.
     * @private @const {!Set<string>}
     */
    this.held_ = new Set();

    /**
     * Controls held by an on-screen button instead of by a key.
     * @private @const {!Set<!Control>}
     */
    this.heldControls_ = new Set();
  }

  /** @param {string} key Lowercase key that went down. */
  press(key) {
    this.held_.add(key);
  }

  /** @param {string} key Lowercase key that came up. */
  release(key) {
    this.held_.delete(key);
  }

  /** @param {!Control} control A control an on-screen button now holds. */
  holdControl(control) {
    this.heldControls_.add(control);
  }

  /** @param {!Control} control A control an on-screen button let go of. */
  releaseControl(control) {
    this.heldControls_.delete(control);
  }

  /**
   * Forgets every held key and button. Call this when the page loses focus,
   * because the key-up events will go elsewhere.
   */
  releaseAll() {
    this.held_.clear();
    this.heldControls_.clear();
  }

  /**
   * @param {!Control} control
   * @return {boolean} Whether a key bound to the control, or a button for it,
   *     is held.
   */
  isHeld(control) {
    return this.heldControls_.has(control) ||
        keysFor(control).some((key) => this.held_.has(key));
  }
}
