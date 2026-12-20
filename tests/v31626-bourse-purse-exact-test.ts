// V3.1626 — bourse buy/sell limits read raw purse silver:
// forged 9000 silver invented 90 gold of buying power, NaN silver
// hid a real treasury (affordable NaN, view purse NaN), and
// negative silver subtracted gold. Limits and view now share one
// exact purse reader (half-silver steps, forged clamped 99.5,
// NaN/negative zero). Display/gate only, no economy number moved.
import { readFileSync } from 'node:fs';
import * as bourseView from '../src/game/bourseView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1626, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31626-bourse-purse-exact-test.ts'"));

const affordable = (bourseView as Record<string, unknown>)
  .bourseAffordableUnits as
  ((gold: number, silver: number | undefined, price: number) => number)
  | undefined;
ok('exact affordable helper exists', typeof affordable === 'function');
const units = (g: number, s: number | undefined, p: number) =>
  affordable ? affordable(g, s, p) : -1;

// Real purse: 1 gold + 99.5 silver at 50 silver/unit affords 3.
ok('half silver counts', units(1, 99.5, 50) === 3, String(units(1, 99.5, 50)));
// Forged silver invents nothing past the 99.5 remainder cap.
ok('forged silver clamped', units(1, 9000, 50) === 3,
  String(units(1, 9000, 50)));
// NaN silver never hides the whole gold.
ok('NaN silver keeps gold', units(10, NaN, 50) === 20,
  String(units(10, NaN, 50)));
// Negative silver never subtracts gold.
ok('negative silver zero', units(10, -5000, 50) === 20,
  String(units(10, -5000, 50)));
// Negative / NaN gold and bad price afford nothing.
ok('negative gold zero', units(-5, 99.5, 50) === 1,
  String(units(-5, 99.5, 50)));
ok('NaN gold zero', units(NaN, 50, 50) === 1, String(units(NaN, 50, 50)));
ok('bad price zero', units(10, 0, 0) === 0 && units(10, 0, NaN) === 0);

// The view purse itself: NaN silver must not poison the face.
const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const view = bourseView.boursePriceDealSourceView({
  ...fresh, gold: 10, treasurySilver: NaN,
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 2, silver: NaN },
} as never);
ok('view treasury exact', view.treasurySilver === 1000,
  String(view.treasurySilver));
ok('view palace exact', view.palaceSilver === 200, String(view.palaceSilver));
ok('view lines name purses',
  view.linesAr.includes('الشراء من الخزينة: 10 ذهب.')
  && view.linesAr.includes('عنده دلوقتي 2 ذهب.'),
  view.linesAr.join(' | '));
ok('every line under 12 words',
  view.linesAr.every((l) => l.split(/\s+/).filter(Boolean).length < 12));

// Panel limits go through the exact helper, never raw silver.
const panel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('panel uses exact helper',
  panel.includes('bourseAffordableUnits(state.gold, state.treasurySilver, buyPrice)')
  && panel.includes(
    'bourseAffordableUnits(state.palaceOfPeople.gold, state.palaceOfPeople.silver, sellPrice)'));
ok('panel raw silver gone',
  !panel.includes('(state.treasurySilver ?? 0)) / buyPrice')
  && !panel.includes('(state.palaceOfPeople.silver ?? 0)) / sellPrice'));

// 60-tick simulation stays sound.
let s = fresh;
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
