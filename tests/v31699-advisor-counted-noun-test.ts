// V3.1699 — remaining advisor counts printed the 11-99 counted
// form for every count («تعثر 2 مرة من 3 مرة», «3 قطعة»,
// «شراء تعاوني 3 مرة», «×3 مبنى», «2 حركات», «3 أسرة»,
// «3 شهر»), while Arabic 3-10 takes the plural, 2 the dual and
// 1 the singular via the V3.1689 countedNounAr helper. The
// inflation «نقطة» lines only speak above 130, where the many
// form is already right, so they stay. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { createSeededRng } from '../src/game/rng';
import { adviseFax, computeAdvisorBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1699, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31699-advisor-counted-noun-test.ts'"));

const fax = (id: string, office: string) =>
  ({ id, month: 1, office, textAr: 'برقية', status: 'unread' }) as never;
const lines: string[] = [];

// Bank seize, three held plots: 3-10 plural «قطع».
{
  const s = createFreshGameState();
  let taken = 0;
  const cubes = s.cubes.map((c) => {
    if (c.owner === 'neutral' && taken < 3) { taken++; return { ...c, owner: 'bank' as const }; }
    return c;
  });
  const a = adviseFax(fax('fax-seize-3', 'bank'), { ...s, cubes } as GameState);
  lines.push(a.dataAr);
  ok('seize three plots plural', a.dataAr.includes('أراضي لدى بنك الشعب: 3 قطع\n'), a.dataAr);
}
// Missed qard hasan twice of three: dual + plural.
{
  const s = createFreshGameState();
  const loan: any = {
    id: 'l1', principal: 100, repayable: 120, termMonths: 6, startMonth: 0,
    monthsElapsed: 1, collateralCubeIds: [], missedCount: 2, deferredDue: 0,
    paidSoFar: 20, status: 'active',
  };
  const a = adviseFax(fax('fax-bank-2', 'bank'), { ...s, bankLoans: [loan] } as GameState);
  lines.push(a.dataAr);
  ok('missed dual of plural', a.dataAr.includes('تعثر 2 مرتان من 3 مرات'), a.dataAr);
}
// Monthly last-month counts: group buys 3, tool repairs 2,
// tool consumables 5 — plural/dual/plural «مرة».
{
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  const monthly = computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: {
      unmetFood: 0, humanNeedGroupBuys: 3,
      toolRepairsUnmet: 2, toolConsumablesUnmet: 5,
    } as never,
    citizens: s.citizens, totalMonths: 1, peoplesBank: s.peoplesBank,
    cubes: s.cubes, prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: { ...s.warehouse, water: 5000, tools: 0 },
  } as never).lines;
  const text = monthly.map((l: any) => l.textAr).join('\n');
  lines.push(text);
  ok('group buys plural', text.includes('شراء تعاوني الشهر الماضي 3 مرات'), text);
  ok('tool repairs dual', text.includes('صيانة عدّة ناقصة الشهر الماضي 2 مرتان'), text);
  ok('tool consumables plural', text.includes('عدّة ناقصة الشهر الماضي 5 مرات'), text);
}
// Source scan: no raw counted form left in advisor.ts for the
// nouns this slice owns (inflation نقطة above 130 excluded).
{
  const src = readFileSync('src/game/advisor.ts', 'utf8');
  const raw = /\$\{[^}]+\} (يوم|قطعة|مرة|عقدًا|مبنى|حركات|أسرة|شهر|مواطن|سرقة|إصابة|أيام|متوفى)(?![\u0621-\u064A])/g;
  const hits = [...src.matchAll(raw)].map((m) => m[0]);
  ok('no raw counted form in advisor', hits.length === 0, hits.join(' | '));
}
ok('every line under 12 words',
  lines.every((l) => l.split('\n').every((x) => words(x) < 12)),
  lines.join('\n'));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31699 OK ${pass}/${pass}` : `v31699 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
