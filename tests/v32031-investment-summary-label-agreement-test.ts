// V3.2031 — citizen-investment summary lines printed fixed
// plural labels before every count («طلبات معلقة 1 طلب،
// مستنية بناء 1 مشروع», «مشاريع مبنية 1 مشروع، عقود قائمة
// 2 عقدان»), while counted headers beside them agree through
// countedVerbAr (V3.2013–V3.2030). Now the labels agree
// («طلب معلق 1 طلب», «طلبان معلقان 2 طلبان», «مشروعان
// مبنيان 2 مشروعان», «عقد قائم 1 عقد», plural kept at
// zero/three, singular at eleven). Display only; no
// investment rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import {
  citizenInvestmentFinancingProjectContractView,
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2031, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32031-investment-summary-label-agreement-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
const founder = fresh.citizens[0];
const empty = fresh.cubes.filter((c) => !c.themeId);
const contract = (id: string) => ({
  id, kind: 'qard', founderId: founder.id, partnerCitizenId: null,
  cubeId: empty[0].id, amountGold: 100, marginGold: 0, sharePct: 0,
  outstandingGold: 50, paidGold: 50, status: 'active',
  startMonth: fresh.totalMonths - 3, deferredMonths: 0,
});
const request = (i: number) => ({
  citizenId: founder.id, cubeId: empty[i].id, businessThemeId: 'shop',
  price: 40, projectCost: 60, reserveGold: 10, workingCapitalGold: 10,
  planTotal: 120, totalCost: 120, grantAsk: 40, selfContribution: 80,
  month: fresh.totalMonths - 3,
});
const makeState = (n: number) => ({
  ...fresh,
  landRequests: Array.from({ length: n }, (_, i) => request(i)),
  investmentContracts: Array.from({ length: n }, (_, i) =>
    contract(`a${i}`)),
  cubes: fresh.cubes.map((c, i) => {
    const e = empty.indexOf(c);
    if (e >= 0 && e < n) {
      return { ...c, privateOwnerId: founder.id, privateIntendedTheme: 'shop' };
    }
    if (e >= n && e < 2 * n) {
      return { ...c, privateOwnerId: founder.id, themeId: 'shop' };
    }
    return c;
  }),
} as unknown as GameState);

const cases: Array<[number, string, string]> = [
  [0, 'طلبات معلقة 0 طلب، مستنية بناء 0 مشروع',
    'مشاريع مبنية 0 مشروع، عقود قائمة 0 عقد'],
  [1, 'طلب معلق 1 طلب، مستني بناء 1 مشروع',
    'مشروع مبني 1 مشروع، عقد قائم 1 عقد'],
  [2, 'طلبان معلقان 2 طلبان، مستنيان بناء 2 مشروعان',
    'مشروعان مبنيان 2 مشروعان، عقدان قائمان 2 عقدان'],
  [3, 'طلبات معلقة 3 طلبات، مستنية بناء 3 مشاريع',
    'مشاريع مبنية 3 مشاريع، عقود قائمة 3 عقود'],
  [11, 'طلب معلق 11 طلبًا، مستني بناء 11 مشروعًا',
    'مشروع مبني 11 مشروعًا، عقد قائم 11 عقدًا'],
];
for (const [n, pendingLine, builtLine] of cases) {
  const view = citizenInvestmentFinancingProjectContractView(makeState(n));
  const lines = view.linesAr.flatMap((l) => l.split('\n'));
  ok(`counts really ${n}`,
    view.pendingRequests === n && view.waitingBuildProjects === n &&
    view.builtPrivateProjects === n && view.activeContracts === n,
    `req=${view.pendingRequests} wait=${view.waitingBuildProjects} ` +
    `built=${view.builtPrivateProjects} active=${view.activeContracts}`);
  ok(`pending/waiting labels agree at ${n}`, lines.includes(pendingLine),
    lines.filter((l) => l.includes('معلق') || l.includes('مستني')).join(' | '));
  ok(`built/active labels agree at ${n}`, lines.includes(builtLine),
    lines.filter((l) => l.includes('مبني') || l.includes('قائم')).join(' | '));
  ok(`lines under 12 words at ${n}`,
    lines.every((l) => words(l) < 12),
    lines.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/citizenInvestmentView.ts', 'utf8');
ok('source uses agreeing pending label',
  src.includes("countedVerbAr(requests.length, 'طلب معلق', 'طلبان معلقان', 'طلبات معلقة')"));
ok('source uses agreeing waiting label',
  src.includes("countedVerbAr(waitingBuildProjects, 'مستني', 'مستنيان', 'مستنية')"));
ok('source uses agreeing built label',
  src.includes("countedVerbAr(builtPrivateProjects, 'مشروع مبني', 'مشروعان مبنيان', 'مشاريع مبنية')"));
ok('source uses agreeing active label',
  src.includes("countedVerbAr(active.length, 'عقد قائم', 'عقدان قائمان', 'عقود قائمة')"));
ok('no fixed summary labels left',
  !src.includes('`طلبات معلقة ${requestsCountAr(requests.length)}، مستنية بناء ${projectsCountAr(waitingBuildProjects)}`') &&
  !src.includes('`مشاريع مبنية ${projectsCountAr(builtPrivateProjects)}، عقود قائمة ${contractsCountAr(active.length)}`'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32031 OK ${pass}/${pass}` : `v32031 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
