// V3.1271 — legacy tests pinned the version with a STRING comparison
// (Number(GAME_VERSION.split('.')[1]) >= 815), which broke the day the version crossed
// V3.1000: lexicographically 'V3.1270' < 'V3.815', so 30 old guards
// failed their version stamp while the game was in fact far newer.
// Root: stale test comparison, not a player face or game logic.
// Fix: every >= version pin compares the numeric suffix, the pattern
// current guards already use. No assertion weakened (same threshold),
// no game code, face text, or economy number changed.
import { readdirSync, readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

const num = Number(GAME_VERSION.split('.')[1]);
ok('version bumped', num >= 1271, GAME_VERSION);
ok('numeric compare beats the old string trap',
  num >= 815 && !('V3.1270' >= 'V3.815'));

const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31271-version-compare-numeric-test.ts'"));

// No test may pin the version with a lexicographic >= comparison.
const offenders: string[] = [];
const numericPins: string[] = [];
for (const f of readdirSync('tests')) {
  if (!f.endsWith('.ts') || f === 'v31271-version-compare-numeric-test.ts') continue;
  const src = readFileSync(`tests/${f}`, 'utf8');
  if (/GAME_VERSION >= 'V3\.\d+'/.test(src)) offenders.push(f);
  if (/Number\(GAME_VERSION\.split\('\.'\)\[1\]\) >= \d+/.test(src)) numericPins.push(f);
}
ok('no string >= version pin remains in any test', offenders.length === 0,
  offenders.join(','));
ok('converted family uses numeric pins (>=30 files)', numericPins.length >= 30,
  String(numericPins.length));

// Every converted threshold is truly met by the current version.
const thresholds = numericPins.flatMap((f) =>
  [...readFileSync(`tests/${f}`, 'utf8')
    .matchAll(/Number\(GAME_VERSION\.split\('\.'\)\[1\]\) >= (\d+)/g)]
    .map((m) => Number(m[1])));
ok('all numeric thresholds met by current version',
  thresholds.length > 0 && thresholds.every((t) => num >= t),
  `max=${Math.max(...thresholds)} num=${num}`);

// 60-tick simulation: no crash, clock advances.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks run without crash', sim.clock.totalGameSeconds > 0,
  `total=${sim.clock.totalGameSeconds}`);

console.log(`\n==== V31271 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
