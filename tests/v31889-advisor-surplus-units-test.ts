// V3.1889 — advisor warehouse-surplus recommendation printed
// the sell quantity bare («بِع 2 خشب بالبورصة») while the
// reserve twin in the same line names its units («احتياطي
// 20 وحدة»). Now the sell quantity uses unitsObjectCountAr
// (object dual after the verb: «2 وحدتين»). Display only;
// no price or frozen-economy number changes.
import { readFileSync } from 'node:fs';
import { adviseFax } from '../src/game/advisor';
import { unitsObjectCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1889, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31889-advisor-surplus-units-test.ts'"));

// Object forms: dual accusative after the verb «بِع».
ok('units object 1', unitsObjectCountAr(1) === '1 وحدة', unitsObjectCountAr(1));
ok('units object 2 dual', unitsObjectCountAr(2) === '2 وحدتين', unitsObjectCountAr(2));
ok('units object 3', unitsObjectCountAr(3) === '3 وحدات', unitsObjectCountAr(3));
ok('units object 11', unitsObjectCountAr(11) === '11 وحدة', unitsObjectCountAr(11));

// Behavioural: missed-installment fax + active loan + level 2 +
// wood surplus 2 above the 20 reserve, priced at/above base.
function surplusAdvice(woodQty: number): string {
  const s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
  const state: GameState = {
    ...s,
    level: 2,
    bankLoans: [{
      id: 'loan-1', principal: 100, repayable: 100, termMonths: 6,
      startMonth: 1, monthsElapsed: 1, collateralCubeIds: [],
      missedCount: 1, deferredDue: 0, paidSoFar: 10, status: 'active',
    }],
    warehouse: Object.fromEntries(
      Object.keys(s.warehouse).map((k) => [k, k === 'wood' ? woodQty : 0]),
    ) as GameState['warehouse'],
    prices: { ...s.prices, wood: 99 },
  };
  return adviseFax(
    { id: 'fax-missed-1', month: 1, office: 'bank', textAr: 'تعثر قسط', status: 'unread' },
    state,
  ).recommendationAr;
}

const dual = surplusAdvice(22);
ok('surplus 2 names object units', dual.includes('بِع 2 وحدتين الخشب بالبورصة'), dual);
ok('surplus 2 keeps reserve units', dual.includes('يبقى احتياطي 20 وحدة'), dual);
const few = surplusAdvice(23);
ok('surplus 3 names units', few.includes('بِع 3 وحدات الخشب بالبورصة'), few);
const many = surplusAdvice(31);
ok('surplus 11 names units', many.includes('بِع 11 وحدة الخشب بالبورصة'), many);
for (const line of [dual, few, many]) {
  ok(`line under 12 words: ${line}`, words(line) < 12, String(words(line)));
}

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('no bare surplus sell quantity',
  !advisor.includes('بِع ${surplus.surplusQty} ${resLabel}'));
ok('sell quantity uses unitsObjectCountAr',
  advisor.includes('بِع ${unitsObjectCountAr(surplus.surplusQty)} ${resLabel}'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
