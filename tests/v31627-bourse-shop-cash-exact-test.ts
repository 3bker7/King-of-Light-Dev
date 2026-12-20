// V3.1627 — bourse shop-request cash read raw purse silver:
// cashSilverOf in BoursePanel added raw treasurySilver / wageSilver,
// so forged 9000 silver invented 90 gold of shop buying power in
// standing requests, NaN silver poisoned the request count, and
// negative silver subtracted real gold. Owner cash now shares the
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1627, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31627-bourse-shop-cash-exact-test.ts'"));

const cashOf = (bourseView as Record<string, unknown>)
  .bourseCashSilverOf as
  ((state: never, owner: string) => number) | undefined;
ok('exact owner-cash helper exists', typeof cashOf === 'function');

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const citizen = fresh.citizens[0];
const stateWith = (gold: number, treasurySilver: number,
  wealth: number, wageSilver: number) => ({
  ...fresh, gold, treasurySilver,
  citizens: fresh.citizens.map((c, i) =>
    i === 0 ? { ...c, wealth, wageSilver } : c),
}) as never;
const cash = (s: never, owner: string) => cashOf ? cashOf(s, owner) : -1;

// Treasury shop: half silver counts, forged invents nothing.
ok('treasury half silver counts',
  cash(stateWith(1, 99.5, 0, 0), 'treasury') === 199.5);
ok('treasury forged silver clamped',
  cash(stateWith(1, 9000, 0, 0), 'treasury') === 199.5,
  String(cash(stateWith(1, 9000, 0, 0), 'treasury')));
ok('treasury NaN silver keeps gold',
  cash(stateWith(10, NaN, 0, 0), 'treasury') === 1000);
ok('treasury negative silver zero',
  cash(stateWith(10, -5000, 0, 0), 'treasury') === 1000);

// Citizen-owned shop: same exact purse law on wealth + wageSilver.
ok('citizen half silver counts',
  cash(stateWith(0, 0, 2, 99.5), citizen.id) === 299.5);
ok('citizen forged silver clamped',
  cash(stateWith(0, 0, 2, 9000), citizen.id) === 299.5,
  String(cash(stateWith(0, 0, 2, 9000), citizen.id)));
ok('citizen NaN silver keeps gold',
  cash(stateWith(0, 0, 3, NaN), citizen.id) === 300);
ok('citizen negative silver zero',
  cash(stateWith(0, 0, 3, -5000), citizen.id) === 300);
ok('unknown owner zero',
  cash(stateWith(10, 50, 3, 50), 'nobody-here') === 0);

// Panel routes shop cash through the exact helper, never raw silver.
const panel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('panel uses exact owner cash',
  panel.includes('bourseCashSilverOf(state, owner)'));
ok('panel raw owner silver gone',
  !panel.includes('Math.max(0, state.treasurySilver ?? 0)')
  && !panel.includes('Math.max(0, c.wageSilver ?? 0)'));

// 60-tick simulation stays sound.
let s = fresh;
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
