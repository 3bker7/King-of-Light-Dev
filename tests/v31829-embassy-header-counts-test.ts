// V3.1829 — Embassy header alliance counts printed bare
// («طلبات مستنية 2», «نشطة 3», «موقوفة 2», «الكل 2/4») and the
// cap line used a fixed plural; name the counted noun with agreeing
// adjective via countNounAr helpers. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  activeEmbassiesCountAr,
  embassiesCountAr,
  nonDissolvedEmbassiesCountAr,
  suspendedEmbassiesCountAr,
  waitingRequestsCountAr,
} from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1829, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31829-embassy-header-counts-test.ts'"));

for (const [n, want] of [
  [1, '1 طلب مستني'], [2, '2 طلبان مستنيان'],
  [3, '3 طلبات مستنية'], [11, '11 طلبًا مستنيًا'],
] as const) {
  ok(`waiting requests ${n}`, waitingRequestsCountAr(n) === want,
    waitingRequestsCountAr(n));
  ok(`waiting line under 12 words ${n}`,
    words(waitingRequestsCountAr(n)) < 12);
}
for (const [n, want] of [
  [1, '1 سفارة نشطة'], [2, '2 سفارتان نشطتان'],
  [3, '3 سفارات نشطة'], [11, '11 سفارة نشطة'],
] as const) {
  ok(`active embassies ${n}`, activeEmbassiesCountAr(n) === want,
    activeEmbassiesCountAr(n));
  ok(`active line under 12 words ${n}`,
    words(activeEmbassiesCountAr(n)) < 12);
}
for (const [n, want] of [
  [1, '1 سفارة موقوفة'], [2, '2 سفارتان موقوفتان'],
  [3, '3 سفارات موقوفة'], [11, '11 سفارة موقوفة'],
] as const) {
  ok(`suspended embassies ${n}`, suspendedEmbassiesCountAr(n) === want,
    suspendedEmbassiesCountAr(n));
  ok(`suspended line under 12 words ${n}`,
    words(suspendedEmbassiesCountAr(n)) < 12);
}
for (const [n, want] of [
  [2, '2 سفارتان'], [4, '4 سفارات'], [11, '11 سفارة'],
] as const) {
  ok(`total embassies ${n}`, embassiesCountAr(n) === want,
    embassiesCountAr(n));
}
ok('total line under 12 words',
  words(`الكل ${embassiesCountAr(2)} / ${embassiesCountAr(4)}`) < 12);
for (const [n, want] of [
  [2, '2 سفارتان غير منحلّتين'], [4, '4 سفارات غير منحلّة'],
  [11, '11 سفارة غير منحلّة'],
] as const) {
  ok(`non-dissolved embassies ${n}`,
    nonDissolvedEmbassiesCountAr(n) === want,
    nonDissolvedEmbassiesCountAr(n));
  ok(`cap line under 12 words ${n}`,
    words(`الحد الأقصى ${nonDissolvedEmbassiesCountAr(n)}.`) < 12);
}

const src = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
ok('waiting names noun',
  src.includes('{waitingRequestsCountAr(allianceView.pendingCount)}'));
ok('no bare waiting', !src.includes('طلبات مستنية {allianceView.pendingCount}'));
ok('active names noun',
  src.includes('{activeEmbassiesCountAr(allianceView.activeCount)}'));
ok('no bare active', !src.includes('نشطة {allianceView.activeCount}'));
ok('suspended names noun',
  src.includes('{suspendedEmbassiesCountAr(allianceView.suspendedCount)}'));
ok('no bare suspended', !src.includes('موقوفة {allianceView.suspendedCount}'));
ok('total names noun',
  src.includes('الكل {embassiesCountAr(nonDissolvedCount)} / {embassiesCountAr(MAX_EMBASSY_AGREEMENTS_PER_KINGDOM)}'));
ok('no bare total',
  !src.includes('الكل {nonDissolvedCount}/{MAX_EMBASSY_AGREEMENTS_PER_KINGDOM}'));
ok('cap names noun',
  src.includes('الحد الأقصى {nonDissolvedEmbassiesCountAr(MAX_EMBASSY_AGREEMENTS_PER_KINGDOM)}.'));
ok('no fixed cap plural',
  !src.includes('{MAX_EMBASSY_AGREEMENTS_PER_KINGDOM} سفارات غير منحلّة'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
