const { assert, runCommonLevelChecks } = require('./test-harness');

const { storage } = runCommonLevelChecks(5);
const game = global.ForestGame;
const { TILE, getTerrainSpeedMultiplier, isTileFlammable } = global.ForestLevels;

assert(game.level.initialFires.length >= 4, 'Level 5 has multiple independent fire sources');
assert(getTerrainSpeedMultiplier(TILE.MUD) < 0.7, 'Mud terrain slows movement');
assert(getTerrainSpeedMultiplier(TILE.DRY_BRUSH) < 0.9, 'Dry brush slows movement slightly');
assert(!isTileFlammable(TILE.MUD), 'Mud terrain acts as a non-flammable firebreak');
assert(isTileFlammable(TILE.DRY_BRUSH), 'Dry brush terrain is flammable');

// Advance 12s to verify multiple fire fronts spread independently
for (let i = 0; i < 24; i++) game._update(0.5);
assert(
  global.ForestPathfinding.canCompleteLevelObjectives(game.level, game.level.start.col, game.level.start.row),
  'Level 5 preserves valid escape route after initial waves'
);

game._triggerWin();
const saved = JSON.parse(storage.forest_fire_progress_v1);
assert(saved.unlockedLevels.includes(6) && !saved.unlockedLevels.includes(7), 'Level 5 win unlocks only Level 6');

console.log('PASS: Level 5 – The Burning Valley');
