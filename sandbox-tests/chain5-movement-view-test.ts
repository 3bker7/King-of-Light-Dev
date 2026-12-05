// Chain Step 5 — S1 (NoorBrain link study): the MovementView
// seam. movementView.claimantOf builds the Claimant shape from
// OUR citizens (hopes/dream NB-053/035 as fields of the view,
// dispositions NB-032, standing CLASS_RANK/4) — a PURE reader:
// building the view over deep-frozen citizens must not throw
// and must not change a fingerprint. The movementLayerEnabled
// flag mirrors citizenLearningEnabled in the three places
// (create opt-in / serialize / hydrate).
// Run: bun sandbox-tests/chain5-movement-view-test.ts
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';

const lcg = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
import { ageYears } from '../src/game/citizens';
import { PLACE_OF_WANT } from '../src/game/localModel/townPlaces';
import { dispositionsOf, traitStepsOf } from '../src/game/localModel/adapters';
import {
  WANT_KINDS,
  claimantOf,
  dreamForCitizen,
  hopesForCitizen,
  placeOfCitizen,
  standingOfCitizen,
  wealthSilverOf,
} from '../src/game/movementView';
import { CLASS_RANK } from '../src/game/classes';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  if (cond) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

const deepFreeze = (o: unknown): void => {
  if (o && typeof o === 'object') {
    for (const v of Object.values(o as Record<string, unknown>)) deepFreeze(v);
    Object.freeze(o);
  }
};

// ── 1. the flag, in the three places ─────────────────────────
{
  const on = createFreshGameState(0, 42, lcg(42), undefined, true);
  check('flag: create opt-in sets movementLayerEnabled', on.movementLayerEnabled === true);
  const json = serializeGameState(on, 0) as unknown as Record<string, unknown>;
  check('flag: serialize carries it when on', json.movementLayerEnabled === true);
  const back = hydrateGameState(JSON.parse(JSON.stringify(json)));
  check('flag: hydrate restores it', back?.movementLayerEnabled === true);

  const off = createFreshGameState(0, 42, lcg(42));
  check('flag: absent by default (never false)', !('movementLayerEnabled' in off));
  const offJson = serializeGameState(off, 0) as unknown as Record<string, unknown>;
  check('flag: absent from the serialized save when off', !('movementLayerEnabled' in offJson));
}

// ── 2. town pattern: 30 genesis kingdoms ─────────────────────
const TOWNS = 30;
let purityOk = true;
let determinismOk = true;
let curbsOk = true;
let dispositionsOk = true;
let wealthStandingOk = true;
let placesValid = true;
let reasonTruth = 0;
let reasonChecked = 0;
const placesSeen = new Set<string>();

for (let s = 0; s < TOWNS; s++) {
  const seed = 3000 + s;
  const state = createFreshGameState(0, seed, lcg(seed));
  const adults = state.citizens.filter((c) => ageYears(c, state.totalMonths) >= 14);
  for (const c of adults) {
    const before = JSON.stringify(c);
    const frozen = JSON.parse(before) as typeof c;
    deepFreeze(frozen);
    let claim;
    try {
      claim = claimantOf(frozen, state.totalMonths);
    } catch {
      purityOk = false;
      continue;
    }
    if (JSON.stringify(frozen) !== before) purityOk = false;
    const again = claimantOf(c, state.totalMonths);
    if (JSON.stringify(again) !== JSON.stringify(claim)) determinismOk = false;
    const active = claim.hopes.filter((h) => h.active);
    if (active.length > 3) curbsOk = false;
    if (active.some((h) => h.strength < 20)) curbsOk = false;
    if (claim.hopes[0]?.kind !== claim.movementDream.kind) curbsOk = false;
    if (!WANT_KINDS.includes(claim.movementDream.kind)) curbsOk = false;
    const d = dispositionsOf(traitStepsOf(c), c.id, 0);
    if (JSON.stringify(claim.dispositions) !== JSON.stringify(d)) dispositionsOk = false;
    if (claim.wealth !== c.wealth) wealthStandingOk = false;
    if (claim.standing !== (CLASS_RANK[c.wealthClass ?? 'unemployed'] ?? 0) / 4) wealthStandingOk = false;
    if (wealthSilverOf(c) !== c.wealth * 100 + (c.wageSilver ?? 0)) wealthStandingOk = false;
    if (standingOfCitizen(c) !== claim.standing) wealthStandingOk = false;
    const place = placeOfCitizen(c, state.totalMonths);
    if (!(place in PLACE_OF_WANT) && !['market', 'mosque', 'well', 'road', 'palace'].includes(place)) placesValid = false;
    placesSeen.add(place);
    // reason-truth (the §5.4 seed): the place shown must be the
    // place of his strongest LIVING hope, else of his dream —
    // recomputed here independently of roundOf.
    const live = claim.wants.filter((w) => w.active).sort((a, b) => b.strength - a.strength);
    const expectKind = live.length ? live[0].kind : claim.dream.kind;
    const expectPlace = PLACE_OF_WANT[expectKind] ?? 'road';
    reasonChecked++;
    if (place === expectPlace) reasonTruth++;
  }
}

check('purity: claimantOf over deep-frozen citizens never throws, fingerprints unchanged', purityOk);
check('determinism: the same citizen builds the identical claimant twice', determinismOk);
check('curbs: <=3 active hopes, every active hope >=20, hopes[0] is the dream kind, dream kind valid', curbsOk);
check('dispositions: the view reuses NB-032 exactly (no second derivation)', dispositionsOk);
check('wealth/standing: claimant carries the citizen gold, CLASS_RANK/4 standing, silver account law', wealthStandingOk);
check('places: every citizen lands in one of the five places', placesValid);
check('town shape: at least 3 distinct places occupied across the sample', placesSeen.size >= 3, [...placesSeen].join(','));
check(`reason-truth: place == strongest living hope's place for all ${reasonChecked} adults`, reasonTruth === reasonChecked, `${reasonTruth}/${reasonChecked}`);

// ── 3. dream/hope coherence on one citizen ───────────────────
{
  const state = createFreshGameState(0, 3000, lcg(3000));
  const c = state.citizens.find((x) => ageYears(x, 0) >= 14) ?? state.citizens[0];
  const dream = dreamForCitizen(c, 0);
  const hopes = hopesForCitizen(c, 0);
  check('dream: target follows the kind (trade 300..1500, land 200..1000, learning 12..48, else 0)',
    (dream.kind === 'trade' && dream.target >= 300 && dream.target <= 1500) ||
    (dream.kind === 'land' && dream.target >= 200 && dream.target <= 1000) ||
    (dream.kind === 'learning' && dream.target >= 12 && dream.target <= 48) ||
    (!['trade', 'land', 'learning'].includes(dream.kind) && dream.target === 0),
    `${dream.kind}:${dream.target}`);
  check('dream: progress within 0..1', dream.progress >= 0 && dream.progress <= 1);
  check('hopes: every field within its authored range',
    hopes.every((h) => h.strength >= 0 && h.strength <= 100 && h.urgency >= 0 && h.urgency <= 100 && h.feasibility >= 0 && h.feasibility <= 100 && h.lastConsidered === 0));
}

console.log(`RESULT: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
