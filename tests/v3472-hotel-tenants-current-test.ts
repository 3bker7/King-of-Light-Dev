// V3.472 — the hotel panel listed paid-stay records (hotelGuests, a
// monthly ring of wealthy stays) under «المستأجرون هنا», so a citizen
// who paid last month and now lives in a house still showed as a
// tenant here, while a family actually lodged by the housing office
// (citizen.hotelCubeId, V3.410/V3.458) with no paid record was
// invisible and the count said zero. Owner law V3.405: the hotel
// panel shows its tenants by count and name — the people living
// there now. Paid records stay as a secondary line for a tenant who
// has one; they never invent a tenant.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { hotelTenantsView } from '../src/game/hotelView';
import { getChainBuildingStatus, isChainTheme } from '../src/game/chains';
import { applyInstantTrades } from '../src/game/liveBourse';
import { makeSlotKey } from '../src/game/production';
import { THEMES } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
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
const [a, b, c] = fresh.citizens;
const HOTEL = 42;
const state = {
  ...fresh,
  // V3.1360: tenants list only under a staffed hotel — only the
  // hotel stands and the citizens are an adult crew pool.
  cubes: fresh.cubes.map((cube) => cube.id === HOTEL ? { ...cube, owner: 'player' as const, themeId: 'hotel' as const, secondThemeId: null, degraded: false } : { ...cube, themeId: null, secondThemeId: null }),
  citizens: fresh.citizens.map((cit) => {
    cit = { ...cit, birthMonth: fresh.totalMonths - 30 * 12, cvFiled: true, jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null };
    if (cit.id === a.id) return { ...cit, homeCubeId: null, hotelCubeId: HOTEL };
    if (cit.id === b.id) return { ...cit, homeCubeId: 7, hotelCubeId: null };
    if (cit.id === c.id) return { ...cit, homeCubeId: null, hotelCubeId: HOTEL + 1 };
    return cit;
  }),
  hotelGuests: [
    { citizenId: b.id, cubeId: HOTEL, slot: 0, month: 0, paidSilver: 30 },
    { citizenId: a.id, cubeId: HOTEL, slot: 0, month: 1, paidSilver: 25 },
  ],
} as unknown as GameState;

const view = hotelTenantsView(state, HOTEL);
check('count is current tenants only', view.count === 1, String(view.count));
check('lodged family member is listed', view.tenants[0]?.citizenId === a.id);
check('housed ex-guest is not invented as tenant',
  !view.tenants.some((t) => t.citizenId === b.id));
check('tenant of another hotel is not listed',
  !view.tenants.some((t) => t.citizenId === c.id));
check('paid record rides as secondary line',
  view.tenants[0]?.paidSilver === 25 && view.tenants[0]?.month === 1);

const empty = hotelTenantsView({ ...state, hotelGuests: [] } as GameState, HOTEL);
check('tenant without paid record still listed', empty.count === 1);
check('no paid line invented', empty.tenants[0]?.paidSilver === undefined);
const none = hotelTenantsView(state, HOTEL + 99);
check('empty hotel says zero plainly', none.count === 0 && none.tenants.length === 0);

// Instinct live V3.471: buying 10 fish left the price at 10. That is
// the fractional-pressure law, not a dead price: impact is under one
// copper step (0.5 silver), so it accumulates as livePressure — shown
// on the panel — and repeated buys tick the price. The subtitle now
// says so instead of promising a visible move per trade.
{
  let prices = { ...fresh.prices };
  let pressure: Record<string, number> = {};
  const first = applyInstantTrades(prices, pressure, [
    { resource: 'fish', qty: 10, side: 'demand', stock: 500 },
  ]);
  check('10-fish buy under one copper step keeps price',
    first.prices.fish === prices.fish, String(first.prices.fish));
  check('pressure accumulates, not lost',
    (first.pressure.fish ?? 0) > 0 && (first.pressure.fish ?? 0) < 0.5,
    String(first.pressure.fish));
  prices = first.prices; pressure = first.pressure;
  let moved = false;
  for (let i = 0; i < 10 && !moved; i++) {
    const r = applyInstantTrades(prices, pressure, [
      { resource: 'fish', qty: 10, side: 'demand', stock: 500 },
    ]);
    prices = r.prices; pressure = r.pressure;
    moved = r.moved.includes('fish');
  }
  check('repeated buys tick the fish price', moved && prices.fish > fresh.prices.fish,
    String(prices.fish));
  check('subtitle names pressure accumulation',
    STRINGS.bourse.subtitle.includes('ضغطًا'));
}

// Instinct live V3.470: forest progress rose 11.6 while the counter
// fell 9 in 13 real seconds — the counter printed raw cycle units
// as seconds while pace was not 1. ETA now divides by the real pace.
{
  const cube = fresh.cubes.find((cu) =>
    cu.owner === 'player' && isChainTheme(cu.themeId));
  check('fresh kingdom has a chain building', !!cube);
  if (cube) {
    const cycle = THEMES[cube.themeId].cycleSeconds ?? 0;
    const chains = {
      ...fresh.chains,
      progress: { ...fresh.chains.progress, [makeSlotKey(cube.id, 0)]: cycle / 2 },
    };
    const status = getChainBuildingStatus(
      fresh.cubes, chains, fresh.warehouse, cube.id, 0,
      new Set([makeSlotKey(cube.id, 0)]), fresh.prices,
      { citizens: fresh.citizens, totalMonths: fresh.totalMonths, kingdomPath: fresh.kingdomPath }
    );
    check('status carries pace and eta', !!status && status.pace > 0 && status.etaSeconds > 0);
    if (status) {
      check('eta is remaining divided by pace',
        Math.abs(status.etaSeconds * status.pace - cycle / 2) < 1e-9,
        `${status.etaSeconds} x ${status.pace} vs ${cycle / 2}`);
    }
  }
}

let after: GameState = fresh;
for (let i = 0; i < 60; i++) after = gameReducer(after, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(after.gold) && after.citizens.length > 0);
console.log(`population ${after.citizens.length} satisfaction ${after.satisfaction}`);
console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
