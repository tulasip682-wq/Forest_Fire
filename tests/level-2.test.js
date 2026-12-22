const { assert, runCommonLevelChecks } = require('./test-harness');

const { elements, storage } = runCommonLevelChecks(2);
const game = global.ForestGame;

assert(game.level.cols === 22 && game.level.rows === 15, 'Level 2 dimensions are 22x15');
assert(game.smokeClouds.length === 3, 'Level 2 has 3 drifting smoke clouds');
assert(
  game.level.config.fireSpreadInterval < global.ForestLevels.getLevelById(1).fireSpreadInterval,
  'Level 2 spreads fire faster than Level 1'
);
assert(Array.isArray(game.level.config.routeOptions) && game.level.config.routeOptions.length >= 2, 'Level 2 defines multiple route options');

const initialTimer = game.timeLeft;
// Advance past first falling branch trigger (9s + 2.6s warning = 11.6s)
for (let i = 0; i < 26; i++) game._update(0.5);
assert(game.timeLeft < initialTimer, 'Countdown timer decreases during gameplay');
assert(
  game.level.tiles[7][8] === global.ForestLevels.TILE.BRANCH,
  'Level 2 falling branch blocks tile (8,7) after warning'
);

// Pause & resume work cleanly
elements.get('btn-pause').click();
assert(game.paused === true, 'Level 2 pauses');
elements.get('btn-pause-resume').click();
assert(game.paused === false, 'Level 2 resumes');

game._triggerWin();
const saved = JSON.parse(storage.forest_fire_progress_v1);
assert(saved.unlockedLevels.includes(3) && !saved.unlockedLevels.includes(4), 'Level 2 win unlocks only Level 3');

console.log('PASS: Level 2 – The Burning Forest');
