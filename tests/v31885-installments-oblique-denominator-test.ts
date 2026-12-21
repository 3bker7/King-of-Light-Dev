// V3.1885 — missed-installment fax denominator after «من» printed
// the nominative dual («من 2 قسطان»; ISTISNA_FREEZE_MISSES is 2)
// while sibling counted faces use the oblique dual after a
// preposition («من 2 قطعتين» V3.1883). Now via new
// installmentsObjectCountAr in both missed-installment faxes
// (istisna denominator 2, benevolent-loan denominator 3).
// Display only.
import { readFileSync } from 'node:fs';
import * as countNounAr from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

const h = countNounAr as Record<string, unknown>;
const installmentsObjectCountAr = h.installmentsObjectCountAr as
  ((n: number) => string) | undefined;

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1885, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31885-installments-oblique-denominator-test.ts'"));

for (const [n, want] of [
  [1, '1 قسط'], [2, '2 قسطين'],
  [3, '3 أقساط'], [11, '11 قسطًا'],
] as Array<[number, string]>) {
  ok(`installments oblique ${want}`,
    installmentsObjectCountAr?.(n) === want,
    String(installmentsObjectCountAr?.(n)));
  ok(`line under 12 words ${want}`,
    words(`قسط تعذّر: 1 قسط فات من ${want}.`) < 12, want);
}

const construction = readFileSync('src/game/construction.ts', 'utf8');
const bank = readFileSync('src/game/bank.ts', 'utf8');
ok('no nominative istisna denominator source',
  !construction.includes('من ${installmentsCountAr(ISTISNA_FREEZE_MISSES)}'));
ok('oblique istisna denominator source',
  construction.includes('من ${installmentsObjectCountAr(ISTISNA_FREEZE_MISSES)}'));
ok('no nominative loan denominator source',
  !bank.includes('من ${installmentsCountAr(MISSES_TO_DEFAULT)}'));
ok('oblique loan denominator source',
  bank.includes('من ${installmentsObjectCountAr(MISSES_TO_DEFAULT)}'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
