const { assert, runCommonLevelChecks } = require('./test-harness');

const { elements, storage } = runCommonLevelChecks(4);
const game = global.ForestGame;

assert(game.level.wind && game.level.wind.label.includes('EAST'), 'Level 4 starts with East wind');
assert(!elements.get('hud-wind-stat').classList.contains('hidden'), 'Wind HUD indicator is visible');

// Advance 6s: verify first wind-driven spread wave accelerates downwind (east) vs upwind (west)
for (let i = 0; i < 12; i++) game._update(0.5);
const fire0 = game.level.initialFires[0]; // (10, 6)
assert(
  game.level.fireGrid[fire0.row][fire0.col + 1] !== global.ForestLevels.FIRE_STATE.NONE,
  'Level 4 East wind spreads fire downwind (east)'
);
assert(
  game.level.fireGrid[fire0.row][fire0.col - 1] === global.ForestLevels.FIRE_STATE.NONE,
  'Level 4 East wind pauses upwind (west) spread on wave 1'
);

// Advance remaining 13s to trigger first wind shift (EAST -> SOUTH)
for (let i = 0; i < 26; i++) game._update(0.5);
assert(game.level.wind.label.includes('SOUTH'), 'Level 4 wind shifts to South mid-storm');

game._triggerWin();
const saved = JSON.parse(storage.forest_fire_progress_v1);
assert(saved.unlockedLevels.includes(5) && !saved.unlockedLevels.includes(6), 'Level 4 win unlocks only Level 5');

console.log('PASS: Level 4 – The Wildfire Storm');
