/**
 * @fileoverview Test doubles for what the game is given from outside: the
 * source of random numbers, the saved high score, the saved mute setting, the
 * sounds, the parts of the page that send input, and the canvas. Shared by the
 * test files. Not a test file itself, so `node --test` does not run it.
 */

/**
 * @param {!ReadonlyArray<number>} values The numbers to return, in order.
 * @return {function(): number} A random source that returns each value once.
 *     It throws if the game asks for more numbers than were scripted.
 */
export function scriptedRandom(values) {
  let next = 0;
  return () => {
    if (next >= values.length) {
      throw new Error(`Asked for more than ${values.length} random numbers`);
    }
    return values[next++];
  };
}

/**
 * @param {number=} initial The high score already saved.
 * @return {{
 *   load: function(): number,
 *   save: function(number),
 *   saved: !Array<number>,
 * }} A score store kept in memory. `saved` lists every score that was saved,
 *     in order.
 */
export function memoryScores(initial = 0) {
  let stored = initial;
  const saved = [];
  return {
    load: () => stored,
    save: (score) => {
      stored = score;
      saved.push(score);
    },
    saved,
  };
}

/**
 * @param {boolean=} initial Whether the sound was muted when the page last
 *     closed.
 * @return {{
 *   load: function(): boolean,
 *   save: function(boolean),
 *   saved: !Array<boolean>,
 * }} A mute store kept in memory. `saved` lists every setting that was saved,
 *     in order.
 */
export function memoryMute(initial = false) {
  let stored = initial;
  const saved = [];
  return {
    load: () => stored,
    save: (muted) => {
      stored = muted;
      saved.push(muted);
    },
    saved,
  };
}

/**
 * @return {?} Sounds that make no noise, for tests that do not listen to them.
 */
export function silentSounds() {
  return new Proxy({}, {get: () => () => {}});
}

/**
 * @return {{
 *   sounds: ?,
 *   calls: !Array<string>,
 *   count: function(string): number,
 * }} Sounds that make no noise and write down the name of every method called
 *     on them, in order. `count(name)` says how many times one was called.
 */
export function recordingSounds() {
  const calls = [];
  const sounds = new Proxy({}, {
    get: (target, name) => () => {
      calls.push(String(name));
    },
  });
  return {
    sounds,
    calls,
    count: (name) => calls.filter((call) => call === name).length,
  };
}

/**
 * @param {!Object=} props What the event carries, such as `key` or `pointerId`.
 * @return {?} A stand-in for a browser event. `preventDefault` sets
 *     `defaultPrevented`, so a test can see whether the page would have
 *     handled the event itself.
 */
export function fakeEvent(props = {}) {
  return {
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    ...props,
  };
}

/**
 * @param {!Object=} extra Properties to add to the stand-in.
 * @return {?} A stand-in for anything the page lets you listen to: the window,
 *     the document, the canvas or a button. It keeps its listeners, and
 *     `fire(type, event)` sends them an event and returns it. `fire` throws if
 *     nothing listens for that type, so a missing listener fails the test
 *     instead of passing quietly.
 */
export function fakeTarget(extra = {}) {
  const listeners = new Map();
  return {
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    fire(type, event = fakeEvent()) {
      if (!listeners.has(type)) throw new Error(`Nothing listens for ${type}`);
      for (const listener of listeners.get(type)) listener(event);
      return event;
    },
    ...extra,
  };
}

/**
 * @param {string|undefined} control What the button puts in its data-control
 *     attribute.
 * @return {?} A stand-in for an on-screen button. `classes` holds the classes
 *     it has and `captured` the pointers it was told to keep hold of.
 */
export function fakeButton(control) {
  const classes = new Set();
  const captured = [];
  return fakeTarget({
    dataset: {control},
    classes,
    captured,
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
    },
    setPointerCapture: (pointerId) => captured.push(pointerId),
  });
}

/**
 * @return {?} A stand-in for a canvas and its 2D context. It paints nothing and
 *     writes down what was drawn: `images` holds every image, `rects` every
 *     filled rectangle with its color, and `strokes` counts the lines. A real
 *     canvas skips a color or a position it does not understand without any
 *     error; this one throws, so a mistake in the drawing code fails the test.
 */
export function fakeCanvas() {
  const checkNumbers = (...values) => {
    if (!values.every(Number.isFinite)) {
      throw new Error(`Drew at a position that is no number: ${values}`);
    }
  };
  const checkColor = (color) => {
    if (typeof color !== 'string' || !/^(#|rgba?\()/.test(color)) {
      throw new Error(`Drew in something that is no color: ${color}`);
    }
    return color;
  };

  let fill = '#000';
  let stroke = '#000';
  const canvas = fakeTarget({
    width: 300,
    height: 150,
    images: [],
    rects: [],
    strokes: 0,
    getContext: () => context,
    /** Forgets what was drawn so far. */
    forget() {
      canvas.images = [];
      canvas.rects = [];
      canvas.strokes = 0;
    },
  });
  // Sealed, so setting a property the real context may not have throws too.
  const context = Object.seal({
    lineWidth: 1,
    get fillStyle() {
      return fill;
    },
    set fillStyle(color) {
      fill = checkColor(color);
    },
    get strokeStyle() {
      return stroke;
    },
    set strokeStyle(color) {
      stroke = checkColor(color);
    },
    fillRect(x, y, width, height) {
      checkNumbers(x, y, width, height);
      canvas.rects.push({x, y, width, height, color: fill});
    },
    drawImage(image, ...box) {
      if (!(image?.width > 0 && image?.height > 0)) {
        throw new Error('Drew an image that is missing or empty');
      }
      checkNumbers(...box);
      canvas.images.push(image);
    },
    translate: checkNumbers,
    moveTo: checkNumbers,
    lineTo: checkNumbers,
    save() {},
    restore() {},
    beginPath() {},
    stroke() {
      canvas.strokes++;
    },
  });
  return canvas;
}
