// V3.2036 — material-chain pulse header printed fixed plural
// «المقاعد العاملة: 1 مقعد» / «2 مقعدان» / «11 مقعدًا», while
// counted headers agree via countedVerbAr (V3.2013–V3.2035).
// Display only; no seat or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { countedVerbAr, seatsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveMaterialChainPulse } from '../src/game/materialChains';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2036, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32036-chain-staffed-seats-header-agreement-test.ts'"));

const header = (n: number) =>
  `${countedVerbAr(n, 'المقعد العامل', 'المقعدان العاملان', 'المقاعد العاملة')}: ${seatsCountAr(n)}`;
ok('header forms 0/1/2/3/11',
  header(0) === 'المقاعد العاملة: 0 مقعد'
  && header(1) === 'المقعد العامل: 1 مقعد'
  && header(2) === 'المقعدان العاملان: 2 مقعدان'
  && header(3) === 'المقاعد العاملة: 3 مقاعد'
  && header(11) === 'المقعد العامل: 11 مقعدًا',
  [0, 1, 2, 3, 11].map(header).join(' | '));

const state: any = createFreshGameState(1_700_000_000_000, 4242);
// V3.2597: fresh state has a shop but no sea; the generic
// shop no longer counts as a fish building, so place a
// real (unstaffed) sea for the zero-seats reading.
Object.assign(state.cubes.find((c: any) => c.id === 128),
  { themeId: 'sea', secondThemeId: null, owner: 'player' });
state.citizens = []; state.population = 0;
const fish = deriveMaterialChainPulse(state).chains
  .find((c) => c.id === 'fish');
ok('fish chain zero seats plural header kept',
  !!fish && fish.staffedSeats === 0
  && fish.lineAr.includes('المقاعد العاملة: 0 مقعد'),
  fish?.lineAr);
ok('chain lines under 12 words',
  !!fish && fish.lineAr.split('\n').every((l) =>
    l.split(/\s+/).filter(Boolean).length < 12),
  fish?.lineAr);

const src = readFileSync('src/game/materialChains.ts', 'utf8');
ok('source counts staffed-seats header',
  src.includes(
    "countedVerbAr(staffedSeats, 'المقعد العامل', 'المقعدان العاملان', 'المقاعد العاملة')"));
ok('no fixed plural header left',
  !src.includes('`المقاعد العاملة: ${seatsCountAr(staffedSeats)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32036 OK ${pass}/${pass}` : `v32036 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
