// V3.244 (2026-12-15): population invariant — after EVERY
// production transition, state.population === state.citizens.length.
// The count and the citizen list are separate fields; panels read
// citizens.length while the engine threads population, so any
// transition that moves one without the other makes the kingdom
// disagree with itself (AUD-22 design, ChatGPT code review).
//
// Defects proven by real run before the fix:
//  1. processDeaths computed nextPopulation = population - deaths,
//     so a state entering with population = citizens.length + 1
//     left with population = citizens.length + 1 after a death
//     (10 vs 9) — and the no-death / same-month early returns
//     preserved the difference untouched.
//  2. Visa arrivals/departure based nextPopulation on
//     state.population, so the same prior difference made
//     reconcileCitizens invent a compensatory citizen: one visa
//     arrival added TWO citizens, and a visa departure was
//     silently replaced by a stranger.
//
// Fix pinned here: deaths set population to the living citizen
// count on every return path; visa settlement bases the target on
// citizens.length, so exactly the named people move and nobody is
// invented or dropped to paper over a prior difference. No
// population rule, birth/emigration decision, or economy number
// changed.
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../src/game/gameState';
import { processDeaths } from '../src/game/mortality';
import {
  applyVisaArrivalsLocally,
  applyVisaDepartureLocally,
} from '../src/game/visas';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

function lcg(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

const NOW = 1_767_225_600_000;
check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

function invariant(
  label: string,
  s: { population: number; citizens: unknown[] }
) {
  check(
    `${label}: population === citizens.length`,
    s.population === s.citizens.length,
    `pop=${s.population} citizens=${s.citizens.length}`
  );
}

// ── Founding: classic + seeded kingdoms ──────────────────────────
for (const seed of [undefined, 1, 7, 42, 133, 2026] as const) {
  const s = seed === undefined
    ? createFreshGameState(NOW, undefined, lcg(5))
    : createFreshGameState(NOW, seed, lcg(seed));
  invariant(seed === undefined ? 'founding classic' : `founding seed ${seed}`, s);
}

const fresh = createFreshGameState(NOW, undefined, lcg(5));

// ── Every TICK, across two day rollovers ─────────────────────────
{
  let s: GameState = fresh;
  let violations = 0;
  let ticks = 0;
  let rollovers = 0;
  let prevDay = s.day;
  while (s.day < 3 && ticks < 12000) {
    s = gameReducer(s, { type: 'TICK' });
    ticks++;
    if (s.day !== prevDay) { rollovers++; prevDay = s.day; }
    if (s.population !== s.citizens.length) violations++;
  }
  check('every TICK to day 3 keeps the invariant',
    violations === 0 && s.day === 3,
    `ticks=${ticks} violations=${violations} day=${s.day}`);
  check('day rollovers crossed inside the tick loop', rollovers === 2,
    `rollovers=${rollovers}`);
  invariant('after two day rollovers', s);
}

// ── Month boundary: day 30 -> 31 runs the monthly processor ─────
{
  const before: GameState = {
    ...fresh,
    day: 30,
    clock: { secondsOfDay: 86_376, totalGameSeconds: 57_576 },
  };
  const s = gameReducer(before, { type: 'TICK' });
  check('month boundary crossed by TICK',
    s.day === 31 && s.totalMonths === before.totalMonths + 1,
    `day=${s.day} months=${s.totalMonths}`);
  invariant('after monthly processor', s);
}

// ── Deaths: normal path ──────────────────────────────────────────
{
  const st: GameState = { ...fresh, totalMonths: 5, lastDeathMonth: -1 };
  const victim = st.citizens[0];
  const res = processDeaths(st, () => 0.999,
    new Map([[victim.id, 'مرض اختبار']]));
  check('forced death recorded exactly once', res.deaths.length === 1);
  check('death removes exactly the deceased',
    res.state.citizens.length === st.citizens.length - 1 &&
    !res.state.citizens.some((c) => c.id === victim.id));
  invariant('after deaths', res.state);
}

// ── NEGATIVE: prior difference entering deaths ───────────────────
{
  // population one MORE than the citizen list, then a death.
  const st: GameState = {
    ...fresh,
    population: fresh.citizens.length + 1,
    totalMonths: 5,
    lastDeathMonth: -1,
  };
  const victim = st.citizens[0];
  const res = processDeaths(st, () => 0.999,
    new Map([[victim.id, 'مرض اختبار']]));
  invariant('deaths repair a prior +1 difference', res.state);
  check('deaths with prior difference invent nobody',
    res.state.citizens.length === st.citizens.length - 1);
}
{
  // Same prior difference, nobody dies this month.
  const st: GameState = {
    ...fresh,
    population: fresh.citizens.length + 1,
    totalMonths: 5,
    lastDeathMonth: -1,
  };
  const res = processDeaths(st, () => 0.999);
  check('no-death month records no deaths', res.deaths.length === 0);
  invariant('no-death month repairs a prior +1 difference', res.state);
}
{
  // Same prior difference, deaths already rolled this month.
  const st: GameState = {
    ...fresh,
    population: fresh.citizens.length + 1,
    totalMonths: 5,
    lastDeathMonth: 5,
  };
  const res = processDeaths(st, () => 0.999);
  invariant('same-month guard repairs a prior +1 difference', res.state);
}
{
  // Prior difference the other way: population one LESS.
  const st: GameState = {
    ...fresh,
    population: fresh.citizens.length - 1,
    totalMonths: 5,
    lastDeathMonth: -1,
  };
  const victim = st.citizens[0];
  const res = processDeaths(st, () => 0.999,
    new Map([[victim.id, 'مرض اختبار']]));
  invariant('deaths repair a prior -1 difference', res.state);
}

// ── Visa departure / arrival: normal paths ───────────────────────
const arrivalSnapshot = {
  name: 'وافد اختبار',
  gender: 'm' as const,
  ageMonths: 30,
  wealth: 100,
  attributes: {
    physical: 50, professional: 50, social: 50, health: 50, intelligence: 50,
  },
};
{
  const rich = fresh.citizens.map((c, i) =>
    i === 0 ? { ...c, wealth: 500 } : c);
  const st: GameState = {
    ...fresh,
    citizens: rich,
    citizenWealth: rich.reduce((a, c) => a + c.wealth, 0),
  };
  const dep = applyVisaDepartureLocally(st, rich[0].id);
  check('visa departure settles', dep !== null);
  if (dep) {
    check('visa departure removes exactly one citizen',
      dep.nextState.citizens.length === st.citizens.length - 1);
    invariant('after visa departure', dep.nextState);
  }
  // Production reducer path.
  const viaReducer = gameReducer(st, {
    type: 'APPLY_VISA_DEPARTURE',
    citizenId: rich[0].id,
    toUid: 'kingdom-x',
    toKingdomNameAr: 'مملكة اختبار',
    visaId: 'visa-out-1',
  });
  invariant('reducer APPLY_VISA_DEPARTURE', viaReducer);
}
{
  const beforeIds = new Set(fresh.citizens.map((c) => c.id));
  const res = applyVisaArrivalsLocally(fresh, [arrivalSnapshot]);
  const newOnes = res.nextState.citizens.filter((c) => !beforeIds.has(c.id));
  check('visa arrival adds exactly the named arrival',
    res.addedCount === 1 && newOnes.length === 1 &&
    newOnes[0].name === arrivalSnapshot.name,
    `added=${res.addedCount} new=${newOnes.length}`);
  invariant('after visa arrival', res.nextState);
  // Production reducer path.
  const viaReducer = gameReducer(fresh, {
    type: 'APPLY_VISA_ARRIVALS',
    arrivals: [{
      visaId: 'visa-in-1',
      fromUid: 'kingdom-x',
      fromKingdomNameAr: 'مملكة اختبار',
      month: fresh.totalMonths,
      snapshot: arrivalSnapshot,
    }],
  });
  check('reducer APPLY_VISA_ARRIVALS adds exactly one',
    viaReducer.citizens.length === fresh.citizens.length + 1);
  invariant('reducer APPLY_VISA_ARRIVALS', viaReducer);
}

// ── NEGATIVE: prior difference entering visa settlement ──────────
{
  const st: GameState = { ...fresh, population: fresh.citizens.length + 1 };
  const beforeIds = new Set(st.citizens.map((c) => c.id));
  const res = applyVisaArrivalsLocally(st, [arrivalSnapshot]);
  const newOnes = res.nextState.citizens.filter((c) => !beforeIds.has(c.id));
  check('visa arrival with prior +1 difference invents nobody extra',
    newOnes.length === 1 && newOnes[0].name === arrivalSnapshot.name,
    `new=${newOnes.length} names=${newOnes.map((c) => c.name).join(',')}`);
  invariant('visa arrival repairs a prior +1 difference', res.nextState);
}
{
  const rich = fresh.citizens.map((c, i) =>
    i === 0 ? { ...c, wealth: 500 } : c);
  const st: GameState = {
    ...fresh,
    citizens: rich,
    population: rich.length + 1,
    citizenWealth: rich.reduce((a, c) => a + c.wealth, 0),
  };
  const beforeIds = new Set(st.citizens.map((c) => c.id));
  const dep = applyVisaDepartureLocally(st, rich[0].id);
  check('visa departure with prior difference settles', dep !== null);
  if (dep) {
    const newOnes = dep.nextState.citizens.filter((c) => !beforeIds.has(c.id));
    check('visa departure with prior +1 difference replaces nobody',
      newOnes.length === 0 &&
      dep.nextState.citizens.length === st.citizens.length - 1,
      `new=${newOnes.length}`);
    invariant('visa departure repairs a prior +1 difference', dep.nextState);
  }
}

// ── Save restore: forged population in the save ──────────────────
for (const forged of [fresh.citizens.length + 5, 1, 0]) {
  const saved = serializeGameState(fresh, NOW);
  saved.population = forged;
  const h = hydrateGameState(saved);
  invariant(`hydrate forged population=${forged}`, h);
}
{
  const saved = serializeGameState(fresh, NOW);
  const h = hydrateGameState(saved);
  invariant('hydrate honest save', h);
  check('hydrate honest save keeps every citizen',
    h.citizens.length === fresh.citizens.length);
}

// ── Absence simulation and return ────────────────────────────────
// 1 real hour = 1 game day; 40 game-days crosses a month boundary.
for (const gameDays of [2, 40]) {
  const saved = serializeGameState(fresh, NOW);
  saved.lastSavedAt = NOW;
  saved.trustedSavedAt = NOW;
  const t = NOW + gameDays * 3_600_000;
  const r = simulateOfflineProgress(saved, t, {
    trustedSample: {
      serverNowMs: t, deviceNowMs: t, performanceNowMs: 0, source: 'test',
    },
    deviceNowMs: t,
    legacySimulation: false,
  });
  invariant(`absence ${gameDays} game-days restored`, r.restored);
  const h = hydrateGameState(r.restored);
  invariant(`absence ${gameDays} game-days then hydrate`, h);
}
{
  // Forged population entering the absence path.
  const saved = serializeGameState(fresh, NOW);
  saved.population = fresh.citizens.length + 5;
  saved.lastSavedAt = NOW;
  saved.trustedSavedAt = NOW;
  const t = NOW + 2 * 3_600_000;
  const r = simulateOfflineProgress(saved, t, {
    trustedSample: {
      serverNowMs: t, deviceNowMs: t, performanceNowMs: 0, source: 'test',
    },
    deviceNowMs: t,
    legacySimulation: false,
  });
  invariant('absence with forged saved population', r.restored);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
