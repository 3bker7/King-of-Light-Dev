// V3.1849 — istisna self-contribution block printed own/required
// gold as a bare ratio («مساهمتك 2/11 ذهب»); both sides now name
// gold via formatGoldAmountAr, second fact on its own line so the
// «تعذّر البناء» toast line stays under 12 words. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  createConstructionIstisna,
  evaluateIstisnaEligibility,
} from '../src/game/construction';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1849, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31849-istisna-self-contribution-gold-count-test.ts'"));

function readyState(): any {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  s.arrears = 0;
  s.salarySystem = { ...s.salarySystem, unpaidSilver: 0 };
  s.constructionIstisna = {
    ...createConstructionIstisna(),
    status: 'ready',
    settledContracts: 4,
  };
  s.lastMonthStats = { ...s.lastMonthStats, foodRevenue: 100000 };
  return s;
}

// requiredSelf = ceil(cost * 25 / 100)
const cases: Array<[number, number, string]> = [
  [44, 2, 'مساهمتك 2 ذهب من 11 ذهب (25٪)\nالبنك لا يموّل ١٠٠٪.'],
  [100, 0, 'مساهمتك 0 فضة من 25 ذهب (25٪)\nالبنك لا يموّل ١٠٠٪.'],
  [40, 3, 'مساهمتك 3 ذهب من 10 ذهب (25٪)\nالبنك لا يموّل ١٠٠٪.'],
  [100, 11, 'مساهمتك 11 ذهب من 25 ذهب (25٪)\nالبنك لا يموّل ١٠٠٪.'],
];
for (const [cost, ownFunds, want] of cases) {
  const e = evaluateIstisnaEligibility(readyState(), {
    cost, ownFunds, remaining: cost - ownFunds, themeId: 'farm' as const,
  });
  ok(`block reason cost=${cost} own=${ownFunds}`,
    e.block?.reason === 'self_contribution', JSON.stringify(e.block));
  ok(`detail cost=${cost} own=${ownFunds}`,
    e.block?.detailAr === want, e.block?.detailAr);
  ok(`detail lines under 12 words cost=${cost} own=${ownFunds}`,
    !!e.block && e.block.detailAr.split('\n').every((l) => words(l) < 12)
      && words(`تعذّر البناء — ${e.block.detailAr.split('\n')[0]}`) < 12,
    e.block?.detailAr);
}

const src = readFileSync('src/game/construction.ts', 'utf8');
ok('no bare own/required ratio', !src.includes('${ownFunds}/${requiredSelf}'));
ok('both sides named gold',
  src.includes('مساهمتك ${formatGoldAmountAr(ownFunds)} من ${formatGoldAmountAr(requiredSelf)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
