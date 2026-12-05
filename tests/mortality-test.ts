// Noor Al-Shaab — V5 Prompt 4 mortality harness (runs the real game modules, no UI)
// Run: bun tests/mortality-test.ts
import { createFreshGameState } from '../repo/src/game/gameState';
import {
  monthlyDeathProbability,
  monthlyDeathRoll,
  processDeaths,
  sanitizeEternalRecordOnHydrate,
  sanitizePalaceOfPeopleOnHydrate,
} from '../repo/src/game/mortality';
import { totalWorldGold } from '../repo/src/game/goldLedger';
import type { Citizen, GameState } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}
const approx = (a: number, b: number) => Math.abs(a - b) < 1e-9;

// ---------- 1. Locked table exactness ----------
{
  check('table: age 49 health 80 -> 0', monthlyDeathProbability(49, 80) === 0);
  check('table: age 49 health 10 -> 0.004', approx(monthlyDeathProbability(49, 10), 0.004));
  check('table: 50-59 -> 0.002', approx(monthlyDeathProbability(55, 50), 0.002));
  check('table: 60-69 -> 0.006', approx(monthlyDeathProbability(65, 50), 0.006));
  check('table: 70-79 -> 0.015', approx(monthlyDeathProbability(75, 50), 0.015));
  check('table: 80-89 -> 0.040', approx(monthlyDeathProbability(85, 50), 0.04));
  check('table: 90+ -> 0.100', approx(monthlyDeathProbability(95, 50), 0.1));
  check('table: health >= 70 modifier x0.7', approx(monthlyDeathProbability(85, 80), 0.028));
  check('table: health < 30 modifier x1.8', approx(monthlyDeathProbability(85, 20), 0.072));
}

// ---------- 2. Roll discipline (cause law) ----------
{
  const mk = (birthMonth: number, health: number) =>
    ({ birthMonth, attrs: { physical: 50, professional: 50, social: 50, health, intelligence: 50 } }) as Pick<Citizen, 'birthMonth' | 'attrs'>;
  const TM = 100;
  check('roll: age 30 health 80, rng=0 -> never dies', monthlyDeathRoll(mk(70, 80), TM, () => 0) === null);
  check('roll: age 40 health 15, rng=0 -> never dies', monthlyDeathRoll(mk(60, 15), TM, () => 0) === null);
  check('roll: age 40 health 10, rng=0 -> health death', monthlyDeathRoll(mk(60, 10), TM, () => 0) === 'health');
  check('roll: age 90 health 50, rng=0 -> old_age death', monthlyDeathRoll(mk(10, 50), TM, () => 0) === 'old_age');
  check('roll: age 90 health 10, rng=0 -> health death', monthlyDeathRoll(mk(10, 10), TM, () => 0) === 'health');
  check('roll: age 90, rng=0.999 -> survives', monthlyDeathRoll(mk(10, 50), TM, () => 0.999) === null);

  // Statistical: 200 citizens aged 30 health 80 over 120 rolls -> exactly 0 deaths
  let youngDeaths = 0;
  for (let i = 0; i < 200; i++)
    for (let m = 0; m < 120; m++)
      if (monthlyDeathRoll(mk(70, 80), TM, Math.random) !== null) youngDeaths++;
  check('fuzz: 200 healthy 30y x 120 months -> 0 deaths', youngDeaths === 0, `got ${youngDeaths}`);

  // Statistical: citizens aged 92 die over 24 months, all from old age
  let oldDeaths = 0;
  let badCause = 0;
  for (let i = 0; i < 200; i++) {
    for (let m = 0; m < 24; m++) {
      const c = monthlyDeathRoll(mk(8, 50), TM, Math.random);
      if (c !== null) {
        oldDeaths++;
        if (c !== 'old_age') badCause++;
        break; // dead once
      }
    }
  }
  check('fuzz: aged 92 cohort dies over 24 months (>100 of 200)', oldDeaths > 100, `got ${oldDeaths}`);
  check('fuzz: every aged death cause is old_age', badCause === 0);
}

// ---------- 3. processDeaths integration: one controlled death ----------
{
  const base = createFreshGameState(21);
  const template = base.citizens[0];
  const mkCitizen = (over: Partial<Citizen>): Citizen => ({
    ...template,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobThemeId: null,
    ...over,
  });
  const man = mkCitizen({ id: 1, name: 'الحاج محمود', birthMonth: 5, wealth: 500, spouseId: 2, attrs: { ...template.attrs, health: 50 } });
  const wife = mkCitizen({ id: 2, name: 'الحاجة فاطمة', birthMonth: 40, wealth: 100, spouseId: 1, attrs: { ...template.attrs, health: 50 } });
  const young = mkCitizen({ id: 3, name: 'يوسف', birthMonth: 80, wealth: 50, attrs: { ...template.attrs, health: 90 } });
  const state: GameState = {
    ...base,
    totalMonths: 100,
    citizens: [man, wife, young],
    population: 3,
    citizenWealth: 650,
  };
  const total0 = totalWorldGold(state);
  const palace0 = state.palaceOfPeople.gold;
  // rng queue: man rolls first (0 -> dies), wife second (0.999 -> survives), young has prob 0 (no roll)
  const rolls = [0, 0.999];
  let ri = 0;
  const rng = () => rolls[Math.min(ri++, rolls.length - 1)];
  const { state: after, deaths, bereavedSpouseIds } = processDeaths(state, rng);

  check('death: exactly 1 death', deaths.length === 1, `got ${deaths.length}`);
  check('death: the 95-year-old died of old age', deaths[0]?.citizenId === 1 && deaths[0]?.cause === 'old_age');
  check('death: age at death = 95', deaths[0]?.ageAtDeath === 95, `got ${deaths[0]?.ageAtDeath}`);
  check('death: estate recorded = 500', deaths[0]?.estateAmount === 500, `got ${deaths[0]?.estateAmount}`);
  check('death: removed from registry', !after.citizens.some((c) => c.id === 1) && after.citizens.length === 2);
  check('death: population decremented, invariant holds', after.population === 2 && after.citizens.length === after.population);
  check('death: widow spouseId cleared + bereaved listed', after.citizens.find((c) => c.id === 2)?.spouseId === null && bereavedSpouseIds.includes(2));
  check('death: heldEstates = 500', (after.palaceOfPeople.heldEstates ?? 0) === 500, `got ${after.palaceOfPeople.heldEstates}`);
  check('death: palace gold grew by the estate', after.palaceOfPeople.gold === palace0 + 500);
  check('death: citizenWealth = 150 (living only)', after.citizenWealth === 150, `got ${after.citizenWealth}`);
  check('death: total world gold conserved', totalWorldGold(after) === total0, `${total0} -> ${totalWorldGold(after)}`);
  check('death: eternal record has the entry', after.eternalRecord.length === 1 && after.eternalRecord[0].name === 'الحاج محمود');
  check('death: police record written', after.policeRecords.some((r) => r.kind === 'death'));
  check('death: registry fax written', after.officeFaxes.some((f) => f.office === 'registry'));

  // Idempotency: same month again -> nothing happens
  const again = processDeaths(after, () => 0);
  check('idempotent: second run same month -> 0 deaths, state intact',
    again.deaths.length === 0 && again.state.population === 2 && (again.state.palaceOfPeople.heldEstates ?? 0) === 500);
}

// ---------- 4. Mass death conservation ----------
{
  const base = createFreshGameState(23);
  const template = base.citizens[0];
  const citizens: Citizen[] = Array.from({ length: 50 }, (_, i) => ({
    ...template,
    id: 1000 + i,
    name: `مواطن ${i}`,
    birthMonth: 5,
    wealth: 100,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobThemeId: null,
    attrs: { ...template.attrs, health: 50 },
  }));
  const state: GameState = { ...base, totalMonths: 100, citizens, population: 50, citizenWealth: 5000 };
  const total0 = totalWorldGold(state);
  const { state: after, deaths } = processDeaths(state, () => 0);
  check('mass: all 50 die at rng=0', deaths.length === 50, `got ${deaths.length}`);
  check('mass: heldEstates = 5000', (after.palaceOfPeople.heldEstates ?? 0) === 5000);
  check('mass: total world gold conserved', totalWorldGold(after) === total0);
  check('mass: registry empty, population 0', after.citizens.length === 0 && after.population === 0);
}

// ---------- 5. Hydrate sanitizers ----------
{
  const clean = sanitizeEternalRecordOnHydrate([
    { citizenId: 1, name: 'صالح', gender: 'm', birthMonth: 0, deathMonth: 90, ageAtDeath: 90, cause: 'old_age', parentIds: [] },
    { citizenId: 2, name: 'فاسد', gender: 'm', birthMonth: 0, deathMonth: 90, ageAtDeath: -3, cause: 'old_age', parentIds: [] },
    { citizenId: 3, name: 'سبب مجهول', gender: 'f', birthMonth: 0, deathMonth: 90, ageAtDeath: 90, cause: 'murder', parentIds: [] },
    { citizenId: 1, name: 'مكرر', gender: 'm', birthMonth: 0, deathMonth: 91, ageAtDeath: 91, cause: 'health', parentIds: [] },
    'garbage',
  ]);
  check('sanitize: only the 1 valid entry survives', clean.length === 1 && clean[0].citizenId === 1, `got ${clean.length}`);
  const palace = sanitizePalaceOfPeopleOnHydrate({ gold: 300, heldEstates: 9999 }, 1000);
  check('sanitize: heldEstates clamped to palace gold', palace.heldEstates === 300 && palace.gold === 300);
}

console.log(`\n==== MORTALITY RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('failures:', failures.join(' | '));
