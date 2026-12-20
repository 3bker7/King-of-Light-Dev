// V3.1544 — wage-arrears silver settles in half-silver steps to
// 99.5 and every face reads the exact half, but the monthly Mizan
// snapshot floored the arrears remainder at whole silver and its
// revive floored again: half-silver arrears alone vanished from
// the unreachable-access detector, and mixed arrears hid the half
// behind a raw whole-silver count.
import { readFileSync } from 'node:fs';
import {
  runMizanDetectors,
  sanitizeMizanSnapshotsOnHydrate,
} from '../src/game/mizanDetectors';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { MizanMonthSnapshot } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1544, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31544-mizan-arrears-half-silver-test.ts'"));

const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
ok('monthly snapshot keeps arrears half silver',
  monthly.includes('Math.min(99.5, Math.max(0, Math.round(wageRes.arrears.silver * 2) / 2))'));

function snap(over: Partial<MizanMonthSnapshot> = {}): MizanMonthSnapshot {
  return {
    totalMonths: 7,
    basketIndex: 100,
    foodBasketIndex: 100,
    assetIndex: 100,
    silverRatioPct: null,
    valueDwellMonths: null,
    arrearsSilver: 0,
    entities: [],
    waitingByTheme: {},
    vacantThemes: [],
    ...over,
  };
}
const stuck = [
  { id: 'treasury', recorded: 1000, available: 500 },
] as MizanMonthSnapshot['entities'];

const halfAlone = runMizanDetectors([
  snap({ entities: stuck, arrearsSilver: 0.5 }),
  snap({ entities: stuck, arrearsSilver: 0.5 }),
]).find((d) => d.id === 'unreachable_access')!;
ok('half-silver arrears alone keep detector active',
  halfAlone.active, halfAlone.detailAr);
ok('detector names half silver alone',
  halfAlone.detailAr.includes('متأخرات أجور مجمعة 0.5 فضة قائمة.'),
  halfAlone.detailAr);

const mixed = runMizanDetectors([
  snap({ entities: stuck, arrearsSilver: 298.5 }),
  snap({ entities: stuck, arrearsSilver: 298.5 }),
]).find((d) => d.id === 'unreachable_access')!;
ok('detector names mixed arrears in gold and half silver',
  mixed.detailAr.includes('متأخرات أجور مجمعة 2 ذهب و98.5 فضة قائمة.'),
  mixed.detailAr);
ok('detector lines under 12 words',
  mixed.detailAr.split('\n').every(
    (l) => l.split(/\s+/).filter(Boolean).length < 12),
  mixed.detailAr);

const revived = sanitizeMizanSnapshotsOnHydrate([
  snap({ arrearsSilver: 298.5 }),
  snap({ arrearsSilver: 0.5 }),
]);
ok('revive keeps arrears half silver',
  revived[0]?.arrearsSilver === 298.5 && revived[1]?.arrearsSilver === 0.5,
  JSON.stringify(revived.map((s) => s.arrearsSilver)));

const whole = runMizanDetectors([
  snap({ entities: stuck, arrearsSilver: 250 }),
  snap({ entities: stuck, arrearsSilver: 250 }),
]).find((d) => d.id === 'unreachable_access')!;
ok('whole arrears named in gold and silver',
  whole.detailAr.includes('متأخرات أجور مجمعة 2 ذهب و50 فضة قائمة.'),
  whole.detailAr);

const NOW = 1_700_000_000_000;
let s: any = createFreshGameState(NOW, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n==== V31544 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
