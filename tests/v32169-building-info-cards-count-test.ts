// V3.2169 — stale-expectation repair, last of the three proven
// failures. tests/building-info-cards-test.ts expected exactly
// 40 buildable themes; run literally on head V3.2168
// (dd0f83733d992b3d53431528364b610d13f3d95a) it reports
// 860 passed / 1 failed, the only failure being
// "40 buildable themes — got 51": every one of the 51 buildable
// themes (derived below from THEMES categories, the data
// source itself) already has a complete info card whose numbers
// equal its live definitions, proven per theme by that test's
// other 860 checks. Later building slices grew the catalogue
// past 40, so only the hard-coded expectation aged.
// Choice recorded (take-the-most-suitable, احمد absent):
// correct the test expectation only, deriving the count from
// THEMES instead of freezing a new rigid number — no game
// code, player text, economy or Firebase change; public
// V0.08 untouched.
import { readFileSync } from 'node:fs';
import { THEMES, WAGE_BY_THEME } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
import {
  BUILDABLE_THEME_IDS,
  getBuildingInfo,
} from '../src/game/buildingInfo';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { ThemeId } from '../src/game/types';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2169', Number(GAME_VERSION.replace('V3.', '')) >= 2169, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32169-building-info-cards-count-test.ts'"));
// Count derived from the data source, not a frozen number.
const expected = (Object.keys(THEMES) as ThemeId[]).filter(
  (id) => THEMES[id].category !== null);
ok('buildable list == THEMES entries with a category',
  JSON.stringify([...BUILDABLE_THEME_IDS].sort()) ===
    JSON.stringify([...expected].sort()),
  `got ${BUILDABLE_THEME_IDS.length}, expected ${expected.length}`);
ok('51 buildable themes on this head (proven snapshot)',
  expected.length === 51, String(expected.length));
ok('no duplicate buildable ids',
  new Set(BUILDABLE_THEME_IDS).size === BUILDABLE_THEME_IDS.length);
// Every one of the 51 has a complete card with its real numbers.
let complete = 0;
const incomplete: string[] = [];
for (const id of expected) {
  const info = getBuildingInfo(id);
  const def = THEMES[id];
  // V3.2399: card quotes flooredWage at the genesis floor, not
  // the raw table (settlement truth).
  const wage = def.workers > 0
    ? Math.max(WAGE_BY_THEME[id] ?? 0, 12)
    : 0;
  const good = !!info &&
    info.themeId === id &&
    info.name === STRINGS.themes[id].name && info.name.length > 0 &&
    info.summary === STRINGS.themes[id].summary &&
    info.summary.length > 0 &&
    info.cost === def.cost && Number.isFinite(info.cost) &&
    JSON.stringify(info.materialCosts) ===
      JSON.stringify(def.materialCosts ?? {}) &&
    info.workers === def.workers &&
    info.wagePerWorker === wage &&
    info.monthlyWage === def.workers * wage &&
    info.footprint === def.footprint &&
    info.unlockLevel === def.unlockLevel &&
    info.rockyOnly === !!def.rockyOnly &&
    info.cycleSeconds === def.cycleSeconds &&
    Array.isArray(info.inputs) && Array.isArray(info.kingdomEffects);
  if (good) complete++;
  else incomplete.push(id);
}
ok('every buildable theme card complete with real numbers',
  complete === expected.length && incomplete.length === 0,
  `${complete}/${expected.length} incomplete=${incomplete.join(',')}`);
ok('palace still has no card', getBuildingInfo('palace') === null);
const bic = readFileSync('tests/building-info-cards-test.ts', 'utf8');
ok('building-info-cards expectation derived, documented V3.2169',
  bic.includes('buildable count derived from THEMES') &&
  bic.includes('V3.2169'));
ok('building-info-cards no longer expects hard-coded 40',
  !bic.includes('40 buildable themes') &&
  !bic.includes('BUILDABLE_THEME_IDS.length === 40'));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
