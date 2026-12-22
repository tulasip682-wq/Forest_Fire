/**
 * tests/run-all.js
 * Runs all per-level verification tests (Levels 1–8) and progression tests.
 */
const { execFileSync } = require('child_process');
const path = require('path');

const testFiles = [
  'level-1.test.js',
  'level-2.test.js',
  'level-3.test.js',
  'level-4.test.js',
  'level-5.test.js',
  'level-6.test.js',
  'level-7.test.js',
  'level-8.test.js',
  'progression.test.js'
];

for (const file of testFiles) {
  const fullPath = path.join(__dirname, file);
  const out = execFileSync(process.execPath, [fullPath], { encoding: 'utf8' });
  process.stdout.write(out);
}

console.log(`\nALL ${testFiles.length} TEST SUITES PASSED!`);
