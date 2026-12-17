// V3.473 — re-entry invented a CV filing month. An employed citizen
// carries cvFiled=true with cvFiledMonth=null (registered, not
// waiting; laborOffice clears the month on hire), but the hydrate
// sanitizer replaced null with the current month, so after a reload
// he looked like he had been waiting since that month — and if he
// later lost his job without a path restamping the month, his wait
// (defection long-wait, visa trigger, labour queue) counted from the
// reload, not from losing work. Same block: negative forged months
// (cv/housing/married/denied-land/last-visa) passed through unclamped
// below zero, inventing years of waiting/cooldown. Law: a recorded
// month revives as recorded; an absent month stays absent; forged
// negative/junk invents nothing.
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
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
const employed = sim.citizens.find((c) => c.jobCubeId !== null && c.cvFiled);
check('simulation has an employed registered citizen', !!employed);
const state: GameState = {
  ...sim,
  totalMonths: 10,
  citizens: sim.citizens.map((c) => c.id === employed!.id
    ? { ...c, cvFiledMonth: null, housingRequestMonth: 7, marriedMonth: 3, deniedLandMonth: 9, lastVisaMonth: 8 }
    : c),
};
const restored = hydrateGameState(serializeGameState(state, T + 3600000));
const rc = restored.citizens.find((c) => c.id === employed!.id)!;
check('employed citizen gains no invented filing month', rc.cvFiledMonth === null,
  String(rc.cvFiledMonth));
check('recorded housing month survives', rc.housingRequestMonth === 7, String(rc.housingRequestMonth));
check('recorded married month survives', rc.marriedMonth === 3, String(rc.marriedMonth));
check('recorded denied-land month survives', rc.deniedLandMonth === 9, String(rc.deniedLandMonth));
check('recorded last-visa month survives', rc.lastVisaMonth === 8, String(rc.lastVisaMonth));

const { integrity: _stamp, ...unstamped } = serializeGameState(state, T + 3600000);
const forgedCitizens = (patch: Record<string, unknown>) => ({
  ...unstamped,
  citizens: (unstamped.citizens as Array<Record<string, unknown>>).map((c) =>
    c.id === employed!.id ? { ...c, ...patch } : c),
});
const forged = hydrateGameState(forgedCitizens({
  cvFiledMonth: -5, housingRequestMonth: -5, marriedMonth: -5,
  deniedLandMonth: -5, lastVisaMonth: -5,
}) as never);
const fc = forged.citizens.find((c) => c.id === employed!.id)!;
check('forged negative cv month invents no wait', fc.cvFiledMonth === null, String(fc.cvFiledMonth));
check('forged negative housing month dropped', fc.housingRequestMonth === null, String(fc.housingRequestMonth));
check('forged negative married month dropped', fc.marriedMonth === null, String(fc.marriedMonth));
check('forged negative denied-land month dropped', fc.deniedLandMonth === null, String(fc.deniedLandMonth));
check('forged negative last-visa month dropped', fc.lastVisaMonth === null, String(fc.lastVisaMonth));

const junk = hydrateGameState(forgedCitizens({ cvFiledMonth: 'x' }) as never);
check('junk cv month stays absent',
  junk.citizens.find((c) => c.id === employed!.id)!.cvFiledMonth === null);
const future = hydrateGameState(forgedCitizens({ cvFiledMonth: 99 }) as never);
check('future cv month clamps to current month',
  future.citizens.find((c) => c.id === employed!.id)!.cvFiledMonth === 10,
  String(future.citizens.find((c) => c.id === employed!.id)!.cvFiledMonth));
const waiting = hydrateGameState(forgedCitizens({ cvFiledMonth: 8 }) as never);
check('real waiting month survives exact',
  waiting.citizens.find((c) => c.id === employed!.id)!.cvFiledMonth === 8);

let after: GameState = restored;
for (let i = 0; i < 60; i++) after = gameReducer(after, { type: 'TICK', now: T + 3600000 + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(after.gold) && after.citizens.length > 0);
console.log(`population ${after.citizens.length} satisfaction ${after.satisfaction}`);
console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
