/**
 * chain5-kingdom-advisory-test — S11 acceptance (study §6):
 * the kingdom advisory layer.
 *
 * The study's named addition: a DEFECTION BATTERY IN THREE
 * ARMS over the same town and the same months —
 *   arm OLD: the flat satisfaction < 45 trigger (default);
 *   arm NEW: the NB-003 leaky integrator feeding visas
 *     (resolve per citizen, stepped monthly; motivation when
 *     resolve >= his own leaveBarrier);
 *   arm OFF: the hook present but returning undefined for
 *     everyone (must equal OLD exactly — the replacement is
 *     reversible).
 * Expectations, pre-registered: under a kingdom that dips
 * below 45 for ONE month then recovers, OLD fires during the
 * dip; NEW does not (one month of pressure cannot build
 * resolve past the barrier — the integrator needs sustained
 * pressure); under SUSTAINED low satisfaction NEW eventually
 * fires. Plus the unit laws: the integrator's cap (resolve
 * never exceeds what current pressure supports; it FADES
 * when conditions heal), NB-002 lines derived, trust derived
 * from opinionOfKing, NB-006 one-evaluation guard, presence
 * descriptive.
 */
import {
  stepLeaveResolve, leavePressure, leaveBarrier, leaveSignalsOf,
  trustDerivedOf, povertyLine, dissatisfactionLine, adaptStandard,
  guardAdvice, presenceOf, LEAVE_RATE,
} from '../src/game/kingdomAdvisory';
import { pickVisaApplicants } from '../src/game/visas';
import type { WorldKingdom } from '../src/net/worldTypes';
import { createFreshGameState } from '../src/game/gameState';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${label} ${detail}`); }
};

// ── unit laws ───────────────────────────────────────────────
{
  const harsh = { satisfaction: 0.1, rulerTrust: 0, knownElsewhere: 1, wealth: 0, expenses: 10, homeAttachment: 0 };
  let resolve = 0;
  for (let m = 0; m < 10; m++) resolve = stepLeaveResolve(resolve, harsh);
  check('integrator builds under sustained pressure', resolve > 0.3, `resolve=${resolve.toFixed(3)}`);
  const healed = { ...harsh, satisfaction: 0.95, rulerTrust: 0.95, knownElsewhere: 0 };
  let faded = resolve;
  for (let m = 0; m < 30; m++) faded = stepLeaveResolve(faded, healed);
  check('integrator FADES when conditions heal (no phantom stockpile)', faded < 0.05, `faded=${faded.toFixed(3)}`);
  check('integrator step is the authored rate toward the target',
    Math.abs(stepLeaveResolve(0, harsh) - LEAVE_RATE * Math.max(0, (leavePressure(harsh) - 0.45) / 0.55)) < 1e-9);
  check('barrier: a rich man needs less resolve than a poor one',
    leaveBarrier(300, 10) < leaveBarrier(0, 10));
  check('barrier: poverty discounts the bar (loss domain)',
    leaveBarrier(0, 10, 1) < leaveBarrier(0, 10, 0));
  check('NB-002: poverty line is max(expenses, 60% of median income)',
    povertyLine(50, 100) === 60 && povertyLine(80, 100) === 80);
  check('NB-002: dissatisfaction line is 60% of the adapted standard',
    dissatisfactionLine(80) === 48 && adaptStandard(50, 50) === 50 && adaptStandard(50, 100) > 50 && adaptStandard(50, 100) < 52);
  const base = createFreshGameState(1_700_000_000_000, 4242);
  const c0 = base.citizens[0];
  check('trust is derived from opinionOfKing (-100..+100 -> 0..1)',
    trustDerivedOf({ ...c0, opinionOfKing: 100 }) === 1 &&
    trustDerivedOf({ ...c0, opinionOfKing: -100 }) === 0 &&
    trustDerivedOf({ ...c0, opinionOfKing: 0 }) === 0.5);
  let evaluations = 0;
  const g = guardAdvice(() => { evaluations++; return { advice: 'watch the granaries', effect: 0.3 }; }, 0.5);
  check('NB-006: one evaluation, advice always, act only above the bar',
    evaluations === 1 && g.advice === 'watch the granaries' && g.act === false &&
    guardAdvice(() => ({ advice: 'act now', effect: 0.7 }), 0.5).act === true);
  check('presence: share carrying an active want',
    presenceOf([{ wants: [{ active: true }] }, { wants: [{ active: false }] }, { wants: [] }]) === 1 / 3);
}

// ── the three-arm battery ───────────────────────────────────
const NOW = 1_700_000_000_000;
const genesis = createFreshGameState(NOW, 4242);
// employed adults with means (the visa means test) — give the
// founders jobs on paper: jobCubeId set is the means signal.
const citizens: Citizen[] = genesis.citizens.map((c, i) => ({
  ...c,
  jobCubeId: 1,
  wealth: 60,
  opinionOfKing: -60,
  householdId: 5000 + i,
}));
const neighbor: WorldKingdom = {
  uid: 'nb-1', reputation: 95, wx: 1, wy: 0,
} as unknown as WorldKingdom;

function stateAt(satisfaction: number, totalMonths: number): GameState {
  return { ...genesis, citizens, satisfaction, totalMonths, reputation: 50, borderOpen: true };
}

// expenses per citizen for the barrier: 10 gold/month
const EXPENSES = 10;
function newArmHook(resolveById: Map<number, number>) {
  return (c: Citizen) => {
    const r = resolveById.get(c.id);
    if (r === undefined) return undefined;
    return r >= leaveBarrier(c.wealth, EXPENSES, 0);
  };
}

// Scenario 1: ONE bad month (44) between good months.
{
  const state = stateAt(44, 30);
  const oldArm = pickVisaApplicants(state, [neighbor]);
  check('OLD arm fires in the dip month (flat trigger)', oldArm.length > 0, `old=${oldArm.length}`);

  const resolveById = new Map<number, number>();
  for (const c of citizens) {
    const sig = leaveSignalsOf(c, { satisfaction01: 0.44, expenses: EXPENSES, knownElsewhere: 0.5 });
    resolveById.set(c.id, stepLeaveResolve(0, sig));
  }
  const newArm = pickVisaApplicants(state, [neighbor], { wx: 0, wy: 0 }, null, newArmHook(resolveById));
  check('NEW arm does NOT fire after one bad month (resolve cannot jump the barrier)',
    newArm.length === 0, `new=${newArm.length} resolve=${[...resolveById.values()][0]?.toFixed(3)}`);

  const offArm = pickVisaApplicants(state, [neighbor], { wx: 0, wy: 0 }, null, () => undefined);
  check('OFF arm equals OLD exactly (reversible)',
    JSON.stringify(offArm) === JSON.stringify(oldArm));
}

// Scenario 2: sustained bad year — resolve builds past the barrier.
{
  const resolveById = new Map<number, number>(citizens.map((c) => [c.id, 0]));
  for (let m = 0; m < 24; m++) {
    for (const c of citizens) {
      const sig = leaveSignalsOf(c, { satisfaction01: 0.2, expenses: EXPENSES, knownElsewhere: 0.8 });
      resolveById.set(c.id, stepLeaveResolve(resolveById.get(c.id) ?? 0, sig));
    }
  }
  const state = stateAt(20, 54);
  const newArm = pickVisaApplicants(state, [neighbor], { wx: 0, wy: 0 }, null, newArmHook(resolveById));
  check('NEW arm fires under sustained pressure (resolve past the barrier)',
    newArm.length > 0, `new=${newArm.length} resolve=${[...resolveById.values()][0]?.toFixed(3)} barrier=${leaveBarrier(60, EXPENSES, 0).toFixed(3)}`);
}

console.log(`chain5-kingdom-advisory: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
