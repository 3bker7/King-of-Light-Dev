// V3.1792 — the unmet-food business signal printed a fixed
// accusative singular and plural verb for every count
// («2 فردًا من الأسر لم يجدوا», «3 فردًا»), while 1 takes the
// singular verb, 2 the dual, 3-10 the plural noun and 11-99 the
// accusative singular. Now via a new individualsCountAr from
// the countedNounAr family (V3.1689) with verb agreement on
// both faces (income-gap and plain). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1792, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31792-unmet-food-individuals-counted-noun-test.ts'"));

const mod = await import('../src/game/countNounAr') as Record<string, unknown>;
const indAr = mod.individualsCountAr as
  ((n: number) => string) | undefined;
ok('individualsCountAr exists', typeof indAr === 'function');

const cases: Array<[number, string, string]> = [
  [1, '1 فرد', 'لم يجد'],
  [2, '2 فردان', 'لم يجدا'],
  [3, '3 أفراد', 'لم يجدوا'],
  [11, '11 فردًا', 'لم يجدوا'],
  [103, '103 أفراد', 'لم يجدوا'],
];
for (const [n, want, verb] of cases) {
  const got = indAr ? indAr(n) : '(missing helper)';
  ok(`individuals ${n}`, got === want, got);
  const signals = computeBusinessSignals({
    cubes: [],
    chains: {} as never,
    warehouse: {} as never,
    citizens: [],
    totalMonths: 1,
    lastMonthStats: { unmetFood: n } as never,
    staffedSlots: new Set<string>(),
  });
  const food = signals.find((s) => s.kind === 'food');
  const line = food?.reasonAr.split('\n')[0] ?? '(no food signal)';
  ok(`signal face ${n}`,
    line === `${want} من الأسر ${verb} طعامًا الشهر الماضي`, line);
  ok(`line under 12 words: ${line}`, words(line) < 12);
}

const src = readFileSync('src/game/businessSignals.ts', 'utf8');
ok('no fixed فردًا face remains',
  !src.includes('${unmetFood} فردًا من الأسر لم يجدوا'),
  'fixed فردًا face still present');
ok('both faces use individualsCountAr',
  (src.match(/individualsCountAr\(unmetFood\)/g) ?? []).length >= 2);

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
