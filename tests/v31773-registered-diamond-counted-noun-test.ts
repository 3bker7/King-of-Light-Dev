// V3.1773 — registered/reward diamond faces still printed the
// bare collective «ماس» for every count («10 ماس», «20 ماس»,
// «3 ماس مسجّل», «+2 ماس»), and the referral claim summary
// printed a fixed citizen form («× 3 مواطن»). Arabic counted
// nouns take the dual/plural/accusative-singular by band, with
// the adjective agreeing («2 ماستان مسجلتان», «3 ماسات مسجلة»,
// «20 ماسةً مسجلة»). Display only, no reward number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import * as countNoun from '../src/game/countNounAr';
import { referralView } from '../src/game/referral';
import { inviteCodeVerificationRewardView } from '../src/game/inviteView';
import {
  claimOpenGoalReward, createOpenGoalsState, monthlyRewardsView,
  openGoalLines, openGoalPeriodKeys,
} from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const linesUnder12 = (ls: string[]) =>
  ls.every((l) => l.split('\n').every((s) => words(s) < 12));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1773, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31773-registered-diamond-counted-noun-test.ts'"));

const registered = (countNoun as any).registeredDiamondsCountAr;
const bands = [
  [0, '0 ماسة مسجلة'], [1, '1 ماسة مسجلة'],
  [2, '2 ماستان مسجلتان'], [3, '3 ماسات مسجلة'],
  [10, '10 ماسات مسجلة'], [11, '11 ماسةً مسجلة'],
  [20, '20 ماسةً مسجلة'], [103, '103 ماسات مسجلة'],
] as const;
for (const [n, face] of bands) {
  ok(`registeredDiamondsCountAr ${n}`,
    typeof registered === 'function' && registered(n) === face,
    typeof registered === 'function' ? registered(n) : 'helper missing');
}

const NOW = Date.UTC(2026, 11, 20, 12);
const referral = referralView({ signedIn: false, citizens: 3 }).linesAr;
ok('referral inviter diamonds plural',
  referral.some((l) => l.includes('الداعي: 10 ماسات')), referral.join(' | '));
ok('referral invitee diamonds accusative',
  referral.some((l) => l.includes('المدعو: 20 ماسةً')), referral.join(' | '));

const invite = inviteCodeVerificationRewardView({
  goals: undefined, nowMs: NOW, signedIn: false, citizens: 3,
  treasurySilverTotal: 0, coinPriceSilver: 100,
}).linesAr;
ok('invite code diamonds plural',
  invite.some((l) => l.includes('جائزة الكود: 3 ماسات')), invite.join(' | '));
ok('invite friend diamonds plural',
  invite.some((l) => l.includes('ساعة يومية: 7 ماسات')), invite.join(' | '));

const goalLines = openGoalLines(undefined, 0);
ok('goal lines two diamonds dual',
  goalLines.some((l) => l.includes('و2 ماستان')), goalLines.join(' | '));
ok('goal lines three diamonds plural',
  goalLines.some((l) => l.includes('جائزة التجارة: 3 ماسات')),
  goalLines.join(' | '));

const monthly = monthlyRewardsView(undefined, 0, NOW).linesAr;
ok('monthly two diamonds dual',
  monthly.some((l) => l.includes('و2 ماستان')), monthly.join(' | '));
ok('monthly registered three plural',
  monthly.some((l) => l.includes('جائزتها 3 ماسات مسجلة')),
  monthly.join(' | '));

// Claim labels for every diamond-paying goal.
const { monthKey } = openGoalPeriodKeys(NOW);
const claimCases: Array<[string, string]> = [
  [`collect-month50:${monthKey}`, '+2 ماستان'],
  [`trade-250-month:${monthKey}`, '+3 ماسات'],
  ['invest-2000', '+1 ماسة'],
  ['alliance', '+3 ماسات'],
  ['invite-friend', '+7 ماسات'],
  ['invite-code', '+3 ماسات'],
];
for (const [id, face] of claimCases) {
  const state = { ...createOpenGoalsState(), ready: [id] };
  const out = claimOpenGoalReward(state as never, id, NOW);
  const label = out.reward.labelsAr.join('\n');
  ok(`claim ${id} diamond form`,
    out.status === 'paid' && label.includes(face), label);
}

// Source scan: no bare collective diamond count or fixed
// citizen form left on the player faces in scope.
for (const file of [
  'src/App.tsx', 'src/components/AdvisorOverlay.tsx',
  'src/game/openGoals.ts', 'src/game/inviteView.ts',
  'src/game/referral.ts',
]) {
  const src = readFileSync(file, 'utf8');
  ok(`no bare diamond count in ${file}`,
    !/(\d+|\}\s*) ماس(?![\p{L}])/u.test(src));
}
const app = readFileSync('src/App.tsx', 'utf8');
ok('referral summary citizens counted noun',
  app.includes('citizensCountAr(state.citizens.length)') &&
  !app.includes('${state.citizens.length} مواطن دلوقتي'));

ok('faces under 12 words',
  linesUnder12([...referral, ...invite, ...goalLines, ...monthly]));

let t = createFreshGameState(NOW, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31773 OK ${pass}/${pass}` : `v31773 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
