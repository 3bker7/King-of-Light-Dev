// V3.802 — visit banner lines obey under-12-words law.
// The visit view joined every line into ONE visual paragraph in
// App, and several lines themselves ran 12+ words (kingdom line,
// publish/privacy lines, visitTruth notices, presence labels),
// violating احمد law (2026-12-17): details in full must not
// reach 12 words. Each fact now stands on its own short visual
// line; published/unpublished honesty and all counts are kept.
// No visit logic or numbers change.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  buildKingdomShape,
  shapeFromGenesisKingdom,
  visitKingdomPublishedSimulationView,
  MAX_PUBLISHED_APPEARANCES,
} from '../src/game/kingdomShape';
import { presenceStatusAr } from '../src/net/worldTypes';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const allShort = (lines: string[]) =>
  lines.every((l) => !l.includes('\n') && words(l) < 12);
const worst = (lines: string[]) =>
  lines.map((l) => `${words(l)}:${l}`).sort().reverse()[0];

const state = createFreshGameState(Date.UTC(2026, 11, 15, 12), 11, createSeededRng(11));
const shape = buildKingdomShape(state.cubes, 1_000, {
  population: 40,
  citizens: state.citizens,
  totalMonths: state.totalMonths,
  bridges: state.bridges ?? [],
});
const view = visitKingdomPublishedSimulationView(shape, {
  kingdomNameAr: 'مملكة الاختبار',
  registryPopulation: 40,
  registryUpdatedAt: 1_000,
  patternPublished: shape.land?.pattern != null,
  presenceLabelAr: presenceStatusAr(null, 1_000).labelAr,
  movementMoved: 3.5,
});
check('published visit: every visual line under 12 words',
  allShort(view.linesAr), worst(view.linesAr));
const text = view.linesAr.join(' · ');
check('published counts kept (population/shown/buildings)',
  text.includes('سكانها المنشور عددهم 40 مواطنًا') &&
  text.includes(`والظاهر منهم في الزيارة ${MAX_PUBLISHED_APPEARANCES} مواطنًا`) &&
  /مبانيها المنشورة \d+ (مبنى|مبنيان|مبانٍ)/.test(text), text);
check('simulation/privacy/publish honesty kept',
  text.includes('محاكاة زيارة') && text.includes('ليست أماكنهم الحية') &&
  text.includes('يصل الزيارة في لحظته') &&
  text.includes('ذهب صاحبها ومخزنه وهويات مواطنيه لا تُقرأ'), text);
check('presence honesty kept, split short',
  text.includes('آخر صورة منشورة') && /ليست بث/.test(text), text);

const bare = visitKingdomPublishedSimulationView(null, {
  registryPopulation: 12, movementMoved: 0,
  presenceLabelAr: presenceStatusAr(1_000, null).labelAr,
});
check('unpublished visit: every visual line under 12 words',
  allShort(bare.linesAr), worst(bare.linesAr));
check('unpublished declared, nothing invented',
  bare.linesAr.join(' ').includes('لا تُخترع مبانٍ أو أرض'));

const genesis = visitKingdomPublishedSimulationView(
  shapeFromGenesisKingdom(9), { registryPopulation: 9 });
check('genesis visit: every visual line under 12 words',
  allShort(genesis.linesAr), worst(genesis.linesAr));
check('genesis stays labelled inferred',
  genesis.linesAr.join(' ').includes('تأسيسية مستنتجة'));

const countsOnly = visitKingdomPublishedSimulationView(
  { cells: [], counts: { house: 3 }, publishedCounts: { house: 3 }, updatedAt: 5 },
  { registryPopulation: 5, registryUpdatedAt: 5 });
check('counts-only visit: every visual line under 12 words',
  allShort(countsOnly.linesAr), worst(countsOnly.linesAr));
check('counts-only positions declared unpublished',
  countsOnly.linesAr.join(' ').includes('مواقعها الأصلية غير منشورة'));

for (const [label, presenceAt, now] of [
  ['no stamp', null, 1_000],
  ['no trusted clock', 1_000, null],
  ['absent owner', 1_000, 1_000 + 3 * 3_600_000],
  ['present owner', 1_000, 1_000],
] as const) {
  const lines = presenceStatusAr(presenceAt, now).labelAr.split('\n');
  check(`presence label (${label}) lines under 12 words`,
    lines.every((l) => words(l) < 12), lines.join(' / '));
}

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check('visit banner renders each line on its own visual line',
  app.includes('visitingView.linesAr.map') &&
  !app.includes("visitingView.linesAr.join(' · ')"));
check('version is V3.802', GAME_VERSION === 'V3.802', GAME_VERSION);
console.log(`\n==== V3.802 VISIT LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
