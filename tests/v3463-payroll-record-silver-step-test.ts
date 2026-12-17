// V3.463 — payroll record must keep its silver step on reload.
// Monthly settlement records due/paid/crew/debt/cover in gold as
// silver/100 (e.g. due 12.34), but hydrate floored every field to
// whole gold, so re-entering rewrote the statement downward and
// hid sub-gold unpaid debt (0.56 -> 0). Law: money fields revive
// on the copper step they were recorded on, day/workers stay whole,
// forged negatives invent nothing.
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
  lastPayroll: {
    day: 30, workers: 7, due: 12.34, paid: 11.78,
    crewDue: 13.5, crewPaid: 12.25, unpaidDebt: 0.56,
    treasuryBefore: 1689.09, palaceCover: 1.5, palaceExhausted: false,
  },
};
const restored = hydrateGameState(serializeGameState(state, T));
const p = restored.lastPayroll;
check('due/paid keep silver step', p?.due === 12.34 && p?.paid === 11.78, JSON.stringify(p));
check('crew fields keep silver step', p?.crewDue === 13.5 && p?.crewPaid === 12.25, JSON.stringify(p));
check('sub-gold unpaid debt not hidden', p?.unpaidDebt === 0.56, JSON.stringify(p));
check('treasury/cover keep silver step', p?.treasuryBefore === 1689.09 && p?.palaceCover === 1.5, JSON.stringify(p));
check('day/workers stay whole', p?.day === 30 && p?.workers === 7, JSON.stringify(p));

const { integrity: _stamp, ...unstamped } = serializeGameState(state, T);
const forged = hydrateGameState({ ...unstamped,
  lastPayroll: { day: 30.9, workers: 7.9, due: -5, paid: 'x', unpaidDebt: 0.567 },
} as never);
check('forged negative/junk money invents nothing',
  forged.lastPayroll?.due === 0 && forged.lastPayroll?.paid === 0,
  JSON.stringify(forged.lastPayroll));
check('forged off-step debt snaps to copper step',
  forged.lastPayroll?.unpaidDebt === 0.565,
  JSON.stringify(forged.lastPayroll));
check('forged day/workers floor whole',
  forged.lastPayroll?.day === 30 && forged.lastPayroll?.workers === 7,
  JSON.stringify(forged.lastPayroll));

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`population ${sim.citizens.length} satisfaction ${sim.satisfaction}`);
console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
