// V3.1890 — bourse ledger line printed the traded quantity
// bare («بورصة: شراء 2 القمح» / «بورصة: بيع 2 القمح») while
// the partial-fill twin in the same action names its units
// (V3.1860). Now the ledger label uses unitsObjectCountAr
// (object dual «2 وحدتين»). Display only; no price or
// frozen-economy number changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { unitsObjectCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1890, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31890-bourse-ledger-units-test.ts'"));

ok('units object 1', unitsObjectCountAr(1) === '1 وحدة', unitsObjectCountAr(1));
ok('units object 2 dual', unitsObjectCountAr(2) === '2 وحدتين', unitsObjectCountAr(2));
ok('units object 3', unitsObjectCountAr(3) === '3 وحدات', unitsObjectCountAr(3));
ok('units object 11', unitsObjectCountAr(11) === '11 وحدة', unitsObjectCountAr(11));

// Behavioural: a real bourse trade writes its ledger label.
const T = Date.UTC(2026, 11, 21, 12);
function tradeLabel(side: 'buy' | 'sell', quantity: number): string {
  const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
  const st: any = {
    ...fresh,
    level: 2,
    gold: 100000,
    treasurySilver: 0,
    warehouse: { ...fresh.warehouse, wheat: 50 },
    palaceOfPeople: { ...fresh.palaceOfPeople, gold: 100000, silver: 0 },
  };
  const out: any = gameReducer(st, {
    type: 'TRADE_RESOURCE', resource: 'wheat', side, quantity,
  } as never);
  const labels: string[] = (out.ledger ?? []).map((e: any) => e.labelAr ?? '');
  return labels.find((l) => l.includes('بورصة:')) ?? '';
}

const buy2 = tradeLabel('buy', 2);
ok('buy ledger label present', buy2.length > 0, buy2);
ok('buy 2 names object units', buy2.includes('شراء 2 وحدتين'), buy2);
const sell3 = tradeLabel('sell', 3);
ok('sell 3 names units', sell3.includes('بيع 3 وحدات'), sell3);
const buy11 = tradeLabel('buy', 11);
ok('buy 11 names units', buy11.includes('شراء 11 وحدة'), buy11);
for (const line of [buy2, sell3, buy11]) {
  const face = line.slice(line.indexOf('بورصة:'));
  ok(`line under 12 words: ${face}`, words(face) < 12, String(words(face)));
}

const src = readFileSync('src/game/gameState.ts', 'utf8');
ok('no bare buy ledger quantity',
  !src.includes('بورصة: شراء ${result.tradedQty} ${resName}'));
ok('no bare sell ledger quantity',
  !src.includes('بورصة: بيع ${result.tradedQty} ${resName}'));
ok('ledger labels name units',
  src.includes('بورصة: شراء ${unitsObjectCountAr(result.tradedQty)} ${resName}') &&
  src.includes('بورصة: بيع ${unitsObjectCountAr(result.tradedQty)} ${resName}'));

let state = createFreshGameState(T, 4242);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
