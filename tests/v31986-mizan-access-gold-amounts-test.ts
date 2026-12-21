// V3.1986 — the unreachable-access detector printed recorded and
// available gold bare («الخزينة: مسجل 2000، متاح 600») with no
// currency, while the arrears line right below names its silver
// through formatSilverAr and money faces name gold/silver exactly.
// Now both amounts name their money through formatGoldAmountAr
// («مسجل 2000 ذهب، متاح 600 ذهب و50 فضة»). Display only; no
// detector threshold or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runMizanDetectors } from '../src/game/mizanDetectors';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { MizanMonthSnapshot } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1986, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31986-mizan-access-gold-amounts-test.ts'"));

const snap = (): MizanMonthSnapshot => ({
  totalMonths: 10, basketIndex: 100, foodBasketIndex: 100, assetIndex: 100,
  silverRatioPct: null, arrearsSilver: 150,
  entities: [
    { id: 'treasury', recorded: 2000, available: 600.5 },
    { id: 'bank', recorded: 2.5, available: 1 },
  ],
  waitingByTheme: {}, vacantThemes: [],
});
const detail = runMizanDetectors([snap(), snap()])
  .find((r) => r.id === 'unreachable_access')?.detailAr ?? '';
const lines = detail.split('\n');

ok('treasury amounts name gold and silver',
  lines.some((l) =>
    l === 'الخزينة: مسجل 2000 ذهب، متاح 600 ذهب و50 فضة (فجوة 70٪).'),
  detail);
ok('bank amounts name gold and silver',
  lines.some((l) =>
    l === 'البنك: مسجل 2 ذهب و50 فضة، متاح 1 ذهب (فجوة 60٪).'),
  detail);
ok('no bare recorded/available amounts',
  !/مسجل [\d.]+، متاح [\d.]+ \(/.test(detail), detail);
ok('helper exact half-silver',
  formatGoldAmountAr(2000) === '2000 ذهب'
  && formatGoldAmountAr(600.5) === '600 ذهب و50 فضة'
  && formatGoldAmountAr(0.5) === '50 فضة');
ok('lines each under 12 words',
  lines.every((l) => l.split(/\s+/).filter(Boolean).length < 12), detail);

const src = readFileSync('src/game/mizanDetectors.ts', 'utf8');
ok('source uses gold formatter',
  src.includes('مسجل ${formatGoldAmountAr(e.recorded)}')
  && src.includes('متاح ${formatGoldAmountAr(e.available)}'));
ok('no bare amounts in source',
  !src.includes('مسجل ${e.recorded}، متاح ${e.available}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31986 OK ${pass}/${pass}` : `v31986 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
