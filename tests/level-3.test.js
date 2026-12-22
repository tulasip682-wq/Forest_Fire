const { assert, runCommonLevelChecks } = require('./test-harness');

const { storage } = runCommonLevelChecks(3);
const game = global.ForestGame;

assert(game.level.config.smokeVisibilityRadius > 0, 'Level 3 enables reduced smoke visibility');
assert(game.smokeClouds.length >= 4, 'Level 3 has thick drifting smoke clouds');

// Move player into a smoke cloud and confirm stamina drains and HUD reports smoke
const sc = game.smokeClouds[0];
game.player.x = sc.x * game.level.tileSize;
game.player.y = sc.y * game.level.tileSize;
game._update(0.5);
assert(game.player.stamina < 100, 'Thick smoke drains player stamina in Level 3');
assert(game.getHudSnapshot().inSmoke === true, 'HUD reports player inside thick smoke');
assert(
  game.getHudSnapshot().objectiveText.toLowerCase().includes('smoke'),
  'HUD displays smoke warning objective text'
);

game._triggerWin();
const saved = JSON.parse(storage.forest_fire_progress_v1);
assert(saved.unlockedLevels.includes(4) && !saved.unlockedLevels.includes(5), 'Level 3 win unlocks only Level 4');

console.log('PASS: Level 3 – Smoke and Shadows');
