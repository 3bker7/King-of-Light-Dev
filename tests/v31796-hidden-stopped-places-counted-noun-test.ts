// V3.1796 — advisor daily-briefing overflow line printed a fixed
// plural for every hidden stopped-place count («و1 أماكن متوقفة
// أخرى», «و2 أماكن»), while 1 takes the singular, 2 the dual and
// 11-99 the accusative singular, with adjective agreement. Now via
// new stoppedPlacesCountAr. Display only.
import { readFileSync } from 'node:fs';
import { computeDailyBriefing } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1796, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31796-hidden-stopped-places-counted-noun-test.ts'"));

const s: any = createFreshGameState(Date.UTC(2026, 11, 17, 12), 11, createSeededRng(11));
// Three named idle groups, then `hidden` identical idle forests
// grouped past the cap, so the overflow counts exactly `hidden`.
const overflowLine = (hidden: number): string => {
  const themes = ['farm', 'pasture', 'palace',
    ...Array.from({ length: hidden }, () => 'forest')];
  const owned = s.cubes.filter((c: any) => c.owner === 'player' && !c.isRocky);
  const cubes = s.cubes.map((c: any) => {
    const i = owned.findIndex((o: any) => o.id === c.id);
    if (i < 0) return { ...c, themeId: null, secondThemeId: null };
    // Two slots per cube, so 11 hidden forests fit the owned plots.
    return {
      ...c,
      themeId: themes[i * 2] ?? null,
      secondThemeId: themes[i * 2 + 1] ?? null,
      degraded: false,
    };
  });
  const b = computeDailyBriefing({
    day: 5, snapshot: null, cubes, citizens: [],
    warehouse: s.warehouse, prices: s.prices, gold: s.gold,
    population: 0, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: s.totalMonths, chains: s.chains,
    peoplesBank: s.peoplesBank, palaceGold: s.palaceOfPeople.gold,
    lastMonthStats: s.lastMonthStats,
  } as any);
  return b.missing.map((l) => l.textAr)
    .find((t) => t.startsWith('و') && t.includes('متوقف')) ?? '';
};

ok('one hidden singular', overflowLine(1) === 'و1 مكان متوقف آخر.',
  overflowLine(1));
ok('two hidden dual', overflowLine(2) === 'و2 مكانان متوقفان آخران.',
  overflowLine(2));
ok('three hidden plural', overflowLine(3) === 'و3 أماكن متوقفة أخرى.',
  overflowLine(3));
ok('eleven hidden accusative',
  overflowLine(11) === 'و11 مكانًا متوقفًا آخر.', overflowLine(11));

for (const line of [overflowLine(1), overflowLine(11)]) {
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source counted', src.includes('stoppedPlacesCountAr(hiddenPlaces)')
  && !src.includes('${hiddenPlaces} أماكن'));

const NOW = 1_700_000_000_000;
let state = createFreshGameState(NOW, NOW, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
