// V3.1709 — citizen-investment face printed one fixed counted
// form for every crew/plot/month/request/project/contract/land
// count («الطاقم 3 عاملًا», «3 قطعة», «عمر الطلب 3 شهر»,
// «طلبات معلقة 3 طلبًا», «3 مشروعًا», «3 عقدًا», «3 أرضًا»),
// and its private-land twin did the same, while Arabic 3-10
// takes the plural, 2 the dual, 1 the singular and 11-99 the
// accusative singular via the V3.1689 countedNounAr helper.
// Display only.
import { readFileSync } from 'node:fs';
import {
  citizenInvestmentFinancingProjectContractView,
  investmentRequestInspectorLinesAr,
} from '../src/game/citizenInvestmentView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1709, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31709-investment-counted-noun-test.ts'"));

const crew = (n: number) => investmentRequestInspectorLinesAr({
  purseGold: 100, landPriceGold: 40, projectCostGold: 60, crewNeeded: n,
}).join('\n');
ok('crew 3 plural', crew(3).includes('الطاقم 3 عمال'), crew(3));
ok('crew 2 dual', crew(2).includes('الطاقم 2 عاملان'), crew(2));
ok('crew 11 accusative', crew(11).includes('الطاقم 11 عاملًا'), crew(11));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
const founder = fresh.citizens[0];
const empty = fresh.cubes.filter((c) => !c.themeId);
const contract = (id: string, status: string, deferredMonths = 0) => ({
  id, kind: 'qard', founderId: founder.id, partnerCitizenId: null,
  cubeId: empty[0].id, amountGold: 100, marginGold: 0, sharePct: 0,
  outstandingGold: 50, paidGold: 50, status,
  startMonth: fresh.totalMonths - 3, deferredMonths,
});
const request = (i: number) => ({
  citizenId: founder.id, cubeId: empty[i].id, businessThemeId: 'shop',
  price: 40, projectCost: 60, reserveGold: 10, workingCapitalGold: 10,
  planTotal: 120, totalCost: 120, grantAsk: 40, selfContribution: 80,
  month: fresh.totalMonths - 3,
});
const makeState = (reqs: number, active: number, settled: number,
  writtenOff: number, deferredEach: number, waiting: number,
  built: number) => ({
  ...fresh,
  landRequests: Array.from({ length: reqs }, (_, i) => request(i)),
  investmentContracts: [
    ...Array.from({ length: active }, (_, i) =>
      contract(`a${i}`, 'active', deferredEach)),
    ...Array.from({ length: settled }, (_, i) =>
      contract(`s${i}`, 'settled')),
    ...Array.from({ length: writtenOff }, (_, i) =>
      contract(`w${i}`, 'written_off')),
  ],
  cubes: fresh.cubes.map((c, i) => {
    const e = empty.indexOf(c);
    if (e >= 0 && e < waiting) {
      return { ...c, privateOwnerId: founder.id, privateIntendedTheme: 'shop' };
    }
    if (e >= waiting && e < waiting + built) {
      return { ...c, privateOwnerId: founder.id, themeId: 'shop' };
    }
    return c;
  }),
} as unknown as GameState);

const view = citizenInvestmentFinancingProjectContractView(
  makeState(3, 3, 3, 2, 3, 3, 3));
const lines = view.linesAr.join('\n');
ok('pending 3 requests plural, waiting 3 projects plural',
  lines.includes('طلبات معلقة 3 طلبات، مستنية بناء 3 مشاريع'), lines);
ok('built 3 projects plural, active 3 contracts plural',
  lines.includes('مشاريع مبنية 3 مشاريع، عقود قائمة 3 عقود'), lines);
ok('deferred 9 months plural, settled/written-off forms',
  lines.includes('تأجيلات 9 أشهر، خلصت 3 عقود، مشطوبة 2 عقدان'), lines);
const reqLines = view.requests[0].linesAr.join('\n');
ok('request age/left 3 months plural',
  reqLines.includes('عمر الطلب 3 أشهر، باقي 3 أشهر'), reqLines);
const contractLines = view.contracts[0].linesAr.join('\n');
ok('contract age 3 months plural',
  contractLines.includes('عمر العقد 3 أشهر'), contractLines);
ok('contract deferred 3 months plural',
  contractLines.includes('تأجل 3 أشهر'), contractLines);
ok('private lands 0 singular, cap 6 plural',
  lines.includes('أراضٍ خاصة 0 أرض من سقف 6 أراضٍ'), lines);

const dual = citizenInvestmentFinancingProjectContractView(
  makeState(2, 2, 1, 11, 1, 2, 1));
const dualLines = dual.linesAr.join('\n');
ok('pending 2 dual, waiting 2 dual',
  dualLines.includes('طلبان معلقان 2 طلبان، مستنيان بناء 2 مشروعان'),
  dualLines);
ok('built 1 singular, active 2 dual',
  dualLines.includes('مشروع مبني 1 مشروع، عقدان قائمان 2 عقدان'),
  dualLines);
ok('deferred 2 dual, settled 1, written-off 11 accusative',
  dualLines.includes('تأجيلات 2 شهران، خلصت 1 عقد، مشطوبة 11 عقدًا'),
  dualLines);

const allLines = [view, dual].flatMap((v) => [
  ...v.linesAr,
  ...v.requests.flatMap((r) => r.linesAr),
  ...v.contracts.flatMap((c) => c.linesAr),
]).flatMap((l) => l.split('\n'));
ok('every line under 12 words',
  allLines.every((l) => words(l) < 12),
  allLines.filter((l) => words(l) >= 12).join(' | '));

// Source scan: no raw fixed-form count remains in either face.
for (const file of ['src/game/citizenInvestmentView.ts',
  'src/game/privateLand.ts',
  'src/game/investmentFinance.ts']) {
  const src = readFileSync(file, 'utf8');
  ok(`no raw counted form in ${file}`,
    !/\} (عاملًا|قطعة|شهر|طلبًا|مشروعًا|عقدًا|أرضًا)(?![\u0600-\u06FF])/
      .test(src), 'raw form remains');
}

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
