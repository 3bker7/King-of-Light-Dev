// V3.2011 — three player faces kept the dual's ن before the
// resource name it governs: «يحتاج 2 وحدتين قمح» (buildingAlerts),
// «في المخزن 2 وحدتان صوف» (businessSignals missing-link) and
// «2 وحدتان وجبة» (insolvency unsold cause). In idafa the dual
// drops its ن: «2 وحدتي قمح», «2 وحدتا صوف», «2 وحدتا وجبة»
// (ChatGPT classification, pulse 11:39–11:51 EET 2026-12-21).
// Display only; no amount, signal, sale or frozen-economy
// number moves. Other counts keep their counted forms.
import { readFileSync } from 'node:fs';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { liquidationUnsoldCauseAr } from '../src/game/insolvency';
import { sanitizeMarketStoryOnHydrate } from '../src/game/marketStory';
import { createSeededRng } from '../src/game/rng';
import { createZeroLastMonthStats } from '../src/game/spending';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2011, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32011-dual-units-idafa-test.ts'"));

// 1) Shortage alert: mill eats 2 wheat a cycle, empty warehouse.
const base: any = createFreshGameState();
const cubeId = base.cubes.find((c: any) => c.owner === 'player').id;
const millCubes = base.cubes.map((c: any) =>
  c.id === cubeId
    ? { ...c, owner: 'player', themeId: 'mill', secondThemeId: null,
        degraded: false, shortage: 'no_wheat', secondShortage: null,
        privateOwnerId: null }
    : c);
const shortage = deriveBuildingAlerts({
  cubes: millCubes, citizens: [], landRequests: [],
  totalMonths: base.totalMonths, population: 0,
  warehouse: { wheat: 0 },
} as any).filter((a) => a.cubeId === cubeId)
  .find((a) => a.kind === 'shortage');
ok('shortage alert stands', !!shortage);
ok('cycle dual drops noon before wheat',
  !!shortage && shortage.detailAr.includes('يحتاج 2 وحدتي قمح في الدورة'),
  shortage?.detailAr);
ok('no noon-dual before wheat left',
  !!shortage && !shortage.detailAr.includes('وحدتين قمح'),
  shortage?.detailAr);
ok('shortage amount without governed noun keeps noon',
  !!shortage && shortage.detailAr.includes('ينقص 2 وحدتين'),
  shortage?.detailAr);

// 2) Missing-link signal: 2 wool stocked, no weaver.
const linkReason = (wool: number): string => {
  const state: GameState = createFreshGameState(99);
  state.totalMonths = 60;
  state.population = 30;
  for (const c of state.cubes) {
    if (c.themeId === 'weaver') c.themeId = null;
    if (c.secondThemeId === 'weaver') c.secondThemeId = null;
  }
  state.warehouse.cotton = 0;
  state.warehouse.flax = 0;
  state.warehouse.wool = wool;
  const signals = computeBusinessSignals({
    cubes: state.cubes, chains: state.chains,
    warehouse: state.warehouse, citizens: [], totalMonths: 60,
    lastMonthStats: createZeroLastMonthStats(),
    staffedSlots: new Set<string>(),
  });
  return signals.find(
    (s) => s.source === 'missing_link' && s.reasonAr.includes('صوف'))
    ?.reasonAr ?? '';
};
const twoWool = linkReason(2);
ok('stocked dual drops noon before wool',
  twoWool.includes('في المخزن 2 وحدتا صوف'), JSON.stringify(twoWool));
ok('no noon-dual before wool left',
  !twoWool.includes('وحدتان صوف'), JSON.stringify(twoWool));
ok('one wool singular kept',
  linkReason(1).includes('في المخزن 1 وحدة صوف'));
ok('three wool plural kept',
  linkReason(3).includes('في المخزن 3 وحدات صوف'));
ok('eleven wool many kept',
  linkReason(11).includes('في المخزن 11 وحدة صوف'));

// 3) Liquidation unsold cause: 2 meals.
const cause = liquidationUnsoldCauseAr([
  { resource: 'meal', amount: 2 },
  { resource: 'wheat', amount: 5 },
  { resource: 'flour', amount: 1 },
  { resource: 'clothes', amount: 11 },
]) ?? '';
const causeLines = cause.split('\n');
ok('unsold dual drops noon before meal',
  causeLines.some((l) => l.trim() === '2 وحدتا وجبة'), cause);
ok('no noon-dual before meal left', !cause.includes('وحدتان وجبة'), cause);
ok('five wheat kept',
  causeLines.some((l) => l.trim() === '5 وحدات القمح'), cause);
ok('one flour kept',
  causeLines.some((l) => l.trim() === '1 وحدة الدقيق'), cause);
ok('eleven clothes kept',
  causeLines.some((l) => l.trim() === '11 وحدة الملابس'), cause);
ok('empty unsold stays silent', liquidationUnsoldCauseAr([]) === null);
const rebuiltOld = sanitizeMarketStoryOnHydrate([{
  day: 10, month: 1, kind: 'liquidated', cubeId: 3, ownerId: 2,
  textAr: 'صُفّي عمل فلان',
  causes: ['بضاعة لم تُبع وبقيت للإنقاذ:\n2 وحدتان وجبة\n5 وحدات القمح'],
}])[0]?.causes ?? [];
ok('old saved noon-dual cause rebuilds without noon',
  rebuiltOld[0]?.includes('2 وحدتا وجبة')
  && !rebuiltOld[0]?.includes('وحدتان وجبة'),
  rebuiltOld.join(' | '));

ok('all touched lines under 12 words',
  [shortage?.detailAr ?? '', twoWool, cause].every((t) =>
    t.split('\n').every((l) => words(l) < 12)),
  [shortage?.detailAr, twoWool, cause].join(' | '));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32011 OK ${pass}/${pass}` : `v32011 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
