// V3.1746 — monthly employment goal printed a fixed
// counted noun for every target: «شغّل 20 مواطن»,
// «شغال 14/20 مواطن», «توظيف 20 مواطن», while 11-99
// takes accusative singular and compound counts follow
// their last two digits (103 مواطنين, 100 مواطن).
// Now via citizensCountAr (V3.1689 family). Display only.
import { readFileSync } from 'node:fs';
import {
  claimOpenGoalReward,
  createOpenGoalsState,
  monthlyRewardsView,
  openGoalCards,
  type OpenGoalsState,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1746, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31746-monthly-employment-counted-noun-test.ts'"));

const NOW = Date.UTC(2026, 11, 15, 12);
const state = (employmentTarget: number): OpenGoalsState => ({
  ...createOpenGoalsState(),
  dayKey: '2026-12-15', monthKey: '2026-12',
  employmentBaseline: 16, employmentTarget,
});

const view = monthlyRewardsView(state(20), 14, NOW);
ok('monthly progress counted noun',
  view.linesAr.includes('التوظيف: شغال 14 من 20 مواطنًا.'),
  view.linesAr.filter((l) => l.includes('التوظيف')).join(' | '));

for (const [target, title] of [
  [20, 'شغّل 20 مواطنًا'],
  [103, 'شغّل 103 مواطنين'],
  [100, 'شغّل 100 مواطن'],
] as const) {
  const card = openGoalCards(state(target), 14, NOW, 0)
    .find((c) => c.id === 'employ:2026-12');
  ok(`card title ${target}`, card?.labelAr === title, card?.labelAr ?? 'missing');
  ok(`card title under 12 words ${target}`, words(title) < 12, title);
}

const paid = claimOpenGoalReward(
  { ...state(103), ready: ['employ:2026-12'] }, 'employ:2026-12', NOW);
ok('claim label counted noun',
  paid.reward.labelsAr.some((l) =>
    l.includes('شهري: توظيف 103 مواطنين — +2 عملتان و+1 ذهب/مواطن')),
  paid.reward.labelsAr.join(' | '));
ok('claim label under 12 words',
  paid.reward.labelsAr.every((l) => words(l) < 12),
  paid.reward.labelsAr.join(' | '));

const src = readFileSync('src/game/openGoals.ts', 'utf8');
const needles = [
  'توظيف ${g.employmentTarget} مواطن',
  '${emp}/${employmentTarget} مواطن',
  'شغّل ${monthEmploymentTarget} مواطن',
];
ok('employment face counted', needles.every((n) => !src.includes(n)),
  needles.filter((n) => src.includes(n)).join(' | '));
ok('employment face uses helper',
  [
    'citizensCountAr(g.employmentTarget)',
    'citizensCountAr(employmentTarget)',
    'citizensCountAr(monthEmploymentTarget)',
  ].every((n) => src.includes(n)));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(game.gold) && game.population > 0,
  `gold=${game.gold} pop=${game.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
