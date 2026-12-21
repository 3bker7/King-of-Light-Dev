// V3.1943 — the away-report health block printed its recovered and
// disease-death counts bare («2 تعافيا», «توفي 2 بمرض»), while the
// sibling lines name their patients via the countedNounAr family
// (V3.1689). Both counts now name who they count.
// Display only; no health, death, or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { citizensCountAr, patientsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1943, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31943-away-health-counted-noun-test.ts'"));

const src = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('no bare recovered count left',
  !src.includes('{report.health.recovered} {recoveredVerbAr(report.health.recovered)}'));
ok('recovered names its patients',
  src.includes('تعافى {patientsCountAr(report.health.recovered)}'));
ok('no bare disease-death count left',
  !src.includes('توفي {report.health.deaths} بمرض'));
ok('disease deaths name their citizens',
  src.includes('توفي {citizensCountAr(report.health.deaths)} بمرض'));
ok('citizensCountAr imported', /citizensCountAr,/.test(src));

ok('patient forms 1/2/3/11',
  patientsCountAr(1) === '1 مريض' && patientsCountAr(2) === '2 مريضان' &&
  patientsCountAr(3) === '3 مرضى' && patientsCountAr(11) === '11 مريضًا');
ok('citizen forms 1/2/3/11',
  citizensCountAr(1) === '1 مواطن' && citizensCountAr(2) === '2 مواطنان' &&
  citizensCountAr(3) === '3 مواطنين' && citizensCountAr(11) === '11 مواطنًا');

for (const line of [
  `تعافى ${patientsCountAr(2)}`,
  `توفي ${citizensCountAr(2)} بمرض`,
  `توفي ${citizensCountAr(11)} بمرض`,
]) {
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31943 OK ${pass}/${pass}` : `v31943 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
