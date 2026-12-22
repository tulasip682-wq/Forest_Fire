/**
 * tests/test-harness.js
 * Lightweight Node.js DOM/Canvas/localStorage harness for verifying
 * FOREST FIRE levels 1–8 without external dependencies.
 */
const fs = require('fs');
const path = require('path');

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function createClassList() {
  const set = new Set();
  return {
    add: (...cls) => cls.forEach((c) => set.add(c)),
    remove: (...cls) => cls.forEach((c) => set.delete(c)),
    toggle: (c, force) => {
      if (force === undefined) {
        if (set.has(c)) {
          set.delete(c);
          return false;
        }
        set.add(c);
        return true;
      }
      if (force) set.add(c);
      else set.delete(c);
      return force;
    },
    contains: (c) => set.has(c)
  };
}

function createMockCtx() {
  const noop = () => {};
  return {
    clearRect: noop,
    fillRect: noop,
    strokeRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    arc: noop,
    ellipse: noop,
    fill: noop,
    stroke: noop,
    fillText: noop,
    save: noop,
    restore: noop,
    translate: noop,
    setLineDash: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: '',
    textBaseline: '',
    globalAlpha: 1,
    lineCap: ''
  };
}

function createElement(id, tag = 'div') {
  const listeners = {};
  const children = [];
  return {
    id,
    tagName: tag.toUpperCase(),
    className: '',
    classList: createClassList(),
    style: {},
    dataset: {},
    disabled: false,
    textContent: '',
    _innerHTML: '',
    get innerHTML() {
      return this._innerHTML;
    },
    set innerHTML(v) {
      this._innerHTML = v;
      if (v === '') children.length = 0;
    },
    width: 300,
    height: 150,
    children,
    attributes: {},
    setAttribute(k, v) {
      this.attributes[k] = v;
    },
    appendChild(c) {
      children.push(c);
      return c;
    },
    addEventListener(ev, fn) {
      (listeners[ev] = listeners[ev] || []).push(fn);
    },
    click() {
      (listeners.click || []).forEach((fn) => fn({ preventDefault() {} }));
    },
    querySelector(sel) {
      if (sel === 'canvas') return createElement('', 'canvas');
      if (sel === '.lifeline-status') return createElement('', 'span');
      return createElement('');
    },
    getContext: () => createMockCtx()
  };
}

function bootGameEnvironment(preUnlockedLevels = [1]) {
  const rootDir = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const idMatches = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);

  const elements = new Map();
  idMatches.forEach((id) => elements.set(id, createElement(id)));
  elements.get('screen-menu').classList.add('active');

  const docListeners = {};
  const storage = {
    forest_fire_progress_v1: JSON.stringify({
      unlockedLevels: preUnlockedLevels,
      completedLevels: preUnlockedLevels.filter((n) => n < Math.max(...preUnlockedLevels)),
      bestScores: {},
      bestTimes: {}
    })
  };

  global.window = global;
  global.performance = { now: () => Date.now() };
  global.requestAnimationFrame = () => 1;
  global.cancelAnimationFrame = () => {};
  global.innerWidth = 1280;
  global.innerHeight = 800;
  global.navigator = { maxTouchPoints: 0 };
  global.localStorage = {
    getItem: (k) => (k in storage ? storage[k] : null),
    setItem: (k, v) => {
      storage[k] = String(v);
    }
  };
  global.window.addEventListener = () => {};
  global.document = {
    getElementById: (id) => {
      if (!elements.has(id)) elements.set(id, createElement(id));
      return elements.get(id);
    },
    createElement: (tag) => createElement('', tag),
    querySelectorAll: (sel) =>
      sel === '#win-stars .star' ? [createElement('s1'), createElement('s2'), createElement('s3')] : [],
    addEventListener: (ev, fn) => {
      (docListeners[ev] = docListeners[ev] || []).push(fn);
    }
  };

  for (const file of [
    'js/audio.js',
    'js/levels.js',
    'js/pathfinding.js',
    'js/renderer.js',
    'js/game.js',
    'js/ui.js'
  ]) {
    eval(fs.readFileSync(path.join(rootDir, file), 'utf8'));
  }

  (docListeners.DOMContentLoaded || []).forEach((fn) => fn());

  return { elements, storage };
}

function runCommonLevelChecks(levelId) {
  const unlocked = Array.from({ length: levelId }, (_, i) => i + 1);
  const { elements, storage } = bootGameEnvironment(unlocked);

  elements.get('btn-level-select').click();
  const cards = elements.get('levels-grid').children;
  assert(cards.length === 8, `Expected 8 level cards, got ${cards.length}`);

  const card = cards[levelId - 1];
  assert(!card.className.includes('locked'), `Level ${levelId} should be unlocked`);
  card.click();

  assert(elements.get('screen-briefing').classList.contains('active'), `Level ${levelId} briefing visible`);
  assert(
    elements.get('briefing-title').textContent.includes(`LEVEL ${levelId}`),
    `Level ${levelId} briefing title matches`
  );
  assert(!global.ForestGame.running, 'Game must wait for START LEVEL');

  elements.get('btn-start-level').click();
  assert(global.ForestGame.running, `Level ${levelId} started`);
  assert(global.ForestGame.level.config.id === levelId, `Active level is ${levelId}`);

  // Verify initial safe path exists
  const lvl = global.ForestGame.level;
  const path0 = global.ForestPathfinding.findSafePath(
    lvl,
    lvl.start.col,
    lvl.start.row,
    lvl.evac.col,
    lvl.evac.row
  );
  assert(path0 && path0.length > 1, `Level ${levelId} has valid initial escape path`);

  // Verify all 3 Hint Lifelines work and recommend walkable non-burning tiles
  [1, 2, 3].forEach((n) => {
    elements.get(`btn-hint-${n}`).click();
    assert(global.ForestGame.hintsUsed[n - 1] === true, `Level ${levelId} Hint ${n} used`);
    assert(
      elements.get(`btn-hint-${n}`).disabled === true,
      `Level ${levelId} Hint ${n} button disabled after single use`
    );
  });
  assert(!elements.get('hint-output-box').classList.contains('hidden'), 'Hint 1/2 output box shown');
  assert(!elements.get('next-move-card').classList.contains('hidden'), 'YOUR NEXT MOVE! card shown');
  assert(
    global.ForestGame.activeHint.path.every((pt) =>
      global.ForestLevels.isTileWalkable(
        lvl.tiles[pt.row][pt.col],
        lvl.fireGrid[pt.row][pt.col]
      )
    ),
    `Level ${levelId} Hint 3 path contains only walkable non-burning tiles`
  );

  // Verify restart restores all 3 hints and initial timer/health
  elements.get('btn-restart').click();
  assert(global.ForestGame.hintsUsed.every((u) => u === false), `Level ${levelId} restart restored 3 hints`);
  assert(global.ForestGame.player.health === 100, `Level ${levelId} restart restored full health`);
  assert(
    global.ForestGame.timeLeft === global.ForestGame.level.config.timeLimit,
    `Level ${levelId} restart restored timer`
  );

  return { elements, storage };
}

module.exports = {
  assert,
  bootGameEnvironment,
  runCommonLevelChecks
};
