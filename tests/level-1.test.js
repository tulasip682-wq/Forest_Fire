const { assert, runCommonLevelChecks } = require('./test-harness');

const { elements, storage } = runCommonLevelChecks(1);
const game = global.ForestGame;

// Level 1 specific checks: initial lock state, smooth movement, fire spread, win unlocks only Level 2
assert(game.level.cols === 16 && game.level.rows === 12, 'Level 1 dimensions are 16x12');
assert(Array.isArray(game.level.config.learningObjectives) && game.level.config.learningObjectives.length >= 3, 'Level 1 defines learning objectives');
assert(game.level.config.fireSpreadInterval >= 6.0, 'Level 1 uses beginner-friendly slow fire spread');
assert(!global.ForestLevels.isTileWalkable(global.ForestLevels.TILE.TREE, 0), 'Trees block player movement');

const startX = game.player.x;
game.setTouchInput('right', true);
game._update(0.25);
game.setTouchInput('right', false);
assert(game.player.x > startX, 'Player moves smoothly in Level 1');

for (let i = 0; i < 20; i++) game._update(0.5); // 10s -> fire spreads
let burning = 0;
for (let r = 0; r < game.level.rows; r++) {
  for (let c = 0; c < game.level.cols; c++) {
    if (game.level.fireGrid[r][c] === global.ForestLevels.FIRE_STATE.BURNING) burning++;
  }
}
assert(burning > game.level.initialFires.length, 'Level 1 wildfire spreads over time');

// Losing does not unlock Level 2
game._triggerLose('Test failure');
assert(!JSON.parse(storage.forest_fire_progress_v1).unlockedLevels.includes(2), 'Loss does not unlock Level 2');
elements.get('btn-lose-retry').click();

// Winning unlocks only Level 2
game._triggerWin();
const saved = JSON.parse(storage.forest_fire_progress_v1);
assert(saved.unlockedLevels.includes(2) && !saved.unlockedLevels.includes(3), 'Level 1 win unlocks only Level 2');

console.log('PASS: Level 1 – The First Escape');
