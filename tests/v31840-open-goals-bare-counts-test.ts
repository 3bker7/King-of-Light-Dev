// V3.1840 — Open-goals lines printed weekly/monthly
// collect, employment and trade progress as bare ratios
// («اجمع 2000 (2/2000)», «شغّل 20 (2/20)», «250 لاعب
// (2/250)») and the play-time line as a bare ratio, while
// the sibling claim labels name the counted noun. Name
// minutes/resources/citizens/players via the existing
// counted-noun helpers. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createOpenGoalsState, monthlyRewardsView, openGoalLines, openGoalPeriodKeys } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1840, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31840-open-goals-bare-counts-test.ts'"));

const linesFor = (week: number, month: number, trade: number, employed: number) => {
  const g = createOpenGoalsState();
  g.collectedWeek = week;
  g.collectedMonth = month;
  g.tradePlayersMonth = Array.from({ length: trade }, (_, i) => `p${i}`);
  return openGoalLines(g, employed);
};

const cases: Array<[string, string[], string]> = [
  ['play minutes named', linesFor(0, 0, 0, 0),
    'لعب 10 دقائق من 30 دقيقة اختياري.'],
  ['weekly collect dual', linesFor(2, 0, 0, 0),
    'أسبوعي: اجمع 2000 مورد: جمعت 2 موردان.'],
  ['weekly collect few', linesFor(3, 0, 0, 0),
    'أسبوعي: اجمع 2000 مورد: جمعت 3 موارد.'],
  ['monthly collect many', linesFor(0, 11, 0, 0),
    'شهري: اجمع 35000 مورد: جمعت 11 موردًا.'],
  ['monthly 50000 named', linesFor(0, 0, 0, 0),
    'أو 50000 مورد ودخول 18 يوم: دخلت 0 يوم.'],
  ['employment dual', linesFor(0, 0, 0, 2),
    'شغّل 20 مواطنًا: شغال 2 مواطنان.'],
  ['employment many', linesFor(0, 0, 0, 11),
    'شغّل 20 مواطنًا: شغال 11 مواطنًا.'],
  ['trade dual', linesFor(0, 0, 2, 0),
    'تجارة شهرية: 2 لاعبان من 250 لاعبًا.'],
  ['trade few', linesFor(0, 0, 3, 0),
    'تجارة شهرية: 3 لاعبين من 250 لاعبًا.'],
  ['trade many', linesFor(0, 0, 11, 0),
    'تجارة شهرية: 11 لاعبًا من 250 لاعبًا.'],
];
for (const [name, lines, want] of cases) {
  ok(name, lines.includes(want), JSON.stringify(lines));
  ok(`${name} under 12 words`, words(want) < 12, want);
}

const all = linesFor(2, 11, 2, 2).join('\n');
for (const bare of ['10/30', '(2/2000)', '(11/35000)', 'أو 50000 ودخول',
  'شغّل 20 (2/20)', '250 لاعب (2/250)']) {
  ok(`no bare ratio ${bare}`, !all.includes(bare), all);
}

// Monthly-rewards twin face: same bare ratios/counts.
const nowMs = 1_700_000_000_000;
const { monthKey } = openGoalPeriodKeys(nowMs);
const mg = createOpenGoalsState();
mg.monthKey = monthKey;
mg.collectedMonth = 2;
mg.tradePlayersMonth = ['a', 'b'];
mg.claimed = [`collect-month35:${monthKey}`, `employ:${monthKey}`];
const mLines = monthlyRewardsView(mg, 2, nowMs).linesAr;
for (const want of [
  `شهر ${monthKey}: جمعت 2 موردان من 35000 مورد.`,
  'أو 50000 مورد ودخول 18 يوم.',
  'هدف 50000 مورد بالتحدي، لكنه شهري.',
  'التوظيف: شغال 2 مواطنان من 20 مواطنًا.',
  'تجارة شهرية: 2 لاعبان من 250 لاعبًا.',
  'استلمت 2 جائزتان شهريتان من جوائز الشهر.',
]) {
  ok(`monthly twin ${want}`, mLines.includes(want), JSON.stringify(mLines));
  ok(`monthly twin under 12 ${want}`, words(want) < 12, want);
}
for (const bare of ['جمعت 2/35000', 'أو 50000 ودخول', 'هدف 50000 بالتحدي',
  'شغال 2 من', 'تجارة 250 لاعب (2/250)', 'استلمت 2 من جوائز']) {
  ok(`monthly twin no bare ${bare}`,
    !mLines.join('\n').includes(bare), mLines.join('\n'));
}

const src = readFileSync('src/game/openGoals.ts', 'utf8');
for (const bare of ['لعب 10/30 دقيقة', 'اجمع 2000 (${', 'اجمع 35000 (${',
  '`أو 50000 ودخول', 'شغّل ${s.employmentTarget} (${',
  'تاجر مع 250 لاعب (${']) {
  ok(`source clean ${bare}`, !src.includes(bare));
}
for (const helper of ['minutesCountAr(10)', 'resourcesCountAr(2000)',
  'resourcesCountAr(35000)', 'resourcesCountAr(50000)',
  'citizensCountAr(s.employmentTarget)', 'playersCountAr(250)']) {
  ok(`helper used ${helper}`, src.includes(helper));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
