const { assert, bootGameEnvironment } = require('./test-harness');

// Fresh browser state: only Level 1 unlocked, 8 cards rendered, no 9–12 placeholders
const { elements, storage } = bootGameEnvironment([1]);
elements.get('btn-level-select').click();
const cards = elements.get('levels-grid').children;

assert(cards.length === 8, 'Level Selection shows exactly 8 implemented cards');
assert(!cards[0].className.includes('locked'), 'Level 1 unlocked by default');
for (let i = 1; i < 8; i++) {
  assert(cards[i].className.includes('locked'), `Level ${i + 1} initially locked`);
}
assert(global.ForestLevels.TOTAL_PLANNED_LEVELS === 12, 'Architecture reserves 12 total planned levels');

// Clicking locked Level 2 shows unlock instruction toast
cards[1].click();
assert(!elements.get('level-lock-toast').classList.contains('hidden'), 'Locked level toast shown');

// Complete Level 1 -> Level 2 unlocks & persists across simulated browser reload
cards[0].click();
elements.get('btn-start-level').click();
global.ForestGame._triggerWin();
const savedAfterL1 = JSON.parse(storage.forest_fire_progress_v1);
assert(savedAfterL1.completedLevels.includes(1), 'Level 1 marked completed');
assert(savedAfterL1.unlockedLevels.includes(2) && savedAfterL1.unlockedLevels.length === 2, 'Only Level 2 unlocked');

// Simulated refresh preserves progress
const reloaded = bootGameEnvironment(savedAfterL1.unlockedLevels);
reloaded.elements.get('btn-level-select').click();
assert(!reloaded.elements.get('levels-grid').children[1].className.includes('locked'), 'Level 2 remains unlocked after refresh');

// Reset progress re-locks Levels 2–8
reloaded.elements.get('btn-reset-progress').click();
reloaded.elements.get('btn-reset-confirm').click();
const afterReset = JSON.parse(reloaded.storage.forest_fire_progress_v1);
assert(afterReset.unlockedLevels.length === 1 && afterReset.unlockedLevels[0] === 1, 'Reset re-locks Levels 2–8');

console.log('PASS: Sequential progression and localStorage persistence');
