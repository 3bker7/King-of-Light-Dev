// Economy Runtime Bridge v1 Shadow — exactly 16 checks.
// Annual shadow run at each 12-month boundary through the offline
// bridge; schema/seed/lastAdvancedMonth saved; GoldLedger settled
// into the shadow sink before save; game balances/population are
// never changed by the shadow.
import {
  advanceEconomyShadow,
  sanitizeEconomyShadow,
} from '../src/game/economyRuntime';
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// 1-5: annual cadence
check('1 no shadow before month 12', advanceEconomyShadow(undefined, 11, 'kingdom-a') === undefined);
const y1 = advanceEconomyShadow(undefined, 12, 'kingdom-a')!;
check('2 month 12 advances shadow year 1 with schema/seed/lastAdvancedMonth',
  y1.schema === 1 && Number.isFinite(y1.seed) && y1.lastAdvancedMonth === 12 &&
  y1.snapshot?.year === 1, JSON.stringify(y1));
check('3 idempotent at same month (no re-advance, no double settlement)',
  eq(advanceEconomyShadow(y1, 12, 'kingdom-a'), y1) &&
  eq(advanceEconomyShadow(y1, 23, 'kingdom-a'), y1));
const y2 = advanceEconomyShadow(y1, 24, 'kingdom-a')!;
check('4 month 24 advances shadow year 2',
  y2.lastAdvancedMonth === 24 && y2.snapshot?.year === 2, JSON.stringify(y2.snapshot));
const y3 = advanceEconomyShadow(y1, 36, 'kingdom-a')!;
check('5 catch-up 12 -> 36 runs to year 3 in one bridge call',
  y3.lastAdvancedMonth === 36 && y3.snapshot?.year === 3);

// 6-7: seed identity
check('6 seed persists across advances (identity change cannot reseed)',
  advanceEconomyShadow(y1, 24, 'someone-else')!.seed === y1.seed);
check('7 different kingdom identity derives a different seed',
  advanceEconomyShadow(undefined, 12, 'kingdom-b')!.seed !== y1.seed);

// 8-9: forged records dropped
check('8 forged schema/month records dropped',
  sanitizeEconomyShadow({ ...y1, schema: 2 }) === undefined &&
  sanitizeEconomyShadow({ ...y1, lastAdvancedMonth: 13 }) === undefined);

// 9: GoldLedger settlement before save
check('9 GoldLedger movements settled into shadow sink before save',
  y1.settledMovements > 0 && Number.isFinite(y1.settledDelta) &&
  y2.settledMovements > y1.settledMovements,
  `y1 ${y1.settledMovements}/${y1.settledDelta} y2 ${y2.settledMovements}/${y2.settledDelta}`);

// 10-11: reproducibility + resume
check('10 same seed identity + months reproduces identical shadow',
  eq(advanceEconomyShadow(undefined, 36, 'kingdom-a'), y3));
const resumed = sanitizeEconomyShadow(JSON.parse(JSON.stringify(y1)))!;
check('11 resume from serialized shadow advances identically',
  eq(advanceEconomyShadow(resumed, 24, 'kingdom-a'), y2));

// 12: replay bound
check('12 absurd month count refused, no runaway replay',
  advanceEconomyShadow(undefined, 12000, 'kingdom-a') === undefined);

// 13: save roundtrip, absent stays absent
{
  const fresh = createFreshGameState(1767225600000, 4242, createSeededRng(4242));
  const absent = serializeGameState(fresh, 1767225600000);
  const withShadow = serializeGameState({ ...fresh, economyShadow: y1 }, 1767225600000);
  check('13 save carries economyShadow only when present; hydrate restores it',
    !('economyShadow' in absent) && eq(withShadow.economyShadow, y1) &&
    eq(hydrateGameState(withShadow).economyShadow, y1));
}

// 14-15: the real offline bridge, shadow changes nothing in game
{
  const BASE = 1767225600000;
  let s = createFreshGameState(BASE, 4242, createSeededRng(4242));
  const at = (col: number, row: number) => s.cubes.find((c) => c.col === col && c.row === row)!;
  s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 10, stone: 5 } });
  for (const [col, row, themeId] of [[9, 9, 'well'], [9, 10, 'sea'], [9, 11, 'farm'], [11, 11, 'house']] as const) {
    s = gameReducer(s, { type: 'PLACE_THEME', cubeId: at(col, row).id, themeId });
  }
  // A kingdom at month 11 crossing to month 12 while away.
  const savedA = { ...serializeGameState(s, BASE), totalMonths: 11, day: 331 };
  const savedB = {
    ...savedA,
    economyShadow: { schema: 1 as const, seed: 999, lastAdvancedMonth: 12, snapshot: null, settledMovements: 0, settledDelta: 0 },
  };
  const stepMs = 30 * 3600 * 1000;
  const a = simulateOfflineProgress(savedA, BASE + stepMs).restored;
  const b = simulateOfflineProgress(savedB, BASE + stepMs).restored;
  check('14 offline bridge creates shadow at the 12-month crossing',
    a.totalMonths === 12 && a.economyShadow?.lastAdvancedMonth === 12 &&
    a.economyShadow?.snapshot?.year === 1,
    `months ${a.totalMonths} shadow ${JSON.stringify(a.economyShadow)}`);
  check('15 shadow changes no game gold, population or citizens',
    a.gold === b.gold && a.population === b.population &&
    a.citizenWealth === b.citizenWealth && eq(a.citizens, b.citizens),
    `gold ${a.gold}/${b.gold} pop ${a.population}/${b.population}`);
}


// 16: the live monthly path (real TICK crossing month 12)
{
  let s = createFreshGameState(1767225600000, 4242, createSeededRng(4242));
  s = { ...s, day: 360, totalMonths: 11, clock: { secondsOfDay: 86390, totalGameSeconds: 57590 } };
  s = gameReducer(s, { type: 'TICK' });
  check('16 live TICK crossing month 12 creates shadow year 1',
    s.day === 361 && s.totalMonths === 12 &&
    s.economyShadow?.lastAdvancedMonth === 12 &&
    s.economyShadow?.snapshot?.year === 1 &&
    s.economyShadow.settledMovements > 0,
    `day ${s.day} months ${s.totalMonths} shadow ${JSON.stringify(s.economyShadow)}`);
}
console.log(`economy-runtime: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
