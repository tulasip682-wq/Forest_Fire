const { assert, runCommonLevelChecks } = require('./test-harness');

const { storage } = runCommonLevelChecks(7);
const game = global.ForestGame;
const { TILE, isTileWalkable, isTileFlammable } = global.ForestLevels;

assert(!isTileWalkable(TILE.BUILDING, 0) && !isTileFlammable(TILE.BUILDING), 'Settlement buildings block movement & fire');
assert(game.level.wind && game.level.config.smokeVisibilityRadius > 0, 'Level 7 combines wind and smoke');
const buildingCount = game.level.tiles.flat().filter((t) => t === TILE.BUILDING).length;
assert(buildingCount >= 12, 'Level 7 features abandoned settlement structures');

// Advance 23s: triggers collapsing obstacle & North wind shift
for (let i = 0; i < 46; i++) game._update(0.5);
assert(game.level.wind.label.includes('NORTH'), 'Level 7 wind shifts North');
assert(game.level.tiles[8][10] === TILE.BRANCH, 'Level 7 collapsing obstacle blocks central alley');

game._triggerWin();
const saved = JSON.parse(storage.forest_fire_progress_v1);
assert(saved.unlockedLevels.includes(8) && !saved.unlockedLevels.includes(9), 'Level 7 win unlocks only Level 8');

console.log('PASS: Level 7 – The Last Escape');
