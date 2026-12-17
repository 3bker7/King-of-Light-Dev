// V3.482 — King's Coin lastBonusMonth bounded on re-entry.
// Honest writers stamp the month the monthly commitment bonus was
// granted (at most the saved totalMonths; genesis is -1). Hydrate,
// the save writer and absence settlement accepted any finite
// month, and the engine guard was `!== totalMonths`: one forged
// record (1e9) differed from the current month, so a kingdom that
// had already taken this month's bonus took it again on re-entry
// — a repeat mint of bonusOwedCents. Law: a stamp past the saved
// months is impossible and collapses to the saved month (never to
// -1/never-granted, which would itself mint the repeat); honest
// stamps survive exact; the engine grants only for a stamp strictly
// before the boundary month, so a future stamp in live state mints
// nothing.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import {
  createKingsCoinState,
  kingsCoinMonthlyBoundary,
  MONTHLY_BONUS_CENTS,
} from '../src/game/kingsCoin';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.now();
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11), undefined, undefined, true);
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction, 'day', sim.day, 'months', sim.totalMonths);
check('simulation ran', sim.citizens.length > 0);

const withBonus = (month: number): GameState => ({
  ...sim,
  kingsCoin: { ...sim.kingsCoin, lastBonusMonth: month },
});

// Honest bound survives exact: granted in the saved month itself.
const honest = withBonus(sim.totalMonths);
const restored = hydrateGameState(serializeGameState(honest, T));
check('honest bonus month survives exact',
  restored.kingsCoin.lastBonusMonth === sim.totalMonths,
  String(restored.kingsCoin.lastBonusMonth));
// Genesis -1 survives exact.
const genesis = hydrateGameState(serializeGameState(withBonus(-1), T));
check('genesis bonus month survives exact', genesis.kingsCoin.lastBonusMonth === -1,
  String(genesis.kingsCoin.lastBonusMonth));

const { integrity: _stamp, ...unstamped } = serializeGameState(honest, T);
const forgedSave = (month: number) => ({
  ...unstamped,
  kingsCoin: { ...unstamped.kingsCoin, lastBonusMonth: month },
});

// Forged far-future stamp: collapses to the saved month, never to
// never-granted (that would mint the repeat bonus itself).
const forged = hydrateGameState(forgedSave(1e9) as never);
check('forged bonus month collapses to saved month',
  forged.kingsCoin.lastBonusMonth === sim.totalMonths,
  String(forged.kingsCoin.lastBonusMonth));

// One past the saved months is already impossible.
const over = hydrateGameState(forgedSave(sim.totalMonths + 1) as never);
check('bonus month past saved months collapses',
  over.kingsCoin.lastBonusMonth === sim.totalMonths,
  String(over.kingsCoin.lastBonusMonth));

// Junk invents no grant record beyond genesis.
const junk = hydrateGameState(forgedSave('forever' as never) as never);
check('junk bonus month is genesis', junk.kingsCoin.lastBonusMonth === -1,
  String(junk.kingsCoin.lastBonusMonth));
const negative = hydrateGameState(forgedSave(-5) as never);
check('negative bonus month is genesis', negative.kingsCoin.lastBonusMonth === -1,
  String(negative.kingsCoin.lastBonusMonth));

// The save writer never writes a forged stamp back out.
const written = serializeGameState(withBonus(1e9), T);
check('writer collapses forged bonus month',
  written.kingsCoin.lastBonusMonth === sim.totalMonths,
  String(written.kingsCoin.lastBonusMonth));
const writtenHonest = serializeGameState(honest, T);
check('writer keeps honest bonus month exact',
  writtenHonest.kingsCoin.lastBonusMonth === sim.totalMonths,
  String(writtenHonest.kingsCoin.lastBonusMonth));

// Absence settlement: what returns is a month the kingdom lived.
const away = simulateOfflineProgress(
  { ...forgedSave(1e9), lastSavedAt: T } as never,
  T + 2 * 24 * 3600 * 1000,
);
check('absence settlement bounds forged bonus month',
  away.restored.kingsCoin.lastBonusMonth <= away.restored.totalMonths,
  `${away.restored.kingsCoin.lastBonusMonth}/${away.restored.totalMonths}`);

// The engine itself: a future stamp in live state mints nothing,
// even with 28 qualified days in the window.
const qualifiedDayKeys = Array.from({ length: 28 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 11, 17) - i * 24 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
});
const coin = {
  ...createKingsCoinState(),
  unlocked: true,
  qualifiedDayKeys,
  lastBonusMonth: 1e9,
};
const facts = {
  level: 2, provinceCount: 0, meanWageGold: 10,
  treasuryValueSilver: 0, treasuryPurseSilver: 0,
  monthlyOutflowSilver: 0, totalMonths: 5,
};
const future = kingsCoinMonthlyBoundary(coin, facts);
check('engine mints nothing for a future bonus stamp',
  future.coin.bonusOwedCents === 0 && future.coin.lastBonusMonth === 1e9,
  `${future.coin.bonusOwedCents}/${future.coin.lastBonusMonth}`);

// Honest grant unchanged: last month's stamp grants this month once.
const due = kingsCoinMonthlyBoundary({ ...coin, lastBonusMonth: 4 }, facts);
check('honest due bonus still grants',
  due.coin.bonusOwedCents === MONTHLY_BONUS_CENTS[0] && due.coin.lastBonusMonth === 5,
  `${due.coin.bonusOwedCents}/${due.coin.lastBonusMonth}`);
const again = kingsCoinMonthlyBoundary(due.coin, facts);
check('same-month bonus still granted only once',
  again.coin.bonusOwedCents === MONTHLY_BONUS_CENTS[0],
  String(again.coin.bonusOwedCents));

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
