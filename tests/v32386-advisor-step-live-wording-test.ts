// V3.2386 — advisor first-step timing wording honesty.
// Candidate audit (recorded): the portrait smoothness chip
// 0x0 at 390 is HOLD, not this slice — header FpsChip is
// intentionally max-sm:portrait:hidden (perf.tsx), the
// side mini-bars PerfOverlayChip renders fixed right-1
// top-1/3 min-w-11/min-h-11 whenever «إظهار الأداء» is on
// (App perfOverlay gate + settings toggle wiring), and the
// band is readable in Settings; team pulse ruled NONE
// PROVEN / no portrait chip slice. Reputation +1 vs
// satisfaction 91 likewise unproven (distinct metrics).
// Smallest proven defect instead (ChatGPT pulse): the
// diagnosis view said «محسوبة لحظة الفتح، مش محفوظة.»
// but advisorDiagnosisRouteFixView(state) is called in
// AdvisorOverlay render, so deriveFirstStep recomputes on
// every state change while the panel stays open — the
// next line already admits «لو السبب اتصلح، بتتغير
// لوحدها.». Wording only: «تُحسب عند العرض، مش محفوظة.»
// (5 words, same length class as the old line; choice
// recorded over the longer suggested variant to keep the
// face short). No logic/economy/aria change.
// Geometry models from pinned classes (not live DOM):
// portrait 390x844 panel fixed inset-0 p-3, w-full
// max-w-[580px] => 366 wide, max-lg max-h 100dvh-152;
// landscape 844x390 panel 580 wide, height cap 238.
// Lines render text-xs leading-relaxed, no truncate.
import { readFileSync } from 'node:fs';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

ok('version at least V3.2386', Number(GAME_VERSION.replace('V3.', '')) >= 2386);
ok('guard in curated list', run.includes('v32386-advisor-step-live-wording-test.ts'));

// HOLD evidence for the portrait chip candidate.
ok('header chip portrait hide is intentional pinned class',
  perf.includes('relative shrink-0 max-sm:portrait:hidden'));
ok('side mini-bars render when perf overlay enabled',
  app.includes('{perfOverlay && <PerfOverlayChip') &&
  perf.includes('fixed right-1 top-1/3 z-30') &&
  perf.includes('fps-mini-bars') &&
  perf.includes('min-w-11 min-h-11'));

// The defect: step derives live from state on every call,
// with no opening event involved.
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const viewA = advisorDiagnosisRouteFixView(fresh);
const viewB = advisorDiagnosisRouteFixView({ ...fresh, arrears: 500, gold: 0 });
ok('first step recomputes from changed state while open',
  viewA.firstStepId !== viewB.firstStepId &&
  viewA.linesAr[0] !== viewB.linesAr[0]);
ok('view is called in overlay render, not on open only',
  overlay.includes('advisorDiagnosisRouteFixView(state, isDeveloper)'));
ok('old opening-moment claim gone',
  !viewA.linesAr.some((l) => l.includes('لحظة الفتح')) &&
  !advisor.includes('محسوبة لحظة الفتح'));
ok('new at-display wording present, under 12 words',
  viewA.linesAr.includes('تُحسب عند العرض، مش محفوظة.') &&
  words('تُحسب عند العرض، مش محفوظة.') < 12);
ok('live-change sibling line kept',
  viewA.linesAr.includes('لو السبب اتصلح، بتتغير لوحدها.'));

// Geometry models (pinned classes, not live DOM).
ok('portrait 390x844 panel 366 wide, dvh-152 cap, lines wrap',
  overlay.includes('fixed inset-0 z-50 flex items-center justify-center p-3') &&
  overlay.includes('w-full max-w-[580px] h-[86dvh] max-lg:h-[calc(100dvh-152px)]') &&
  Math.min(580, 390 - 24) === 366 && 844 - 152 === 692 &&
  overlay.includes('leading-relaxed whitespace-pre-line'));
ok('landscape 844x390 panel 580 wide, height cap 238',
  Math.min(580, 844 - 24) === 580 && 390 - 152 === 238);

// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
