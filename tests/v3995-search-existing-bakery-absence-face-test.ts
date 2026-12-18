// V3.995 — Instinct strong candidate verified by execution:
// searching «مخبز» armed build mode instead of leading to the
// existing bakery's place; the away paragraph ran ~30 words in
// one block with technical words («خادم», «محاكاة محلية») on
// the player's face. Existing building must come first in
// search and lead to its place; absence text must obey the
// under-12-words law per block with plain words only.
import { searchEverything } from '../src/game/globalSearch';
import {
  clearTrustedTimeSampleForTests,
  type TrustedTimeSample,
} from '../src/game/absenceClock';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import { createFreshGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Existing bakery: first search result leads to its place.
const cubes = [
  { id: 7, row: 2, col: 3, owner: 'player', themeId: 'bakery', secondThemeId: null },
  { id: 8, row: 4, col: 5, owner: 'player', themeId: 'house', secondThemeId: 'bakery' },
  { id: 9, row: 0, col: 0, owner: 'player', themeId: null, secondThemeId: null },
];
const results = searchEverything('مخبز', 12, { cubes });
check('existing bakery is first search result',
  results[0]?.kind === 'existingBuilding' && (results[0] as { cubeId?: number }).cubeId === 7,
  JSON.stringify(results.slice(0, 3)));
check('existing bakery label/hint say existing, leads to place',
  !!results[0] && results[0].labelAr.includes('مخبز') &&
    results[0].hintAr.includes('موجود') && results[0].hintAr.includes('يوديك لمكانه'),
  JSON.stringify(results[0]));
check('second-slot bakery also reachable by search',
  results.some((r) => r.kind === 'existingBuilding' && r.cubeId === 8),
  JSON.stringify(results));
check('build-new bakery option still offered after existing',
  results.some((r) => r.kind === 'building' && r.themeId === 'bakery') &&
    results.findIndex((r) => r.kind === 'building') >
      results.findIndex((r) => r.kind === 'existingBuilding'),
  JSON.stringify(results.map((r) => r.kind)));

// Absence face from a real settled report.
const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
const sample = (serverNowMs: number): TrustedTimeSample => ({
  serverNowMs, deviceNowMs: serverNowMs, performanceNowMs: 0, source: 'test',
});
clearTrustedTimeSampleForTests();
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const anchored: GameState = { ...fresh, trustedSavedAt: T0 };
const saved = serializeGameState(anchored, T0);
saved.lastSavedAt = T0;
saved.trustedSavedAt = T0;
const run = simulateOfflineProgress(saved, T0 + 2 * HOUR, {
  trustedSample: sample(T0 + 2 * HOUR),
  deviceNowMs: T0 + 2 * HOUR,
  legacySimulation: false,
});
check('trusted absence settles in engine', !!run.awayReport?.absence);
const view = absenceTimeShieldSettlementView(run.awayReport!);
check('every absence block under 12 words in full',
  view.linesAr.every((l) => words(l) < 12),
  view.linesAr.filter((l) => words(l) >= 12)
    .map((l) => `${words(l)}:${l.replace(/\n/g, ' / ')}`).join(' | '));
const text = view.linesAr.join('\n');
check('absence face has no technical server/simulation words',
  !text.includes('خادم') && !text.includes('محاكاة'), text);
check('absence face declares plainly settled at return, not running closed',
  text.includes('بتتحسب عند عودتك') && text.includes('مش شغالة وانت قافل'),
  text);
check('absence header/kingdom-days blocks under 12 words',
  words(view.headerSubtitleAr) < 12 && words(view.kingdomDaysAr) < 12,
  `${view.headerSubtitleAr} | ${view.kingdomDaysAr}`);

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.995', !!ver && Number(ver[1]) >= 995, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
