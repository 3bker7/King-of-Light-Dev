// V3.1971 — the housing panel's stale-record line printed a
// fixed plural adjective after every count («قيد سكن قديم:
// 1 قيد، مش محسوبين ساكنين»): the adjective never agreed
// with the singular. Now countedVerbAr (V3.1812) carries it
// («محسوب ساكن» / «محسوبان ساكنان» / «محسوبين ساكنين»).
// Display only; no stale count or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { housingCapacityView } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1971, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31971-stale-record-adjective-test.ts'"));

const fresh: any = createFreshGameState(Date.UTC(2026, 11, 15, 12));
const TM = fresh.totalMonths;
const palaceCube = fresh.cubes.find((c: any) => c.themeId === 'palace');
function staleLine(count: number): string {
  const citizens = Array.from({ length: count }, (_, i) => ({
    ...fresh.citizens[0],
    id: 9100 + i,
    spouseId: null, parentIds: null,
    jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
    homeCubeId: palaceCube.id, hotelCubeId: null,
    householdId: 9100 + i, housingRequestMonth: null,
    birthMonth: TM - 30,
  }));
  const view = housingCapacityView(citizens, fresh.cubes, TM);
  return view.linesAr.find((l: string) => l.includes('قيد سكن قديم')) ?? '';
}

ok('singular adjective agrees', staleLine(1)
  === 'قيد سكن قديم: 1 قيد، مش محسوب ساكن.', staleLine(1));
ok('dual adjective agrees', staleLine(2)
  === 'قيد سكن قديم: 2 قيدان، مش محسوبان ساكنان.', staleLine(2));
ok('plural adjective agrees', staleLine(3)
  === 'قيد سكن قديم: 3 قيود، مش محسوبين ساكنين.', staleLine(3));
ok('eleven back to singular', staleLine(11)
  === 'قيد سكن قديم: 11 قيدًا، مش محسوب ساكن.', staleLine(11));
ok('stale line under 12 words',
  [1, 2, 3, 11].every((n) =>
    staleLine(n).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/housingOffice.ts', 'utf8');
ok('source uses agreeing adjective helper',
  src.includes("countedVerbAr(staleHomeRecords, 'محسوب ساكن',"));
ok('no fixed plural adjective after count',
  !src.includes('مش محسوبين ساكنين.`'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31971 OK ${pass}/${pass}` : `v31971 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
