// V3.1510 — justice stop read whole-gold arrears only:
// silver-only arrears never stopped, mixed hid their silver,
// and the advisor line routed silver-only arrears away from bank.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { judgeJusticeStop, describeJusticeStopAr } from '../src/game/kingdomIdentity';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1510, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31510-justice-arrears-silver-test.ts'"));

const base = { seatCaptureShare: 0, informationCaptureShare: 0, classImpoverished: false };

// Silver-only arrears stop and name exact silver.
const silverOnly = judgeJusticeStop({ arrearsGold: 0, arrearsSilver: 99, ...base } as any);
ok('silver-only arrears stop justice', silverOnly.stop, JSON.stringify(silverOnly));
ok('silver-only reason names exact silver',
  silverOnly.reasonsAr.some((r) => r.includes('99 فضة')),
  silverOnly.reasonsAr.join(' | '));

// Mixed arrears name gold and silver.
const mixed = judgeJusticeStop({ arrearsGold: 2, arrearsSilver: 99, ...base } as any);
ok('mixed arrears name gold and silver',
  mixed.reasonsAr.some((r) => r.includes('2 ذهب و99 فضة')),
  mixed.reasonsAr.join(' | '));
ok('every line under 12 words',
  describeJusticeStopAr(mixed).split('\n').every(
    (l) => l.trim().split(/\s+/).length < 12),
  describeJusticeStopAr(mixed));

// No arrears at all passes.
const none = judgeJusticeStop({ arrearsGold: 0, arrearsSilver: 0, ...base } as any);
ok('no arrears passes', !none.stop, JSON.stringify(none));

// Forged silver remainder clamps under one gold (99.5 since V3.1537).
const forged = judgeJusticeStop({ arrearsGold: 0, arrearsSilver: 5000, ...base } as any);
ok('forged silver clamped',
  forged.reasonsAr.some((r) => r.includes('99.5 فضة')) &&
    !forged.reasonsAr.join(' ').includes('5000'),
  forged.reasonsAr.join(' | '));

// Advisor passes real silver and routes arrears pool to bank.
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('advisor passes arrears silver to justice',
  advisor.includes('arrearsSilver: input.arrearsSilver'));
ok('advisor routes silver arrears to bank',
  advisor.includes('arrearsPoolSilver(input.arrears, input.arrearsSilver) <= 0'));

let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) st = gameReducer(st, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!st && Number.isFinite(st.gold));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
