const { assert, runCommonLevelChecks } = require('./test-harness');

const { elements, storage } = runCommonLevelChecks(4);
const game = global.ForestGame;

assert(game.level.wind && game.level.wind.label.includes('EAST'), 'Level 4 starts with East wind');
assert(!elements.get('hud-wind-stat').classList.contains('hidden'), 'Wind HUD indicator is visible');

// Advance 19s to trigger first wind shift (EAST -> SOUTH)
for (let i = 0; i < 38; i++) game._update(0.5);
assert(game.level.wind.label.includes('SOUTH'), 'Level 4 wind shifts to South mid-storm');

game._triggerWin();
const saved = JSON.parse(storage.forest_fire_progress_v1);
assert(saved.unlockedLevels.includes(5) && !saved.unlockedLevels.includes(6), 'Level 4 win unlocks only Level 5');

console.log('PASS: Level 4 – The Wildfire Storm');
