// V3.1701 — advisor daily events printed one fixed counted
// form for every count («وُلد 11 أطفال», «وصل 11 قادمين»,
// «غادر 11 مواطنين», «لـ3 عاملاً»), while Arabic 3-10 takes
// the plural, 2 the dual, 1 the singular and 11-99 the
// accusative singular via the V3.1689 countedNounAr helper.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { computeDailyBriefing, type DailyBriefingInput } from '../src/game/advisor';
import * as countNoun from '../src/game/countNounAr';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1701, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31701-advisor-daily-counted-noun-test.ts'"));

// New counted forms this slice adds: child / newcomer.
const children = (countNoun as any).childrenCountAr as ((n: number) => string) | undefined;
const newcomers = (countNoun as any).newcomersCountAr as ((n: number) => string) | undefined;
ok('children forms', children?.(1) === '1 طفل' && children?.(2) === '2 طفلان' &&
  children?.(3) === '3 أطفال' && children?.(11) === '11 طفلًا', String(children?.(11)));
ok('newcomers forms', newcomers?.(1) === '1 قادم' && newcomers?.(2) === '2 قادمان' &&
  newcomers?.(3) === '3 قادمين' && newcomers?.(11) === '11 قادمًا', String(newcomers?.(11)));

// Behavioural: the daily briefing lines themselves.
const s = createFreshGameState(1767225600000, 11, createSeededRng(11));
const base = (over: Partial<DailyBriefingInput>): DailyBriefingInput => ({
  day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
  warehouse: s.warehouse, prices: s.prices, gold: s.gold,
  population: s.population, satisfaction: s.satisfaction,
  hungerFlag: false, taxPolicy: s.taxPolicy,
  citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
  births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
  wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
  monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
  bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
  totalMonths: 1, chains: s.chains, peoplesBank: s.peoplesBank,
  palaceGold: s.palaceOfPeople.gold, lastMonthStats: s.lastMonthStats,
  ...over,
});
const lines = (over: Partial<DailyBriefingInput>) =>
  computeDailyBriefing(base(over)).events.map((e) => e.textAr).join('\n');

ok('births 11 accusative', lines({ births: 11 }).includes('وُلد 11 طفلًا'), lines({ births: 11 }));
ok('births 3 plural', lines({ births: 3 }).includes('وُلد 3 أطفال'), lines({ births: 3 }));
ok('arrivals 11 accusative', lines({ arrivals: 11 }).includes('وصل 11 قادمًا'), lines({ arrivals: 11 }));
ok('arrivals 3 plural', lines({ arrivals: 3 }).includes('وصل 3 قادمين'), lines({ arrivals: 3 }));
ok('emigrated 11 accusative', lines({ emigrated: 11 }).includes('غادر 11 مواطنًا'), lines({ emigrated: 11 }));
ok('emigrated 2 dual', lines({ emigrated: 2 }).includes('غادر 2 مواطنان'), lines({ emigrated: 2 }));
ok('wage workers 3 plural',
  lines({ wagePaidGold: 10, wageDueGold: 10, wageWorkers: 3 }).includes('لـ3 عمال'),
  lines({ wagePaidGold: 10, wageDueGold: 10, wageWorkers: 3 }));
ok('month workers 11 accusative',
  lines({ monthPayrollPaid: 10, monthPayrollWorkers: 11 }).includes('لـ11 عاملًا'),
  lines({ monthPayrollPaid: 10, monthPayrollWorkers: 11 }));

// Every touched line stays under 12 words.
for (const over of [{ births: 11 }, { arrivals: 11 }, { emigrated: 11 },
  { wagePaidGold: 10, wageDueGold: 10, wageWorkers: 3 }]) {
  for (const e of computeDailyBriefing(base(over)).events) {
    if (/وُلد|وصل|غادر|رواتب/.test(e.textAr)) {
      ok(`under 12 words: ${e.textAr.slice(0, 24)}`,
        e.textAr.split(/\s+/).length < 12, e.textAr);
    }
  }
}

// 60 ticks stay sound.
let t = s;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31701 OK ${pass}/${pass}` : `v31701 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
