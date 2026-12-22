// V3.330 — population registered/visible/transition honesty: one
// view over the same citizen list, renderer cap and cause ledger
// the panels read. Registered is the living registry (a stored
// difference is named, never explained away), visible is a figure
// ceiling (camp figures separate, advisor not a citizen, undrawn
// citizens still counted), and transition is the recorded causes
// with their real month (current-month entries are not «last
// month»). Dashboard married counts a living spouse only and the
// deceased stat is retained records only. No numbers changed.
import { readFileSync } from 'node:fs';
import { MAX_VISIBLE_CITIZEN_FIGURES } from '../src/game/constants';
import { recordPopulationCauses } from '../src/game/family';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  populationDashboard,
  populationLedgerMonthLabelAr,
  populationRegisteredVisibleTransitionView,
} from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.330 (${GAME_VERSION})`);
ok(MAX_VISIBLE_CITIZEN_FIGURES === 36, 'visible figure cap unchanged at 36');

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const view = populationRegisteredVisibleTransitionView(fresh);
ok(view.titleAr === 'السكان — مسجل وظاهر وانتقال' &&
  view.registered === fresh.citizens.length &&
  view.storedPopulation === fresh.population &&
  view.registered === view.storedPopulation,
  'registered is the living citizen list, stored count agrees', view);
ok(view.visibleFigureCap === 36 &&
  view.visibleFigureCeiling === Math.min(36, fresh.citizens.length),
  'visible ceiling derived from the renderer cap', view);
ok(view.linesAr.join(' ').includes('شكل المستشار') &&
  view.linesAr.join(' ').includes('مش داخل في عدد السكان'),
  'advisor figure declared not a citizen');
ok(view.latestMonth === null &&
  view.linesAr.join(' ').includes('سكان التأسيس مش وافدين'),
  'founding citizens are not recorded as arrivals', view);

// Month labels: causes are recorded under the month in progress.
ok(populationLedgerMonthLabelAr(5, 5) === 'الشهر الحالي' &&
  populationLedgerMonthLabelAr(4, 5) === 'الشهر الماضي' &&
  populationLedgerMonthLabelAr(2, 5) === 'شهر المملكة 3',
  'ledger month label names the real month');

// Engine proof: a real recorded transition reads back with its net.
const ledger = recordPopulationCauses([], fresh.totalMonths, {
  births: 2, arrivals: 3, deaths: 1, emigrated: 1,
});
const moved = { ...fresh, populationLedger: ledger } as GameState;
const movedView = populationRegisteredVisibleTransitionView(moved);
ok(movedView.latestMonth === fresh.totalMonths &&
  movedView.latestMonthLabelAr === 'الشهر الحالي' &&
  movedView.latestBirths === 2 && movedView.latestArrivals === 3 &&
  movedView.latestDeaths === 1 && movedView.latestEmigrated === 1 &&
  movedView.latestNet === 3,
  'recorded causes and net read back exactly', movedView);
ok(movedView.linesAr.join(' ').includes('آخر حركة مسجلة في الشهر الحالي') &&
  !movedView.linesAr.join(' ').includes('آخر حركة مسجلة في الشهر الماضي'),
  'current-month movement never labelled last month');

// Ledger cap: older months are trimmed, limit declared.
let capped = ledger;
for (let m = 1; m <= 30; m += 1) {
  capped = recordPopulationCauses(capped, fresh.totalMonths + m, { births: 1 });
}
const cappedView = populationRegisteredVisibleTransitionView(
  { ...fresh, totalMonths: fresh.totalMonths + 30, populationLedger: capped } as GameState);
ok(cappedView.ledgerMonthsRetained === 24 &&
  cappedView.linesAr.join(' ').includes('آخر 24 شهر حركة بس'),
  '24-month ledger cap declared with retained count', cappedView.ledgerMonthsRetained);

// Above the cap: undrawn citizens are declared still registered.
const manyCitizens = Array.from({ length: 50 }, (_, i) => ({
  ...fresh.citizens[i % fresh.citizens.length], id: 1000 + i,
}));
const many = {
  ...fresh, citizens: manyCitizens, population: 50,
  camp: { cubeId: 1, residentIds: [1000, 1001, 999999] },
} as unknown as GameState;
const manyView = populationRegisteredVisibleTransitionView(many);
ok(manyView.registered === 50 && manyView.visibleFigureCeiling === 36 &&
  manyView.campResidents === 2,
  'ceiling caps at 36, camp residents counted from living ids only', manyView);
ok(manyView.linesAr.join(' ').includes('اللي مش مرسوم مش محذوف') &&
  manyView.linesAr.join(' ').includes('بره سقف الشارع والشغل'),
  'undrawn and camp limits declared');

// Stored difference: named unknown, never invented.
const forgedView = populationRegisteredVisibleTransitionView(
  { ...fresh, population: fresh.citizens.length + 4 } as GameState);
ok(forgedView.registered === fresh.citizens.length &&
  forgedView.storedPopulation === fresh.citizens.length + 4 &&
  forgedView.linesAr.join(' ').includes('مش هنخترع له سبب'),
  'stored population difference named, never explained away', forgedView);

// Dashboard defects: stale spouse and retained deceased.
const dashState = {
  ...fresh,
  citizens: fresh.citizens.map((c, i) =>
    i === 0 ? { ...c, spouseId: 999999 } : { ...c, spouseId: null }),
  eternalRecord: [{}, {}],
} as unknown as GameState;
const dash = populationDashboard(dashState);
const byId = Object.fromEntries(dash.stats.map((s) => [s.id, s]));
ok(byId.married.value === 0, 'married counts a living spouse only', byId.married);
ok(byId.deceased.labelAr === 'المتوفون المحفوظون' && byId.deceased.value === 2,
  'deceased stat is retained records only', byId.deceased);

// One minute of real ticks: invariant holds, view stays truthful.
let sim: GameState = fresh;
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = populationRegisteredVisibleTransitionView(sim);
ok(sim.population === sim.citizens.length &&
  simView.registered === sim.citizens.length &&
  simView.visibleFigureCeiling <= 36,
  '60 ticks keep population === citizens and the view truthful',
  { population: sim.population, citizens: sim.citizens.length });

// Wiring: panel reads the one view; renderer reads the one cap;
// inspector names the real ledger month.
const panel = readFileSync(new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8');
ok(panel.includes('populationRegisteredVisibleTransitionView(state)') &&
  panel.includes('populationView.titleAr') &&
  panel.includes('populationView.linesAr.map'),
  'population panel reads the one view');
const people = readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
ok(people.includes('MAX_VISIBLE_CITIZEN_FIGURES') &&
  people.includes('const MAX_VISIBLE_AGENTS = MAX_VISIBLE_CITIZEN_FIGURES') &&
  !people.includes('const MAX_VISIBLE_AGENTS = 36'),
  'renderer cap is the shared constant, no second 36');
const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok(inspector.includes('populationLedgerMonthLabelAr(') &&
  !inspector.includes('— الشهر الماضي'),
  'inspector names the real ledger month, no fixed last-month label');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3330 population registered/visible/transition: all ok');
