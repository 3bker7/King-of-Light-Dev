// V3.1915 — defection stage lines in satisfaction details printed
// bare counts («تذمّر الأسرة 2 ، وتحذير انشقاق 3») with no counted
// noun, while recorded departures in the same block and the
// defection report name families via familiesCountAr. Name them.
// Display only; no defection or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionMigrationView } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1915, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31915-defection-stage-family-counts-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const households: Record<number, { stage: number }> = {};
let id = 1;
for (const [stage, count] of [[1, 2], [2, 3], [3, 11], [4, 1]] as const)
  for (let i = 0; i < count; i++) households[id++] = { stage };
const state = {
  ...fresh,
  defection: {
    households, lastMonth: 0, shieldedMonths: 0,
    lastShieldMonth: null, pendingShieldReport: false, departures: [],
  },
} as typeof fresh;
const lines = satisfactionMigrationView(state).linesAr;
const joined = lines.join('\n');

ok('stage1 families named', joined.includes('تذمّر الأسرة: 2 أسرتان'), joined);
ok('stage2 families named', joined.includes('تحذير انشقاق: 3 أسر'), joined);
ok('stage3 families named',
  joined.includes('تحذير أخير قبل الانشقاق: 11 أسرة'), joined);
ok('stage4 families named',
  joined.includes('الأسرة جاهزة للانشقاق: 1 أسرة'), joined);
ok('no bare stage counts',
  !/تذمّر الأسرة \d+/.test(joined) &&
  !/تحذير انشقاق \d+/.test(joined) &&
  !/قبل الانشقاق \d+/.test(joined) &&
  !/جاهزة للانشقاق \d+/.test(joined), joined);

for (const line of lines.filter((l) =>
  l.includes('تذمّر') || l.includes('تحذير') || l.includes('جاهزة')))
  ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('stages named via familiesCountAr',
  src.includes('familiesCountAr(stageCounts[1])') &&
  src.includes('familiesCountAr(stageCounts[2])') &&
  src.includes('familiesCountAr(stageCounts[3])') &&
  src.includes('familiesCountAr(stageCounts[4])'));
ok('no bare stage templates',
  !src.includes('${stageCounts[1]}') &&
  !src.includes('${stageCounts[2]}') &&
  !src.includes('${stageCounts[3]}') &&
  !src.includes('${stageCounts[4]}'));

let t = fresh;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31915 OK ${pass}/${pass}` : `v31915 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
