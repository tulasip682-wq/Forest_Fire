const { assert, runCommonLevelChecks } = require('./test-harness');

const { elements, storage } = runCommonLevelChecks(8);
const game = global.ForestGame;

// Verify Level 8 combines all mechanics
assert(game.level.cols === 26 && game.level.rows === 16, 'Level 8 large 26x16 disaster map');
assert(game.level.wind !== null, 'Level 8 has wind');
assert(game.level.config.smokeVisibilityRadius > 0, 'Level 8 has reduced smoke visibility');
assert(game.level.config.limitedStaminaRegen === true, 'Level 8 has limited stamina regen');
assert(game.level.requiredCheckpoints === 2, 'Level 8 requires 2 safe checkpoints');
assert(game.level.config.fallingBranchSchedule.length >= 4, 'Level 8 has collapsing obstacles');
const flatTiles = game.level.tiles.flat();
assert(flatTiles.includes(global.ForestLevels.TILE.MUD), 'Level 8 includes mud terrain');
assert(flatTiles.includes(global.ForestLevels.TILE.DRY_BRUSH), 'Level 8 includes dry brush');
assert(flatTiles.includes(global.ForestLevels.TILE.BUILDING), 'Level 8 includes building ruins');

// Simulate 21s (wind shift + collapsing obstacle)
for (let i = 0; i < 42; i++) game._update(0.5);
assert(game.level.wind.label.includes('S-EAST'), 'Level 8 wind shifts S-EAST');

// Complete Level 8: must NOT show final 12-level victory screen
game._triggerWin();
assert(elements.get('overlay-victory').classList.contains('hidden'), 'Level 8 does NOT trigger final 12-level victory screen');
assert(!elements.get('overlay-win').classList.contains('hidden'), 'Level 8 completion overlay shown');
assert(
  elements.get('win-title').textContent === 'LEVEL 8 COMPLETED – THE JOURNEY CONTINUES!',
  'Level 8 shows continuation title'
);
assert(
  elements.get('win-subtitle').textContent.includes('You have survived eight stages of the wildfire. Four more challenges will await in the next expansion.'),
  'Level 8 shows continuation message'
);
assert(elements.get('btn-win-next').classList.contains('hidden'), 'NEXT LEVEL button hidden on Level 8');

const saved = JSON.parse(storage.forest_fire_progress_v1);
assert(!saved.unlockedLevels.includes(9), 'Level 9 is not unlocked or created yet');

console.log('PASS: Level 8 – The Inferno Challenge');
