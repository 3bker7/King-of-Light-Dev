// V3.1978 — material-chain pulse printed staffed seats as a
// bare number («مقاعد عاملة 0 · مخزون 0 وحدة») with no counted
// noun, while the stock beside it names its units. Now via
// seatsCountAr. Display only; no seat or frozen-economy
// number moves.
import { readFileSync } from 'node:fs';
import { seatsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveMaterialChainPulse } from '../src/game/materialChains';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1978, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31978-chain-staffed-seats-count-test.ts'"));

ok('seats 0/1/2/3/11 forms',
  seatsCountAr(0) === '0 مقعد' && seatsCountAr(1) === '1 مقعد'
  && seatsCountAr(2) === '2 مقعدان' && seatsCountAr(3) === '3 مقاعد'
  && seatsCountAr(11) === '11 مقعدًا');

const state: any = createFreshGameState(1_700_000_000_000, 4242);
// V3.2597: fresh state has a shop but no sea; the generic
// shop no longer counts as a fish building, so place a
// real (unstaffed) sea for the zero-seats reading.
Object.assign(state.cubes.find((c: any) => c.id === 128),
  { themeId: 'sea', secondThemeId: null, owner: 'player' });
state.citizens = []; state.population = 0;
const fish = deriveMaterialChainPulse(state).chains
  .find((c) => c.id === 'fish');
ok('fish chain built with zero staffed seats',
  !!fish && fish.buildings > 0 && fish.staffedSeats === 0,
  JSON.stringify(fish));
ok('staffed seats named with counted noun',
  !!fish && fish.lineAr.includes('المقاعد العاملة: 0 مقعد'),
  fish?.lineAr);
ok('no bare staffed-seat number left',
  !!fish && !/مقاعد عاملة \d/.test(fish.lineAr), fish?.lineAr);
ok('chain lines under 12 words',
  !!fish && fish.lineAr.split('\n').every((l) =>
    l.split(/\s+/).filter(Boolean).length < 12),
  fish?.lineAr);

const src = readFileSync('src/game/materialChains.ts', 'utf8');
ok('source uses seatsCountAr for staffed seats',
  src.includes(': ${seatsCountAr(staffedSeats)}'));
ok('no bare staffedSeats interpolation left',
  !src.includes('مقاعد عاملة ${staffedSeats}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31978 OK ${pass}/${pass}` : `v31978 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
