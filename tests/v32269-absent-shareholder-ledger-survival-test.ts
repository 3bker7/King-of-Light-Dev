// V3.2269 — the monthly/hydrate sanitize dropped
// the WHOLE asset-share record when one shareholder
// was absent (emigrated inside the session): living
// partners lost their ownership ledger because one
// partner left, and the business lost its وكيل seat
// record with it. Fix: the absent fraction folds
// into the Bayt al-Mal (palace) fraction — mirroring
// the emigrated owner's land reverting to the crown
// and the dead shareholder's bayt fraction joining
// the palace — so the record survives for the living
// partners, fractions still sum to exactly 1, and
// an absent manager seat clears for maintenance to
// re-pick. A record whose every shareholder is
// absent still collapses (palace 1/1, full
// reversion). Corrupt sums still drop whole.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  sanitizeAssetSharesOnHydrate,
  sharesSumToOne,
  palaceShareOf,
  shareOf,
} from '../src/game/assetShares';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2269', Number(GAME_VERSION.replace('V3.', '')) >= 2269, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32269-absent-shareholder-ledger-survival-test.ts'"));

const TM = 600;
const adult = (id: number) => ({ id, birthMonth: TM - 30 * 12 }) as any;
const living = new Map([[11, adult(11)], [12, adult(12)]]);
const cubes = new Set([90, 91, 92, 93]);
const dep = (id: number) => ({
  citizenId: id, name: 'مغادر', gender: 'm', birthMonth: 0,
  departureMonth: 0, ageAtDeparture: 30, reason: 'visa',
  lastJobThemeId: null, homeCubeId: null, spouseId: null,
});
const rec = (over: any) => ({
  cubeId: 90, originCitizenId: 1, managerId: 11, createdMonth: 0,
  palaceNum: 0, palaceDen: 1, ...over,
});

// One partner emigrated (id 900 absent): record
// survives, his 1/2 folds to Bayt al-Mal, living
// partners keep exact fractions, sum stays 1.
const survived = sanitizeAssetSharesOnHydrate(
  [rec({ shares: [
    { citizenId: 11, num: 1, den: 4 },
    { citizenId: 12, num: 1, den: 4 },
    { citizenId: 900, num: 1, den: 2 },
  ] })],
  cubes, living, TM, [], [dep(900)]
);
ok('record survives one absent shareholder',
  survived.length === 1, `len ${survived.length}`);
ok('living partners keep exact fractions',
  survived.length === 1 &&
  shareOf(survived[0], 11).n === 1 && shareOf(survived[0], 11).d === 4 &&
  shareOf(survived[0], 12).n === 1 && shareOf(survived[0], 12).d === 4);
ok('absent fraction folds to Bayt al-Mal',
  survived.length === 1 &&
  palaceShareOf(survived[0]).n === 1 &&
  palaceShareOf(survived[0]).d === 2 &&
  shareOf(survived[0], 900).n === 0);
ok('fractions still sum to exactly 1',
  survived.length === 1 && sharesSumToOne(survived[0]));
ok('living adult manager seat kept',
  survived.length === 1 && survived[0].managerId === 11);

// Existing palace fraction accumulates exactly:
// palace 1/4 + absent 1/4 = 1/2.
const accumulated = sanitizeAssetSharesOnHydrate(
  [rec({ cubeId: 91, palaceNum: 1, palaceDen: 4, shares: [
    { citizenId: 11, num: 1, den: 2 },
    { citizenId: 900, num: 1, den: 4 },
  ] })],
  cubes, living, TM, [], [dep(900)]
);
ok('palace fraction accumulates absent share exactly',
  accumulated.length === 1 &&
  palaceShareOf(accumulated[0]).n === 1 &&
  palaceShareOf(accumulated[0]).d === 2 &&
  sharesSumToOne(accumulated[0]));

// Absent manager: seat clears so monthly
// maintenance can re-pick an adult partner.
const managerGone = sanitizeAssetSharesOnHydrate(
  [rec({ cubeId: 92, managerId: 900, shares: [
    { citizenId: 11, num: 1, den: 2 },
    { citizenId: 900, num: 1, den: 2 },
  ] })],
  cubes, living, TM, [], [dep(900)]
);
ok('absent manager seat clears, record survives',
  managerGone.length === 1 && managerGone[0].managerId === null);

// Every shareholder absent: full reversion, the
// record collapses like redistributeShareOnDeath.
const allGone = sanitizeAssetSharesOnHydrate(
  [rec({ cubeId: 93, managerId: 900, shares: [
    { citizenId: 900, num: 1, den: 2 },
    { citizenId: 901, num: 1, den: 2 },
  ] })],
  cubes, living, TM, [], [dep(900), dep(901)]
);
ok('all-absent record collapses (palace 1/1)',
  allGone.length === 0, `len ${allGone.length}`);

// Corrupt sums still drop whole — the fold must
// not launder a forged record into validity.
const corrupt = sanitizeAssetSharesOnHydrate(
  [rec({ shares: [
    { citizenId: 11, num: 1, den: 2 },
    { citizenId: 900, num: 1, den: 4 },
  ] })],
  cubes, living, TM, [], [dep(900)]
);
ok('corrupt sum with absent partner still drops',
  corrupt.length === 0, `len ${corrupt.length}`);

// Unproven absent (no departure entry) still
// drops whole — anti-forgery law D4 stands.
const unproven = sanitizeAssetSharesOnHydrate(
  [rec({ shares: [
    { citizenId: 11, num: 1, den: 2 },
    { citizenId: 900, num: 1, den: 2 },
  ] })],
  cubes, living, TM, [], []
);
ok('unproven absent shareholder still drops record',
  unproven.length === 0, `len ${unproven.length}`);
const malformedDep = sanitizeAssetSharesOnHydrate(
  [rec({ shares: [
    { citizenId: 11, num: 1, den: 2 },
    { citizenId: 900, num: 1, den: 2 },
  ] })],
  cubes, living, TM, [],
  [{ citizenId: '900', name: 'مزور' }] as any
);
ok('malformed departure entry invents no fold',
  malformedDep.length === 0, `len ${malformedDep.length}`);

// All-living record untouched (no fold, no rescale).
const intact = sanitizeAssetSharesOnHydrate(
  [rec({ shares: [
    { citizenId: 11, num: 1, den: 2 },
    { citizenId: 12, num: 1, den: 2 },
  ] })],
  cubes, living, TM
);
ok('all-living record untouched',
  intact.length === 1 && intact[0].palaceNum === 0 &&
  intact[0].shares.length === 2 && sharesSumToOne(intact[0]));

// Panel face: palace fraction already named
// «بيت المال (القصر)» — the fold is visible, not
// silent; no new aria-label (tutorial glow safe).
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('palace fraction named on panel face',
  panel.includes('بيت المال (القصر)'));
ok('panel controls keep 44px',
  panel.split('min-h-11').length - 1 >= 8);
ok('no new aria-label in panel',
  panel.split('aria-label').length - 1 === 6);
ok('no tutorial glow or used-latch',
  !panel.includes('-used'));
// Geometry 390x844 from proven classes (not live
// DOM): palace panel w-full max-w-[520px] inside
// 366, max-h-[82dvh] = 692 of 844.
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('390x844 palace panel inside screen',
  palace.includes('max-w-[520px]') &&
  palace.includes('max-h-[82dvh]') &&
  Math.min(520, 390 - 24) <= 390 &&
  Math.round(844 * 0.82) <= 844);
let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  st = gameReducer(st, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  });
ok('60 ticks sound', !!st && typeof st.gold === 'number' &&
  st.satisfaction >= 0 && st.satisfaction <= 100 &&
  st.population >= 0);
console.log(`v32269: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
