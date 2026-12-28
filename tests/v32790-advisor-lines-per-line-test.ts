// V3.2790 — advisor face lines: every real line under 12
// words (owner law; multi-line text uses real breaks, each
// line under 12). v3503 counted multiline literals whole and
// its parseFloat version pin broke at V3.1000+ (3.2789 < 3.503).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2790',
  Number(GAME_VERSION.replace('V3.', '')) >= 2790, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32790-advisor-lines-per-line-test.ts'"));

const src = readFileSync('src/game/advisor.ts', 'utf8');
let longLines = 0;
for (const m of src.matchAll(/`([^`]*)`|'([^'\n]*)'/g)) {
  const t = (m[1] || m[2] || '').replace(/\$\{[^}]*\}/g, 'X');
  if (!/[\u0600-\u06ff]/.test(t)) continue;
  for (const line of t.split(/\\n|\n/)) {
    const words = line.split(/\s+/).filter(Boolean).length;
    if (words >= 12) { longLines++; console.log('LONG', words, line); }
  }
}
ok('advisor literals every real line under 12 words',
  longLines === 0, String(longLines));

const v3503 = readFileSync(
  'tests/v3503-advisor-lines-under-12-test.ts', 'utf8');
ok('v3503 counts per real line, integer version pin',
  v3503.includes("split(/\\\\n|\\n/)") &&
  !v3503.includes('parseFloat(GAME_VERSION'));

// Fresh kingdom first step: gather/manufacture before trade,
// every face line under 12 words, touch target in overlay.
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
const step = deriveFirstStep(sim, 1);
for (const line of [step.titleAr, step.reasonAr, step.buttonAr,
  step.costAr ?? ''].join('\n').split('\n').filter(Boolean))
  ok(`first step line under 12: ${line}`,
    line.split(/\s+/).filter(Boolean).length < 12);
ok('fresh first step is a real place, not goals fallback',
  step.action.type === 'focus_cube' || step.action.type === 'arm_theme',
  JSON.stringify(step));
const overlay = readFileSync(
  'src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor first-step button touch at least 44',
  overlay.includes('data-tutorial-target="panel:advisor-goals:use"') &&
  overlay.includes('w-full min-h-11 px-3 rounded-xl'));

for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100,
  `gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
