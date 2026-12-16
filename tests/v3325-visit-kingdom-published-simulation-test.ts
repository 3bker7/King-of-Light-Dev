// V3.325 — visit kingdom/published/simulation honesty: one view
// over the same visitTruth the renderer uses. Published owner
// data is declared exactly as published (unpublished stays
// «غير منشور», genesis stays inferred), walking is a declared
// local simulation capped at 28 shown people, an absent owner
// is the last published picture not a live broadcast, privacy
// (no gold/warehouse/identities) is declared, and the technical
// mv/fr/susp/p0 counter leaves the player's face. No numbers
// or visit logic changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  buildKingdomShape,
  shapeFromGenesisKingdom,
  visitKingdomPublishedSimulationView,
  visitTruth,
  MAX_PUBLISHED_APPEARANCES,
} from '../src/game/kingdomShape';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.325 (${GAME_VERSION})`);
ok(MAX_PUBLISHED_APPEARANCES === 28, 'visit people cap stays 28');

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
  presenceLabelAr: 'صاحبها غائب — آخر صورة منشورة منذ 2 ساعة، ليست بثاً حياً',
  movementMoved: 3.5,
});
const text = view.linesAr.join(' · ');
ok(view.titleAr === 'الزيارة — مملكة ومنشور ومحاكاة', 'visit title names kingdom/published/simulation');
ok(text.includes('مملكة الاختبار') && text.includes('سكانها المنشور عددهم 40') &&
  text.includes(`والظاهر منهم في الزيارة ${MAX_PUBLISHED_APPEARANCES}`),
  'kingdom line shows published population and the capped shown count', text);
ok(view.truth.displayedPeople === MAX_PUBLISHED_APPEARANCES &&
  view.truth.movement === 'inferred',
  'shown people capped, movement declared inferred simulation');
ok(text.includes('محاكاة زيارة') && text.includes('ليست إحداثياتهم الحية'),
  'walking declared a visit simulation, not owner live coordinates');
ok(text.includes('آخر صورة منشورة') && text.includes('مش بثًا حيًا'),
  'absent owner declared last published picture, not a live broadcast');
ok(text.includes('يصل الزيارة في لحظته'),
  'owner publishes declared to reach the visit in their moment');
ok(text.includes('ذهب صاحبها ومخزنه وهويات مواطنيه لا تُقرأ'),
  'privacy declared: gold/warehouse/identities never read');
ok(text.includes('حركة الناس ظاهرة في المشهد') && !/mv=|fr=|susp=|p0=/.test(text),
  'movement proof in plain words, no technical counter');
ok(view.linesAr.slice(1, 1 + view.truth.noticesAr.length).join(' · ') ===
  view.truth.noticesAr.join(' · '),
  'view carries the exact visitTruth notices the renderer uses');

// Unpublished: nothing invented.
const bare = visitKingdomPublishedSimulationView(null, {
  registryPopulation: 12, movementMoved: 0,
});
const bareText = bare.linesAr.join(' · ');
ok(bare.truth.provenance === 'unpublished' &&
  bareText.includes('غير منشور') &&
  bareText.includes('لا تُخترع مبانٍ أو أرض') &&
  bareText.includes('حركة الناس لسه مش ظاهرة'),
  'unpublished kingdom declared, nothing invented, movement honestly not shown', bareText);

// Genesis fallback stays labelled inferred, never current fact.
const genesis = visitKingdomPublishedSimulationView(
  shapeFromGenesisKingdom(9), { registryPopulation: 9 });
ok(genesis.truth.provenance === 'genesis-inferred' &&
  genesis.linesAr.join(' ').includes('تأسيسية مستنتجة') &&
  genesis.linesAr.join(' ').includes('غير منشورة بعد'),
  'genesis shape declared inferred, current state unpublished');

// Counts-only publish: positions unpublished, never generated.
const countsOnly = visitKingdomPublishedSimulationView(
  { cells: [], counts: { house: 3 }, publishedCounts: { house: 3 }, updatedAt: 5 },
  { registryPopulation: 5, registryUpdatedAt: 5 });
ok(countsOnly.truth.positionedBuildings === 0 &&
  countsOnly.linesAr.join(' ').includes('مواقعها الأصلية غير منشورة'),
  'counts-only publish declares positions unpublished, no generated layout');

// App wiring: banner reads the one view, technical counter gone.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
ok(app.includes('visitKingdomPublishedSimulationView') &&
  app.includes('visitingView.linesAr.join') &&
  !app.includes('visitDiagText') && !app.includes('mv='),
  'visit banner reads the one view; mv/fr counter off the player face');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3325 visit kingdom/published/simulation: all ok');
