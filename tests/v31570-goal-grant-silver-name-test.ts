// V3.1570 — the per-citizen goal grant toast named the raw silver
// count («+4500 فضة لكل مواطن» for the monthly 45 gold/citizen
// reward), hiding the gold part on the player's face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { openGoalPeriodKeys } from '../src/game/openGoals';
import { createSeededRng } from '../src/game/rng';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1570, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31570-goal-grant-silver-name-test.ts'"));

const T = Date.UTC(2026, 11, 15, 12);
const keys = openGoalPeriodKeys(T);

function claimToast(readyId: string): string[] {
  let s: any = createFreshGameState(T, 11, createSeededRng(11));
  s = gameReducer(s, { type: 'TICK', now: T });
  const citizens = s.citizens.map((c: any) => ({ ...c, wealth: 10, wageSilver: 90 }));
  const before = {
    ...s, gold: 100000, treasurySilver: 0, citizens,
    citizenWealth: citizens.reduce((a: number, c: any) => a + c.wealth, 0),
    openGoals: { ...s.openGoals, ready: [readyId], claimed: [] },
  };
  const claimed: any = gameReducer(before,
    { type: 'CLAIM_GOAL_REWARD', claimId: readyId, now: T } as never);
  return (claimed.toasts ?? []).map((t: any) => t.message ?? '');
}

// Monthly 45 gold/citizen = 4500 silver: toast names gold.
{
  const texts = claimToast(`collect-month35:${keys.monthKey}`);
  const grant = texts.find((t) => t.includes('منحة من اللعبة للمواطنين'));
  ok('monthly grant toast present', !!grant, texts.join(' | '));
  if (grant) {
    ok('monthly grant names gold and silver',
      grant.includes(`+${formatSilverAr(4500)} لكل مواطن`), grant);
    ok('monthly grant not raw silver', !grant.includes('4500 فضة'), grant);
    ok('monthly grant lines under 12 words',
      grant.split('\n').every((seg) =>
        seg.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12),
      grant);
  }
}

// Daily login 10 silver/citizen: under-gold naming unchanged.
{
  const texts = claimToast(`login:${keys.dayKey}`);
  const grant = texts.find((t) => t.includes('منحة من اللعبة للمواطنين'));
  ok('daily grant toast present', !!grant, texts.join(' | '));
  if (grant) {
    ok('daily grant keeps silver naming',
      grant.includes(`+${formatSilverAr(10)} لكل مواطن`), grant);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31570 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
