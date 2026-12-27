// V3.2753 — heal new stale GAME_VERSION pins (dev only).
// Proven at head V3.2752 (37bccaa): `npm run check:curated`
// FAILed — four slice tests (v32745, v32746, v32748, v32749)
// pinned an exact old GAME_VERSION beyond the shrink-only
// ratchet baseline, and running v32748/v32749 exited 1 on
// the version assert alone. Owner movement/waiting defect
// was already fixed in V3.2749 and slices 4-10 landed
// V3.2744-V3.2751 + clarity V3.2752, so this is the smallest
// proven next defect. Law: slice guards assert a version
// FLOOR (>= slice version), never an exact pin; no curated
// stale pin may exist beyond the recorded baseline.
// No game/economy behaviour changes. Public V0.08
// untouched; Ahmed device proof owed; no owner closure.
import { existsSync, readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2753',
  Number(GAME_VERSION.replace('V3.', '')) >= 2753, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32753-curated-stale-pin-heal-test.ts'"));

// The four healed guards use floors, not exact pins.
for (const [file, floor] of [
  ['tests/v32745-province-panel-portrait-anchor-test.ts', 2745],
  ['tests/v32746-palace-overlay-test.ts', 2746],
  ['tests/v32748-advisor-actionability-test.ts', 2748],
  ['tests/v32749-owner-walk-waiting-test.ts', 2749],
] as const) {
  const src = readFileSync(file, 'utf8');
  ok(`${file} floor >= ${floor}, no exact pin`,
    src.includes(`>= ${floor}`) &&
    !/GAME_VERSION\s*===\s*'V3\.\d+'/.test(src));
}

// Mirror check:curated: no stale pin beyond the baseline,
// and no healed entry left in the baseline (shrink-only).
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
const curated = [...runner.matchAll(/'(tests\/[^']+\.ts)'/g)]
  .map((m) => m[1]);
const current = Number(GAME_VERSION.replace('V3.', ''));
const stale = curated.filter((p) => {
  if (!existsSync(p)) return false;
  const src = readFileSync(p, 'utf8');
  return [...src.matchAll(/GAME_VERSION\s*===\s*'V3\.(\d+)'/g)]
    .some((m) => Number(m[1]) !== current);
});
const baseline: string[] = JSON.parse(readFileSync(
  'scripts/curated-stale-pin-baseline.json', 'utf8')).files ?? [];
const baselineSet = new Set(baseline);
const newStale = stale.filter((p) => !baselineSet.has(p));
console.log(`MEASURE curated=${curated.length} stale=${stale.length} baseline=${baseline.length} newStale=${newStale.length}`);
ok('no stale pin beyond ratchet baseline', newStale.length === 0,
  newStale.slice(0, 5).join(','));
ok('baseline shrink-only (no healed entries left)',
  baseline.every((p) => stale.includes(p)));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
