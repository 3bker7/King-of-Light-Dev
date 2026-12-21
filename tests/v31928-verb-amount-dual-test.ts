// V3.1928 — amount-after-verb faces printed the nominative dual:
// «يحتاج 2 عاملان», «ينقص 2 عاملان/وحدتان», «زادت 2 نقطتان»,
// «ازداد شعبك 2 نسمتان» — the same defect class fixed for
// «تكرر 2 مرتين» (V3.1896) and «سددت 2 عقدين» (V3.1921).
// The shortage line also printed its cycle amount bare
// («يحتاج 2 قمح») beside named stock/shortage units.
// Oblique dual via the existing object helpers (+ new
// soulsObjectCountAr). Display only; no staffing, shortage,
// reputation or population number changed.
import { readFileSync } from 'node:fs';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';
import { awaySummaryView } from '../src/game/absenceView';
import { STRINGS } from '../src/game/strings';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { AwayReportData } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1928, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31928-verb-amount-dual-test.ts'"));

const base: any = createFreshGameState();
const totalMonths = base.totalMonths;
const cubeId = base.cubes.find((c: any) => c.owner === 'player').id;
const alertsFor = (themeId: string, citizens: any[], extra: any = {}) => {
  const cubes = base.cubes.map((c: any) =>
    c.id === cubeId
      ? { ...c, owner: 'player', themeId, secondThemeId: null,
          degraded: false, shortage: null, secondShortage: null,
          privateOwnerId: null }
      : c);
  return deriveBuildingAlerts({
    cubes, citizens, landRequests: [], totalMonths,
    population: citizens.length, ...extra,
  } as any).filter((a) => a.cubeId === cubeId);
};

// Farm needs 2, nobody seated: needed and missing are both
// amounts after a verb («يحتاج»/«ينقص») -> oblique dual.
const empty = alertsFor('farm', []).find((a) => a.kind === 'unstaffed');
ok('unstaffed alert stands', !!empty);
ok('needed workers oblique dual',
  !!empty && empty.detailAr.includes('يحتاج 2 عاملين ليعمل'),
  empty?.detailAr);
ok('missing workers oblique dual',
  !!empty && empty.detailAr.includes('ينقص\n2 عاملين بالضبط'),
  empty?.detailAr);
ok('seated subject stays nominative',
  !!empty && empty.detailAr.includes('ويعمل فيه 0 عامل الآن'),
  empty?.detailAr);

// Mill eats 2 wheat a cycle; empty warehouse -> cycle amount
// named in units and shortage amount oblique dual.
const millCubes = base.cubes.map((c: any) =>
  c.id === cubeId
    ? { ...c, owner: 'player', themeId: 'mill', secondThemeId: null,
        degraded: false, shortage: 'no_wheat', secondShortage: null,
        privateOwnerId: null }
    : c);
const shortage = deriveBuildingAlerts({
  cubes: millCubes, citizens: [], landRequests: [], totalMonths,
  population: 0, warehouse: { wheat: 0 },
} as any).filter((a) => a.cubeId === cubeId)
  .find((a) => a.kind === 'shortage');
ok('shortage alert stands', !!shortage);
ok('cycle amount named in units',
  !!shortage && shortage.detailAr.includes('يحتاج 2 وحدتين قمح في الدورة'),
  shortage?.detailAr);
ok('shortage amount oblique dual',
  !!shortage && shortage.detailAr.includes('ينقص 2 وحدتين'),
  shortage?.detailAr);

// Away summary reputation delta after «زادت»/«نقصت».
const report = (reputationDelta: number): AwayReportData => ({
  elapsedSeconds: 1020, daysElapsed: 1, wasCapped: false,
  goldEarnedByShops: 0, resourcesProduced: {},
  populationDelta: 0, biggestPriceMove: null, payrollPaid: 0,
  arrearsAdded: 0, births: 0, cvsFiled: 0, marriages: 0,
  housingGranted: 0, faxesSent: 0,
  absence: {
    clockTrust: 'trusted', trusted: true, declarationAr: '',
    limitsAr: '', rawElapsedSeconds: 1020, productionSeconds: 1020,
    dailySettlements: 1, monthlySettlements: 0,
    dailyWagePaidSilver: 0, chainTradeQty: 0,
    shieldedDefections: 0, shieldFloor: 0, shieldUntilDay: 0,
    goldDelta: 0, reputationDelta,
  },
} as unknown as AwayReportData);
const up = awaySummaryView(report(2)).linesAr.join('\n');
ok('reputation up oblique dual', up.includes('سمعة المملكة زادت 2 نقطتين'), up);
const down = awaySummaryView(report(-2)).linesAr.join('\n');
ok('reputation down oblique dual',
  down.includes('سمعة المملكة نقصت 2 نقطتين'), down);
const up11 = awaySummaryView(report(11)).linesAr.join('\n');
ok('reputation eleven keeps many form',
  up11.includes('سمعة المملكة زادت 11 نقطة'), up11);

// Entry-screen away population delta after «ازداد»/«نقص».
ok('pop grew oblique dual',
  STRINGS.entry.awayPopGrew(2) === 'ازداد شعبك 2 نسمتين',
  STRINGS.entry.awayPopGrew(2));
ok('pop shrank oblique dual',
  STRINGS.entry.awayPopShrank(2) === 'نقص شعبك 2 نسمتين',
  STRINGS.entry.awayPopShrank(2));
ok('pop grew eleven keeps many form',
  STRINGS.entry.awayPopGrew(11) === 'ازداد شعبك 11 نسمة',
  STRINGS.entry.awayPopGrew(11));
ok('population line stays nominative',
  STRINGS.entry.populationLine(2) === 'شعبك: 2 نسمتان',
  STRINGS.entry.populationLine(2));

for (const a of [empty, shortage]) {
  if (!a) continue;
  for (const line of a.detailAr.split('\n'))
    ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);
}

const alerts = readFileSync('src/game/buildingAlerts.ts', 'utf8');
ok('no nominative verb-amount templates left',
  !alerts.includes('يحتاج ${workersCountAr(workers)}')
  && !alerts.includes('${workersCountAr(missing)} بالضبط')
  && !alerts.includes('ينقص ${unitsCountAr(')
  && !alerts.includes('يحتاج ${inp.amount} '));

let t = createFreshGameState();
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31928 OK ${pass}/${pass}` : `v31928 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
