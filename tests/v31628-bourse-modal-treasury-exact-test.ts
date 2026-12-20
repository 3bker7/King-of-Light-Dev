// V3.1628 — bourse modal header hid treasury silver: the header
// printed whole gold only («الذهب: 1») while the panel below read
// the exact purse, so 1 gold + 99.5 silver contradicted itself on
// one screen. Header now shares treasuryExactGold + the gold/silver
// formatter (half-silver steps, forged clamped 99.5, NaN/negative
// silver zero). Display only, no economy number moved.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  formatGoldAmountAr,
  treasuryExactGold,
} from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1628, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31628-bourse-modal-treasury-exact-test.ts'"));

const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok('modal imports exact treasury formatter',
  modals.includes("from '../game/silver'")
  && modals.includes('treasuryExactGold')
  && modals.includes('formatGoldAmountAr'));
ok('modal header reads exact treasury',
  modals.includes(
    'formatGoldAmountAr(treasuryExactGold(state.gold, state.treasurySilver))'));
ok('modal header whole-gold-only face gone',
  !modals.includes('{STRINGS.goldLabel}:{\' \'}\n                <span className="tabular-nums-latin">{state.gold}</span>'));

// The exact face the header now prints.
const face = (gold: number, silver: number) =>
  formatGoldAmountAr(treasuryExactGold(gold, silver));
ok('half silver named', face(1, 99.5) === '1 ذهب و99.5 فضة', face(1, 99.5));
ok('silver only named', face(0, 99.5) === '99.5 فضة', face(0, 99.5));
ok('forged silver clamped', face(1, 9000) === '1 ذهب و99.5 فضة', face(1, 9000));
ok('NaN silver keeps gold', face(10, NaN) === '10 ذهب', face(10, NaN));
ok('negative silver zero', face(10, -5000) === '10 ذهب', face(10, -5000));
ok('header line under 12 words',
  `الذهب: ${face(1, 99.5)}`.split(/\s+/).length < 12);

// 60-tick simulation stays sound.
let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
