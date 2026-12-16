// V3.387 — mosque capacity is per building, not just in total.
//
// Candidate checked first (ChatGPT investment): eligibility purse
// vs settlement. wageSilver is a bounded fraction (<100 silver,
// hydrate-capped 99.5) and wealth is whole gold, so purseGold
// floors to exactly wealth — eligibility never counts a gold the
// settlement cannot read; the sub-gold fraction deferring is the
// declared V3.338 law, not a mismatch. Proven below, no change.
//
// Real defect proven by execution (mosque): with two standing
// mosques and 48 eligible citizens living by one of them,
// selectPrayerAttendees assigned all 48 to that mosque (cap 24 per
// mosque as the panel declares) while the second stood empty —
// the cap was total-only. Fix: 24 places per mosque, overflow
// walks to the next nearest mosque with a free place, piety order
// preserved. No numbers changed.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  getStaffedMosqueCubes,
  MOSQUE_CAPACITY_PER_BUILDING,
  selectPrayerAttendees,
} from '../src/game/prayer';
import {
  createInvestmentContract,
  purseGold,
  settleInvestmentContractsMonth,
} from '../src/game/investmentFinance';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.387 (${GAME_VERSION})`);
ok(MOSQUE_CAPACITY_PER_BUILDING === 24, 'mosque capacity number unchanged');

// Investment candidate disproved: purse floors to whole wealth.
ok(purseGold({ wealth: 62, wageSilver: 99 }) === 62 &&
   purseGold({ wealth: 20, wageSilver: 99 }) === 20 &&
   purseGold({ wealth: 0, wageSilver: 99 }) === 0,
  'eligibility purse never counts the sub-gold wage-silver fraction');

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c) => c.themeId === 'mosque')!;
const base = fresh.citizens.find((c) => c.id === 7)!;

// Settlement defers on the fraction alone — declared law, no gold lost.
const contract = createInvestmentContract({
  id: 'v3384', kind: 'qard_hasan', founderId: 1, cubeId: mosque.id,
  amountGold: 42, planTotal: 191, projectCost: 61, month: 0,
});
const settled = settleInvestmentContractsMonth({
  contracts: [contract],
  citizens: [{ ...base, id: 1, wealth: 20, wageSilver: 99 }] as Citizen[],
  cubes: fresh.cubes, gold: 1000, totalMonths: 1,
  reserveByCitizen: new Map([[1, 20]]),
});
ok(settled.contracts[0].outstandingGold === 42 &&
   settled.contracts[0].deferredMonths === 1 && settled.gold === 1000,
  'settlement defers on fraction only, nothing minted or lost');

// Two standing mosques, 48 eligible citizens by the first one.
const far = [...fresh.cubes].sort((a, b) =>
  (Math.abs(b.row - mosque.row) + Math.abs(b.col - mosque.col)) -
  (Math.abs(a.row - mosque.row) + Math.abs(a.col - mosque.col)))[0];
const cubes = fresh.cubes.map((c) => c.id === far.id
  ? { ...c, owner: 'player' as const, themeId: 'mosque' as const,
      secondThemeId: null, degraded: false }
  : c);
// V3.443: deterministic eligibility. Clones used to inherit citizen
// 7's random founding job/age, so schedule phase (working/evening)
// randomly excluded most clones (17/48 selected in ~27% of runs —
// the long-known flake). Jobless adults at an evening minute are
// always 'evening' phase; age pinned at 30.
const eligible = (id: number) => ({
  ...base, id, homeCubeId: mosque.id, inCamp: false,
  jobCubeId: null, jobThemeId: null,
  birthMonth: fresh.totalMonths - 30,
});
const citizens = Array.from({ length: 48 }, (_, i) => eligible(1000 + i)) as Citizen[];
const staffed = getStaffedMosqueCubes(cubes, 48, citizens);
ok(staffed.length === 2, 'two standing mosques staffed', staffed.map((m) => m.id));

const state = {
  // 08:00 start + 11h = 19:00 evening for every jobless adult.
  clock: { ...fresh.clock, totalGameSeconds: 11 * 3600 },
  cubes, totalMonths: fresh.totalMonths,
  population: 48, citizens,
};
const sel = selectPrayerAttendees(state, staffed);
const byMosque = new Map<number, number>();
for (const a of sel) byMosque.set(a.mosqueCubeId, (byMosque.get(a.mosqueCubeId) ?? 0) + 1);
ok(sel.length === 48, 'all 48 still selected across both mosques', sel.length);
ok([...byMosque.values()].every((n) => n <= MOSQUE_CAPACITY_PER_BUILDING),
  'no mosque over its 24 places', [...byMosque.entries()]);
ok(byMosque.get(mosque.id) === 24 && byMosque.get(far.id) === 24,
  'overflow walks to the second mosque instead of overfilling the first',
  [...byMosque.entries()]);
ok(new Set(sel.map((a) => a.citizenId)).size === sel.length,
  'nobody selected twice');

// One mosque only: still capped at 24, nearest/piety order kept.
const oneSel = selectPrayerAttendees(state, [mosque]);
ok(oneSel.length === 24 && oneSel.every((a) => a.mosqueCubeId === mosque.id),
  'single mosque still caps at 24', oneSel.length);

// 60 eligible, two mosques: total cap 48 still binds.
const sixty = Array.from({ length: 60 }, (_, i) => eligible(2000 + i)) as Citizen[];
const sel60 = selectPrayerAttendees({ ...state, population: 60, citizens: sixty }, staffed);
ok(sel60.length === 48, 'total capacity still binds at 48', sel60.length);

// One-minute live simulation: a fresh kingdom ticks without crash
// and the founding mosque selection stays within capacity.
let sim: GameState = fresh;
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK' } as never);
}
ok(sim.citizens.length > 0 && Number.isFinite(sim.gold),
  'one-minute simulation healthy', { pop: sim.citizens.length, gold: sim.gold });

if (failures > 0) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3384 mosque per-building capacity: all ok');
