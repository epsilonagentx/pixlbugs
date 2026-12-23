/**
 * @fileoverview The rules of the game: phases, score, lives and waves, and
 * how the ship, the fleet, the bunkers, the bullets and the saucer interact.
 */

import {SoundEffects} from '../audio/sound_effects.js';
import {GROUND_Y, PLAYFIELD_HEIGHT} from '../config.js';
import {Control} from '../input/bindings.js';
import {Keyboard} from '../input/keyboard.js';

import {Bullet} from './bullet.js';
import {Bunker, createBunkers} from './bunkers.js';
import {Fleet, INVADER_HEIGHT, INVADER_WIDTH} from './invaders.js';
import {Player} from './player.js';
import {ScorePopup} from './score_popup.js';
import {pickUfoPoints, UfoSpawner} from './ufo.js';

/**
 * Phases of the game.
 * @enum {string}
 */
export const Phase = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  WAVE_CLEARED: 'wave-cleared',
  GAME_OVER: 'game-over',
};

/**
 * What the drawing code may read from a Game. Every field is read-only and
 * the lists cannot be changed, so a render function cannot alter the game by
 * mistake: the type check fails. A Game is assignable to it, so renaming a
 * field breaks the build instead of leaving the view out of date. The objects
 * inside (the ship, the fleet, the saucer's spawner) are the real ones.
 * @typedef {Readonly<{
 *   phase: !Phase,
 *   score: number,
 *   highScore: number,
 *   lives: number,
 *   wave: number,
 *   time: number,
 *   gameOverMessage: string,
 *   player: !Player,
 *   fleet: !Fleet,
 *   bunkers: !ReadonlyArray<!Bunker>,
 *   playerBullets: !ReadonlyArray<!Bullet>,
 *   invaderBullets: !ReadonlyArray<!Bullet>,
 *   popups: !ReadonlyArray<!ScorePopup>,
 *   ufoSpawner: !UfoSpawner,
 * }>} GameView
 */

/** Lives at the start of a game. */
const STARTING_LIVES = 3;

/** Seconds the "wave cleared" banner shows before the next wave. */
const WAVE_CLEARED_TIME = 2.2;

/** Y position of the fleet's top row at the start of a wave. */
const FLEET_TOP = 128;

/** Y position of the bunkers' top edges. */
const BUNKER_TOP = 432;

/** X position of each bunker's left edge. */
const BUNKER_LEFTS = Object.freeze([130, 288, 446, 604]);

/** Radius of the hole a bullet blasts in a bunker, in cells. */
const BUNKER_BLAST_RADIUS = 1;

/** Player bullets that fly above this Y position are removed. */
const PLAYER_BULLET_CEILING = 44;

/** Seconds the score for an invader floats on screen. */
const INVADER_POPUP_TIME = 0.9;

/** Seconds the score for the saucer floats on screen. */
const UFO_POPUP_TIME = 1;

/** The game state and the rules that advance it each frame. */
export class Game {
  /**
   * @param {!SoundEffects} sounds Plays the sound for each game event.
   * @param {function(): number} random Returns a number in [0, 1). The source
   *     of every random choice the game makes.
   * @param {{load: function(): number, save: function(number): void}} scores
   *     Loads the saved high score and saves it when a game ends.
   */
  constructor(sounds, random, scores) {
    /** @private @const {!SoundEffects} */
    this.sounds_ = sounds;

    /** @private @const {function(): number} */
    this.random_ = random;

    /**
     * @private @const {{
     *   load: function(): number,
     *   save: function(number): void,
     * }}
     */
    this.scores_ = scores;

    /**
     * Which screen the game is on. Read through `phase`; only Game's own
     * methods move it.
     * @private {!Phase}
     */
    this.phase_ = Phase.TITLE;

    /** @type {number} */
    this.score = 0;

    /** @type {number} */
    this.highScore = scores.load();

    /**
     * Lives left, counting the ship in play.
     * @type {number}
     */
    this.lives = STARTING_LIVES;

    /**
     * Current wave, starting at 1.
     * @type {number}
     */
    this.wave = 1;

    /**
     * Seconds since the game was loaded. Drives the animations.
     * @type {number}
     */
    this.time = 0;

    /**
     * Headline shown on the game-over screen.
     * @type {string}
     */
    this.gameOverMessage = 'GAME OVER';

    // The wave's fields are declared here and filled by setupWave_. Nothing
    // draws a wave on the title screen, but one is built now so the fleet and
    // the rest are never missing. start() builds the wave again, so this first
    // one, and the saucer delay it draws, are thrown away.

    /** @type {!Player} */
    this.player;

    /** @type {!Fleet} */
    this.fleet;

    /** @type {!Array<!Bunker>} */
    this.bunkers;

    /** @type {!Array<!Bullet>} */
    this.playerBullets;

    /** @type {!Array<!Bullet>} */
    this.invaderBullets;

    /** @type {!Array<!ScorePopup>} */
    this.popups;

    /** @type {!UfoSpawner} */
    this.ufoSpawner;

    this.setupWave_();

    /**
     * Seconds until the next wave starts, while the banner shows.
     * @private {number}
     */
    this.waveClearedTimer_ = 0;
  }

  /**
   * Which screen the game is on. It has no setter: a phase is reached by
   * playing, not by assigning.
   * @return {!Phase}
   */
  get phase() {
    return this.phase_;
  }

  /** Starts a new game from wave 1. */
  start() {
    this.score = 0;
    this.lives = STARTING_LIVES;
    this.wave = 1;
    this.setupWave_();
    this.phase_ = Phase.PLAYING;
  }

  /** Goes back to the title screen. */
  showTitle() {
    this.phase_ = Phase.TITLE;
  }

  /** Pauses a game in progress. Does nothing in other phases. */
  pause() {
    if (this.phase_ === Phase.PLAYING) this.phase_ = Phase.PAUSED;
  }

  /** Pauses a game in progress, or resumes a paused one. */
  togglePause() {
    if (this.phase_ === Phase.PLAYING) {
      this.phase_ = Phase.PAUSED;
    } else if (this.phase_ === Phase.PAUSED) {
      this.phase_ = Phase.PLAYING;
    }
  }

  /**
   * Does what Enter and a tap on the screen do: starts a game from the title
   * screen, resumes a paused one, or goes back to the title screen from game
   * over. Does nothing during play or between waves.
   */
  primaryAction() {
    if (this.phase_ === Phase.TITLE) {
      this.start();
    } else if (this.phase_ === Phase.PAUSED) {
      this.togglePause();
    } else if (this.phase_ === Phase.GAME_OVER) {
      this.showTitle();
    }
  }

  /**
   * Does what the fire key does: starts a game from the title screen. Does
   * nothing in other phases, so a fire press on game over does not skip to
   * the title screen.
   */
  pressFire() {
    if (this.phase_ === Phase.TITLE) this.start();
  }

  /**
   * Advances the game by one frame.
   * @param {number} dt Seconds since the last frame.
   * @param {!Keyboard} keyboard Keys held for steering and firing.
   */
  update(dt, keyboard) {
    // The clock stops while paused, so every animation freezes with it.
    if (this.phase_ !== Phase.PAUSED) this.time += dt;
    switch (this.phase_) {
      case Phase.PLAYING:
        this.updatePlaying_(dt, keyboard);
        break;
      case Phase.WAVE_CLEARED:
        // Popups keep floating through the banner. setupWave_ clears them.
        this.updatePopups_(dt);
        // An explosion plays on too. It cannot end the game here: a wave only
        // counts as cleared while there are lives left.
        if (this.player.isExploding()) this.updateExplosion_(dt);
        this.waveClearedTimer_ -= dt;
        if (this.waveClearedTimer_ <= 0) {
          this.wave++;
          this.setupWave_();
          this.phase_ = Phase.PLAYING;
        }
        break;
      default:
        // The title, pause and game-over screens wait for input.
        break;
    }
  }

  /**
   * @param {number} dt Seconds since the last frame.
   * @param {!Keyboard} keyboard
   * @private
   */
  updatePlaying_(dt, keyboard) {
    if (!this.updatePlayer_(dt, keyboard)) return;
    if (!this.updateFleet_(dt)) return;
    this.updateInvaderFire_(dt);
    this.updateBullets_(dt);
    this.updatePopups_(dt);
    this.updateUfo_(dt);
  }

  /**
   * Steers and fires the ship, or runs its explosion and then respawns it.
   * @param {number} dt Seconds since the last frame.
   * @param {!Keyboard} keyboard
   * @return {boolean} False if the game ended.
   * @private
   */
  updatePlayer_(dt, keyboard) {
    if (this.player.isExploding()) return this.updateExplosion_(dt);

    const direction = Number(keyboard.isHeld(Control.RIGHT)) -
        Number(keyboard.isHeld(Control.LEFT));
    this.player.update(dt, direction);
    if (keyboard.isHeld(Control.FIRE) &&
        this.player.canFire(this.playerBullets.length)) {
      this.playerBullets.push(...this.player.fire());
      this.sounds_.shoot();
    }
    return true;
  }

  /**
   * Runs the ship's explosion. When it is over, the next ship appears, or the
   * game ends if that was the last one.
   * @param {number} dt Seconds since the last frame.
   * @return {boolean} False if the game ended.
   * @private
   */
  updateExplosion_(dt) {
    if (!this.player.updateExplosion(dt)) return true;
    if (this.lives > 0) {
      this.player = new Player();
      return true;
    }
    this.endGame_('GAME OVER');
    return false;
  }

  /**
   * Marches the fleet and applies what it touches: the ship, the ground and
   * the bunkers.
   * @param {number} dt Seconds since the last frame.
   * @return {boolean} False if the wave or the game ended.
   * @private
   */
  updateFleet_(dt) {
    if (this.fleet.getAlive().length === 0) {
      // The last ship is blowing up, so the game is lost even though a shot it
      // had in flight cleared the wave. updatePlayer_ ends the game when the
      // explosion does.
      if (this.lives === 0) return true;
      this.clearWave_();
      return false;
    }

    for (const beat of this.fleet.march(dt)) {
      this.sounds_.march(beat);
    }

    const player = this.player;
    if (player.isVulnerable() &&
        this.fleet.getAlive().some(
            (invader) => invader.overlaps(
                player.x, player.y, player.width, player.height))) {
      this.killPlayer_();
    }

    if (this.fleet.getBottom() >= GROUND_Y) {
      this.endGame_('INVASION!');
      return false;
    }

    // Invaders grind away any bunker they touch.
    const alive = this.fleet.getAlive();
    for (const bunker of this.bunkers) {
      for (const invader of alive) {
        bunker.erase(invader.x, invader.y, INVADER_WIDTH, INVADER_HEIGHT);
      }
    }
    return true;
  }

  /**
   * Lets the fleet shoot when its timer runs out.
   * @param {number} dt Seconds since the last frame.
   * @private
   */
  updateInvaderFire_(dt) {
    const shooter = this.fleet.updateShooting(
        dt, this.invaderBullets.length, this.player.isExploding());
    if (!shooter) return;
    this.invaderBullets.push(Bullet.fromInvader(
        shooter.x + INVADER_WIDTH / 2, shooter.y + INVADER_HEIGHT, this.wave));
    this.sounds_.invaderShoot();
  }

  /**
   * Moves every bullet, resolves what each one hits, and removes bullets that
   * hit something or left the playfield. A bullet that hits something is used
   * up, and this is the only place that marks one used up: the rules below
   * only say whether a bullet hit, and do what the hit causes.
   * @param {number} dt Seconds since the last frame.
   * @private
   */
  updateBullets_(dt) {
    for (const bullet of this.playerBullets) {
      bullet.move(dt);
    }
    // A player bullet hits the first of these it touches: the saucer, an
    // invader, a bunker.
    for (const bullet of this.playerBullets) {
      if (bullet.spent) continue;
      if (this.shootUfo_(bullet) || this.shootInvader_(bullet) ||
          this.hitBunker_(bullet)) {
        bullet.spent = true;
      }
    }

    for (const bullet of this.invaderBullets) {
      bullet.move(dt);
    }
    // An invader bullet hits a bunker, or else the ship. killPlayer_ replaces
    // invaderBullets with an empty array. This loop keeps going over the old
    // one, so later bullets can still chip the bunkers.
    for (const bullet of this.invaderBullets) {
      if (bullet.spent || bullet.y > PLAYFIELD_HEIGHT) continue;
      if (this.hitBunker_(bullet) || this.hitPlayer_(bullet)) {
        bullet.spent = true;
      }
    }

    this.playerBullets = this.playerBullets.filter(
        (bullet) => !bullet.spent && bullet.y > PLAYER_BULLET_CEILING);
    this.invaderBullets = this.invaderBullets.filter(
        (bullet) => !bullet.spent && bullet.y < PLAYFIELD_HEIGHT);
  }

  /**
   * Shoots down the saucer if a player's bullet touches it. At most one bullet
   * can, because the saucer is gone after the first.
   * @param {!Bullet} bullet
   * @return {boolean} Whether the bullet hit the saucer.
   * @private
   */
  shootUfo_(bullet) {
    const ufo = this.ufoSpawner.ufo;
    if (!ufo ||
        !ufo.overlaps(bullet.x, bullet.y, bullet.width, bullet.height)) {
      return false;
    }

    const points = pickUfoPoints(this.random_);
    this.addScore_(points);
    this.popups.push(
        new ScorePopup(ufo.x + ufo.width / 2, ufo.y, points, UFO_POPUP_TIME));
    this.ufoSpawner.remove();
    this.sounds_.ufoHit();
    return true;
  }

  /**
   * Destroys the first invader a player's bullet touches. A bullet destroys at
   * most one invader.
   * @param {!Bullet} bullet
   * @return {boolean} Whether the bullet hit an invader.
   * @private
   */
  shootInvader_(bullet) {
    const invader =
        this.fleet.hit(bullet.x, bullet.y, bullet.width, bullet.height);
    if (!invader) return false;

    this.addScore_(invader.points);
    this.popups.push(new ScorePopup(
        invader.x + INVADER_WIDTH / 2, invader.y, invader.points,
        INVADER_POPUP_TIME));
    this.sounds_.invaderKilled();
    return true;
  }

  /**
   * Blasts a hole in the first bunker a bullet touches, where its tip struck.
   * @param {!Bullet} bullet
   * @return {boolean} Whether the bullet hit a bunker.
   * @private
   */
  hitBunker_(bullet) {
    const bunker = this.bunkers.find(
        (candidate) => candidate.overlaps(
            bullet.x, bullet.y, bullet.width, bullet.height));
    if (!bunker) return false;

    bunker.damage(
        bullet.x + bullet.width / 2, bullet.getLeadingEdge(),
        BUNKER_BLAST_RADIUS, this.random_);
    return true;
  }

  /**
   * Costs the player a life if an invader's bullet touches a ship that can be
   * hurt. A ship under spawn protection, or already blowing up, is missed.
   * @param {!Bullet} bullet
   * @return {boolean} Whether the bullet hit the ship.
   * @private
   */
  hitPlayer_(bullet) {
    if (!this.player.isVulnerable() ||
        !this.player.overlaps(
            bullet.x, bullet.y, bullet.width, bullet.height)) {
      return false;
    }

    this.killPlayer_();
    return true;
  }

  /**
   * @param {number} dt Seconds since the last frame.
   * @private
   */
  updatePopups_(dt) {
    for (const popup of this.popups) {
      popup.update(dt);
    }
    this.popups = this.popups.filter((popup) => !popup.isExpired());
  }

  /**
   * @param {number} dt Seconds since the last frame.
   * @private
   */
  updateUfo_(dt) {
    if (this.ufoSpawner.update(dt)) this.sounds_.ufoBlip();
  }

  /**
   * Shows the "wave cleared" banner before the next wave.
   * @private
   */
  clearWave_() {
    this.phase_ = Phase.WAVE_CLEARED;
    this.waveClearedTimer_ = WAVE_CLEARED_TIME;
    // Drop everything in flight so the banner is not drawn over frozen
    // bullets.
    this.playerBullets = [];
    this.invaderBullets = [];
    this.ufoSpawner.remove();
    this.sounds_.waveCleared();
  }

  /**
   * Blows up the ship and takes a life. Clears the invader bullets so the
   * next ship does not respawn under fire.
   * @private
   */
  killPlayer_() {
    if (this.player.isExploding()) return;
    this.player.explode();
    this.lives--;
    this.invaderBullets = [];
    this.sounds_.explosion();
  }

  /**
   * Ends the game, clears what is in flight, and saves the high score.
   * @param {string} message Headline for the game-over screen.
   * @private
   */
  endGame_(message) {
    this.phase_ = Phase.GAME_OVER;
    this.gameOverMessage = message;
    // Nothing moves on the game-over screen, so clear whatever would be left
    // frozen on it: the bullets, the floating scores and the saucer.
    this.playerBullets = [];
    this.invaderBullets = [];
    this.popups = [];
    this.ufoSpawner.remove();
    this.highScore = Math.max(this.highScore, this.score);
    this.scores_.save(this.highScore);
    this.sounds_.gameOver();
  }

  /**
   * @param {number} points
   * @private
   */
  addScore_(points) {
    this.score += points;
    this.highScore = Math.max(this.highScore, this.score);
  }

  /**
   * Builds a wave from nothing: a new ship, fleet and bunkers, and no bullets,
   * floating scores or saucer. The one place that lists what a wave holds, for
   * the first wave, the first wave of each game and every wave after it. The
   * score, the lives and the wave number belong to the game, not the wave.
   * @private
   */
  setupWave_() {
    this.player = new Player();
    this.fleet = new Fleet(FLEET_TOP, this.random_);
    this.bunkers = createBunkers(BUNKER_TOP, BUNKER_LEFTS);
    this.playerBullets = [];
    this.invaderBullets = [];
    this.popups = [];
    this.ufoSpawner = new UfoSpawner(this.random_);
  }
}
