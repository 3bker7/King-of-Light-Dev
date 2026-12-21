// V3.2046 — housing-office queue line printed fixed plural
// header «طلبات الدور 1 طلب» / «2 طلبان» / «11 طلبًا» while the
// counted noun itself agrees via requestsCountAr; header now
// counted via countedVerbAr, matching counted headers
// V3.2013–V3.2045. Display only; no housing rule or
// frozen-economy number moves.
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
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2046, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32046-housing-queue-header-agreement-test.ts'"));

const src = readFileSync('src/game/housingOffice.ts', 'utf8');
ok('source header counted',
  src.includes(
    "countedVerbAr(queue.length, 'طلب الدور', 'طلبا الدور', 'طلبات الدور')"));
ok('source fixed plural gone',
  !src.includes('`طلبات الدور ${requestsCountAr(queue.length)}'));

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
    .find((l) => l.includes('أطول انتظار')) ?? '';

ok('1 singular header',
  queueLine(1) === 'طلب الدور 1 طلب · المنتقل 1 مواطن · أطول انتظار 3 أشهر',
  queueLine(1));
ok('2 dual header',
  queueLine(2) === 'طلبا الدور 2 طلبان · المنتقلان 2 مواطنان · أطول انتظار 3 أشهر',
  queueLine(2));
ok('3 plural header kept',
  queueLine(3) === 'طلبات الدور 3 طلبات · المنتقلون 3 مواطنين · أطول انتظار 3 أشهر',
  queueLine(3));
ok('11 singular header',
  queueLine(11) === 'طلب الدور 11 طلبًا · المنتقل 11 مواطنًا · أطول انتظار 3 أشهر',
  queueLine(11));
ok('lines under 12 words',
  [1, 2, 3, 11].every((n) => words(queueLine(n)) < 12));

// 60-tick simulation stays sound.
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
