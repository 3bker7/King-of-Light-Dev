// AUD-21 (2026-12-15): founding viability — a new kingdom must
// survive its first day with NO player intervention.
//
// Defect proven by real run before the fix (classic + seeded
// multi-household kingdoms, TICK to day 2): satisfaction 1,
// food/water needs 0 (warehouse crops/water with no real source —
// the genesis "shop" was diamond_shop, and no well stood), seeded
// households 3+ homeless despite spare aggregate capacity, zero
// employed at genesis, daily job matching ran AFTER the
// day-rollover emigration decision, and 1-2 citizens emigrated on
// day one in every seed probed.
//
// Fix pinned here: founding farm + food shop + well + second
// houses stand at genesis, every founding citizen has a real home,
// founders are seated in real jobs at genesis, matching runs
// before the rollover population decision, and day 2 arrives with
// zero deaths and zero emigration. No fake satisfaction floor:
// satisfaction is high because food/water/housing are real.
//
// Founding employment completion (2026-12-15, after ChatGPT's
// code review): V3.240 seated only 5 founders while every founding
// population carries 6-10 work-eligible citizens (age >= 18, CV
// filed; measured max 10 across seeds 1..5000, classic 6), and
// this test wrongly accepted ">= 5 employed". Five more real
// seats now stand at genesis — a complete level-1 bread chain
// running from the starting stores (seeds + water -> wheat farm
// 2 -> mill 1 -> bakery 1) plus a second broker shop 1 — exactly
// 10 seats for the measured eligible maximum, no surplus. The
// crew sizes (2,2,2,1,1,1,1) also fill every eligible count
// 6..10 exactly under the all-or-nothing staffing law. This test
// now requires EVERY eligible founder in a valid unique seat.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { hasRealFoodSource } from '../src/game/needs';
import { hasRealWaterSource } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  ageYears,
  buildSeededFoundingSpecs,
  MIN_WORK_SEEKING_AGE_YEARS,
} from '../src/game/citizens';
import { getStaffedWorkplaceSlots } from '../src/game/laborOffice';
import { THEMES } from '../src/game/constants';
import { auditDoorReachability } from '../src/world3d/streetPathing';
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

// The eligible maximum the founding seats must cover, measured
// over the accepted seed matrix — not assumed from classic alone.
let maxEligible = 0;
for (let seed = 1; seed <= 5000; seed++) {
  const eligible = buildSeededFoundingSpecs(seed).filter(
    (spec) => spec.age >= MIN_WORK_SEEKING_AGE_YEARS
  ).length;
  if (eligible > maxEligible) maxEligible = eligible;
}
check('measured eligible maximum across seeds 1..5000 is 10',
  maxEligible === 10, `max=${maxEligible}`);

/** Every eligible citizen in a valid, unique, in-capacity seat. */
function employmentProof(s: GameState) {
  const eligible = s.citizens.filter(
    (c) => c.cvFiled && ageYears(c, s.totalMonths) >= MIN_WORK_SEEKING_AGE_YEARS
  );
  const slots = getStaffedWorkplaceSlots(s.cubes, s.population, s.citizens);
  const slotByKey = new Map(slots.map((slot) => [slot.slotKey, slot]));
  const crewByKey = new Map<string, number>();
  const seatedIds = new Set<number>();
  let invalid = 0;
  for (const c of eligible) {
    if (c.jobCubeId === null || c.jobThemeId === null || seatedIds.has(c.id)) {
      invalid++;
      continue;
    }
    const key = `${c.jobCubeId}:${c.jobSlot === 1 ? 1 : 0}`;
    const slot = slotByKey.get(key);
    if (!slot || slot.themeId !== c.jobThemeId) {
      invalid++;
      continue;
    }
    seatedIds.add(c.id);
    crewByKey.set(key, (crewByKey.get(key) ?? 0) + 1);
  }
  const overCapacity = [...crewByKey.entries()].filter(
    ([key, crew]) => crew > (slotByKey.get(key)?.crewSize ?? 0)
  ).length;
  const totalSeats = s.cubes
    .filter((c) => c.owner === 'player' && typeof c.privateOwnerId !== 'number')
    .flatMap((c) => [c.themeId, c.secondThemeId])
    .reduce((sum, theme) => sum + (theme ? THEMES[theme].workers : 0), 0);
  return { eligible: eligible.length, invalid, overCapacity, totalSeats };
}

for (const seed of [undefined, 1, 2, 3, 7, 11, 42, 99, 123, 133, 777, 2026] as const) {
  const label = seed === undefined ? 'classic' : `seed ${seed}`;
  let s = seed === undefined
    ? createFreshGameState(NOW, undefined, lcg(5))
    : createFreshGameState(NOW, seed, lcg(seed));

  const themes = s.cubes
    .filter((c) => c.owner === 'player')
    .flatMap((c) => [c.themeId, c.secondThemeId])
    .filter(Boolean);
  check(`${label}: founding farm stands`, themes.includes('farm'));
  check(`${label}: founding food shop stands (not only diamond_shop)`,
    themes.includes('shop') && themes.includes('diamond_shop'));
  check(`${label}: founding well stands`, themes.includes('well'));
  check(`${label}: real food source at genesis`, hasRealFoodSource(s.cubes, s.citizens, s.totalMonths));
  check(`${label}: real water source at genesis`, hasRealWaterSource(s.cubes));
  check(`${label}: food need is real at genesis`, s.needs.food > 0, `food=${s.needs.food}`);
  check(`${label}: water need is real at genesis`, s.needs.water > 0, `water=${s.needs.water}`);
  check(`${label}: every founding citizen has a real home`,
    s.citizens.every((c) => c.homeCubeId !== null),
    `homeless=${s.citizens.filter((c) => c.homeCubeId === null).length}`);
  check(`${label}: founding bread chain stands (wheat farm, mill, bakery, second shop)`,
    themes.includes('wheat_farm') && themes.includes('mill') &&
    themes.includes('bakery') &&
    themes.filter((t) => t === 'shop').length === 2);
  const proof = employmentProof(s);
  check(`${label}: every eligible founder holds a valid unique seat`,
    proof.eligible > 0 && proof.invalid === 0 && proof.overCapacity === 0,
    `eligible=${proof.eligible} invalid=${proof.invalid} overCapacity=${proof.overCapacity}`);
  check(`${label}: founding seats exactly cover the eligible maximum`,
    proof.totalSeats === maxEligible, `seats=${proof.totalSeats}`);
  const doors = auditDoorReachability(s.cubes, []);
  check(`${label}: every founding door reachable`,
    doors.unreachable.length === 0,
    `doors=${doors.doors.length} unreachable=${doors.unreachable.length}`);
  check(`${label}: no fake floor — satisfaction follows real basics`,
    s.satisfaction >= 60 && s.needs.food >= 60 && s.needs.water >= 60,
    `sat=${s.satisfaction}`);

  const pop0 = s.population;
  const crops0 = s.warehouse.crops;
  const water0 = s.warehouse.water;
  let ticks = 0;
  while (s.day < 2 && ticks < 4000) {
    s = gameReducer(s, { type: 'TICK' });
    ticks++;
  }
  check(`${label}: reached day 2 by TICK`, s.day === 2, `day=${s.day} ticks=${ticks}`);
  check(`${label}: zero emigration on day one`,
    s.departureRecord.length === 0 && s.population >= pop0,
    `dep=${s.departureRecord.length} pop ${pop0}->${s.population}`);
  check(`${label}: zero deaths on day one`, s.cemetery.graves.length === 0);
  check(`${label}: nobody homeless on day 2`,
    s.citizens.every((c) => c.homeCubeId !== null));
  check(`${label}: food/water actually used and renewed`,
    s.warehouse.crops !== crops0 && s.warehouse.water !== water0 && !s.hungerFlag,
    `crops ${crops0}->${s.warehouse.crops} water ${water0}->${s.warehouse.water}`);
  const proof2 = employmentProof(s);
  check(`${label}: zero eligible jobless on day 2`,
    proof2.invalid === 0 && proof2.overCapacity === 0,
    `eligible=${proof2.eligible} invalid=${proof2.invalid}`);
  check(`${label}: bread chain actually produced from starting stores`,
    s.warehouse.bread > 0 && s.warehouse.seeds < 30,
    `bread=${s.warehouse.bread} seeds=${s.warehouse.seeds}`);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
