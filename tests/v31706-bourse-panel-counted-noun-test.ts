// V3.1706 — bourse panel printed one fixed counted form
// for every month/day/unit count («3 شهر», «3 يوم»,
// «3 وحدة»), while Arabic 3-10 takes the plural, 2 the
// dual, 1 the singular and 11-99 the accusative singular
// via the V3.1689 countedNounAr helper. Display only.
import { readFileSync } from 'node:fs';
import { daysCountAr, monthsCountAr, unitsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1706, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31706-bourse-panel-counted-noun-test.ts'"));

ok('month forms',
  monthsCountAr(1) === '1 شهر' && monthsCountAr(2) === '2 شهران' &&
  monthsCountAr(3) === '3 أشهر' && monthsCountAr(11) === '11 شهر',
  monthsCountAr(3));
ok('day forms',
  daysCountAr(1) === '1 يوم' && daysCountAr(2) === '2 يومان' &&
  daysCountAr(3) === '3 أيام' && daysCountAr(11) === '11 يوم',
  daysCountAr(3));
ok('unit forms',
  unitsCountAr(1) === '1 وحدة' && unitsCountAr(2) === '2 وحدتان' &&
  unitsCountAr(3) === '3 وحدات' && unitsCountAr(11) === '11 وحدة',
  unitsCountAr(3));

// Source scan: every month/day/unit face on the panel uses
// the helper and no raw fixed-form count remains.
const src = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('treasury cover uses helper',
  src.includes('monthsCountAr(gauges.treasuryCoverMonths)'));
ok('basics cover uses helper',
  src.includes('daysCountAr(gauges.basicsCoverageDays)'));
ok('dwell uses helper',
  src.includes('{monthsCountAr(gauges.valueDwellMonths)}'));
ok('cash cover uses helper',
  src.includes('{daysCountAr(c.privateSolvency?.cashCoverDays ?? 0)}'));
ok('stock uses helper', src.includes('{unitsCountAr(stock)}'));
ok('storage room uses helper',
  src.includes('يكفي {unitsCountAr(storageRoom)} بس دلوقتي'));
ok('palace max sell uses helper',
  src.includes('يكفي يشتري ${unitsCountAr(palaceMaxSell)} دلوقتي'));
ok('no raw month/day/unit count in panel source',
  !/\} (شهر|يوم|وحدة)(?![\u0600-\u06FF])/.test(src) &&
  !/\$\{[^}]*\} (شهر|يوم|وحدة)(?![\u0600-\u06FF])/.test(src),
  'raw counted form remains');

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
