// Chain Step 5 — S2 (NoorBrain link study): NB-057 want→place
// consumed through the MovementView seam as place DECISIONS
// with reasons, and the study's §5.2 town-shape battery run on
// OUR town.
//
// MEASUREMENT BED (declared): the bands run on a synthetic
// town of 300 distinct men (chain5-movement-town.ts) — genesis
// kingdoms hold the same ~7 founders in every seed (measured),
// so they cannot evidence a town shape. His bands are
// pre-registered as written: every place inhabited, no place
// above 60% (his measured largest: market 52%).
// His meetings bands (nothing 70–80% etc.) belong to the
// meeting engine (S5), not to the place layer, and are NOT
// claimed here. The geometry half of §5.4 (no path crosses
// water/buildings) belongs to the visual citizen-life branch
// — this branch has no paths; the reason-truth half is
// measured here in full.
// Run: bun sandbox-tests/chain5-movement-rounds-test.ts
import { ageYears } from '../src/game/citizens';
import { PLACE_OF_WANT, type Place } from '../src/game/localModel/townPlaces';
import {
  formTownClaimants,
  placeDecisionOf,
  roundsForCitizens,
} from '../src/game/movementView';
import { makeSyntheticTown } from './chain5-movement-town';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  if (cond) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

const PLACES: Place[] = ['market', 'mosque', 'well', 'road', 'palace'];
const town = makeSyntheticTown(200, 100, 77);
const adults = town.filter((c) => ageYears(c, 0) >= 14);

const rounds = roundsForCitizens(adults, 0);
const roundsAgain = roundsForCitizens(adults, 0);
const placeCounts: Record<string, number> = {};
const wantCounts: Record<string, number> = {};
for (const p of PLACES) placeCounts[p] = rounds[p].length;
let gathered = 0;
for (const p of PLACES) gathered += rounds[p].length;

let reasonOk = 0;
let reasonTotal = 0;
let decisionShapeOk = true;
for (const cl of formTownClaimants(adults, 0)) {
  const citizen = adults.find((c) => c.id === cl.id)!;
  const d = placeDecisionOf(citizen, 0, cl);
  reasonTotal++;
  if (d.place === (PLACE_OF_WANT[d.wantKind] ?? 'road')) reasonOk++;
  if (d.source !== 'want' || d.wantKind !== cl.want) decisionShapeOk = false;
  wantCounts[d.wantKind] = (wantCounts[d.wantKind] ?? 0) + 1;
}

console.log(`town: ${adults.length} adults`);
console.log(`places: ${JSON.stringify(placeCounts)}`);
console.log(`wants: ${JSON.stringify(wantCounts)}`);
const largestPlace = Math.max(...PLACES.map((p) => placeCounts[p]));
check('§5.2 every place inhabited', PLACES.every((p) => placeCounts[p] > 0), JSON.stringify(placeCounts));
check(`§5.2 no place holds more than 60% (largest ${(100 * largestPlace / adults.length).toFixed(1)}%)`, largestPlace <= 0.6 * adults.length);
check('§5.2 at least 5 want kinds present', Object.keys(wantCounts).length >= 5, Object.keys(wantCounts).join(','));
check('gather: every adult is somewhere exactly once', gathered === adults.length);
check('determinism: identical rounds built twice', JSON.stringify(rounds) === JSON.stringify(roundsAgain));
check('decisions: every decision is sourced from the formed want', decisionShapeOk);
check(`§5.4 reason-truth: recorded place == recorded want's place for all ${reasonTotal} decisions`, reasonOk === reasonTotal, `${reasonOk}/${reasonTotal}`);

console.log(`RESULT: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
