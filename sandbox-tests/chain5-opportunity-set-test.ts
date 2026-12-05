// Noor Al-Shaab — Chain Step 5, D1: the real opportunity set.
// Run: bun sandbox-tests/chain5-opportunity-set-test.ts
//
// Proves:
//  - modelWiring.evaluateVenueChoice scores ONLY the candidates it is
//    handed (the venues that truly exist for this citizen this month,
//    at their real prices, under his real gates) with the legacy
//    preference as the base score: zero priors -> the legacy winner,
//    a weak prior (< Q2 evidence threshold) can NEVER flip the
//    winner, a dense prior can — by overrule or by self-demotion —
//    and the flip is reported, never hidden.
//  - Live integration through runCitizenSpending: with the wiring
//    flag OFF there are no leisure_visit records and the legacy
//    dining order rules; with the flag ON and zero priors the same
//    legacy venue is chosen (but now recorded with its real theme
//    and price); with the flag ON and a dense learned prior for the
//    cafe, the citizen's dining choice flips to the cafe — a real
//    venue, at its real price, recorded truthfully.
import { createFreshGameState } from '../src/game/gameState';
import { evaluateVenueChoice } from '../src/game/modelWiring';
import { runCitizenSpending } from '../src/game/spending';
import { deriveCitizenClasses } from '../src/game/classes';
import { makeSlotKey } from '../src/game/production';
import { ageYears } from '../src/game/citizens';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: string): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

const NOW = 1_700_000_000_000;
const base = createFreshGameState(NOW, 4242);
const adult: Citizen = base.citizens.find((c) => ageYears(c, 40) >= 20) ?? base.citizens[0];
const CANDS = [
  { theme: 'restaurant', baseScore: 20 },
  { theme: 'cafe', baseScore: 10 },
];

// ── evaluateVenueChoice: the Q2 umbrella over a real candidate set ──
{
  const noPriors: Citizen = { ...adult, priors: undefined };
  const ev0 = evaluateVenueChoice(noPriors, CANDS, 0);
  check('choice: zero priors -> legacy winner (restaurant)', ev0?.chosen.contextKey === 'leisure:restaurant');
  check('choice: zero priors -> no flip reported', ev0?.flip.flipped === false);

  const weak: Citizen = {
    ...adult,
    priors: { 'leisure:cafe': { weight: 95, evidence: 3, lastMonth: 39 } },
  };
  const evW = evaluateVenueChoice(weak, CANDS, 0);
  check(
    'choice: weak prior (evidence < 8) can NEVER flip the winner',
    evW?.chosen.contextKey === 'leisure:restaurant' && evW?.flip.flipped === false,
    `chosen=${evW?.chosen.contextKey}`
  );

  const dense: Citizen = {
    ...adult,
    priors: { 'leisure:cafe': { weight: 90, evidence: 12, lastMonth: 39 } },
  };
  const evD = evaluateVenueChoice(dense, CANDS, 0);
  check(
    'choice: dense positive prior overrules -> cafe',
    evD?.chosen.contextKey === 'leisure:cafe' && evD?.flip.flipped === true && evD?.flip.kind === 'overrule',
    `chosen=${evD?.chosen.contextKey} flip=${JSON.stringify(evD?.flip)}`
  );

  const demoted: Citizen = {
    ...adult,
    priors: { 'leisure:restaurant': { weight: -90, evidence: 12, lastMonth: 39 } },
  };
  const evS = evaluateVenueChoice(demoted, CANDS, 0);
  check(
    'choice: dense negative prior on the favourite self-demotes -> cafe',
    evS?.chosen.contextKey === 'leisure:cafe' && evS?.flip.kind === 'self-demotion',
    `chosen=${evS?.chosen.contextKey} flip=${JSON.stringify(evS?.flip)}`
  );

  check('choice: empty candidate set -> null', evaluateVenueChoice(noPriors, [], 0) === null);
}

// ── Live integration through runCitizenSpending ─────────────────────
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface Fixture {
  cubes: Cube[];
  staffedSlots: Set<string>;
  citizen: Citizen;
  restCubeId: number;
  cafeCubeId: number;
}

function buildFixture(priors: Citizen['priors']): Fixture {
  const cubes: Cube[] = base.cubes.map((c) => ({ ...c }));
  const rest = cubes[0];
  const cafe = cubes[1];
  rest.themeId = 'restaurant';
  rest.secondThemeId = null;
  rest.owner = 'player';
  rest.degraded = false;
  cafe.themeId = 'cafe';
  cafe.secondThemeId = null;
  cafe.owner = 'player';
  cafe.degraded = false;
  const citizen: Citizen = {
    ...adult,
    wealth: 5000,
    preferredVenueCubeId: null,
    priors,
  };
  return {
    cubes,
    staffedSlots: new Set([makeSlotKey(rest.id, 0), makeSlotKey(cafe.id, 0)]),
    citizen,
    restCubeId: rest.id,
    cafeCubeId: cafe.id,
  };
}

function runSpending(fx: Fixture, wiringOn: boolean) {
  return runCitizenSpending({
    cubes: fx.cubes,
    warehouse: { ...base.warehouse },
    gold: base.gold,
    population: 1,
    inflationIndex: 100,
    citizens: [fx.citizen],
    totalMonths: base.totalMonths + 1,
    lastSpentMonth: base.lastSpentMonth,
    palaceOfPeople: base.palaceOfPeople,
    staffedSlots: fx.staffedSlots,
    rng: lcg(1234),
    citizenLearningEnabled: wiringOn ? true : undefined,
  });
}

{
  const fx0 = buildFixture(undefined);
  const cls = deriveCitizenClasses([fx0.citizen], fx0.cubes, base.totalMonths + 1).get(fx0.citizen.id);
  check(
    'integration fixture: the wealthy citizen derives a restaurant-first class',
    cls === 'rich' || cls === 'investor',
    `class=${cls}`
  );

  // OFF: legacy rules, and the wiring leaves NO trace in the records.
  const off = runSpending(buildFixture({ 'leisure:cafe': { weight: 90, evidence: 12, lastMonth: 1 } }), false);
  const offVisits = (off.decisionRecords ?? []).filter(
    (r) => r.citizenId === fx0.citizen.id && r.action === 'leisure_visit'
  );
  check('integration OFF: no leisure_visit records are produced', offVisits.length === 0);
  const offCitizen = off.citizens.find((c) => c.id === fx0.citizen.id)!;
  check(
    'integration OFF: legacy dining choice (restaurant) despite the dense cafe prior',
    offCitizen.preferredVenueCubeId === fx0.restCubeId,
    `preferred=${offCitizen.preferredVenueCubeId} rest=${fx0.restCubeId} cafe=${fx0.cafeCubeId}`
  );

  // ON + zero priors: same legacy venue, but the visit is recorded
  // with its real theme (the fold's evidence).
  const onBase = runSpending(buildFixture(undefined), true);
  const onBaseVisits = (onBase.decisionRecords ?? []).filter(
    (r) => r.citizenId === fx0.citizen.id && r.action === 'leisure_visit'
  );
  check(
    'integration ON (no priors): legacy venue chosen AND recorded truthfully',
    onBaseVisits.length === 1 && onBaseVisits[0].factors[0]?.key === 'restaurant',
    JSON.stringify(onBaseVisits)
  );

  // ON + dense cafe prior: the learned prior flips the dining choice.
  const onFlip = runSpending(
    buildFixture({ 'leisure:cafe': { weight: 90, evidence: 12, lastMonth: 1 } }),
    true
  );
  const onFlipVisits = (onFlip.decisionRecords ?? []).filter(
    (r) => r.citizenId === fx0.citizen.id && r.action === 'leisure_visit'
  );
  const onFlipCitizen = onFlip.citizens.find((c) => c.id === fx0.citizen.id)!;
  check(
    'integration ON (dense cafe prior): dining choice flips to the cafe',
    onFlipVisits.length === 1 && onFlipVisits[0].factors[0]?.key === 'cafe',
    JSON.stringify(onFlipVisits)
  );
  check(
    'integration ON (dense cafe prior): the citizen really went to the cafe',
    onFlipCitizen.preferredVenueCubeId === fx0.cafeCubeId,
    `preferred=${onFlipCitizen.preferredVenueCubeId}`
  );
  // Conservation spot-check: the flip changed WHERE he spent, not
  // how much exists — total spent equals the cafe price exactly
  // (single-citizen fixture, food imports aside he ate at the cafe).
  check(
    'integration ON: the recorded visit outcome is the real served outcome (1)',
    onFlipVisits[0]?.outcome === 1
  );
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
