// R7 — Wage-floor field (owner ruling 2026-12-05 22:17, decision 113).
// The advisor's minimum-wage control is two presets + a third
// «write your own number» field. The typed value must register as
// the REAL wage floor — the wage machinery (floor enforcement in
// payroll/wage computation) must read the typed value, not silently
// fall back to a preset — and an invalid typed value is refused
// with an honest message while the previous floor stays untouched.
import { createFreshGameState, gameReducer, hydrateGameState } from '../repo/src/game/gameState';
import { serializeGameState } from '../repo/src/game/save';
import {
  computeMonthlyPayroll,
  flooredWage,
  validateWageFloorDecree,
} from '../repo/src/game/payroll';
import { GENESIS_MINIMUM_WAGE_GOLD } from '../repo/src/game/constants';
import type { Cube, ThemeId } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    pass++;
    console.log(`  PASS ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const T0 = 1_700_000_000_000;

// One staffed crown farm cube (table wage 10, 2 workers): the crown
// wage computation the decree must move. Minimal-cube fixture in the
// wage-pressure suite's shape — computeStaffing staffs it from the
// population headcount alone.
function farmCubes(): Cube[] {
  return [
    {
      id: 117,
      owner: 'player',
      themeId: 'farm' as ThemeId,
      secondThemeId: null,
    } as Cube,
  ];
}

// ------------------------------------------------------------------
// A. The typed value registers as the REAL floor.
// ------------------------------------------------------------------
{
  const fresh = createFreshGameState(T0);
  check(
    'A: genesis floor is 12',
    fresh.minimumWageGold === GENESIS_MINIMUM_WAGE_GOLD,
    `floor=${fresh.minimumWageGold}`,
  );

  // The custom number 17, dispatched exactly as the field dispatches
  // it (no preset involved): the state floor reads 17.
  const raised = gameReducer(fresh, { type: 'SET_MINIMUM_WAGE', amount: 17 });
  check(
    'A: typed 17 registers as the state floor (17, not a preset)',
    raised.minimumWageGold === 17,
    `floor=${raised.minimumWageGold}`,
  );

  // The crown wage computation reads the typed floor: a farm worker's
  // table wage is 10, the floor lifts it to 17 — 2 workers, 34 gold.
  const at17 = computeMonthlyPayroll(farmCubes(), 10, 'daily', raised.minimumWageGold);
  const at12 = computeMonthlyPayroll(farmCubes(), 10, 'daily', 12);
  check(
    'A: crown payroll at the typed floor pays 17 per worker',
    at17.workers === 2 && at17.due === 34,
    `workers=${at17.workers} due=${at17.due}`,
  );
  check(
    'A: the typed floor moves the due (34) off the genesis due (24)',
    at12.due === 24 && at17.due - at12.due === 10,
    `due12=${at12.due} due17=${at17.due}`,
  );
  check(
    'A: flooredWage enforces the typed floor (table 10 -> 17)',
    flooredWage(10, 17) === 17 && flooredWage(10, 12) === 12,
  );

  // The typed floor survives save/load — it is stored state, not a
  // display value.
  const reloaded = hydrateGameState(serializeGameState(raised, 1000));
  check(
    'A: typed floor 17 survives a save/load round trip',
    reloaded.minimumWageGold === 17,
    `floor=${reloaded.minimumWageGold}`,
  );
}

// ------------------------------------------------------------------
// B. The two presets still work exactly as before (+5 / +25 raises).
// ------------------------------------------------------------------
{
  const fresh = createFreshGameState(T0);
  const plus5 = gameReducer(fresh, {
    type: 'SET_MINIMUM_WAGE',
    amount: fresh.minimumWageGold + 5,
  });
  check(
    'B: preset +5 raises 12 -> 17',
    plus5.minimumWageGold === 17,
    `floor=${plus5.minimumWageGold}`,
  );
  const plus25 = gameReducer(fresh, {
    type: 'SET_MINIMUM_WAGE',
    amount: fresh.minimumWageGold + 25,
  });
  check(
    'B: preset +25 raises 12 -> 37, and the machinery reads 37',
    plus25.minimumWageGold === 37 && flooredWage(10, plus25.minimumWageGold) === 37,
    `floor=${plus25.minimumWageGold}`,
  );
  // Presets compose with a custom floor: after typing 17, +5 -> 22.
  const afterCustom = gameReducer(fresh, { type: 'SET_MINIMUM_WAGE', amount: 17 });
  const thenPreset = gameReducer(afterCustom, {
    type: 'SET_MINIMUM_WAGE',
    amount: afterCustom.minimumWageGold + 5,
  });
  check(
    'B: preset +5 on a custom floor 17 -> 22',
    thenPreset.minimumWageGold === 22,
    `floor=${thenPreset.minimumWageGold}`,
  );
}

// ------------------------------------------------------------------
// C. Invalid typed values are refused with an honest message and the
// previous floor stays untouched (validation first, dispatch only
// on ok — the UI flow, simulated here).
// ------------------------------------------------------------------
{
  const current = 17;
  const cases: Array<{ raw: string; why: string }> = [
    { raw: '', why: 'empty' },
    { raw: '   ', why: 'blank' },
    { raw: 'abc', why: 'non-numeric' },
    { raw: '-5', why: 'negative' },
    { raw: '0', why: 'zero' },
    { raw: '11', why: 'below the 12 minimum' },
    { raw: '12', why: 'not a raise over the current 17' },
    { raw: '17', why: 'equal to the current floor (raise-only)' },
    { raw: '16', why: 'below the current floor (raise-only)' },
    { raw: '1000001', why: 'above the 1,000,000 cap' },
  ];
  let allRefused = true;
  for (const c of cases) {
    const r = validateWageFloorDecree(c.raw, current);
    if (r.ok) {
      allRefused = false;
      console.log(`  FAIL C-detail: '${c.raw}' (${c.why}) was accepted as ${r.value}`);
    } else if (!r.errorAr || r.errorAr.length < 5) {
      allRefused = false;
      console.log(`  FAIL C-detail: '${c.raw}' refused with no honest message`);
    }
  }
  check('C: every invalid typed value is refused with a message', allRefused);

  // The honest messages name the reason (not a silent no-op).
  const emptyMsg = validateWageFloorDecree('', current);
  const lowMsg = validateWageFloorDecree('11', current);
  const sameMsg = validateWageFloorDecree('17', current);
  check(
    'C: refusal messages are honest and specific',
    !emptyMsg.ok &&
      !lowMsg.ok &&
      !sameMsg.ok &&
      emptyMsg.errorAr.includes('اكتب') &&
      lowMsg.errorAr.includes('12') &&
      sameMsg.errorAr.includes('17'),
    JSON.stringify([emptyMsg, lowMsg, sameMsg]),
  );

  // Valid typed values pass through exactly: 17 from 12, and a
  // decimal floors to whole gold (the applied value is the message).
  const ok17 = validateWageFloorDecree('17', 12);
  const okDecimal = validateWageFloorDecree('17.9', 12);
  const okArabicDigits = validateWageFloorDecree('١٧', 12);
  check(
    'C: valid typed values validate to the exact applied floor',
    ok17.ok === true &&
      ok17.value === 17 &&
      okDecimal.ok === true &&
      okDecimal.value === 17 &&
      okArabicDigits.ok === true &&
      okArabicDigits.value === 17,
    JSON.stringify([ok17, okDecimal, okArabicDigits]),
  );

  // The refused flow leaves the floor untouched: no dispatch happens
  // for an invalid value, so the state still reads 17.
  let s = gameReducer(createFreshGameState(T0), { type: 'SET_MINIMUM_WAGE', amount: 17 });
  for (const c of cases) {
    const r = validateWageFloorDecree(c.raw, s.minimumWageGold);
    if (r.ok) s = gameReducer(s, { type: 'SET_MINIMUM_WAGE', amount: r.value });
  }
  check(
    'C: after every refused value the floor is still the previous 17',
    s.minimumWageGold === 17,
    `floor=${s.minimumWageGold}`,
  );

  // Reducer safety net (unchanged behaviour): a direct invalid or
  // non-raising dispatch is still a no-op.
  const net1 = gameReducer(s, { type: 'SET_MINIMUM_WAGE', amount: NaN });
  const net2 = gameReducer(s, { type: 'SET_MINIMUM_WAGE', amount: -5 });
  const net3 = gameReducer(s, { type: 'SET_MINIMUM_WAGE', amount: 17 });
  check(
    'C: reducer safety net still no-ops invalid / non-raising dispatches',
    net1.minimumWageGold === 17 &&
      net2.minimumWageGold === 17 &&
      net3.minimumWageGold === 17,
  );
}

console.log(`\n==== WAGE FLOOR FIELD (R7) RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log(`FAILURES: ${failures.join(' | ')}`);
