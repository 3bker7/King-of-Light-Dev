// V3.1639 — istisna income/installment lines left gold bare:
// bank conditions «دخلك {income}، قسط لحد {cap}» named neither
// amount while sibling condition lines name «ذهب»; coverage
// refusals «دخل {income} لا يغطي قسط {installment}» and
// «دخل {income} يغطي قسطًا حتى {cap}» named neither while the
// tier-ceiling sibling names «ذهب»; collateral line named the
// threshold gold but left the needed pledge value bare. Name
// gold on all four. Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import {
  createConstructionIstisna,
  evaluateIstisnaEligibility,
} from '../src/game/construction';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1639, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31639-istisna-income-currency-test.ts'"));

function ready(over: Partial<GameState> = {}): GameState {
  const s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
  return {
    ...s,
    arrears: 0,
    constructionIstisna: {
      ...createConstructionIstisna(),
      status: 'ready',
      settledContracts: 4,
    },
    lastMonthStats: { ...s.lastMonthStats, foodRevenue: 90 },
    ...over,
  } as GameState;
}

// Coverage detail: income 90 gold, installment ceiling 60 gold.
const cov = evaluateIstisnaEligibility(ready(), {
  cost: 1333, ownFunds: 334, remaining: 999, themeId: 'farm',
});
ok('coverage block reached', cov.block?.reason === 'coverage',
  `${cov.block?.reason} ${cov.block?.detailAr}`);
ok('coverage detail names income gold',
  (cov.block?.detailAr ?? '').includes('دخل 90 ذهب'),
  cov.block?.detailAr);
ok('coverage detail names installment gold',
  (cov.block?.detailAr ?? '').includes('حتى 60 ذهب'),
  cov.block?.detailAr);

// Coverage refusal: outstanding swallows the whole ceiling.
const s2 = ready({
  constructionIstisna: {
    ...createConstructionIstisna(),
    status: 'active',
    settledContracts: 4,
    principal: 10000,
    repayable: 10000,
    paidSoFar: 0,
    deferredDue: 0,
  },
} as Partial<GameState>);
const ref = evaluateIstisnaEligibility(s2, {
  cost: 400, ownFunds: 100, remaining: 300, themeId: 'farm',
});
ok('coverage refusal reached', ref.block?.reason === 'coverage',
  `${ref.block?.reason} ${ref.block?.detailAr}`);
ok('refusal names income gold',
  (ref.block?.detailAr ?? '').includes('دخل 90 ذهب'),
  ref.block?.detailAr);
ok('refusal names installment gold',
  /قسط \d+ ذهب/.test(ref.block?.detailAr ?? ''),
  ref.block?.detailAr);

// Collateral line names the needed pledge value in gold.
const constructionSrc = readFileSync('src/game/construction.ts', 'utf8');
ok('collateral line names needed gold',
  constructionSrc.includes('يحتاج رهنًا بقيمة ${needed} ذهب'));

// Bank conditions row names income and installment gold.
const bankSrc = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('bank row names income gold',
  bankSrc.includes('دخلك ${income} ذهب'));
ok('bank row names installment gold',
  bankSrc.includes('قسط لحد ${Math.floor(income / ISTISNA_COVERAGE_MULTIPLE)} ذهب'));

for (const detail of [cov.block?.detailAr ?? '', ref.block?.detailAr ?? ''])
  for (const line of detail.split('\n'))
    ok(`line under 12 words: ${line}`,
      line.trim().split(/\s+/).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
