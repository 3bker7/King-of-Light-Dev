// V3.1921 — settled-contract faces printed a bare count
// («سقف سدادك 500 ذهب (1 مسددًا).») or the nominative dual
// after a verb («سددت 2 عقدان», «خلصت 2 عقدان») while sibling
// counted faces name the contract noun in the oblique form
// after verbs/prepositions (contractsObjectCountAr, V3.1880).
// Display only; no tier cap or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import {
  createConstructionIstisna,
  evaluateIstisnaEligibility,
} from '../src/game/construction';
import { contractsObjectCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1921, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31921-settled-contracts-counted-test.ts'"));

// Behavioural: tier-ceiling detail with one settled contract.
const s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
const state = {
  ...s,
  arrears: 0,
  constructionIstisna: {
    ...createConstructionIstisna(),
    status: 'active',
    settledContracts: 1,
    principal: 0,
    repayable: 0,
    paidSoFar: 0,
    deferredDue: 0,
  },
  lastMonthStats: { ...s.lastMonthStats, foodRevenue: 10000 },
} as GameState;
const ref = evaluateIstisnaEligibility(state, {
  cost: 4000, ownFunds: 1000, remaining: 3000, themeId: 'farm',
});
const detail = ref.block?.detailAr ?? '';
ok('tier ceiling reached', ref.block?.reason === 'tier_ceiling',
  `${ref.block?.reason} ${detail}`);
ok('settled contract counted', detail.includes('سددت 1 عقد'), detail);
ok('no bare settled count', !/\d+ مسددًا/.test(detail), detail);
ok('tier cap gold kept', detail.includes('سقف سدادك 500 ذهب'), detail);
for (const line of detail.split('\n'))
  ok('line under 12 words', words(line) < 12, line);

// Oblique forms after the verb: dual/few/many.
ok('dual oblique', contractsObjectCountAr(2) === '2 عقدين');
ok('few counted', contractsObjectCountAr(3) === '3 عقود');
ok('many counted', contractsObjectCountAr(11) === '11 عقدًا');

// Source: every settled-after-verb face uses the oblique helper.
const constructionSrc = readFileSync('src/game/construction.ts', 'utf8');
ok('construction settled counted via helper',
  constructionSrc.includes('سددت ${contractsObjectCountAr('));
ok('no bare settled template', !constructionSrc.includes('} مسددًا'));
const advisorSrc = readFileSync('src/game/advisor.ts', 'utf8');
ok('advisor settled oblique',
  advisorSrc.includes('سددت ${contractsObjectCountAr(istisna.settledContracts)}'));
const supplySrc = readFileSync('src/game/supplyContracts.ts', 'utf8');
ok('supply settled oblique',
  supplySrc.includes('خلصت ${contractsObjectCountAr(settled.length)}'));
ok('supply breached oblique',
  supplySrc.includes('ما كملتش ${contractsObjectCountAr(breached.length)}'));
const investSrc = readFileSync('src/game/citizenInvestmentView.ts', 'utf8');
ok('investment settled oblique',
  investSrc.includes('خلصت ${contractsObjectCountAr(settledContracts)}'));

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31921 OK ${pass}/${pass}` : `v31921 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
