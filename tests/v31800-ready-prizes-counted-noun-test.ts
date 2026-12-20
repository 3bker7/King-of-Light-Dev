// V3.1800 — prize-ready faces printed a fixed singular counted
// noun for every ready count («جاهز دلوقتي: 2 جائزة شهرية»,
// «عندك 3 جائزة إحالة جاهزة»), while 2 takes the dual with a
// dual adjective and 3-10 the plural. Now via new prizes helpers
// from the countedNounAr family (V3.1689). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  claimPressFundingSpendView, createOpenGoalsState,
  monthlyRewardsView, openGoalPeriodKeys,
} from '../src/game/openGoals';
import { referralView } from '../src/game/referral';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1800, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31800-ready-prizes-counted-noun-test.ts'"));

const NOW = 1_700_000_000_000;
const { monthKey: M } = openGoalPeriodKeys(NOW);
const monthlyIds = [
  `collect-month35:${M}`, `collect-month50:${M}`,
  `employ:${M}`, `trade-250-month:${M}`,
];
const monthlyLine = (n: number) => monthlyRewardsView(
  { ...createOpenGoalsState(), ready: monthlyIds.slice(0, n) }, 0, NOW,
).linesAr.find((l) => l.startsWith('جاهز دلوقتي')) ?? '';
ok('one monthly prize singular',
  monthlyLine(1) === 'جاهز دلوقتي: 1 جائزة شهرية.', monthlyLine(1));
ok('two monthly prizes dual',
  monthlyLine(2) === 'جاهز دلوقتي: 2 جائزتان شهريتان.', monthlyLine(2));
ok('three monthly prizes plural',
  monthlyLine(3) === 'جاهز دلوقتي: 3 جوائز شهرية.', monthlyLine(3));
ok('four monthly prizes plural',
  monthlyLine(4) === 'جاهز دلوقتي: 4 جوائز شهرية.', monthlyLine(4));

const readyLine = (n: number) => claimPressFundingSpendView(
  {
    ...createOpenGoalsState(),
    ready: Array.from({ length: n }, (_, i) => `goal-${i}`),
  },
  10, 0, 1000, false, 0, NOW,
).linesAr.find((l) => l.startsWith('جاهز دلوقتي')) ?? '';
ok('one ready prize singular',
  readyLine(1) === 'جاهز دلوقتي: 1 جائزة.', readyLine(1));
ok('two ready prizes dual',
  readyLine(2) === 'جاهز دلوقتي: 2 جائزتان.', readyLine(2));
ok('three ready prizes plural',
  readyLine(3) === 'جاهز دلوقتي: 3 جوائز.', readyLine(3));
ok('eleven ready prizes singular',
  readyLine(11) === 'جاهز دلوقتي: 11 جائزة.', readyLine(11));
ok('103 ready prizes plural tail',
  readyLine(103) === 'جاهز دلوقتي: 103 جوائز.', readyLine(103));

const referralLine = (n: number) => referralView({
  rulesPublished: true, signedIn: true, ownUid: 'u1',
  origin: 'https://example.test', invitedCount: n,
  readyGrants: Array.from({ length: n }, (_, i) => ({
    id: `g${i}`, labelAr: 'جائزة', diamonds: 10, gold: 30,
  })) as never,
  citizens: 10,
}).linesAr.find((l) => l.includes('جائزة إحالة') || l.includes('جوائز إحالة')
  || l.includes('جائزتا إحالة')) ?? '';
ok('one referral prize singular',
  referralLine(1).includes('عندك 1 جائزة إحالة جاهزة'), referralLine(1));
ok('two referral prizes dual',
  referralLine(2).includes('عندك 2 جائزتا إحالة جاهزتان'), referralLine(2));
ok('three referral prizes plural',
  referralLine(3).includes('عندك 3 جوائز إحالة جاهزة'), referralLine(3));
ok('eleven referral prizes singular',
  referralLine(11).includes('عندك 11 جائزة إحالة جاهزة'), referralLine(11));

const friendLine = (n: number) => referralView({
  rulesPublished: true, signedIn: true, ownUid: 'u1',
  origin: 'https://example.test', invitedCount: 0, readyGrants: [],
  goals: {
    ...createOpenGoalsState(),
    ready: Array.from({ length: n }, (_, i) => `invite-friend:f${i}`),
  },
  citizens: 10,
}).linesAr.find((l) => l.includes('صديق قديمة')
  || l.includes('صديق قديمتان')) ?? '';
ok('one old friend prize singular',
  friendLine(1).includes('عندك 1 جائزة صديق قديمة'), friendLine(1));
ok('two old friend prizes dual',
  friendLine(2).includes('عندك 2 جائزتا صديق قديمتان'), friendLine(2));
ok('three old friend prizes plural',
  friendLine(3).includes('عندك 3 جوائز صديق قديمة'), friendLine(3));
ok('eleven old friend prizes singular',
  friendLine(11).includes('عندك 11 جائزة صديق قديمة'), friendLine(11));

for (const [label, line] of [
  ['monthly2', monthlyLine(2)], ['ready3', readyLine(3)],
  ['referral2', referralLine(2)], ['friend3', friendLine(3)],
] as const) {
  ok(`line under 12 words ${label}`, words(line) < 12, line);
}

const goalsSrc = readFileSync('src/game/openGoals.ts', 'utf8');
const referralSrc = readFileSync('src/game/referral.ts', 'utf8');
ok('source counted',
  !goalsSrc.includes('${readyMonthly} جائزة شهرية')
  && !goalsSrc.includes('${ready.length} جائزة.')
  && !referralSrc.includes('${ready.length} جائزة إحالة جاهزة')
  && !referralSrc.includes('${readyFriends} جائزة صديق قديمة')
  && goalsSrc.includes('monthlyPrizesCountAr(readyMonthly)')
  && goalsSrc.includes('prizesCountAr(ready.length)')
  && referralSrc.includes('readyReferralPrizesCountAr(ready.length)')
  && referralSrc.includes('oldFriendPrizesCountAr(readyFriends)'));

let state = createFreshGameState(NOW, NOW, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
