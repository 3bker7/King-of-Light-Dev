// V3.1618 — the citizen card «ماله» row still read raw wealth and
// raw wageSilver: forged silver named «19 ذهب و9000 فضة» hiding
// 90 gold, NaN wealth named «NaN ذهب», negative named negative
// gold — while every sibling purse face uses purseExactGold
// (V3.1604, forged clamped 99.5, NaN zero). Display only; no
// gate or frozen-economy number changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { purseExactGold } from '../src/game/investmentFinance';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const face = (wealth: number, wageSilver?: number) =>
  formatGoldAmountAr(purseExactGold({ wealth, wageSilver } as any));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1618, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31618-citizen-card-purse-silver-test.ts'"));

const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
ok('card money row exact purse',
  card.includes('formatGoldAmountAr(purseExactGold(registryCitizen))'));
ok('card money row no raw wealth', !card.includes('{registryCitizen.wealth} ذهب'));
ok('card money row no raw wageSilver',
  !card.includes('registryCitizen.wageSilver} فضة'));

// Real purse: half silver kept and named gold/silver.
ok('real half kept', face(19, 99.5) === '19 ذهب و99.5 فضة', face(19, 99.5));
ok('silver only named silver', face(0, 99.5) === '99.5 فضة', face(0, 99.5));
ok('whole gold plain', face(19, 0) === '19 ذهب', face(19, 0));
ok('no silver field plain', face(19) === '19 ذهب', face(19));

// Forged values never invent or hide money on the face.
ok('forged silver clamped', face(19, 9000) === '19 ذهب و99.5 فضة',
  face(19, 9000));
ok('nan wealth zero', face(NaN, 50) === '50 فضة', face(NaN, 50));
ok('negative wealth zero', face(-5, 0) === '0 فضة', face(-5, 0));
ok('nan silver zero', face(19, NaN) === '19 ذهب', face(19, NaN));

ok('money line under 12 words', words(`ماله ${face(19, 99.5)}`) < 12);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31618 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
