// V3.1715 — housing-office counts printed one fixed counted
// form for every house/citizen/place/request/month count
// («4 بيت شغال», «5 مواطن», «10 مكان»), while the counted
// noun 3-10 takes the plural, 2 the dual and 11-99 the
// accusative singular. Now via countedNounAr («4 بيوت شغالة»,
// «5 مواطنين», «20 مواطنًا», «10 أماكن»). Display only.
import { readFileSync } from 'node:fs';
import { citizensCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { housingCapacityView } from '../src/game/housingOffice';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1715, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31715-housing-counted-noun-test.ts'"));

// Behavioural: founding kingdom, 4 houses / capacity 20 /
// 10 housed / 10 free / 0 homeless.
const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12));
const view = housingCapacityView(fresh.citizens, fresh.cubes, fresh.totalMonths);
const text = view.linesAr.join('\n');
ok('counts unchanged',
  view.houseUnits === 4 && view.capacity === 20 && view.homeless === 0,
  JSON.stringify(view));
ok('houses plural, capacity forms',
  text.includes('4 بيوت شغالة، كل بيت يسع 5 مواطنين، السعة 20 مواطنًا'), text);
ok('housed and free plural',
  text.includes('ساكن 10 مواطنين · فاضي 10 أماكن · أكبر فراغ بقطعة 10 أماكن'),
  text);
ok('zero homeless singular',
  text.includes('بلا بيت دائم 0 مواطن، منهم 0 مواطن في فندق')
  && text.includes('و0 مواطن بلا أي سقف، مش عدد الطلبات.'), text);
ok('housing lines under 12 words',
  view.linesAr.every((s) => words(s) < 12),
  view.linesAr.filter((s) => words(s) >= 12).join(' | '));

// Citizen forms every branch.
ok('citizen 2 dual', citizensCountAr(2) === '2 مواطنان', citizensCountAr(2));
ok('citizen 3 plural', citizensCountAr(3) === '3 مواطنين', citizensCountAr(3));
ok('citizen 11 accusative', citizensCountAr(11) === '11 مواطنًا', citizensCountAr(11));

// Source scan: no raw fixed forms left on the housing face.
const housingSrc = readFileSync('src/game/housingOffice.ts', 'utf8');
ok('no raw citizen form', !/\} مواطن[،·؛\s]/.test(housingSrc));
ok('no raw house form', !/\} بيت /.test(housingSrc));
ok('no raw place form', !/\} مكان/.test(housingSrc));
ok('no raw request form', !/\} طلب /.test(housingSrc));
ok('no raw month form', !/\} شهر/.test(housingSrc));
ok('no raw family form', !/\} أسرة /.test(housingSrc));
const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('header uses counted helpers',
  overlay.includes('requestsCountAr(housingQueue.length)')
  && overlay.includes('citizensCountAr(housingView.homeless)'));
ok('header no raw forms',
  !overlay.includes('{housingQueue.length} طلب')
  && !overlay.includes('{housingView.homeless} مواطن'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
