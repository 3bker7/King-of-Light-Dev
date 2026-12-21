// V3.1801 — population details face printed bare counts with no
// counted noun: retained ledger months «المحفوظ دلوقتي 11 )», camp
// residents «سكان مخيم الوصول (2)», visible figure ceiling
// «وسقفها دلوقتي 11 من …», and a mismatched stored population
// «عدد السكان المخزن (11)». Now via months/citizens/figures
// helpers from the countedNounAr family (V3.1689). Display only.
import { readFileSync } from 'node:fs';
import { recordPopulationCauses } from '../src/game/family';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationRegisteredVisibleTransitionView } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1801, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31801-population-details-counted-noun-test.ts'"));

const NOW = 1_700_000_000_000;
const fresh = createFreshGameState(NOW, NOW, undefined, true, undefined, true);

const ledgerOf = (n: number) => {
  let ledger = recordPopulationCauses([], fresh.totalMonths, { births: 1 });
  for (let m = 1; m < n; m += 1) {
    ledger = recordPopulationCauses(
      ledger, fresh.totalMonths + m, { births: 1 });
  }
  return n === 0 ? [] : ledger;
};
const ledgerLine = (n: number) => populationRegisteredVisibleTransitionView(
  { ...fresh, populationLedger: ledgerOf(n) } as GameState,
).linesAr.find((l) => l.startsWith('والمحفوظ دلوقتي')) ?? '';
ok('zero retained months counted',
  ledgerLine(0).includes('المحفوظ دلوقتي 0 شهر'), ledgerLine(0));
ok('one retained month singular',
  ledgerLine(1).includes('المحفوظ دلوقتي 1 شهر'), ledgerLine(1));
ok('two retained months dual',
  ledgerLine(2).includes('المحفوظ دلوقتي 2 شهران'), ledgerLine(2));
ok('three retained months plural',
  ledgerLine(3).includes('المحفوظ دلوقتي 3 أشهر'), ledgerLine(3));
ok('eleven retained months singular',
  ledgerLine(11).includes('المحفوظ دلوقتي 11 شهر'), ledgerLine(11));
ok('cap still named',
  populationRegisteredVisibleTransitionView(
    { ...fresh, populationLedger: ledgerOf(11) } as GameState,
  ).linesAr.some((l) => l.includes('آخر 24 شهر حركة بس')));

const campLine = (n: number) => populationRegisteredVisibleTransitionView(
  {
    ...fresh,
    camp: {
      cubeId: null,
      residentIds: fresh.citizens.slice(0, n).map((c) => c.id),
    },
  } as GameState,
).linesAr.find((l) => l.includes('مخيم الوصول')) ?? '';
ok('one camp resident counted',
  campLine(1).includes('ساكن مخيم الوصول: 1 مواطن'), campLine(1));
ok('two camp residents dual',
  campLine(2).includes('ساكنا مخيم الوصول: 2 مواطنان'), campLine(2));
ok('three camp residents plural',
  campLine(3).includes('سكان مخيم الوصول: 3 مواطنين'), campLine(3));

const manyCitizens = Array.from({ length: 40 }, (_, i) => ({
  ...fresh.citizens[i % fresh.citizens.length], id: 10000 + i,
}));
const ceilingLine = populationRegisteredVisibleTransitionView(
  { ...fresh, citizens: manyCitizens, population: 40 } as GameState,
).linesAr.find((l) => l.startsWith('وسقفها دلوقتي')) ?? '';
ok('visible ceiling counted figures',
  ceilingLine.includes('وسقفها دلوقتي 36 شكلًا'), ceilingLine);
const allVisibleLine = populationRegisteredVisibleTransitionView(
  fresh,
).linesAr.find((l) => l.startsWith('وسقفها دلوقتي')) ?? '';
ok('all-visible ceiling counted figures',
  allVisibleLine.includes(
    `وسقفها دلوقتي ${fresh.citizens.length} `)
  && !allVisibleLine.includes(
    `وسقفها دلوقتي ${fresh.citizens.length} وهو`),
  allVisibleLine);

const mismatchLine = populationRegisteredVisibleTransitionView(
  { ...fresh, population: 11 } as GameState,
).linesAr.find((l) => l.includes('عدد السكان المخزن')) ?? '';
ok('stored population counted',
  mismatchLine.includes('عدد السكان المخزن (11 مواطنًا)'), mismatchLine);

for (const [label, line] of [
  ['ledger11', ledgerLine(11)], ['camp2', campLine(2)],
  ['ceiling', ceilingLine], ['mismatch', mismatchLine],
] as const) {
  for (const part of line.split('\n')) {
    ok(`line under 12 words ${label}`, words(part) < 12, part);
  }
}

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('source counted',
  !src.includes('دلوقتي ${ledger.length} )')
  && !src.includes('سكان مخيم الوصول (${campResidents})')
  && !src.includes('وسقفها دلوقتي ${visibleFigureCeiling}')
  && !src.includes('عدد السكان المخزن (${storedPopulation})')
  && src.includes('monthsCountAr(ledger.length)')
  && src.includes('citizensCountAr(campResidents)')
  && src.includes('figuresCountAr(visibleFigureCeiling)')
  && src.includes('citizensCountAr(storedPopulation)'));

let state = createFreshGameState(NOW, NOW, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
