// V3.467 — last-month human-need stats must survive reload.
// The monthly settlement records households' specific needs: unmet and
// bought by good, cooperative group buys, observed/substitute/delivered
// counts, compost seeds and loop returns, and the production-wheel
// guaranteed-demand share (0..1). The advisor reads all of these to
// warn about unmet needs and report real demand. Both hydrate
// sanitizers dropped every one of the nine fields, so re-entering
// erased the recorded month: the advisor's unmet-need warning and
// demand lines vanished. Law: counts revive whole, per-good maps keep
// only real positive whole entries, the wheel share revives inside
// 0..1, forged negatives/junk invent nothing.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh = createFreshGameState(T, 11, createSeededRng(11));
const state: GameState = {
  ...fresh,
  lastMonthStats: {
    ...fresh.lastMonthStats,
    humanNeedUnmet: { honey: 3, wool: 2 },
    humanNeedBought: { dates: 5, tea: 4 },
    humanNeedGroupBuys: 6,
    humanNeedObserved: 14,
    humanNeedSubstituteBought: 2,
    humanNeedDelivered: 9,
    humanNeedCompostSeeds: 7,
    humanNeedLoopReturns: { ash: 2, scrap: 1 },
    humanNeedWheelShare: 0.7857142857142857,
  },
};
const restored = hydrateGameState(serializeGameState(state, T));
const s = restored.lastMonthStats;
check('unmet by good survives for advisor',
  s.humanNeedUnmet?.honey === 3 && s.humanNeedUnmet?.wool === 2, JSON.stringify(s));
check('bought by good survives',
  s.humanNeedBought?.dates === 5 && s.humanNeedBought?.tea === 4, JSON.stringify(s));
check('group buys survive', s.humanNeedGroupBuys === 6, JSON.stringify(s));
check('observed survives', s.humanNeedObserved === 14, JSON.stringify(s));
check('substitute survives', s.humanNeedSubstituteBought === 2, JSON.stringify(s));
check('delivered survives', s.humanNeedDelivered === 9, JSON.stringify(s));
check('compost seeds survive', s.humanNeedCompostSeeds === 7, JSON.stringify(s));
check('loop returns survive',
  s.humanNeedLoopReturns?.ash === 2 && s.humanNeedLoopReturns?.scrap === 1, JSON.stringify(s));
check('wheel share survives', s.humanNeedWheelShare === 0.7857142857142857, JSON.stringify(s));

const { integrity: _stamp, ...unstamped } = serializeGameState(state, T);
const forged = hydrateGameState({ ...unstamped,
  lastMonthStats: { ...state.lastMonthStats,
    humanNeedUnmet: { honey: -3, wool: 2.9, tea: 'x', dates: 0 },
    humanNeedBought: 'junk',
    humanNeedGroupBuys: -4,
    humanNeedObserved: 14.9,
    humanNeedSubstituteBought: 'x',
    humanNeedDelivered: Number.NaN,
    humanNeedCompostSeeds: -1,
    humanNeedLoopReturns: { ash: -2, scrap: 1.5 },
    humanNeedWheelShare: 1.7 },
} as never);
const f = forged.lastMonthStats;
check('forged unmet keeps only real positive whole entries',
  f.humanNeedUnmet?.wool === 2 && f.humanNeedUnmet?.honey === undefined
    && f.humanNeedUnmet?.tea === undefined && f.humanNeedUnmet?.dates === undefined,
  JSON.stringify(f));
check('forged junk bought map dropped', f.humanNeedBought === undefined, JSON.stringify(f));
check('forged negative group buys invent nothing', f.humanNeedGroupBuys === 0, JSON.stringify(f));
check('forged observed floors whole', f.humanNeedObserved === 14, JSON.stringify(f));
check('forged junk substitute dropped', f.humanNeedSubstituteBought === undefined, JSON.stringify(f));
check('forged NaN delivered dropped', f.humanNeedDelivered === undefined, JSON.stringify(f));
check('forged negative compost invents nothing', f.humanNeedCompostSeeds === 0, JSON.stringify(f));
check('forged loop returns keep only real entries',
  f.humanNeedLoopReturns?.scrap === 1 && f.humanNeedLoopReturns?.ash === undefined,
  JSON.stringify(f));
check('forged wheel share capped at 1', f.humanNeedWheelShare === 1, JSON.stringify(f));

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`population ${sim.citizens.length} satisfaction ${sim.satisfaction}`);
console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
