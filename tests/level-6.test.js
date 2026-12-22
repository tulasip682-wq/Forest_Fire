const { assert, runCommonLevelChecks } = require('./test-harness');

const { elements, storage } = runCommonLevelChecks(6);
const game = global.ForestGame;
const ts = game.level.tileSize;

assert(game.level.requiredCheckpoints === 2, 'Level 6 requires 2 temporary safe checkpoints');
assert(!elements.get('hud-cp-stat').classList.contains('hidden'), 'Checkpoints HUD indicator is visible');
assert(game.getHudSnapshot().objectiveText.includes('Next Safe Zone:'), 'HUD guides player to active checkpoint');

// Verify Supply Crate (+) pickup restores health & stamina
game.player.health = 65;
game.player.stamina = 40;
game.player.x = (6 + 0.5) * ts;
game.player.y = (10 + 0.5) * ts;
game._update(0.05);
assert(game.player.health > 65 && game.player.stamina > 40, 'Supply crate restores health and stamina');

// Reaching EVAC before visiting 2 checkpoints must NOT trigger win
game.player.x = (game.level.evac.col + 0.5) * ts;
game.player.y = (game.level.evac.row + 0.5) * ts;
game._update(0.05);
assert(!game.ended, 'Level 6 EVAC stays locked until 2 checkpoints are visited');

// Visit 2 checkpoints and verify health/stamina resupply + EVAC unlock
game.player.health = 70;
const cp1 = game.level.checkpoints[0];
game.player.x = (cp1.col + 0.5) * ts;
game.player.y = (cp1.row + 0.5) * ts;
game._update(0.05);
assert(cp1.visited === true && game.level.checkpointsVisited === 1, 'Checkpoint 1 secured');
assert(game.player.health > 70, 'Temporary safe zone restores health');

const cp3 = game.level.checkpoints[2];
game.player.x = (cp3.col + 0.5) * ts;
game.player.y = (cp3.row + 0.5) * ts;
game._update(0.05);
assert(cp3.visited === true && game.level.checkpointsVisited === 2, 'Checkpoint 2 secured');

// Now reaching EVAC completes Level 6
game.player.x = (game.level.evac.col + 0.5) * ts;
game.player.y = (game.level.evac.row + 0.5) * ts;
game._update(0.05);
assert(game.ended === true, 'Level 6 completes once checkpoints are secured and EVAC is reached');

const saved = JSON.parse(storage.forest_fire_progress_v1);
assert(saved.unlockedLevels.includes(7) && !saved.unlockedLevels.includes(8), 'Level 6 win unlocks only Level 7');

console.log('PASS: Level 6 – Trapped in the Flames');
