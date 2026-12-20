// V3.1655 — entertainment/daily-life bonuses are points on a
// 0..100 score (people.ts caps the sum at 100, satisfaction
// details name the score «من 100»), but building summaries,
// people labels, info-card/difference lines, satisfaction
// reason, mosque card and food-variety lines printed the bonus
// as a bare +15/+30 with no unit. Name «نقطة» everywhere.
// Display only, no frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/game/strings';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1655, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31655-entertainment-points-test.ts'"));

const named = (s: string) => /\+\d+ نقطة/.test(s);
ok('grand market summary names points',
  named(STRINGS.themes.grand_market.summary), STRINGS.themes.grand_market.summary);
ok('mosque summary names points',
  named(STRINGS.themes.mosque.summary), STRINGS.themes.mosque.summary);
ok('theater summary names points',
  named(STRINGS.themes.theater.summary), STRINGS.themes.theater.summary);
ok('sea note names points',
  named(STRINGS.inspector.seaEntertainmentNote),
  STRINGS.inspector.seaEntertainmentNote);

const peopleLabels = [
  STRINGS.people.entertainmentSea,
  STRINGS.people.entertainmentShop,
  STRINGS.people.entertainmentTheater,
  STRINGS.people.entertainmentMosque,
  STRINGS.people.entertainmentVariety,
  STRINGS.people.entertainmentCafe,
  STRINGS.people.entertainmentRestaurant,
];
for (const label of peopleLabels) {
  ok(`people label names points: ${label}`, named(label), label);
}

for (const id of ['shop', 'grand_market', 'mosque', 'theater'] as const) {
  const diff = getBuildingInfo(id)?.difference ?? '';
  const bonusLines = diff.split('\n')
    .filter((l) => /\+\d+/.test(l) && !l.includes('%'));
  ok(`${id} difference names points`,
    bonusLines.length > 0 && bonusLines.every(named), diff);
}

const base = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const mosqueCube = base.cubes.find(
  (c) => c.themeId === 'mosque' || c.secondThemeId === 'mosque');
ok('fresh kingdom has mosque', !!mosqueCube);
if (mosqueCube) {
  const slot = mosqueCube.themeId === 'mosque' ? 0 : 1;
  const view = mosquePrayerSatisfactionExistenceView(
    base, mosqueCube.id, slot as never);
  const bonusLines = view.linesAr.filter((l) =>
    /حياة يومية|قيمتها الفعلية|مجموع الحياة/.test(l));
  ok('mosque card names points/scale',
    bonusLines.length >= 3 &&
      bonusLines.every((l) => /نقطة|من 100/.test(l)),
    bonusLines.join(' | '));
  for (const line of view.linesAr) {
    if (words(line) >= 12) ok('mosque line under 12 words', false, line);
  }
}

const card = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
ok('info card names points',
  /ترفيه: \+\{info\.entertainment\} نقطة/.test(card));
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('satisfaction reason names points',
  /منها \+\$\{ENTERTAINMENT_MOSQUE_BONUS\} نقطة/.test(hud));
const needs = readFileSync('src/game/needs.ts', 'utf8');
ok('variety lines name points',
  needs.includes("'علاوته +5 نقطة عن كل نوع'") &&
    needs.includes("'بعد الأول لحد +15 نقطة'") &&
    /علاوته الاسمية \+\$\{citizenVarietyBonus\} نقطة/.test(needs));

const allLines = [
  STRINGS.themes.grand_market.summary,
  STRINGS.themes.mosque.summary,
  STRINGS.themes.theater.summary,
  STRINGS.inspector.seaEntertainmentNote,
  ...peopleLabels,
];
ok('lines under 12 words', allLines.every((l) => words(l) < 12),
  allLines.filter((l) => words(l) >= 12).join(' | '));

let t = base;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
