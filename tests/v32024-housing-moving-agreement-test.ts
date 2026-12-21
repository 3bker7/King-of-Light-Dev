// V3.2024 — the housing-office queue line printed a fixed
// plural «المنتقلون» before every waiting count («المنتقلون
// 1 مواطن», «المنتقلون 2 مواطنان»), while counted headers
// beside it agree through countedVerbAr (V3.2013–V3.2023).
// Now the label agrees too («المنتقل 1 مواطن», «المنتقلان
// 2 مواطنان», plural kept at 3, singular at 11). Display
// only; no housing rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { housingCapacityView } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2024, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32024-housing-moving-agreement-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
const TM = 100;
const template = fresh.citizens[0];
function waitingCitizens(n: number): Citizen[] {
  return Array.from({ length: n }, (_, i) => ({
    ...template,
    id: 100 + i,
    spouseId: null,
    parentIds: null,
    homeCubeId: null,
    hotelCubeId: null,
    householdId: 9000 + i,
    wealth: 0,
    memories: [],
    housingRequestMonth: TM - 3,
    marriedMonth: null,
    birthMonth: TM - 360,
  }));
}
const queueLine = (n: number): string =>
  housingCapacityView(waitingCitizens(n), [], TM).linesAr
    .find((l) => l.startsWith('طلبات الدور')) ?? '';

ok('one waiting singular label',
  queueLine(1) === 'طلبات الدور 1 طلب · المنتقل 1 مواطن · أطول انتظار 3 أشهر',
  queueLine(1));
ok('two waiting dual label',
  queueLine(2) === 'طلبات الدور 2 طلبان · المنتقلان 2 مواطنان · أطول انتظار 3 أشهر',
  queueLine(2));
ok('three waiting plural label',
  queueLine(3) === 'طلبات الدور 3 طلبات · المنتقلون 3 مواطنين · أطول انتظار 3 أشهر',
  queueLine(3));
ok('eleven waiting singular label',
  queueLine(11) === 'طلبات الدور 11 طلبًا · المنتقل 11 مواطنًا · أطول انتظار 3 أشهر',
  queueLine(11));
ok('lines each under 12 words',
  [1, 2, 3, 11].every(
    (n) => queueLine(n).split(/\s+/)
      .filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12));

const src = readFileSync('src/game/housingOffice.ts', 'utf8');
ok('source uses agreeing moving label',
  src.includes("countedVerbAr(waitingPeople, 'المنتقل', 'المنتقلان', 'المنتقلون')"));
ok('no fixed plural moving label left',
  !src.includes('· المنتقلون ${citizensCountAr(waitingPeople)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32024 OK ${pass}/${pass}` : `v32024 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
