/**
 * js/levels.js
 * Level definitions, tile constants, and How-To-Play briefing metadata
 * for the two playable levels of FOREST FIRE.
 */
(function (global) {
  'use strict';

  const TILE = {
    GRASS: 'grass',
    PATH: 'path',
    TREE: 'tree',
    ROCK: 'rock',
    BUSH: 'bush',
    BARRIER: 'barrier',
    BRANCH: 'branch',
    EVAC: 'evac'
  };

  const FIRE_STATE = {
    NONE: 0,
    WARNING: 1,
    BURNING: 2,
    BURNED: 3
  };

  const CHAR_TO_TILE = {
    '.': TILE.GRASS,
    'P': TILE.PATH,
    'S': TILE.PATH,
    'F': TILE.GRASS,
    'E': TILE.EVAC,
    'T': TILE.TREE,
    '#': TILE.ROCK,
    'b': TILE.BUSH,
    'B': TILE.BARRIER,
    'L': TILE.BRANCH
  };

  const LEVELS = [
    {
      id: 1,
      number: 1,
      name: 'THE FIRST ESCAPE',
      fullTitle: 'LEVEL 1 – THE FIRST ESCAPE',
      difficulty: 'EASY',
      environment: 'Green Forest',
      shortDesc: 'A small wildfire has sparked in the southern woods. Learn to read fire warnings, avoid blocked trails, and reach the eastern evacuation clearing.',
      mission: 'Navigate through the green forest and reach the glowing green evacuation zone before the spreading flames cut off your path.',
      challenges: [
        'Slowly spreading wildfire from the southern woods.',
        'Stationary forest obstacles: trees, rocks, wooden barriers, and fallen logs.',
        'Short central shortcut vs. safer northern ridge path.',
        'Heat zones near active flames that drain health.'
      ],
      controls: [
        'WASD or Arrow Keys (or Touch D-Pad) to move smoothly.',
        'Hold Shift (or Sprint button) to move faster using stamina.',
        'Avoid bright orange burning tiles and amber warning zones.',
        'Use your 3 Hint Lifelines on the right if you get stuck.'
      ],
      tips: [
        'Amber pulsing tiles mean fire is about to ignite there—step clear!',
        'The shorter central trail heats up quickly; the northern trail is safer.',
        'Don’t linger right next to flames or heat will reduce your health.'
      ],
      tileSize: 48,
      timeLimit: 90,
      fireSpreadInterval: 6.2,
      fireWarningDuration: 2.5,
      extraIgnitionEvents: [
        { timeElapsed: 28, coords: [[6, 8]] }
      ],
      smokeZones: [],
      fallingBranchSchedule: [],
      map: [
        'TTTTTTTTTTTTTTTT',
        'T..PPPPPPP..b.TT',
        'T.P.T##T.PP..T.T',
        'T.P..b....P.T..T',
        'T.P.TT.L..P...TT',
        'T.PP..B...PPP.ET',
        'TS..b..#....P..T',
        'T..PPP.T.B..PP.T',
        'T.b.P..#..P..b.T',
        'T...PF...FP....T',
        'T..b..T....b...T',
        'TTTTTTTTTTTTTTTT'
      ]
    },
    {
      id: 2,
      number: 2,
      name: 'THE BURNING FOREST',
      fullTitle: 'LEVEL 2 – THE BURNING FOREST',
      difficulty: 'HARD',
      environment: 'Dense Forest',
      shortDesc: 'Multiple fire fronts are converging across a dense forest under heavy smoke. Adapt quickly as central paths collapse and time ticks down.',
      mission: 'Find a safe route through the burning dense forest and reach the distant eastern evacuation point before flames block every path or the countdown expires.',
      challenges: [
        'Faster spreading flames from multiple active fire fronts.',
        'Drifting smoke clouds that reduce visibility and drain stamina.',
        'Falling branches that block corridors after a short warning.',
        'Strict 80-second countdown timer.',
        'Multiple competing routes requiring quick adaptation.'
      ],
      controls: [
        'WASD or Arrow Keys to navigate between obstacles.',
        'Hold Shift to sprint through risky stretches and smoke.',
        'Watch for pulsing red circles—falling branches will block that spot!',
        'Use Hint Lifelines to detect safe corridors when paths close.'
      ],
      tips: [
        'The central gorge is fast at the start, but fire closes it quickly.',
        'Both the northern ridge and southern trail offer longer escape routes.',
        'Move out of smoke clouds to let your stamina recover.'
      ],
      tileSize: 44,
      timeLimit: 80,
      fireSpreadInterval: 4.5,
      fireWarningDuration: 2.0,
      extraIgnitionEvents: [
        { timeElapsed: 16, coords: [[9, 7], [13, 7]] },
        { timeElapsed: 32, coords: [[6, 8], [15, 5]] }
      ],
      smokeZones: [
        { cx: 10.5, cy: 6.5, radiusTiles: 2.3, driftX: 0.6, driftY: 0.3, speed: 0.7 },
        { cx: 6.5, cy: 11.5, radiusTiles: 2.0, driftX: 0.5, driftY: -0.4, speed: 0.6 },
        { cx: 15.5, cy: 9.0, radiusTiles: 2.1, driftX: -0.5, driftY: 0.4, speed: 0.65 }
      ],
      fallingBranchSchedule: [
        { timeElapsed: 9, col: 8, row: 7, warningDuration: 2.6 },
        { timeElapsed: 19, col: 14, row: 3, warningDuration: 2.6 },
        { timeElapsed: 28, col: 10, row: 12, warningDuration: 2.6 },
        { timeElapsed: 38, col: 16, row: 7, warningDuration: 2.6 }
      ],
      map: [
        'TTTTTTTTTTTTTTTTTTTTTT',
        'T..PPPPPP..##..PPPPP.T',
        'T.P.T..bP.T..T.P...P.T',
        'T.P.##..PP....PP.T.P.T',
        'T.P....T.#B##B##T..P.T',
        'T.PP.b...P....P.#..P.T',
        'T..P.TT..PF.F...#T.PPT',
        'TS.P....P..##..P...PET',
        'T..P.B..P......P#B.PPT',
        'T.PP..T..PF.F..P.T.P.T',
        'T.P..b...P........b..T',
        'T.P.T##T.#.##...T##T.T',
        'T.PP...P..b..b..P..P.T',
        'T..PPPPPPPPPPPPPPPP..T',
        'TTTTTTTTTTTTTTTTTTTTTT'
      ]
    }
  ];

  function getLevelById(id) {
    return LEVELS.find((lvl) => lvl.id === Number(id)) || LEVELS[0];
  }

  /**
   * Parses a level config into fresh mutable grid/fire arrays for a new attempt.
   */
  function createLevelInstance(levelId) {
    const cfg = getLevelById(levelId);
    const rows = cfg.map.length;
    const cols = cfg.map[0].length;
    const tiles = [];
    const fireGrid = [];
    const fireTimers = [];

    let start = { col: 1, row: 1 };
    let evac = { col: cols - 2, row: Math.floor(rows / 2) };
    const initialFires = [];

    for (let r = 0; r < rows; r++) {
      const tileRow = [];
      const fireRow = [];
      const timerRow = [];
      const line = cfg.map[r];
      for (let c = 0; c < cols; c++) {
        const ch = line[c] || '.';
        const tileType = CHAR_TO_TILE[ch] || TILE.GRASS;
        tileRow.push(tileType);

        if (ch === 'S') start = { col: c, row: r };
        if (ch === 'E') evac = { col: c, row: r };

        if (ch === 'F') {
          fireRow.push(FIRE_STATE.BURNING);
          timerRow.push(0);
          initialFires.push({ col: c, row: r });
        } else {
          fireRow.push(FIRE_STATE.NONE);
          timerRow.push(0);
        }
      }
      tiles.push(tileRow);
      fireGrid.push(fireRow);
      fireTimers.push(timerRow);
    }

    return {
      config: cfg,
      rows,
      cols,
      tileSize: cfg.tileSize,
      tiles,
      fireGrid,
      fireTimers,
      start,
      evac,
      initialFires
    };
  }

  function isTileWalkable(tileType, fireState) {
    if (
      tileType === TILE.TREE ||
      tileType === TILE.ROCK ||
      tileType === TILE.BARRIER ||
      tileType === TILE.BRANCH
    ) {
      return false;
    }
    if (fireState === FIRE_STATE.BURNING) {
      return false;
    }
    return true;
  }

  function isTileFlammable(tileType) {
    return tileType === TILE.GRASS || tileType === TILE.PATH || tileType === TILE.BUSH;
  }

  global.ForestLevels = {
    TILE,
    FIRE_STATE,
    LEVELS,
    getLevelById,
    createLevelInstance,
    isTileWalkable,
    isTileFlammable
  };
})(window);
