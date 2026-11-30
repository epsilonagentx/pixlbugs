/**
 * @fileoverview The bullets in flight, from the ship and from the invaders:
 * how many may be on screen, how they move, which are spent, and when they
 * leave the playfield. The game decides what a bullet hits; this class keeps
 * the bullets.
 */

import {PLAYFIELD_HEIGHT} from '../config.js';

import {Bullet} from './bullet.js';

/** Most player bullets allowed on screen at once. */
const MAX_PLAYER_BULLETS = 4;

/** Most invader bullets allowed on screen at once. */
const MAX_INVADER_BULLETS = 3;

/** Player bullets that fly above this Y position are removed. */
const PLAYER_BULLET_CEILING = 44;

/** Every bullet in flight. */
export class Shots {
  constructor() {
    /** @private {!Array<!Bullet>} */
    this.player_ = [];

    /** @private {!Array<!Bullet>} */
    this.invader_ = [];
  }

  /**
   * For drawing. Do not change the list.
   * @return {!ReadonlyArray<!Bullet>} The ship's bullets in flight.
   */
  getPlayerBullets() {
    return this.player_;
  }

  /**
   * For drawing. Do not change the list.
   * @return {!ReadonlyArray<!Bullet>} The invaders' bullets in flight.
   */
  getInvaderBullets() {
    return this.invader_;
  }

  /** @return {number} How many more player bullets fit on screen. */
  getPlayerRoom() {
    return MAX_PLAYER_BULLETS - this.player_.length;
  }

  /** @return {number} How many more invader bullets fit on screen. */
  getInvaderRoom() {
    return MAX_INVADER_BULLETS - this.invader_.length;
  }

  /** @param {!Array<!Bullet>} bullets Bullets the ship just fired. */
  addPlayerBullets(bullets) {
    this.player_.push(...bullets);
  }

  /** @param {!Bullet} bullet A bullet an invader just dropped. */
  addInvaderBullet(bullet) {
    this.invader_.push(bullet);
  }

  /** @param {number} dt Seconds since the last frame. */
  move(dt) {
    for (const bullet of this.player_) bullet.move(dt);
    for (const bullet of this.invader_) bullet.move(dt);
  }

  /**
   * Offers each of the ship's bullets that is still flying to `strike`. A
   * bullet that `strike` returns true for is spent: later passes skip it and
   * `sweep` removes it.
   * @param {function(!Bullet): boolean} strike Returns whether the bullet hit
   *     something.
   */
  resolvePlayerHits(strike) {
    for (const bullet of [...this.player_]) {
      if (!bullet.spent && strike(bullet)) bullet.spent = true;
    }
  }

  /**
   * Offers each of the invaders' bullets that is still flying, and has not
   * left the bottom of the playfield, to `strike`. A bullet that `strike`
   * returns true for is spent.
   *
   * `strike` may call `clearInvaderBullets`, as the game does when the ship is
   * hit. The pass works on a copy, so the bullets that were in flight when it
   * began all still get their turn.
   * @param {function(!Bullet): boolean} strike Returns whether the bullet hit
   *     something.
   */
  resolveInvaderHits(strike) {
    for (const bullet of [...this.invader_]) {
      if (bullet.spent || bullet.y > PLAYFIELD_HEIGHT) continue;
      if (strike(bullet)) bullet.spent = true;
    }
  }

  /**
   * Removes the bullets that are spent or have left the playfield. Call it at
   * the end of the frame.
   */
  sweep() {
    this.player_ = this.player_.filter(
        (bullet) => !bullet.spent && bullet.y > PLAYER_BULLET_CEILING);
    this.invader_ = this.invader_.filter(
        (bullet) => !bullet.spent && bullet.y < PLAYFIELD_HEIGHT);
  }

  /**
   * Removes every invader bullet, so a new ship does not respawn under fire.
   * Safe to call while `resolveInvaderHits` is running.
   */
  clearInvaderBullets() {
    this.invader_ = [];
  }

  /** Removes every bullet. */
  clear() {
    this.player_ = [];
    this.invader_ = [];
  }
}
