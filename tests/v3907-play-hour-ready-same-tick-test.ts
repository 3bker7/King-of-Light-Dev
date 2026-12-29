// V3.907 — play-hour goal readiness lagged one tick: the goals
// block read kingsCoin.play.playedMs BEFORE accruePlayTick ran
// later in the same TICK, so the tick completing 60 minutes did
// not ready «العب ساعة اليوم» until the next tick. The goals
// event must read the accrued value for this tick.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { realDayKey } from '../src/game/kingsCoin';
import { openGoalPeriodKeys } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

// Midday UTC so device-local and UTC day keys agree in any zone
// within +/-12h of UTC for this fixture date.
const now = Date.UTC(2026, 11, 18, 12, 0, 0);
const s = createFreshGameState(now - 3_600_000);
const almost = {
  ...s,
  kingsCoin: {
    ...s.kingsCoin,
    play: {
      dayKey: realDayKey(now),
      playedMs: 60 * 60_000 - 1_000,
      kinds: [],
      lastTickRealMs: now - 2_000,
    },
  },
};
const after = gameReducer(almost, { type: 'TICK', now } as never);
check('tick credits the completing seconds',
  after.kingsCoin.play.playedMs >= 60 * 60_000,
  `playedMs=${after.kingsCoin.play.playedMs}`);
const readyId = `play60:${openGoalPeriodKeys(now).dayKey}`;
check('hour goal ready in the same tick',
  (after.openGoals?.ready ?? []).includes(readyId),
  JSON.stringify(after.openGoals?.ready));
check('version at least V3.907', Number(GAME_VERSION.replace('V3.', '')) >= 907, GAME_VERSION);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3907 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
