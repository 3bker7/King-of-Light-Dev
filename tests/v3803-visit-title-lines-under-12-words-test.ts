// V3.803 — visit banner title/buildings obey under-12-words law.
// The banner title line joined the title, the kingdom name and the
// building summary (up to 8 types) into ONE visual line, easily
// 12+ words, violating احمد law (2026-12-17): details in full must
// not reach 12 words. Title now stands alone (name already in the
// fact lines) and each building type gets its own short line;
// published/genesis honesty and all counts are kept. No visit
// logic or numbers change.
import { readFileSync } from 'node:fs';
import {
  shapeBuildingSummaryAr,
  shapeBuildingSummaryLinesAr,
  shapeFromGenesisKingdom,
  visitKingdomPublishedSimulationView,
} from '../src/game/kingdomShape';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

// A published counts-only kingdom with more than 8 building types.
const counts = {
  palace: 1, house: 9, shop: 3, mosque: 2, clinic: 1,
  wheat_farm: 4, bakery: 2, warehouse: 2, diamond_shop: 1,
  signal_tower: 1,
};
const countsOnly = {
  cells: [], counts, publishedCounts: counts, updatedAt: 5,
} as never;
const joined = shapeBuildingSummaryAr(countsOnly);
check('old joined summary alone reaches 12+ words (defect)',
  words(joined) >= 12, `${words(joined)}:${joined}`);
const lines = shapeBuildingSummaryLinesAr(countsOnly);
check('building lines: each under 12 words',
  lines.length > 0 && lines.every((l) => words(l) < 12),
  lines.join(' / '));
check('counts-only honesty line kept first',
  lines[0] === 'أعداد منشورة بلا مواقع:', lines.join(' / '));
check('top type and overflow kept, nothing invented',
  lines.some((l) => l.includes('9 مبانٍ')) &&
  lines.some((l) => l.includes('نوع آخر')), lines.join(' / '));

// Positioned published cells: no honesty prefix needed.
const positioned = {
  cells: [
    { r: 1, c: 1, theme: 'house', s: 0 },
    { r: 1, c: 2, theme: 'house', s: 0 },
    { r: 1, c: 3, theme: 'shop', s: 0 },
  ],
  counts: { house: 2, shop: 1 }, updatedAt: 5,
} as never;
const cellLines = shapeBuildingSummaryLinesAr(positioned);
check('positioned cells: each type own short line',
  cellLines.length === 2 &&
  cellLines.every((l) => words(l) < 12) &&
  cellLines.some((l) => l.includes('2 مبنيان')), cellLines.join(' / '));

// Genesis stays labelled inferred, on its own line.
const genesisLines = shapeBuildingSummaryLinesAr(shapeFromGenesisKingdom(9));
check('genesis label own line, entries short',
  genesisLines[0] === 'تأسيس مستنتج:' &&
  genesisLines.every((l) => words(l) < 12), genesisLines.join(' / '));

check('no shape: no building lines invented',
  shapeBuildingSummaryLinesAr(null).length === 0 &&
  shapeBuildingSummaryLinesAr(undefined).length === 0);

const view = visitKingdomPublishedSimulationView(null, {
  kingdomNameAr: 'مملكة الاختبار الطويلة الاسم', registryPopulation: 3,
});
check('title alone under 12 words, name in fact lines',
  words(view.titleAr) < 12 &&
  view.linesAr.some((l) => l.includes('مملكة الاختبار الطويلة الاسم')),
  view.titleAr);

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check('banner title not joined with name/buildings',
  app.includes('{visitingView?.titleAr}</span>') &&
  !app.includes('visitingView?.titleAr} — {visitingKingdom.nameAr}'));
check('banner renders each building line on its own visual line',
  app.includes('visitingBuildingLinesAr.map'));
check('version is V3.803', GAME_VERSION === 'V3.803', GAME_VERSION);
console.log(`\n==== V3.803 VISIT TITLE LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
